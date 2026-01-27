from fastapi import FastAPI, APIRouter, HTTPException, Depends, status, Request
from fastapi.security import OAuth2PasswordBearer, OAuth2PasswordRequestForm
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, ConfigDict, validator
from typing import List, Optional, Dict, Any
import uuid
from datetime import datetime, timezone, timedelta
from passlib.context import CryptContext
import jwt
from emergentintegrations.payments.stripe.checkout import StripeCheckout, CheckoutSessionResponse, CheckoutStatusResponse, CheckoutSessionRequest
from twilio.rest import Client
import json


ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# Security
pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")
JWT_SECRET_KEY = "your-secret-key-change-in-production"
JWT_ALGORITHM = "HS256"
JWT_EXPIRATION_TIME = timedelta(days=7)
oauth2_scheme = OAuth2PasswordBearer(tokenUrl="/api/auth/token")

# Stripe Integration
stripe_api_key = os.environ.get('STRIPE_API_KEY')

# Twilio Integration (You'll need to set these up)
twilio_account_sid = os.environ.get('TWILIO_ACCOUNT_SID')
twilio_auth_token = os.environ.get('TWILIO_AUTH_TOKEN')
twilio_client = Client(twilio_account_sid, twilio_auth_token) if twilio_account_sid else None

# Create the main app without a prefix
app = FastAPI(title="RetailConnect - Baby Care B2B Marketplace", version="1.0.0")

# Create a router with the /api prefix
api_router = APIRouter(prefix="/api")


# Helper Functions
def hash_password(password: str) -> str:
    return pwd_context.hash(password)

def verify_password(plain_password: str, hashed_password: str) -> bool:
    return pwd_context.verify(plain_password, hashed_password)

def create_access_token(data: dict):
    to_encode = data.copy()
    expire = datetime.utcnow() + JWT_EXPIRATION_TIME
    to_encode.update({"exp": expire})
    encoded_jwt = jwt.encode(to_encode, JWT_SECRET_KEY, algorithm=JWT_ALGORITHM)
    return encoded_jwt

async def get_current_user(token: str = Depends(oauth2_scheme)):
    try:
        payload = jwt.decode(token, JWT_SECRET_KEY, algorithms=[JWT_ALGORITHM])
        user_id = payload.get("user_id")
        if user_id is None:
            raise HTTPException(status_code=401, detail="Invalid token")
        
        user = await db.users.find_one({"id": user_id}, {"_id": 0})
        if user is None:
            raise HTTPException(status_code=401, detail="User not found")
        return user
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token expired")
    except jwt.JWTError:
        raise HTTPException(status_code=401, detail="Invalid token")


# Models
class UserBase(BaseModel):
    email: str
    name: str
    phone: str
    user_type: str  # "retailer" or "distributor"
    business_name: str
    address: str
    city: str
    state: str
    pincode: str

class UserCreate(UserBase):
    password: str

