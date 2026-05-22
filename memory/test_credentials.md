# BabyConnect — Test Credentials

All demo accounts use the same password: **password123**

## Distributors
| Email | Name | Business |
|---|---|---|
| rajesh@abcdistributors.com | Rajesh Kumar | ABC Baby Products Distributors (Mumbai) |
| priya@premiumbabycare.com | Priya Sharma | Premium Baby Care Distributors (Delhi) |

## Retailers
| Email | Name | Business |
|---|---|---|
| anita@littlestars.com | Anita Singh | Little Stars Baby Store (Delhi) |
| vinay@babywonderland.com | Vinay Gupta | Baby Wonderland (Bangalore) |

## Notes
- These demo users are **idempotently seeded on every backend startup** by `/app/backend/seed_demo.py` (hooked into FastAPI's `startup` event in `server.py`).
- Seeding uses MongoDB `update_one(..., upsert=True)` — it never deletes existing data, so it is safe in production.
- Production deployment URL: https://babymarket.emergent.host
- Custom domain (DNS/SSL configured separately via Emergent): https://babyconnect-retaildist.com
