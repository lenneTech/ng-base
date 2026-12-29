# Changelog

All notable changes to `@lenne.tech/ng-base` are documented here. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/). Versions are `MAJOR.MINOR.PATCH`: MAJOR is the Angular major
and never moves for a breaking change, MINOR is a change an app has to act on when it updates (with a guide in
[migration-guides/](migration-guides/)), PATCH a fix, improvement or addition an app takes over as is.

The history up to 18.x (Bootstrap, Apollo/GraphQL, legacy JWT auth) is reachable via the tag `v18.1.3` and the git
history; that line is not maintained any more.

## [Unreleased]

### Fixed

- `hlm-combobox-trigger` stays readable with a filled `variant`: arrow and placeholder were always muted grey, next to
  invisible on `default`. They now take the text colour of the button, and stay grey with `outline` (the default) and
  `ghost`.

## [22.3.7] - 2026-12-29

Text colour classes on icons take effect. Apps take the update over as is; look once at icons that carry a colour class,
because they may show it for the first time. Built and tested against Angular 22.3.4.

### Fixed

- Text colour classes on icons apply: `<ng-icon class="text-destructive">` kept the colour of the surrounding text, because
  `@ng-icons/core` sets the icon colour in a CSS layer that came after Tailwind's utilities. Fixed in
  `ui/styles/core.css`, apps change nothing. Colour classes that had no effect so far become visible, in the library for
  example the grey arrow of a native select, the upload icons and the coloured icons of the bug report timeline.

## [22.3.6] - 2026-12-29

Asks about unsaved input before signing out, and no longer counts an answer for input typed after it. Apps take the update
over as is; an app that uses `injectLtUnsavedChanges()` should ask before signing out as well. Built and tested against
Angular 22.3.4 and nest-server 12.24.5.

### Added

