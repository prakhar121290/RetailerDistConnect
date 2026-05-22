# BabyConnect — B2B Marketplace (Retail Connect)

## Original Problem Statement
Full-stack B2B marketplace connecting retailers and distributors in the Indian baby-care industry. Role-based auth (Retailer / Distributor), product marketplace with advanced search & filter, cart & checkout (COD + Stripe), subscription model for premium placements, end-to-end order management, quick reorder, wishlist, product reviews, order tracking, PDF invoice generation, SMS notifications (Twilio).

Production target: https://babymarket.emergent.host (Emergent native deploy) + custom domain `babyconnect-retaildist.com` (DNS/SSL via Cloudflare).

## Tech Stack
- Frontend: React (CRA), Tailwind, Shadcn UI, lucide-react, axios, react-router-dom, sonner
- Backend: FastAPI (Python), Pydantic, Motor (async MongoDB), argon2-cffi, ReportLab (PDF), Stripe, Twilio
- DB: MongoDB (local in preview, Atlas in production)
- Deploy: Emergent / Kubernetes

## User Personas
- **Retailers** — small/medium baby-care shops in India looking to source products at wholesale prices.
- **Distributors** — wholesalers/brands wanting to reach more retailers; pay for premium placement.

## Core Requirements (Implemented)
- Argon2-based password auth + JWT
- Product CRUD for distributors (`ProductManagement.jsx`)
- Marketplace browse/search/filter with memoized lists (`Marketplace.jsx`)
- Cart & checkout (COD + Stripe) (`CheckoutPage.jsx`)
- Order tracking with status timeline (`OrderTracking.jsx`)
- Quick reorder from order history (`QuickReorder.jsx`)
- Wishlist + product reviews (`Wishlist.jsx`, `ProductReviews.jsx`)
- PDF invoice generation
- SMS notifications via Twilio (mocked — needs live creds)
- Subscription tiers (free / premium / enterprise) via Stripe (`SubscriptionPlans.jsx`)
- Retailer/Distributor directory (`UserDirectory.jsx`)
- Demo data idempotent seeder on startup (`seed_demo.py`)
- Kubernetes `/health` + `/api/health` endpoints for liveness probes

## Changelog (Latest First)
### 2026-05-22
- **Code-quality cleanup (focused, low-risk batch — option a):**
  - Fixed 14 array-index-as-key patterns across 11 components (Subscription, QuickReorder, ProductDetail, OrderTracking, OrderCheckout, LandingPage, Invoice, Dashboard, CheckoutPage).
  - Added `useMemo` for Marketplace product/distributor filter computations.
  - Wrapped `fetchConversations`, `fetchMessages`, `scrollToBottom` in `useCallback` (Messages.jsx) with proper useEffect deps.
  - Wrapped `fetchProductDetails`, `checkWishlistStatus` in `useCallback` (ProductDetail.jsx) with proper useEffect deps.
  - Wrapped `fetchPlansAndSubscription` in `useCallback` (SubscriptionPlans.jsx) — was the only remaining real hook-dep bug.
  - Verified: 14/14 backend regression tests + frontend smoke + zero React warnings (iteration_11.json).
  - Documented: 80% of the code-review hook-dep flags were false positives (linter incorrectly flagged module-level constants like `API_URL` and stable imports like `axios`).

- **Production deployment crash-loop FIXED:**
  - Root cause: Kubernetes was calling `GET /health` (no `/api` prefix) → 404 → liveness probe failed → pod restart loop.
  - Fix: Added root-level `@app.get("/health")` + `@app.head("/health")` returning `{"status":"ok"}`, mirrored under `/api/health`.

- **Idempotent demo-data seeder:**
  - New `/app/backend/seed_demo.py` upserts 4 demo users + 4 products + 2 subscriptions on every backend startup.
  - Uses `update_one(..., upsert=True)` — never deletes data. Safe in production.
  - Hooked into FastAPI `startup` event in `server.py`.

### Earlier (previous forks)
- Argon2-cffi migration (replaced passlib/bcrypt for K8s compatibility)
- Strict input validations (pincode numeric, email format custom error)
- Distributor Product Management UI
- Retailer/Distributor Directory
- Dynamic cart + checkout workflow

## Roadmap

### P1 — Next
- Refactor `server.py` monolith (~2320 lines) → `routes/`, `models/`, `services/`, `utils/`
- Activate Twilio SMS (needs user-provided Account SID / Auth Token / Phone)
- Custom domain `babyconnect-retaildist.com` SSL — needs redeploy to provision cert; if still failing after redeploy, contact support@emergent.sh

### P2 — Future
- Dark mode toggle
- "Related Products" section on PDP
- Reorder reminders (30-day email/in-app)
- Split largest components (LandingPage, AuthModal, Profile, Marketplace) for maintainability
- Forgot Password flow (Resend/SendGrid integration)

## Key API Endpoints
- `GET /health`, `GET /api/health` — K8s liveness/readiness probes
- `POST /api/auth/register`, `POST /api/auth/login` — Argon2 + JWT
- `GET /api/products`, `GET /api/products/enhanced` — search/filter
- `GET /api/products/{id}`, `GET /api/products/{id}/reviews`
- `GET /api/wishlist`, `POST/DELETE /api/wishlist/{product_id}`
- `POST /api/orders/checkout`, `POST /api/orders/create`
- `GET /api/orders/active`, `GET /api/orders/history`, `GET /api/orders/{id}/tracking`
- `GET /api/products/my-products` (distributor)
- `GET /api/distributors`, `GET /api/retailers`
- `GET /api/subscription/plans`, `GET /api/subscription/current`, `POST /api/subscription/upgrade`

## Third-Party Integrations
- **Stripe** — payments + subscriptions (test key in env, requires user-provided live key for production)
- **Twilio** — SMS notifications (currently MOCKED — backend gracefully no-ops if creds absent)
- **MongoDB Atlas** — production DB (provided automatically by Emergent deployment)

## Test Credentials
See `/app/memory/test_credentials.md`. All demo users password: `password123`.

## Known Mocked / Limitations
- Twilio SMS — no real SMS sent until creds configured
- Messages.jsx — uses hard-coded mock conversation list (real messaging not implemented; intentional)
- Demo product images served from Unsplash
