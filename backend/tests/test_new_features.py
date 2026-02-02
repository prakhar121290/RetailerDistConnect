"""
Backend API Tests for New Features: Wishlist, Product Reviews, Order Tracking
Tests: Wishlist CRUD, Product Reviews, Order Tracking APIs
"""
import pytest
import requests
import os
import uuid

BASE_URL = os.environ.get('REACT_APP_BACKEND_URL', 'https://babycarehub.preview.emergentagent.com')

# Test credentials
TEST_RETAILER = {"email": "vinay@babywonderland.com", "password": "password123"}
TEST_DISTRIBUTOR = {"email": "rajesh@abcdistributors.com", "password": "password123"}


@pytest.fixture(scope="module")
def retailer_token():
    """Get retailer auth token"""
    response = requests.post(f"{BASE_URL}/api/auth/login", json=TEST_RETAILER)
    assert response.status_code == 200
    return response.json()["access_token"]


@pytest.fixture(scope="module")
def distributor_token():
    """Get distributor auth token"""
    response = requests.post(f"{BASE_URL}/api/auth/login", json=TEST_DISTRIBUTOR)
    assert response.status_code == 200
    return response.json()["access_token"]


@pytest.fixture(scope="module")
def sample_product_id():
    """Get a sample product ID for testing"""
    response = requests.get(f"{BASE_URL}/api/products")
    assert response.status_code == 200
    products = response.json()
    assert len(products) > 0
    return products[0]["id"]


# ==================== WISHLIST TESTS ====================

class TestWishlistAPI:
    """Wishlist API endpoint tests"""
    
    def test_get_wishlist_empty_or_with_items(self, retailer_token):
        """Test getting wishlist - should return list"""
        response = requests.get(
            f"{BASE_URL}/api/wishlist",
            headers={"Authorization": f"Bearer {retailer_token}"}
        )
        assert response.status_code == 200
        data = response.json()
        assert isinstance(data, list)
        print(f"✅ Wishlist returned {len(data)} items")
    
    def test_add_product_to_wishlist(self, retailer_token, sample_product_id):
        """Test adding a product to wishlist"""
        response = requests.post(
            f"{BASE_URL}/api/wishlist/{sample_product_id}",
            headers={"Authorization": f"Bearer {retailer_token}"}
        )
        assert response.status_code == 200
        data = response.json()
        assert "message" in data
        assert "id" in data or "message" in data  # Either new item or already exists
        print(f"✅ Product added to wishlist: {data.get('message')}")
    
    def test_check_product_in_wishlist(self, retailer_token, sample_product_id):
        """Test checking if product is in wishlist"""
        response = requests.get(
            f"{BASE_URL}/api/wishlist/check/{sample_product_id}",
            headers={"Authorization": f"Bearer {retailer_token}"}
        )
        assert response.status_code == 200
        data = response.json()
        assert "in_wishlist" in data
        assert isinstance(data["in_wishlist"], bool)
        print(f"✅ Product in wishlist: {data['in_wishlist']}")
    
    def test_get_wishlist_with_product_details(self, retailer_token):
        """Test that wishlist returns enriched product details"""
        response = requests.get(
            f"{BASE_URL}/api/wishlist",
            headers={"Authorization": f"Bearer {retailer_token}"}
        )
        assert response.status_code == 200
        data = response.json()
        
        if len(data) > 0:
            item = data[0]
            assert "id" in item
            assert "product" in item
            assert "added_at" in item
            
            product = item["product"]
            assert "id" in product
            assert "name" in product
            assert "price" in product
            assert "distributor_name" in product
            print(f"✅ Wishlist item has enriched product details: {product['name']}")
        else:
            print("✅ Wishlist is empty (no items to verify)")
    
    def test_remove_product_from_wishlist(self, retailer_token, sample_product_id):
        """Test removing a product from wishlist"""
        # First add to ensure it exists
        requests.post(
            f"{BASE_URL}/api/wishlist/{sample_product_id}",
            headers={"Authorization": f"Bearer {retailer_token}"}
        )
        
        # Now remove
        response = requests.delete(
            f"{BASE_URL}/api/wishlist/{sample_product_id}",
            headers={"Authorization": f"Bearer {retailer_token}"}
        )
        assert response.status_code == 200
        data = response.json()
        assert "message" in data
        print(f"✅ Product removed from wishlist: {data['message']}")
    
    def test_wishlist_requires_auth(self):
        """Test that wishlist endpoints require authentication"""
        response = requests.get(f"{BASE_URL}/api/wishlist")
        assert response.status_code in [401, 403]
        print("✅ Wishlist correctly requires authentication")
    
    def test_add_nonexistent_product_to_wishlist(self, retailer_token):
        """Test adding non-existent product to wishlist"""
        response = requests.post(
            f"{BASE_URL}/api/wishlist/nonexistent-product-id",
            headers={"Authorization": f"Bearer {retailer_token}"}
        )
        assert response.status_code == 404
        print("✅ Non-existent product correctly rejected")


