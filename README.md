# ServiceHub Backend v2 (MongoDB + JWT + Role-based)

Rebuild of the old JSON-file backend into a proper production-style structure:
MongoDB (Mongoose), JWT auth, customer/admin roles, separate WorkerProfile
records with admin verification, worker search, Cloudinary uploads, Swagger docs.

## 1. Setup

```bash
npm install
cp .env.example .env
```

Fill `.env`:
- `MONGO_URI` — MongoDB Atlas connection string (free cluster is fine)
- `JWT_SECRET` — any long random string
- `CLOUDINARY_*` — from your Cloudinary dashboard (same creds as your old project)
- `GOOGLE_CLIENT_ID` — only needed if you want to test Google login (optional, skip for now)

## 2. Seed categories (Plumbing, Electrician, etc — same as old data)

```bash
npm run seed:categories
```

## 3. Run

```bash
npm run dev      # nodemon
# or
npm start
```

Server: `http://localhost:5000`
Swagger docs (interactive, try-it-out works): `http://localhost:5000/api-docs`
Health check: `http://localhost:5000/health`

## 4. Testing in Postman

Import `ServiceHub.postman_collection.json` into Postman. It already has every
route grouped by folder (Auth / Categories / Workers / Bookings / Admin) with
`{{baseUrl}}` and token variables pre-wired.

**Typical test flow:**

1. **Register** a customer → `POST /auth/register` → copy the `token` from the
   response into the collection variable `userToken`.
2. **List categories** → `GET /categories` → copy a category `_id` into
   `categoryId`. (Run `npm run seed:categories` first if this is empty.)
3. **Apply as worker** → `POST /workers/apply` (as the same logged-in customer,
   using `userToken`) → this creates one separate `WorkerProfile` with status
   `pending`. The user remains a customer.
4. Since there's no admin yet, **manually promote yourself to admin** for testing
   (see "Creating your first admin" below), then get an `adminToken` by logging in
   again after promotion.
5. **Verify the worker** → `PATCH /admin/workers/{{workerId}}/verify` with
   `{"status": "VERIFIED"}` using `adminToken`.
6. **Nearby workers** → `GET /workers?lat=..&lng=..` (public, no token) —
   approved and available workers show up sorted by distance.
7. Log in as the worker's account again (or use a second registered account) and
   set `workerToken` — that's who accepts bookings.
8. **Create booking** → `POST /bookings` using `userToken` (a *different* user
   than the worker — a worker can't book themselves, though the API doesn't
   block it right now, keep test accounts separate to mirror real usage).
9. **Accept booking** → `PATCH /bookings/{{bookingId}}/status` with
   `{"status": "ACCEPTED"}` using `workerToken`.
10. Try the same call with `userToken` instead — you should get `403 Forbidden`.
    That's the role boundary working: only the worker on that booking can update it.

## 5. Creating your first admin

There's intentionally no public "become admin" endpoint. For local testing,
promote a user directly in MongoDB (Atlas UI, Compass, or `mongosh`):

```js
db.users.updateOne({ email: "shivam@example.com" }, { $addToSet: { roles: "ADMIN" } })
```

Then log in again — the new JWT will carry the `ADMIN` role.

## 6. What changed from the old JSON-based backend

- **Storage**: `workers.json`/`users.json`/`bookings.json` → MongoDB collections
  (`users`, `categories`, `bookings`). Old data is NOT auto-migrated — see note below.
- **Passwords**: were stored in plain text before. Now bcrypt-hashed
  (`passwordHash`, never returned in any response).
- **Auth**: was ID-in-URL with no verification (`/bookings/user/:userId` — anyone
  could pass any ID). Now every "my X" route reads identity from the JWT
  (`req.user.id`), never from params/body.
- **Worker login**: was phone-number-only, no password/OTP — anyone knowing a
  phone number could "log in" as that worker. Now OTP-based (`/auth/otp/*`).
- **Role boundary**: didn't exist. Now users have only `customer` or `admin`;
  `authenticate` + `requireAdmin` / `requireApprovedWorker` guard protected routes.
- **Worker separation**: worker data is stored in a separate `WorkerProfile`
  collection linked to the customer account by `userId`.
- **Distance search**: was a manual Haversine loop over every worker in JS.
  Now MongoDB `2dsphere` index + `$geoNear`.
- **Location entered twice**: booking now defaults to the user's saved profile
  location; override is optional instead of mandatory re-entry.
- **User/Worker split**: one account can hold both `USER` and `WORKER` roles
  (via `POST /workers/apply`) instead of being two disconnected systems.
- **Worker trust**: new `verification.status` (`PENDING`/`VERIFIED`/`REJECTED`/
  `SUSPENDED`) — workers aren't bookable until an admin verifies them.
- **API structure**: `/workers`, `/bookings`, `/users` (mismatched with old
  Swagger's `/api` base) → consistent `/api/v1/...`, Swagger URL fixed to match.
- **Security baseline added**: `helmet`, rate limiting on all auth endpoints,
  centralized error handler, 5MB upload limit.

## 7. Migrating your old JSON data (optional, not included)

Your old `data/users.json`, `workers.json`, `bookings.json` are NOT auto-imported,
on purpose:
- Old user passwords are plain text — they must **not** be copied into
  `passwordHash` as if already hashed. Old users should go through
  registration/password-reset again instead.
- Old numeric `Date.now()` IDs don't match MongoDB `ObjectId`s, so
  `workerId`/`userId` references in old bookings would need to be remapped.

If you want, next chat I can write a one-off `scripts/migrateJson.js` that reads
your existing JSON files, creates matching Mongo documents (skipping passwords),
and remaps booking references — just ask.

## 8. Still mocked / not wired to a real provider

- **OTP**: no SMS provider connected. OTPs are logged to the server console
  (`📱 [MOCK SMS] OTP for <phone>: 123456`) and stored in memory (lost on
  restart, won't work across multiple server instances). Swap `src/utils/otpStore.js`
  for Twilio/MSG91 + Redis before going live.
- **Google login**: works if you set `GOOGLE_CLIENT_ID` and send a real Google
  `id_token` — but since there's no frontend yet, you'd need to generate a test
  token via Google's OAuth Playground to try it in Postman.
