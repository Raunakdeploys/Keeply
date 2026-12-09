# Keeply Firestore Security Specification

## Data Invariants
1. Every document under `/users/{userId}` and `/users/{userId}/purchases/{purchaseId}` belongs strictly to `request.auth.uid == userId` with `request.auth.token.email_verified == true`.
2. Document IDs must match `^[a-zA-Z0-9_-]+$` and stay within 128 characters.
3. No user may read, list, create, update, or delete another user's profile or purchases.
4. `uid` / `ownerId` and `createdAt` are immutable once created; `createdAt` and `updatedAt` must equal `request.time`.
5. No unknown/ghost fields are permitted on `create` or `update`.

## Red-Team Test Scenarios ("Dirty Dozen")
1. Unauthenticated read on `/users/{userId}` -> DENIED
2. Cross-user read on `/users/{otherUid}` -> DENIED
3. Unverified email write (`email_verified: false`) -> DENIED
4. Spoofed `uid` mismatching `request.auth.uid` on create -> DENIED
5. Ghost field injection (`isAdmin: true`) on `/users/{userId}` create -> DENIED
6. Oversized document ID (>128 chars or slashes/dots) -> DENIED
7. Invalid currency (`USD` instead of `INR`) on purchase -> DENIED
8. Oversized notes (>2000 chars) on purchase -> DENIED
9. Forged client `createdAt` not matching `request.time` -> DENIED
10. Modifying immutable `ownerId` on purchase update -> DENIED
11. Unbounded collection `list` outside own `/users/{uid}/purchases` -> DENIED
12. Accessing undeclared root path `/test/connection` writes -> DENIED (read-only/health denied safely)
