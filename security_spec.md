# Security Specification — KAINO TECH SOFTWARE SOLUTION

## 1. Data Invariants

1. **Public Write-Only Dropboxes (`contactInquiries`, `careerAppointments`)**
   - Unauthenticated website visitors MUST be able to `create` a valid inquiry or appointment request without being forced to sign in.
   - Public visitors MUST NOT be able to `get`, `list`, `update`, or `delete` any document in `contactInquiries` or `careerAppointments` (both contain PII: `email`, `phone`, `name`, `message`).
2. **Strict Admin Gate (`isAdmin()`)**
   - Only a signed-in user with `request.auth.token.email_verified == true` AND either a bootstrapped owner/company email (`vbdevilking001@gmail.com`, `kainotechsoftware@gmail.com`) or an existing `/admins/{uid}` document can `get`, `list`, `update`, or `delete` inquiries and appointments.
3. **Immutable Creation Fields & Server Timestamps**
   - Every created document MUST set `status == 'new'` and `createdAt == request.time`, and MUST NOT include `updatedAt`.
   - Every admin update MUST keep `createdAt` unchanged, set `updatedAt == request.time`, and restrict `affectedKeys()` strictly to `['status', 'updatedAt']`.
4. **Strict Key Allowlists & Size Bounds**
   - All creates enforce `hasAll(...)` and `hasOnly(...)` matching `firebase-blueprint.json` verbatim.
   - Every string field enforces exact `min`/`max` `.size()` bounds; emails and dates enforce regex patterns; `portfolioUrl` must be empty or begin with `http://` or `https://`.
5. **Path ID Hardening**
   - Single-document operations (`get`, `create`, `update`, `delete`) validate document IDs with `isValidId(id)` (`<= 128`, `^[a-zA-Z0-9_\-]+$`). `list` operations do not evaluate `isValidId()`.
6. **Out-of-Band Admin Collection (`/admins/{userId}`)**
   - Client SDK writes (`create`, `update`, `delete`) and `list` are permanently denied (`if false`). Only an existing verified admin can `get` an admin doc.

## 2. The "Dirty Dozen" Adversarial Payloads

All 12 payloads below MUST evaluate to `PERMISSION_DENIED`:

1. **PII Blanket Read (Unauthenticated `get`)**: Anonymous `get /contactInquiries/abc123` -> Denied (`isAdmin()` false).
2. **PII Query Scraping (Non-Admin `list`)**: Signed-in non-admin `list /careerAppointments` -> Denied (`isAdmin()` false).
3. **Email Spoofing Attack**: Signed-in user with `email: "kainotechsoftware@gmail.com"` and `email_verified: false` attempting `list /contactInquiries` -> Denied (`email_verified == true` gate).
4. **Self-Assigned Admin Escalation**: Signed-in user attempting `create /admins/<uid>` with `{ "email": "attacker@evil.com", "addedAt": "<now>" }` -> Denied (`allow create: if false`).
5. **Shadow Field Injection on Create**: Public `create /contactInquiries/inq1` adding `"isVerified": true` -> Denied (`hasOnly` check).
6. **Status Shortcutting on Create**: Public `create /contactInquiries/inq2` setting `"status": "replied"` -> Denied (`incoming().status == 'new'`).
7. **Forged Timestamp on Create**: Public `create /careerAppointments/app1` setting `"createdAt": "2020-01-01T00:00:00Z"` -> Denied (`incoming().createdAt == request.time`).
8. **ID Poisoning Attack**: Public `create /contactInquiries/<150-char-string>` -> Denied (`isValidId(inquiryId)`).
9. **Resource Exhaustion / Oversized String**: Public `create /contactInquiries/inq3` with `message` of length 3001 -> Denied (`message.size() <= 3000`).
10. **Invalid URL Scheme in Portfolio**: Public `create /careerAppointments/app2` with `"portfolioUrl": "javascript:alert(1)"` -> Denied (`portfolioUrl` scheme regex).
11. **Admin Tampering with Immutable Field on Update**: Admin `update /contactInquiries/inq1` modifying `email` or `createdAt` -> Denied (`affectedKeys().hasOnly(['status', 'updatedAt'])` and `createdAt == existing().createdAt`).
12. **Value Poisoning on Update**: Admin `update /careerAppointments/app1` setting `"status": 12345` or `"status": "deleted"` -> Denied (`isValidCareerAppointment(incoming())` enum check).

## 3. Red Team Audit Checklist

- Default-deny catch-all at top of `match /databases/{database}/documents`: Present.
- `incoming()` / `request.resource` never referenced in `read` or `delete`: Verified.
- No blanket `isSignedIn()` reads on PII collections: Verified.
- Every `string` checked with `.size()`: Verified.
- `isValid[Entity](incoming())` wraps every `create` and `update`: Verified.
- All `allow update` blocks enforce `affectedKeys().hasOnly(['status', 'updatedAt'])` and `updatedAt == request.time`: Verified.
- Bootstrapped admins require `email_verified == true`: Verified.
- Production hardening note: Review bootstrapped emails, configure App Check / rate protections for public dropbox forms, and add a Firestore Emulator test run before broad production launch.
