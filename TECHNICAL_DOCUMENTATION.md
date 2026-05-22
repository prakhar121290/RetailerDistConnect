# BabyConnect (Retail Connect) — Technical Documentation

**Version:** 1.0.0
**Last Updated:** May 2026
**Document Owner:** Engineering Team

A B2B marketplace platform connecting retailers and distributors in the Indian baby-care industry.

---

## 1. System Overview

| Aspect | Detail |
|---|---|
| **App Name** | BabyConnect (codename: Retail Connect) |
| **Domain** | B2B Marketplace — Baby Care (India) |
| **Architecture** | Single-page web application + REST API backend + NoSQL database |
| **Hosting** | Emergent (Kubernetes-managed containers) |
| **Production URL** | https://babymarket.emergent.host |
| **Custom Domain** | https://babyconnect-retaildist.com (Cloudflare-fronted) |
| **Preview URL** | https://distributor-test.preview.emergentagent.com |

### High-Level Architecture

```
┌──────────────────┐      HTTPS      ┌────────────────────┐      Async      ┌──────────────┐
│  React 19 SPA    │  ─────────────► │  FastAPI Backend   │  ─────────────► │  MongoDB     │
│  (CRA, Tailwind) │  ◄───────────── │  (Uvicorn, /api/*) │  ◄───────────── │  (Atlas/Local) │
└──────────────────┘    JSON+JWT     └────────────────────┘    Motor driver └──────────────┘
        │                                     │
        │                                     ├─► Stripe API (payments & subscriptions)
        │                                     ├─► Twilio API (SMS notifications)
        └──► Static assets (Unsplash CDN, Dicebear avatars)
```

---

## 2. Frontend Tech Stack

| Layer | Technology | Version | Purpose |
|---|---|---|---|
| **Framework** | React | 19.0.0 | UI library |
| **Build Tool** | Create React App (react-scripts) | 5.0.1 | Bundling & dev server |
| **Routing** | react-router-dom | 7.5.1 | Client-side routing |
| **Styling** | Tailwind CSS | 3.x | Utility-first CSS |
| | tailwind-merge | 3.2.0 | Conditional class merging |
| | tailwindcss-animate | 1.0.7 | Animation utilities |
| **UI Components** | Shadcn UI (Radix UI primitives) | — | 25+ accessible components (Dialog, Select, Toast, Tabs, etc.) |
| **Icons** | lucide-react | 0.507.0 | Icon library |
| **State (forms)** | react-hook-form + zod | 7.56.2 / 3.24.4 | Form validation |
| **HTTP Client** | axios | 1.8.4 | API calls |
| **Notifications** | sonner | 2.0.3 | Toast messages |
| **Charts** | recharts | 3.6.0 | Data visualizations |
| **Date Utils** | date-fns | 4.1.0 | Date formatting |
| **Themes** | next-themes | 0.4.6 | Dark mode infrastructure (Future P2) |

### Component Architecture
- **Pages** (default exports): `LandingPage`, `Dashboard`, `Marketplace`, `ProductDetail`, `CheckoutPage`, `Profile`, `OrderTracking`, `SubscriptionPlans`, `UserDirectory`, `ProductManagement`
- **Feature components** (named exports): `AuthModal`, `Wishlist`, `QuickReorder`, `ProductReviews`, `Invoice`, `Messages`, `Navbar`, `ErrorBoundary`
- **UI primitives** under `/components/ui/` (shadcn-generated)

### Frontend Patterns
- All authenticated API calls inject `Authorization: Bearer <JWT>` via axios.
- Filter computations memoized with `useMemo` (Marketplace).
- Data fetchers wrapped in `useCallback` + dependent `useEffect` for stable refs.
- Every interactive element exposes a `data-testid` for automated testing.

---

## 3. Backend Tech Stack

