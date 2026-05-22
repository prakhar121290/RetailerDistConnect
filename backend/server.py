from fastapi import FastAPI, APIRouter, HTTPException, Depends, status, Request
from fastapi.security import OAuth2PasswordBearer, OAuth2PasswordRequestForm
from fastapi.responses import StreamingResponse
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
from argon2 import PasswordHasher
from argon2.exceptions import VerifyMismatchError
import jwt
from emergentintegrations.payments.stripe.checkout import StripeCheckout, CheckoutSessionResponse, CheckoutStatusResponse, CheckoutSessionRequest
from twilio.rest import Client
import json
from io import BytesIO
from reportlab.lib.pagesizes import A4
from reportlab.lib import colors
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.platypus import SimpleDocTemplate, Table, TableStyle, Paragraph, Spacer, Image
from reportlab.lib.units import inch, cm


ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# Security - using argon2 for password hashing (more secure, no compatibility issues)
ph = PasswordHasher()
JWT_SECRET_KEY = os.environ.get('JWT_SECRET_KEY', 'dev-secret-key-change-in-production')
JWT_ALGORITHM = "HS256"
JWT_EXPIRATION_TIME = timedelta(days=7)
oauth2_scheme = OAuth2PasswordBearer(tokenUrl="/api/auth/token")

# Stripe Integration
stripe_api_key = os.environ.get('STRIPE_API_KEY')

# Twilio Integration (You'll need to set these up)
twilio_account_sid = os.environ.get('TWILIO_ACCOUNT_SID')
twilio_auth_token = os.environ.get('TWILIO_AUTH_TOKEN')
twilio_phone_number = os.environ.get('TWILIO_PHONE_NUMBER')
twilio_client = Client(twilio_account_sid, twilio_auth_token) if twilio_account_sid and twilio_auth_token else None

# SMS Notification Helper
async def send_sms_notification(to_phone: str, message: str) -> bool:
    """Send SMS notification using Twilio"""
    if not twilio_client or not twilio_phone_number:
        logging.warning("Twilio not configured - SMS notification skipped")
        return False
    
    try:
        # Ensure phone number is in E.164 format
        if not to_phone.startswith('+'):
            to_phone = f"+91{to_phone}"  # Default to India
        
        twilio_client.messages.create(
            body=message,
            from_=twilio_phone_number,
            to=to_phone
        )
        logging.info(f"SMS sent to {to_phone}")
        return True
    except Exception as e:
        logging.error(f"Failed to send SMS: {str(e)}")
        return False

# Order Status SMS Templates
ORDER_SMS_TEMPLATES = {
    "pending": "BabyConnect: Your order #{order_id} has been placed! Total: ₹{amount}. We'll notify you when it's confirmed.",
    "confirmed": "BabyConnect: Great news! Your order #{order_id} has been confirmed by {distributor}. Preparing for shipment.",
    "processing": "BabyConnect: Your order #{order_id} is being packed and prepared for dispatch.",
    "shipped": "BabyConnect: Your order #{order_id} has been shipped! Tracking: {tracking}. Expected delivery: {delivery_date}.",
    "out_for_delivery": "BabyConnect: Your order #{order_id} is out for delivery today! Please be available to receive it.",
    "delivered": "BabyConnect: Your order #{order_id} has been delivered! Thank you for shopping with us. Invoice available in app."
}

