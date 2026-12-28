import { inject, Service } from '@angular/core';
import { type ActivatedRoute, type ActivatedRouteSnapshot, type CanDeactivateFn, Router } from '@angular/router';

/** A form registered by `injectLtUnsavedChanges()`. */
export interface LtUnsavedChangesEntry {
  /** Forget the last answer: the page stays open after all. */
  askAgain?(): void;
  /** Whether the page may be left; asks the user when input would be lost. */
  mayLeave(): Promise<boolean>;
  /** The route the form's page belongs to. */
  readonly route: ActivatedRoute;
}

/**
 * The forms on the open pages. Connects `injectLtUnsavedChanges()` with {@link ltUnsavedChangesGuard}. App code needs only
 * {@link confirmLeave}.
 */
@Service()
export class LtUnsavedChangesRegistry {
  private readonly entries = new Set<LtUnsavedChangesEntry>();
  private readonly router = inject(Router);

  /**
   * Ask about unsaved input on the open pages before a step that ends in leaving them, such as signing out: the guard
   * would ask on the way to the login page, when the session is gone and "save" is refused. `true`: go on. The answer
   * also counts for the next navigation, unless the input changes before it (a form with `dirty` alone notices `input` and `change` events only). A
   * page a `RouteReuseStrategy` only keeps in memory is not asked about.
   *
   * @example
   * if (await this.unsavedChanges.confirmLeave()) {
   *   await this.auth.signOut();
   *   await this.router.navigateByUrl('/auth/login');
   * }
   */
  async confirmLeave(): Promise<boolean> {
    const open = openRoutes(this.router.routerState.root);
    const entries = [...this.entries].filter(({ route }) => open.has(route));
    for (const entry of entries) {
      if (!(await entry.mayLeave())) {
        // No navigation ends here that would take back what was answered for the forms before.
        entries.forEach((other) => other.askAgain?.());
        return false;
      }
    }
    return true;
  }

  /** Add a form; returns the function that removes it. */
  register(entry: LtUnsavedChangesEntry): () => void {
    this.entries.add(entry);
    return () => void this.entries.delete(entry);
  }

  /** The forms on the page of `route` and on the pages below it. */
  below(route: ActivatedRouteSnapshot): LtUnsavedChangesEntry[] {
    return [...this.entries].filter((entry) => entry.route.snapshot.pathFromRoot.some((parent) => parent.routeConfig === route.routeConfig));
  }
}

/** `route` and every route shown below it. */
function openRoutes(route: ActivatedRoute): Set<ActivatedRoute> {
  return new Set([route, ...route.children.flatMap((child) => [...openRoutes(child)])]);
}

/** The path of a router URL, without query and hash. */
function pathOf(url: string): string {
  return url.split(/[?#]/, 1)[0] ?? '';
}

/**
 * `canDeactivate` guard for pages that use `injectLtUnsavedChanges()` (`@lenne.tech/ng-base/ui`): asks before input is
 * lost. Put it on the route of the page with the form: on a parent route the router skips it while the user moves between
 * the pages below. A new query or hash keeps the page and its input, so it does not ask then.
 *
 * @example
 * { path: 'profile', canDeactivate: [ltUnsavedChangesGuard], loadComponent: … }
 */
export const ltUnsavedChangesGuard: CanDeactivateFn<unknown> = async (_component, route, currentState, nextState) => {
  if (pathOf(currentState.url) === pathOf(nextState.url)) {
    return true;
  }
  for (const entry of inject(LtUnsavedChangesRegistry).below(route)) {
    if (!(await entry.mayLeave())) {
      return false;
    }
  }
  return true;
};
