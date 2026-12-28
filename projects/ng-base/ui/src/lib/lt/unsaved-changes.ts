import { isPlatformBrowser } from '@angular/common';
import { computed, DestroyRef, DOCUMENT, inject, isDevMode, PLATFORM_ID, type Signal, signal, untracked } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import {
  ActivatedRoute,
  type ActivatedRouteSnapshot,
  NavigationCancel,
  NavigationCancellationCode,
  NavigationEnd,
  NavigationError,
  NavigationSkipped,
  Router,
} from '@angular/router';
import { LtToastService } from '@lenne.tech/ng-base';
import { LtUnsavedChangesRegistry, ltUnsavedChangesGuard } from '@lenne.tech/ng-base/ui/provide';

import { injectLtUiI18n } from './i18n';
import { LtOverlayService } from './overlay';
import { ltSerializeFormState } from './serialize-form-state';

/** What `ask` of {@link injectLtUnsavedChanges} answers. */
export type LtUnsavedChoice = 'discard' | 'save' | 'stay';

/** Options of {@link injectLtUnsavedChanges}. */
export interface LtUnsavedChangesOptions<T> {
  /** Replaces the dialog, for an app with its own. */
  ask?: (context: { canSave: boolean }) => Promise<LtUnsavedChoice>;
  /** Whether there is something to lose, where the app knows that itself. Wins over `state`. */
  dirty?: () => boolean;
  /**
   * Saves, and adds "Save" to the dialog. The page stays open when it throws, answers `false`, or leaves changes behind:
   * with `state` they end with `markSaved()`, with `dirty` when that turns `false`.
   */
  save?: () => Promise<boolean | void> | boolean | void;
  /**
   * The form's value, read at once: declare the model above. Changed means different from the last `markSaved()`, at
   * first from the start; empty text, `null` and a missing value count as the same.
   */
  state?: () => T;
}

/** What {@link injectLtUnsavedChanges} returns. */
export interface LtUnsavedChanges<T> {
  /** Ask before the input is replaced or closed while the page stays: another record in the form, a dialog, a tab. `true`: go on. */
  confirmLeave(): Promise<boolean>;
  /** Whether there is input to lose. */
  readonly isDirty: Signal<boolean>;
  /**
   * Nothing is unsaved any more: after loading the record and after saving it. After a request pass what was sent;
   * without it, input typed while the request ran would count as saved.
   */
  markSaved(sent?: T): void;
}

/**
 * Asks before a page with unsaved input is left: by a link or the back button (the route needs `ltUnsavedChangesGuard`
 * from `@lenne.tech/ng-base/ui/provide`), by a reload or by closing the tab (the browser shows its own text there).
 * Call it in the injection context of the page or of a component on it. A form in a dialog belongs to no route: ask
 * `confirmLeave()` before closing it.
 *
 * @example
 * protected readonly model = signal({ name: '' });
 * private readonly unsaved = injectLtUnsavedChanges({ save: () => this.save(), state: this.model });
 *
 * protected async save(): Promise<void> {
 *   const sent = this.model(); // what is typed while the request runs is not saved yet
 *   await this.users.update(sent); // throws when it fails: the page stays open
 *   this.unsaved.markSaved(sent);
 * }
 */
