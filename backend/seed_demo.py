"""
Idempotent demo data seeder.

Runs on FastAPI startup. Safely upserts a small set of demo users + products
so the deployed app always has working test credentials. NEVER deletes any
existing data — safe for production.

Demo credentials (password is the same for all): password123
  Distributors:
    - rajesh@abcdistributors.com
    - priya@premiumbabycare.com
  Retailers:
    - anita@littlestars.com
    - vinay@babywonderland.com
"""
from datetime import datetime, timezone, timedelta
import logging

logger = logging.getLogger(__name__)

# Pre-computed argon2 hash of "password123"
DEMO_PASSWORD_HASH = (
    "$argon2id$v=19$m=65536,t=3,p=4$kjT7BpnrKF/IV9SQwo308g$"
    "h6fD3Vixe6Fddj9NU5Q6hvmW9/GROhZn207oQaTLYlc"
)


def _now():
    return datetime.now(timezone.utc).isoformat()


def _demo_users():
    return [
        {
            "id": "dist_001",
            "email": "rajesh@abcdistributors.com",
            "name": "Rajesh Kumar",
            "phone": "+91-9876543210",
            "user_type": "distributor",
            "business_name": "ABC Baby Products Distributors",
            "address": "Plot No. 45, Industrial Area, Sector 8",
            "city": "Mumbai",
            "state": "Maharashtra",
            "pincode": "400001",
            "profile_image": "https://api.dicebear.com/7.x/adventurer/svg?seed=rajesh-kumar&backgroundColor=b6e2d3,a7f3d0",
            "rating": 4.8,
            "total_reviews": 156,
            "verified": True,
            "password": DEMO_PASSWORD_HASH,
        },
        {
            "id": "dist_002",
            "email": "priya@premiumbabycare.com",
            "name": "Priya Sharma",
            "phone": "+91-9123456789",
            "user_type": "distributor",
            "business_name": "Premium Baby Care Distributors",
            "address": "Shop No. 12-15, Karol Bagh Market",
            "city": "Delhi",
            "state": "Delhi",
            "pincode": "110005",
            "profile_image": "https://api.dicebear.com/7.x/adventurer/svg?seed=priya-sharma&backgroundColor=fde2e4,fad2e1",
            "rating": 4.9,
            "total_reviews": 203,
            "verified": True,
            "password": DEMO_PASSWORD_HASH,
        },
        {
            "id": "ret_001",
            "email": "anita@littlestars.com",
            "name": "Anita Singh",
            "phone": "+91-8765432109",
            "user_type": "retailer",
            "business_name": "Little Stars Baby Store",
            "address": "Shop 23, Main Market, Lajpat Nagar",
            "city": "Delhi",
            "state": "Delhi",
            "pincode": "110024",
            "profile_image": "https://api.dicebear.com/7.x/adventurer/svg?seed=anita-singh&backgroundColor=f1c2b0,fdbcb4",
            "rating": 4.6,
            "total_reviews": 45,
            "verified": True,
            "password": DEMO_PASSWORD_HASH,
        },
        {
            "id": "ret_002",
            "email": "vinay@babywonderland.com",
            "name": "Vinay Gupta",
            "phone": "+91-7654321098",
            "user_type": "retailer",
            "business_name": "Baby Wonderland",
            "address": "Plot 15, Commercial Street, Koramangala",
            "city": "Bangalore",
            "state": "Karnataka",
            "pincode": "560034",
            "profile_image": "https://api.dicebear.com/7.x/adventurer/svg?seed=vinay-gupta&backgroundColor=dbeafe,bfdbfe",
            "rating": 4.8,
            "total_reviews": 67,
            "verified": True,
            "password": DEMO_PASSWORD_HASH,
        },
    ]