class UserResponse(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str
    email: str
    name: str
    phone: str
    user_type: str
    business_name: str
    address: str
    city: str
    state: str
    pincode: str
    created_at: datetime
    profile_image: Optional[str] = None
    rating: Optional[float] = None
    total_reviews: Optional[int] = 0
    verified: Optional[bool] = False

class LoginRequest(BaseModel):
    email: str
    password: str

class Token(BaseModel):
    access_token: str
    token_type: str
    user: UserResponse

class Product(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    distributor_id: str
    name: str
    description: str
    category: str
    subcategory: str
    brand: str
    price: float
    min_order_quantity: int
    unit: str
    images: List[str] = []
    stock_quantity: int
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    updated_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    active: bool = True

class ProductCreate(BaseModel):
    name: str
    description: str
    category: str
    subcategory: str
    brand: str
    price: float
    min_order_quantity: int
    unit: str
    images: List[str] = []
    stock_quantity: int

class Deal(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    distributor_id: str
    product_id: str
    title: str
    description: str
    discount_percentage: float
    original_price: float
    deal_price: float
    min_quantity: int
    valid_until: datetime
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    active: bool = True

class MessageCreate(BaseModel):
    receiver_id: str
    content: str
    message_type: str = "text"  # text, offer, order_update
    metadata: Optional[Dict[str, Any]] = {}

class Message(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    sender_id: str
    receiver_id: str
    content: str
    message_type: str = "text"  # text, offer, order_update
    metadata: Optional[Dict[str, Any]] = {}
    timestamp: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    read: bool = False

class Review(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    reviewer_id: str
    reviewee_id: str
    rating: int  # 1-5
    comment: str
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

# Product Review Model
class ProductReview(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    product_id: str
    user_id: str
    rating: int  # 1-5
    title: str
    comment: str
    verified_purchase: bool = False
    helpful_count: int = 0
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class ProductReviewCreate(BaseModel):
    product_id: str
    rating: int  # 1-5
    title: str
    comment: str

# Wishlist Model
class WishlistItem(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    user_id: str
    product_id: str
    added_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

# Order Status History Model
class OrderStatusUpdate(BaseModel):
    status: str
    timestamp: datetime
    note: Optional[str] = None
    location: Optional[str] = None

class Order(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    retailer_id: str
    distributor_id: str
    products: List[Dict[str, Any]]  # [{product_id, quantity, price}]
    total_amount: float
    status: str = "pending"  # pending, confirmed, processing, shipped, out_for_delivery, delivered, cancelled
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    updated_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    payment_status: str = "pending"  # pending, paid, failed
    payment_session_id: Optional[str] = None
    status_history: List[Dict[str, Any]] = []  # [{status, timestamp, note, location}]
    tracking_number: Optional[str] = None
    estimated_delivery: Optional[datetime] = None
    shipping_address: Optional[str] = None

# Subscription Models
class SubscriptionPlan(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    name: str  # "Free", "Premium", "Enterprise"
    price: float  # Monthly price in INR
    features: List[str]
    max_products: Optional[int] = None  # For distributors
    priority_score: int = 0  # Higher score = higher in search results
    analytics_access: bool = False
    bulk_order_tools: bool = False
    dedicated_support: bool = False
    custom_branding: bool = False

class UserSubscription(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    user_id: str
    plan_id: str
    status: str = "active"  # active, expired, cancelled, pending
    start_date: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    end_date: datetime
    payment_status: str = "paid"  # paid, pending, failed
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class BulkOffer(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    distributor_id: str
    product_id: str
    min_quantity: int
    discount_percentage: float
    special_price: Optional[float] = None
    valid_until: datetime
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    active: bool = True

class ProductComparison(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    user_id: str
    product_ids: List[str]
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    name: Optional[str] = None  # User can name their comparison

class PaymentTransaction(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    session_id: str
    order_id: Optional[str] = None
    subscription_id: Optional[str] = None  # For subscription payments
    user_id: str
    amount: float
    currency: str = "inr"
    payment_type: str = "order"  # order, subscription
    payment_status: str = "pending"  # pending, paid, failed, expired
    metadata: Optional[Dict[str, Any]] = {}
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    updated_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

# Auth Routes
@api_router.post("/auth/register", response_model=UserResponse)
async def register(user: UserCreate):
    # Check if user exists
    existing_user = await db.users.find_one({"email": user.email})
    if existing_user:
        raise HTTPException(status_code=400, detail="Email already registered")
    
    # Hash password and create user
    hashed_password = hash_password(user.password)
    user_dict = user.model_dump()
    user_dict.pop("password")
    
    new_user = UserResponse(
        id=str(uuid.uuid4()),
        created_at=datetime.now(timezone.utc),
        **user_dict
    )
    
    # Store in database
    doc = new_user.model_dump()
    doc['password'] = hashed_password
    doc['created_at'] = doc['created_at'].isoformat()
    
    await db.users.insert_one(doc)
    return new_user

@api_router.post("/auth/login", response_model=Token)
async def login(form_data: LoginRequest):
    # Find user
    user = await db.users.find_one({"email": form_data.email}, {"_id": 0})
    if not user or not verify_password(form_data.password, user["password"]):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect email or password"
        )
    
    # Create access token
    access_token = create_access_token({"user_id": user["id"]})
    
    # Convert datetime string back to datetime object for response
    if isinstance(user['created_at'], str):
        user['created_at'] = datetime.fromisoformat(user['created_at'])
    
    user_response = UserResponse(**{k: v for k, v in user.items() if k != "password"})
    
    return Token(
        access_token=access_token,
        token_type="bearer",
        user=user_response
    )

@api_router.get("/auth/me", response_model=UserResponse)
async def get_current_user_info(current_user: dict = Depends(get_current_user)):
    if isinstance(current_user['created_at'], str):
        current_user['created_at'] = datetime.fromisoformat(current_user['created_at'])
    return UserResponse(**{k: v for k, v in current_user.items() if k != "password"})

# Product Routes
@api_router.post("/products", response_model=Product)
async def create_product(product: ProductCreate, current_user: dict = Depends(get_current_user)):
    if current_user["user_type"] != "distributor":
        raise HTTPException(status_code=403, detail="Only distributors can create products")
    
    new_product = Product(
        distributor_id=current_user["id"],
        **product.model_dump()
    )
    
    doc = new_product.model_dump()
    doc['created_at'] = doc['created_at'].isoformat()
    doc['updated_at'] = doc['updated_at'].isoformat()
    
    await db.products.insert_one(doc)
    return new_product

@api_router.get("/products", response_model=List[Product])
async def get_products(skip: int = 0, limit: int = 50, category: Optional[str] = None):
    query = {"active": True}
    if category:
        query["category"] = category
    
    products = await db.products.find(query, {"_id": 0}).skip(skip).limit(limit).to_list(limit)
    
    for product in products:
        if isinstance(product['created_at'], str):
            product['created_at'] = datetime.fromisoformat(product['created_at'])
        if isinstance(product['updated_at'], str):
            product['updated_at'] = datetime.fromisoformat(product['updated_at'])
    
    return products

# Enhanced Products Route with Subscription Priority - MUST BE BEFORE {product_id} route
@api_router.get("/products/enhanced", response_model=List[Dict[str, Any]])
async def get_enhanced_products(
    skip: int = 0, 
    limit: int = 50, 
    category: Optional[str] = None,
    search: Optional[str] = None,
    min_price: Optional[float] = None,
    max_price: Optional[float] = None,
    sort_by: Optional[str] = "relevance"  # relevance, price_low, price_high, newest
):
    # Build query
    query = {"active": True}
    if category:
        query["category"] = category
    if search:
        query["$or"] = [
            {"name": {"$regex": search, "$options": "i"}},
            {"description": {"$regex": search, "$options": "i"}},
            {"brand": {"$regex": search, "$options": "i"}}
        ]
    if min_price or max_price:
        price_query = {}
        if min_price:
            price_query["$gte"] = min_price
        if max_price:
            price_query["$lte"] = max_price
        query["price"] = price_query
    
    # Get products with distributor subscription info
    pipeline = [
        {"$match": query},
        {"$lookup": {
            "from": "users",
            "localField": "distributor_id", 
            "foreignField": "id",
            "as": "distributor"
        }},
        {"$unwind": {
            "path": "$distributor",
            "preserveNullAndEmptyArrays": True
        }},
        {"$lookup": {
            "from": "subscriptions",
            "let": {"dist_id": {"$ifNull": ["$distributor.id", "$distributor_id"]}},
            "pipeline": [
                {"$match": {
                    "$expr": {"$eq": ["$user_id", "$$dist_id"]},
                    "status": "active"
                }}
            ],
            "as": "subscription"
        }},
        {"$addFields": {
            "priority_score": {
                "$switch": {
                    "branches": [
                        {"case": {"$eq": [{"$arrayElemAt": ["$subscription.plan_id", 0]}, "enterprise"]}, "then": 100},
                        {"case": {"$eq": [{"$arrayElemAt": ["$subscription.plan_id", 0]}, "premium"]}, "then": 50}
                    ],
                    "default": 0
                }
            },
            "subscription_plan": {"$ifNull": [{"$arrayElemAt": ["$subscription.plan_id", 0]}, "free"]},
            "is_premium": {"$ne": [{"$arrayElemAt": ["$subscription.plan_id", 0]}, None]}
        }}
    ]
    
    # Add sorting
    if sort_by == "price_low":
        pipeline.append({"$sort": {"price": 1}})
    elif sort_by == "price_high":
        pipeline.append({"$sort": {"price": -1}})
    elif sort_by == "newest":
        pipeline.append({"$sort": {"created_at": -1}})
    else:  # relevance - sort by subscription priority first
        pipeline.append({"$sort": {"priority_score": -1, "created_at": -1}})
    
    # Add pagination
    pipeline.extend([
        {"$skip": skip},
        {"$limit": limit},
        {"$project": {
            "_id": 0,  # Exclude ObjectId
            "id": 1,
            "distributor_id": 1,
            "name": 1,
            "description": 1,
            "category": 1,
            "subcategory": 1,
            "brand": 1,
            "price": 1,
            "min_order_quantity": 1,
            "unit": 1,
            "images": 1,
            "stock_quantity": 1,
            "created_at": 1,
            "updated_at": 1,
            "active": 1,
            "priority_score": 1,
            "subscription_plan": 1,
            "is_premium": 1,
            "distributor_name": {"$ifNull": ["$distributor.business_name", "Unknown Distributor"]},
            "distributor_rating": {"$ifNull": ["$distributor.rating", 0]},
            "distributor_verified": {"$ifNull": ["$distributor.verified", False]}
        }}
    ])
    
    try:
        products = await db.products.aggregate(pipeline).to_list(limit)
        
        # Convert datetime strings back to datetime objects
        for product in products:
            if isinstance(product.get('created_at'), str):
                product['created_at'] = datetime.fromisoformat(product['created_at'])
            if isinstance(product.get('updated_at'), str):
                product['updated_at'] = datetime.fromisoformat(product['updated_at'])
        
        return products
    except Exception as e:
        logging.error(f"Enhanced products aggregation error: {str(e)}")
        # Fallback to regular products if aggregation fails
        products = await db.products.find(query, {"_id": 0}).skip(skip).limit(limit).to_list(limit)
        
        # Add default subscription fields
        for product in products:
            if isinstance(product.get('created_at'), str):
                product['created_at'] = datetime.fromisoformat(product['created_at'])
            if isinstance(product.get('updated_at'), str):
                product['updated_at'] = datetime.fromisoformat(product['updated_at'])
            
            # Add default subscription fields
            product['priority_score'] = 0
            product['subscription_plan'] = 'free'
            product['is_premium'] = False
            product['distributor_name'] = 'Unknown Distributor'
            product['distributor_rating'] = 0
            product['distributor_verified'] = False
        
        return products

@api_router.get("/products/{product_id}", response_model=Product)
async def get_product(product_id: str):
    product = await db.products.find_one({"id": product_id, "active": True}, {"_id": 0})
    if not product:
        raise HTTPException(status_code=404, detail="Product not found")
    
    if isinstance(product['created_at'], str):
        product['created_at'] = datetime.fromisoformat(product['created_at'])
    if isinstance(product['updated_at'], str):
        product['updated_at'] = datetime.fromisoformat(product['updated_at'])
    
    return product

# Distributor Routes
@api_router.get("/distributors", response_model=List[UserResponse])
async def get_distributors(skip: int = 0, limit: int = 20, city: Optional[str] = None):
    query = {"user_type": "distributor"}
    if city:
        query["city"] = city
    
    distributors = await db.users.find(query, {"_id": 0, "password": 0}).skip(skip).limit(limit).to_list(limit)
    
    for distributor in distributors:
        if isinstance(distributor['created_at'], str):
            distributor['created_at'] = datetime.fromisoformat(distributor['created_at'])
    
    return distributors

# Messaging Routes
@api_router.post("/messages", response_model=Message)
async def send_message(message_data: MessageCreate, current_user: dict = Depends(get_current_user)):
    message = Message(
        sender_id=current_user["id"],
        **message_data.model_dump()
    )
    
    doc = message.model_dump()
    doc['timestamp'] = doc['timestamp'].isoformat()
    
    await db.messages.insert_one(doc)
    
    # TODO: Send SMS notification if configured
    
    return message

@api_router.get("/messages/{conversation_id}")
async def get_messages(conversation_id: str, current_user: dict = Depends(get_current_user)):
    # conversation_id format: "user1_id-user2_id" (sorted)
    user_ids = conversation_id.split("-")
    if current_user["id"] not in user_ids:
        raise HTTPException(status_code=403, detail="Not authorized to view this conversation")
    
    messages = await db.messages.find({
        "$or": [
            {"sender_id": user_ids[0], "receiver_id": user_ids[1]},
            {"sender_id": user_ids[1], "receiver_id": user_ids[0]}
        ]
    }, {"_id": 0}).sort("timestamp", 1).to_list(1000)
    
    for message in messages:
        if isinstance(message['timestamp'], str):
            message['timestamp'] = datetime.fromisoformat(message['timestamp'])
    
    return messages

# Payment Routes
@api_router.post("/payments/checkout")
async def create_checkout_session(request: Request, current_user: dict = Depends(get_current_user)):
    try:
        body = await request.json()
        order_id = body.get("order_id")
        
        if not order_id:
            raise HTTPException(status_code=400, detail="Order ID is required")
        
        # Get order details
        order = await db.orders.find_one({"id": order_id, "retailer_id": current_user["id"]}, {"_id": 0})
        if not order:
            raise HTTPException(status_code=404, detail="Order not found")
        
        # Get frontend origin from request
        origin = body.get("origin") or str(request.base_url).rstrip("/")
        
        # Create checkout session
        host_url = str(request.base_url)
        webhook_url = f"{host_url}api/webhook/stripe"
        stripe_checkout = StripeCheckout(api_key=stripe_api_key, webhook_url=webhook_url)
        
        checkout_request = CheckoutSessionRequest(
            amount=order["total_amount"],
            currency="inr",
            success_url=f"{origin}/payment/success?session_id={{CHECKOUT_SESSION_ID}}",
            cancel_url=f"{origin}/payment/cancel",
            metadata={
                "order_id": order_id,
                "user_id": current_user["id"],
                "user_type": current_user["user_type"]
            }
        )
        
        session = await stripe_checkout.create_checkout_session(checkout_request)
        
        # Store payment transaction
        payment_transaction = PaymentTransaction(
            session_id=session.session_id,
            order_id=order_id,
            user_id=current_user["id"],
            amount=order["total_amount"],
            metadata={
                "order_id": order_id,
                "stripe_session_id": session.session_id
            }
        )
        
        doc = payment_transaction.model_dump()
        doc['created_at'] = doc['created_at'].isoformat()
        doc['updated_at'] = doc['updated_at'].isoformat()
        
        await db.payment_transactions.insert_one(doc)
        
        # Update order with payment session
        await db.orders.update_one(
            {"id": order_id},
            {"$set": {"payment_session_id": session.session_id}}
        )
        
        return {"url": session.url, "session_id": session.session_id}
        
    except Exception as e:
        logging.error(f"Payment creation error: {str(e)}")
        raise HTTPException(status_code=500, detail="Failed to create payment session")

@api_router.get("/payments/status/{session_id}")
async def get_payment_status(session_id: str, current_user: dict = Depends(get_current_user)):
    try:
        # Initialize stripe checkout
        stripe_checkout = StripeCheckout(api_key=stripe_api_key, webhook_url="")
        
        # Get checkout status
        status_response = await stripe_checkout.get_checkout_status(session_id)
        
        # Update payment transaction
        payment_update = {
            "payment_status": "paid" if status_response.payment_status == "paid" else "failed",
            "updated_at": datetime.now(timezone.utc).isoformat()
        }
        
        await db.payment_transactions.update_one(
            {"session_id": session_id},
            {"$set": payment_update}
        )
        
        # If payment successful, update order status
        if status_response.payment_status == "paid":
            await db.orders.update_one(
                {"payment_session_id": session_id},
                {"$set": {"payment_status": "paid", "status": "confirmed"}}
            )
        
        return {
            "status": status_response.status,
            "payment_status": status_response.payment_status,
            "amount": status_response.amount_total,
            "currency": status_response.currency
        }
        
    except Exception as e:
        logging.error(f"Payment status error: {str(e)}")
        raise HTTPException(status_code=500, detail="Failed to get payment status")

@api_router.post("/webhook/stripe")
async def stripe_webhook(request: Request):
    try:
        body = await request.body()
        signature = request.headers.get("stripe-signature")
        
        stripe_checkout = StripeCheckout(api_key=stripe_api_key, webhook_url="")
        webhook_response = await stripe_checkout.handle_webhook(body, signature)
        
        # Process webhook event
        if webhook_response.event_type in ["checkout.session.completed", "payment_intent.succeeded"]:
            # Update payment status
            await db.payment_transactions.update_one(
                {"session_id": webhook_response.session_id},
                {"$set": {
                    "payment_status": "paid",
                    "updated_at": datetime.now(timezone.utc).isoformat()
                }}
            )
            
            # Update order status
            await db.orders.update_one(
                {"payment_session_id": webhook_response.session_id},
                {"$set": {"payment_status": "paid", "status": "confirmed"}}
            )
        
        return {"status": "success"}
        
    except Exception as e:
        logging.error(f"Webhook error: {str(e)}")
        return {"status": "error"}

# Subscription Routes
@api_router.get("/subscription/plans")
async def get_subscription_plans():
    plans = [
        {
            "id": "free",
            "name": "Free",
            "price": 0,
            "duration": "Forever",
            "features": [
                "Basic listing in marketplace",
                "Standard search placement", 
                "Basic messaging",
                "Up to 10 products (distributors)",
                "Email support"
            ],
            "max_products": 10,
            "priority_score": 0,
            "analytics_access": False,
            "bulk_order_tools": False,
            "dedicated_support": False,
            "popular": False,
            "color": "muted"
        },
        {
            "id": "premium",
            "name": "Premium",
            "price": 2999,
            "duration": "per month", 
            "features": [
                "Priority placement in search results",
                "Advanced analytics & insights",
                "Bulk order management tools",
                "Up to 100 products (distributors)",
                "Priority email support",
                "Deal comparison tools",
                "Custom promotional badges"
            ],
            "max_products": 100,
            "priority_score": 50,
            "analytics_access": True,
            "bulk_order_tools": True,
            "dedicated_support": False,
            "popular": True,
            "color": "primary"
        },
        {
            "id": "enterprise",
            "name": "Enterprise", 
            "price": 7999,
            "duration": "per month",
            "features": [
                "Top placement in all searches",
                "Advanced analytics & custom reports",
                "Dedicated account manager",
                "Unlimited products",
                "24/7 phone & chat support",
                "Custom integrations",
                "White-label options",
                "API access for bulk operations"
            ],
            "max_products": None,
            "priority_score": 100,
            "analytics_access": True,
            "bulk_order_tools": True,
            "dedicated_support": True,
            "popular": False,
            "color": "secondary"
        }
    ]
    return plans

@api_router.get("/subscription/current")
async def get_current_subscription(current_user: dict = Depends(get_current_user)):
    # Check if user has active subscription
    subscription = await db.subscriptions.find_one({
        "user_id": current_user["id"],
        "status": "active"
    }, {"_id": 0})
    
    if not subscription:
        return {
            "plan_id": "free",
            "plan_name": "Free",
            "status": "active",
            "expires_at": None,
            "features": ["Basic listing", "Standard search placement"]
        }
    
    return subscription

@api_router.post("/subscription/upgrade")
async def create_subscription_checkout(request: Request, current_user: dict = Depends(get_current_user)):
    try:
        body = await request.json()
        plan_id = body.get("plan_id")
        
        if not plan_id or plan_id == "free":
            raise HTTPException(status_code=400, detail="Invalid plan selected")
        
        # Get plan details
        plans = {
            "premium": {"name": "Premium", "price": 2999},
            "enterprise": {"name": "Enterprise", "price": 7999}
        }
        
        plan = plans.get(plan_id)
        if not plan:
            raise HTTPException(status_code=400, detail="Plan not found")
        
        # Get frontend origin from request
        origin = body.get("origin") or str(request.base_url).rstrip("/")
        
        # Create checkout session for subscription
        host_url = str(request.base_url)
        webhook_url = f"{host_url}api/webhook/stripe"
        stripe_checkout = StripeCheckout(api_key=stripe_api_key, webhook_url=webhook_url)
        
        checkout_request = CheckoutSessionRequest(
            amount=plan["price"],
            currency="inr",
            success_url=f"{origin}/subscription/success?session_id={{CHECKOUT_SESSION_ID}}",
            cancel_url=f"{origin}/subscription/cancel",
            metadata={
                "user_id": current_user["id"],
                "plan_id": plan_id,
                "plan_name": plan["name"],
                "subscription": "true"
            }
        )
        
        session = await stripe_checkout.create_checkout_session(checkout_request)
        
        # Store payment transaction for subscription
        payment_transaction = PaymentTransaction(
            session_id=session.session_id,
            user_id=current_user["id"],
            amount=plan["price"],
            payment_type="subscription",
            metadata={
                "plan_id": plan_id,
                "plan_name": plan["name"],
                "stripe_session_id": session.session_id
            }
        )
        
        doc = payment_transaction.model_dump()
        doc['created_at'] = doc['created_at'].isoformat()
        doc['updated_at'] = doc['updated_at'].isoformat()
        
        await db.payment_transactions.insert_one(doc)
        
        return {"url": session.url, "session_id": session.session_id}
        
    except Exception as e:
        logging.error(f"Subscription checkout error: {str(e)}")
        raise HTTPException(status_code=500, detail="Failed to create subscription checkout")

@api_router.get("/subscription/success/{session_id}")
async def subscription_success(session_id: str, current_user: dict = Depends(get_current_user)):
    try:
        # Get payment details
        payment = await db.payment_transactions.find_one({
            "session_id": session_id,
            "user_id": current_user["id"],
            "payment_type": "subscription"
        }, {"_id": 0})
        
        if not payment:
            raise HTTPException(status_code=404, detail="Payment not found")
        
        if payment["payment_status"] == "paid":
            # Create subscription record
            plan_id = payment["metadata"]["plan_id"]
            subscription = UserSubscription(
                user_id=current_user["id"],
                plan_id=plan_id,
                end_date=datetime.now(timezone.utc) + timedelta(days=30),  # Monthly subscription
                payment_status="paid"
            )
            
            # Cancel any existing subscription
            await db.subscriptions.update_many(
                {"user_id": current_user["id"]},
                {"$set": {"status": "cancelled"}}
            )
            
            # Insert new subscription
            doc = subscription.model_dump()
            doc['start_date'] = doc['start_date'].isoformat()
            doc['end_date'] = doc['end_date'].isoformat()
            doc['created_at'] = doc['created_at'].isoformat()
            
            await db.subscriptions.insert_one(doc)
            
            return {"status": "success", "plan": plan_id, "message": "Subscription activated successfully"}
        
        return {"status": "pending", "message": "Payment is being processed"}
        
    except Exception as e:
        logging.error(f"Subscription success error: {str(e)}")
        raise HTTPException(status_code=500, detail="Failed to process subscription")

# Bulk Offers Routes
@api_router.post("/bulk-offers", response_model=BulkOffer)
async def create_bulk_offer(offer: BulkOffer, current_user: dict = Depends(get_current_user)):
    if current_user["user_type"] != "distributor":
        raise HTTPException(status_code=403, detail="Only distributors can create bulk offers")
    
    offer.distributor_id = current_user["id"]
    
    doc = offer.model_dump()
    doc['valid_until'] = doc['valid_until'].isoformat()
    doc['created_at'] = doc['created_at'].isoformat()
    
    await db.bulk_offers.insert_one(doc)
    return offer

@api_router.get("/bulk-offers/{product_id}")
async def get_bulk_offers(product_id: str):
    offers = await db.bulk_offers.find({
        "product_id": product_id,
        "active": True,
        "valid_until": {"$gte": datetime.now(timezone.utc).isoformat()}
    }, {"_id": 0}).to_list(10)
    
    for offer in offers:
        if isinstance(offer['valid_until'], str):
            offer['valid_until'] = datetime.fromisoformat(offer['valid_until'])
        if isinstance(offer['created_at'], str):
            offer['created_at'] = datetime.fromisoformat(offer['created_at'])
    
    return offers
@api_router.get("/dashboard/stats")
async def get_dashboard_stats(current_user: dict = Depends(get_current_user)):
    if current_user["user_type"] == "retailer":
        # Retailer stats
        total_orders = await db.orders.count_documents({"retailer_id": current_user["id"]})
        pending_orders = await db.orders.count_documents({"retailer_id": current_user["id"], "status": "pending"})
        total_spent = await db.orders.aggregate([
            {"$match": {"retailer_id": current_user["id"], "payment_status": "paid"}},
            {"$group": {"_id": None, "total": {"$sum": "$total_amount"}}}
        ]).to_list(1)
        
        return {
            "total_orders": total_orders,
            "pending_orders": pending_orders,
            "total_spent": total_spent[0]["total"] if total_spent else 0,
            "user_type": "retailer"
        }
    
    else:  # distributor
        total_products = await db.products.count_documents({"distributor_id": current_user["id"], "active": True})
        total_orders = await db.orders.count_documents({"distributor_id": current_user["id"]})
        total_revenue = await db.orders.aggregate([
            {"$match": {"distributor_id": current_user["id"], "payment_status": "paid"}},
            {"$group": {"_id": None, "total": {"$sum": "$total_amount"}}}
        ]).to_list(1)
        
        return {
            "total_products": total_products,
            "total_orders": total_orders,
            "total_revenue": total_revenue[0]["total"] if total_revenue else 0,
            "user_type": "distributor"
        }

# Quick Reorder Feature
@api_router.get("/orders/history")
async def get_order_history(
    limit: int = 10,
    current_user: dict = Depends(get_current_user)
):
    """Get user's order history for quick reorder"""
    if current_user["user_type"] != "retailer":
        raise HTTPException(status_code=403, detail="Only retailers can view order history")
    
    orders = await db.orders.find(
        {"retailer_id": current_user["id"]},
        {"_id": 0}
    ).sort("created_at", -1).limit(limit).to_list(limit)
    
    # Enrich orders with product and distributor details
    enriched_orders = []
    for order in orders:
        # Get distributor info
        distributor = await db.users.find_one(
            {"id": order["distributor_id"]},
            {"_id": 0, "id": 1, "business_name": 1, "name": 1}
        )
        
        # Get product details for each item
        enriched_products = []
        for item in order.get("products", []):
            product = await db.products.find_one(
                {"id": item["product_id"]},
                {"_id": 0, "id": 1, "name": 1, "images": 1, "category": 1, "brand": 1, "price": 1, "active": 1}
            )
            if product:
                enriched_products.append({
                    **item,
                    "product_name": product.get("name", "Unknown Product"),
                    "product_image": product.get("images", [""])[0] if product.get("images") else "",
                    "category": product.get("category", ""),
                    "brand": product.get("brand", ""),
                    "current_price": product.get("price", item["price"]),
                    "is_available": product.get("active", False)
                })
            else:
                enriched_products.append({
                    **item,
                    "product_name": "Product Unavailable",
                    "product_image": "",
                    "is_available": False
                })
        
        # Convert datetime to string for JSON serialization
        created_at = order.get("created_at")
        if isinstance(created_at, datetime):
            created_at = created_at.isoformat()
        
        enriched_orders.append({
            "id": order["id"],
            "distributor": distributor,
            "products": enriched_products,
            "total_amount": order["total_amount"],
            "status": order["status"],
            "payment_status": order["payment_status"],
            "created_at": created_at
        })
    
    return enriched_orders

@api_router.post("/orders/quick-reorder/{order_id}")
async def quick_reorder(
    order_id: str,
    current_user: dict = Depends(get_current_user)
):
    """Create a new order based on a previous order"""
    if current_user["user_type"] != "retailer":
        raise HTTPException(status_code=403, detail="Only retailers can place orders")
    
    # Get original order
    original_order = await db.orders.find_one(
        {"id": order_id, "retailer_id": current_user["id"]},
        {"_id": 0}
    )
    
    if not original_order:
        raise HTTPException(status_code=404, detail="Order not found")
    
    # Verify products are still available and get current prices
    new_products = []
    total_amount = 0
    unavailable_products = []
    
    for item in original_order.get("products", []):
        product = await db.products.find_one(
            {"id": item["product_id"], "active": True},
            {"_id": 0}
        )
        
        if product:
            # Use current price
            item_total = product["price"] * item["quantity"]
            new_products.append({
                "product_id": item["product_id"],
                "quantity": item["quantity"],
                "price": product["price"]
            })
            total_amount += item_total
        else:
            unavailable_products.append(item["product_id"])
    
    if not new_products:
        raise HTTPException(
            status_code=400, 
            detail="None of the products from the original order are available"
        )
    
    # Create new order
    new_order = {
        "id": str(uuid.uuid4()),
        "retailer_id": current_user["id"],
        "distributor_id": original_order["distributor_id"],
        "products": new_products,
        "total_amount": total_amount,
        "status": "pending",
        "payment_status": "pending",
        "created_at": datetime.now(timezone.utc),
        "updated_at": datetime.now(timezone.utc),
        "reorder_from": order_id
    }
    
    await db.orders.insert_one(new_order)
    
    # Get distributor name for response
    distributor = await db.users.find_one(
        {"id": original_order["distributor_id"]},
        {"_id": 0, "business_name": 1}
    )
    
    return {
        "message": "Order placed successfully",
        "order_id": new_order["id"],
        "total_amount": total_amount,
        "items_count": len(new_products),
        "unavailable_products": unavailable_products,
        "distributor_name": distributor.get("business_name", "Unknown") if distributor else "Unknown"
    }

class OrderCreateRequest(BaseModel):
    distributor_id: str
    products: List[Dict[str, Any]]  # [{product_id, quantity}]

@api_router.post("/orders/create")
async def create_order(
    order_data: OrderCreateRequest,
    current_user: dict = Depends(get_current_user)
):
    """Create a new order"""
    if current_user["user_type"] != "retailer":
        raise HTTPException(status_code=403, detail="Only retailers can place orders")
    
    # Verify distributor exists
    distributor = await db.users.find_one(
        {"id": order_data.distributor_id, "user_type": "distributor"},
        {"_id": 0}
    )
    if not distributor:
        raise HTTPException(status_code=404, detail="Distributor not found")
    
    # Calculate total and validate products
    order_products = []
    total_amount = 0
    
    for item in order_data.products:
        product = await db.products.find_one(
            {"id": item["product_id"], "active": True, "distributor_id": order_data.distributor_id},
            {"_id": 0}
        )
        if not product:
            raise HTTPException(
                status_code=400, 
                detail=f"Product {item['product_id']} not found or not available from this distributor"
            )
        
        item_total = product["price"] * item["quantity"]
        order_products.append({
            "product_id": item["product_id"],
            "quantity": item["quantity"],
            "price": product["price"]
        })
        total_amount += item_total
    
    # Create order
    new_order = {
        "id": str(uuid.uuid4()),
        "retailer_id": current_user["id"],
        "distributor_id": order_data.distributor_id,
        "products": order_products,
        "total_amount": total_amount,
        "status": "pending",
        "payment_status": "pending",
        "created_at": datetime.now(timezone.utc),
        "updated_at": datetime.now(timezone.utc)
    }
    
    await db.orders.insert_one(new_order)
    
    return {
        "message": "Order created successfully",
        "order_id": new_order["id"],
        "total_amount": total_amount,
        "items_count": len(order_products)
    }

# Include the router in the main app
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()