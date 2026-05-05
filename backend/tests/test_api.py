"""
Backend API Tests for BabyConnect B2B Marketplace
Tests: Authentication, Products, Distributors, Subscription, Dashboard
"""
import pytest
import requests
import os

BASE_URL = os.environ.get('REACT_APP_BACKEND_URL', 'https://distributor-test.preview.emergentagent.com')

# Test credentials
TEST_RETAILER = {"email": "vinay@babywonderland.com", "password": "password123"}
TEST_DISTRIBUTOR = {"email": "rajesh@abcdistributors.com", "password": "password123"}


class TestHealthCheck:
    """Basic health check tests"""
    
    def test_products_endpoint_accessible(self):
        """Test that products endpoint is accessible"""
        response = requests.get(f"{BASE_URL}/api/products")
        assert response.status_code == 200
        data = response.json()
        assert isinstance(data, list)
        print(f"✅ Products endpoint returned {len(data)} products")
    
    def test_distributors_endpoint_accessible(self):
        """Test that distributors endpoint is accessible"""
        response = requests.get(f"{BASE_URL}/api/distributors")
        assert response.status_code == 200
        data = response.json()
        assert isinstance(data, list)
        print(f"✅ Distributors endpoint returned {len(data)} distributors")


class TestAuthentication:
    """Authentication endpoint tests"""
    
    def test_login_retailer_success(self):
        """Test retailer login with valid credentials"""
        response = requests.post(f"{BASE_URL}/api/auth/login", json=TEST_RETAILER)
        assert response.status_code == 200
        
        data = response.json()
        assert "access_token" in data
        assert "user" in data
        assert data["user"]["email"] == TEST_RETAILER["email"]
        assert data["user"]["user_type"] == "retailer"
        print(f"✅ Retailer login successful: {data['user']['name']}")
    
    def test_login_distributor_success(self):
        """Test distributor login with valid credentials"""
        response = requests.post(f"{BASE_URL}/api/auth/login", json=TEST_DISTRIBUTOR)
        assert response.status_code == 200
        
        data = response.json()
        assert "access_token" in data
        assert "user" in data
        assert data["user"]["email"] == TEST_DISTRIBUTOR["email"]
        assert data["user"]["user_type"] == "distributor"
        print(f"✅ Distributor login successful: {data['user']['name']}")
    
    def test_login_invalid_credentials(self):
        """Test login with invalid credentials"""
        response = requests.post(f"{BASE_URL}/api/auth/login", json={
            "email": "invalid@test.com",
            "password": "wrongpassword"
        })
        assert response.status_code == 401
        print("✅ Invalid credentials correctly rejected")
    
    def test_auth_me_with_valid_token(self):
        """Test /auth/me endpoint with valid token"""
        # First login to get token
        login_response = requests.post(f"{BASE_URL}/api/auth/login", json=TEST_RETAILER)
        token = login_response.json()["access_token"]
        
        # Test /auth/me
        response = requests.get(
            f"{BASE_URL}/api/auth/me",
            headers={"Authorization": f"Bearer {token}"}
        )
        assert response.status_code == 200
        
        data = response.json()
        assert data["email"] == TEST_RETAILER["email"]
        print(f"✅ Auth/me returned user: {data['name']}")
    
    def test_auth_me_without_token(self):
        """Test /auth/me endpoint without token"""
        response = requests.get(f"{BASE_URL}/api/auth/me")
        assert response.status_code in [401, 403]
        print("✅ Auth/me correctly requires authentication")


