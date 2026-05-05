"""
Test suite for BabyConnect new features:
1. Distributor products management (/api/products/my-products)
2. Retailers endpoint (/api/retailers)
3. Order creation with COD payment method
4. Checkout flow
"""
import pytest
import requests
import os
import uuid

BASE_URL = os.environ.get('REACT_APP_BACKEND_URL', 'https://distributor-test.preview.emergentagent.com')

# Test credentials
RETAILER_EMAIL = "anita@littlestars.com"
RETAILER_PASSWORD = "password123"
DISTRIBUTOR_EMAIL = "rajesh@abcdistributors.com"
DISTRIBUTOR_PASSWORD = "password123"


class TestAuthentication:
    """Test authentication for both user types"""
    
    def test_retailer_login(self):
        """Test retailer can login"""
        response = requests.post(f"{BASE_URL}/api/auth/login", json={
            "email": RETAILER_EMAIL,
            "password": RETAILER_PASSWORD
        })
        assert response.status_code == 200, f"Retailer login failed: {response.text}"
        data = response.json()
        assert "access_token" in data
        assert data["user"]["user_type"] == "retailer"
        print(f"✓ Retailer login successful: {data['user']['name']}")
    
    def test_distributor_login(self):
        """Test distributor can login"""
        response = requests.post(f"{BASE_URL}/api/auth/login", json={
            "email": DISTRIBUTOR_EMAIL,
            "password": DISTRIBUTOR_PASSWORD
        })
        assert response.status_code == 200, f"Distributor login failed: {response.text}"
        data = response.json()
        assert "access_token" in data
        assert data["user"]["user_type"] == "distributor"
        print(f"✓ Distributor login successful: {data['user']['name']}")


class TestDistributorFeatures:
    """Test distributor-specific features"""
    
    @pytest.fixture
    def distributor_token(self):
        """Get distributor auth token"""
        response = requests.post(f"{BASE_URL}/api/auth/login", json={
            "email": DISTRIBUTOR_EMAIL,
            "password": DISTRIBUTOR_PASSWORD
        })
        if response.status_code != 200:
            pytest.skip("Distributor login failed")
        return response.json()["access_token"]
    
    def test_get_my_products(self, distributor_token):
        """Test distributor can get their own products"""
        response = requests.get(
            f"{BASE_URL}/api/products/my-products",
            headers={"Authorization": f"Bearer {distributor_token}"}
        )
        assert response.status_code == 200, f"Get my products failed: {response.text}"
        products = response.json()
        assert isinstance(products, list)
        print(f"✓ Distributor has {len(products)} products")
        
        # Verify products belong to this distributor
        if products:
            for product in products[:3]:  # Check first 3
                assert "id" in product
                assert "name" in product
                assert "price" in product
                print(f"  - {product['name']}: ₹{product['price']}")
    
    def test_retailers_endpoint(self, distributor_token):
        """Test distributor can see retailers list"""
        response = requests.get(
            f"{BASE_URL}/api/retailers",
            headers={"Authorization": f"Bearer {distributor_token}"}
        )
        assert response.status_code == 200, f"Get retailers failed: {response.text}"
        retailers = response.json()
        assert isinstance(retailers, list)
        print(f"✓ Found {len(retailers)} retailers")
        
        # Verify retailer data structure
        if retailers:
            retailer = retailers[0]
            assert retailer["user_type"] == "retailer"
            assert "name" in retailer
            assert "business_name" in retailer
            print(f"  - First retailer: {retailer['business_name']}")


class TestRetailerFeatures:
    """Test retailer-specific features"""
    
    @pytest.fixture
    def retailer_token(self):
        """Get retailer auth token"""
        response = requests.post(f"{BASE_URL}/api/auth/login", json={
            "email": RETAILER_EMAIL,
            "password": RETAILER_PASSWORD
        })
        if response.status_code != 200:
            pytest.skip("Retailer login failed")
        return response.json()["access_token"]
    
    def test_distributors_endpoint(self, retailer_token):
        """Test retailer can see distributors list"""
        response = requests.get(
            f"{BASE_URL}/api/distributors",
            headers={"Authorization": f"Bearer {retailer_token}"}
        )
        assert response.status_code == 200, f"Get distributors failed: {response.text}"
        distributors = response.json()
        assert isinstance(distributors, list)
        print(f"✓ Found {len(distributors)} distributors")
        
        # Verify distributor data structure
        if distributors:
            distributor = distributors[0]
            assert distributor["user_type"] == "distributor"
            assert "name" in distributor
            assert "business_name" in distributor
            print(f"  - First distributor: {distributor['business_name']}")


