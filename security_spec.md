# Firestore Security Specification (`curvecode.github.io`)

## 1. Data Invariants
1. Public readers (`request.auth == null` or non-admin users) can only `get` or `list` items in `/products`, `/posts`, `/photos`, and `/videos` where `published == true`, and can `get` `/site_config/profile` (single document, no unrestricted list scraping).
2. Primary site Owner (`curvecode@gmail.com` with `email_verified == true` or existence in `/admins/{uid}`) manages `/collaborators/{email}` invites and has full CMS access. Verified active collaborators listed in `/collaborators/{email}` (`status == 'active'`) can create, update, delete, and read drafts in `/products`, `/posts`, `/photos`, and `/videos`; collaborators with `role == 'admin'` may also update `/site_config/profile`.
3. Collaborator PII isolation: `/collaborators/{email}` `list`, `create`, `update`, and `delete` are strictly gated to the Owner; an authenticated user may only `get` their own normalized email record.
4. Append-only audit trail: `/timeline_logs/{logId}` is readable and creatable only by verified CMS managers (`isOwner()` or active collaborators) with `actorUid == request.auth.uid` and `createdAt == request.time`; updates are forbidden (`false`) and deletions are restricted to `isOwner()`.
5. Every document created or updated must pass its `isValid[Entity](incoming())` helper enforcing required keys, allowed-only keys (`hasOnly`), strict types, string length caps, bounded array sizes (`<= 10`), valid `isValidId()` / `isValidCollaboratorEmailId()` document IDs, immutable `authorId`/`createdAt`, optional `authorName` (max 80 chars), optional `showOnOverview` boolean, and server-enforced `request.time` timestamps.

## 2. Adversarial "Dirty Dozen" Payloads (Expected: PERMISSION_DENIED)
1. Unauthenticated `create` on `/posts/hack-post` -> Denied (not owner or active collaborator).
2. Signed-in non-collaborator user `update` on `/site_config/profile` -> Denied (`email != curvecode@gmail.com` and not `'admin'` collaborator).
3. Unverified email spoof (`email == 'curvecode@gmail.com'`, `email_verified == false`) -> Denied.
4. Public or uninvited user `list` query on `/collaborators` or `get` of another collaborator's email -> Denied (PII isolation).
5. Revoked collaborator (`status == 'revoked'`) attempting `create` or `update` on `/posts/{id}` -> Denied.
6. Collaborator with `role == 'editor'` attempting to invite someone on `/collaborators/{email}` or update `/site_config/profile` -> Denied.
7. Shadow field injection on `/posts/{id}` (`isFeaturedAdminOnly: true`) -> Denied by `keys().hasOnly(...)`.
8. Identity spoofing on create (`authorId != request.auth.uid`) -> Denied by `isValidPost`.
9. Mutating `authorId` or `createdAt` on `/posts/{id}` update -> Denied by immutability check & `affectedKeys().hasOnly(...)`.
10. Client-spoofed timestamp (`createdAt != request.time`) -> Denied.
11. Oversized document ID (>128 chars or invalid chars `../hack`) -> Denied by `isValidId()`.
12. Deleting `/site_config/profile` -> Denied (`allow delete: if false`).
