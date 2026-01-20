import requests
import sys
import json
from datetime import datetime

class BabyConnectAPITester:
    def __init__(self, base_url="https://retail-connect-35.preview.emergentagent.com"):
        self.base_url = base_url
        self.api_url = f"{base_url}/api"
        self.retailer_token = None
        self.distributor_token = None
        self.retailer_user = None
        self.distributor_user = None
        self.tests_run = 0
        self.tests_passed = 0
        self.failed_tests = []

    def run_test(self, name, method, endpoint, expected_status, data=None, token=None, params=None):
        """Run a single API test"""
        url = f"{self.api_url}/{endpoint}"
        headers = {'Content-Type': 'application/json'}
        if token:
            headers['Authorization'] = f'Bearer {token}'

        self.tests_run += 1
        print(f"\n🔍 Testing {name}...")
        
        try:
            if method == 'GET':
                response = requests.get(url, headers=headers, params=params)
            elif method == 'POST':
                response = requests.post(url, json=data, headers=headers)
            elif method == 'PUT':
                response = requests.put(url, json=data, headers=headers)
            elif method == 'DELETE':
                response = requests.delete(url, headers=headers)

            success = response.status_code == expected_status
            if success:
                self.tests_passed += 1
                print(f"✅ Passed - Status: {response.status_code}")
                try:
                    return success, response.json() if response.content else {}
                except:
                    return success, {}
            else:
                print(f"❌ Failed - Expected {expected_status}, got {response.status_code}")
                try:
                    error_detail = response.json()
                    print(f"   Error: {error_detail}")
                except:
                    print(f"   Response: {response.text}")
                self.failed_tests.append({
                    'test': name,
                    'expected': expected_status,
                    'actual': response.status_code,
                    'endpoint': endpoint
                })
                return False, {}

        except Exception as e:
            print(f"❌ Failed - Error: {str(e)}")
            self.failed_tests.append({
                'test': name,
                'error': str(e),
                'endpoint': endpoint
            })
            return False, {}

    def test_retailer_login(self):
        """Test retailer login"""
        success, response = self.run_test(
            "Retailer Login",
            "POST",
            "auth/login",
            200,
            data={"email": "anita@littlestars.com", "password": "password123"}
        )
        if success and 'access_token' in response:
            self.retailer_token = response['access_token']
            self.retailer_user = response['user']
            print(f"   Retailer logged in: {self.retailer_user['name']}")
            return True
        return False

    def test_distributor_login(self):
        """Test distributor login"""
        success, response = self.run_test(
            "Distributor Login",
            "POST",
            "auth/login",
            200,
            data={"email": "rajesh@abcdistributors.com", "password": "password123"}
        )
        if success and 'access_token' in response:
            self.distributor_token = response['access_token']
            self.distributor_user = response['user']
            print(f"   Distributor logged in: {self.distributor_user['name']}")
            return True
        return False

    def test_auth_me_retailer(self):
        """Test getting current user info for retailer"""
        return self.run_test(
            "Get Current User (Retailer)",
            "GET",
            "auth/me",
            200,
            token=self.retailer_token
        )[0]

    def test_auth_me_distributor(self):
        """Test getting current user info for distributor"""
        return self.run_test(
            "Get Current User (Distributor)",
            "GET",
            "auth/me",
            200,
            token=self.distributor_token
        )[0]

    def test_get_products(self):
        """Test getting products list"""
        return self.run_test(
            "Get Products List",
            "GET",
            "products",
            200,
            params={"skip": 0, "limit": 10}
        )[0]

    def test_get_products_by_category(self):
        """Test getting products by category"""
        return self.run_test(
            "Get Products by Category",
            "GET",
            "products",
            200,
            params={"category": "Baby Food", "skip": 0, "limit": 10}
        )[0]

    def test_get_distributors(self):
        """Test getting distributors list"""
        return self.run_test(
            "Get Distributors List",
            "GET",
            "distributors",
            200,
            params={"skip": 0, "limit": 10}
        )[0]

    def test_get_distributors_by_city(self):
        """Test getting distributors by city"""
        return self.run_test(
            "Get Distributors by City",
            "GET",
            "distributors",
            200,
            params={"city": "Mumbai", "skip": 0, "limit": 10}
        )[0]

    def test_create_product_as_distributor(self):
        """Test creating a product as distributor"""
        product_data = {
            "name": "Test Baby Formula",
            "description": "Premium organic baby formula for testing",
            "category": "Baby Food",
            "subcategory": "Formula",
            "brand": "TestBrand",
            "price": 850.0,
            "min_order_quantity": 5,
            "unit": "pack",
            "images": ["https://example.com/test-image.jpg"],
            "stock_quantity": 100
        }
        
        success, response = self.run_test(
            "Create Product (Distributor)",
            "POST",
            "products",
            200,
            data=product_data,
            token=self.distributor_token
        )
        
        if success and 'id' in response:
            self.test_product_id = response['id']
            print(f"   Created product with ID: {self.test_product_id}")
            return True
        return False

    def test_create_product_as_retailer(self):
        """Test creating a product as retailer (should fail)"""
        product_data = {
            "name": "Test Product",
            "description": "This should fail",
            "category": "Baby Food",
            "subcategory": "Formula",
            "brand": "TestBrand",
            "price": 100.0,
            "min_order_quantity": 1,
            "unit": "pack",
            "stock_quantity": 10
        }
        
        return self.run_test(
            "Create Product (Retailer - Should Fail)",
            "POST",
            "products",
            403,
            data=product_data,
            token=self.retailer_token
        )[0]

    def test_get_single_product(self):
        """Test getting a single product by ID"""
        if hasattr(self, 'test_product_id'):
            return self.run_test(
                "Get Single Product",
                "GET",
                f"products/{self.test_product_id}",
                200
            )[0]
        else:
            print("⚠️  Skipping single product test - no product ID available")
            return True

    def test_dashboard_stats_retailer(self):
        """Test getting dashboard stats for retailer"""
        return self.run_test(
            "Dashboard Stats (Retailer)",
            "GET",
            "dashboard/stats",
            200,
            token=self.retailer_token
        )[0]

    def test_dashboard_stats_distributor(self):
        """Test getting dashboard stats for distributor"""
        return self.run_test(
            "Dashboard Stats (Distributor)",
            "GET",
            "dashboard/stats",
            200,
            token=self.distributor_token
        )[0]

    def test_send_message(self):
        """Test sending a message"""
        if self.retailer_user and self.distributor_user:
            message_data = {
                "receiver_id": self.distributor_user['id'],
                "content": "Hello, I'm interested in your baby formula products!",
                "message_type": "text"
            }
            
            return self.run_test(
                "Send Message",
                "POST",
                "messages",
                200,
                data=message_data,
                token=self.retailer_token
            )[0]
        else:
            print("⚠️  Skipping message test - user data not available")
            return True

    def test_invalid_login(self):
        """Test login with invalid credentials"""
        return self.run_test(
            "Invalid Login",
            "POST",
            "auth/login",
            401,
            data={"email": "invalid@email.com", "password": "wrongpassword"}
        )[0]

    def test_unauthorized_access(self):
        """Test accessing protected endpoint without token"""
        return self.run_test(
            "Unauthorized Access",
            "GET",
            "auth/me",
            401
        )[0]

    def test_registration_new_user(self):
        """Test registering a new user"""
        timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
        registration_data = {
            "email": f"test_retailer_{timestamp}@example.com",
            "password": "testpass123",
            "name": "Test Retailer",
            "phone": "+91 9876543210",
            "user_type": "retailer",
            "business_name": "Test Baby Store",
            "address": "123 Test Street, Test Area",
            "city": "Mumbai",
            "state": "Maharashtra",
            "pincode": "400001"
        }
        
        return self.run_test(
            "User Registration",
            "POST",
            "auth/register",
            200,
            data=registration_data
        )[0]

    # Subscription API Tests
    def test_get_subscription_plans(self):
        """Test getting subscription plans"""
        success, response = self.run_test(
            "Get Subscription Plans",
            "GET",
            "subscription/plans",
            200
        )
        if success and isinstance(response, list) and len(response) == 3:
            print(f"   Found {len(response)} subscription plans")
            # Verify plan structure
            for plan in response:
                if 'id' in plan and 'name' in plan and 'price' in plan and 'features' in plan:
                    print(f"   Plan: {plan['name']} - ₹{plan['price']}/month")
                else:
                    print(f"   ⚠️  Plan missing required fields: {plan}")
                    return False
            return True
        return False

    def test_get_current_subscription_free_user(self):
        """Test getting current subscription for free user (retailer)"""
        success, response = self.run_test(
            "Get Current Subscription (Free User)",
            "GET",
            "subscription/current",
            200,
            token=self.retailer_token
        )
        if success and response.get('plan_id') == 'free':
            print(f"   Free user subscription: {response.get('plan_name', 'Free')}")
            return True
        return False

    def test_premium_distributor_login(self):
        """Test login for premium distributor"""
        success, response = self.run_test(
            "Premium Distributor Login",
            "POST",
            "auth/login",
            200,
            data={"email": "rajesh@abcdistributors.com", "password": "password123"}
        )
        if success and 'access_token' in response:
            self.premium_token = response['access_token']
            self.premium_user = response['user']
            print(f"   Premium distributor logged in: {self.premium_user['name']}")
            return True
        return False

    def test_enterprise_distributor_login(self):
        """Test login for enterprise distributor"""
        success, response = self.run_test(
            "Enterprise Distributor Login",
            "POST",
            "auth/login",
            200,
            data={"email": "priya@premiumbabycare.com", "password": "password123"}
        )
        if success and 'access_token' in response:
            self.enterprise_token = response['access_token']
            self.enterprise_user = response['user']
            print(f"   Enterprise distributor logged in: {self.enterprise_user['name']}")
            return True
        return False

    def test_get_current_subscription_premium_user(self):
        """Test getting current subscription for premium user"""
        if not hasattr(self, 'premium_token'):
            return False
        success, response = self.run_test(
            "Get Current Subscription (Premium User)",
            "GET",
            "subscription/current",
            200,
            token=self.premium_token
        )
        if success and response.get('plan_id') == 'premium':
            print(f"   Premium user subscription: {response.get('plan_name', 'Premium')}")
            return True
        return False

    def test_get_current_subscription_enterprise_user(self):
        """Test getting current subscription for enterprise user"""
        if not hasattr(self, 'enterprise_token'):
            return False
        success, response = self.run_test(
            "Get Current Subscription (Enterprise User)",
            "GET",
            "subscription/current",
            200,
            token=self.enterprise_token
        )
        if success and response.get('plan_id') == 'enterprise':
            print(f"   Enterprise user subscription: {response.get('plan_name', 'Enterprise')}")
            return True
        return False

    def test_enhanced_products_priority_ranking(self):
        """Test enhanced products API with subscription priority ranking"""
        success, response = self.run_test(
            "Enhanced Products with Priority Ranking",
            "GET",
            "products/enhanced",
            200,
            params={"sort_by": "relevance", "limit": 10}
        )
        if success and isinstance(response, list):
            print(f"   Found {len(response)} enhanced products")
            # Check if products have subscription-related fields
            premium_products = [p for p in response if p.get('is_premium')]
            regular_products = [p for p in response if not p.get('is_premium')]
            
            print(f"   Premium products: {len(premium_products)}")
            print(f"   Regular products: {len(regular_products)}")
            
            # Verify priority scoring exists
            for product in response[:3]:  # Check first 3 products
                if 'priority_score' in product:
                    print(f"   Product '{product['name']}' - Priority: {product['priority_score']}, Premium: {product.get('is_premium', False)}")
                else:
                    print(f"   ⚠️  Product missing priority_score: {product['name']}")
            
            return True
        return False

    def test_enhanced_products_with_filters(self):
        """Test enhanced products API with price filters"""
        success, response = self.run_test(
            "Enhanced Products with Price Filter",
            "GET",
            "products/enhanced",
            200,
            params={"min_price": 300, "max_price": 1000, "sort_by": "price_low"}
        )
        if success and isinstance(response, list):
            print(f"   Found {len(response)} products in price range ₹300-₹1000")
            # Verify price filtering
            for product in response[:3]:
                price = product.get('price', 0)
                if 300 <= price <= 1000:
                    print(f"   Product '{product['name']}' - Price: ₹{price}")
                else:
                    print(f"   ⚠️  Product outside price range: {product['name']} - ₹{price}")
                    return False
            return True
        return False

    def test_subscription_upgrade_checkout_creation(self):
        """Test creating subscription upgrade checkout session"""
        success, response = self.run_test(
            "Create Subscription Upgrade Checkout",
            "POST",
            "subscription/upgrade",
            200,
            data={
                "plan_id": "premium",
                "origin": self.base_url
            },
            token=self.retailer_token
        )
        if success and 'url' in response and 'session_id' in response:
            print(f"   Checkout session created successfully")
            print(f"   Session ID: {response['session_id'][:20]}...")
            return True
        return False

