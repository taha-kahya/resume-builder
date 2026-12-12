# 0006. Simple email/password authentication with JWT

- **Status:** Accepted
- **Date:** 2026-12-12

## Context

Profiles and documents belong to users, so the app needs accounts. Authentication is not a focus of the project, so it should be simple, standard and hard to get wrong.

## Decision

- Email and password registration; passwords hashed with **bcrypt** (cost 12), using `bcryptjs`, a pure-JavaScript implementation that needs no native build.
- Login returns a **JWT access token** (`{ sub: userId }`, 24-hour expiry) signed with a secret from the environment.
- The client stores the token in `localStorage` and sends it as `Authorization: Bearer <token>`.
- The API's auth guard is **global**; public routes opt out explicitly with `@Public()`.
- Authorization is done by scoping every repository query by `userId` ([backend.md](../architecture/backend.md#authorization)).
- Out of scope: refresh tokens, password reset, email verification, OAuth.

## Alternatives considered

- **httpOnly cookie sessions.** Safer against token theft through XSS, but needs CSRF protection and cross-site cookie setup when the frontend and API are on different domains (as in a free-tier live demo). Worth revisiting if the app ever goes beyond a course project.
- **An auth provider (Auth0, Clerk, Supabase Auth).** Less code, but an external dependency for a small part of the project, and it hides the backend design.

## Consequences

- Little auth code: `@nestjs/jwt` for signing and verifying tokens, plus one small guard. Passport would add a layer of indirection without adding anything for a single strategy.
- Protected-by-default routes mean a new endpoint can't accidentally be public.
- A token in `localStorage` is readable by injected scripts. We reduce the risk by rendering user content only as text (never as raw HTML) and keeping a short expiry.
- When the token expires, users simply log in again; there are no refresh tokens.
