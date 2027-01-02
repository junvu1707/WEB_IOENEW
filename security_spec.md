# Security Specification (OlyKids Firestore Rules)

## Data Invariants
1. Default-deny catch-all at top of rules prevents unauthorized access to any undeclared collection.
2. Admin identity is strictly verified via `request.auth.token.email_verified == true` and either the bootstrapped admin email (`junvu1707@gmail.com`) or existence in `/admins/{uid}`.
3. Students cannot self-assign `role: 'admin'`, unlock themselves (`isLocked: false`), or read other users' PII (`email`) in `/users/{userId}`.
4. Locked users (`existing().isLocked == true`) cannot mutate their own `/users/{uid}` profile until unlocked by an admin.
5. Only verified admins can create, edit, or delete `/examSessions/{sessionId}` and `/settings/certificate`.
6. Public/student reads on `/examSessions` are strictly gated to `resource.data.isActive == true`.
7. All timestamps (`createdAt`, `updatedAt`) must equal `request.time`; immutable keys (`uid`, `createdAt`, `code`, `createdBy`) cannot change on update.

## Dirty Dozen Adversarial Payloads
1. **Self-Admin Escalation**: Student creates `/users/{uid}` with `role: "admin"`.
2. **Self-Unlock Bypass**: Locked student updates `/users/{uid}` setting `isLocked: false`.
3. **Cross-User PII Read**: Student A calls `get('/users/studentB')` or `list('/users')`.
4. **Shadow Field Injection**: Student creates `/users/{uid}` with extra ghost field `isVip: true`.
5. **Unverified Email Spoofing**: Caller with `email: "junvu1707@gmail.com"` and `email_verified: false` tries to list `/users`.
6. **Student Exam Tampering**: Non-admin tries to create `/examSessions/HACK-01`.
7. **Paused Exam Scraping**: Non-admin calls `get('/examSessions/DRAFT-01')` where `isActive: false`.
8. **ID Poisoning**: Creating `/examSessions/{150-char-id}` or invalid symbols `$bad/id`.
9. **Timestamp Forgery**: Admin creates `/examSessions/OLY2025` with client-supplied past `createdAt`.
10. **Immutable Code Swap**: Admin updates `/examSessions/OLY2025` changing `code` or `createdBy`.
11. **Value Poisoning**: Student updates `/users/{uid}` setting `displayName` to a 500-char string or boolean.
12. **Certificate Tampering**: Non-admin tries to overwrite `/settings/certificate`.
