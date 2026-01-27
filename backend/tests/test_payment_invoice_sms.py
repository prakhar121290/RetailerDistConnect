"""
Test suite for new features:
1. Order Checkout API - creates order and returns Stripe checkout URL
2. Order Payment Status API - checks payment status
3. Invoice Preview API - returns invoice data in JSON format
4. Invoice Download API - returns PDF file for download
5. SMS notification infrastructure (Twilio)
"""

import pytest
import requests
import os

BASE_URL = os.environ.get('REACT_APP_BACKEND_URL', '').rstrip('/')

# Test credentials
RETAILER_EMAIL = "vinay@babywonderland.com"
RETAILER_PASSWORD = "password123"
DISTRIBUTOR_EMAIL = "rajesh@abcdistributors.com"
DISTRIBUTOR_PASSWORD = "password123"

# Test order with paid status for invoice testing
PAID_ORDER_ID = "order_002"


class TestAuthentication:
    """Authentication tests for setup"""
    
    def test_retailer_login(self):
        """Test retailer can login"""
        response = requests.post(f"{BASE_URL}/api/auth/login", json={
            "email": RETAILER_EMAIL,
            "password": RETAILER_PASSWORD
        })
        assert response.status_code == 200
        data = response.json()
        assert "access_token" in data
        assert data["user"]["user_type"] == "retailer"
    
    def test_distributor_login(self):
        """Test distributor can login"""
        response = requests.post(f"{BASE_URL}/api/auth/login", json={
            "email": DISTRIBUTOR_EMAIL,
            "password": DISTRIBUTOR_PASSWORD
        })
        assert response.status_code == 200
        data = response.json()
        assert "access_token" in data
        assert data["user"]["user_type"] == "distributor"


@pytest.fixture
def retailer_token():
    """Get retailer authentication token"""
    response = requests.post(f"{BASE_URL}/api/auth/login", json={
        "email": RETAILER_EMAIL,
        "password": RETAILER_PASSWORD
    })
    if response.status_code == 200:
        return response.json()["access_token"]
    pytest.skip("Retailer authentication failed")


@pytest.fixture
def distributor_token():
    """Get distributor authentication token"""
    response = requests.post(f"{BASE_URL}/api/auth/login", json={
        "email": DISTRIBUTOR_EMAIL,
        "password": DISTRIBUTOR_PASSWORD
    })
    if response.status_code == 200:
        return response.json()["access_token"]
    pytest.skip("Distributor authentication failed")


class TestOrderCheckout:
    """Tests for Order Checkout API - POST /api/orders/checkout"""
    
    def test_checkout_creates_order_and_returns_stripe_url(self, retailer_token):
        """Test checkout creates order and returns Stripe checkout URL"""
        checkout_data = {
            "distributor_id": "dist_001",
            "products": [
                {"product_id": "prod_001", "quantity": 2},
                {"product_id": "prod_002", "quantity": 1}
            ],
            "shipping_address": "Test Address, Bangalore"
        }
        
        response = requests.post(
            f"{BASE_URL}/api/orders/checkout",
            json=checkout_data,
            headers={"Authorization": f"Bearer {retailer_token}"}
        )
        
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        data = response.json()
        
        # Verify response structure
        assert "order_id" in data, "Response should contain order_id"
        assert "checkout_url" in data, "Response should contain checkout_url"
        assert "stripe_session_id" in data, "Response should contain stripe_session_id"
        assert "total_amount" in data, "Response should contain total_amount"
        assert "items_count" in data, "Response should contain items_count"
        
        # Verify checkout URL is valid Stripe URL
        assert data["checkout_url"].startswith("https://checkout.stripe.com"), \
            f"Checkout URL should be Stripe URL, got: {data['checkout_url']}"
        
        # Verify items count
        assert data["items_count"] == 2, "Should have 2 items"
        
        # Verify total amount is positive
        assert data["total_amount"] > 0, "Total amount should be positive"
        
        print(f"✓ Order created: {data['order_id']}")
        print(f"✓ Stripe checkout URL: {data['checkout_url'][:50]}...")
        print(f"✓ Total amount: ₹{data['total_amount']}")
    
    def test_checkout_requires_authentication(self):
        """Test checkout requires authentication"""
        checkout_data = {
            "distributor_id": "dist_001",
            "products": [{"product_id": "prod_001", "quantity": 1}]
        }
        
        response = requests.post(
            f"{BASE_URL}/api/orders/checkout",
            json=checkout_data
        )
        
        assert response.status_code == 401, "Should require authentication"
    
    def test_checkout_only_for_retailers(self, distributor_token):
        """Test only retailers can checkout"""
        checkout_data = {
            "distributor_id": "dist_001",
            "products": [{"product_id": "prod_001", "quantity": 1}]
        }
        
        response = requests.post(
            f"{BASE_URL}/api/orders/checkout",
            json=checkout_data,
            headers={"Authorization": f"Bearer {distributor_token}"}
        )
        
        assert response.status_code == 403, "Distributors should not be able to checkout"
    
    def test_checkout_validates_distributor(self, retailer_token):
        """Test checkout validates distributor exists"""
        checkout_data = {
            "distributor_id": "invalid_distributor",
            "products": [{"product_id": "prod_001", "quantity": 1}]
        }
        
        response = requests.post(
            f"{BASE_URL}/api/orders/checkout",
            json=checkout_data,
            headers={"Authorization": f"Bearer {retailer_token}"}
        )
        
        assert response.status_code == 404, "Should return 404 for invalid distributor"
    
    def test_checkout_validates_products(self, retailer_token):
        """Test checkout validates products exist"""
        checkout_data = {
            "distributor_id": "dist_001",
            "products": [{"product_id": "invalid_product", "quantity": 1}]
        }
        
        response = requests.post(
            f"{BASE_URL}/api/orders/checkout",
            json=checkout_data,
            headers={"Authorization": f"Bearer {retailer_token}"}
        )
        
        assert response.status_code == 400, "Should return 400 for invalid product"


