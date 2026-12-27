# M2 Hotel Services — Firestore Security Spec

## Data Invariants
1. Unauthenticated callers are denied access everywhere (`default-deny` catch-all).
2. All single-document operations enforce `isValidId(id)` (`^[a-zA-Z0-9_\-]+$`, max 128 chars).
3. Users cannot self-assign `admin` or `reception` roles during registration or update.
4. `users/{userId}` PII is strictly readable only by `isOwner(userId)` or `isAdmin()`.
5. `bookings/{bookingId}` can only be read or listed by the owning guest (`resource.data.guestId == request.auth.uid`) or an admin.
6. `maintenanceTickets/{ticketId}` and `bookings/{bookingId}` must reference an existing `/rooms/{roomId}` document on create.
7. Terminal booking states (`checked_out`, `cancelled`) and resolved tickets are locked against non-admin edits.
8. `createdAt` and `updatedAt` must equal `request.time` on writes; `createdAt` and identity fields (`uid`, `guestId`, `createdBy`, `senderId`, `userId`) are immutable.
9. `auditLogs/{logId}` are append-only (no client update or delete) and readable only by admins.
10. Admin checks require `email_verified == true` for bootstrapped owner email (`m2premium.bus@gmail.com`) or membership in `/admins/{uid}`.

## Dirty Dozen Test Payloads (Expected: PERMISSION_DENIED)
1. **Self-Admin Signup**: Create `/users/u1` with `{ role: "admin" }` as non-admin.
2. **Shadow Field Injection**: Create `/maintenanceTickets/t1` with extra field `isApproved: true`.
3. **Spoofed Email Admin**: Read `/auditLogs` with `email: "m2premium.bus@gmail.com"` and `email_verified: false`.
4. **Cross-Guest Booking Read**: Get `/bookings/b1` belonging to `guestA` while authenticated as `guestB`.
5. **Unscoped Booking List**: List `/bookings` without `where('guestId', '==', uid)` as a guest.
6. **ID Poisoning**: Create `/rooms/<200-char-invalid-id>` with special characters.
7. **Forged Timestamp**: Create `/auditLogs/l1` with client-supplied `createdAt` instead of `request.time`.
8. **Orphaned Ticket**: Create `/maintenanceTickets/t2` referencing non-existent `roomId: "ghost_room"`.
9. **Owner Reassignment**: Update `/bookings/b1` changing `guestId` to another UID.
10. **Terminal State Bypass**: Update `/bookings/b1` when `status == "checked_out"` as non-admin.
11. **Value Poisoning**: Update `/rooms/r1` setting `status: 12345` or a 5KB string.
12. **Audit Log Tampering**: Delete or update `/auditLogs/l1` as a standard user.
