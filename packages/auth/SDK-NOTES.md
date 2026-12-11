# AuthKit SDK notes

Recorded from the installed type definitions on 2026-12-11:
`@workos-inc/authkit-react` **0.16.3** (wraps `@workos-inc/authkit-js` **0.20.5**).

| Question                                          | Answer for this version                                                                                                                                                                                                                                    |
| ------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `redirectUri` prop on `AuthKitProvider`?          | **Yes.** `AuthKitProviderProps` extends authkit-js `CreateClientOptions`, which has `redirectUri`, `apiHostname`, `devMode`, `onRedirectCallback`, `onRefresh`, `onRefreshFailure`, `refreshBufferInterval`. We pass `redirectUri = origin + '/callback'`. |
| `getAccessToken({ forceRefresh: true })`?         | **Yes.** `getAccessToken(options?: { forceRefresh?: boolean }): Promise<string>`.                                                                                                                                                                          |
| What does `onRedirectCallback` receive?           | `RedirectParams`: the `AuthenticationResponse` fields plus `state: Record<string, any> \| null \| undefined` (the value passed to `signIn`/`signUp`). Plain text in the URL, not integrity-protected, so it always goes through `safeReturnTo`.            |
| What does `getAccessToken` throw when signed out? | `LoginRequiredError` (exported from `@workos-inc/authkit-react`). Refresh problems throw `RefreshError` / `RefreshTimeoutError` (authkit-js, not re-exported by the React package). We catch everything and return `null`.                                 |
| Does `signOut` accept `returnTo`?                 | **Yes.** `signOut({ returnTo?: string; navigate?: true })` returns `void`; with `navigate: false` it returns a `Promise<void>`.                                                                                                                            |
| `onRefreshFailure`                                | Receives `{ signIn }`. We ignore it and end the session ourselves.                                                                                                                                                                                         |
| `useAuth()` shape                                 | `{ isLoading, user, role, roles, organizationId, permissions, featureFlags, impersonator, authenticationMethod, signIn, signUp, signOut, getAccessToken, getUser, getSignInUrl, getSignUpUrl, switchToOrganization }`.                                     |
| `signIn` / `signUp` options                       | `{ loginHint?, state?, organizationId?, ... }`. `screenHint` is **not** accepted on `signIn`/`signUp` (it is chosen by which one you call).                                                                                                                |

Deviations from the Phase 3 plan: none that change the design.
