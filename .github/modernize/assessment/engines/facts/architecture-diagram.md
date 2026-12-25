# Architecture Diagram

This document describes the backend as it is implemented in the repository. It is an Express API backed by MongoDB, with optional external identity, image, and chat providers.

## Application Architecture

<!-- mermaid-checked: no \n, no em-dash/en-dash, no {} in labels, subgraphs are id["label"], arrows are -->|"label"|, all subgraphs closed by end, ids unique -->
```mermaid
flowchart TD
    subgraph ClientLayer["Client Layer"]
        Client["Web or mobile API client"]
    end
    subgraph ApiLayer["ServiceHub API - Node and Express"]
        Http["REST API"]
        Middleware["Security and request middleware"]
        Routes["Versioned API routes"]
        Controllers["Controllers"]
        Services["Chat service"]
        Models["Mongoose models"]
        Auth["JWT and role checks"]
        Upload["Image upload middleware"]
    end
    subgraph DataLayer["Data Storage"]
        Mongo[("MongoDB")]
        OtpMemory[("In-memory OTP store")]
    end
    subgraph Providers["External Providers"]
        Cloudinary["Cloudinary image storage"]
        Google["Google identity verification"]
        Groq["Groq chat API"]
    end

    Client -->|"HTTP and JSON"| Http
    Http -->|"headers and body"| Middleware
    Middleware -->|"dispatch"| Routes
    Routes -->|"select handler"| Controllers
    Controllers -->|"verify bearer token"| Auth
    Controllers -->|"read and write"| Models
    Models -->|"MongoDB queries"| Mongo
    Controllers -->|"request or verify OTP"| OtpMemory
    Controllers -->|"verify Google token"| Google
    Controllers -->|"upload photo"| Upload
    Upload -->|"store image"| Cloudinary
    Controllers -->|"chat request"| Services
    Services -->|"completion request"| Groq
```

### Technology Stack Summary

| Layer | Technology | Version | Purpose |
|---|---|---|---|
| Runtime | Node.js | Not pinned in package.json | Runs the API server |
| HTTP API | Express | ^4.19.2 | Routing, JSON handling, HTTP middleware |
| Persistence | MongoDB with Mongoose | Mongoose ^8.5.0 | Documents, schemas, references, and indexes |
| Authentication | JSON Web Token and bcryptjs | jsonwebtoken ^9.0.2; bcryptjs ^2.4.3 | Bearer tokens and password hashing |
| Security | Helmet, CORS, express-rate-limit | ^7.1.0, ^2.8.5, ^7.4.0 | HTTP headers, cross-origin access, request limits |
| Image uploads | Multer and Cloudinary | Multer ^1.4.5-lts.1; Cloudinary ^1.41.3 | Worker profile photo uploads |
| External login | google-auth-library | ^9.11.0 | Validate Google ID tokens |
| Chat | Groq chat completions API | Model configured by environment | Generate assistant replies |
| API documentation | Swagger UI and swagger-jsdoc | ^5.0.1, ^6.2.8 | Interactive OpenAPI documentation |

### Data Storage & External Services

MongoDB stores users, worker profiles, service categories, and bookings. The OTP implementation is only an in-memory map, so codes disappear on restart and are not shared by multiple server instances. Worker photos are sent to Cloudinary; Google sign-in validates tokens with Google's library; chat requests are forwarded to Groq when configured. No production SMS provider is wired up.

### Key Architectural Decisions

- User accounts and worker profiles are separate records; a worker profile links back to a user account and starts pending admin approval.
- Controllers contain request/business logic and use Mongoose models directly; there is no separate repository layer.
- Authentication is a bearer JWT, while middleware reloads the account from MongoDB so deactivation and role changes can take effect before token expiry.

## Component Relationships

