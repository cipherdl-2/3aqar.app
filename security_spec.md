# Security Specification — عقاري عندك (3aqar.app)

## 1. Data Invariants
1. Every `offices/{officeId}` document is keyed by its creator's Firebase Auth `uid`, must contain a unique `@3aqar.app` handle registered atomically in `handles/{slug}`, and cannot self-assign `verified: true`.
2. Personal Google Sign-In `email` is isolated in `offices/{officeId}/private/account`, readable only by that office owner or an admin.
3. Every `properties/{propertyId}` document must carry `ownerUid == request.auth.uid` and `ownerOfficeId == request.auth.uid` backed by an existing `offices/{ownerUid}` document. Ownership fields (`ownerUid`, `ownerOfficeId`, `refCode`, `createdAt`) are strictly immutable after creation.
4. Partner offices can read `visibility == 'network'` listings and click WhatsApp, but cannot modify, lock, change status, or delete another office's property.
5. Subscription entitlements (`entitlements/{officeId}`) and region lock flags (`regions/{regionId}`) are strictly read-only for offices and writable exclusively by verified admins (`isAdmin()`).
6. List queries on `properties` must enforce `resource.data.visibility == 'network' || resource.data.ownerUid == request.auth.uid || isAdmin()`.
7. All timestamps (`createdAt`, `updatedAt`) are validated against `request.time`.

## 2. The "Dirty Dozen" Attack Payloads
1. Unauthenticated write to `/properties/p1` -> `PERMISSION_DENIED`.
2. Unverified email (`email_verified: false`) attempting to create an office or property -> `PERMISSION_DENIED`.
3. Office A attempting to create `/properties/p2` with `ownerUid: officeB_uid` (identity spoofing) -> `PERMISSION_DENIED`.
4. Office A attempting to update Office B's property `priceUsd` or `status` -> `PERMISSION_DENIED`.
5. Office A attempting to pass a shadow field (`isFeatured: true`) on property create/update -> `PERMISSION_DENIED`.
6. Office A attempting to self-assign `verified: true` on `/offices/{officeA}` creation -> `PERMISSION_DENIED`.
7. Office A attempting to read `/offices/{officeB}/private/account` (PII leak) -> `PERMISSION_DENIED`.
8. Office A attempting to write `/entitlements/{officeA}` to change `planTier: 'enterprise'` -> `PERMISSION_DENIED`.
9. Office A attempting to overwrite `/handles/taken` owned by Office B -> `PERMISSION_DENIED`.
10. Injecting a 200-character junk string as a document ID -> `PERMISSION_DENIED` (`isValidId`).
11. Modifying an existing `closed` property's `title` or `priceUsd` without reopening -> `PERMISSION_DENIED`.
12. Passing a forged client timestamp (`createdAt: 2020-01-01`) or oversized string (`description.size() > 2000`) -> `PERMISSION_DENIED`.