| Layer | Technology | Version | Purpose |
|---|---|---|---|
| **Framework** | FastAPI | 0.110.1 | Async REST API |
| **Server** | Uvicorn | 0.25.0 | ASGI server |
| **Validation** | Pydantic | 2.12.5 | Request/response schemas |
| **DB Driver** | Motor | 3.3.1 | Async MongoDB client |
| | PyMongo | 4.5.0 | Underlying sync driver |
| **Auth** | argon2-cffi | 23.1.0 | Password hashing |
| | python-jose | 3.5.0 | JWT signing/verification |
| **Email Validation** | email-validator | 2.3.0 | RFC 5322 email checks |
| **Payments** | stripe | 14.1.0 | Stripe SDK |
| **SMS** | twilio | 9.9.1 | Twilio SDK (currently mocked) |
| **PDF** | reportlab | 4.4.9 | Invoice generation |
| **File Uploads** | python-multipart | 0.0.21 | Multipart form parsing |
| **HTTP Client** | httpx, requests | 0.28.1 / 2.32.5 | Outbound API calls |
| **Env Loading** | python-dotenv | 1.2.1 | `.env` file support |
| **Emergent Tools** | emergentintegrations | 0.1.0 | Internal integrations helper |

### Backend Conventions
- All routes prefixed with `/api/` (e.g., `/api/auth/login`) for Kubernetes ingress routing.
- Root-level `/health` endpoint (no prefix) for Kubernetes liveness/readiness probes.
- All datetime stored as UTC ISO-8601 strings.
- MongoDB `_id` excluded from all responses via Pydantic models.
- Demo data idempotently upserted on app startup (`seed_demo.py`).

### Backend Structure
```
/app/backend/
├── server.py            # Monolithic FastAPI app (~2320 lines, refactor pending — P1)
├── seed_demo.py         # Idempotent demo data seeder (runs on startup)
├── populate_data.py     # Standalone bulk seed script (CLI use only)
├── requirements.txt
├── .env                 # MONGO_URL, DB_NAME, STRIPE_API_KEY, JWT_SECRET, etc.
└── tests/               # pytest regression suite
```

---

## 4. Database

| Item | Detail |
|---|---|
| **Engine** | MongoDB (NoSQL document store) |
| **Driver** | Motor (async, on top of PyMongo) |
| **Local** | mongodb://localhost:27017 |
| **Production** | MongoDB Atlas (auto-provisioned by Emergent deployment) |
| **Connection** | `MONGO_URL` + `DB_NAME` env vars |

### Collections

| Collection | Key Fields | Notes |
|---|---|---|
| `users` | `id`, `email` (unique), `password` (argon2), `user_type` (retailer/distributor), `business_name`, `phone`, `address`, `city`, `state`, `pincode`, `subscription_status`, `rating`, `total_reviews`, `verified`, `profile_image`, `created_at` | Single collection for both roles |
| `products` | `id`, `distributor_id`, `name`, `description`, `category`, `subcategory`, `brand`, `price`, `min_order_quantity`, `unit`, `images[]`, `stock_quantity`, `active`, `created_at`, `updated_at` | |
| `orders` | `id`, `retailer_id`, `distributor_id`, `products[]`, `total_amount`, `status` (pending/confirmed/processing/shipped/out_for_delivery/delivered/cancelled), `payment_status` (pending/paid/failed), `payment_method` (cod/stripe), `tracking_number`, `shipping_address`, `status_history[]`, `estimated_delivery`, `created_at` | |
| `reviews` | `id`, `product_id`, `reviewer_id`, `rating` (1-5), `title`, `comment`, `verified_purchase`, `helpful_count`, `created_at` | |
| `wishlists` | `id`, `user_id`, `product_id`, `created_at` | |
| `subscriptions` | `id`, `user_id`, `plan_id` (free/premium/enterprise), `status`, `start_date`, `end_date`, `payment_status` | |
| `subscription_plans` | `id`, `name`, `price`, `duration`, `features[]`, `priority_score`, `max_products`, `dedicated_support` | Static reference data |
| `payment_transactions` | `id`, `order_id`, `user_id`, `amount`, `stripe_session_id`, `status`, `created_at` | Stripe payment audit log |

### Indexes (recommended for production)
- `users.email` (unique)
- `products.distributor_id`
- `orders.retailer_id`, `orders.distributor_id`, `orders.status`
- `reviews.product_id`
- `wishlists.user_id + product_id` (compound, unique)

---