class TestProducts:
    """Product endpoint tests"""
    
    def test_get_products_list(self):
        """Test getting products list"""
        response = requests.get(f"{BASE_URL}/api/products")
        assert response.status_code == 200
        
        data = response.json()
        assert isinstance(data, list)
        assert len(data) > 0
        
        # Verify product structure
        product = data[0]
        assert "id" in product
        assert "name" in product
        assert "price" in product
        assert "category" in product
        print(f"✅ Products list returned {len(data)} products")
    
    def test_get_products_with_category_filter(self):
        """Test products filtering by category"""
        response = requests.get(f"{BASE_URL}/api/products", params={"category": "Baby Food"})
        assert response.status_code == 200
        
        data = response.json()
        # All returned products should be in Baby Food category
        for product in data:
            assert product["category"] == "Baby Food"
        print(f"✅ Category filter returned {len(data)} Baby Food products")
    
    def test_get_enhanced_products(self):
        """Test enhanced products endpoint with subscription priority"""
        response = requests.get(f"{BASE_URL}/api/products/enhanced")
        assert response.status_code == 200
        
        data = response.json()
        assert isinstance(data, list)
        assert len(data) > 0
        
        # Verify enhanced product structure
        product = data[0]
        assert "priority_score" in product
        assert "subscription_plan" in product
        assert "is_premium" in product
        assert "distributor_name" in product
        print(f"✅ Enhanced products returned {len(data)} products with subscription info")
    
    def test_enhanced_products_sorting_by_price(self):
        """Test enhanced products sorting by price"""
        response = requests.get(f"{BASE_URL}/api/products/enhanced", params={"sort_by": "price_low"})
        assert response.status_code == 200
        
        data = response.json()
        # Verify prices are in ascending order
        prices = [p["price"] for p in data]
        assert prices == sorted(prices)
        print("✅ Products correctly sorted by price (low to high)")
    
    def test_enhanced_products_search(self):
        """Test enhanced products search functionality"""
        response = requests.get(f"{BASE_URL}/api/products/enhanced", params={"search": "baby"})
        assert response.status_code == 200
        
        data = response.json()
        assert isinstance(data, list)
        print(f"✅ Search for 'baby' returned {len(data)} products")
    
    def test_get_single_product(self):
        """Test getting a single product by ID"""
        # First get a product ID
        products_response = requests.get(f"{BASE_URL}/api/products")
        products = products_response.json()
        product_id = products[0]["id"]
        
        # Get single product
        response = requests.get(f"{BASE_URL}/api/products/{product_id}")
        assert response.status_code == 200
        
        data = response.json()
        assert data["id"] == product_id
        print(f"✅ Single product retrieved: {data['name']}")


class TestDistributors:
    """Distributor endpoint tests"""
    
    def test_get_distributors_list(self):
        """Test getting distributors list"""
        response = requests.get(f"{BASE_URL}/api/distributors")
        assert response.status_code == 200
        
        data = response.json()
        assert isinstance(data, list)
        assert len(data) > 0
        
        # Verify distributor structure
        distributor = data[0]
        assert "id" in distributor
        assert "name" in distributor
        assert "business_name" in distributor
        assert "city" in distributor
        assert distributor["user_type"] == "distributor"
        print(f"✅ Distributors list returned {len(data)} distributors")
    
    def test_get_distributors_by_city(self):
        """Test filtering distributors by city"""
        response = requests.get(f"{BASE_URL}/api/distributors", params={"city": "Mumbai"})
        assert response.status_code == 200
        
        data = response.json()
        for distributor in data:
            assert distributor["city"] == "Mumbai"
        print(f"✅ City filter returned {len(data)} Mumbai distributors")


class TestSubscription:
    """Subscription endpoint tests"""
    
    def test_get_subscription_plans(self):
        """Test getting subscription plans"""
        response = requests.get(f"{BASE_URL}/api/subscription/plans")
        assert response.status_code == 200
        
        data = response.json()
        assert isinstance(data, list)
        assert len(data) == 3  # Free, Premium, Enterprise
        
        # Verify plan structure
        plan_ids = [p["id"] for p in data]
        assert "free" in plan_ids
        assert "premium" in plan_ids
        assert "enterprise" in plan_ids
        
        # Verify pricing
        for plan in data:
            if plan["id"] == "free":
                assert plan["price"] == 0
            elif plan["id"] == "premium":
                assert plan["price"] == 2999
            elif plan["id"] == "enterprise":
                assert plan["price"] == 7999
        
        print("✅ Subscription plans returned with correct pricing")
    
    def test_get_current_subscription(self):
        """Test getting current subscription status"""
        # Login first
        login_response = requests.post(f"{BASE_URL}/api/auth/login", json=TEST_RETAILER)
        token = login_response.json()["access_token"]
        
        response = requests.get(
            f"{BASE_URL}/api/subscription/current",
            headers={"Authorization": f"Bearer {token}"}
        )
        assert response.status_code == 200
        
        data = response.json()
        assert "plan_id" in data
        assert "status" in data
        print(f"✅ Current subscription: {data['plan_id']}")