<!-- mermaid-checked: no \n, no em-dash/en-dash, no {} in labels, subgraphs are id["label"], arrows are -->|"label"|, all subgraphs closed by end, ids unique -->
```mermaid
flowchart LR
    subgraph cPresentation["HTTP Presentation"]
        cAuthRoutes["Auth routes"]
        cUserRoutes["User routes"]
        cWorkerRoutes["Worker routes"]
        cBookingRoutes["Booking routes"]
        cCategoryRoutes["Category routes"]
        cAdminRoutes["Admin routes"]
        cChatRoutes["Chat route"]
    end
    subgraph cBusiness["Controllers and Services"]
        cAuthController["Auth controller"]
        cUserController["User controller"]
        cWorkerController["Worker controller"]
        cBookingController["Booking controller"]
        cCategoryController["Category controller"]
        cAdminController["Admin controller"]
        cChatController["Chat controller"]
        cChatService["Chat service"]
    end
    subgraph cData["Data Access"]
        cUserModel["User model"]
        cWorkerModel["WorkerProfile model"]
        cBookingModel["Booking model"]
        cCategoryModel["Category model"]
    end
    subgraph cCrossCutting["Cross-Cutting"]
        cJwtMiddleware["JWT authentication"]
        cRoleMiddleware["Role and worker approval checks"]
        cErrorMiddleware["Async error handling"]
        cRateMiddleware["Auth and chat rate limits"]
        cUploadMiddleware["Cloudinary upload"]
    end

    cAuthRoutes -->|"calls"| cAuthController
    cUserRoutes -->|"calls"| cUserController
    cWorkerRoutes -->|"calls"| cWorkerController
    cWorkerRoutes -->|"worker booking actions"| cBookingController
    cBookingRoutes -->|"calls"| cBookingController
    cCategoryRoutes -->|"calls"| cCategoryController
    cAdminRoutes -->|"calls"| cAdminController
    cChatRoutes -->|"calls"| cChatController
    cAuthController -->|"reads and writes"| cUserModel
    cAuthController -->|"loads worker details"| cWorkerModel
    cUserController -->|"reads and updates"| cUserModel
    cWorkerController -->|"reads and updates"| cWorkerModel
    cWorkerController -->|"checks category"| cCategoryModel
    cBookingController -->|"reads and writes"| cBookingModel
    cBookingController -->|"checks user and worker"| cUserModel
    cBookingController -->|"checks worker profile"| cWorkerModel
    cBookingController -->|"loads category"| cCategoryModel
    cCategoryController -->|"reads and writes"| cCategoryModel
    cAdminController -->|"reviews worker profiles"| cWorkerModel
    cAdminController -->|"suspends accounts"| cUserModel
    cChatController -->|"calls"| cChatService
    cAuthRoutes -.->|"protects private routes"| cJwtMiddleware
    cUserRoutes -.->|"protects private routes"| cJwtMiddleware
    cBookingRoutes -.->|"protects private routes"| cJwtMiddleware
    cAdminRoutes -.->|"requires admin"| cRoleMiddleware
    cWorkerRoutes -.->|"requires approved worker"| cRoleMiddleware
    cAuthRoutes -.->|"limits attempts"| cRateMiddleware
    cChatRoutes -.->|"limits requests"| cRateMiddleware
    cWorkerRoutes -.->|"photo handling"| cUploadMiddleware
    cErrorMiddleware -.->|"handles async errors"| cBusiness
```

### Component Inventory

| Component | Layer | Type | Responsibility |
|---|---|---|---|
| Auth routes and controller | HTTP and business | Express router and controller | Register, login, Google login, OTP, and current account |
| User routes and controller | HTTP and business | Express router and controller | Read and update account profile and saved location |
| Worker routes and controller | HTTP and business | Express router and controller | Worker applications, profile, availability, search, and photos |
| Booking routes and controller | HTTP and business | Express router and controller | Create and list bookings, access checks, status changes, cancellation |
| Category routes and controller | HTTP and business | Express router and controller | List categories and admin category maintenance |
| Admin routes and controller | HTTP and business | Express router and controller | Review worker applications and suspend or activate accounts |
| Chat route, controller, and service | HTTP and business | Express router, controller, and service | Validate chat input and proxy requests to Groq |
| User model | Data access | Mongoose model | Account, credentials, customer contact and location |
| WorkerProfile model | Data access | Mongoose model | Worker-specific skills, approval status, availability, and location |
| Booking model | Data access | Mongoose model | Customer-to-worker service request and booking lifecycle |
| Category model | Data access | Mongoose model | Service type and active state |
| JWT middleware | Cross-cutting | Express middleware | Verify token and reload active account |
| Role and worker checks | Cross-cutting | Express middleware | Restrict admin and approved-worker operations |
| Error and rate-limit middleware | Cross-cutting | Express middleware | Normalize failures and limit auth or chat traffic |
| Upload middleware | Cross-cutting | Multer middleware | Validate and send worker images to Cloudinary |