## 5. Authentication & Authorization

| Aspect | Implementation |
|---|---|
| **Strategy** | JWT-based stateless authentication |
| **Password Hashing** | argon2id (memory=64 MiB, iterations=3, parallelism=4) via `argon2-cffi` |
| **Token Type** | JSON Web Token (HS256) |
| **Token Issuer** | Backend on successful `/api/auth/login` or `/api/auth/register` |
| **Token Storage** | Browser `localStorage` (frontend) |
| **Token Transport** | `Authorization: Bearer <token>` header |
| **Token Expiry** | Configurable via `JWT_EXPIRY_MINUTES` (default 7 days) |
| **Roles** | `retailer` or `distributor` — enforced server-side via dependency injection |

### Auth Endpoints
- `POST /api/auth/register` — Create new account (returns user + JWT)
- `POST /api/auth/login` — Verify credentials (returns user + JWT)
- `GET /api/auth/me` — Get current user (requires JWT)

### Security Notes
- Argon2 chosen over bcrypt because of Kubernetes container compatibility issues with older bcrypt builds.
- JWT secret must be ≥ 32 random bytes in production.
- CORS configured via `CORS_ORIGINS` env var.
- Password minimum: 6 characters (validated client + server).

---

## 6. Third-Party Integrations

| Service | Purpose | Status | Required Credentials |
|---|---|---|---|
| **Stripe** | Subscription payments + order checkout | Live (test mode in preview) | `STRIPE_API_KEY` |
| **Twilio** | SMS order notifications | **MOCKED** — no-ops without creds | `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN`, `TWILIO_PHONE_NUMBER` |
| **MongoDB Atlas** | Production database | Live (auto-provisioned) | `MONGO_URL` |
| **Unsplash CDN** | Product placeholder images | Public CDN | None |
| **Dicebear** | Generated avatar images | Public API | None |

### Stripe Flow
1. User selects plan/cart → frontend calls `/api/subscription/upgrade` or `/api/orders/checkout`
2. Backend creates Stripe Checkout session, returns `url`
3. Frontend redirects to Stripe-hosted checkout
4. On success: webhook + redirect to `/payment-success` → backend marks order/sub as paid
5. On cancel: redirect to `/payment-cancel`

---

## 7. API Reference (Selected Endpoints)

### Health & System
| Method | Path | Purpose |
|---|---|---|
| GET, HEAD | `/health` | Kubernetes liveness probe |
| GET, HEAD | `/api/health` | App-level health check |

### Auth
| Method | Path | Purpose |
|---|---|---|
| POST | `/api/auth/register` | Register user |
| POST | `/api/auth/login` | Login |
| GET | `/api/auth/me` | Current user |

### Products
| Method | Path | Purpose |
|---|---|---|
| GET | `/api/products` | List all products |
| GET | `/api/products/enhanced` | Search/filter products |
| GET | `/api/products/{id}` | Get product details |
| GET | `/api/products/my-products` | Distributor's own products |
| POST | `/api/products` | Create product (distributor) |
| PUT | `/api/products/{id}` | Update product (distributor) |
| DELETE | `/api/products/{id}` | Delete product (distributor) |

### Orders
| Method | Path | Purpose |
|---|---|---|
| POST | `/api/orders/checkout` | Create Stripe checkout session |
| POST | `/api/orders/create` | Create COD order |
| GET | `/api/orders/active` | Active orders for user |
| GET | `/api/orders/history` | Order history |
| GET | `/api/orders/{id}/tracking` | Order tracking + timeline |
| GET | `/api/orders/{id}/invoice` | PDF invoice |
| PUT | `/api/orders/{id}/status` | Update status (distributor) |

### Wishlist & Reviews
| Method | Path | Purpose |
|---|---|---|
| GET | `/api/wishlist` | Get wishlist |
| POST | `/api/wishlist/{product_id}` | Add to wishlist |
| DELETE | `/api/wishlist/{product_id}` | Remove from wishlist |
| GET | `/api/products/{id}/reviews` | Get reviews + stats |
| POST | `/api/products/{id}/reviews` | Submit review |
| POST | `/api/reviews/{id}/helpful` | Mark review helpful |