# Invoice Generation Helper
def generate_invoice_pdf(order: dict, retailer: dict, distributor: dict, products: list) -> BytesIO:
    """Generate a PDF invoice for an order"""
    buffer = BytesIO()
    doc = SimpleDocTemplate(buffer, pagesize=A4, rightMargin=72, leftMargin=72, topMargin=72, bottomMargin=72)
    
    elements = []
    styles = getSampleStyleSheet()
    
    # Custom styles
    title_style = ParagraphStyle('Title', parent=styles['Heading1'], fontSize=24, textColor=colors.HexColor('#3b82f6'))
    subtitle_style = ParagraphStyle('Subtitle', parent=styles['Normal'], fontSize=10, textColor=colors.grey)
    header_style = ParagraphStyle('Header', parent=styles['Heading2'], fontSize=14, textColor=colors.HexColor('#1f2937'))
    
    # Header
    elements.append(Paragraph("BabyConnect", title_style))
    elements.append(Paragraph("B2B Baby Care Marketplace", subtitle_style))
    elements.append(Spacer(1, 20))
    
    # Invoice Title
    elements.append(Paragraph("INVOICE", styles['Heading1']))
    elements.append(Paragraph(f"Invoice #: INV-{order['id'][:8].upper()}", styles['Normal']))
    
    order_date = order.get('created_at')
    if isinstance(order_date, str):
        order_date = datetime.fromisoformat(order_date.replace('Z', '+00:00'))
    date_str = order_date.strftime('%d %B %Y') if order_date else datetime.now().strftime('%d %B %Y')
    elements.append(Paragraph(f"Date: {date_str}", styles['Normal']))
    elements.append(Paragraph(f"Order ID: {order['id']}", styles['Normal']))
    elements.append(Spacer(1, 20))
    
    # Bill To / Ship From
    bill_ship_data = [
        [Paragraph("<b>Bill To:</b>", styles['Normal']), Paragraph("<b>From:</b>", styles['Normal'])],
        [
            Paragraph(f"{retailer.get('business_name', retailer.get('name', 'N/A'))}<br/>"
                     f"{retailer.get('name', '')}<br/>"
                     f"{retailer.get('address', '')}<br/>"
                     f"{retailer.get('city', '')}, {retailer.get('state', '')}<br/>"
                     f"Phone: {retailer.get('phone', 'N/A')}<br/>"
                     f"Email: {retailer.get('email', 'N/A')}", styles['Normal']),
            Paragraph(f"{distributor.get('business_name', distributor.get('name', 'N/A'))}<br/>"
                     f"{distributor.get('name', '')}<br/>"
                     f"{distributor.get('address', '')}<br/>"
                     f"{distributor.get('city', '')}, {distributor.get('state', '')}<br/>"
                     f"Phone: {distributor.get('phone', 'N/A')}<br/>"
                     f"Email: {distributor.get('email', 'N/A')}", styles['Normal'])
        ]
    ]
    bill_ship_table = Table(bill_ship_data, colWidths=[3*inch, 3*inch])
    bill_ship_table.setStyle(TableStyle([
        ('VALIGN', (0, 0), (-1, -1), 'TOP'),
        ('LEFTPADDING', (0, 0), (-1, -1), 0),
    ]))
    elements.append(bill_ship_table)
    elements.append(Spacer(1, 30))
    
    # Products Table
    elements.append(Paragraph("Order Details", header_style))
    elements.append(Spacer(1, 10))
    
    table_data = [['#', 'Product', 'Qty', 'Unit Price', 'Total']]
    for idx, item in enumerate(products, 1):
        table_data.append([
            str(idx),
            item.get('product_name', 'Unknown'),
            str(item.get('quantity', 0)),
            f"₹{item.get('price', 0):,.2f}",
            f"₹{item.get('price', 0) * item.get('quantity', 0):,.2f}"
        ])
    
    # Subtotal and Total
    subtotal = sum(p.get('price', 0) * p.get('quantity', 0) for p in products)
    table_data.append(['', '', '', 'Subtotal:', f"₹{subtotal:,.2f}"])
    table_data.append(['', '', '', 'GST (18%):', f"₹{subtotal * 0.18:,.2f}"])
    table_data.append(['', '', '', 'Total:', f"₹{order.get('total_amount', subtotal * 1.18):,.2f}"])
    
    product_table = Table(table_data, colWidths=[0.5*inch, 2.5*inch, 0.75*inch, 1.25*inch, 1.25*inch])
    product_table.setStyle(TableStyle([
        ('BACKGROUND', (0, 0), (-1, 0), colors.HexColor('#3b82f6')),
        ('TEXTCOLOR', (0, 0), (-1, 0), colors.white),
        ('ALIGN', (0, 0), (-1, -1), 'CENTER'),
        ('ALIGN', (1, 1), (1, -4), 'LEFT'),
        ('FONTNAME', (0, 0), (-1, 0), 'Helvetica-Bold'),
        ('FONTSIZE', (0, 0), (-1, 0), 10),
        ('BOTTOMPADDING', (0, 0), (-1, 0), 12),
        ('BACKGROUND', (0, 1), (-1, -4), colors.white),
        ('TEXTCOLOR', (0, 1), (-1, -1), colors.black),
        ('FONTNAME', (0, -3), (-1, -1), 'Helvetica-Bold'),
        ('GRID', (0, 0), (-1, -4), 1, colors.HexColor('#e5e7eb')),
        ('LINEABOVE', (3, -3), (-1, -3), 1, colors.HexColor('#3b82f6')),
        ('BACKGROUND', (3, -1), (-1, -1), colors.HexColor('#f0f9ff')),
    ]))
    elements.append(product_table)
    elements.append(Spacer(1, 30))
    
    # Payment Status
    payment_status = order.get('payment_status', 'pending').upper()
    payment_color = colors.green if payment_status == 'PAID' else colors.orange
    elements.append(Paragraph(f"<b>Payment Status:</b> <font color='{payment_color}'>{payment_status}</font>", styles['Normal']))
    elements.append(Spacer(1, 20))
    
    # Footer
    footer_style = ParagraphStyle('Footer', parent=styles['Normal'], fontSize=8, textColor=colors.grey, alignment=1)
    elements.append(Spacer(1, 50))
    elements.append(Paragraph("Thank you for your business!", styles['Normal']))
    elements.append(Paragraph("For any queries, contact support@babyconnect.com", footer_style))
    elements.append(Paragraph("This is a computer-generated invoice and does not require a signature.", footer_style))
    
    doc.build(elements)
    buffer.seek(0)
    return buffer

# Create the main app without a prefix
app = FastAPI(title="RetailConnect - Baby Care B2B Marketplace", version="1.0.0")

# Kubernetes/load-balancer health probes (no /api prefix)
@app.get("/health")
@app.head("/health")
async def health_check():
    return {"status": "ok"}

# Create a router with the /api prefix
api_router = APIRouter(prefix="/api")

# Mirror the health check under /api for consistency
@api_router.get("/health")
@api_router.head("/health")
async def api_health_check():
    return {"status": "ok"}


# Helper Functions
def hash_password(password: str) -> str:
    """Hash password using argon2"""
    return ph.hash(password)