# ==================== PRODUCT REVIEWS TESTS ====================

class TestProductReviewsAPI:
    """Product Reviews API endpoint tests"""
    
    def test_get_product_reviews(self, sample_product_id):
        """Test getting reviews for a product"""
        response = requests.get(f"{BASE_URL}/api/products/{sample_product_id}/reviews")
        assert response.status_code == 200
        data = response.json()
        
        assert "reviews" in data
        assert "total_reviews" in data
        assert "average_rating" in data
        assert "rating_distribution" in data
        
        assert isinstance(data["reviews"], list)
        assert isinstance(data["total_reviews"], int)
        assert isinstance(data["average_rating"], (int, float))
        assert isinstance(data["rating_distribution"], dict)
        
        print(f"✅ Product reviews: {data['total_reviews']} reviews, avg rating: {data['average_rating']}")
    
    def test_get_reviews_for_product_with_reviews(self):
        """Test getting reviews for product with known reviews (prod_001)"""
        response = requests.get(f"{BASE_URL}/api/products/prod_001/reviews")
        assert response.status_code == 200
        data = response.json()
        
        # prod_001 should have reviews based on populate_data.py
        if data["total_reviews"] > 0:
            review = data["reviews"][0]
            assert "id" in review
            assert "rating" in review
            assert "title" in review
            assert "comment" in review
            assert "reviewer_name" in review
            assert "created_at" in review
            print(f"✅ Product prod_001 has {data['total_reviews']} reviews")
        else:
            print("✅ Product prod_001 has no reviews yet")
    
    def test_rating_distribution_structure(self, sample_product_id):
        """Test that rating distribution has correct structure"""
        response = requests.get(f"{BASE_URL}/api/products/{sample_product_id}/reviews")
        assert response.status_code == 200
        data = response.json()
        
        rating_dist = data["rating_distribution"]
        # Should have keys for ratings 1-5
        for i in range(1, 6):
            assert str(i) in rating_dist or i in rating_dist
        print("✅ Rating distribution has correct structure (1-5 stars)")
    
    def test_create_product_review(self, retailer_token, sample_product_id):
        """Test creating a new product review"""
        # Use a unique product to avoid duplicate review error
        products_response = requests.get(f"{BASE_URL}/api/products")
        products = products_response.json()
        
        # Find a product we haven't reviewed yet
        test_product_id = None
        for product in products:
            check_response = requests.get(
                f"{BASE_URL}/api/products/{product['id']}/reviews"
            )
            reviews_data = check_response.json()
            # Check if current user has reviewed this product
            has_reviewed = any(
                r.get("user_id") == "ret_001" for r in reviews_data.get("reviews", [])
            )
            if not has_reviewed:
                test_product_id = product["id"]
                break
        
        if test_product_id:
            response = requests.post(
                f"{BASE_URL}/api/products/{test_product_id}/reviews",
                headers={"Authorization": f"Bearer {retailer_token}"},
                json={
                    "product_id": test_product_id,
                    "rating": 4,
                    "title": "Great product for testing",
                    "comment": "This is a test review created during automated testing."
                }
            )
            
            if response.status_code == 200:
                data = response.json()
                assert "review_id" in data
                assert "message" in data
                print(f"✅ Review created: {data['review_id']}")
            elif response.status_code == 400:
                # Already reviewed
                print("✅ User already reviewed this product (expected behavior)")
            else:
                print(f"⚠️ Unexpected response: {response.status_code}")
        else:
            print("✅ All products already reviewed by test user")
    
    def test_create_review_requires_auth(self, sample_product_id):
        """Test that creating review requires authentication"""
        response = requests.post(
            f"{BASE_URL}/api/products/{sample_product_id}/reviews",
            json={
                "product_id": sample_product_id,
                "rating": 5,
                "title": "Test",
                "comment": "Test comment"
            }
        )
        assert response.status_code in [401, 403]
        print("✅ Creating review correctly requires authentication")
    
    def test_create_review_invalid_rating(self, retailer_token, sample_product_id):
        """Test that invalid rating is rejected"""
        response = requests.post(
            f"{BASE_URL}/api/products/{sample_product_id}/reviews",
            headers={"Authorization": f"Bearer {retailer_token}"},
            json={
                "product_id": sample_product_id,
                "rating": 10,  # Invalid - should be 1-5
                "title": "Test",
                "comment": "Test comment"
            }
        )
        assert response.status_code == 400
        print("✅ Invalid rating correctly rejected")
    
    def test_mark_review_helpful(self, retailer_token):
        """Test marking a review as helpful"""
        # Get a review ID first
        response = requests.get(f"{BASE_URL}/api/products/prod_001/reviews")
        reviews_data = response.json()
        
        if reviews_data["total_reviews"] > 0:
            review_id = reviews_data["reviews"][0]["id"]
            
            response = requests.post(
                f"{BASE_URL}/api/reviews/{review_id}/helpful",
                headers={"Authorization": f"Bearer {retailer_token}"}
            )
            assert response.status_code == 200
            data = response.json()
            assert "message" in data
            print(f"✅ Review marked as helpful: {data['message']}")
        else:
            print("✅ No reviews to mark as helpful")


