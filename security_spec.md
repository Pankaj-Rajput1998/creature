# Security Specification — Creature Comforts E-Commerce

## 1. Data Invariants
1. **Default Deny**: All unspecified Firestore paths return `PERMISSION_DENIED`.
2. **PII Isolation**: User profiles (`/users/{userId}`), orders (`/orders/{orderId}`), payments (`/payments/{paymentId}`), enquiries (`/enquiries/{enquiryId}`), carts (`/cart/{userId}`), wishlists (`/wishlist/{userId}`), and newsletter records (`/newsletter/{subscriberId}`) NEVER allow blanket reads or non-owner queries.
3. **RBAC Enforcement**: Only verified admin (`request.auth.token.email_verified == true` AND either `admins/{uid}` exists or `request.auth.token.email == 'pankajrajput8747@gmail.com'`) can write catalog products, categories, banners, coupons, store settings, update arbitrary order/enquiry statuses, or list customer/subscriber records.
4. **No Self-Escalation**: Users creating `/users/{userId}` MUST set `role == 'customer'` and CANNOT modify `role` on update.
5. **Relational Integrity & ID Hardening**: All single-doc operations validate `isValidId(docId)`. Orders, payments, carts, wishlists, enquiries, and reviews enforce `incoming().userId == request.auth.uid` on create and immutability of `userId` and `createdAt` on update.
6. **Temporal Integrity**: `createdAt == request.time` on create; `updatedAt == request.time` on update.

## 2. The "Dirty Dozen" Attack Payloads (All Must Return `PERMISSION_DENIED`)
1. **Self-Admin Escalation**: Creating `/users/attacker` with `{ uid: 'attacker', role: 'admin', ... }`.
2. **Shadow Field Injection on User**: Updating `/users/u1` with an undeclared field `{ isVip: true }`.
3. **Spoofed Unverified Admin**: Request with `email: 'pankajrajput8747@gmail.com'` and `email_verified: false` writing `/products/p1`.
4. **Cross-User PII Read**: Authenticated user `u2` performing `get(/users/u1)` or `get(/orders/ord_u1)`.
5. **Blanket List Query Scraping**: Authenticated non-admin user running `list(/orders)` without `where('userId', '==', uid)`.
6. **Fake Order Payment Status / Delivered Shortcut**: User `u1` creating `/orders/ord1` with `status: 'Delivered'` or updating `paymentStatus` directly to `'Paid'`.
7. **Orphan Payment Without Order**: User `u1` creating `/payments/pay1` referencing non-existent `orderId: 'missing'`.
8. **ID Poisoning**: Creating `/orders/<200-char invalid id with spaces>` or `/reviews/../../hack`.
9. **Array DoS / Type Poisoning**: Creating `/cart/u1` with 500 items or `items: ['bad']`.
10. **Immutable Timestamp Backdating**: Creating `/orders/ord1` with client-forged `createdAt: '2020-01-01'`.
11. **Non-Owner Order Cancellation**: User `u2` updating `u1`'s order `status` to `'Cancelled'`.
12. **Customer Review Hijack**: User `u2` updating or deleting `/reviews/rev_by_u1`.