def verify_password(plain_password: str, hashed_password: str) -> bool:
    """Verify password using argon2"""
    try:
        ph.verify(hashed_password, plain_password)
        return True
    except VerifyMismatchError:
        return False
    except Exception:
        return False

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

@api_router.get("/products/my-products", response_model=List[Product])
async def get_my_products(current_user: dict = Depends(get_current_user)):
    """Get all products owned by the current distributor"""
    if current_user["user_type"] != "distributor":
        raise HTTPException(status_code=403, detail="Only distributors can view their products")
    
    products = await db.products.find(
        {"distributor_id": current_user["id"]},
        {"_id": 0}
    ).to_list(500)
    
    for product in products:
        if isinstance(product.get('created_at'), str):
            product['created_at'] = datetime.fromisoformat(product['created_at'])
        if isinstance(product.get('updated_at'), str):
            product['updated_at'] = datetime.fromisoformat(product['updated_at'])
    
    return products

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
async def get_distributors(skip: int = 0, limit: int = 20, city: Optional[str] = None, search: Optional[str] = None):
    query = {"user_type": "distributor"}
    if city:
        query["city"] = city
    if search:
        query["$or"] = [
            {"name": {"$regex": search, "$options": "i"}},
            {"business_name": {"$regex": search, "$options": "i"}}
        ]
    
    distributors = await db.users.find(query, {"_id": 0, "password": 0}).skip(skip).limit(limit).to_list(limit)
    
    for distributor in distributors:
        if isinstance(distributor['created_at'], str):
            distributor['created_at'] = datetime.fromisoformat(distributor['created_at'])
    
    return distributors

@api_router.get("/retailers", response_model=List[UserResponse])
async def get_retailers(skip: int = 0, limit: int = 20, city: Optional[str] = None, search: Optional[str] = None):
    query = {"user_type": "retailer"}
    if city:
        query["city"] = city
    if search:
        query["$or"] = [
            {"name": {"$regex": search, "$options": "i"}},
            {"business_name": {"$regex": search, "$options": "i"}}
        ]
    
    retailers = await db.users.find(query, {"_id": 0, "password": 0}).skip(skip).limit(limit).to_list(limit)
    
    for retailer in retailers:
        if isinstance(retailer['created_at'], str):
            retailer['created_at'] = datetime.fromisoformat(retailer['created_at'])
    
    return retailers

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
    shipping_address: Optional[str] = None
    payment_method: Optional[str] = "pending"  # pending, cod, online

@api_router.post("/orders/create")
async def create_order(
    order_data: OrderCreateRequest,
    current_user: dict = Depends(get_current_user)
):
    """Create a new order (COD or pending payment)"""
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
        
        quantity = item.get("quantity", 1)
        item_total = product["price"] * quantity
        order_products.append({
            "product_id": item["product_id"],
            "quantity": quantity,
            "price": product["price"],
            "name": product.get("name", "Unknown Product")
        })
        total_amount += item_total
    
    # Add GST
    gst_amount = total_amount * 0.18
    total_with_gst = total_amount + gst_amount
    
    # Determine payment status based on method
    payment_method = order_data.payment_method or "pending"
    payment_status = "cod_pending" if payment_method == "cod" else "pending"
    order_status = "confirmed" if payment_method == "cod" else "pending"
    
    # Create order
    order_id = str(uuid.uuid4())
    new_order = {
        "id": order_id,
        "retailer_id": current_user["id"],
        "distributor_id": order_data.distributor_id,
        "products": order_products,
        "subtotal": total_amount,
        "gst_amount": gst_amount,
        "total_amount": total_with_gst,
        "status": order_status,
        "payment_status": payment_status,
        "payment_method": payment_method,
        "shipping_address": order_data.shipping_address or current_user.get("address", ""),
        "created_at": datetime.now(timezone.utc),
        "updated_at": datetime.now(timezone.utc),
        "status_history": [{
            "status": order_status,
            "timestamp": datetime.now(timezone.utc),
            "note": "Order placed with COD" if payment_method == "cod" else "Order created, awaiting payment",
            "location": current_user.get("city", "")
        }]
    }
    
    await db.orders.insert_one(new_order)
    
    return {
        "message": "Order created successfully",
        "id": order_id,
        "order_id": order_id,
        "total_amount": total_with_gst,
        "items_count": len(order_products),
        "payment_method": payment_method,
        "status": order_status
    }

# ==================== WISHLIST ENDPOINTS ====================

@api_router.get("/wishlist")
async def get_wishlist(current_user: dict = Depends(get_current_user)):
    """Get user's wishlist with product details"""
    wishlist_items = await db.wishlist.find(
        {"user_id": current_user["id"]},
        {"_id": 0}
    ).to_list(100)
    
    # Enrich with product details
    enriched_items = []
    for item in wishlist_items:
        product = await db.products.find_one(
            {"id": item["product_id"]},
            {"_id": 0}
        )
        if product:
            # Get distributor info
            distributor = await db.users.find_one(
                {"id": product["distributor_id"]},
                {"_id": 0, "business_name": 1, "rating": 1}
            )
            
            enriched_items.append({
                "id": item["id"],
                "added_at": item["added_at"].isoformat() if isinstance(item["added_at"], datetime) else item["added_at"],
                "product": {
                    "id": product["id"],
                    "name": product["name"],
                    "price": product["price"],
                    "images": product.get("images", []),
                    "category": product.get("category", ""),
                    "brand": product.get("brand", ""),
                    "unit": product.get("unit", "piece"),
                    "stock_quantity": product.get("stock_quantity", 0),
                    "active": product.get("active", True),
                    "distributor_name": distributor.get("business_name", "Unknown") if distributor else "Unknown"
                }
            })
    
    return enriched_items

