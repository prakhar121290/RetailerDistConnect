import asyncio
from motor.motor_asyncio import AsyncIOMotorClient
import os
from datetime import datetime, timezone, timedelta
import json

async def populate_dummy_data():
    # Connect to MongoDB
    mongo_url = os.environ.get('MONGO_URL', 'mongodb://localhost:27017')
    client = AsyncIOMotorClient(mongo_url)
    db = client[os.environ.get('DB_NAME', 'test_database')]
    
    print("Starting to populate dummy data...")
    
    # Clear existing data
    await db.users.delete_many({})
    await db.products.delete_many({})
    print("Cleared existing data")
    
    # Sample distributors
    distributors = [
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
            "created_at": datetime.now(timezone.utc).isoformat(),
            "profile_image": "https://api.dicebear.com/7.x/adventurer/svg?seed=rajesh-kumar&backgroundColor=b6e2d3,a7f3d0&clothingColor=3b82f6,1e40af&eyesColor=059669&hairColor=0f172a&mouth=smile&skinColor=ddd6fe",
            "rating": 4.8,
            "total_reviews": 156,
            "verified": True,
            "password": "$argon2id$v=19$m=65536,t=3,p=4$kjT7BpnrKF/IV9SQwo308g$h6fD3Vixe6Fddj9NU5Q6hvmW9/GROhZn207oQaTLYlc"  # password: password123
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
            "created_at": datetime.now(timezone.utc).isoformat(),
            "profile_image": "https://api.dicebear.com/7.x/adventurer/svg?seed=priya-sharma&backgroundColor=fde2e4,fad2e1&clothingColor=be185d,ec4899&eyesColor=7c3aed&hairColor=451a03&mouth=happy&skinColor=fed7aa",
            "rating": 4.9,
            "total_reviews": 203,
            "verified": True,
            "password": "$argon2id$v=19$m=65536,t=3,p=4$kjT7BpnrKF/IV9SQwo308g$h6fD3Vixe6Fddj9NU5Q6hvmW9/GROhZn207oQaTLYlc"  # password: password123
        },
        {
            "id": "dist_003",
            "email": "suresh@babycarehub.com",
            "name": "Suresh Patel",
            "phone": "+91-9998887776",
            "user_type": "distributor",
            "business_name": "Baby Care Hub",
            "address": "Unit 7, Commercial Complex, Satellite",
            "city": "Ahmedabad",
            "state": "Gujarat",
            "pincode": "380015",
            "created_at": datetime.now(timezone.utc).isoformat(),
            "profile_image": "https://api.dicebear.com/7.x/adventurer/svg?seed=suresh-patel&backgroundColor=e0e7ff,c7d2fe&clothingColor=7c3aed,5b21b6&eyesColor=1f2937&hairColor=374151&mouth=smile&skinColor=f3e8ff",
            "rating": 4.7,
            "total_reviews": 89,
            "verified": True,
            "password": "$argon2id$v=19$m=65536,t=3,p=4$kjT7BpnrKF/IV9SQwo308g$h6fD3Vixe6Fddj9NU5Q6hvmW9/GROhZn207oQaTLYlc"  # password: password123
        }
    ]
    
    # Sample retailers
    retailers = [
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
            "created_at": datetime.now(timezone.utc).isoformat(),
            "profile_image": "https://api.dicebear.com/7.x/adventurer/svg?seed=anita-singh&backgroundColor=f1c2b0,fdbcb4&clothingColor=d084c0,f59e0b&eyesColor=6366f1&hairColor=0f172a&mouth=happy&skinColor=f3d2c1",
            "rating": 4.6,
            "total_reviews": 45,
            "verified": True,
            "password": "$argon2id$v=19$m=65536,t=3,p=4$kjT7BpnrKF/IV9SQwo308g$h6fD3Vixe6Fddj9NU5Q6hvmW9/GROhZn207oQaTLYlc"  # password: password123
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
            "created_at": datetime.now(timezone.utc).isoformat(),
            "profile_image": "https://api.dicebear.com/7.x/adventurer/svg?seed=vinay-gupta&backgroundColor=dbeafe,bfdbfe&clothingColor=2563eb,1d4ed8&eyesColor=059669&hairColor=1f2937&mouth=smile&skinColor=e0e7ff",
            "rating": 4.8,
            "total_reviews": 67,
            "verified": True,
            "password": "$argon2id$v=19$m=65536,t=3,p=4$kjT7BpnrKF/IV9SQwo308g$h6fD3Vixe6Fddj9NU5Q6hvmW9/GROhZn207oQaTLYlc"  # password: password123
        }
    ]
    
    # Insert users
    all_users = distributors + retailers
    await db.users.insert_many(all_users)
    print(f"Inserted {len(all_users)} users")
    
    # Create sample subscription for premium distributor
    premium_subscription = {
        "id": "sub_001",
        "user_id": "dist_001",  # Rajesh Kumar gets premium
        "plan_id": "premium",
        "status": "active",
        "start_date": datetime.now(timezone.utc).isoformat(),
        "end_date": (datetime.now(timezone.utc) + timedelta(days=30)).isoformat(),
        "payment_status": "paid",
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    
    enterprise_subscription = {
        "id": "sub_002", 
        "user_id": "dist_002",  # Priya Sharma gets enterprise
        "plan_id": "enterprise",
        "status": "active",
        "start_date": datetime.now(timezone.utc).isoformat(),
        "end_date": (datetime.now(timezone.utc) + timedelta(days=30)).isoformat(),
        "payment_status": "paid",
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    
    await db.subscriptions.insert_many([premium_subscription, enterprise_subscription])
    print("Inserted subscription data")
    
    # Sample products
    products = [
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
            "images": ["https://images.unsplash.com/photo-1734599397715-f030c6d206a0?w=400&h=400&fit=crop"],
            "stock_quantity": 500,
            "created_at": datetime.now(timezone.utc).isoformat(),
            "updated_at": datetime.now(timezone.utc).isoformat(),
            "active": True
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
            "images": ["https://images.unsplash.com/photo-1734599397715-f030c6d206a0?w=400&h=400&fit=crop"],
            "stock_quantity": 800,
            "created_at": datetime.now(timezone.utc).isoformat(),
            "updated_at": datetime.now(timezone.utc).isoformat(),
            "active": True
        },
        {
            "id": "prod_003",
            "distributor_id": "dist_002",
            "name": "Baby Massage Oil - Coconut & Almond",
            "description": "Natural baby massage oil made with pure coconut and almond oils. Nourishes baby's delicate skin and promotes better sleep.",
            "category": "Baby Care",
            "subcategory": "Massage Oil",
            "brand": "PureTouch",
            "price": 245.00,
            "min_order_quantity": 24,
            "unit": "bottle",
            "images": ["https://images.unsplash.com/photo-1734599397715-f030c6d206a0?w=400&h=400&fit=crop"],
            "stock_quantity": 300,
            "created_at": datetime.now(timezone.utc).isoformat(),
            "updated_at": datetime.now(timezone.utc).isoformat(),
            "active": True
        },
        {
            "id": "prod_004",
            "distributor_id": "dist_002",
            "name": "Educational Baby Toy Set",
            "description": "Colorful and safe educational toy set for babies 6+ months. Includes stacking rings, soft blocks, and teething toys.",
            "category": "Toys",
            "subcategory": "Educational Toys",
            "brand": "BrightStart",
            "price": 1250.00,
            "min_order_quantity": 5,
            "unit": "set",
            "images": ["https://images.unsplash.com/photo-1734599397715-f030c6d206a0?w=400&h=400&fit=crop"],
            "stock_quantity": 150,
            "created_at": datetime.now(timezone.utc).isoformat(),
            "updated_at": datetime.now(timezone.utc).isoformat(),
            "active": True
        },
        {
            "id": "prod_005",
            "distributor_id": "dist_003",
            "name": "Baby Cotton Clothing Set",
            "description": "Soft 100% organic cotton clothing set for newborns. Includes 3 bodysuits, 2 pants, and 2 caps. Available in multiple colors.",
            "category": "Clothing",
            "subcategory": "Newborn Sets",
            "brand": "CottonCloud",
            "price": 899.00,
            "min_order_quantity": 12,
            "unit": "set",
            "images": ["https://images.unsplash.com/photo-1734599397715-f030c6d206a0?w=400&h=400&fit=crop"],
            "stock_quantity": 200,
            "created_at": datetime.now(timezone.utc).isoformat(),
            "updated_at": datetime.now(timezone.utc).isoformat(),
            "active": True
        },
        {
            "id": "prod_006",
            "distributor_id": "dist_003",
            "name": "Anti-Colic Baby Feeding Bottle",
            "description": "BPA-free feeding bottle with anti-colic valve system. Reduces gas and fussiness. Comes with slow-flow silicone nipple.",
            "category": "Feeding",
            "subcategory": "Bottles",
            "brand": "FlowEase",
            "price": 325.00,
            "min_order_quantity": 30,
            "unit": "piece",
            "images": ["https://images.unsplash.com/photo-1734599397715-f030c6d206a0?w=400&h=400&fit=crop"],
            "stock_quantity": 400,
            "created_at": datetime.now(timezone.utc).isoformat(),
            "updated_at": datetime.now(timezone.utc).isoformat(),
            "active": True
        },
        {
            "id": "prod_007",
            "distributor_id": "dist_001",
            "name": "Baby Safety Gate",
            "description": "Adjustable safety gate for doorways and stairs. Easy one-hand operation with secure locking mechanism. Suitable for 75-82cm openings.",
            "category": "Health & Safety",
            "subcategory": "Safety Gates",
            "brand": "SecureHome",
            "price": 2450.00,
            "min_order_quantity": 3,
            "unit": "piece",
            "images": ["https://images.unsplash.com/photo-1734599397715-f030c6d206a0?w=400&h=400&fit=crop"],
            "stock_quantity": 75,
            "created_at": datetime.now(timezone.utc).isoformat(),
            "updated_at": datetime.now(timezone.utc).isoformat(),
            "active": True
        },
        {
            "id": "prod_008",
            "distributor_id": "dist_002",
            "name": "Convertible Baby Stroller",
            "description": "3-in-1 convertible stroller system. Can be used as car seat, carrier, and stroller. Suitable from birth to 4 years.",
            "category": "Baby Gear",
            "subcategory": "Strollers",
            "brand": "RideComfort",
            "price": 8999.00,
            "min_order_quantity": 1,
            "unit": "piece",
            "images": ["https://images.unsplash.com/photo-1734599397715-f030c6d206a0?w=400&h=400&fit=crop"],
            "stock_quantity": 25,
            "created_at": datetime.now(timezone.utc).isoformat(),
            "updated_at": datetime.now(timezone.utc).isoformat(),
            "active": True
        }
    ]
    
    # Insert products
    await db.products.insert_many(products)
    print(f"Inserted {len(products)} products")
    
    # Clear and add sample orders for Quick Reorder feature
    await db.orders.delete_many({})
    
    sample_orders = [
        {
            "id": "order_001",
            "retailer_id": "ret_002",  # Vinay Gupta
            "distributor_id": "dist_001",  # ABC Baby Products
            "products": [
                {"product_id": "prod_001", "quantity": 20, "price": 850.00},
                {"product_id": "prod_002", "quantity": 50, "price": 399.00}
            ],
            "total_amount": 36950.00,
            "status": "delivered",
            "payment_status": "paid",
            "created_at": (datetime.now(timezone.utc) - timedelta(days=5)).isoformat(),
            "updated_at": (datetime.now(timezone.utc) - timedelta(days=3)).isoformat()
        },
        {
            "id": "order_002",
            "retailer_id": "ret_002",  # Vinay Gupta
            "distributor_id": "dist_002",  # Premium Baby Care
            "products": [
                {"product_id": "prod_003", "quantity": 48, "price": 245.00},
                {"product_id": "prod_004", "quantity": 10, "price": 1250.00}
            ],
            "total_amount": 24260.00,
            "status": "shipped",
            "payment_status": "paid",
            "created_at": (datetime.now(timezone.utc) - timedelta(days=2)).isoformat(),
            "updated_at": (datetime.now(timezone.utc) - timedelta(days=1)).isoformat()
        },
        {
            "id": "order_003",
            "retailer_id": "ret_002",  # Vinay Gupta
            "distributor_id": "dist_003",  # Baby Care Hub
            "products": [
                {"product_id": "prod_005", "quantity": 24, "price": 899.00},
                {"product_id": "prod_006", "quantity": 60, "price": 325.00}
            ],
            "total_amount": 41076.00,
            "status": "pending",
            "payment_status": "pending",
            "created_at": datetime.now(timezone.utc).isoformat(),
            "updated_at": datetime.now(timezone.utc).isoformat()
        },
        {
            "id": "order_004",
            "retailer_id": "ret_001",  # Anita Singh
            "distributor_id": "dist_001",  # ABC Baby Products
            "products": [
                {"product_id": "prod_007", "quantity": 6, "price": 2450.00}
            ],
            "total_amount": 14700.00,
            "status": "confirmed",
            "payment_status": "paid",
            "created_at": (datetime.now(timezone.utc) - timedelta(days=1)).isoformat(),
            "updated_at": datetime.now(timezone.utc).isoformat()
        }
    ]
    
    await db.orders.insert_many(sample_orders)
    print(f"Inserted {len(sample_orders)} sample orders")
    
    # Add sample product reviews
    await db.product_reviews.delete_many({})
    
    sample_reviews = [
        {
            "id": "review_001",
            "product_id": "prod_001",
            "user_id": "ret_001",
            "rating": 5,
            "title": "Excellent quality formula",
            "comment": "This organic baby formula is exactly what we were looking for. Our baby loves it and digests it well. The price is competitive and delivery was quick.",
            "verified_purchase": True,
            "helpful_count": 12,
            "created_at": (datetime.now(timezone.utc) - timedelta(days=10))
        },
        {
            "id": "review_002",
            "product_id": "prod_001",
            "user_id": "ret_002",
            "rating": 4,
            "title": "Good product, slightly expensive",
            "comment": "Quality is top-notch and babies seem to like it. Packaging could be better for bulk orders. Would recommend for premium stores.",
            "verified_purchase": True,
            "helpful_count": 8,
            "created_at": (datetime.now(timezone.utc) - timedelta(days=5))
        },
        {
            "id": "review_003",
            "product_id": "prod_002",
            "user_id": "ret_001",
            "rating": 5,
            "title": "Best diapers for sensitive skin",
            "comment": "These ultra-soft diapers are perfect for babies with sensitive skin. No rashes at all. Customers keep coming back for these!",
            "verified_purchase": True,
            "helpful_count": 15,
            "created_at": (datetime.now(timezone.utc) - timedelta(days=7))
        },
        {
            "id": "review_004",
            "product_id": "prod_003",
            "user_id": "ret_002",
            "rating": 4,
            "title": "Great wipes, good value",
            "comment": "These wipes are thick and moist. Good for the price. Only minor complaint is the packaging sometimes tears easily.",
            "verified_purchase": False,
            "helpful_count": 5,
            "created_at": (datetime.now(timezone.utc) - timedelta(days=3))
        },
        {
            "id": "review_005",
            "product_id": "prod_005",
            "user_id": "ret_001",
            "rating": 5,
            "title": "Parents love this oil!",
            "comment": "The coconut & almond combination is perfect. Light fragrance and absorbs well. Our best-selling massage oil for babies.",
            "verified_purchase": True,
            "helpful_count": 20,
            "created_at": (datetime.now(timezone.utc) - timedelta(days=14))
        }
    ]
    
    await db.product_reviews.insert_many(sample_reviews)
    print(f"Inserted {len(sample_reviews)} sample reviews")
    
    # Update products with average ratings
    for product_id in ["prod_001", "prod_002", "prod_003", "prod_005"]:
        reviews = await db.product_reviews.find({"product_id": product_id}).to_list(100)
        if reviews:
            avg_rating = sum(r["rating"] for r in reviews) / len(reviews)
            await db.products.update_one(
                {"id": product_id},
                {"$set": {"average_rating": round(avg_rating, 1), "total_reviews": len(reviews)}}
            )
    
    # Update order status_history for tracking demo
    await db.orders.update_one(
        {"id": "order_002"},
        {"$set": {
            "status_history": [
                {"status": "pending", "timestamp": (datetime.now(timezone.utc) - timedelta(days=3)), "note": "Order placed", "location": "Mumbai"},
                {"status": "confirmed", "timestamp": (datetime.now(timezone.utc) - timedelta(days=2, hours=12)), "note": "Order confirmed by distributor", "location": "Mumbai"},
                {"status": "processing", "timestamp": (datetime.now(timezone.utc) - timedelta(days=2)), "note": "Packing your order", "location": "Delhi Warehouse"},
                {"status": "shipped", "timestamp": (datetime.now(timezone.utc) - timedelta(days=1)), "note": "Shipped via BlueDart", "location": "Delhi"}
            ],
            "tracking_number": "BD123456789",
            "estimated_delivery": (datetime.now(timezone.utc) + timedelta(days=2))
        }}
    )
    
    print("✅ Dummy data population completed!")
    print("\nTest login credentials:")
    print("=======================")
    print("Distributors:")
    print("  Email: rajesh@abcdistributors.com | Password: password123")
    print("  Email: priya@premiumbabycare.com | Password: password123")
    print("  Email: suresh@babycarehub.com | Password: password123")
    print("\nRetailers:")
    print("  Email: anita@littlestars.com | Password: password123")
    print("  Email: vinay@babywonderland.com | Password: password123")
    
    client.close()

if __name__ == "__main__":
    # Load environment variables
    from dotenv import load_dotenv
    from pathlib import Path
    
    env_path = Path(__file__).parent / '.env'
    load_dotenv(env_path)
    
    asyncio.run(populate_dummy_data())