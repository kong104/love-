# Security Specification — Romantic Gift Website

## 1. Data Invariants
1. A `/gifts/{giftId}` document ID must match `^[a-z0-9\-]+$` and be 2–48 characters long (no injection or 1.5KB poisoning IDs).
2. Exact-ID `get` on `/gifts/{giftId}` is intentionally public so recipients opening `/?for=mary4821` on their phone can view their gift without creating an account. No PII (emails, phone numbers, physical addresses) is stored in `/gifts/{giftId}`.
3. Blanket `list` scraping of `/gifts` is forbidden. `list` queries are strictly restricted to authenticated users querying `resource.data.ownerId == request.auth.uid` (or verified admin).
4. Document creation requires a verified signed-in user (`request.auth != null && request.auth.token.email_verified == true`), matching `ownerId == request.auth.uid`, matching `data.id == giftId`, strict allowed/required key enforcement, bounded string/array sizes, and server timestamps (`request.time`).
5. Updates are restricted to the document owner (`existing().ownerId == request.auth.uid`) or verified admin (`trevorke001@gmail.com` with `email_verified == true`), must pass `isValidGift(incoming())`, keep `id`, `ownerId`, and `createdAt` immutable, set `updatedAt == request.time`, and only touch explicitly allowlisted fields via `affectedKeys().hasOnly(...)`.
6. Deletion is restricted to the document owner or verified admin.

## 2. The "Dirty Dozen" Attack Payloads (All Must Return PERMISSION_DENIED)
1. **Unauthenticated Create**: Create `/gifts/test1234` with `request.auth == null`.
2. **Owner Spoofing**: Create `/gifts/spoof1234` while signed in as `uidA` with `ownerId: "uidB"`.
3. **Shadow Field Injection**: Create `/gifts/shadow1234` including undocumented field `isAdmin: true`.
4. **Blanket List Scrape**: Query `collection('gifts')` without `where('ownerId', '==', uid)` or while unauthenticated.
5. **Cross-Owner Update**: Signed in as `uidB`, update `/gifts/mary4821` owned by `uidA`.
6. **Cross-Owner Delete**: Signed in as `uidB`, delete `/gifts/mary4821` owned by `uidA`.
7. **Immutable Field Tampering**: Owner updates `createdAt` or `ownerId` or `id` on existing gift.
8. **Client Timestamp Forgery**: Create or update with client-supplied `updatedAt` != `request.time`.
9. **Path ID Poisoning**: Create `/gifts/` with uppercase chars, spaces, or a 150-char random string ID.
10. **Theme Enum Injection**: Create or update with `theme: "neon-green"`.
11. **Oversized String Poisoning**: Create or update with `loveLetterText` exceeding 5000 chars or `herName` exceeding 60 chars.
12. **Unbounded Array / Email Spoof**: Submit `reasons` array with 150 elements, OR request with `token.email == "trevorke001@gmail.com"` and `email_verified == false`.