@api_router.post("/wishlist/{product_id}")
async def add_to_wishlist(
    product_id: str,
    current_user: dict = Depends(get_current_user)
):
    """Add a product to wishlist"""
    # Check if product exists
    product = await db.products.find_one({"id": product_id}, {"_id": 0})
    if not product:
        raise HTTPException(status_code=404, detail="Product not found")
    
    # Check if already in wishlist
    existing = await db.wishlist.find_one({
        "user_id": current_user["id"],
        "product_id": product_id
    })
    
    if existing:
        return {"message": "Product already in wishlist", "id": existing["id"]}
    
    # Add to wishlist
    wishlist_item = {
        "id": str(uuid.uuid4()),
        "user_id": current_user["id"],
        "product_id": product_id,
        "added_at": datetime.now(timezone.utc)
    }
    
    await db.wishlist.insert_one(wishlist_item)
    
    return {
        "message": "Added to wishlist",
        "id": wishlist_item["id"],
        "product_name": product["name"]
    }

@api_router.delete("/wishlist/{product_id}")
async def remove_from_wishlist(
    product_id: str,
    current_user: dict = Depends(get_current_user)
):
    """Remove a product from wishlist"""
    result = await db.wishlist.delete_one({
        "user_id": current_user["id"],
        "product_id": product_id
    })
    
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Product not in wishlist")
    
    return {"message": "Removed from wishlist"}

@api_router.get("/wishlist/check/{product_id}")
async def check_wishlist(
    product_id: str,
    current_user: dict = Depends(get_current_user)
):
    """Check if product is in wishlist"""
    exists = await db.wishlist.find_one({
        "user_id": current_user["id"],
        "product_id": product_id
    })
    
    return {"in_wishlist": exists is not None}

# ==================== PRODUCT REVIEWS ENDPOINTS ====================

@api_router.get("/products/{product_id}/reviews")
async def get_product_reviews(product_id: str):
    """Get all reviews for a product"""
    reviews = await db.product_reviews.find(
        {"product_id": product_id},
        {"_id": 0}
    ).sort("created_at", -1).to_list(100)
    
    # Enrich with reviewer info
    enriched_reviews = []
    for review in reviews:
        reviewer = await db.users.find_one(
            {"id": review["user_id"]},
            {"_id": 0, "name": 1, "business_name": 1, "profile_image": 1}
        )
        
        enriched_reviews.append({
            **review,
            "created_at": review["created_at"].isoformat() if isinstance(review["created_at"], datetime) else review["created_at"],
            "reviewer_name": reviewer.get("name", "Anonymous") if reviewer else "Anonymous",
            "reviewer_business": reviewer.get("business_name", "") if reviewer else "",
            "reviewer_image": reviewer.get("profile_image", "") if reviewer else ""
        })
    
    # Calculate stats
    if reviews:
        avg_rating = sum(r["rating"] for r in reviews) / len(reviews)
        rating_counts = {i: sum(1 for r in reviews if r["rating"] == i) for i in range(1, 6)}
    else:
        avg_rating = 0
        rating_counts = {i: 0 for i in range(1, 6)}
    
    return {
        "reviews": enriched_reviews,
        "total_reviews": len(reviews),
        "average_rating": round(avg_rating, 1),
        "rating_distribution": rating_counts
    }

@api_router.post("/products/{product_id}/reviews")
async def create_product_review(
    product_id: str,
    review_data: ProductReviewCreate,
    current_user: dict = Depends(get_current_user)
):
    """Create a review for a product"""
    # Validate product exists
    product = await db.products.find_one({"id": product_id}, {"_id": 0})
    if not product:
        raise HTTPException(status_code=404, detail="Product not found")
    
    # Validate rating
    if not 1 <= review_data.rating <= 5:
        raise HTTPException(status_code=400, detail="Rating must be between 1 and 5")
    
    # Check if user already reviewed this product
    existing = await db.product_reviews.find_one({
        "product_id": product_id,
        "user_id": current_user["id"]
    })
    
    if existing:
        raise HTTPException(status_code=400, detail="You have already reviewed this product")
    
    # Check if user has purchased this product (for verified purchase badge)
    has_purchased = await db.orders.find_one({
        "retailer_id": current_user["id"],
        "products.product_id": product_id,
        "status": "delivered"
    })
    
    # Create review
    review = {
        "id": str(uuid.uuid4()),
        "product_id": product_id,
        "user_id": current_user["id"],
        "rating": review_data.rating,
        "title": review_data.title,
        "comment": review_data.comment,
        "verified_purchase": has_purchased is not None,
        "helpful_count": 0,
        "created_at": datetime.now(timezone.utc)
    }
    
    await db.product_reviews.insert_one(review)
    
    # Update product's average rating
    all_reviews = await db.product_reviews.find(
        {"product_id": product_id},
        {"rating": 1}
    ).to_list(1000)
    
    if all_reviews:
        avg_rating = sum(r["rating"] for r in all_reviews) / len(all_reviews)
        await db.products.update_one(
            {"id": product_id},
            {"$set": {"average_rating": round(avg_rating, 1), "total_reviews": len(all_reviews)}}
        )
    
    return {
        "message": "Review submitted successfully",
        "review_id": review["id"],
        "verified_purchase": review["verified_purchase"]
    }