- Unsaved changes on signing out: `LtUnsavedChangesRegistry.confirmLeave()` (`@lenne.tech/ng-base/ui/provide`) asks for
  every form on the open pages before the session ends, when "save" still works. Counterpart of `useLtConfirmLeave()` in
  nuxt-extensions 4.1.8. See [docs/5.ui.md](docs/5.ui.md#unsaved-changes).

### Changed

- `confirmLeave()` of `injectLtUnsavedChanges()` no longer speaks of leaving the page: "Wenn du jetzt fortfährst, gehen
  deine Änderungen verloren." with "Weiter bearbeiten". Links and the back button ask as before.

### Fixed

- An answer to the question counts only for the input it was given for: what is typed afterwards is asked about again.
- After such an answer the browser no longer adds its own question when the app reloads the page.

## [22.3.5] - 2026-12-28

Asks before unsaved input is lost, for pages that switch it on. Apps take the update over as is. Built and tested against
Angular 22.3.4 and nest-server 12.24.2.

### Added

- Unsaved changes: `injectLtUnsavedChanges({ state, save })` (`@lenne.tech/ng-base/ui`) asks before a page with unsaved
  input is left, by a link, the back button, a reload or closing the tab. The route carries `ltUnsavedChangesGuard`
  (`@lenne.tech/ng-base/ui/provide`). Counterpart of `useLtUnsavedChanges()` in nuxt-extensions 4.1.6. See
  [docs/5.ui.md](docs/5.ui.md#unsaved-changes).
- `LtOverlayService.choose()`: a question with three answers, next to `confirm()`.

## [22.3.4] - 2026-12-28

Image URLs in the size a page shows them, for APIs on nest-server 12.24.1 that switch it on. Apps take the update over as
is. Built and tested against Angular 22.3.4 and nest-server 12.24.1.

### Added

- Images in the size they are shown: `LtFileService.getImageUrl(id, width)` and `getImageSrcset(id, { maxWidth })` point
  at the smaller versions nest-server creates with `file.imageVariants` (12.24.1 or later, off by default there). A
  project with its own widths names them in `provideLtFiles({ imageVariants: { widths } })`. An API without the feature
  answers with the stored image. See [docs/4.nest-server.md](docs/4.nest-server.md).

### Changed

- CI only: third-party GitHub Actions are pinned to a commit, and the GitHub release is created with `gh`.

## [22.3.3] - 2026-12-25

Maintenance release: the library code is the same as in 22.3.2. Apps take the update over as is. Built and tested against
Angular 22.3.4 and nest-server 12.22.1.

### Changed

- Docs: a 2FA page of your own keeps the names of the second factors in its history entry. `twoFactorMethods()` is empty
  after a reload, and a phone browser reloads a tab it dropped while the user read the mail. ng-base-starter shows how,
  see [docs/3.authentication.md](docs/3.authentication.md).
- Dependencies (development only): `better-auth` and `@better-auth/passkey` 1.7.32, `@angular/cdk` 22.3.5. The peer
  ranges stay as they are.

### Security

- `ws` 8.23.4 in the lockfile. Only the test tooling of this repository uses it, the published package does not contain it.

## [22.3.2] - 2026-12-23

Two-factor sign-in with a code by e-mail, for APIs on nest-server 12.20.1 that switch it on. Apps take the update over as
is: without `betterAuth.twoFactor.otp` in the API nothing changes. To offer the e-mail code, extend the 2FA page as
described in [docs/3.authentication.md](docs/3.authentication.md). Built and tested against Angular 22.3.4 and
nest-server 12.20.1.

### Added

- Auth: two-factor codes by e-mail (nest-server 12.20.1 with `betterAuth.twoFactor.otp`).
  - `LtAuthService.twoFactorMethods()` holds the second factors a waiting sign-in names (`['otp']`, `['totp']` or both;
    `['totp']` from an API before 12.20.1), set before the navigation to the 2FA page. Offer the e-mail code only where
    the list contains `'otp'`.
  - `twoFactor.sendOtp()` mails a code, `twoFactor.verifyOtp()` finishes the sign-in like `verifyTotp()` (same signature,
    the session token never reaches a cookie).
  - `twoFactor.enable({ password, method: 'otp' })` turns 2FA on at once, answers `{ method: 'otp' }` (with
    `backupCodes` where the API creates them) and stores the user with `twoFactorEnabled: true`. `enable()` answers a
    type per `method`.
  - The client (`getClient()`) has `sendOtp` and `verifyOtp` as well, and `readLtAuthAnswer()` reads `twoFactorMethods`.
    New types: `LtTwoFactorMethod`, `LtTwoFactorOtpEnableResult`, `LtTwoFactorEnableAnswer`.

### Changed

- Dependencies: Angular 22.3.4 (CLI, build and SSR 22.3.2), `better-auth` and `@better-auth/passkey` 1.7.31, `@ng-icons`
  36.2.1, `tw-animate-css` 1.5.0, `@playwright/test` 1.66.1, oxlint 1.99.0, oxfmt 0.84.0. The peer ranges stay as they
  are.

### Security

- `domutils` 4.1.2 and `semver` 7.8.6 in the lockfile (two high and five moderate advisories in the SSR and build
  toolchain). `domutils` reaches apps through `@angular/ssr`: run `pnpm update domutils --depth Infinity` in an app whose
  `pnpm audit` reports it.

## [22.3.1] - 2026-12-13

A JWT mode against an API whose feature flags carry no `jwt` flag goes back to the session cookie instead of failing
every request. nest-server is not such an API, so setups on nest-server see no change. Apps take it over as is. Built
and tested against Angular 22.3.3 and nest-server 12.16.0.

### Fixed

- Auth: a JWT mode against an API whose `/iam/features` answer carries no `jwt` flag no longer gets stuck. Before,
  every request sent the expired bearer and failed with 401, while the session check found the session alive through
  the cookie and kept the user signed in, also across reloads. nest-server is not affected: from 11.13.0 on it reports
  `jwt: true` or `jwt: false` (and `jwt: false` already ended a stored JWT mode in 22.3.0); before 11.13.0 it has no
  REST `/iam/features`, the request fails, and a JWT mode stored there stays until the user signs out, as before (JWT
  mode needs nest-server 11.13.0 or later). Now, when a 401 finds the session alive and
  `GET /iam/get-session` with the cookie alone proves it, the JWT is deleted and the store goes on in cookie mode,
  keeping the user. An API that reports `jwt: true` (always the case with `cookies: false`) keeps JWT mode when a JWT
  renewal fails, and so do flags that never arrived: nest-server also accepts the `lt-jwt-token` cookie as a
  credential, so on a shared host the check could not tell the session cookie from the JWT. A sign-out or another
  sign-in during that check changes nothing. The same fix is prepared for nuxt-extensions 4.1.1.

### Changed

- Dependencies (development only): `@playwright/test` 1.66.0 and `postcss` 8.5.35. TypeScript stays on 6.0, the range
  Angular 22.3 supports.

## [22.3.0] - 2026-12-11

The session cookie is the default transport and the JWT the API's opt-in, the same as nuxt-extensions 4.1.0. Apps on
the session cookie do nothing; an app that needs a JWT checks that its API reports `jwt: true` (nest-server 11.13.0 or
later with `betterAuth.jwt` on; from nest-server 12.16.0 on that is the default only with `cookies: false`). Migration
guide: [22.2.x → 22.3.0](migration-guides/22.2.x-to-22.3.0.md). Built and tested against Angular 22.3.3 and
nest-server 12.16.0.

### Changed

- Auth: the httpOnly session cookie is the default transport, and a JWT is the API's explicit opt-in. ng-base asks
  `GET /iam/token` only when `GET /iam/features` reports `jwt: true` (nest-server with `betterAuth.jwt` on): for the
  background JWT after a sign-in, the switch to JWT mode on a 401, and `switchToJwtMode()`. A missing flag or a failed
  features request means no JWT (before: only `jwt: false` did); the JWT decision waits for the flags and requests them
  when none were asked yet. A JWT in a sign-in answer (nest-server with `cookies: false`) still switches to JWT mode.
- Auth: an API that reports `jwt: false` has a stored `lt-jwt-token` deleted (live answer or the flags transferred from
  SSR), and the store goes back to cookie mode, keeping the user.
- Auth: when the API reports `jwt: true` but `/iam/token` fails with anything but 401 or 403 (another status, an answer
  without a JWT, a network or CORS error), one console warning names it, instead of a silent fallback to the cookie.
- Same behaviour as nuxt-extensions; part of the stack-wide decision that nest-server switches JWT off by default
  (12.16.0: JWT only with `cookies: false` or an explicit `betterAuth.jwt`).
- Dependencies: Angular 22.3.3 (CLI, build and SSR 22.3.1), `@types/node` 24.19.5, and `css-what` 8.1.0 in the
  lockfile (three moderate advisories in the SSR and build toolchain). The peer ranges stay as they are. Root
  `engines.node` `^22.24.0 || ^24.24.0 || >=26.15.0`, the Node security releases nest-server 12.16.0 and the starters
  require.

## [22.2.2] - 2026-12-09

The hover card no longer flickers when it closes, Better Auth moves to 1.7.30 and Spartan brain to 1.11.3, and the
docs explain how Better Auth's rate limit treats SSR requests. Apps take it over as is.

### Fixed

- `/ui`: the hover card no longer flickers at the end of its closing animation. The helm layer is regenerated from
  Spartan CLI 1.11.3 (`hlm-hover-card-content` keeps the last frame of its exit animation), and
  `ui/styles/components/hover-card.css` follows.

### Changed

- Dependencies: better-auth and `@better-auth/passkey` 1.7.30, `@spartan-ng/brain` 1.11.3 (the versions ng-base builds
  and tests against). The peer ranges stay `>=1.7.16 <1.8.0` and `@spartan-ng/brain >=1.11.2`.
- Docs: README ("Server-side rendering") and `docs/4.nest-server.md` explain Better Auth's rate limit for SSR requests,
  which reach the API without the visitor's IP: no Better Auth route in SSR code that every visitor can trigger
  (nest-server's `GET <basePath>/session` instead), no client IP forwarded from SSR without `trustProxy` and a single
  replacing address, and `NG_PUBLIC_API_PROXY` off on deployed stages, since `ltApiProxy()` does not pass
  `X-Forwarded-For` on. ng-base's own SSR requests stay out of Better Auth's limiter; nest-server's own limiter
  (`IAM_RATE_LIMIT_MAX`) skips their `GET <basePath>/features` by default since 12.15.4 (11.46.14), and a project
  with its own `skipEndpoints` keeps `/features` in it. The counterpart of the nuxt-extensions note.

## [22.2.1] - 2026-12-05

The build identity carries the build number, the CI pipeline counter, next to the commit: `/api/build-identity` reports
the version as `<Major>.<Minor>.<Build>`, as nuxt-base-starter and nest-server 12.14.0 do. Built and tested against
Angular 22.3.2. Apps take it over as is.

### Added

- `/server`: `ltBuildIdentity()` answers `{ build, commit, version }`. `build` is the build number from
  `NG_PUBLIC_APP_BUILD`, else the prefix-free `APP_VERSION_BUILD` (the Docker build arg of the cluster deploy
  pipeline and the lt-monorepo CI; a platform may blank the public variable), digits only, `''` without one. With a build number
  `version` becomes `<Major>.<Minor>.<Build>` (`1.4.0` and build `1875` → `1.4.1875`); without one it stays as before.
  The commit stays what the drift check compares. New: `resolveLtBuildNumber()`, and `appBuild` in the runtime config
  (`readLtRuntimeConfigFromEnv()`).
- `@lenne.tech/ng-base`: `composeLtVersion(version, build)` and `normalizeLtBuildNumber(value)`, for an app that
  shows the version from the runtime config.

### Changed

- Dependencies: Angular 22.3.2 (`@angular/cdk` and the framework packages; `@angular/cli`, `@angular/build` and
  `@angular/ssr` stay on 22.3.0, the latest). The peers stay `^22.2.0`.

## [22.2.0] - 2026-12-05

ng-base is built with the library builder of Angular CLI 22.3 (`@angular/build:library`) and its Spartan helm layer is
regenerated from the Spartan 1.11.2 templates. Apps have to act on two things, hence a MINOR release: the peer
`@spartan-ng/brain` is now `>=1.11.2`, and vendor mode needs lt CLI 1.61.3 and lt-dev 8.42.3 before the sync; see
[migration-guides/22.1.x-to-22.2.0.md](migration-guides/22.1.x-to-22.2.0.md). Also a sign-out fix and the
dependency maintenance.

### Breaking

- `/ui`: peer `@spartan-ng/brain` `>=1.11.2 <2.0.0` (was `>=1.9.0 <2.0.0`). The helm layer is regenerated from the
  `@spartan-ng/cli` 1.11.2 templates (style vega, before 1.9.0) and uses the brain API of that release. The lenne.Tech
  patches (`aria-invalid` follows the error state, toasts raised before the deferred toaster rendered) are kept.
- Vendor mode: the library declares its entry points in `projects/ng-base/package.json#exports`
  (`"./<entry>": "./<entry>/src/public-api.ts"`); the `ng-package.json` files are gone. The lt CLI derives the vendored
  `tsconfig` paths from these exports from 1.61.3 on and writes `src/core/ng-base.exports.json` instead of
  keeping `ng-package.json` files; the lt-dev plugin's core sync reads them from 8.42.3 on. Older versions
  of either cannot vendor or sync 22.2.0.

### Changed

- Build: `@angular/build:library` instead of ng-packagr (Angular CLI 22.3 generates libraries only with it). The
  published package keeps its `exports` map, entry bundles and typings; `tslib` is no longer a dependency (no bundle
  imported it). The workspace follows the 22.3 scaffold again (`sourceRoot: projects/ng-base`, no
  `tsconfig.lib.prod.json`), and `pnpm run check:baseline` checks the entry points against `package.json#exports` and
  fails on a leftover `ng-package.json`.
- `/ui`: `cn` (shadcn's drop-in for `clsx` + `tailwind-merge`) replaces `clsx` and `tailwind-merge` as a dependency;
  `hlm()` and `classes()` keep their signatures. The Spartan templates bring fixes to the date pickers, pagination,
  sidebar service, radio group, input OTP and the `aria-invalid`/`aria-describedby` inputs of input and textarea.
- Tests: `pnpm test` runs the 26 specs of the primary entry point (`projects/ng-base/src/lib/**`) again. The test
  include `../**/*.spec.ts` relative to `projects/ng-base/src` had left them out of every run; they pass.
- Dependencies: Angular 22.3.0 (peers stay `^22.2.0`), `@spartan-ng/brain` 1.11.2, `better-auth` and
  `@better-auth/passkey` 1.7.29 (development; the peer range stays `>=1.7.16 <1.8.0`), `@ng-icons/*` 36.2.0, and in
  development oxfmt 0.81.0 (formats Angular templates), oxlint 1.96.0, vitest 5.1.2, `@playwright/test` 1.65.2,
  `@types/node` 24.19.4. Root `engines.node` `^22.23.5 || ^24.22.3 || >=26.13.1`, as in the starters.

### Fixed

- `/auth/provide`, `/auth`: a sign-out stays a sign-out when a session check answers late. `validateSession()` (app
  start, layouts, callback and passkey pages), `loadSessionUser()` and the JWT requests wrote the answer of a
  `GET /iam/get-session` or `GET /iam/token` sent while the session was still alive even when it arrived after
  `signOut()`: the `lt-auth-state` cookie held the user again, the next full load of `/auth/login` was sent to the app
  by the SSR guest guard and the page showed a signed-in shell for a dead session (in JWT mode the window is wider,
  since the bearer is awaited before get-session goes out). Such answers are now dropped once the session ended or
  changed hands (`clearUser()`, `signOut()`, a sign-in as another user), and a late "no session" answer no longer signs
  out a user who signed in meanwhile. Updates of the same user (`setUser({ ...user, twoFactorEnabled })`) keep JWT
  refreshes in flight. Apps take it over as is.

## [22.1.5] - 2026-11-26

A toast raised before the deferred toaster has rendered is no longer lost, for example the warning of a page that
redirects on a direct visit. Tested against nest-server 12.11.2. Apps take it over as is.

### Fixed

- `/ui/provide`, `/ui`: a toast raised before the deferred `<hlm-toaster />` has rendered is no longer lost. Spartan's
  toaster empties the toast state when it is created, so with the toaster in a `@defer` block (as this README advises)
  every toast of the first moments of a page load disappeared, for example the warning of a page that redirects on a
  direct visit. In the browser such toasts now wait until a toaster has rendered and then appear in order, each once;
  `<hlm-toaster>` reports its first render through the new `ltToasterRendered()` (for the toaster, not for app code).
  An app that renders `<brn-sonner-toaster>` without `<hlm-toaster>` gets its toasts handed over at once, as before.
  Apps take it over as is.

### Changed

- Dependencies: `@types/node` 24.19.3 (development only). Angular stays on 22.2.x, `better-auth` and
  `@better-auth/passkey` on 1.7.19.

## [22.1.4] - 2026-11-26

An app no longer looks signed in after its session ended on the server, level with nuxt-extensions 4.0.6. Tested
against nest-server 12.11.2 in cookie and JWT mode. Apps take it over as is.

### Fixed

- `/auth/provide`: `validateSession()` no longer trusts a cached user when `GET /iam/get-session` answers that no
  session exists (401, 403, or neither user nor session). The session had expired or was deleted on the server, yet the
  app looked signed in (guards, header) until the first protected request failed with 401. Now the user is signed out
  and the call answers `false`. A timeout, a network error or another failure decides nothing and keeps the user, and so
  does JWT mode with a stored JWT. Level with nuxt-extensions 4.0.6. The next request that fails with 401 still sends
  the user to the login page, as before, and the next navigation to a guarded page does too. Apps take it over as is.

### Changed

- Dependencies: `@spartan-ng/brain` 1.10.1 (within the peer range `>=1.9.0 <2.0.0`), `@axe-core/playwright` 4.14.1,
  lockfile refresh. Angular stays on 22.2.x, `better-auth` and `@better-auth/passkey` on 1.7.19 (peer range unchanged).

## [22.1.3] - 2026-11-24

No `/iam/token` request against an API without JWT, and the JWT of a session nest-server 12.11 replaces is kept, level
with nuxt-extensions 4.0.4 and 4.0.5. Tested against nest-server 12.11.1, built with Angular 22.2.7. Apps take it over
as is.

### Fixed

- `/auth/provide`: an API that reports `jwt: false` in `GET /iam/features` (nest-server with `betterAuth.jwt: false`,
  whose `/iam/token` answers 404) is no longer asked for a JWT. Before, every sign-in, session check and 401 in cookie
  mode cost one `/iam/token` request with a 404 in the console. A JWT request at app start waits for a features request
  still on its way; an API that reports `jwt: true` or no `jwt` flag, and a failed features request, keep today's
  behaviour. Level with nuxt-extensions 4.0.4.
- `/auth`: `setUser(user)` without a mode no longer leaves JWT mode when it updates the signed-in user (same `id`). A
  settings page that calls `setUser({ ...user, twoFactorEnabled: true })` after switching 2FA on sent its next request
  without the bearer; against `cookies: false` that request failed. Another user still starts on the cookie session,
  and an explicit mode still wins.
- `/auth`: `LtAuthService.twoFactor.enable()` / `disable()` and `changePassword({ revokeOtherSessions: true })` take
  the JWT of the session they replace: a JWT-shaped `token` in the answer replaces the stored JWT (mode unchanged, no
  `/iam/token`). Any other token is removed from these answers, on `LtAuthService` and on `getClient()`; the stateless
  `getClient()` returns a JWT to its caller and stores nothing (nuxt-extensions 4.0.5 stores it in `useLtAuthClient()`
  too, see the README's differences). nest-server 12.11 binds a JWT to its session, so with `cookies: false` the old JWT
  was dead after these calls. `change-password` puts the new session's token into its answer; `two-factor/enable` and
  `disable` do from nest-server 12.11.1, and against 12.11.0 nothing changes for them.

### Changed

- Tested against nest-server 12.11.0 and 12.11.1 in cookie and JWT mode; nothing to change in an app. A JWT is bound to
  its session there: switching 2FA on or off replaces the session, and the service takes the new session's JWT from the
  answer (`twoFactor.verifyTotp()` already did; unit tests and E2E steps after switching 2FA on and off now hold it, the
  playground can switch 2FA off for that). With `cookies: false` every user signs in once more after the API update,
  since a JWT issued before it answers 401.
- Docs: the ID-token form of `signIn.social()` needs `disableIdTokenSignIn: false` on the provider since nest-server
  12.11.0 (else `ID_TOKEN_NOT_SUPPORTED`; the redirect form is unaffected), and `emailAndPassword` in `/iam/features`
  tells a login page whether to show its email form.
- Dependencies: Angular 22.2.7 (`@angular/build`, `cli` and `ssr` 22.2.8), `@spartan-ng/brain` 1.10.0 (no export
  removed; `aria-invalid` now follows the error state, which the helm layer already did), tailwind-merge 3.7.1, and a
  lockfile refresh within the existing ranges; the built bundles are unchanged. Development: oxlint 1.95.0, oxfmt 0.80.0,
  oxlint-tsgolint 7.0.2008 and pnpm 11.29.0, as in ng-base-starter and nuxt-extensions. Angular 22.3 is left out on
  purpose: its CLI scaffolds libraries with the new `@angular/build:library` builder instead of ng-packagr, and that
  move is a decision of its own. Still tested against better-auth 1.7.19; the peer ranges are unchanged.

## [22.1.2] - 2026-11-19

Sign-in through a social provider, level with nuxt-extensions PR #34 (`signIn.social` and no inline image in the auth
state), built with Angular 22.2.6. Apps take it over as is.

### Added

- `/auth`: `LtAuthService.signIn.social(params, options?)` and `getClient().signIn.social()` sign in through a provider
  the API configured (`betterAuth.socialProviders` in nest-server, e.g. Microsoft Entra ID for single sign-on) on
  `POST /iam/sign-in/social`. A redirect answer leaves the page and stores nothing; an ID-token answer signs the user in
  like the 2FA step (JWT mode when the API answers a JWT, otherwise the cookie session plus a JWT from `/iam/token`), and
  Better Auth's opaque session token is never stored or returned. Relative `callbackURL`, `errorCallbackURL` and
  `newUserCallbackURL` become absolute app URLs (`NG_PUBLIC_SITE_URL`). Type `LtSocialSignInParams` in
  `/auth/provide`.
- `/auth/provide`: `/sign-in/social` is in `LT_AUTH_COOKIE_PATHS`, so a request through `fetchWithAuth` / `LT_FETCH`
  carries cookies there in JWT mode too (the Better Auth client sends `credentials: 'include'` itself). The route sets
  Better Auth's OAuth `state` cookie, which the provider's callback checks.

### Fixed

- `/auth`: an inline image (a `data:` URL in `user.image`) is never kept in the auth state. Better Auth's Microsoft
  provider stores the profile photo as one; a few KB of it pushed `lt-auth-state` past the browser's 4096 bytes, the
  browser dropped the cookie without an error, and the next page load read as a logout (with a silent sign-in on the
  login page: a loop). Every read and write of the auth state leaves it out; `user().image` is `undefined` for such a
  user, an `http(s)` URL or a path stays.
- `/auth`: the call options of `getClient()` methods that take parameters (`signIn.email`, `signUp.email`,
  `changePassword`, `requestPasswordReset`, `resetPassword`, `sendVerificationEmail`, `verifyEmail`, `twoFactor.*`)
  reach the request. They were wrapped as `{ fetchOptions }` in Better Auth's second argument, which Better Auth reads as
  the fetch options themselves, so `headers`, `signal` and the rest were dropped.

### Security

- `/auth`: with `throw: true` Better Auth answers the body instead of `{ data, error }`; `twoFactor.verifyTotp()`,
  `verifyBackupCode()` and `signIn.social()` drop the opaque session token from that body as well.

### Changed

- Built and tested with Angular 22.2.6 (CLI, build and SSR 22.2.7), `@angular/cdk` 22.3.0 and `ng-packagr` 22.3.0.
  The peer ranges stay as they are (`@angular/*` `^22.2.0`, better-auth `>=1.7.16 <1.8.0`); better-auth and
  `@better-auth/passkey` stay at 1.7.19, level with nuxt-extensions and nest-server-starter. The workspace no longer
  carries `luxon`, which the library never imported.

## [22.1.1] - 2026-11-11

No change in behaviour; apps take it over as is.

### Changed

- Docs: `LtApiUrlService.buildUrl()` and `baseUrl()` say plainly that they are for requests only. During SSR they
  return the internal `NG_API_URL`, which the browser cannot reach. API URLs that end up in the HTML (`src`, `href`,
  `srcset`, `poster`, CSS `url()`, meta tags) come from `buildBrowserUrl()` or `LtFileService.getFileUrl()` /
  `getDownloadUrl()`. The README ("Runtime configuration") and the agent notes shipped in `CLAUDE.md` carry the same
  rule.

### Tests

- `/files`: a server-platform spec renders an image and a download link with `NG_API_URL=http://api:3000` and fails as
  soon as that host appears in the HTML (public URL, dev proxy, and no public URL).
- Playground: the page `/demo/file-links` and an SSR E2E test that reads the real server-rendered HTML and expects the
  public API URL (or `/api` behind the proxy) in `src` and `href`, never the server-only one.

## [22.1.0] - 2026-11-11

ng-base level with `@lenne.tech/nuxt-extensions` 4.0.1 (1.26.0 to 4.0.1 compared). It contains one breaking change,
hence a MINOR release; see [migration-guides/22.0.x-to-22.1.0.md](migration-guides/22.0.x-to-22.1.0.md).

### Breaking

- `/auth`: `LtPasskeyAuthResult` has no `session` any more. It carried Better Auth's opaque session token, the value of
  the httpOnly `iam.session_token` cookie; `authenticateWithPasskey()` returns `{ success, error?, user? }`
  (nuxt-extensions 1.26.0).

### Security

- `/auth`: `twoFactor.verifyTotp()` / `verifyBackupCode()`, on `LtAuthService` and on `getClient()`, drop Better Auth's
  opaque session token from the answer they return; a JWT (nest-server with `cookies: false`) stays. A page that stored
  `data.token` after 2FA kept the session where every script could read it.

### Fixed

- `/files`: `getFileUrl()` and `getDownloadUrl()` return the URL the browser uses during SSR too (`NG_PUBLIC_API_URL`, or
  `/api` behind the dev proxy), so the server-only `NG_API_URL` never ends up in the HTML. `getFileInfo()` still fetches
  on `NG_API_URL` on the server.
- Texts: the unused keys `lt.auth.loggingOut`, `lt.auth.sessionExpired`, `lt.error.loadFailed`, `lt.ui.colorMode`,
  `lt.ui.colorModeDark`, `lt.ui.colorModeLight`, `lt.ui.colorModeSystem` and `lt.ui.datePlaceholder` are removed. `check`
  now fails on a key the code uses but no locale file defines, on a key no code uses, and on a key in one language only.

### Added

- `LtApiUrlService.buildBrowserUrl(path)`: the API URL the browser uses, also during SSR, for links in the HTML.
- `isLtJwtShaped(value)` in `/auth/provide`, the JWT test ng-base applies to every token it stores (nest-server's
  `isJwtShaped`; nuxt-extensions exports it from `/lib`).
- `/auth/provide`: a one-time warning when `provideLtAuth({ enableAdmin: true })` is set and `/iam/features` reports no
  admin plugin (admin calls answer 404, and ng-base does not hash the admin methods' passwords).
- `tailwindcss` `>=4.0.0` as optional peer dependency: the `/ui` styles and `lt-*` components are Tailwind 4 classes.
- README: "Server-side rendering: backend calls are anonymous", and the differences to nuxt-extensions brought up to
  4.0.1.

### Changed

- Tested against better-auth and `@better-auth/passkey` 1.7.19, agreed with nest-server and nuxt-extensions, which
  move to 1.7.19 as well (nest-server with 12.9.0); the peer range stays `>=1.7.16 <1.8.0`. An app that pins better-auth
  pins `better-auth`, `@better-auth/core` and `@better-auth/passkey` to the same version: passkey 1.7.19 requires
  `better-auth ^1.7.19`.

## [22.0.5] - 2026-11-09

### Changed

- Built and tested with Angular 22.2.5 and Tailwind CSS 4.3.5, and tested against better-auth and
  `@better-auth/passkey` 1.7.18. The peer ranges stay as they are (`@angular/core` `^22.2.0`, better-auth
  `>=1.7.16 <1.8.0` in lock-step with nest-server); nothing changes for apps.
- Releases go out through npm Trusted Publishing only: 22.0.4 proved the route, so the npm token fallback is gone.

## [22.0.4] - 2026-11-07

22.0.3 is left out on purpose. From this version on `ng-base-starter` carries the version of the ng-base it pins, and
the starter had already released 22.0.3 (with ng-base 22.0.2) before that rule. Versions follow the scheme above, which
all lenne.Tech base repositories now share.

### Changed

- Releases are published through npm Trusted Publishing (OIDC) instead of a long-lived npm token, still with
  provenance. Nothing changes for apps; a version published that way shows `trustedPublisher` in its `_npmUser` on the
  registry.

## [22.0.2] - 2026-11-07

### Fixed

- `/ui`: `HlmDatePicker` and `HlmMonthYearPicker` use strict equality (`value !== null && value !== undefined` instead
  of `value != null`, same behaviour), so an app that vendors ng-base no longer gets two `eqeqeq` lint warnings from
  its `src/core/`. Patched in `scripts/generate-helm.mjs`; ng-base now lints the generated helm layer with the rules an
  app applies to its vendored core, so such a warning fails here first.

## [22.0.1] - 2026-11-06

### Added

- `/ai`: `LtAiPromptsService.load({ includeDisabled: true })` loads the disabled prompts too, for management pages
  (`GET /ai/prompts?includeDisabled=true`, nest-server 12.7.0; older servers ignore the parameter). Mutations reload in
  the mode of the last load. `enabledPrompts` holds only the enabled ones, for chat pickers that share the service.

### Fixed

- `/auth/provide`: the JWT cookie (`lt-jwt-token`) holds the raw JWT, the form nest-server reads from the cookie.
  22.0.0 wrote it JSON-quoted (`"eyJ…"`), so the cookie never authenticated and nest-server logged
  `JWKS verification error` for every request that carried it (the header path kept the flows working). A quoted value
  of 22.0.0 is still read and rewritten raw; no action needed.
- `/ui`: `hlmInput` and `hlmTextarea` with Signal Forms announce `aria-invalid` (and set `data-invalid`) only in the
  error state, once touched or submitted, like the red border; an untouched empty required field was announced as
  invalid. Patched in `scripts/generate-helm.mjs`, so a regenerated helm layer keeps it.
- `/bug`: the README now says what the code does: `NG_PUBLIC_LT_BUG_ENABLED` switches the browser part and the endpoint.

### Changed

- CI and publish workflows run on `actions/checkout@v7`, `actions/setup-node@v7`, `actions/upload-artifact@v7`,
  `pnpm/action-setup@v6`, `softprops/action-gh-release@v3` (Node 24) and `ubuntu-26.04` (pinned instead of `ubuntu-latest`).

## [22.0.0] - 2026-11-06

Complete rebuild for Angular 22 and nest-server 12.5, the Angular counterpart of `@lenne.tech/nuxt-extensions` 1.25.0.
Nothing of the 18.x API is kept; see [migration-guides/18.x-to-22.0.0.md](migration-guides/18.x-to-22.0.0.md).

### Added

- Angular 22.2 workspace: library `projects/ng-base` (ng-packagr, partial compilation) and an SSR `playground` app.
- Core `@lenne.tech/ng-base`: `provideLtNgBase()`, runtime configuration from the `NG_*` environment per request
  (`REQUEST_CONTEXT` on the server, `<script id="ng-runtime-config">` in the browser), `LtApiUrlService` (SSR, dev proxy),
  shared `LT_FETCH`, SSR-aware `LtCookieService`, `ltSha256` and base64url helpers, `tw`, signal-based `LtI18nService`
  with de/en texts and an adapter token (each entry point registers its texts on first use, so only `lt.error.*` is in
  the initial bundle), `LtToastService` bridge, `LtErrorTranslationService` (`#LTNS_xxxx`), API URL
  check, pre-hydration input preservation and a pre-hydration submit guard.
- `/auth`: Better Auth client (`better-auth/client`) with SHA-256 hashing of every credential, `LtAuthService` with
  signals, cookie/JWT dual mode with JWT switch and refresh (also nest-server's real JWT mode `cookies: false`: JWTs from
  sign-in, 2FA and passkey answers, refreshed before expiry with themselves as bearer), 2FA, passkeys (nest-server `challengeId`), password
  change/reset, email verification, feature flags (SSR → browser), roles, sign-out hooks, `ltAuthInterceptor`,
  `ltAuthGuard`, `ltGuestGuard()`, `ltRoleGuard()`, `ltSystemSetupGuard`, `LtSystemSetupService`. The Better Auth client is
  loaded on the first auth action (`getClient()`), so guards, interceptor and session validation stay out of the
  initial bundle.
- `/auth/provide`: `provideLtAuth()`, `ltAuthInterceptor`, the guards, `LtAuthStore` (session signals, cookie/JWT
  transport, session validation, sign-out without Better Auth) and `LtSystemSetupService` in an own entry point, so
  `app.config.ts` and the routes keep `LtAuthService` and Better Auth out of the initial bundle; `/auth` re-exports it.
- `/ui`: Spartan UI 1.9 helm layer (style vega, generated by `scripts/generate-helm.mjs`), lenne.Tech palette and theme
  for Tailwind CSS 4 (`theme.css` with every component, or `core.css` plus per-component `components/<name>.css`
  generated from the sources), `LtOverlayService` (`injectLtOverlayData()`, `injectLtOverlayRef()`, `confirm()`),
  `provideLtUiOverlayDefaults()` for route-level overlay defaults,
  transitions for `animate.enter`/`animate.leave`, and `lt-*` components (breadcrumb, page title, form field, text field with unit and
  ENTER action, password input, read-only field, notice, toolbar, data view table/tiles, date and date-time picker,
  select/combobox, header, navigation menu with external links, footer, page card), Signal Forms compatible.
- `/ui/provide`: `provideLtUi()` (CDK overlay defaults, Sonner toasts loaded lazily, color mode at bootstrap) and
  `LtColorModeService`, in an own entry point so `app.config.ts` does not pull the component layer into the initial bundle.
- `/files`: `injectLtTusUpload()` (TUS, default endpoint `/tus`, `X-File-Id`, Bearer in JWT mode), `LtFileService`
  (URLs resolved against the API). `/files/ui`: `<lt-tus-upload>`.
- `/share`: `LtShareService`.
- `/ai`: all AI services of nest-server (prompt, SSE stream, chat, connections, settings, status, usage, prompts,
  placeholders, admin).
- `/sync`: offline sync (IndexedDB store, outbox, protocol engine, hint stream, BroadcastChannel, Web Locks) with
  `injectLtOfflineSync()`.
- `/bug`, `/bug/provide` and `/bug/server`: bug reporter, the counterpart of `@lenne.tech/bug.lt` 1.6.9: `provideLtBug()`
  and `LT_BUG_ACTIVE` in `/bug/provide` (runtime decision, off in production, fail closed without `NG_PUBLIC_APP_ENV`;
  nothing of the reporter in the initial bundle, production loads none of it), redacted capture of console, `fetch`/XHR, user
  journey and errors, `<lt-bug-report>` with a lazily loaded dialog and optional screenshots (`modern-screenshot`), and
  `ltBugReport()` creating Linear issues with screenshot and attachments (`NG_LINEAR_API_KEY`, `NG_LINEAR_TEAM_NAME`,
  `NG_LINEAR_PROJECT_NAME`).
- `/server`: `ltAngularRequestHandler()`, `readLtRequestContext()`, security headers, HTML cache headers, security.txt,
  build identity, same-origin API proxy.
- `/testing`: Playwright helpers incl. Angular hydration wait, TOTP, `createTestUser()`, `loginTestUser()`.
- `/utils`: `LtSeoService`, `LtStorageService`, `LtScrollService`, form helpers, `LtStandard` / `ltMap()`.
- Tooling: Vitest unit tests per service, Playwright E2E of the playground against nest-server-starter, oxlint + oxfmt,
  `check` script, version sync, package manifest check, Angular CLI baseline check, CI and publish workflows.

### Removed

- Everything of 18.x: Apollo/GraphQL services, GraphQL introspection meta, legacy JWT `AuthService`, class guards,
  `BaseModule.forRoot`, Bootstrap components, CMS and prototype modules, Storybook, Karma/Jasmine.
