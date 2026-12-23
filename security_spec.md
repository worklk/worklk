# WorkLK Firestore Security Specification (Phase 0)

## 1. Data Invariants
1. **Verified Google Identity**: Every non-read mutation requires `request.auth != null && request.auth.token.email_verified == true`.
2. **PII Isolation (Split Collection)**: Public worker listings (`/workers/{workerId}`) store only public directory fields including the unique `workerCode` (`^WLK-[A-Z0-9]{6}$`) and NEVER store `email`, `phone`, `address`, `postalCode`, or NIC/license/certificate images. Worker PII (including street `address`) lives strictly in `/workers/{workerId}/private/verification`, readable only by that worker (`isOwner(workerId)`) or a verified Admin (`isAdmin()`). User PII (including street `address`) lives in `/users/{userId}`, readable only by `isOwner(userId)` or `isAdmin()`.
3. **No Self-Assigned Privileges**: A user creating `/users/{userId}` can only choose `role in ['customer', 'worker']`, never `'admin'`, and cannot mutate `role`, `uid`, `email`, or `createdAt` after creation.
4. **Immutable Worker ID & No Self-Approval**: A worker creating `/workers/{workerId}` MUST provide a valid `workerCode` matching `^WLK-[A-Z0-9]{6}$`, create with `verificationStatus == 'pending'`, and can never modify `workerCode`, `verificationStatus`, `rating`, or `reviewCount`. Only `isAdmin()` can transition `verificationStatus` to `'approved'` or `'rejected'`.
5. **Atomicity & Master Gate**: `/workers/{workerId}/private/verification` requires `existsAfter(/databases/$(database)/documents/workers/$(workerId))` on create and `exists(/databases/$(database)/documents/workers/$(workerId))` on update. `/conversations/{conversationId}/messages/{messageId}` enforces the Master Gate by checking the parent `/conversations/{conversationId}` document via `get()` so only the two participants (`customerId` or `workerId`) or an Admin can read or send messages.
6. **Global Consistency on Requests & Conversations**: Creating `/serviceRequests/{requestId}` or a Customer-initiated `/conversations/{conversationId}` requires that the target `/workers/{workerId}` exists AND has `verificationStatus == 'approved'` (or is an allowlisted sample worker ID). Deterministic conversation IDs (`customerId + '__' + workerId`) prevent thread spoofing or duplicate threads.
7. **Terminal State Locking & Message Immutability**: Once a service request transitions from `'pending'` to `'accepted'` or `'declined'` by the target worker, non-admin users can NEVER modify it again. Chat messages in `/conversations/{conversationId}/messages/{messageId}` are strictly immutable (`allow update: if false`).
8. **Strict Server Timestamps**: `createdAt == request.time` on create; `updatedAt == request.time` on create and update; `createdAt` is immortal.
9. **Secure List Queries**: No blanket `allow list: if isSignedIn();`. Listing `/workers`, `/serviceRequests`, and `/conversations` explicitly evaluates `resource.data` against `request.auth.uid`, `verificationStatus == 'approved'`, or `isAdmin()`.

## 2. The "Dirty Dozen" Adversarial Payloads (All MUST Return PERMISSION_DENIED)
1. **Identity Spoofing on User Create**: Authenticated user `uidA` tries to create `/users/uidB` or sets `uid: "uidB"`.
2. **Privilege Escalation (Self-Admin)**: User creates `/users/uidA` with `role: "admin"` or writes to `/admins/uidA`.
3. **Shadow Field Injection**: User updates `/users/uidA` or `/conversations/c1` injecting a ghost field `isVerifiedAdmin: true`.
4. **Worker Self-Approval & Worker ID Tampering**: Worker creates `/workers/uidA` with `verificationStatus: "approved"` or updates `workerCode` / `verificationStatus`.
5. **PII Leak (Read Another User or Street Address)**: User `uidA` attempts `get` on `/users/uidB` or `/workers/uidB/private/verification`.
6. **Blanket Scraping**: Non-admin user attempts `list` on `/workers` without `verificationStatus == 'approved'`, or `list` on `/conversations` without matching `customerId`/`workerId`.
7. **Orphaned / Unapproved Request or Chat**: Customer creates `/serviceRequests/req1` or `/conversations/uidA__uidB` referencing a non-existent or `pending` `workerId`.
8. **Chat Eavesdropping & Message Impersonation**: Third-party user `uidC` attempts to read or send messages inside `/conversations/uidA__uidB/messages/msg1`, or `uidA` sends a message with `senderId: "uidB"` or `senderRole: "worker"`.
9. **Terminal State & Message Tampering Violation**: Worker attempts to update an already `'accepted'` `/serviceRequests/req1` back to `'pending'`, or a participant attempts to edit an existing chat message.
10. **Value Poisoning / Resource Exhaustion**: User writes a 2000-character `address`, invalid `workerCode: "BAD"`, invalid category, or oversized document ID containing illegal chars (`"../bad"`).
11. **Timestamp Forgery**: User creates or updates any document (including chat messages) with a client-forged `createdAt` or `updatedAt` timestamp instead of `request.time`.
12. **Unverified Email Admin Spoof**: Attacker signs in with `email: "rmcreation32@gmail.com"` where `email_verified == false` and tries to approve a worker.