@api_router.post("/reviews/{review_id}/helpful")
async def mark_review_helpful(
    review_id: str,
    current_user: dict = Depends(get_current_user)
):
    """Mark a review as helpful"""
    result = await db.product_reviews.update_one(
        {"id": review_id},
        {"$inc": {"helpful_count": 1}}
    )
    
    if result.modified_count == 0:
        raise HTTPException(status_code=404, detail="Review not found")
    
    return {"message": "Marked as helpful"}

# ==================== ORDER TRACKING ENDPOINTS ====================

@api_router.get("/orders/{order_id}/tracking")
async def get_order_tracking(
    order_id: str,
    current_user: dict = Depends(get_current_user)
):
    """Get detailed order tracking information"""
    # Find order (check both retailer and distributor access)
    order = await db.orders.find_one(
        {
            "id": order_id,
            "$or": [
                {"retailer_id": current_user["id"]},
                {"distributor_id": current_user["id"]}
            ]
        },
        {"_id": 0}
    )
    
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")
    
    # Get product details
    enriched_products = []
    for item in order.get("products", []):
        product = await db.products.find_one(
            {"id": item["product_id"]},
            {"_id": 0, "name": 1, "images": 1, "brand": 1}
        )
        enriched_products.append({
            **item,
            "product_name": product.get("name", "Unknown") if product else "Unknown",
            "product_image": product.get("images", [""])[0] if product and product.get("images") else "",
            "brand": product.get("brand", "") if product else ""
        })
    
    # Get retailer and distributor info
    retailer = await db.users.find_one(
        {"id": order["retailer_id"]},
        {"_id": 0, "name": 1, "business_name": 1, "phone": 1, "address": 1, "city": 1}
    )
    
    distributor = await db.users.find_one(
        {"id": order["distributor_id"]},
        {"_id": 0, "name": 1, "business_name": 1, "phone": 1, "address": 1, "city": 1}
    )
    
    # Format status history
    status_history = order.get("status_history", [])
    if not status_history:
        # Create initial status if none exists
        status_history = [{
            "status": "pending",
            "timestamp": order["created_at"].isoformat() if isinstance(order["created_at"], datetime) else order["created_at"],
            "note": "Order placed",
            "location": retailer.get("city", "") if retailer else ""
        }]
    else:
        # Convert timestamps to strings
        for entry in status_history:
            if isinstance(entry.get("timestamp"), datetime):
                entry["timestamp"] = entry["timestamp"].isoformat()
    
    return {
        "order_id": order["id"],
        "status": order["status"],
        "payment_status": order["payment_status"],
        "total_amount": order["total_amount"],
        "tracking_number": order.get("tracking_number"),
        "estimated_delivery": order.get("estimated_delivery").isoformat() if order.get("estimated_delivery") and isinstance(order.get("estimated_delivery"), datetime) else order.get("estimated_delivery"),
        "created_at": order["created_at"].isoformat() if isinstance(order["created_at"], datetime) else order["created_at"],
        "updated_at": order["updated_at"].isoformat() if isinstance(order["updated_at"], datetime) else order["updated_at"],
        "products": enriched_products,
        "retailer": retailer,
        "distributor": distributor,
        "status_history": status_history,
        "shipping_address": order.get("shipping_address") or (f"{retailer.get('address', '')}, {retailer.get('city', '')}" if retailer else "")
    }

@api_router.get("/orders/active")
async def get_active_orders(current_user: dict = Depends(get_current_user)):
    """Get all active orders for tracking"""
    query_field = "retailer_id" if current_user["user_type"] == "retailer" else "distributor_id"
    
    orders = await db.orders.find(
        {
            query_field: current_user["id"],
            "status": {"$nin": ["delivered", "cancelled"]}
        },
        {"_id": 0}
    ).sort("created_at", -1).to_list(50)
    
    enriched_orders = []
    for order in orders:
        # Get first product image for preview
        first_product = order.get("products", [{}])[0] if order.get("products") else {}
        product = await db.products.find_one(
            {"id": first_product.get("product_id", "")},
            {"_id": 0, "name": 1, "images": 1}
        ) if first_product.get("product_id") else None
        
        # Get counterparty info
        counterparty_id = order["distributor_id"] if current_user["user_type"] == "retailer" else order["retailer_id"]
        counterparty = await db.users.find_one(
            {"id": counterparty_id},
            {"_id": 0, "business_name": 1}
        )
        
        enriched_orders.append({
            "id": order["id"],
            "status": order["status"],
            "payment_status": order["payment_status"],
            "total_amount": order["total_amount"],
            "items_count": len(order.get("products", [])),
            "created_at": order["created_at"].isoformat() if isinstance(order["created_at"], datetime) else order["created_at"],
            "tracking_number": order.get("tracking_number"),
            "estimated_delivery": order.get("estimated_delivery").isoformat() if order.get("estimated_delivery") and isinstance(order.get("estimated_delivery"), datetime) else order.get("estimated_delivery"),
            "preview_image": product.get("images", [""])[0] if product and product.get("images") else "",
            "preview_name": product.get("name", "Multiple Products") if product else "Multiple Products",
            "counterparty_name": counterparty.get("business_name", "Unknown") if counterparty else "Unknown"
        })
    
    return enriched_orders