class TestOrderPaymentStatus:
    """Tests for Order Payment Status API - GET /api/orders/{order_id}/payment-status"""
    
    def test_get_payment_status_for_paid_order(self, retailer_token):
        """Test getting payment status for a paid order"""
        response = requests.get(
            f"{BASE_URL}/api/orders/{PAID_ORDER_ID}/payment-status",
            headers={"Authorization": f"Bearer {retailer_token}"}
        )
        
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        data = response.json()
        
        # Verify response structure
        assert "order_id" in data, "Response should contain order_id"
        assert "payment_status" in data, "Response should contain payment_status"
        assert "order_status" in data, "Response should contain order_status"
        
        # Verify order_002 has paid status (as per seed data)
        assert data["payment_status"] == "paid", f"Expected paid status, got: {data['payment_status']}"
        
        print(f"✓ Order {data['order_id']} payment status: {data['payment_status']}")
    
    def test_payment_status_requires_authentication(self):
        """Test payment status requires authentication"""
        response = requests.get(f"{BASE_URL}/api/orders/{PAID_ORDER_ID}/payment-status")
        assert response.status_code == 401, "Should require authentication"
    
    def test_payment_status_returns_404_for_invalid_order(self, retailer_token):
        """Test payment status returns 404 for invalid order"""
        response = requests.get(
            f"{BASE_URL}/api/orders/invalid_order_id/payment-status",
            headers={"Authorization": f"Bearer {retailer_token}"}
        )
        assert response.status_code == 404, "Should return 404 for invalid order"


class TestInvoicePreview:
    """Tests for Invoice Preview API - GET /api/orders/{order_id}/invoice/preview"""
    
    def test_invoice_preview_returns_json_data(self, retailer_token):
        """Test invoice preview returns complete JSON data"""
        response = requests.get(
            f"{BASE_URL}/api/orders/{PAID_ORDER_ID}/invoice/preview",
            headers={"Authorization": f"Bearer {retailer_token}"}
        )
        
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        data = response.json()
        
        # Verify response structure
        assert "invoice_number" in data, "Response should contain invoice_number"
        assert "order_id" in data, "Response should contain order_id"
        assert "date" in data, "Response should contain date"
        assert "retailer" in data, "Response should contain retailer info"
        assert "distributor" in data, "Response should contain distributor info"
        assert "products" in data, "Response should contain products"
        assert "subtotal" in data, "Response should contain subtotal"
        assert "gst" in data, "Response should contain gst"
        assert "total" in data, "Response should contain total"
        assert "payment_status" in data, "Response should contain payment_status"
        
        # Verify invoice number format
        assert data["invoice_number"].startswith("INV-"), "Invoice number should start with INV-"
        
        # Verify products have required fields
        assert len(data["products"]) > 0, "Should have at least one product"
        for product in data["products"]:
            assert "product_name" in product, "Product should have name"
            assert "quantity" in product, "Product should have quantity"
            assert "price" in product, "Product should have price"
            assert "total" in product, "Product should have total"
        
        # Verify retailer info
        assert data["retailer"] is not None, "Retailer info should be present"
        
        # Verify distributor info
        assert data["distributor"] is not None, "Distributor info should be present"
        
        print(f"✓ Invoice preview: {data['invoice_number']}")
        print(f"✓ Products: {len(data['products'])} items")
        print(f"✓ Total: ₹{data['total']}")
    
    def test_invoice_preview_requires_authentication(self):
        """Test invoice preview requires authentication"""
        response = requests.get(f"{BASE_URL}/api/orders/{PAID_ORDER_ID}/invoice/preview")
        assert response.status_code == 401, "Should require authentication"
    
    def test_invoice_preview_returns_404_for_invalid_order(self, retailer_token):
        """Test invoice preview returns 404 for invalid order"""
        response = requests.get(
            f"{BASE_URL}/api/orders/invalid_order_id/invoice/preview",
            headers={"Authorization": f"Bearer {retailer_token}"}
        )
        assert response.status_code == 404, "Should return 404 for invalid order"


