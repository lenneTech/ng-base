import { Component, inject, InjectionToken, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { type ActivatedRouteSnapshot, type DetachedRouteHandle, provideRouter, Router, RouteReuseStrategy, RouterOutlet, type Routes } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { LtI18nService, LtToastService } from '@lenne.tech/ng-base';
import { LtUnsavedChangesRegistry, ltUnsavedChangesGuard } from '@lenne.tech/ng-base/ui/provide';

import { LtOverlayService } from './overlay';
import { injectLtUnsavedChanges, type LtUnsavedChangesOptions, type LtUnsavedChoice } from './unsaved-changes';

interface Model {
  name: string;
}

/** Options a test adds to the page's `state`. */
const OPTIONS = new InjectionToken<LtUnsavedChangesOptions<Model>>('OPTIONS');

@Component({ template: '' })
class EditPage {
  readonly model = signal<Model>({ name: 'Max' });
  readonly unsaved = injectLtUnsavedChanges<Model>({ state: this.model, ...inject(OPTIONS) });
}

@Component({ template: '' })
class OtherPage {}

@Component({ imports: [RouterOutlet], template: '<router-outlet />' })
class ShellPage {}

const guard = [ltUnsavedChangesGuard];
const ROUTES: Routes = [
  { path: 'edit/:id', canDeactivate: guard, component: EditPage },
  {
    path: 'shell',
    canDeactivate: guard,
    component: ShellPage,
    children: [
      { path: 'edit', canDeactivate: guard, component: EditPage },
      { path: 'other', component: OtherPage },
    ],
  },
  {
    path: 'parent',
    canDeactivate: guard,
    component: ShellPage,
    children: [
      { path: 'edit', component: EditPage },
      { path: 'other', component: OtherPage },
    ],
  },
  {
    path: 'always',
    canDeactivate: guard,
    component: ShellPage,
    runGuardsAndResolvers: 'always',
    children: [
      { path: 'edit', component: EditPage },
      { path: 'other', component: OtherPage },
    ],
  },
  { path: 'unguarded', component: EditPage },
  { path: 'other', component: OtherPage },
  { path: 'redirected', canActivate: [() => inject(Router).parseUrl('/other')], component: OtherPage },
  {
    path: 'broken',
    canActivate: [
      () => {
        throw new Error('request failed');
      },
    ],
    component: OtherPage,
  },
];

async function openPage(url: string, options: LtUnsavedChangesOptions<Model> = {}) {
  TestBed.configureTestingModule({ providers: [provideRouter(ROUTES), { provide: OPTIONS, useValue: options }] });
  TestBed.inject(LtI18nService).setLocale('de');
  const harness = await RouterTestingHarness.create();
  await harness.navigateByUrl(url);
  const page = harness.fixture.debugElement.query((element) => element.componentInstance instanceof EditPage).componentInstance as EditPage;
  const router = TestBed.inject(Router);
  return { go: (target: string) => router.navigateByUrl(target), page, router };
}

/** Keeps the edit page in memory when it is left. */
class KeepEditPage implements RouteReuseStrategy {
  private kept: DetachedRouteHandle | null = null;
  private readonly isEdit = (route: ActivatedRouteSnapshot): boolean => route.routeConfig?.path === 'edit/:id';
  shouldDetach = this.isEdit;
  store(_route: ActivatedRouteSnapshot, handle: DetachedRouteHandle | null): void {
    this.kept = handle;
  }
  shouldAttach = (route: ActivatedRouteSnapshot): boolean => this.isEdit(route) && !!this.kept;
  retrieve = (route: ActivatedRouteSnapshot): DetachedRouteHandle | null => (this.isEdit(route) ? this.kept : null);
  shouldReuseRoute = (future: ActivatedRouteSnapshot, current: ActivatedRouteSnapshot): boolean => future.routeConfig === current.routeConfig;
}

/** `ask` that answers with these choices in turn. */
function answers(...choices: LtUnsavedChoice[]) {
  return vi.fn(async (_context: { canSave: boolean }): Promise<LtUnsavedChoice> => choices.shift() ?? 'stay');
}

function beforeUnloadPrevented(): boolean {
  const event = new Event('beforeunload', { cancelable: true });
  window.dispatchEvent(event);
  return event.defaultPrevented;
}

describe('injectLtUnsavedChanges', () => {
  afterEach(() => vi.restoreAllMocks());

  it('leaves without a question while nothing changed, also when a change was taken back', async () => {
    const ask = answers();
    const { go, page, router } = await openPage('/edit/1', { ask });
    page.model.set({ name: 'Moritz' });
    expect(page.unsaved.isDirty()).toBe(true);
    page.model.set({ name: 'Max' });
    expect(page.unsaved.isDirty()).toBe(false);
    expect(await go('/other')).toBe(true);
    expect(ask).not.toHaveBeenCalled();
    expect(router.url).toBe('/other');
  });

  it('keeps the page and its input on "stay", leaves on "discard"', async () => {
    const ask = answers('stay', 'discard');
    const { go, page, router } = await openPage('/edit/1', { ask });
    page.model.set({ name: 'Moritz' });
    expect(await go('/other')).toBe(false);
    expect(router.url).toBe('/edit/1');
    expect(page.model().name).toBe('Moritz');
    expect(await go('/other')).toBe(true);
    expect(ask).toHaveBeenCalledTimes(2);
    expect(ask).toHaveBeenCalledWith({ canSave: false });
  });

  it('asks for another record on the same page, not for a new query or hash', async () => {
    const ask = answers('stay');
    const { go, page } = await openPage('/edit/1', { ask });
    page.model.set({ name: 'Moritz' });
    await go('/edit/1?tab=2#top');
    expect(ask).not.toHaveBeenCalled();
    expect(await go('/edit/2')).toBe(false);
    expect(ask).toHaveBeenCalledTimes(1);
  });

  it('asks once when the page and its parent both carry the guard', async () => {
    const ask = answers('discard');
    const { go, page } = await openPage('/shell/edit', { ask });
    page.model.set({ name: 'Moritz' });
    expect(await go('/other')).toBe(true);
    expect(ask).toHaveBeenCalledTimes(1);
  });

  it('warns when only a parent carries the guard: the router skips it between the pages below', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const ask = answers('stay');
    const { go, page } = await openPage('/parent/edit', { ask });
    expect(warn).toHaveBeenCalledWith(expect.stringContaining('ltUnsavedChangesGuard'));
    page.model.set({ name: 'Moritz' });
    expect(await go('/other')).toBe(false);
    expect(await go('/parent/other')).toBe(true);
    expect(ask).toHaveBeenCalledTimes(1);
  });

  it("covers the pages below a guarded parent with `runGuardsAndResolvers: 'always'`", async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const ask = answers('stay', 'stay');
    const { go, page } = await openPage('/always/edit', { ask });
    page.model.set({ name: 'Moritz' });
    expect(await go('/other')).toBe(false);
    expect(await go('/always/other')).toBe(false);
    expect(warn).not.toHaveBeenCalled();
  });

  it('asks once when the navigation is redirected after the answer', async () => {
    const ask = answers('discard');
    const { go, page, router } = await openPage('/edit/1', { ask });
    page.model.set({ name: 'Moritz' });
    await go('/redirected');
    expect(router.url).toBe('/other');
    expect(ask).toHaveBeenCalledTimes(1);
  });

  it('asks again after a navigation that failed: the answer counted for that one only', async () => {
    const ask = answers('discard', 'stay');
    const { go, page, router } = await openPage('/edit/1', { ask });
    page.model.set({ name: 'Moritz' });
    await expect(go('/broken')).rejects.toThrow('request failed');
    expect(await go('/other')).toBe(false);
    expect(ask).toHaveBeenCalledTimes(2);
    expect(router.url).toBe('/edit/1');
  });

  it('shares one question between two attempts to leave', async () => {
    let answer!: (choice: LtUnsavedChoice) => void;
    const ask = vi.fn(() => new Promise<LtUnsavedChoice>((resolve) => (answer = resolve)));
    const { go, page, router } = await openPage('/edit/1', { ask });
    page.model.set({ name: 'Moritz' });
    const first = go('/redirected');
    await vi.waitFor(() => expect(ask).toHaveBeenCalled());
    const second = go('/edit/2');
    await new Promise((resolve) => setTimeout(resolve));
    answer('stay');
    expect(await Promise.all([first, second])).toEqual([false, false]);
    expect(ask).toHaveBeenCalledTimes(1);
    expect(router.url).toBe('/edit/1');
  });

  it('counts what was sent as saved, not what was typed while the request ran', async () => {
    const { page } = await openPage('/edit/1');
    page.model.set({ name: 'Moritz' });
    const sent = page.model();
    page.model.set({ name: 'Moritz B.' });
    page.unsaved.markSaved(sent);
    expect(page.unsaved.isDirty()).toBe(true);
    page.unsaved.markSaved();
    expect(page.unsaved.isDirty()).toBe(false);
  });

  it('saves and leaves', async () => {
    let page: EditPage | undefined;
    const save = vi.fn(async () => page?.unsaved.markSaved());
    const ask = answers('save');
    const opened = await openPage('/edit/1', { ask, save });
    page = opened.page;
    page.model.set({ name: 'Moritz' });
    expect(await opened.go('/other')).toBe(true);
    expect(ask).toHaveBeenCalledWith({ canSave: true });
    expect(save).toHaveBeenCalledTimes(1);
  });

  it('stays when saving throws, and says so', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const save = async (): Promise<void> => {
      throw new Error('offline');
    };
    const { go, page } = await openPage('/edit/1', { ask: answers('save'), save });
    const toast = vi.spyOn(TestBed.inject(LtToastService), 'error');
    page.model.set({ name: 'Moritz' });
    expect(await go('/other')).toBe(false);
    expect(toast).toHaveBeenCalledWith('Das Speichern ist fehlgeschlagen. Deine Änderungen sind noch da.');
  });

  it('stays when `save` answers false or returns with changes left', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const results: (false | undefined)[] = [false, undefined];
    const { go, page } = await openPage('/edit/1', { ask: answers('save', 'save'), save: () => results.shift() });
    page.model.set({ name: 'Moritz' });
    expect(await go('/other')).toBe(false);
    expect(warn).not.toHaveBeenCalled();
    expect(await go('/other')).toBe(false);
    expect(warn).toHaveBeenCalledWith(expect.stringContaining('markSaved()'));
  });

  it('stays when the question cannot be shown', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const { go, page } = await openPage('/edit/1', { ask: () => Promise.reject(new Error('no dialog')) });
    page.model.set({ name: 'Moritz' });
    expect(await go('/other')).toBe(false);
  });

  it('follows `dirty` instead of `state` when given', async () => {
    const dirty = signal(false);
    const { page } = await openPage('/edit/1', { dirty });
    page.model.set({ name: 'Moritz' });
    expect(page.unsaved.isDirty()).toBe(false);
    dirty.set(true);
    expect(page.unsaved.isDirty()).toBe(true);
  });

  it('holds a reload while there are changes, and no longer once the page is gone', async () => {
    const { go, page } = await openPage('/edit/1', { ask: answers('discard') });
    expect(beforeUnloadPrevented()).toBe(false);
    page.model.set({ name: 'Moritz' });
    expect(beforeUnloadPrevented()).toBe(true);
    await go('/other');
    expect(beforeUnloadPrevented()).toBe(false);
  });

  it('warns in development when the route lacks the guard', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    await openPage('/unguarded');
    expect(warn).toHaveBeenCalledWith(expect.stringContaining('ltUnsavedChangesGuard'));
  });

  describe('LtUnsavedChangesRegistry.confirmLeave()', () => {
    it('asks for the open page, and the answer also counts for the navigation after it', async () => {
      const ask = answers('stay', 'discard');
      const { go, page, router } = await openPage('/shell/edit', { ask });
      const registry = TestBed.inject(LtUnsavedChangesRegistry);
      expect(await registry.confirmLeave()).toBe(true);
      expect(ask).not.toHaveBeenCalled();
      page.model.set({ name: 'Moritz' });
      expect(await registry.confirmLeave()).toBe(false);
      expect(await registry.confirmLeave()).toBe(true);
      expect(await go('/other')).toBe(true);
      expect(ask).toHaveBeenCalledTimes(2);
      expect(router.url).toBe('/other');
    });

    it('asks again when the page stayed open after all and the input changed', async () => {
      const ask = answers('discard', 'stay');
      const { go, page } = await openPage('/edit/1', { ask });
      page.model.set({ name: 'Moritz' });
      expect(await TestBed.inject(LtUnsavedChangesRegistry).confirmLeave()).toBe(true);
      page.model.set({ name: 'Moritz B.' });
      expect(await go('/other')).toBe(false);
      expect(ask).toHaveBeenCalledTimes(2);
    });

    it('asks again after saving when the form only knows `dirty`', async () => {
      const dirty = signal(true);
      const ask = answers('save', 'stay');
      const { go } = await openPage('/edit/1', { ask, dirty, save: () => dirty.set(false) });
      expect(await TestBed.inject(LtUnsavedChangesRegistry).confirmLeave()).toBe(true);
      dirty.set(true);
      expect(await go('/other')).toBe(false);
      expect(ask).toHaveBeenCalledTimes(2);
    });

    it('asks again when signing out failed and more was typed, for a form that only knows `dirty`', async () => {
      const ask = answers('discard', 'stay');
      const { go } = await openPage('/edit/1', { ask, dirty: () => true, state: undefined });
      expect(await TestBed.inject(LtUnsavedChangesRegistry).confirmLeave()).toBe(true);
      window.dispatchEvent(new Event('input'));
      expect(await go('/other')).toBe(false);
      expect(ask).toHaveBeenCalledTimes(2);
    });

    it('lets the page reload after the answer, and holds it again after more input', async () => {
      const { page } = await openPage('/edit/1', { ask: answers('discard') });
      page.model.set({ name: 'Moritz' });
      expect(beforeUnloadPrevented()).toBe(true);
      expect(await TestBed.inject(LtUnsavedChangesRegistry).confirmLeave()).toBe(true);
      expect(beforeUnloadPrevented()).toBe(false);
      page.model.set({ name: 'Moritz B.' });
      expect(beforeUnloadPrevented()).toBe(true);
    });

    it('skips a page that is only kept in memory, and asks again once it is back', async () => {
      TestBed.configureTestingModule({ providers: [{ provide: RouteReuseStrategy, useClass: KeepEditPage }] });
      const ask = answers('discard', 'stay');
      const { go, page } = await openPage('/edit/1', { ask });
      page.model.set({ name: 'Moritz' });
      const registry = TestBed.inject(LtUnsavedChangesRegistry);
      await go('/other');
      expect(await registry.confirmLeave()).toBe(true);
      expect(ask).toHaveBeenCalledTimes(1);
      await go('/edit/1');
      expect(await registry.confirmLeave()).toBe(false);
      expect(ask).toHaveBeenCalledTimes(2);
    });

    it('forgets the answer for one form when the user stays for another', async () => {
      const ask = answers('discard', 'stay', 'stay');
      const { go, page, router } = await openPage('/edit/1', { ask });
      page.model.set({ name: 'Moritz' });
      const registry = TestBed.inject(LtUnsavedChangesRegistry);
      const second = vi.fn(async () => false);
      const unregister = registry.register({ mayLeave: second, route: router.routerState.root.firstChild! });
      expect(await registry.confirmLeave()).toBe(false);
      expect(second).toHaveBeenCalledTimes(1);
      unregister();
      expect(await go('/other')).toBe(false);
      expect(ask).toHaveBeenCalledTimes(2);
    });
  });

  it('speaks of leaving the page only when the page is left', async () => {
    const { go, page } = await openPage('/edit/1');
    const confirm = vi.spyOn(TestBed.inject(LtOverlayService), 'confirm').mockResolvedValue(false);
    page.model.set({ name: 'Moritz' });
    await go('/other');
    await TestBed.inject(LtUnsavedChangesRegistry).confirmLeave();
    await page.unsaved.confirmLeave();
    const leaving = { cancelLabel: 'Auf der Seite bleiben', description: 'Wenn du die Seite jetzt verlässt, gehen deine Änderungen verloren.' };
    const replacing = { cancelLabel: 'Weiter bearbeiten', description: 'Wenn du jetzt fortfährst, gehen deine Änderungen verloren.' };
    expect(confirm.mock.calls.map(([options]) => options)).toEqual([expect.objectContaining(leaving), expect.objectContaining(leaving), expect.objectContaining(replacing)]);
  });

  it('asks a yes/no question without `save`, with three answers with it', async () => {
    const { page } = await openPage('/edit/1');
    const overlay = TestBed.inject(LtOverlayService);
    const confirm = vi.spyOn(overlay, 'confirm').mockResolvedValue(true);
    page.model.set({ name: 'Moritz' });
    expect(await page.unsaved.confirmLeave()).toBe(true);
    expect(confirm).toHaveBeenCalledWith(expect.objectContaining({ cancelLabel: 'Weiter bearbeiten', confirmLabel: 'Verwerfen', destructive: true }));

    const choose = vi.spyOn(overlay, 'choose').mockResolvedValue('alternative');
    const withSave = TestBed.runInInjectionContext(() => injectLtUnsavedChanges({ dirty: () => true, save: () => undefined }));
    expect(await withSave.confirmLeave()).toBe(true);
    expect(choose).toHaveBeenCalledWith(expect.objectContaining({ alternativeLabel: 'Verwerfen', confirmLabel: 'Speichern' }));
    choose.mockResolvedValue('cancel');
    expect(await withSave.confirmLeave()).toBe(false);
  });
});