class OrderStatusUpdateRequest(BaseModel):
    status: str
    note: Optional[str] = None
    location: Optional[str] = None
    tracking_number: Optional[str] = None
    estimated_delivery: Optional[str] = None

@api_router.put("/orders/{order_id}/status")
async def update_order_status(
    order_id: str,
    status_update: OrderStatusUpdateRequest,
    current_user: dict = Depends(get_current_user)
):
    """Update order status (distributors only) and send SMS notification"""
    if current_user["user_type"] != "distributor":
        raise HTTPException(status_code=403, detail="Only distributors can update order status")
    
    # Validate status
    valid_statuses = ["pending", "confirmed", "processing", "shipped", "out_for_delivery", "delivered", "cancelled"]
    if status_update.status not in valid_statuses:
        raise HTTPException(status_code=400, detail=f"Invalid status. Must be one of: {', '.join(valid_statuses)}")
    
    # Find order
    order = await db.orders.find_one(
        {"id": order_id, "distributor_id": current_user["id"]},
        {"_id": 0}
    )
    
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")
    
    # Create status history entry
    status_entry = {
        "status": status_update.status,
        "timestamp": datetime.now(timezone.utc),
        "note": status_update.note or f"Order {status_update.status}",
        "location": status_update.location
    }
    
    # Build update dict
    update_dict = {
        "status": status_update.status,
        "updated_at": datetime.now(timezone.utc)
    }
    
    if status_update.tracking_number:
        update_dict["tracking_number"] = status_update.tracking_number
    
    if status_update.estimated_delivery:
        try:
            update_dict["estimated_delivery"] = datetime.fromisoformat(status_update.estimated_delivery.replace('Z', '+00:00'))
        except ValueError:
            pass
    
    # Update order
    await db.orders.update_one(
        {"id": order_id},
        {
            "$set": update_dict,
            "$push": {"status_history": status_entry}
        }
    )
    
    # Get retailer for notification
    retailer = await db.users.find_one(
        {"id": order["retailer_id"]},
        {"_id": 0, "name": 1, "email": 1, "phone": 1, "business_name": 1}
    )
    
    # Get distributor name
    distributor = await db.users.find_one(
        {"id": current_user["id"]},
        {"_id": 0, "business_name": 1}
    )
    
    # Send SMS notification
    sms_sent = False
    if retailer and retailer.get("phone"):
        template = ORDER_SMS_TEMPLATES.get(status_update.status)
        if template:
            # Format delivery date if available
            delivery_date = ""
            if status_update.estimated_delivery:
                try:
                    dt = datetime.fromisoformat(status_update.estimated_delivery.replace('Z', '+00:00'))
                    delivery_date = dt.strftime('%d %b')
                except ValueError:
                    delivery_date = "soon"
            
            message = template.format(
                order_id=order_id[:8].upper(),
                amount=f"{order['total_amount']:,.0f}",
                distributor=distributor.get("business_name", "the seller") if distributor else "the seller",
                tracking=status_update.tracking_number or order.get("tracking_number", "N/A"),
                delivery_date=delivery_date or "soon"
            )
            sms_sent = await send_sms_notification(retailer["phone"], message)
    
    return {
        "message": f"Order status updated to {status_update.status}",
        "order_id": order_id,
        "new_status": status_update.status,
        "retailer_notified": retailer.get("email") if retailer else None,
        "sms_sent": sms_sent
    }

# ==================== ORDER PAYMENT ENDPOINTS ====================

class OrderCheckoutRequest(BaseModel):
    distributor_id: str
    products: List[Dict[str, Any]]  # [{product_id, quantity}]
    shipping_address: Optional[str] = None

