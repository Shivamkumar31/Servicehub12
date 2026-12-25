import os
os.makedirs('/mnt/data',exist_ok=True)
readme = r"""# GetWorkFy Backend

> A location-based local service discovery and booking platform connecting customers with verified service providers.

GetWorkFy allows customers to discover nearby professionals such as electricians, plumbers, cleaners and technicians, book their services, and manage bookings. Service providers can apply through their existing accounts and become publicly discoverable after admin verification.

The backend provides REST APIs using Node.js, Express, MongoDB, Mongoose and JWT authentication.

## 1. Technology stack

| Technology | Responsibility |
|---|---|
| Node.js | JavaScript runtime |
| Express.js | REST API and middleware |
| MongoDB Atlas | Persistent database |
| Mongoose | Schemas, relationships and indexes |
| JWT | Stateless authentication tokens |
| bcryptjs | Password hashing |
| Cloudinary | Worker image storage |
| Multer | Multipart image uploads |
| Google Auth Library | Google ID token verification |
| Groq | AI chatbot integration |
| Swagger/OpenAPI | Interactive API documentation |
| Helmet | Security-related HTTP headers |
| CORS | Cross-origin access control |
| express-rate-limit | Request abuse protection |
| Nodemon | Development server |

Versions depend on the repository's package.json.

## 2. High-level architecture

```mermaid
flowchart TD
    C["Customer - Web or Mobile"]
    W["Service Provider"]
    A["Administrator"]

    subgraph API["GetWorkFy Backend - Node.js and Express"]
        E["Express Application"]
        M["Security Middleware"]
        R["API Routes - /api/v1"]
        AU["Authentication Middleware"]
        CT["Controllers"]
        MD["Mongoose Models"]
    end

    subgraph DB["Data Storage"]
        U[("Users")]
        WP[("Worker Profiles")]
        CAT[("Categories")]
        B[("Bookings")]
        OTP[("In-memory OTP Store")]
    end

    subgraph EXT["External Services"]
        CL["Cloudinary"]
        G["Google Identity"]
        GR["Groq LLM API"]
    end

    C -->|"HTTPS / JSON"| E
    W -->|"HTTPS / JSON"| E
    A -->|"HTTPS / JSON"| E
    E --> M --> R --> AU --> CT --> MD
    MD --> U
    MD --> WP
    MD --> CAT
    MD --> B
    CT --> OTP
    CT -->|"Upload images"| CL
    CT -->|"Verify Google token"| G
    CT -->|"Chat request"| GR
```

### Request flow

```text
Client
  -> Express application
    -> Security and request middleware
      -> API router
        -> Authentication / authorization (protected routes)
          -> Controller
            -> Mongoose model
              -> MongoDB
          <- JSON response
```

Public routes do not require a JWT. The exact middleware order should be checked in the source code.

## 3. Getting started

### Prerequisites

- Node.js and npm
- MongoDB Atlas cluster or local MongoDB
- Cloudinary account for image uploads
- Git

### Installation

```bash
git clone <YOUR_BACKEND_REPOSITORY_URL>
cd <BACKEND_DIRECTORY>
npm install
cp .env.example .env
```

On Windows PowerShell:

```powershell
Copy-Item .env.example .env
```

### Environment configuration

Example only. Match the variable names to `.env.example` in your repository.

```dotenv
PORT=5000
NODE_ENV=development

MONGO_URI=mongodb+srv://<username>:<password>@<cluster>/<database>
JWT_SECRET=<generate-a-long-random-secret>

CLOUDINARY_CLOUD_NAME=
CLOUDINARY_API_KEY=
CLOUDINARY_API_SECRET=

GOOGLE_CLIENT_ID=
GROQ_API_KEY=
GROQ_MODEL=

CLIENT_URL=http://localhost:3000
```

Generate a JWT secret:

```bash
node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"
```

Never commit `.env`, database credentials or API keys. Restrict production CORS to trusted frontend origins.

### Seed service categories

```bash
npm run seed:categories
```

Typical categories:

- Plumbing
- Electrician
- Cleaning
- AC repair
- Appliance repair

Actual categories depend on the seed script.

### Run the server

```bash
npm run dev
```

Or:

```bash
npm start
```

| Resource | Local URL |
|---|---|
| Backend | http://localhost:5000 |
| Health | http://localhost:5000/health |
| Swagger UI | http://localhost:5000/api-docs |
| Versioned API | http://localhost:5000/api/v1 |

## 4. Authentication and authorization

### Authentication vs authorization

- **Authentication:** Who are you? Verify the JWT and identify the account.
- **Authorization:** What are you allowed to do? Check admin permissions, approved worker status or booking ownership.

### Customer registration

```mermaid
sequenceDiagram
    actor Customer
    participant API as Auth API
    participant Controller
    participant DB as MongoDB
    participant JWT

    Customer->>API: POST /api/v1/auth/register
    API->>Controller: Validate request
    Controller->>DB: Check existing email
    DB-->>Controller: Existing user or none
    Controller->>Controller: Hash password with bcrypt
    Controller->>DB: Save user and password hash
    DB-->>Controller: Created account
    Controller->>JWT: Sign token with account identity
    JWT-->>Controller: Access token
    Controller-->>Customer: User data and token
```

Example request:

```http
POST /api/v1/auth/register
Content-Type: application/json
```

```json
{
  "name": "akash",
  "email": "akash@gmail.com",
  "password": "1234567890"
}
```

Windows PowerShell:

```powershell
$body = @{
    name = "akash"
    email = "akash@gmail.com"
    password = "1234567890"
} | ConvertTo-Json

$response = Invoke-RestMethod `
    -Method Post `
    -Uri "http://localhost:5000/api/v1/auth/register" `
    -ContentType "application/json" `
    -Body $body

$response
```

The password above is an example only. Use a strong unique password outside disposable local testing.

### Email and password login

```mermaid
flowchart TD
    A["Email and password"] --> B["Find user by email"]
    B --> C{"User exists?"}
    C -->|No| F["Reject credentials"]
    C -->|Yes| D["Compare password with bcrypt hash"]
    D --> E{"Password valid and account active?"}
    E -->|No| F
    E -->|Yes| G["Sign JWT"]
    G --> H["Return token and account data"]
```

```http
POST /api/v1/auth/login
Content-Type: application/json
```

```json
{
  "email": "akash@gmail.com",
  "password": "1234567890"
}
```

### Accessing protected routes

```http
Authorization: Bearer <YOUR_JWT>
```

PowerShell:

```powershell
$login = Invoke-RestMethod `
    -Method Post `
    -Uri "http://localhost:5000/api/v1/auth/login" `
    -ContentType "application/json" `
    -Body '{"email":"akash@gmail.com","password":"1234567890"}'

$token = $login.token
$headers = @{ Authorization = "Bearer $token" }
```

Check the actual response structure if the token is nested.

### JWT middleware

```mermaid
flowchart TD
    A["Incoming protected request"] --> B{"Bearer token present?"}
    B -->|No| X["401 Unauthorized"]
    B -->|Yes| C["Verify signature and expiration"]
    C --> D{"Token valid?"}
    D -->|No| X
    D -->|Yes| E["Load account from MongoDB"]
    E --> F{"Account active?"}
    F -->|No| X
    F -->|Yes| G["Attach identity to req.user"]
    G --> H["Continue to authorization checks"]
```

Reloading the user from MongoDB allows role changes and account deactivation to take effect without waiting for an old JWT to expire, assuming middleware checks current database state.

A JWT is signed, not encrypted. Do not include passwords, secrets or unnecessary personal data in its payload.

### Roles and permissions

| Operation | Public | Customer | Approved worker | Admin |
|---|---|---|---|---|
| Register / login | Yes | Yes | Yes | Yes |
| View categories | Yes | Yes | Yes | Yes |
| Search nearby workers | Yes | Yes | Yes | Yes |
| Apply as worker | No | Yes | Yes | Depends on route |
| Create booking | No | Yes | If customer actions allowed | Depends on route |
| Accept assigned booking | No | No | Yes | Depends on route |
| Verify worker | No | No | No | Yes |
| Manage user suspension | No | No | No | Yes |

A worker is a separate WorkerProfile associated with a user account. The supplied description uses both `USER/WORKER/ADMIN` roles and separate worker approval checks. Confirm the actual implementation before assuming a specific roles array.

## 5. Worker onboarding and verification

```mermaid
stateDiagram-v2
    [*] --> CustomerAccount
    CustomerAccount --> Pending: Submit worker application
    Pending --> Verified: Admin approves
    Pending --> Rejected: Admin rejects
    Verified --> Suspended: Admin suspends
    Suspended --> Verified: Admin restores
```

### Workflow

1. User registers or logs in.
2. User submits worker application.
3. Backend validates category and required information.
4. WorkerProfile is created and linked to the user.
5. Profile enters pending verification.
6. Admin reviews the application.
7. Verified and available workers can appear in public search.
8. Approved worker can manage eligible assigned bookings.

Verification and availability are different:

- **Verification:** Can this provider operate on the platform?
- **Availability:** Is this provider currently accepting work?

Example verification body:

```json
{
  "status": "VERIFIED"
}
```

```http
PATCH /api/v1/admin/workers/<workerId>/verify
Authorization: Bearer <ADMIN_TOKEN>
```

## 6. MongoDB database design

Conceptual entity relationship diagram. This shows logical relationships, not exact schema fields.

```mermaid
erDiagram
    USER ||--o| WORKER_PROFILE : "has"
    USER ||--o{ BOOKING : "creates"
    WORKER_PROFILE ||--o{ BOOKING : "receives"
    CATEGORY ||--o{ WORKER_PROFILE : "classifies"
    CATEGORY ||--o{ BOOKING : "describes"

    USER {
        ObjectId _id PK
        string name
        string email
        string passwordHash
        string_array roles
    }
    WORKER_PROFILE {
        ObjectId _id PK
        ObjectId userId FK
        ObjectId categoryId FK
        string verificationStatus
        boolean available
        GeoJSON location
    }
    CATEGORY {
        ObjectId _id PK
        string name
        boolean active
    }
    BOOKING {
        ObjectId _id PK
        ObjectId customerId FK
        ObjectId workerProfileId FK
        ObjectId categoryId FK
        string status
    }
```

The exact field names, reference targets and cardinalities must be confirmed in the Mongoose models. For example, a repository may store a worker's User ID rather than WorkerProfile ID on a booking.

### Collections

| Collection | Purpose |
|---|---|
| `users` | Account, credentials, contact information, account status |
| `workerprofiles` | Skills, service category, verification, availability, location |
| `categories` | Service types |
| `bookings` | Customer requests, assigned worker and lifecycle |
| OTP store | Temporary in-memory OTP data, not persistent MongoDB data |

### Why separate User and WorkerProfile?

A single person can be a customer and also provide services.

```text
User account
  |
  +-- Login credentials
  +-- Customer information
  +-- WorkerProfile (optional)
        +-- Skills
        +-- Verification
        +-- Service location
        +-- Availability
```

This avoids creating disconnected identities for the same person.

## 7. Location-based worker discovery

This is the core discovery feature of GetWorkFy.

Instead of downloading every worker and calculating distances in JavaScript, MongoDB can perform geographic filtering and distance sorting using a `2dsphere` index and `$geoNear`.

### Location search flow

```mermaid
flowchart TD
    A["Customer selects location and service"] --> B["Frontend obtains latitude and longitude"]
    B --> C["GET /workers with coordinates"]
    C --> D["Validate latitude, longitude and filters"]
    D --> E["MongoDB geo query"]
    E --> F["Filter verified and available workers"]
    F --> G["Sort by distance"]
    G --> H["Return matching workers"]
    H --> I["Display nearby providers"]
```

### GeoJSON storage

MongoDB stores coordinates in this order:

```text
[longitude, latitude]
```

Example:

```js
location: {
  type: "Point",
  coordinates: [85.1376, 25.5941]
}
```

Illustrative Patna coordinates, not a precise user location.

### Create geospatial index

Illustrative Mongoose schema:

```js
const workerSchema = new mongoose.Schema({
  location: {
    type: {
      type: String,
      enum: ["Point"],
      default: "Point"
    },
    coordinates: {
      type: [Number]
    }
  }
});

workerSchema.index({ location: "2dsphere" });
```

### Nearby search example

```js
const workers = await WorkerProfile.aggregate([
  {
    $geoNear: {
      near: {
        type: "Point",
        coordinates: [Number(lng), Number(lat)]
      },
      distanceField: "distanceMeters",
      maxDistance: 10000,
      spherical: true,
      query: {
        "verification.status": "VERIFIED",
        available: true
      }
    }
  },
  {
    $limit: 20
  }
]);
```

This is illustrative code, not copied from the repository. Adapt the verification and availability fields to your actual schema.

### Example request

```http
GET /api/v1/workers?lat=25.5941&lng=85.1376
```

If supported by your API, additional filters could include category, radius, price and pagination.

### Why geospatial indexes?

| Manual JavaScript search | MongoDB geospatial search |
|---|---|
| Fetch many workers first | Query indexed locations |
| Calculate distance in application | Calculate distance in database |
| Filter results in application | Filter at database level |
| Less suitable as data grows | More scalable with proper indexing |

Performance still depends on index design, data size, filters and query execution plans.

### Coordinate validation

```js
const latNum = Number(lat);
const lngNum = Number(lng);

if (
  !Number.isFinite(latNum) ||
  !Number.isFinite(lngNum) ||
  latNum < -90 || latNum > 90 ||
  lngNum < -180 || lngNum > 180
) {
  return res.status(400).json({
    message: "Invalid coordinates"
  });
}
```

Also reject missing values before converting them to numbers.

### Discovery is not automatically intelligent matching

Current architecture describes geographic discovery. It does not by itself guarantee personalized ranking, worker quality prediction, traffic-aware distance or AI matching. These require additional ranking logic and data.

## 8. Booking lifecycle

### Booking state machine

```mermaid
stateDiagram-v2
    [*] --> PENDING: Customer creates booking
    PENDING --> ACCEPTED: Assigned worker accepts
    PENDING --> REJECTED: Worker rejects
    PENDING --> CANCELLED: Authorized cancellation
    ACCEPTED --> IN_PROGRESS: Service starts
    ACCEPTED --> CANCELLED: Authorized cancellation
    IN_PROGRESS --> COMPLETED: Service finishes
```

Exact allowed transitions depend on the booking controller. The diagram is a conceptual lifecycle using the statuses described for GetWorkFy.

### Booking sequence

```mermaid
sequenceDiagram
    actor Customer
    participant API as Booking API
    participant DB as MongoDB
    actor Worker

    Customer->>API: Create booking with JWT
    API->>API: Authenticate customer
    API->>DB: Validate worker and category
    API->>DB: Save booking as PENDING
    API-->>Customer: Booking created
    Worker->>API: Accept booking with worker JWT
    API->>API: Check worker approval and ownership
    API->>DB: Update booking to ACCEPTED
    API-->>Worker: Updated booking
```

### Example create booking

```http
POST /api/v1/bookings
Authorization: Bearer <CUSTOMER_TOKEN>
Content-Type: application/json
```

Illustrative request:

```json
{
  "workerId": "<WORKER_ID>",
  "categoryId": "<CATEGORY_ID>"
}
```

Check Swagger for exact required fields such as address, date, service description and location.

### Example status update

```http
PATCH /api/v1/bookings/<bookingId>/status
Authorization: Bearer <WORKER_TOKEN>
Content-Type: application/json
```

```json
{
  "status": "ACCEPTED"
}
```

### Authorization checks

Never trust the client to decide whether a booking can be updated.

```text
1. Verify JWT.
2. Load current account.
3. Find booking.
4. Check that the worker belongs to the account.
5. Validate current status.
6. Validate requested transition.
7. Save update.
```

Recommended atomic update pattern:

```js
const booking = await Booking.findOneAndUpdate(
  {
    _id: bookingId,
    workerId: currentWorkerId,
    status: "PENDING"
  },
  {
    $set: { status: "ACCEPTED" }
  },
  {
    new: true
  }
);
```

Adapt `workerId` to the actual model. Atomic conditional updates reduce conflicting transitions but do not replace ownership and business-rule checks.

## 9. Admin architecture

```mermaid
flowchart TD
    A["Admin login"] --> B["JWT authentication"]
    B --> C{"Admin permission?"}
    C -->|No| D["403 Forbidden"]
    C -->|Yes| E["Admin controller"]
    E --> F["Review worker profiles"]
    E --> G["Verify or reject workers"]
    E --> H["Suspend or activate accounts"]
    E --> I["Category management"]
```

### Creating the first admin

There should be no public endpoint that allows arbitrary users to promote themselves.

For local development only, using `mongosh` or the MongoDB UI:

```js
db.users.updateOne(
  { email: "akash@gmail.com" },
  { $addToSet: { roles: "ADMIN" } }
)
```

This command assumes the schema uses an array called `roles` and uppercase `ADMIN`. Confirm before executing.

Then log in again to obtain a new token. Never expose database write credentials to frontend clients.

## 10. OTP and Google login

### OTP flow

```mermaid
sequenceDiagram
    actor User
    participant API
    participant Store as OTP Store
    participant SMS as Mock SMS Console

    User->>API: Request OTP
    API->>API: Generate OTP
    API->>Store: Store temporary OTP
    API->>SMS: Log OTP
    User->>API: Submit phone and OTP
    API->>Store: Verify code and expiry
    Store-->>API: Verification result
    API-->>User: Authentication result
```

Current described limitation:

- No real SMS provider.
- OTP is stored in application memory.
- Restarting the server clears OTP data.
- Multiple backend instances cannot reliably share OTP state.

Before production:

- Integrate Twilio, MSG91 or another SMS provider.
- Store OTP verification state in a shared store such as Redis if needed.
- Hash OTP values at rest where applicable.
- Enforce short expiration, attempt limits and replay prevention.
- Never log real production OTPs.

### Google login

```mermaid
sequenceDiagram
    actor User
    participant Client as Frontend
    participant Google
    participant API as Backend
    participant DB as MongoDB

    User->>Client: Continue with Google
    Client->>Google: Authenticate
    Google-->>Client: Google ID token
    Client->>API: Send ID token
    API->>Google: Verify token signature and audience
    Google-->>API: Verified identity
    API->>DB: Find or create account
    API-->>Client: Application JWT
```

The backend must validate the Google token and intended audience rather than trusting profile information sent by the client.

## 11. Image upload architecture

```mermaid
flowchart LR
    A["Worker uploads photo"] --> B["Authenticated API"]
    B --> C["Multer validation"]
    C --> D["Cloudinary upload"]
    D --> E["Image URL and public ID"]
    E --> F["Save reference in MongoDB"]
```

Responsibilities:

- Multer handles multipart uploads.
- Validate allowed MIME types and file size.
- Cloudinary stores the image.
- MongoDB stores image references.
- Backend controls who can upload or modify the worker profile.

The described upload limit is 5 MB. Verify the actual configuration.

Recommended production checks:

- Validate actual file type, not only filename.
- Restrict formats.
- Avoid accepting arbitrary remote URLs.
- Remove unused Cloudinary assets where appropriate.
- Do not expose API secrets.

## 12. AI chatbot architecture

```mermaid
sequenceDiagram
    actor Customer
    participant Frontend
    participant API as Chat API
    participant Service as Chat Service
    participant Groq

    Customer->>Frontend: Ask a service question
    Frontend->>API: Send message
    API->>API: Validate and rate limit
    API->>Service: Prepare request
    Service->>Groq: Completion request
    Groq-->>Service: Generated response
    Service-->>API: Assistant response
    API-->>Frontend: JSON response
```

The chatbot can help users understand services and navigate the platform.

Important distinction:

- Groq generates responses.
- MongoDB provides application data.
- Geographic search finds nearby workers.
- AI does not automatically know live booking or worker data unless explicitly connected to trusted backend tools.

For future agentic capabilities, expose controlled backend functions instead of giving an LLM unrestricted database access.

## 13. API reference

Base URL:

```text
http://localhost:5000/api/v1
```

The following are route groups or confirmed example endpoints from the supplied description. Use Swagger as the source of truth for exact paths and payloads.

| Module | Method | Endpoint | Access |
|---|---|---|---|
| Health | GET | `/health` | Public |
| Auth | POST | `/api/v1/auth/register` | Public |
| Auth | POST | `/api/v1/auth/login` | Public |
| Categories | GET | `/api/v1/categories` | Public |
| Workers | GET | `/api/v1/workers` | Public |
| Workers | POST | `/api/v1/workers/apply` | Authenticated |
| Bookings | POST | `/api/v1/bookings` | Authenticated |
| Booking status | PATCH | `/api/v1/bookings/:id/status` | Authorized |
| Admin | PATCH | `/api/v1/admin/workers/:id/verify` | Admin |

Additional modules described: user profile, OTP, Google authentication, worker profile, worker photos, booking history, account management and chat.

Swagger:

```text
http://localhost:5000/api-docs
```

## 14. HTTP status codes

| Code | Meaning |
|---|---|
| 200 | Successful request |
| 201 | Resource created |
| 400 | Invalid input |
| 401 | Missing or invalid authentication |
| 403 | Authenticated but not permitted |
| 404 | Resource not found |
| 409 | Conflict, if implemented |
| 429 | Too many requests |
| 500 | Unexpected server error |

A worker attempting to update another worker's booking should be denied. Depending on the implementation, an API may return 403 or deliberately return 404 to avoid disclosing resource existence.

## 15. Security architecture

```mermaid
flowchart TD
    A["Incoming request"] --> B["Helmet and CORS"]
    B --> C["Rate limiting"]
    C --> D["Body parsing and validation"]
    D --> E{"Protected route?"}
    E -->|No| G["Controller"]
    E -->|Yes| F["JWT and permission checks"]
    F --> G
    G --> H["Database or external service"]
    H --> I["Safe JSON response"]
```

Security practices:

- Hash passwords using bcrypt.
- Never return password hashes.
- Validate and sanitize input.
- Limit auth and chat requests.
- Verify JWT signatures and expiry.
- Enforce booking ownership on the server.
- Restrict admin routes.
- Restrict upload size and file types.
- Use HTTPS in production.
- Keep credentials in environment variables.
- Restrict MongoDB network access.
- Configure trusted proxy settings correctly behind hosting infrastructure.
- Use centralized error handling without exposing stack traces in production.

### Example centralized error handler

Illustrative implementation:

```js
app.use((err, req, res, next) => {
  console.error(err);

  const status = err.statusCode || 500;

  res.status(status).json({
    success: false,
    message:
      process.env.NODE_ENV === "production" && status === 500
        ? "Internal server error"
        : err.message
  });
});
```

## 16. Deployment architecture

A deployment using Vercel for the frontend and Render for the backend:

```mermaid
flowchart TD
    U["Customer or Worker"] --> D["GetWorkFy Domain"]
    D --> V["Frontend - Vercel"]
    V -->|"HTTPS REST API"| R["Backend - Render"]
    R --> M[("MongoDB Atlas")]
    R --> C["Cloudinary"]
    R --> G["Google Identity"]
    R --> L["Groq"]
```

If the backend runs on a free or sleeping hosting instance, the first request after inactivity may experience cold-start latency. This depends on the hosting plan and provider behavior.

Production checklist:

- Configure production environment variables.
- Restrict CORS to the frontend domain.
- Confirm database access and connection limits.
- Configure HTTPS.
- Monitor application errors.
- Configure logging without leaking credentials.
- Confirm API health checks.
- Validate indexes and query performance.
- Back up important data.
- Connect a real SMS provider before advertising OTP login.

## 17. Example testing workflow

### Step 1: Register a customer

```powershell
$body = @{
    name = "akash"
    email = "akash@gmail.com"
    password = "1234567890"
} | ConvertTo-Json

$user = Invoke-RestMethod `
    -Method Post `
    -Uri "http://localhost:5000/api/v1/auth/register" `
    -ContentType "application/json" `
    -Body $body

$user
```

### Step 2: Fetch categories

```powershell
Invoke-RestMethod `
    -Uri "http://localhost:5000/api/v1/categories"
```

### Step 3: Log in and store token

```powershell
$login = Invoke-RestMethod `
    -Method Post `
    -Uri "http://localhost:5000/api/v1/auth/login" `
    -ContentType "application/json" `
    -Body '{"email":"akash@gmail.com","password":"1234567890"}'

$token = $login.token
$headers = @{ Authorization = "Bearer $token" }
```

### Step 4: Apply as worker

Use the exact payload from Swagger:

```powershell
$workerBody = @{
    categoryId = "<CATEGORY_ID>"
    # Add other required fields from Swagger
} | ConvertTo-Json

Invoke-RestMethod `
    -Method Post `
    -Uri "http://localhost:5000/api/v1/workers/apply" `
    -Headers $headers `
    -ContentType "application/json" `
    -Body $workerBody
```

### Step 5: Promote a separate test admin

Prefer a dedicated test admin account rather than the worker or customer used in permission tests.

```js
db.users.updateOne(
  { email: "admin@example.com" },
  { $addToSet: { roles: "ADMIN" } }
)
```

Register that test account first. This assumes the roles schema described earlier.

### Step 6: Verify the worker

```powershell
$adminHeaders = @{ Authorization = "Bearer $adminToken" }

Invoke-RestMethod `
    -Method Patch `
    -Uri "http://localhost:5000/api/v1/admin/workers/<WORKER_ID>/verify" `
    -Headers $adminHeaders `
    -ContentType "application/json" `
    -Body '{"status":"VERIFIED"}'
```

### Step 7: Search nearby workers

```powershell
Invoke-RestMethod `
    -Uri "http://localhost:5000/api/v1/workers?lat=25.5941&lng=85.1376"
```

### Step 8: Create and accept booking

Use three separate accounts when testing permissions:

```text
Account A: Customer
Account B: Approved worker
Account C: Administrator
```

- Customer creates booking.
- Assigned worker accepts it.
- Unrelated customer or worker must not update it.
- Admin permissions should be tested separately.

## 18. Performance and scalability

### Existing architectural direction

- Database-backed persistence instead of JSON files.
- Geospatial indexing instead of application-level distance loops.
- JWT-based authentication.
- Separate worker profile data.
- Centralized middleware and error handling.

### Recommended improvements

| Area | Improvement |
|---|---|
| Search | Pagination, bounded radius and compound index analysis |
| Database | Explain plans, appropriate indexes and connection monitoring |
| Booking | Atomic transitions and duplicate request handling |
| OTP | Shared expiring store and real SMS provider |
| Rate limiting | Shared store for multiple API instances |
| Images | Compression and lifecycle cleanup |
| Notifications | Background queue and retries |
| Observability | Structured logs, request IDs and metrics |
| Testing | Integration tests for permissions and booking states |
| Caching | Consider only after measuring bottlenecks |

Redis caching is not claimed as implemented. Add it only when actual usage or measurement justifies it.

### Booking concurrency

Two requests can arrive almost simultaneously. A safe implementation should avoid relying on a separate read followed by an unconditional write.

Use:

- Atomic conditional updates.
- Idempotency keys where appropriate.
- Transactions when multiple documents must change together.
- Unique indexes for actual uniqueness constraints.

These are recommended improvements, not claims about current code.

## 19. Error handling and troubleshooting

| Problem | Possible reason | Check |
|---|---|---|
| MongoDB connection fails | URI, network access, credentials | Atlas configuration and environment |
| Registration fails | Duplicate email or invalid payload | Response and validation |
| Login returns 401 | Invalid credentials or token | Account and request body |
| Admin route returns 403 | Missing admin permission | Database role and new login |
| Worker not visible | Pending verification or unavailable | Worker profile |
| Location search empty | Wrong coordinates or radius | GeoJSON and index |
| Cloudinary upload fails | Missing credentials or invalid file | Environment and middleware |
| OTP stops working | Server restarted | In-memory store |
| Chat fails | Missing Groq configuration | Environment and service logs |
| First API call is slow | Possible sleeping backend | Hosting logs |

### Health check

```powershell
Invoke-RestMethod -Uri "http://localhost:5000/health"
```

### Check geospatial indexes

In MongoDB:

```js
db.workerprofiles.getIndexes()
```

Use the actual collection name.

## 20. Suggested test coverage

- Register with a new email.
- Reject duplicate email.
- Reject incorrect password.
- Reject missing or expired JWT.
- Prevent public admin promotion.
- Prevent pending workers from accepting bookings.
- Return only publicly eligible workers in discovery.
- Reject invalid coordinates.
- Reject unauthorized booking changes.
- Reject invalid booking state transitions.
- Prevent exposure of password hashes.
- Reject oversized or unsupported uploads.
- Rate-limit repeated authentication attempts.
- Test OTP expiration and reuse.
- Test account deactivation against an existing JWT.

## 21. Suggested repository organization

The following is a recommended structure, not a verified representation of the current repository.

```text
getworkfy-backend/
├── src/
│   ├── config/
│   │   ├── database.js
│   │   └── cloudinary.js
│   ├── controllers/
│   │   ├── authController.js
│   │   ├── userController.js
│   │   ├── workerController.js
│   │   ├── bookingController.js
│   │   ├── categoryController.js
│   │   ├── adminController.js
│   │   └── chatController.js
│   ├── middleware/
│   │   ├── auth.js
│   │   ├── roles.js
│   │   ├── upload.js
│   │   ├── rateLimit.js
│   │   └── errorHandler.js
│   ├── models/
│   │   ├── User.js
│   │   ├── WorkerProfile.js
│   │   ├── Booking.js
│   │   └── Category.js
│   ├── routes/
│   │   ├── authRoutes.js
│   │   ├── userRoutes.js
│   │   ├── workerRoutes.js
│   │   ├── bookingRoutes.js
│   │   ├── categoryRoutes.js
│   │   ├── adminRoutes.js
│   │   └── chatRoutes.js
│   ├── services/
│   │   └── chatService.js
│   ├── utils/
│   │   └── otpStore.js
│   ├── app.js
│   └── server.js
├── scripts/
├── docs/
├── .env.example
├── .gitignore
├── package.json
└── README.md
```

## 22. Legacy JSON migration

Old JSON files should not be imported blindly.

Migration requirements:

1. Back up old files.
2. Validate records.
3. Re-register or reset passwords rather than importing plaintext passwords.
4. Generate new MongoDB ObjectIds.
5. Map old IDs to new IDs.
6. Rebuild booking references.
7. Validate migrated counts and relationships.
8. Test in a staging database before production migration.

Migration is not included in the described backend.

## 23. Current limitations and future roadmap

| Feature | Status |
|---|---|
| MongoDB persistence | Described as implemented |
| JWT authentication | Described as implemented |
| Worker verification | Described as implemented |
| Geographic worker search | Described as implemented |
| Cloudinary integration | Described as implemented/configurable |
| Groq chatbot | Described as configurable |
| OTP delivery | Mocked |
| Real SMS integration | Not wired |
| Redis caching | Not implemented in described architecture |
| Automated notifications | Future improvement |
| Intelligent provider matching | Future improvement |
| Online payments | Not established by supplied backend description |

Future features:

- Provider ranking based on distance, service quality and availability.
- Booking notifications.
- Real OTP delivery.
- Online payment integration with verified webhook handling.
- Search pagination and observability.
- Automated booking reminders.
- Provider analytics and admin dashboards.

## 24. Architecture decisions

### Why MongoDB?

Flexible document storage for user accounts, worker profiles, categories and bookings, with native geospatial querying.

### Why JWT?

The frontend can authenticate API requests using bearer tokens without maintaining a server-side session for every request.

### Why WorkerProfile?

A customer account can apply to become a provider without creating a completely separate login identity.

### Why `$geoNear`?

The database can calculate and sort geographic distances instead of requiring the application to load all providers.

### Why admin verification?

It separates worker onboarding from public discoverability and helps establish a trust boundary.

### Why Swagger?

It provides interactive documentation for developers and testers without requiring every endpoint to be explained manually.

---

**GetWorkFy Backend** — Local service discovery, provider verification and booking management.
"""
path='/mnt/data/GetWorkFy_Backend_README.md'
with open(path,'w',encoding='utf-8') as f:f.write(readme)
print(path, len(readme), 'characters')
