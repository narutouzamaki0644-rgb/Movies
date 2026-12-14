# CineFlix Firestore Security Specification

## 1. Data Invariants
1. **Catalog Integrity**: Only verified administrators (`isAdmin()`) may create, update, or delete `/titles/{titleId}` and `/titles/{titleId}/episodes/{episodeId}`.
2. **Episode Parent Consistency (Master Gate)**: An episode in `/titles/{titleId}/episodes/{episodeId}` cannot be created unless the parent `/titles/{titleId}` document exists and `incoming().seriesId == titleId`.
3. **PII Isolation & Identity Integrity**: `/users/{userId}` documents contain `email` PII and may only be read by the document owner (`request.auth.uid == userId`) or an administrator (`isAdmin()`). Blanket `list` on `/users` is restricted to `isAdmin()`.
4. **No Self-Assigned Privilege Escalation**: During user profile creation at `/users/{userId}`, non-admin users must set `role == 'user'`, `status == 'active'`, and `uid == request.auth.uid`. Non-admin profile updates may only modify `displayName`, `photoURL`, and `updatedAt`.
5. **User Subcollection Isolation**: Watchlist (`/users/{userId}/watchlist/{titleId}`) and Watch History (`/users/{userId}/history/{historyId}`) records require `request.auth.uid == userId`, `email_verified == true`, and `incoming().userId == userId`.
6. **Temporal & Structural Boundaries**: All `createdAt` and `updatedAt` timestamps must match `request.time`; all IDs must match `^[a-zA-Z0-9_\-]+$` (max 128 chars); all strings and arrays enforce strict size bounds.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Unauthenticated Catalog Write**: Unauthenticated `POST /titles/evil` -> `PERMISSION_DENIED`.
2. **Standard User Catalog Tampering**: Non-admin authenticated user creating `/titles/hacked` -> `PERMISSION_DENIED`.
3. **Orphaned Episode Injection**: Admin creating `/titles/nonexistent/episodes/ep1` -> `PERMISSION_DENIED` (Master Gate fails).
4. **Shadow Field Injection on User**: Owner creating `/users/{uid}` with extra field `isSuperAdmin: true` -> `PERMISSION_DENIED` (`hasOnly` rejects).
5. **Self-Assigned Admin Role**: Owner creating `/users/{uid}` with `role: 'admin'` -> `PERMISSION_DENIED`.
6. **Privilege Escalation Update**: Owner updating `/users/{uid}` `role` from `'user'` to `'admin'` -> `PERMISSION_DENIED`.
7. **PII Scraping List**: Non-admin user calling `list` on `/users` -> `PERMISSION_DENIED`.
8. **Cross-User PII Read**: Non-admin user A calling `get` on `/users/userB` -> `PERMISSION_DENIED`.
9. **Spoofed Email Unverified Admin**: User with admin email string but `email_verified: false` writing to `/titles/m1` -> `PERMISSION_DENIED`.
10. **Watchlist Ownership Spoof**: User A writing `/users/userA/watchlist/m1` with `userId: 'userB'` -> `PERMISSION_DENIED`.
11. **Client Timestamp Forgery**: User A writing `/users/userA/history/m1` with backdated `updatedAt` != `request.time` -> `PERMISSION_DENIED`.
12. **Resource Poisoning / Oversized ID**: Writing `/users/userA/history/<2000-char-id>` or `titleName` > 160 chars -> `PERMISSION_DENIED`.
