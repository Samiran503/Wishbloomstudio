# Security Specification — WishBloom Studio Firestore Rules

## Data Invariants
1. **Default-Deny Catch-All**: Every path outside `/users`, `/analytics_events`, and `/admins` is denied for all reads and writes.
2. **Optional Auth & Admin Lock**: Admin access requires `request.auth != null`, `request.auth.token.email_verified == true`, AND either `request.auth.token.email == 'samiranhajong617@gmail.com'` or membership in `/admins/{uid}` (which is client read-only).
3. **PII Isolation on `/users/{userId}`**: Only the account owner or verified admin can `get` a profile; only verified admin can `list` all profiles. No user can assign `role` or `isAdmin` fields, change `email`/`uid`/`createdAt`, or jump `visitCount` by more than `+1`.
4. **Append-Only Anonymous Analytics on `/analytics_events/{eventId}`**: Unauthenticated and authenticated visitors may `create` strictly shaped non-PII events matching `isSignedIn == (request.auth != null)` and `createdAt == request.time`. Nobody except verified admin can `get`, `list`, or `delete` events. `update` is strictly forbidden.
5. **Path ID & Size Hardening**: Every document ID matches `^[a-zA-Z0-9_\-]{1,128}$` and every string field enforces explicit `.size()` limits.

## Dirty Dozen Adversarial Payloads
1. Unauthenticated `list` on `/analytics_events` -> DENIED
2. Authenticated non-admin `list` on `/analytics_events` -> DENIED
3. Authenticated non-admin `list` on `/users` -> DENIED
4. Spoofed admin email (`samiranhajong617@gmail.com`) with `email_verified: false` -> DENIED
5. User profile create with shadow field `{ isAdmin: true }` -> DENIED
6. User profile create setting `uid` to another user's UID -> DENIED
7. User profile update modifying immutable `email` or `createdAt` -> DENIED
8. User profile update jumping `visitCount` from `1` to `999` -> DENIED
9. Anonymous analytics event claiming `isSignedIn: true` -> DENIED
10. Analytics event with ghost field `{ note: "spam" }` or oversized `detail` (>40 chars) -> DENIED
11. Analytics event with backdated client `createdAt` timestamp != `request.time` -> DENIED
12. Analytics event update attempting to rewrite history -> DENIED