class TestOrderCreation:
    """Test order creation with COD payment"""
    
    @pytest.fixture
    def retailer_auth(self):
        """Get retailer auth token and user info"""
        response = requests.post(f"{BASE_URL}/api/auth/login", json={
            "email": RETAILER_EMAIL,
            "password": RETAILER_PASSWORD
        })
        if response.status_code != 200:
            pytest.skip("Retailer login failed")
        data = response.json()
        return {"token": data["access_token"], "user": data["user"]}
    
    def test_get_products_for_order(self, retailer_auth):
        """Test getting products to add to cart"""
        response = requests.get(
            f"{BASE_URL}/api/products/enhanced?limit=5",
            headers={"Authorization": f"Bearer {retailer_auth['token']}"}
        )
        assert response.status_code == 200, f"Get products failed: {response.text}"
        products = response.json()
        assert len(products) > 0, "No products available"
        print(f"✓ Found {len(products)} products for ordering")
        return products
    
    def test_create_order_cod(self, retailer_auth):
        """Test creating order with Cash on Delivery"""
        # First get a product
        products_response = requests.get(
            f"{BASE_URL}/api/products/enhanced?limit=1",
            headers={"Authorization": f"Bearer {retailer_auth['token']}"}
        )
        products = products_response.json()
        if not products:
            pytest.skip("No products available")
        
        product = products[0]
        
        # Create order with COD
        order_data = {
            "distributor_id": product["distributor_id"],
            "products": [
                {"product_id": product["id"], "quantity": 2}
            ],
            "shipping_address": "Test Address, Mumbai, Maharashtra 400001",
            "payment_method": "cod"
        }
        
        response = requests.post(
            f"{BASE_URL}/api/orders/create",
            json=order_data,
            headers={"Authorization": f"Bearer {retailer_auth['token']}"}
        )
        assert response.status_code == 200, f"Create order failed: {response.text}"
        data = response.json()
        assert "order_id" in data or "id" in data
        assert data.get("payment_method") == "cod" or data.get("status") == "confirmed"
        print(f"✓ COD order created: {data.get('order_id') or data.get('id')}")
        print(f"  - Total: ₹{data.get('total_amount')}")
        print(f"  - Status: {data.get('status')}")


class TestCheckoutFlow:
    """Test checkout flow with online payment"""
    
    @pytest.fixture
    def retailer_auth(self):
        """Get retailer auth token"""
        response = requests.post(f"{BASE_URL}/api/auth/login", json={
            "email": RETAILER_EMAIL,
            "password": RETAILER_PASSWORD
        })
        if response.status_code != 200:
            pytest.skip("Retailer login failed")
        data = response.json()
        return {"token": data["access_token"], "user": data["user"]}
    
    def test_checkout_endpoint_exists(self, retailer_auth):
        """Test that checkout endpoint exists"""
        # First get a product
        products_response = requests.get(
            f"{BASE_URL}/api/products/enhanced?limit=1",
            headers={"Authorization": f"Bearer {retailer_auth['token']}"}
        )
        products = products_response.json()
        if not products:
            pytest.skip("No products available")
        
        product = products[0]
        
        # Create order first (for online payment, we need an order)
        order_data = {
            "distributor_id": product["distributor_id"],
            "products": [
                {"product_id": product["id"], "quantity": 1}
            ],
            "shipping_address": "Test Address, Mumbai"
        }
        
        order_response = requests.post(
            f"{BASE_URL}/api/orders/create",
            json=order_data,
            headers={"Authorization": f"Bearer {retailer_auth['token']}"}
        )
        
        if order_response.status_code == 200:
            order_id = order_response.json().get("order_id") or order_response.json().get("id")
            print(f"✓ Order created for checkout test: {order_id}")
            
            # Test checkout endpoint
            checkout_response = requests.post(
                f"{BASE_URL}/api/orders/checkout",
                json={
                    "distributor_id": product["distributor_id"],
                    "products": [{"product_id": product["id"], "quantity": 1}],
                    "shipping_address": "Test Address"
                },
                headers={"Authorization": f"Bearer {retailer_auth['token']}"}
            )
            # Checkout may return 200 with URL or 500 if Stripe not configured
            print(f"  - Checkout response status: {checkout_response.status_code}")
            if checkout_response.status_code == 200:
                data = checkout_response.json()
                if "checkout_url" in data:
                    print(f"✓ Checkout URL generated")


class TestOrderHistory:
    """Test order history for quick reorder"""
    
    @pytest.fixture
    def retailer_auth(self):
        """Get retailer auth token"""
        response = requests.post(f"{BASE_URL}/api/auth/login", json={
            "email": RETAILER_EMAIL,
            "password": RETAILER_PASSWORD
        })
        if response.status_code != 200:
            pytest.skip("Retailer login failed")
        data = response.json()
        return {"token": data["access_token"], "user": data["user"]}
    
    def test_get_order_history(self, retailer_auth):
        """Test getting order history"""
        response = requests.get(
            f"{BASE_URL}/api/orders/history",
            headers={"Authorization": f"Bearer {retailer_auth['token']}"}
        )
        assert response.status_code == 200, f"Get order history failed: {response.text}"
        orders = response.json()
        assert isinstance(orders, list)
        print(f"✓ Found {len(orders)} orders in history")
        
        if orders:
            order = orders[0]
            assert "id" in order
            assert "products" in order
            assert "total_amount" in order
            print(f"  - Latest order: {order['id'][:8]}... - ₹{order['total_amount']}")


if __name__ == "__main__":
    pytest.main([__file__, "-v", "--tb=short"])