class TestDashboard:
    """Dashboard endpoint tests"""
    
    def test_get_retailer_dashboard_stats(self):
        """Test getting retailer dashboard statistics"""
        # Login as retailer
        login_response = requests.post(f"{BASE_URL}/api/auth/login", json=TEST_RETAILER)
        token = login_response.json()["access_token"]
        
        response = requests.get(
            f"{BASE_URL}/api/dashboard/stats",
            headers={"Authorization": f"Bearer {token}"}
        )
        assert response.status_code == 200
        
        data = response.json()
        assert "total_orders" in data
        assert "pending_orders" in data
        assert "total_spent" in data
        assert data["user_type"] == "retailer"
        print(f"✅ Retailer dashboard stats: {data['total_orders']} orders, ₹{data['total_spent']} spent")
    
    def test_get_distributor_dashboard_stats(self):
        """Test getting distributor dashboard statistics"""
        # Login as distributor
        login_response = requests.post(f"{BASE_URL}/api/auth/login", json=TEST_DISTRIBUTOR)
        token = login_response.json()["access_token"]
        
        response = requests.get(
            f"{BASE_URL}/api/dashboard/stats",
            headers={"Authorization": f"Bearer {token}"}
        )
        assert response.status_code == 200
        
        data = response.json()
        assert "total_products" in data
        assert "total_orders" in data
        assert "total_revenue" in data
        assert data["user_type"] == "distributor"
        print(f"✅ Distributor dashboard stats: {data['total_products']} products, ₹{data['total_revenue']} revenue")


class TestRegistration:
    """User registration tests"""
    
    def test_register_new_retailer(self):
        """Test registering a new retailer"""
        import uuid
        unique_email = f"test_retailer_{uuid.uuid4().hex[:8]}@test.com"
        
        response = requests.post(f"{BASE_URL}/api/auth/register", json={
            "email": unique_email,
            "password": "testpass123",
            "name": "Test Retailer",
            "phone": "+91-9999999999",
            "user_type": "retailer",
            "business_name": "Test Baby Store",
            "address": "123 Test Street",
            "city": "Mumbai",
            "state": "Maharashtra",
            "pincode": "400001"
        })
        assert response.status_code == 200
        
        data = response.json()
        assert data["email"] == unique_email
        assert data["user_type"] == "retailer"
        print(f"✅ New retailer registered: {data['email']}")
    
    def test_register_duplicate_email(self):
        """Test that duplicate email registration fails"""
        response = requests.post(f"{BASE_URL}/api/auth/register", json={
            "email": TEST_RETAILER["email"],  # Existing email
            "password": "testpass123",
            "name": "Duplicate User",
            "phone": "+91-8888888888",
            "user_type": "retailer",
            "business_name": "Duplicate Store",
            "address": "456 Test Street",
            "city": "Delhi",
            "state": "Delhi",
            "pincode": "110001"
        })
        assert response.status_code == 400
        print("✅ Duplicate email registration correctly rejected")