@api_router.post("/orders/checkout")
async def create_order_checkout(
    checkout_data: OrderCheckoutRequest,
    request: Request,
    current_user: dict = Depends(get_current_user)
):
    """Create order and Stripe checkout session for payment"""
    if current_user["user_type"] != "retailer":
        raise HTTPException(status_code=403, detail="Only retailers can place orders")
    
    # Verify distributor exists
    distributor = await db.users.find_one(
        {"id": checkout_data.distributor_id, "user_type": "distributor"},
        {"_id": 0}
    )
    if not distributor:
        raise HTTPException(status_code=404, detail="Distributor not found")
    
    # Calculate total and validate products
    order_products = []
    line_items = []
    total_amount = 0
    
    for item in checkout_data.products:
        product = await db.products.find_one(
            {"id": item["product_id"], "active": True, "distributor_id": checkout_data.distributor_id},
            {"_id": 0}
        )
        if not product:
            raise HTTPException(
                status_code=400, 
                detail=f"Product {item['product_id']} not found or not available from this distributor"
            )
        
        quantity = item.get("quantity", 1)
        item_total = product["price"] * quantity
        order_products.append({
            "product_id": item["product_id"],
            "quantity": quantity,
            "price": product["price"],
            "name": product["name"]
        })
        total_amount += item_total
        
        # Add line item for Stripe
        line_items.append({
            "name": product["name"],
            "quantity": quantity,
            "unit_amount": int(product["price"] * 100)  # Stripe expects amount in paise
        })
    
    # Add GST
    gst_amount = total_amount * 0.18
    total_with_gst = total_amount + gst_amount
    
    # Create pending order
    order_id = str(uuid.uuid4())
    new_order = {
        "id": order_id,
        "retailer_id": current_user["id"],
        "distributor_id": checkout_data.distributor_id,
        "products": order_products,
        "subtotal": total_amount,
        "gst_amount": gst_amount,
        "total_amount": total_with_gst,
        "status": "pending",
        "payment_status": "pending",
        "shipping_address": checkout_data.shipping_address or current_user.get("address", ""),
        "created_at": datetime.now(timezone.utc),
        "updated_at": datetime.now(timezone.utc),
        "status_history": [{
            "status": "pending",
            "timestamp": datetime.now(timezone.utc),
            "note": "Order created, awaiting payment",
            "location": current_user.get("city", "")
        }]
    }
    
    await db.orders.insert_one(new_order)
    
    # Create Stripe checkout session
    try:
        # Get origin from request headers dynamically (works across all environments)
        origin = request.headers.get('origin')
        if not origin:
            referer = request.headers.get('referer', '')
            if referer:
                # Extract origin from referer (e.g., https://example.com/page -> https://example.com)
                from urllib.parse import urlparse
                parsed = urlparse(referer)
                origin = f"{parsed.scheme}://{parsed.netloc}"
        if not origin:
            # Fallback to HOST_URL environment variable
            origin = os.environ.get('HOST_URL', 'http://localhost:3000')
        
        # Ensure no trailing slash
        origin = origin.rstrip('/')
        
        webhook_url = f"{origin}/api/webhook/stripe"
        stripe_checkout = StripeCheckout(api_key=stripe_api_key, webhook_url=webhook_url)
        
        # Use amount instead of line_items for simpler checkout
        checkout_request = CheckoutSessionRequest(
            amount=int(total_with_gst),  # Amount in INR
            currency="inr",
            success_url=f"{origin}/orders/payment/success?order_id={order_id}",
            cancel_url=f"{origin}/orders/payment/cancel?order_id={order_id}",
            metadata={"order_id": order_id, "type": "product_order"}
        )
        
        session = await stripe_checkout.create_checkout_session(checkout_request)
        
        # Update order with stripe session id
        await db.orders.update_one(
            {"id": order_id},
            {"$set": {"stripe_session_id": session.session_id}}
        )
        
        return {
            "order_id": order_id,
            "checkout_url": session.url,
            "stripe_session_id": session.session_id,
            "total_amount": total_with_gst,
            "items_count": len(order_products)
        }
    
    except Exception as e:
        # Delete order if checkout creation fails
        await db.orders.delete_one({"id": order_id})
        raise HTTPException(status_code=500, detail=f"Failed to create checkout session: {str(e)}")

@api_router.get("/orders/{order_id}/payment-status")
async def get_order_payment_status(
    order_id: str,
    current_user: dict = Depends(get_current_user)
):
    """Get payment status for an order"""
    order = await db.orders.find_one(
        {
            "id": order_id,
            "$or": [
                {"retailer_id": current_user["id"]},
                {"distributor_id": current_user["id"]}
            ]
        },
        {"_id": 0}
    )
    
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")
    
    # If there's a Stripe session, check its status
    if order.get("stripe_session_id"):
        try:
            stripe_checkout = StripeCheckout(api_key=stripe_api_key, webhook_url="")
            status_response = await stripe_checkout.get_checkout_status(order["stripe_session_id"])
            
            # Update order if payment completed
            if status_response.payment_status == "paid" and order["payment_status"] != "paid":
                await db.orders.update_one(
                    {"id": order_id},
                    {
                        "$set": {
                            "payment_status": "paid",
                            "status": "confirmed",
                            "updated_at": datetime.now(timezone.utc)
                        },
                        "$push": {
                            "status_history": {
                                "status": "confirmed",
                                "timestamp": datetime.now(timezone.utc),
                                "note": "Payment received, order confirmed"
                            }
                        }
                    }
                )
                
                # Send SMS notification for payment confirmation
                retailer = await db.users.find_one(
                    {"id": order["retailer_id"]},
                    {"_id": 0, "phone": 1}
                )
                if retailer and retailer.get("phone"):
                    message = f"BabyConnect: Payment received! Your order #{order_id[:8].upper()} (₹{order['total_amount']:,.0f}) is now confirmed."
                    await send_sms_notification(retailer["phone"], message)
                
                return {
                    "order_id": order_id,
                    "payment_status": "paid",
                    "order_status": "confirmed"
                }
            
            return {
                "order_id": order_id,
                "payment_status": status_response.payment_status,
                "order_status": order["status"]
            }
        except Exception as e:
            logging.error(f"Error checking payment status: {e}")
    
    return {
        "order_id": order_id,
        "payment_status": order.get("payment_status", "pending"),
        "order_status": order["status"]
    }