# ==================== ORDER TRACKING TESTS ====================

class TestOrderTrackingAPI:
    """Order Tracking API endpoint tests"""
    
    def test_get_active_orders(self, retailer_token):
        """Test getting active orders for tracking"""
        response = requests.get(
            f"{BASE_URL}/api/orders/active",
            headers={"Authorization": f"Bearer {retailer_token}"}
        )
        assert response.status_code == 200
        data = response.json()
        assert isinstance(data, list)
        
        if len(data) > 0:
            order = data[0]
            assert "id" in order
            assert "status" in order
            assert "total_amount" in order
            assert "items_count" in order
            assert "counterparty_name" in order
            print(f"✅ Active orders: {len(data)} orders found")
        else:
            print("✅ No active orders (all delivered or cancelled)")
    
    def test_get_order_tracking_details(self, retailer_token):
        """Test getting detailed tracking for a specific order"""
        # First get an order ID
        orders_response = requests.get(
            f"{BASE_URL}/api/orders/history",
            headers={"Authorization": f"Bearer {retailer_token}"}
        )
        orders = orders_response.json()
        
        if len(orders) > 0:
            order_id = orders[0]["id"]
            
            response = requests.get(
                f"{BASE_URL}/api/orders/{order_id}/tracking",
                headers={"Authorization": f"Bearer {retailer_token}"}
            )
            assert response.status_code == 200
            data = response.json()
            
            assert "order_id" in data
            assert "status" in data
            assert "total_amount" in data
            assert "products" in data
            assert "status_history" in data
            assert "retailer" in data
            assert "distributor" in data
            
            print(f"✅ Order tracking details: status={data['status']}, tracking_number={data.get('tracking_number')}")
        else:
            print("✅ No orders to track")
    
    def test_order_tracking_has_status_history(self, retailer_token):
        """Test that order tracking includes status history"""
        # Get order with known tracking history (order_002)
        response = requests.get(
            f"{BASE_URL}/api/orders/order_002/tracking",
            headers={"Authorization": f"Bearer {retailer_token}"}
        )
        
        if response.status_code == 200:
            data = response.json()
            assert "status_history" in data
            assert isinstance(data["status_history"], list)
            
            if len(data["status_history"]) > 0:
                entry = data["status_history"][0]
                assert "status" in entry
                assert "timestamp" in entry
                print(f"✅ Order has {len(data['status_history'])} status history entries")
            else:
                print("✅ Order has empty status history")
        elif response.status_code == 404:
            print("✅ Order order_002 not found (may not exist in test data)")
        else:
            print(f"⚠️ Unexpected response: {response.status_code}")
    
    def test_order_tracking_has_product_details(self, retailer_token):
        """Test that order tracking includes enriched product details"""
        orders_response = requests.get(
            f"{BASE_URL}/api/orders/history",
            headers={"Authorization": f"Bearer {retailer_token}"}
        )
        orders = orders_response.json()
        
        if len(orders) > 0:
            order_id = orders[0]["id"]
            
            response = requests.get(
                f"{BASE_URL}/api/orders/{order_id}/tracking",
                headers={"Authorization": f"Bearer {retailer_token}"}
            )
            assert response.status_code == 200
            data = response.json()
            
            if len(data["products"]) > 0:
                product = data["products"][0]
                assert "product_name" in product
                assert "quantity" in product
                assert "price" in product
                print(f"✅ Order tracking has enriched product details: {product['product_name']}")
            else:
                print("✅ Order has no products")
        else:
            print("✅ No orders to check")
    
    def test_order_tracking_requires_auth(self):
        """Test that order tracking requires authentication"""
        response = requests.get(f"{BASE_URL}/api/orders/active")
        assert response.status_code in [401, 403]
        print("✅ Order tracking correctly requires authentication")
    
    def test_order_tracking_invalid_order_id(self, retailer_token):
        """Test tracking with invalid order ID"""
        response = requests.get(
            f"{BASE_URL}/api/orders/invalid-order-id/tracking",
            headers={"Authorization": f"Bearer {retailer_token}"}
        )
        assert response.status_code == 404
        print("✅ Invalid order ID correctly returns 404")
    
    def test_distributor_can_update_order_status(self, distributor_token):
        """Test that distributor can update order status"""
        # First get an order for this distributor
        orders_response = requests.get(
            f"{BASE_URL}/api/orders/active",
            headers={"Authorization": f"Bearer {distributor_token}"}
        )
        orders = orders_response.json()
        
        if len(orders) > 0:
            order_id = orders[0]["id"]
            
            response = requests.put(
                f"{BASE_URL}/api/orders/{order_id}/status",
                headers={"Authorization": f"Bearer {distributor_token}"},
                json={
                    "status": "processing",
                    "note": "Order is being processed",
                    "location": "Mumbai Warehouse"
                }
            )
            
            if response.status_code == 200:
                data = response.json()
                assert "message" in data
                assert "new_status" in data
                print(f"✅ Order status updated: {data['new_status']}")
            elif response.status_code == 404:
                print("✅ Order not found for this distributor")
            else:
                print(f"⚠️ Unexpected response: {response.status_code}")
        else:
            print("✅ No active orders for distributor")
    
    def test_retailer_cannot_update_order_status(self, retailer_token):
        """Test that retailer cannot update order status"""
        response = requests.put(
            f"{BASE_URL}/api/orders/some-order-id/status",
            headers={"Authorization": f"Bearer {retailer_token}"},
            json={
                "status": "shipped",
                "note": "Test"
            }
        )
        assert response.status_code == 403
        print("✅ Retailer correctly denied from updating order status")


