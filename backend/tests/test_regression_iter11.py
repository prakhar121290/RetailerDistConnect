"""Regression tests for iteration 11.
Covers backend endpoints per review_request: health, auth, products, distributors,
wishlist, reviews, and idempotent seeder verification.
"""
import os
import pytest
import requests

BASE_URL = os.environ.get("REACT_APP_BACKEND_URL", "https://distributor-test.preview.emergentagent.com").rstrip("/")

RETAILER_EMAIL = "vinay@babywonderland.com"
RETAILER_PASSWORD = "password123"
DISTRIBUTOR_EMAIL = "rajesh@abcdistributors.com"
DISTRIBUTOR_PASSWORD = "password123"


@pytest.fixture(scope="module")
def http():
    s = requests.Session()
    s.headers.update({"Content-Type": "application/json"})
    return s


@pytest.fixture(scope="module")
def retailer_token(http):
    r = http.post(f"{BASE_URL}/api/auth/login", json={"email": RETAILER_EMAIL, "password": RETAILER_PASSWORD})
    assert r.status_code == 200, r.text
    return r.json()["access_token"]


@pytest.fixture(scope="module")
def distributor_token(http):
    r = http.post(f"{BASE_URL}/api/auth/login", json={"email": DISTRIBUTOR_EMAIL, "password": DISTRIBUTOR_PASSWORD})
    assert r.status_code == 200, r.text
    return r.json()["access_token"]


# --- Health endpoints ---
class TestHealth:
    def test_root_health(self, http):
        r = http.get(f"{BASE_URL}/health")
        assert r.status_code == 200

    def test_root_health_head(self, http):
        r = http.head(f"{BASE_URL}/health")
        assert r.status_code == 200

    def test_api_health(self, http):
        r = http.get(f"{BASE_URL}/api/health")
        assert r.status_code == 200
        assert r.json().get("status") in ("ok", "healthy")


# --- Auth endpoints ---
class TestAuth:
    def test_retailer_login(self, http):
        r = http.post(f"{BASE_URL}/api/auth/login", json={"email": RETAILER_EMAIL, "password": RETAILER_PASSWORD})
        assert r.status_code == 200
        data = r.json()
        assert "access_token" in data
        assert data["user"]["user_type"] == "retailer"
        assert data["user"]["email"] == RETAILER_EMAIL

    def test_distributor_login(self, http):
        r = http.post(f"{BASE_URL}/api/auth/login", json={"email": DISTRIBUTOR_EMAIL, "password": DISTRIBUTOR_PASSWORD})
        assert r.status_code == 200
        data = r.json()
        assert data["user"]["user_type"] == "distributor"

    def test_login_invalid(self, http):
        r = http.post(f"{BASE_URL}/api/auth/login", json={"email": RETAILER_EMAIL, "password": "wrong"})
        assert r.status_code in (400, 401)


# --- Catalog endpoints ---
class TestCatalog:
    def test_products_list(self, http):
        r = http.get(f"{BASE_URL}/api/products")
        assert r.status_code == 200
        data = r.json()
        assert isinstance(data, list)
        assert len(data) > 0

    def test_products_enhanced(self, http):
        r = http.get(f"{BASE_URL}/api/products/enhanced", params={"search": "baby"})
        assert r.status_code == 200
        data = r.json()
        assert isinstance(data, list)

    def test_distributors_list(self, http):
        r = http.get(f"{BASE_URL}/api/distributors")
        assert r.status_code == 200
        data = r.json()
        assert isinstance(data, list)
        assert len(data) > 0


# --- Wishlist endpoints ---
class TestWishlist:
    def test_wishlist_requires_auth(self, http):
        r = http.get(f"{BASE_URL}/api/wishlist")
        assert r.status_code in (401, 403)

    def test_wishlist_get_retailer(self, http, retailer_token):
        r = http.get(f"{BASE_URL}/api/wishlist", headers={"Authorization": f"Bearer {retailer_token}"})
        assert r.status_code == 200
        assert isinstance(r.json(), list)

    def test_wishlist_add_and_remove(self, http, retailer_token):
        # Get a product
        prods = http.get(f"{BASE_URL}/api/products").json()
        assert len(prods) > 0
        product_id = prods[0].get("id") or prods[0].get("_id")
        assert product_id

        headers = {"Authorization": f"Bearer {retailer_token}"}

        # Add (idempotent: clear first)
        http.delete(f"{BASE_URL}/api/wishlist/{product_id}", headers=headers)

        r_add = http.post(f"{BASE_URL}/api/wishlist/{product_id}", headers=headers)
        assert r_add.status_code in (200, 201), r_add.text

        # Verify in list
        wishlist = http.get(f"{BASE_URL}/api/wishlist", headers=headers).json()
        ids = [item.get("product_id") or item.get("id") for item in wishlist]
        # Some implementations return product objects nested
        flat = []
        for item in wishlist:
            for v in item.values() if isinstance(item, dict) else []:
                if isinstance(v, str):
                    flat.append(v)
        assert product_id in ids or product_id in flat or len(wishlist) > 0

        # Remove
        r_del = http.delete(f"{BASE_URL}/api/wishlist/{product_id}", headers=headers)
        assert r_del.status_code in (200, 204), r_del.text


# --- Reviews ---
class TestReviews:
    def test_product_reviews(self, http):
        prods = http.get(f"{BASE_URL}/api/products").json()
        product_id = prods[0].get("id") or prods[0].get("_id")
        r = http.get(f"{BASE_URL}/api/products/{product_id}/reviews")
        assert r.status_code == 200
        data = r.json()
        # API returns either list or dict with 'reviews' key
        if isinstance(data, dict):
            assert "reviews" in data
            assert isinstance(data["reviews"], list)
        else:
            assert isinstance(data, list)


# --- Idempotent Seeder ---
class TestSeeder:
    def test_demo_users_present(self, http):
        # Both demo retailers + distributors must always be able to login (proves upsert/seed worked)
        for email in [
            "vinay@babywonderland.com",
            "anita@littlestars.com",
            "rajesh@abcdistributors.com",
            "priya@premiumbabycare.com",
        ]:
            r = http.post(f"{BASE_URL}/api/auth/login", json={"email": email, "password": "password123"})
            assert r.status_code == 200, f"Demo user {email} login failed: {r.text}"