def main():
    print("🚀 Starting BabyConnect API Testing...")
    print("=" * 60)
    
    tester = BabyConnectAPITester()
    
    # Test sequence
    test_results = []
    
    # Authentication Tests
    print("\n📋 AUTHENTICATION TESTS")
    print("-" * 30)
    test_results.append(("Retailer Login", tester.test_retailer_login()))
    test_results.append(("Distributor Login", tester.test_distributor_login()))
    test_results.append(("Premium Distributor Login", tester.test_premium_distributor_login()))
    test_results.append(("Enterprise Distributor Login", tester.test_enterprise_distributor_login()))
    test_results.append(("Auth Me (Retailer)", tester.test_auth_me_retailer()))
    test_results.append(("Auth Me (Distributor)", tester.test_auth_me_distributor()))
    test_results.append(("Invalid Login", tester.test_invalid_login()))
    test_results.append(("Unauthorized Access", tester.test_unauthorized_access()))
    test_results.append(("User Registration", tester.test_registration_new_user()))
    
    # Subscription Tests
    print("\n👑 SUBSCRIPTION TESTS")
    print("-" * 25)
    test_results.append(("Get Subscription Plans", tester.test_get_subscription_plans()))
    test_results.append(("Current Subscription (Free)", tester.test_get_current_subscription_free_user()))
    test_results.append(("Current Subscription (Premium)", tester.test_get_current_subscription_premium_user()))
    test_results.append(("Current Subscription (Enterprise)", tester.test_get_current_subscription_enterprise_user()))
    test_results.append(("Subscription Upgrade Checkout", tester.test_subscription_upgrade_checkout_creation()))
    
    # Enhanced Product Tests
    print("\n🔥 ENHANCED PRODUCT TESTS")
    print("-" * 30)
    test_results.append(("Enhanced Products Priority", tester.test_enhanced_products_priority_ranking()))
    test_results.append(("Enhanced Products Filters", tester.test_enhanced_products_with_filters()))
    
    # Product Tests
    print("\n📦 PRODUCT TESTS")
    print("-" * 20)
    test_results.append(("Get Products", tester.test_get_products()))
    test_results.append(("Get Products by Category", tester.test_get_products_by_category()))
    test_results.append(("Create Product (Distributor)", tester.test_create_product_as_distributor()))
    test_results.append(("Create Product (Retailer Fail)", tester.test_create_product_as_retailer()))
    test_results.append(("Get Single Product", tester.test_get_single_product()))
    
    # Distributor Tests
    print("\n🚚 DISTRIBUTOR TESTS")
    print("-" * 25)
    test_results.append(("Get Distributors", tester.test_get_distributors()))
    test_results.append(("Get Distributors by City", tester.test_get_distributors_by_city()))
    
    # Dashboard Tests
    print("\n📊 DASHBOARD TESTS")
    print("-" * 22)
    test_results.append(("Dashboard Stats (Retailer)", tester.test_dashboard_stats_retailer()))
    test_results.append(("Dashboard Stats (Distributor)", tester.test_dashboard_stats_distributor()))
    
    # Messaging Tests
    print("\n💬 MESSAGING TESTS")
    print("-" * 22)
    test_results.append(("Send Message", tester.test_send_message()))
    
    # Print final results
    print("\n" + "=" * 60)
    print("📊 FINAL TEST RESULTS")
    print("=" * 60)
    
    passed_tests = []
    failed_tests = []
    
    for test_name, result in test_results:
        if result:
            passed_tests.append(test_name)
            print(f"✅ {test_name}")
        else:
            failed_tests.append(test_name)
            print(f"❌ {test_name}")
    
    print(f"\n📈 Summary: {tester.tests_passed}/{tester.tests_run} tests passed")
    print(f"✅ Passed: {len(passed_tests)}")
    print(f"❌ Failed: {len(failed_tests)}")
    
    if tester.failed_tests:
        print(f"\n🔍 Failed Test Details:")
        for failure in tester.failed_tests:
            print(f"   • {failure}")
    
    # Return appropriate exit code
    return 0 if tester.tests_passed == tester.tests_run else 1

if __name__ == "__main__":
    sys.exit(main())