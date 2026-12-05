/**
 * The version people read: `<Major>.<Minor>.<Build>`.
 *
 * Every image carries two build values from the CI (the cluster deploy pipeline, the lt-monorepo CI on TurboOps),
 * neither from the repository: the commit (`APP_VERSION_COMMIT`), which machines compare, and the build number
 * (`APP_VERSION_BUILD`), the project's CI pipeline counter, which always increases. Major.Minor come from `package.json`
 * and are raised by hand; the build number takes the patch position. A promotion dev → test → main reuses the image, so
 * every stage shows the same version. Without a build number (local dev, a build outside the lt pipelines) the version
 * stays unchanged. nuxt-base-starter (`shared/utils/build-version.ts`) and nest-server (`composeVersion`) compose it the
 * same way.
 */

/**
 * The build number as a plain digit string, or `''` when there is none.
 *
 * Takes `unknown`: a runtime config passed to `provideLtNgBase({ runtime })` may carry it as a number, and a platform
 * may hand over a blanked variable as `''`.
 */
export function normalizeLtBuildNumber(value: unknown): string {
  const text = typeof value === 'number' ? String(value) : typeof value === 'string' ? value.trim() : '';
  return /^\d+$/.test(text) ? text : '';
}

/**
 * `<Major>.<Minor>.<Build>` from the version (e.g. package.json) and the build number. Returns the version unchanged
 * without a usable build number or when it is not a `<major>.<minor>…` version; a missing version counts as `0.0.0`.
 */
export function composeLtVersion(version: unknown, build: unknown): string {
  const base = typeof version === 'string' && version.trim() ? version.trim() : '0.0.0';
  const buildNumber = normalizeLtBuildNumber(build);
  const match = /^(\d+)\.(\d+)/.exec(base);
  return match && buildNumber ? `${match[1]}.${match[2]}.${buildNumber}` : base;
}