export function injectLtUnsavedChanges<T = unknown>(options: LtUnsavedChangesOptions<T>): LtUnsavedChanges<T> {
  const destroyRef = inject(DestroyRef);
  const i18n = injectLtUiI18n();
  const overlay = inject(LtOverlayService);
  const route = inject(ActivatedRoute, { optional: true });
  const router = inject(Router, { optional: true });
  const toast = inject(LtToastService);

  const serialize = (): string => ltSerializeFormState(options.state?.());
  const saved = signal(untracked(serialize));
  const compare = (): boolean => (options.dirty ? options.dirty() : serialize() !== saved());
  const isDirty = computed(compare);
  // Read afresh on every decision: a state that is not a signal would leave the computed behind.
  const hasChanges = (): boolean => untracked(compare);

  async function askUser(leavingPage: boolean): Promise<LtUnsavedChoice> {
    if (options.ask) {
      return options.ask({ canSave: !!options.save });
    }
    const texts = {
      cancelLabel: i18n.t(leavingPage ? 'lt.ui.unsavedStay' : 'lt.ui.unsavedKeepEditing'),
      description: i18n.t(leavingPage ? 'lt.ui.unsavedDescription' : 'lt.ui.unsavedReplaceDescription'),
      title: i18n.t('lt.ui.unsavedTitle'),
    };
    const discardLabel = i18n.t('lt.ui.unsavedDiscard');
    if (!options.save) {
      return (await overlay.confirm({ ...texts, confirmLabel: discardLabel, destructive: true })) ? 'discard' : 'stay';
    }
    const answer = await overlay.choose({ ...texts, alternativeLabel: discardLabel, confirmLabel: i18n.t('lt.ui.unsavedSave') });
    return answer === 'confirm' ? 'save' : answer === 'alternative' ? 'discard' : 'stay';
  }

  /** `false` unless the input is safe or given up: whatever goes wrong here, it must not be lost. */
  async function decide(leavingPage: boolean): Promise<boolean> {
    let choice: LtUnsavedChoice;
    try {
      choice = await askUser(leavingPage);
    } catch (error) {
      console.error('[injectLtUnsavedChanges] The question could not be shown, the page stays open.', error);
      return false;
    }
    if (choice !== 'save') {
      return choice === 'discard';
    }
    try {
      if ((await options.save?.()) === false) {
        return false;
      }
    } catch (error) {
      console.error('[injectLtUnsavedChanges] Saving failed, the page stays open.', error);
      toast.error(i18n.t('lt.ui.unsavedSaveFailed'));
      return false;
    }
    // A `save` that reports its error itself returns as if all was well. The changes tell the truth.
    if (hasChanges()) {
      if (isDevMode()) {
        console.warn(
          '[injectLtUnsavedChanges] `save` returned, but there are still changes, so the page stays open. Call `markSaved()` after saving, or answer `false` when it failed.',
        );
      }
      return false;
    }
    return true;
  }

  // A second attempt while the dialog is open (the back button) waits for the same answer.
  let deciding: Promise<boolean> | undefined;
  function confirm(leavingPage: boolean): Promise<boolean> {
    if (!hasChanges()) {
      return Promise.resolve(true);
    }
    deciding ??= decide(leavingPage).finally(() => (deciding = undefined));
    return deciding;
  }

  // The answer counts for one navigation and for the input it was given for. A redirect after it runs the guards again
  // and must not ask twice. With `dirty` alone there is no input to compare: there it ends with the next entry on the page.
  let released: string | undefined;
  const askAgain = (): void => {
    released = undefined;
  };

  if (router && route) {
    const currentNavigation = (): number | undefined => untracked(router.currentNavigation)?.id;
    router.events.pipe(takeUntilDestroyed(destroyRef)).subscribe((event) => {
      const ended =
        event instanceof NavigationEnd ||
        event instanceof NavigationError ||
        event instanceof NavigationSkipped ||
        (event instanceof NavigationCancel && event.code !== NavigationCancellationCode.Redirect);
      if (ended) {
        askAgain();
      }
    });
    const unregister = inject(LtUnsavedChangesRegistry).register({
      askAgain,
      mayLeave: async () => {
        // Without changes nothing was answered: input typed while a slow navigation is pending still asks.
        if (!hasChanges() || released === untracked(serialize)) {
          return true;
        }
        const navigation = currentNavigation();
        const leave = await confirm(true);
        // The answer for a navigation another one replaced meanwhile must not release a later one.
        // After saving there is nothing to release: what is typed then asks again, also with `dirty` alone.
        if (leave && hasChanges() && navigation === currentNavigation()) {
          released = untracked(serialize);
        }
        return leave;
      },
      route,
    });
    destroyRef.onDestroy(unregister);
    // A parent's guard is skipped while the user moves between the pages below it, unless it always runs.
    const asksOnEveryWayOut = ({ routeConfig }: ActivatedRouteSnapshot): boolean =>
      !!routeConfig?.canDeactivate?.includes(ltUnsavedChangesGuard) && (routeConfig === route.snapshot.routeConfig || routeConfig.runGuardsAndResolvers === 'always');
    if (isDevMode() && route.snapshot?.routeConfig && !route.snapshot.pathFromRoot.some(asksOnEveryWayOut)) {
      console.warn(
        `[injectLtUnsavedChanges] The route "${route.snapshot.routeConfig.path ?? ''}" has no \`canDeactivate: [ltUnsavedChangesGuard]\` of its own (@lenne.tech/ng-base/ui/provide): links and the back button can leave the page without asking.`,
      );
    }
  }

  const view = isPlatformBrowser(inject(PLATFORM_ID)) ? inject(DOCUMENT).defaultView : null;
  if (view) {
    // Browsers show their own text here and allow no other.
    const onBeforeUnload = (event: BeforeUnloadEvent): void => {
      // Signing out may load the login page anew: what was answered before is not asked a second time.
      if (hasChanges() && released !== untracked(serialize)) {
        event.preventDefault();
      }
    };
    const entryEvents = options.state ? [] : ['input', 'change'];
    view.addEventListener('beforeunload', onBeforeUnload);
    entryEvents.forEach((name) => view.addEventListener(name, askAgain, true));
    destroyRef.onDestroy(() => {
      view.removeEventListener('beforeunload', onBeforeUnload);
      entryEvents.forEach((name) => view.removeEventListener(name, askAgain, true));
    });
  }

  return {
    confirmLeave: () => confirm(false),
    isDirty,
    markSaved: (sent?: T) => saved.set(sent === undefined ? untracked(serialize) : ltSerializeFormState(sent)),
  };
}