class TestQuickReorder:
    """Quick Reorder feature tests"""
    
    def test_get_order_history(self):
        """Test getting order history for retailer"""
        # Login as retailer
        login_response = requests.post(f"{BASE_URL}/api/auth/login", json=TEST_RETAILER)
        assert login_response.status_code == 200
        token = login_response.json()["access_token"]
        
        # Get order history
        response = requests.get(
            f"{BASE_URL}/api/orders/history",
            headers={"Authorization": f"Bearer {token}"}
        )
        assert response.status_code == 200
        
        data = response.json()
        assert isinstance(data, list)
        assert len(data) > 0
        
        # Verify order structure
        order = data[0]
        assert "id" in order
        assert "distributor" in order
        assert "products" in order
        assert "total_amount" in order
        assert "status" in order
        print(f"✅ Order history returned {len(data)} orders")
    
    def test_order_history_has_product_details(self):
        """Test that order history includes enriched product details"""
        # Login as retailer
        login_response = requests.post(f"{BASE_URL}/api/auth/login", json=TEST_RETAILER)
        token = login_response.json()["access_token"]
        
        # Get order history
        response = requests.get(
            f"{BASE_URL}/api/orders/history",
            headers={"Authorization": f"Bearer {token}"}
        )
        assert response.status_code == 200
        
        data = response.json()
        order = data[0]
        
        # Verify product details are enriched
        if order["products"]:
            product = order["products"][0]
            assert "product_name" in product
            assert "quantity" in product
            assert "price" in product
            print(f"✅ Order products have enriched details: {product.get('product_name')}")
    
    def test_quick_reorder_creates_new_order(self):
        """Test that quick reorder creates a new order"""
        # Login as retailer
        login_response = requests.post(f"{BASE_URL}/api/auth/login", json=TEST_RETAILER)
        token = login_response.json()["access_token"]
        
        # Get order history to get an order ID
        history_response = requests.get(
            f"{BASE_URL}/api/orders/history",
            headers={"Authorization": f"Bearer {token}"}
        )
        orders = history_response.json()
        order_id = orders[0]["id"]
        
        # Quick reorder
        response = requests.post(
            f"{BASE_URL}/api/orders/quick-reorder/{order_id}",
            headers={"Authorization": f"Bearer {token}"}
        )
        assert response.status_code == 200
        
        data = response.json()
        assert "order_id" in data
        assert "total_amount" in data
        assert "items_count" in data
        assert "distributor_name" in data
        print(f"✅ Quick reorder created new order: {data['order_id']}")
    
    def test_quick_reorder_invalid_order_id(self):
        """Test quick reorder with invalid order ID"""
        # Login as retailer
        login_response = requests.post(f"{BASE_URL}/api/auth/login", json=TEST_RETAILER)
        token = login_response.json()["access_token"]
        
        # Try to reorder with invalid ID
        response = requests.post(
            f"{BASE_URL}/api/orders/quick-reorder/invalid-order-id",
            headers={"Authorization": f"Bearer {token}"}
        )
        assert response.status_code == 404
        print("✅ Invalid order ID correctly rejected")
    
    def test_order_history_requires_auth(self):
        """Test that order history requires authentication"""
        response = requests.get(f"{BASE_URL}/api/orders/history")
        assert response.status_code in [401, 403]
        print("✅ Order history correctly requires authentication")
    
    def test_distributor_cannot_access_order_history(self):
        """Test that distributors cannot access order history"""
        # Login as distributor
        login_response = requests.post(f"{BASE_URL}/api/auth/login", json=TEST_DISTRIBUTOR)
        token = login_response.json()["access_token"]
        
        # Try to get order history
        response = requests.get(
            f"{BASE_URL}/api/orders/history",
            headers={"Authorization": f"Bearer {token}"}
        )
        assert response.status_code == 403
        print("✅ Distributor correctly denied access to order history")


class TestOrderCreate:
    """Order creation tests"""
    
    def test_create_order(self):
        """Test creating a new order"""
        # Login as retailer
        login_response = requests.post(f"{BASE_URL}/api/auth/login", json=TEST_RETAILER)
        token = login_response.json()["access_token"]
        
        # Get a product and distributor
        products_response = requests.get(f"{BASE_URL}/api/products")
        products = products_response.json()
        product = products[0]
        
        # Create order
        response = requests.post(
            f"{BASE_URL}/api/orders/create",
            headers={"Authorization": f"Bearer {token}"},
            json={
                "distributor_id": product["distributor_id"],
                "products": [
                    {"product_id": product["id"], "quantity": 5}
                ]
            }
        )
        assert response.status_code == 200
        
        data = response.json()
        assert "order_id" in data
        assert "total_amount" in data
        assert data["items_count"] == 1
        print(f"✅ Order created: {data['order_id']}, Total: ₹{data['total_amount']}")


if __name__ == "__main__":
    pytest.main([__file__, "-v", "--tb=short"])