def _demo_products():
    img = "https://images.unsplash.com/photo-1734599397715-f030c6d206a0?w=400&h=400&fit=crop"
    return [
        {
            "id": "prod_001",
            "distributor_id": "dist_001",
            "name": "Organic Baby Formula Milk Powder",
            "description": "Premium organic baby formula enriched with DHA and ARA for healthy brain development. Suitable for infants 0-6 months.",
            "category": "Baby Food",
            "subcategory": "Formula Milk",
            "brand": "NutriStart",
            "price": 850.00,
            "min_order_quantity": 10,
            "unit": "pack",
            "images": [img],
            "stock_quantity": 500,
            "active": True,
        },
        {
            "id": "prod_002",
            "distributor_id": "dist_001",
            "name": "Ultra-Soft Baby Diapers - Medium",
            "description": "Super absorbent diapers with 12-hour protection. Soft cotton touch with wetness indicator for babies 6-11 kg.",
            "category": "Diapers",
            "subcategory": "Disposable Diapers",
            "brand": "SoftCare",
            "price": 399.00,
            "min_order_quantity": 20,
            "unit": "pack",
            "images": [img],
            "stock_quantity": 800,
            "active": True,
        },
        {
            "id": "prod_003",
            "distributor_id": "dist_002",
            "name": "Natural Baby Shampoo - Tear Free",
            "description": "Gentle, tear-free shampoo made with natural ingredients. Hypoallergenic and dermatologically tested for delicate baby skin.",
            "category": "Bath & Skin Care",
            "subcategory": "Shampoo",
            "brand": "PureBaby",
            "price": 245.00,
            "min_order_quantity": 15,
            "unit": "bottle",
            "images": [img],
            "stock_quantity": 350,
            "active": True,
        },
        {
            "id": "prod_004",
            "distributor_id": "dist_002",
            "name": "Wooden Baby Building Blocks Set",
            "description": "Educational wooden blocks set with 50 pieces. Non-toxic paint, smooth edges. Helps develop motor skills and creativity.",
            "category": "Toys",
            "subcategory": "Educational Toys",
            "brand": "EduPlay",
            "price": 599.00,
            "min_order_quantity": 5,
            "unit": "set",
            "images": [img],
            "stock_quantity": 200,
            "active": True,
        },
    ]


async def seed_demo_data(db):
    """Idempotently upsert demo users + products. Safe to run on every startup."""
    try:
        now = _now()
        # Upsert users by email (preserve created_at if exists)
        for user in _demo_users():
            existing = await db.users.find_one({"email": user["email"]}, {"_id": 0, "created_at": 1})
            user["created_at"] = existing.get("created_at") if existing else now
            await db.users.update_one(
                {"email": user["email"]},
                {"$set": user},
                upsert=True,
            )

        # Upsert products by id
        for product in _demo_products():
            existing = await db.products.find_one({"id": product["id"]}, {"_id": 0, "created_at": 1})
            product["created_at"] = existing.get("created_at") if existing else now
            product["updated_at"] = now
            await db.products.update_one(
                {"id": product["id"]},
                {"$set": product},
                upsert=True,
            )

        # Subscriptions for premium distributors (idempotent)
        subs = [
            {
                "id": "sub_001",
                "user_id": "dist_001",
                "plan_id": "premium",
                "status": "active",
                "start_date": now,
                "end_date": (datetime.now(timezone.utc) + timedelta(days=30)).isoformat(),
                "payment_status": "paid",
            },
            {
                "id": "sub_002",
                "user_id": "dist_002",
                "plan_id": "enterprise",
                "status": "active",
                "start_date": now,
                "end_date": (datetime.now(timezone.utc) + timedelta(days=30)).isoformat(),
                "payment_status": "paid",
            },
        ]
        for sub in subs:
            existing = await db.subscriptions.find_one({"id": sub["id"]}, {"_id": 0, "created_at": 1})
            sub["created_at"] = existing.get("created_at") if existing else now
            await db.subscriptions.update_one(
                {"id": sub["id"]},
                {"$set": sub},
                upsert=True,
            )

        logger.info("Demo data seeded successfully (idempotent upsert).")
    except Exception as e:
        # Never fail startup because of seeding
        logger.exception(f"Demo data seeding failed (non-fatal): {e}")