### Subscriptions & Users
| Method | Path | Purpose |
|---|---|---|
| GET | `/api/subscription/plans` | List plans |
| GET | `/api/subscription/current` | Current subscription |
| POST | `/api/subscription/upgrade` | Start upgrade flow |
| GET | `/api/distributors` | List distributors (directory) |
| GET | `/api/retailers` | List retailers (directory) |

---

## 8. Environment Variables

### Backend (`/app/backend/.env`)
```bash
MONGO_URL=mongodb://localhost:27017
DB_NAME=babyconnect
JWT_SECRET=<random-32-bytes>
JWT_EXPIRY_MINUTES=10080
STRIPE_API_KEY=sk_test_xxx
HOST_URL=https://babymarket.emergent.host
CORS_ORIGINS=https://babymarket.emergent.host,https://babyconnect-retaildist.com
# Optional — SMS goes no-op if absent
TWILIO_ACCOUNT_SID=
TWILIO_AUTH_TOKEN=
TWILIO_PHONE_NUMBER=
```

### Frontend (`/app/frontend/.env`)
```bash
REACT_APP_BACKEND_URL=https://babymarket.emergent.host
```

---

## 9. Deployment

| Item | Detail |
|---|---|
| **Platform** | Emergent (managed Kubernetes) |
| **Container** | Single pod: backend + supervised frontend |
| **Liveness/Readiness Probes** | GET/HEAD `/health` → expects 200 |
| **Auto-scaling** | Handled by Emergent |
| **SSL** | Auto-provisioned for `*.emergent.host` |
| **Custom Domain** | `babyconnect-retaildist.com` via Cloudflare (manual DNS setup required) |
| **Hot Reload** | Enabled in preview only |
| **Demo Data** | Idempotently seeded by `seed_demo.py` on every startup |

### Redeploy Procedure
1. Verify locally: `curl http://localhost:8001/api/health` returns `{"status":"ok"}`
2. Click **Deploy** in Emergent chat panel
3. Wait 3-8 minutes for pod start + SSL cert provisioning
4. Verify: `curl https://babymarket.emergent.host/api/health`

---

## 10. Testing

| Type | Tooling | Location |
|---|---|---|
| **Backend API** | pytest + httpx | `/app/backend/tests/` |
| **Regression** | Auto-generated test reports | `/app/test_reports/iteration_*.json` |
| **Frontend Smoke** | Playwright (via Emergent screenshot tool) | Run via testing agent |
| **E2E** | Manual + automated via testing agent | — |

### Test Credentials
All seeded demo users use password: `password123`

| Role | Email |
|---|---|
| Retailer | anita@littlestars.com |
| Retailer | vinay@babywonderland.com |
| Distributor | rajesh@abcdistributors.com |
| Distributor | priya@premiumbabycare.com |

---

## 11. Known Limitations & Roadmap

### Mocked / Disabled in Production
- **Twilio SMS** — backend gracefully no-ops if Twilio credentials are absent
- **Messages page** — uses hard-coded mock conversations (real messaging not implemented yet)

### P1 (Next)
- Refactor `server.py` monolith (~2320 lines) into `routes/`, `models/`, `services/`, `utils/`
- Activate Twilio SMS (needs user-provided credentials)

### P2 (Future)
- Dark mode toggle (next-themes already installed)
- Related Products on PDP
- 30-day reorder reminders (email/in-app)
- Forgot Password flow (needs Resend/SendGrid)
- Component splits (LandingPage, AuthModal, Profile, Marketplace)
- Real-time messaging (WebSocket / SSE)

---

## 12. Glossary

| Term | Definition |
|---|---|
| **B2B** | Business-to-business |
| **JWT** | JSON Web Token — stateless auth token |
| **Argon2** | Modern password hashing algorithm (winner of PHC) |
| **Motor** | Asynchronous Python driver for MongoDB |
| **Shadcn UI** | Copy-paste component library built on Radix UI primitives |
| **COD** | Cash on Delivery |
| **PDP** | Product Detail Page |
| **K8s** | Kubernetes |

---

**End of Document.** For questions, contact the engineering team.
