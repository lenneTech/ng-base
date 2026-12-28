import { inject, Service } from '@angular/core';
import type { ActivatedRoute, ActivatedRouteSnapshot, CanDeactivateFn } from '@angular/router';

/** A form registered by `injectLtUnsavedChanges()`. */
export interface LtUnsavedChangesEntry {
  /** Whether the page may be left; asks the user when input would be lost. */
  mayLeave(): Promise<boolean>;
  /** The route the form's page belongs to. */
  readonly route: ActivatedRoute;
}

/** The forms on the open pages. Connects `injectLtUnsavedChanges()` with {@link ltUnsavedChangesGuard}; not meant for app code. */
@Service()
export class LtUnsavedChangesRegistry {
  private readonly entries = new Set<LtUnsavedChangesEntry>();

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
