# Firestore Security Specification (`curvecode.github.io`)

## 1. Data Invariants
1. Public readers (`request.auth == null` or non-admin users) can only `get` or `list` items in `/products`, `/posts`, `/photos`, and `/videos` where `published == true`, and can `get` `/site_config/profile` (single document, no unrestricted list scraping).
2. All create, update, and delete operations across `/site_config`, `/products`, `/posts`, `/photos`, and `/videos` are strictly gated to verified site Admin (`curvecode@gmail.com` with `email_verified == true` or existence in `/admins/{uid}`).
3. Every document created or updated must pass its `isValid[Entity](incoming())` helper enforcing required keys, allowed-only keys (`hasOnly`), strict types, string length caps, bounded array sizes (`<= 10`), valid `isValidId()` document IDs, immutable `authorId`/`createdAt`, and server-enforced `request.time` timestamps.

## 2. Adversarial "Dirty Dozen" Payloads (Expected: PERMISSION_DENIED)
1. Unauthenticated `create` on `/posts/hack-post` -> Denied (not admin).
2. Signed-in non-admin user `update` on `/site_config/profile` -> Denied (`email != curvecode@gmail.com`).
3. Unverified email spoof (`email == 'curvecode@gmail.com'`, `email_verified == false`) -> Denied.
4. Public `list` query on `/posts` without `where('published', '==', true)` -> Denied by `allow list: if resource.data.published == true || isAdmin()`.
5. Shadow field injection on `/posts/{id}` (`isFeaturedAdminOnly: true`) -> Denied by `keys().hasOnly(...)`.
6. Identity spoofing on create (`authorId != request.auth.uid`) -> Denied by `isValidPost`.
7. Mutating `authorId` or `createdAt` on `/posts/{id}` update -> Denied by immutability check & `affectedKeys().hasOnly(...)`.
8. Client-spoofed timestamp (`createdAt != request.time`) -> Denied.
9. Oversized document ID (>128 chars or invalid chars `../hack`) -> Denied by `isValidId()`.
10. Oversized `content` string (>80,000 chars) or unbounded `tags` array (>10 items) -> Denied.
11. Invalid category enum (`category: "crypto-scam"`) -> Denied.
12. Deleting `/site_config/profile` -> Denied (`allow delete: if false`).