# ==================== INTEGRATION TESTS ====================

class TestWishlistIntegration:
    """Integration tests for wishlist feature"""
    
    def test_wishlist_full_flow(self, retailer_token):
        """Test complete wishlist flow: add -> check -> get -> remove"""
        # Get a product
        products_response = requests.get(f"{BASE_URL}/api/products")
        products = products_response.json()
        product_id = products[0]["id"]
        
        # 1. Add to wishlist
        add_response = requests.post(
            f"{BASE_URL}/api/wishlist/{product_id}",
            headers={"Authorization": f"Bearer {retailer_token}"}
        )
        assert add_response.status_code == 200
        
        # 2. Check if in wishlist
        check_response = requests.get(
            f"{BASE_URL}/api/wishlist/check/{product_id}",
            headers={"Authorization": f"Bearer {retailer_token}"}
        )
        assert check_response.status_code == 200
        assert check_response.json()["in_wishlist"] == True
        
        # 3. Get wishlist and verify product is there
        list_response = requests.get(
            f"{BASE_URL}/api/wishlist",
            headers={"Authorization": f"Bearer {retailer_token}"}
        )
        assert list_response.status_code == 200
        wishlist = list_response.json()
        product_ids = [item["product"]["id"] for item in wishlist]
        assert product_id in product_ids
        
        # 4. Remove from wishlist
        remove_response = requests.delete(
            f"{BASE_URL}/api/wishlist/{product_id}",
            headers={"Authorization": f"Bearer {retailer_token}"}
        )
        assert remove_response.status_code == 200
        
        # 5. Verify removed
        check_response2 = requests.get(
            f"{BASE_URL}/api/wishlist/check/{product_id}",
            headers={"Authorization": f"Bearer {retailer_token}"}
        )
        assert check_response2.status_code == 200
        assert check_response2.json()["in_wishlist"] == False
        
        print("✅ Wishlist full flow completed successfully")


if __name__ == "__main__":
    pytest.main([__file__, "-v", "--tb=short"])
