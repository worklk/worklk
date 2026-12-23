# DriveLK Firestore Security Specification (Phase 0)

## 1. Data Invariants
1. **Verified Google Identity**: Every non-read mutation requires `request.auth != null && request.auth.token.email_verified == true`.
2. **PII Isolation (Split Collection)**: Public driver listings (`/drivers/{driverId}`) NEVER store `email`, `phone`, `postalCode`, or driving license images. Driver PII lives strictly in `/drivers/{driverId}/private/verification`, readable only by that driver (`isOwner(driverId)`) or a verified Admin (`isAdmin()`). User PII lives in `/users/{userId}`, readable only by `isOwner(userId)` or `isAdmin()`.
3. **No Self-Assigned Privileges**: A user creating `/users/{userId}` can only choose `role in ['owner', 'driver']`, never `'admin'`, and cannot mutate `role`, `uid`, `email`, or `createdAt` after creation.
4. **No Self-Approval for Drivers**: A driver creating `/drivers/{driverId}` MUST create with `verificationStatus == 'pending'`, and can never modify `verificationStatus`, `rating`, or `reviewCount`. Only `isAdmin()` can transition `verificationStatus` to `'approved'` or `'rejected'`.
5. **Atomicity & Master Gate**: `/drivers/{driverId}/private/verification` requires `existsAfter(/databases/$(database)/documents/drivers/$(driverId))` on create and `exists(/databases/$(database)/documents/drivers/$(driverId))` on update.
6. **Global Consistency on Hire Requests**: Creating `/hireRequests/{requestId}` requires that `/drivers/{driverId}` exists AND has `verificationStatus == 'approved'`. Initial `status` MUST be `'pending'` and `driverPhone` MUST be `''`.
7. **Terminal State Locking**: Once a hire request's `status` transitions from `'pending'` to `'accepted'` or `'declined'` by the target driver, non-admin users can NEVER modify it again.
8. **Strict Server Timestamps**: `createdAt == request.time` on create; `updatedAt == request.time` on create and update; `createdAt` is immortal.
9. **Secure List Queries**: No blanket `allow list: if isSignedIn();`. Listing `/drivers` requires `resource.data.verificationStatus == 'approved'`, `resource.data.uid == request.auth.uid`, or `isAdmin()`. Listing `/hireRequests` requires `resource.data.ownerId == request.auth.uid || resource.data.driverId == request.auth.uid || isAdmin()`.

## 2. The "Dirty Dozen" Adversarial Payloads (All MUST Return PERMISSION_DENIED)
1. **Identity Spoofing on User Create**: Authenticated user `uidA` tries to create `/users/uidB` or sets `uid: "uidB"`.
2. **Privilege Escalation (Self-Admin)**: User creates `/users/uidA` with `role: "admin"` or writes to `/admins/uidA`.
3. **Shadow Field Injection**: User updates `/users/uidA` injecting a ghost field `isVerifiedAdmin: true`.
4. **Driver Self-Approval**: Driver creates `/drivers/uidA` with `verificationStatus: "approved"` or updates `verificationStatus` from `"pending"` to `"approved"`.
5. **PII Leak (Read Another User)**: User `uidA` attempts `get` on `/users/uidB` or `/drivers/uidB/private/verification`.
6. **Blanket Unapproved Driver Scraping**: Non-admin user attempts `list` on `/drivers` without `where('verificationStatus', '==', 'approved')`.
7. **Orphaned / Unapproved Hire Request**: Owner creates `/hireRequests/req1` referencing a non-existent or `pending` `driverId`.
8. **Hire Request Identity Spoofing**: Owner `uidA` creates `/hireRequests/req1` with `ownerId: "uidB"` or pre-populates `status: "accepted"`.
9. **Terminal State Violation**: Driver attempts to update an already `'accepted'` or `'declined'` `/hireRequests/req1` back to `'pending'`.
10. **Value Poisoning / Resource Exhaustion**: User writes a 2000-character string to `city`, invalid postal code `"ABCDE"`, or oversized document ID containing illegal chars (`"../bad"`).
11. **Timestamp Forgery**: User creates or updates any document with a client-forged `createdAt` or `updatedAt` timestamp instead of `request.time`.
12. **Unverified Email Admin Spoof**: Attacker signs in with `email: "rmcreation32@gmail.com"` where `email_verified == false` and tries to approve a driver.