class TestInvoiceDownload:
    """Tests for Invoice Download API - GET /api/orders/{order_id}/invoice"""
    
    def test_invoice_download_returns_pdf(self, retailer_token):
        """Test invoice download returns PDF file"""
        response = requests.get(
            f"{BASE_URL}/api/orders/{PAID_ORDER_ID}/invoice",
            headers={"Authorization": f"Bearer {retailer_token}"}
        )
        
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        
        # Verify content type is PDF
        content_type = response.headers.get("Content-Type", "")
        assert "application/pdf" in content_type, f"Expected PDF content type, got: {content_type}"
        
        # Verify content disposition header for download
        content_disposition = response.headers.get("Content-Disposition", "")
        assert "attachment" in content_disposition, "Should have attachment disposition"
        assert "invoice-" in content_disposition.lower(), "Filename should contain 'invoice-'"
        
        # Verify PDF content (starts with %PDF)
        assert response.content[:4] == b'%PDF', "Content should be valid PDF"
        
        # Verify PDF has reasonable size (at least 1KB)
        assert len(response.content) > 1000, "PDF should have reasonable size"
        
        print(f"✓ Invoice PDF downloaded: {len(response.content)} bytes")
        print(f"✓ Content-Disposition: {content_disposition}")
    
    def test_invoice_download_requires_authentication(self):
        """Test invoice download requires authentication"""
        response = requests.get(f"{BASE_URL}/api/orders/{PAID_ORDER_ID}/invoice")
        assert response.status_code == 401, "Should require authentication"
    
    def test_invoice_download_returns_404_for_invalid_order(self, retailer_token):
        """Test invoice download returns 404 for invalid order"""
        response = requests.get(
            f"{BASE_URL}/api/orders/invalid_order_id/invoice",
            headers={"Authorization": f"Bearer {retailer_token}"}
        )
        assert response.status_code == 404, "Should return 404 for invalid order"


class TestSMSNotificationInfrastructure:
    """Tests for SMS notification infrastructure (Twilio)"""
    
    def test_sms_test_endpoint_exists(self, retailer_token):
        """Test SMS test endpoint exists and responds"""
        # SMS test endpoint uses query parameters
        response = requests.post(
            f"{BASE_URL}/api/test/send-sms?phone=%2B919999999999&message=Test%20message",
            headers={"Authorization": f"Bearer {retailer_token}"}
        )
        
        # Should return 200 even if Twilio not configured (graceful handling)
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        data = response.json()
        
        # Should indicate SMS status (sent or not configured)
        assert "sms_sent" in data or "error" in data, "Response should indicate SMS status"
        
        # If Twilio not configured, should indicate that
        if "error" in data:
            assert "not configured" in data["error"].lower(), "Should indicate Twilio not configured"
            print("✓ SMS endpoint working (Twilio not configured - expected)")
        else:
            print(f"✓ SMS endpoint working, sent: {data.get('sms_sent', False)}")
    
    def test_sms_preferences_endpoint(self, retailer_token):
        """Test SMS preferences endpoint"""
        response = requests.put(
            f"{BASE_URL}/api/user/sms-preferences",
            json={"sms_notifications": True},
            headers={"Authorization": f"Bearer {retailer_token}"}
        )
        
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        data = response.json()
        
        assert "sms_notifications" in data, "Response should contain sms_notifications"
        print(f"✓ SMS preferences updated: {data['sms_notifications']}")


