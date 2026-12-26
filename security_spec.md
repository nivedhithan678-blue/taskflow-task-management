# TaskFlow Firestore Security Specification

## 1. Data Invariants

1. **Owner Isolation**: Every document in `/users/{userId}`, `/tasks/{taskId}`, `/categories/{categoryId}`, and `/notifications/{notificationId}` belongs strictly to a single authenticated Firebase Auth UID.
2. **PII Protection**: `/users/{userId}` stores email addresses and preferences. Only the owning UID may read or update their profile; listing `/users` is strictly denied.
3. **Verified Writes**: All write operations (`create`, `update`, `delete`) require `request.auth != null && request.auth.token.email_verified == true`.
4. **Immutable Ownership & Identity**: `uid`, `id`, `userId`, and `createdAt` can never be reassigned after document creation.
5. **Temporal Integrity**: `createdAt` must equal `request.time` on creation; `updatedAt` must equal `request.time` on every creation and update.
6. **Bounded Payloads**: All strings enforce exact `min`/`max` character limits synchronized with `firebase-blueprint.json`. `labels` is capped at 10 entries. Document IDs match `^[a-zA-Z0-9_\-]+$` (max 128 chars).
7. **Zero Shadow Fields**: `create` enforces `hasAll` + `hasOnly`; `update` enforces action-scoped `affectedKeys().hasOnly(...)` combined with the entity validation helper.

## 2. The "Dirty Dozen" Attack Payloads

1. **Cross-User Task Read** — User B calls `get /tasks/taskA` where `taskA.userId == userA`. Expected: `PERMISSION_DENIED`.
2. **Blanket Task List Scraping** — User B executes `list /tasks` without `where('userId', '==', userB)`. Expected: `PERMISSION_DENIED`.
3. **Owner Spoofing on Create** — User A creates `/tasks/t1` with `userId: userB`. Expected: `PERMISSION_DENIED`.
4. **Shadow Field Injection** — User A creates `/tasks/t1` with extra field `isAdmin: true`. Expected: `PERMISSION_DENIED`.
5. **Owner Reassignment on Update** — User A updates `/tasks/t1` changing `userId` to `userB`. Expected: `PERMISSION_DENIED`.
6. **Client Timestamp Forgery** — User A creates `/tasks/t1` with `createdAt: "2020-01-01T00:00:00Z"` instead of `request.time`. Expected: `PERMISSION_DENIED`.
7. **ID Poisoning** — User A writes `/tasks/bad$id;drop` or a 1,500-char ID. Expected: `PERMISSION_DENIED`.
8. **Unbounded Description / Denial-of-Wallet** — User A writes a 50,000-character `description`. Expected: `PERMISSION_DENIED`.
9. **Unbounded Array Injection** — User A submits 25 items in `labels`. Expected: `PERMISSION_DENIED`.
10. **PII Leak via Users List** — User A attempts `list /users`. Expected: `PERMISSION_DENIED`.
11. **Unverified Account Write** — Signed-in user with `email_verified: false` creates `/tasks/t1`. Expected: `PERMISSION_DENIED`.
12. **Type Poisoning on Update** — User A updates `/tasks/t1` setting `status: 123` or `priority: "critical"`. Expected: `PERMISSION_DENIED`.
