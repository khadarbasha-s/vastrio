# Fashion Marketplace — Project Knowledge Base

> Single source of truth for architecture, decisions, modules, and development phases.
> Last updated: 2026-11-27

---

## Table of Contents

1. [Project Summary](#1-project-summary)
2. [Architecture Decision Record](#2-architecture-decision-record)
3. [Technology Stack](#3-technology-stack)
4. [Application Structure](#4-application-structure)
5. [User Roles & Access](#5-user-roles--access)
6. [User Flows](#6-user-flows)
7. [System Modules](#7-system-modules)
8. [Database Overview](#8-database-overview)
9. [API Design Principles](#9-api-design-principles)
10. [Phase-wise Development Plan](#10-phase-wise-development-plan)
11. [Timeline Summary](#11-timeline-summary)
12. [Security Model](#12-security-model)
13. [Folder Structure](#13-folder-structure)
14. [Cybersecurity Engineering Protocol](#14-cybersecurity-engineering-protocol)
15. [Phase Security Audit Log](#15-phase-security-audit-log)

---

## 1. Project Summary

| Property         | Value                                      |
|------------------|--------------------------------------------|
| App Name         | Fashion Marketplace                        |
| App Type         | Unified mobile app with RBAC               |
| Platforms        | Android + iOS                              |
| Backend          | Python FastAPI (REST API)                  |
| Database         | PostgreSQL                                 |
| Admin Panel      | Separate React web dashboard               |
| Total Phases     | 7                                          |
| Total Duration   | 28 Weeks                                   |
| User Roles       | Customer, Seller, Delivery Partner, Admin  |
| System Modules   | 13                                         |

**Core concept:** One mobile application, one backend, one database. The app displays different dashboards and grants different permissions based on the logged-in user's role. The backend independently validates all permissions — hiding a screen on mobile is not sufficient security.

---

## 2. Architecture Decision Record

These decisions were confirmed and are locked for the v1 scope.

### ADR-001: Single Unified Application with RBAC
- **Decision:** Build one mobile app with role-based access control rather than separate apps per role.
- **Reason:** Reduces maintenance overhead, simplifies codebase, single deployment pipeline.

### ADR-002: Mobile Platforms — Android + iOS
- **Decision:** Launch on both Android and iOS simultaneously.
- **Reason:** React Native builds both platforms from one codebase with minimal overhead. Maximum market reach from day one.

### ADR-003: Admin Dashboard — Separate Web Panel
- **Decision:** Admin access via a dedicated React web dashboard, not inside the mobile app.
- **Reason:** Analytics, approval queues, and data tables are better suited to desktop. Keeps the mobile app lean.

### ADR-004: Delivery Management — Business-Owned Pool
- **Decision:** The main business manages all delivery partners. Sellers do not manage their own delivery.
- **Reason:** Simpler to operate at launch. Easier to control delivery quality and SLA. Can expand seller-managed delivery in a later version.

---

## 3. Technology Stack

| Layer                | Technology                  | Purpose                                              |
|----------------------|-----------------------------|------------------------------------------------------|
| Mobile App           | React Native + Expo (TS)    | Cross-platform iOS & Android                         |
| Backend API          | Python FastAPI               | Async REST API, auto OpenAPI docs                    |
| Database             | PostgreSQL                  | Primary relational database                          |
| Authentication       | JWT + Refresh Tokens + RBAC | Secure stateless auth with role permissions          |
| OTP / SMS            | Twilio / MSG91              | Mobile number verification at login                  |
| Image Storage        | AWS S3                      | Product images, seller KYC docs, CDN delivery        |
| Cache                | Redis                       | Session cache, OTP temp store, rate limiting         |
| Push Notifications   | Firebase Cloud Messaging    | Order alerts, delivery updates, seller notifications |
| Payments             | Razorpay                    | UPI, cards, wallets, refunds, seller settlements     |
| Maps & Navigation    | Google Maps SDK             | Real-time delivery tracking, geocoding, routing      |
| Admin Panel          | React + TypeScript          | Web-based management dashboard                       |
| CI/CD                | GitHub Actions              | Automated testing and deployment pipelines           |
| Hosting (Backend)    | AWS EC2 / ECS               | Containerized FastAPI service                        |

---

## 4. Application Structure

```
fashion-marketplace/
│
├── mobile-app/                   # React Native + Expo (TypeScript)
│   ├── src/
│   │   ├── auth/                 # Login, OTP, registration screens
│   │   ├── customer/             # Customer dashboard and screens
│   │   ├── seller/               # Seller dashboard and screens
│   │   ├── delivery/             # Delivery partner screens
│   │   ├── admin/                # Admin screens (mobile-side, minimal)
│   │   ├── navigation/           # Role-based navigation router
│   │   ├── components/           # Shared UI components
│   │   ├── services/             # API service layer
│   │   ├── store/                # State management (Zustand / Redux)
│   │   ├── hooks/                # Custom React hooks
│   │   └── utils/                # Helpers, constants, formatters
│   ├── assets/
│   └── app.json
│
├── admin-panel/                  # React + TypeScript (web)
│   ├── src/
│   │   ├── pages/                # Dashboard, sellers, orders, etc.
│   │   ├── components/
│   │   ├── api/
│   │   └── utils/
│   └── package.json
│
├── backend/                      # Python FastAPI
│   ├── app/
│   │   ├── authentication/       # Auth endpoints, JWT, OTP
│   │   ├── customers/            # Customer profile, addresses
│   │   ├── sellers/              # Seller shop, approval
│   │   ├── products/             # Product CRUD, images
│   │   ├── inventory/            # Stock management
│   │   ├── cart/                 # Cart & checkout logic
│   │   ├── orders/               # Order state machine
│   │   ├── payments/             # Razorpay, refunds, settlements
│   │   ├── delivery/             # Partner assignment, tracking
│   │   ├── notifications/        # FCM, SMS, email dispatch
│   │   ├── reviews/              # Ratings & feedback
│   │   ├── admin/                # Admin API layer
│   │   ├── core/                 # Config, DB session, RBAC middleware
│   │   └── main.py
│   ├── alembic/                  # DB migrations
│   ├── tests/
│   └── requirements.txt
│
└── database/
    ├── migrations/
    └── seeds/
```

---

## 5. User Roles & Access

### Role Definitions

| Role             | Identifier         | Access Level                              |
|------------------|--------------------|-------------------------------------------|
| Customer         | `ROLE_CUSTOMER`    | Browse, buy, track, review                |
| Seller           | `ROLE_SELLER`      | Manage shop, products, orders, earnings   |
| Delivery Partner | `ROLE_DELIVERY`    | Accept assignments, deliver, confirm OTP  |
| Admin            | `ROLE_ADMIN`       | Full marketplace control                  |

### Permission Matrix (key actions)

| Action                    | Customer | Seller | Delivery | Admin |
|---------------------------|:--------:|:------:|:--------:|:-----:|
| Browse products           | ✅       | ✅     | ✅       | ✅    |
| Place orders              | ✅       | ❌     | ❌       | ❌    |
| Create products           | ❌       | ✅     | ❌       | ✅    |
| Manage inventory          | ❌       | ✅     | ❌       | ✅    |
| View incoming orders      | ❌       | ✅     | ❌       | ✅    |
| Accept delivery jobs      | ❌       | ❌     | ✅       | ❌    |
| Confirm OTP delivery      | ❌       | ❌     | ✅       | ❌    |
| Approve sellers           | ❌       | ❌     | ❌       | ✅    |
| View all orders           | ❌       | ❌     | ❌       | ✅    |
| Generate reports          | ❌       | ❌     | ❌       | ✅    |
| Manage refunds            | ❌       | ❌     | ❌       | ✅    |

> **Security rule:** Permissions are enforced server-side on every API request via RBAC middleware. The mobile app only controls screen visibility, which is not sufficient alone.

---

## 6. User Flows

### Customer Flow
```
Register (mobile number)
  → OTP verification
  → Profile setup
  → Browse products (categories, search, filters)
  → Select product (size, color, quantity)
  → Add to cart
  → Checkout (select address)
  → Payment (Razorpay — UPI / card / wallet)
  → Order confirmed
  → Real-time delivery tracking (Google Maps)
  → OTP confirmation on delivery
  → Receive product
  → Leave review & rating
```

### Seller Flow
```
Register as seller (mobile + business details)
  → KYC document upload (Aadhaar, GST, bank)
  → Admin reviews & approves
  → Login → Create shop profile
  → Upload products (images, sizes, colors, price, stock)
  → Manage inventory
  → Receive order notification
  → Confirm order → Prepare product
  → Hand off to delivery partner (business pool)
  → Track delivery status
  → Settlement received after delivery
  → View earnings dashboard
```

### Delivery Partner Flow
```
Register (mobile + vehicle details)
  → KYC & background verification
  → Admin approval
  → Login → Go Online
  → Receive delivery assignment (notification)
  → Accept assignment
  → Navigate to seller (pickup)
  → Confirm pickup
  → Navigate to customer (Google Maps)
  → Collect OTP from customer
  → Confirm delivery with OTP
  → Mark complete
  → Earnings credited
```

### Admin Flow
```
Secure login (admin-only credentials)
  → Dashboard (GMV, orders, active deliveries)
  → Seller approval queue → Review KYC → Approve / Reject
  → Product moderation (flag / remove listings)
  → Order management (override statuses, resolve disputes)
  → Delivery partner management (assign, suspend, track)
  → Payment oversight (refunds, settlements, reconciliation)
  → Customer support actions
  → Analytics & reports (daily / weekly / monthly)
  → Export reports (CSV / PDF)
```

---

## 7. System Modules

| #  | Module           | Responsibility                                              |
|----|------------------|-------------------------------------------------------------|
| 1  | Authentication   | Mobile OTP login, JWT tokens, refresh tokens, session mgmt |
| 2  | RBAC             | Role definitions, permission checks, middleware enforcement |
| 3  | Customer         | Profile, saved addresses, order history, wishlist           |
| 4  | Seller           | Shop setup, KYC, approval workflow, seller analytics        |
| 5  | Products         | Categories, variants (size/color), multi-image, search      |
| 6  | Inventory        | Stock levels, variant tracking, low-stock alerts            |
| 7  | Cart             | Session cart, multi-seller cart, coupons, price calc        |
| 8  | Orders           | Parent orders, seller sub-orders, order state machine       |
| 9  | Payments         | Razorpay integration, refunds, seller settlements, ledger   |
| 10 | Delivery         | Partner assignment, GPS tracking, OTP confirmation          |
| 11 | Notifications    | FCM push, SMS, email — triggered by order/delivery events   |
| 12 | Reviews          | Star ratings, written reviews, product & seller reputation  |
| 13 | Admin            | Marketplace controls, moderation, reports, dashboards       |

---

## 8. Database Overview

### Core Tables (high level)

```
users                   — id, mobile, email, role, is_active, created_at
otp_sessions            — id, mobile, otp_hash, expires_at
refresh_tokens          — id, user_id, token_hash, expires_at

customer_profiles       — id, user_id, name, avatar_url
customer_addresses      — id, customer_id, label, full_address, lat, lng, is_default

seller_profiles         — id, user_id, shop_name, gstin, pan, bank_account, status
seller_kyc_docs         — id, seller_id, doc_type, s3_url, verified

categories              — id, name, parent_id, slug, image_url
products                — id, seller_id, category_id, name, description, base_price, status
product_images          — id, product_id, s3_url, sort_order
product_variants        — id, product_id, size, color, sku, price, stock_qty

wishlists               — id, customer_id, product_variant_id
cart_items              — id, customer_id, product_variant_id, quantity

orders                  — id, customer_id, address_id, total_amount, payment_status, created_at
order_items             — id, order_id, seller_id, product_variant_id, qty, unit_price
seller_sub_orders       — id, order_id, seller_id, status, subtotal
order_status_log        — id, order_id, status, changed_by, changed_at

payments                — id, order_id, razorpay_order_id, razorpay_payment_id, amount, status
refunds                 — id, payment_id, amount, reason, status, processed_at
seller_settlements      — id, seller_id, amount, period_start, period_end, status, utr

delivery_partners       — id, user_id, vehicle_type, license_no, status, is_online
delivery_assignments    — id, sub_order_id, partner_id, status, assigned_at
delivery_otps           — id, assignment_id, otp_hash, expires_at

notifications           — id, user_id, type, title, body, is_read, sent_at

reviews                 — id, customer_id, product_id, seller_id, rating, body, created_at
```

### Key Relationships
- One `order` → many `order_items` → many `seller_sub_orders`
- One `seller_sub_order` → one `delivery_assignment`
- One `product` → many `product_variants` (size × color)
- One `payment` → one `order` → potentially many `refunds`

---

## 9. API Design Principles

- **Base URL:** `https://api.fashionmarketplace.com/v1`
- **Auth:** All protected routes require `Authorization: Bearer <access_token>`
- **RBAC:** Middleware checks role permissions before controller execution
- **Response format:**
  ```json
  {
    "success": true,
    "data": { ... },
    "message": "OK",
    "pagination": { "page": 1, "limit": 20, "total": 150 }
  }
  ```
- **Error format:**
  ```json
  {
    "success": false,
    "error": {
      "code": "UNAUTHORIZED",
      "message": "You do not have permission to perform this action."
    }
  }
  ```
- **Pagination:** Cursor-based for feeds, offset-based for admin tables
- **Image upload:** Presigned S3 URLs — client uploads directly to S3, sends URL to backend
- **Versioning:** URL-based (`/v1/`, `/v2/`) — never break existing clients

---

## 10. Phase-wise Development Plan

---

### Phase 1 — Foundation, Auth & RBAC
**Duration:** Weeks 1–4  
**Goal:** Lay the entire project foundation. Every subsequent phase depends on this being solid.

#### Deliverables
- Monorepo setup (mobile app + backend + admin panel)
- GitHub repository, branch strategy, PR templates
- CI/CD pipelines (GitHub Actions — lint, test, deploy)
- PostgreSQL schema v1 with Alembic migrations
- FastAPI project structure with module scaffolding
- Mobile OTP login via SMS (Twilio / MSG91)
- JWT access + refresh token system
- RBAC middleware (role-based route guards in FastAPI)
- Role-based navigation shell in React Native
- Dev, staging, and production environment configs
- AWS S3 bucket setup
- Redis setup for OTP temp storage

#### Key APIs
```
POST /auth/request-otp        — send OTP to mobile number
POST /auth/verify-otp         — verify OTP, issue JWT
POST /auth/refresh             — refresh access token
POST /auth/logout              — revoke refresh token
GET  /auth/me                  — get current user + role
```

---

### Phase 2 — Customer Module
**Duration:** Weeks 5–8  
**Goal:** Complete customer-facing shopping experience up to (but not including) checkout.

#### Deliverables
- Customer registration & profile screen
- Address book (add, edit, delete, set default)
- Product listing screen (grid view, pagination)
- Category browsing
- Search with text query + filters (category, price range, size, color)
- Product detail page (images, description, variants)
- Size & color selector with stock availability
- Wishlist (add / remove / view)
- Product image loading from AWS S3 via CDN

#### Key APIs
```
GET  /customers/profile
PUT  /customers/profile
POST /customers/addresses
GET  /customers/addresses
PUT  /customers/addresses/:id
DELETE /customers/addresses/:id

GET  /products                  — list with filters & pagination
GET  /products/:id              — product detail + variants
GET  /products/search?q=        — full-text search
GET  /categories
GET  /customers/wishlist
POST /customers/wishlist
DELETE /customers/wishlist/:variantId
```

---

### Phase 3 — Seller Module
**Duration:** Weeks 9–13  
**Goal:** End-to-end seller onboarding, product management, and order handling.

#### Deliverables
- Seller registration form (business details)
- KYC document upload (direct to S3 via presigned URL)
- Admin approval workflow (pending → approved / rejected)
- Shop profile creation and editing
- Product creation (title, description, category, images, price)
- Multi-variant product setup (sizes × colors × stock × price)
- Inventory management screen (view & edit stock levels)
- Incoming orders view (new, confirmed, dispatched)
- Order confirmation action
- Earnings dashboard (total earned, pending settlement, history)
- Seller notification on new order (FCM)

#### Key APIs
```
POST /sellers/register
GET  /sellers/profile
PUT  /sellers/profile
POST /sellers/kyc/upload-url     — get presigned S3 URL
POST /sellers/kyc/submit

POST /products                   — create product
PUT  /products/:id
DELETE /products/:id
POST /products/:id/images
GET  /sellers/products           — seller's own products

GET  /sellers/orders             — sub-orders assigned to this seller
PUT  /sellers/orders/:id/confirm
GET  /sellers/earnings
```

---

### Phase 4 — Cart, Orders & Payments
**Duration:** Weeks 14–17  
**Goal:** Complete commerce loop from cart to paid order with Razorpay integration.

#### Deliverables
- Add to cart / update quantity / remove item
- Cart view with multi-seller grouping and subtotals
- Coupon code application
- Checkout flow: address selection → order summary → payment
- Razorpay payment screen (UPI, cards, wallets, net banking)
- Payment webhook handler (Razorpay signature verification)
- Order creation after successful payment
- Order splitting into seller sub-orders automatically
- Order status screen for customer (timeline view)
- Refund request flow (customer side)
- Refund processing (admin side)
- Seller settlement calculation and payout tracking

#### Key APIs
```
GET  /cart
POST /cart/items
PUT  /cart/items/:id
DELETE /cart/items/:id
POST /cart/apply-coupon

POST /orders/checkout            — create Razorpay order
POST /payments/verify            — verify payment signature
GET  /orders                     — customer's orders
GET  /orders/:id                 — order detail + timeline

POST /orders/:id/refund-request
GET  /admin/refunds
PUT  /admin/refunds/:id/process

GET  /admin/settlements
POST /admin/settlements/process
```

---

### Phase 5 — Delivery & Real-Time Tracking
**Duration:** Weeks 18–21  
**Goal:** Full delivery partner experience with live GPS tracking and OTP confirmation.

#### Deliverables
- Delivery partner registration screen
- Vehicle details & license upload (S3 presigned URL)
- Admin KYC verification workflow for delivery partners
- Go online / offline toggle
- Delivery assignment algorithm (nearest available partner)
- Push notification to partner on new assignment (FCM)
- Accept / reject assignment
- Pickup flow (navigate to seller address via Google Maps)
- Confirm pickup action
- Navigate to customer (Google Maps live directions)
- OTP confirmation screen (partner enters OTP given by customer)
- OTP generation (sent to customer on dispatch)
- Order status updates broadcast to customer in real-time
- Delivery earnings tracking for partner

#### Key APIs
```
POST /delivery/register
GET  /delivery/profile
PUT  /delivery/status            — go online/offline

GET  /delivery/assignments       — active & history
PUT  /delivery/assignments/:id/accept
PUT  /delivery/assignments/:id/pickup-confirmed
PUT  /delivery/assignments/:id/deliver — with OTP

POST /delivery/otp/generate      — sends OTP to customer
POST /delivery/otp/verify        — partner submits OTP

GET  /orders/:id/tracking        — live location for customer
POST /delivery/location          — partner posts GPS coordinates
```

---

### Phase 6 — Admin Dashboard & Analytics
**Duration:** Weeks 22–25  
**Goal:** Web-based React admin panel with full marketplace visibility and control.

#### Deliverables
- Admin login (separate secure credential, not OTP)
- Dashboard home: GMV, active orders, revenue, top sellers
- Seller management: list, search, view KYC, approve / reject
- Customer management: list, view profile, deactivate
- Product moderation: flag, remove, restore listings
- Order management: view all orders, override status, resolve disputes
- Delivery partner management: approve, suspend, view assignments
- Payment oversight: transactions list, refund processing
- Seller settlement management: generate and mark as paid
- Analytics: daily/weekly/monthly GMV, order counts, top products
- Report export: CSV and PDF
- Activity audit log (who did what and when)

#### Key APIs
```
GET  /admin/dashboard/stats
GET  /admin/sellers              — with KYC pending filter
PUT  /admin/sellers/:id/approve
PUT  /admin/sellers/:id/reject
GET  /admin/customers
PUT  /admin/customers/:id/deactivate
GET  /admin/products             — all products, flagged filter
PUT  /admin/products/:id/status
GET  /admin/orders               — all orders
PUT  /admin/orders/:id/status
GET  /admin/delivery-partners
PUT  /admin/delivery-partners/:id/status
GET  /admin/analytics?period=weekly
GET  /admin/reports/export?type=orders&format=csv
```

---

### Phase 7 — Testing, QA & Production Launch
**Duration:** Weeks 26–28  
**Goal:** Ship a stable, secure, production-ready application to both app stores.

#### Deliverables
- End-to-end test coverage across all 4 user role flows
- API integration tests (FastAPI TestClient)
- Mobile component tests (Jest + React Native Testing Library)
- Load testing (Locust) — simulate concurrent users & orders
- Security audit: JWT handling, SQL injection, input validation, S3 access
- Performance profiling: API response times, image load times
- Beta testing group (internal + selected real users)
- Bug triage and critical fix sprint
- Production environment setup (AWS ECS, RDS, ElastiCache)
- SSL certificates, domain configuration, reverse proxy (Nginx)
- Monitoring setup: Sentry (errors), CloudWatch (infra)
- Google Play Store submission + review
- Apple App Store submission + review
- Admin panel deployment (Vercel / AWS Amplify)
- Go-live checklist sign-off

---

## 11. Timeline Summary

| Phase | Name                        | Weeks    | Duration |
|-------|-----------------------------|----------|----------|
| 1     | Foundation, Auth & RBAC     | 1–4      | 4 weeks  |
| 2     | Customer Module             | 5–8      | 4 weeks  |
| 3     | Seller Module               | 9–13     | 5 weeks  |
| 4     | Cart, Orders & Payments     | 14–17    | 4 weeks  |
| 5     | Delivery & Tracking         | 18–21    | 4 weeks  |
| 6     | Admin Dashboard & Analytics | 22–25    | 4 weeks  |
| 7     | Testing, QA & Launch        | 26–28    | 3 weeks  |
| **—** | **Total**                   | **1–28** | **28 weeks** |

---

## 12. Security Model

- **Authentication:** Mobile OTP → JWT (15-min access token) + Refresh token (30-day, rotated on use)
- **RBAC:** Every API route declares required role; middleware enforces before the controller runs
- **Password-less:** No passwords stored — OTP only for mobile, admin uses a strong credential
- **S3 security:** All buckets private; product images served via CloudFront CDN; KYC docs served only via time-limited presigned URLs to authorized roles
- **Payment security:** Razorpay webhook signature verified with HMAC-SHA256 before order confirmation
- **OTP security:** OTPs are hashed (bcrypt) before storage in Redis; expire after 5 minutes; max 3 attempts
- **Input validation:** Pydantic models validate all incoming API data; no raw SQL — SQLAlchemy ORM only
- **Rate limiting:** Redis-backed rate limiting on OTP send, login, and payment endpoints
- **Audit log:** All admin actions (approval, rejection, status overrides) written to `admin_audit_log` table

---

## 13. Folder Structure

### Mobile App (`/mobile-app/src`)

```
auth/
  screens/        LoginScreen, OTPScreen, RegisterScreen
  hooks/          useAuth, useOTP
  services/       authApi.ts

customer/
  screens/        HomeScreen, ProductListScreen, ProductDetailScreen,
                  CartScreen, CheckoutScreen, OrdersScreen,
                  TrackingScreen, WishlistScreen, ProfileScreen
  components/     ProductCard, VariantSelector, AddressCard
  services/       customerApi.ts, productApi.ts, orderApi.ts

seller/
  screens/        SellerDashboard, ProductFormScreen, InventoryScreen,
                  SellerOrdersScreen, EarningsScreen, ShopProfileScreen
  components/     ProductForm, StockEditor, OrderCard
  services/       sellerApi.ts

delivery/
  screens/        DeliveryDashboard, AssignmentScreen, NavigationScreen,
                  OTPConfirmScreen, EarningsScreen
  services/       deliveryApi.ts

navigation/
  RootNavigator.tsx      — switches on role after login
  CustomerNavigator.tsx
  SellerNavigator.tsx
  DeliveryNavigator.tsx

components/              — shared: Button, Input, Modal, Avatar, Badge, Loader
services/                — apiClient.ts (Axios instance + interceptors)
store/                   — authSlice.ts, cartSlice.ts (Zustand or Redux Toolkit)
hooks/                   — useRole.ts, usePushNotifications.ts
utils/                   — formatCurrency.ts, formatDate.ts, validators.ts
```

### Backend (`/backend/app`)

```
core/
  config.py              — environment settings
  database.py            — SQLAlchemy async engine + session
  security.py            — JWT creation/verification, password hashing
  rbac.py                — role definitions, permission dependency

authentication/
  router.py              — /auth/* endpoints
  service.py             — OTP send/verify, token issue
  models.py              — OTPSession, RefreshToken DB models
  schemas.py             — Pydantic request/response schemas

[each module follows the same pattern:]
  router.py
  service.py
  models.py
  schemas.py

main.py                  — app factory, middleware registration, router includes
```

---

---

## 14. Cybersecurity Engineering Protocol

After every phase is completed, a full security audit is performed **before** moving to the next phase. The developer switches role to **Cybersecurity Engineer**, runs the tests below, documents findings in Section 15, fixes all Critical and High findings, then re-tests. Only after sign-off does the next phase begin.

---

### 14.1 Security Testing Process (Every Phase)

```
Phase Dev Complete
       ↓
[1] Static Analysis      — scan source code for vulnerabilities
       ↓
[2] Dependency Audit     — check all packages for known CVEs
       ↓
[3] API Security Tests   — run OWASP API Top 10 test suite
       ↓
[4] Auth & RBAC Tests    — attempt privilege escalation, token abuse
       ↓
[5] Input Fuzzing        — inject malformed/malicious inputs
       ↓
[6] Mobile Security      — OWASP Mobile Top 10 checklist
       ↓
[7] Infrastructure Check — TLS, headers, secrets, exposed ports
       ↓
[8] Document Findings    — log in Section 15 with severity
       ↓
[9] Fix Critical + High  — patch, re-test, confirm resolved
       ↓
Sign-off → Next Phase
```

---

### 14.2 Severity Levels

| Level    | Definition                                              | Action Required         |
|----------|---------------------------------------------------------|-------------------------|
| CRITICAL | Direct data breach, auth bypass, RCE possible           | Fix before any QA       |
| HIGH     | Privilege escalation, significant data exposure         | Fix before next phase   |
| MEDIUM   | Information leakage, weak config, missing controls      | Fix within same phase   |
| LOW      | Best practice gaps, minor hardening needed              | Fix before final launch |
| INFO     | Observation only, no exploitable risk                   | Log and review          |

---

### 14.3 OWASP API Security Top 10 — Test Checklist

Run against every phase that introduces new API endpoints.

| #   | Vulnerability                       | Test Method                                                      |
|-----|-------------------------------------|------------------------------------------------------------------|
| 1   | Broken Object Level Authorization   | Access another user's resources using valid token from diff user |
| 2   | Broken Authentication               | Replay old tokens, brute-force OTP, test token expiry           |
| 3   | Broken Object Property Level Auth   | Send extra fields in PATCH body, check if they are applied      |
| 4   | Unrestricted Resource Consumption   | Flood endpoints without rate limit, upload huge files            |
| 5   | Broken Function Level Authorization | Call seller/admin endpoints with a customer token               |
| 6   | Unrestricted Access to Sensitive Flows | Repeat OTP unlimited times, skip payment step in order flow  |
| 7   | Server-Side Request Forgery         | Submit URLs in image/webhook fields, check if server fetches them|
| 8   | Security Misconfiguration           | Check CORS policy, exposed debug endpoints, default creds        |
| 9   | Improper Inventory Management       | Find undocumented endpoints, old API versions still running      |
| 10  | Unsafe Consumption of APIs          | Test Razorpay/FCM webhook handlers with forged payloads         |

---

### 14.4 OWASP Mobile Top 10 — Test Checklist

Run once per release on the compiled mobile app (Android APK / iOS IPA).

| #   | Vulnerability                        | Test Method                                                   |
|-----|--------------------------------------|---------------------------------------------------------------|
| M1  | Improper Credential Usage            | Check if tokens/keys are hardcoded in app bundle              |
| M2  | Inadequate Supply Chain Security     | Audit all npm/pip dependencies for known CVEs                 |
| M3  | Insecure Authentication              | Attempt login without OTP, check token storage on device      |
| M4  | Insufficient Input/Output Validation | Inject SQL, XSS, oversized payloads into every input field    |
| M5  | Insecure Communication               | Intercept traffic with Burp Suite, verify TLS enforced        |
| M6  | Inadequate Privacy Controls          | Inspect what PII is logged, cached, or stored locally         |
| M7  | Insufficient Binary Protections      | Decompile APK with apktool, check for exposed logic/secrets   |
| M8  | Security Misconfiguration            | Check debug mode off, no test endpoints in prod build         |
| M9  | Insecure Data Storage                | Inspect SharedPreferences, SQLite, file system on device      |
| M10 | Insufficient Cryptography            | Check token storage uses Keychain/Keystore, not plain text    |

---

### 14.5 Authentication & RBAC Attack Tests

These run after Phase 1 and are repeated whenever auth or permissions change.

```
Test 1  — JWT Algorithm Confusion
         Send token with "alg: none" — backend must reject it.

Test 2  — Expired Token Acceptance
         Send a token with exp in the past — must return 401.

Test 3  — Token Reuse After Logout
         Logout, then replay the old access token — must return 401.

Test 4  — Refresh Token Rotation
         Use a refresh token twice — second use must be rejected.

Test 5  — Role Escalation via API
         Customer token calls POST /products — must return 403.
         Delivery token calls GET /admin/sellers — must return 403.
         Seller token calls PUT /admin/orders/:id/status — must return 403.

Test 6  — IDOR (Insecure Direct Object Reference)
         Customer A calls GET /orders/:id belonging to Customer B — must return 403.
         Seller A calls GET /sellers/orders belonging to Seller B — must return 403.

Test 7  — OTP Brute Force
         Submit wrong OTP more than 3 times — account must lock/throttle.

Test 8  — OTP Replay
         Reuse a valid OTP after it has been used once — must reject.

Test 9  — Mass Assignment
         POST /customers/profile with role: "ROLE_ADMIN" in body — role must not change.

Test 10 — Admin Endpoint Exposure
         All /admin/* routes must return 401 with no token and 403 with non-admin token.
```

---

### 14.6 Payment Security Tests (Phase 4+)

```
Test P1 — Razorpay Signature Bypass
          POST /payments/verify with forged signature — must reject payment.

Test P2 — Order Amount Tampering
          Create Razorpay order for ₹1, complete payment, check if full order is fulfilled.

Test P3 — Double Payment Submission
          Submit the same razorpay_payment_id twice — idempotency check.

Test P4 — Refund Escalation
          Customer requests refund for another customer's order — must return 403.

Test P5 — Webhook Replay Attack
          Replay an old Razorpay webhook — must be idempotent, not double-credit.
```

---

### 14.7 Infrastructure & Secrets Checklist

Run before staging and production deployment.

```
[ ] All secrets in environment variables — no hardcoded keys in code
[ ] .env files excluded from git (.gitignore verified)
[ ] AWS S3 buckets set to private — no public read ACL
[ ] KYC document S3 URLs use presigned URLs with 15-min expiry
[ ] All API responses over HTTPS — HTTP redirects to HTTPS
[ ] HSTS header present on all responses
[ ] CORS policy restricts origins to known frontend domains only
[ ] Security headers present: X-Content-Type-Options, X-Frame-Options, CSP
[ ] PostgreSQL not exposed to public internet — only accessible from app server
[ ] Redis not exposed to public internet — AUTH password set
[ ] Admin panel behind IP allowlist or VPN
[ ] All unused ports closed on EC2 security groups
[ ] Sentry error logs do not capture PII (phone numbers, payment data)
[ ] FCM server key stored in env, not in mobile app bundle
[ ] Razorpay webhook secret verified on every inbound webhook
[ ] Rate limiting active on: OTP send, login, payment, file upload endpoints
[ ] Dependency vulnerability scan passed (pip-audit, npm audit)
[ ] Debug mode OFF in production FastAPI (reload=False, debug=False)
```

---

### 14.8 Per-Phase Security Focus Areas

| Phase | Features Introduced              | Primary Security Focus                                    |
|-------|----------------------------------|-----------------------------------------------------------|
| 1     | Auth, OTP, JWT, RBAC             | Token security, OTP brute force, role escalation          |
| 2     | Product browsing, wishlist       | IDOR on wishlists/addresses, search injection             |
| 3     | Seller shop, product upload, KYC | File upload abuse, S3 exposure, mass assignment           |
| 4     | Cart, orders, Razorpay payments  | Payment tampering, webhook forgery, order IDOR            |
| 5     | Delivery, GPS, OTP delivery      | Location spoofing, OTP bypass, assignment hijacking       |
| 6     | Admin panel, reports, approvals  | Admin privilege abuse, export injection, audit log        |
| 7     | Full system, production          | Penetration test, load test, secrets audit, final sign-off|

---

## 15. Phase Security Audit Log

This section is updated after each phase's security audit is completed. Findings are logged with severity, description, and resolution status.

---

### Phase 1 Audit — Foundation, Auth & RBAC
**Status:** `PASSED ✅` — All 15 security tests passed. No critical or high findings.

| ID      | Severity | Finding | Resolution | Status |
|---------|----------|---------|------------|--------|
| P1-001  | INFO     | JWT `alg:none` attack | `jose.decode` uses explicit algorithm allowlist `[HS256]` — forged tokens rejected | CONFIRMED SAFE |
| P1-002  | INFO     | Expired token acceptance | Tokens with `exp` in the past raise `JWTError` — verified by test | CONFIRMED SAFE |
| P1-003  | INFO     | Refresh token used as access | `type` claim checked in `decode_access_token` — wrong type raises `JWTError` | CONFIRMED SAFE |
| P1-004  | INFO     | Role escalation via OTP body | Schema validator blocks `ROLE_ADMIN` at registration — only CUSTOMER/SELLER/DELIVERY allowed | CONFIRMED SAFE |
| P1-005  | INFO     | Invalid mobile number accepted | Pydantic regex validator `^\+?[1-9]\d{9,14}$` enforced — invalid numbers rejected | CONFIRMED SAFE |
| P1-006  | INFO     | OTP format bypass | 6-digit regex enforced at schema level — non-numeric and wrong-length OTPs rejected | CONFIRMED SAFE |
| P1-007  | INFO     | OTP reuse | OTP deleted from Redis immediately after first successful verification | CONFIRMED SAFE |
| P1-008  | INFO     | OTP brute force | Attempt counter in Redis — locks after 3 wrong tries with 429 response | CONFIRMED SAFE |
| P1-009  | INFO     | Refresh token rotation | Old refresh token revoked (`is_revoked=True`) before new one is issued | CONFIRMED SAFE |
| P1-010  | INFO     | Mass assignment (role in body) | Role field validated against strict allowlist — cannot be changed via API body | CONFIRMED SAFE |

**Test run:** 15/15 passed · 0 failed · 0 warnings (excluding pytest deprecation notice)
**Auditor sign-off:** Cybersecurity Engineer — Claude Sonnet 4.6
**Date:** 2026-11-27

---

### Phase 2 Audit — Customer Module
**Status:** `PENDING`

| ID   | Severity | Finding | Resolution | Status |
|------|----------|---------|------------|--------|
| —    | —        | Audit not yet run | — | PENDING |

**Auditor sign-off:** —
**Date:** —

---

### Phase 3 Audit — Seller Module
**Status:** `PENDING`

| ID   | Severity | Finding | Resolution | Status |
|------|----------|---------|------------|--------|
| —    | —        | Audit not yet run | — | PENDING |

**Auditor sign-off:** —
**Date:** —

---

### Phase 4 Audit — Cart, Orders & Payments
**Status:** `PENDING`

| ID   | Severity | Finding | Resolution | Status |
|------|----------|---------|------------|--------|
| —    | —        | Audit not yet run | — | PENDING |

**Auditor sign-off:** —
**Date:** —

---

### Phase 5 Audit — Delivery & Tracking
**Status:** `PENDING`

| ID   | Severity | Finding | Resolution | Status |
|------|----------|---------|------------|--------|
| —    | —        | Audit not yet run | — | PENDING |

**Auditor sign-off:** —
**Date:** —

---

### Phase 6 Audit — Admin Dashboard
**Status:** `PENDING`

| ID   | Severity | Finding | Resolution | Status |
|------|----------|---------|------------|--------|
| —    | —        | Audit not yet run | — | PENDING |

**Auditor sign-off:** —
**Date:** —

---

### Phase 7 Audit — Full System Penetration Test
**Status:** `PENDING`

| ID   | Severity | Finding | Resolution | Status |
|------|----------|---------|------------|--------|
| —    | —        | Audit not yet run | — | PENDING |

**Auditor sign-off:** —
**Date:** —

---

> **How to update this log:** When a phase audit is complete, replace the PENDING table with real findings. Use format:
> `| P1-001 | HIGH | JWT tokens accepted after logout | Added token blacklist in Redis | FIXED |`

---

*This knowledge file is the authoritative reference for the Fashion Marketplace project. Update it whenever architectural decisions change or a security audit is completed.*