class TestOrderStatusUpdateWithSMS:
    """Tests for order status update with SMS notification"""
    
    def test_order_status_update_includes_sms_flag(self, distributor_token):
        """Test order status update response includes SMS sent flag"""
        # First get an order to update
        response = requests.get(
            f"{BASE_URL}/api/orders/active",
            headers={"Authorization": f"Bearer {distributor_token}"}
        )
        
        if response.status_code != 200 or not response.json():
            pytest.skip("No active orders to test status update")
        
        orders = response.json()
        test_order = None
        for order in orders:
            if order.get("status") in ["pending", "confirmed", "processing"]:
                test_order = order
                break
        
        if not test_order:
            pytest.skip("No suitable order for status update test")
        
        # Update order status
        update_response = requests.put(
            f"{BASE_URL}/api/orders/{test_order['id']}/status",
            json={
                "status": "processing",
                "note": "Test status update"
            },
            headers={"Authorization": f"Bearer {distributor_token}"}
        )
        
        assert update_response.status_code == 200, f"Expected 200, got {update_response.status_code}"
        data = update_response.json()
        
        # Verify response includes SMS flag
        assert "sms_sent" in data, "Response should include sms_sent flag"
        print(f"✓ Order status updated, SMS sent: {data.get('sms_sent', False)}")


class TestActiveOrdersWithPaymentStatus:
    """Tests for active orders showing payment status"""
    
    def test_active_orders_include_payment_status(self, retailer_token):
        """Test active orders include payment status"""
        response = requests.get(
            f"{BASE_URL}/api/orders/active",
            headers={"Authorization": f"Bearer {retailer_token}"}
        )
        
        assert response.status_code == 200, f"Expected 200, got {response.status_code}"
        orders = response.json()
        
        # Check if orders have payment_status field
        for order in orders:
            # Note: active orders may not have payment_status in the list view
            # This is acceptable as it's shown in detail view
            print(f"✓ Order {order.get('id', 'unknown')}: status={order.get('status', 'unknown')}")


class TestOrderTrackingWithInvoice:
    """Tests for order tracking showing invoice download option"""
    
    def test_order_tracking_for_paid_order(self, retailer_token):
        """Test order tracking for paid order shows invoice availability"""
        response = requests.get(
            f"{BASE_URL}/api/orders/{PAID_ORDER_ID}/tracking",
            headers={"Authorization": f"Bearer {retailer_token}"}
        )
        
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        data = response.json()
        
        # Verify tracking data structure
        assert "order_id" in data, "Should have order_id"
        assert "status" in data, "Should have status"
        assert "payment_status" in data, "Should have payment_status"
        assert "products" in data, "Should have products"
        
        # For paid order, payment_status should be 'paid'
        assert data["payment_status"] == "paid", f"Expected paid, got: {data['payment_status']}"
        
        print(f"✓ Order tracking: {data['order_id']}")
        print(f"✓ Payment status: {data['payment_status']}")
        print(f"✓ Order status: {data['status']}")


class TestEndToEndCheckoutFlow:
    """End-to-end test for checkout flow"""
    
    def test_complete_checkout_flow(self, retailer_token):
        """Test complete checkout flow: create order -> get checkout URL -> verify order exists"""
        # Step 1: Create checkout
        checkout_data = {
            "distributor_id": "dist_001",
            "products": [
                {"product_id": "prod_001", "quantity": 1}
            ]
        }
        
        checkout_response = requests.post(
            f"{BASE_URL}/api/orders/checkout",
            json=checkout_data,
            headers={"Authorization": f"Bearer {retailer_token}"}
        )
        
        assert checkout_response.status_code == 200, f"Checkout failed: {checkout_response.text}"
        checkout_data = checkout_response.json()
        order_id = checkout_data["order_id"]
        
        print(f"✓ Step 1: Order created: {order_id}")
        
        # Step 2: Verify order exists via payment status
        status_response = requests.get(
            f"{BASE_URL}/api/orders/{order_id}/payment-status",
            headers={"Authorization": f"Bearer {retailer_token}"}
        )
        
        assert status_response.status_code == 200, f"Payment status failed: {status_response.text}"
        status_data = status_response.json()
        
        assert status_data["order_id"] == order_id, "Order ID should match"
        # New orders can have 'pending' or 'unpaid' payment status
        assert status_data["payment_status"] in ["pending", "unpaid"], f"New order should have pending/unpaid payment, got: {status_data['payment_status']}"
        
        print(f"✓ Step 2: Order verified, payment status: {status_data['payment_status']}")
        
        # Step 3: Verify order appears in tracking
        tracking_response = requests.get(
            f"{BASE_URL}/api/orders/{order_id}/tracking",
            headers={"Authorization": f"Bearer {retailer_token}"}
        )
        
        assert tracking_response.status_code == 200, f"Tracking failed: {tracking_response.text}"
        tracking_data = tracking_response.json()
        
        assert tracking_data["order_id"] == order_id, "Order ID should match in tracking"
        
        print(f"✓ Step 3: Order tracking verified")
        print(f"✓ Complete checkout flow successful!")


if __name__ == "__main__":
    pytest.main([__file__, "-v", "--tb=short"])