# ==================== INVOICE ENDPOINTS ====================

@api_router.get("/orders/{order_id}/invoice")
async def download_invoice(
    order_id: str,
    current_user: dict = Depends(get_current_user)
):
    """Download invoice PDF for a completed/paid order"""
    # Find order
    order = await db.orders.find_one(
        {
            "id": order_id,
            "$or": [
                {"retailer_id": current_user["id"]},
                {"distributor_id": current_user["id"]}
            ]
        },
        {"_id": 0}
    )
    
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")
    
    # Get retailer details
    retailer = await db.users.find_one(
        {"id": order["retailer_id"]},
        {"_id": 0}
    )
    
    # Get distributor details
    distributor = await db.users.find_one(
        {"id": order["distributor_id"]},
        {"_id": 0}
    )
    
    # Get product details
    enriched_products = []
    for item in order.get("products", []):
        product = await db.products.find_one(
            {"id": item["product_id"]},
            {"_id": 0, "name": 1, "brand": 1}
        )
        enriched_products.append({
            **item,
            "product_name": item.get("name") or (product.get("name", "Unknown") if product else "Unknown"),
            "brand": product.get("brand", "") if product else ""
        })
    
    # Generate PDF
    try:
        pdf_buffer = generate_invoice_pdf(order, retailer or {}, distributor or {}, enriched_products)
        
        return StreamingResponse(
            pdf_buffer,
            media_type="application/pdf",
            headers={
                "Content-Disposition": f"attachment; filename=invoice-{order_id[:8].upper()}.pdf"
            }
        )
    except Exception as e:
        logging.error(f"Error generating invoice: {e}")
        raise HTTPException(status_code=500, detail="Failed to generate invoice")

@api_router.get("/orders/{order_id}/invoice/preview")
async def preview_invoice(
    order_id: str,
    current_user: dict = Depends(get_current_user)
):
    """Get invoice data for preview (without PDF download)"""
    # Find order
    order = await db.orders.find_one(
        {
            "id": order_id,
            "$or": [
                {"retailer_id": current_user["id"]},
                {"distributor_id": current_user["id"]}
            ]
        },
        {"_id": 0}
    )
    
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")
    
    # Get retailer details
    retailer = await db.users.find_one(
        {"id": order["retailer_id"]},
        {"_id": 0, "name": 1, "business_name": 1, "email": 1, "phone": 1, "address": 1, "city": 1, "state": 1}
    )
    
    # Get distributor details
    distributor = await db.users.find_one(
        {"id": order["distributor_id"]},
        {"_id": 0, "name": 1, "business_name": 1, "email": 1, "phone": 1, "address": 1, "city": 1, "state": 1}
    )
    
    # Get product details
    enriched_products = []
    for item in order.get("products", []):
        product = await db.products.find_one(
            {"id": item["product_id"]},
            {"_id": 0, "name": 1, "brand": 1}
        )
        enriched_products.append({
            "product_id": item["product_id"],
            "product_name": item.get("name") or (product.get("name", "Unknown") if product else "Unknown"),
            "brand": product.get("brand", "") if product else "",
            "quantity": item.get("quantity", 0),
            "price": item.get("price", 0),
            "total": item.get("price", 0) * item.get("quantity", 0)
        })
    
    # Calculate totals
    subtotal = sum(p["total"] for p in enriched_products)
    gst = order.get("gst_amount", subtotal * 0.18)
    
    return {
        "invoice_number": f"INV-{order_id[:8].upper()}",
        "order_id": order_id,
        "date": order["created_at"].isoformat() if isinstance(order["created_at"], datetime) else order["created_at"],
        "retailer": retailer,
        "distributor": distributor,
        "products": enriched_products,
        "subtotal": subtotal,
        "gst": gst,
        "total": order.get("total_amount", subtotal + gst),
        "payment_status": order.get("payment_status", "pending"),
        "order_status": order.get("status", "pending")
    }

# ==================== SMS NOTIFICATION SETTINGS ====================

class SMSPreferenceUpdate(BaseModel):
    sms_notifications: bool

@api_router.put("/user/sms-preferences")
async def update_sms_preferences(
    preferences: SMSPreferenceUpdate,
    current_user: dict = Depends(get_current_user)
):
    """Update user's SMS notification preferences"""
    await db.users.update_one(
        {"id": current_user["id"]},
        {"$set": {"sms_notifications": preferences.sms_notifications}}
    )
    
    return {
        "message": "SMS preferences updated",
        "sms_notifications": preferences.sms_notifications
    }

@api_router.post("/test/send-sms")
async def test_sms(
    phone: str,
    message: str,
    current_user: dict = Depends(get_current_user)
):
    """Test endpoint to send SMS (for testing purposes)"""
    if not twilio_client:
        return {"error": "Twilio not configured", "sms_sent": False}
    
    sent = await send_sms_notification(phone, message)
    return {"sms_sent": sent, "phone": phone}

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

@app.on_event("startup")
async def startup_seed_demo():
    """Idempotently seed demo users + products so the deployed app
    always has working test credentials. Safe in production — only upserts."""
    from seed_demo import seed_demo_data
    await seed_demo_data(db)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()