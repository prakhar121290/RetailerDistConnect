"""
Test suite for User Registration, Login, and Form Validations
Tests the fixes for:
1. User Registration - verify new user can register with valid data
2. User Login - verify registered user can login
3. Form Validations - verify validation errors for invalid inputs
"""

import pytest
import requests
import os
import uuid
from datetime import datetime

BASE_URL = os.environ.get('REACT_APP_BACKEND_URL', '').rstrip('/')

class TestAuthRegistrationLogin:
    """Test user registration and login flows"""
    
    @pytest.fixture(autouse=True)
    def setup(self):
        """Setup test data"""
        self.unique_id = str(uuid.uuid4())[:8]
        self.test_email = f"testuser_{self.unique_id}@test.com"
        self.test_password = "test123456"
        self.test_phone = "9876543210"
        self.test_pincode = "201001"
        
    def test_register_new_user_success(self):
        """Test successful registration with valid data"""
        payload = {
            "email": self.test_email,
            "password": self.test_password,
            "name": "Test User",
            "phone": self.test_phone,
            "business_name": "Test Business",
            "address": "123 Test Street",
            "city": "Test City",
            "state": "Uttar Pradesh",
            "pincode": self.test_pincode,
            "user_type": "retailer"
        }
        
        response = requests.post(f"{BASE_URL}/api/auth/register", json=payload)
        print(f"Registration response status: {response.status_code}")
        print(f"Registration response: {response.text[:500]}")
        
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        
        data = response.json()
        assert "id" in data, "Response should contain user id"
        assert data["email"] == self.test_email, "Email should match"
        assert data["name"] == "Test User", "Name should match"
        assert data["phone"] == self.test_phone, "Phone should match"
        assert data["user_type"] == "retailer", "User type should be retailer"
        print(f"SUCCESS: User registered with id: {data['id']}")
        
    def test_login_registered_user_success(self):
        """Test login with registered user credentials"""
        # First register a user
        unique_id = str(uuid.uuid4())[:8]
        test_email = f"logintest_{unique_id}@test.com"
        
        register_payload = {
            "email": test_email,
            "password": "password123",
            "name": "Login Test User",
            "phone": "9876543211",
            "business_name": "Login Test Business",
            "address": "456 Login Street",
            "city": "Login City",
            "state": "Delhi",
            "pincode": "110001",
            "user_type": "retailer"
        }
        
        reg_response = requests.post(f"{BASE_URL}/api/auth/register", json=register_payload)
        assert reg_response.status_code == 200, f"Registration failed: {reg_response.text}"
        print(f"User registered for login test: {test_email}")
        
        # Now login
        login_payload = {
            "email": test_email,
            "password": "password123"
        }
        
        login_response = requests.post(f"{BASE_URL}/api/auth/login", json=login_payload)
        print(f"Login response status: {login_response.status_code}")
        print(f"Login response: {login_response.text[:500]}")
        
        assert login_response.status_code == 200, f"Expected 200, got {login_response.status_code}: {login_response.text}"
        
        data = login_response.json()
        assert "access_token" in data, "Response should contain access_token"
        assert "user" in data, "Response should contain user object"
        assert data["user"]["email"] == test_email, "User email should match"
        print(f"SUCCESS: User logged in, token received")
        
    def test_login_existing_retailer(self):
        """Test login with existing retailer credentials"""
        login_payload = {
            "email": "anita@littlestars.com",
            "password": "password123"
        }
        
        response = requests.post(f"{BASE_URL}/api/auth/login", json=login_payload)
        print(f"Login response status: {response.status_code}")
        
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        
        data = response.json()
        assert "access_token" in data, "Response should contain access_token"
        assert data["user"]["email"] == "anita@littlestars.com"
        print(f"SUCCESS: Existing retailer logged in")
        
    def test_login_invalid_credentials(self):
        """Test login with invalid credentials returns 401"""
        login_payload = {
            "email": "nonexistent@test.com",
            "password": "wrongpassword"
        }
        
        response = requests.post(f"{BASE_URL}/api/auth/login", json=login_payload)
        print(f"Invalid login response status: {response.status_code}")
        
        assert response.status_code == 401, f"Expected 401, got {response.status_code}"
        print(f"SUCCESS: Invalid credentials rejected with 401")
        
    def test_register_duplicate_email(self):
        """Test registration with duplicate email returns 400"""
        # First register
        unique_id = str(uuid.uuid4())[:8]
        test_email = f"duplicate_{unique_id}@test.com"
        
        payload = {
            "email": test_email,
            "password": "password123",
            "name": "Duplicate Test",
            "phone": "9876543212",
            "business_name": "Duplicate Business",
            "address": "789 Duplicate Street",
            "city": "Duplicate City",
            "state": "Maharashtra",
            "pincode": "400001",
            "user_type": "retailer"
        }
        
        # First registration should succeed
        response1 = requests.post(f"{BASE_URL}/api/auth/register", json=payload)
        assert response1.status_code == 200, f"First registration failed: {response1.text}"
        
        # Second registration with same email should fail
        response2 = requests.post(f"{BASE_URL}/api/auth/register", json=payload)
        print(f"Duplicate registration response status: {response2.status_code}")
        
        assert response2.status_code == 400, f"Expected 400, got {response2.status_code}"
        print(f"SUCCESS: Duplicate email rejected with 400")
        
    def test_register_distributor_success(self):
        """Test successful registration as distributor"""
        unique_id = str(uuid.uuid4())[:8]
        
        payload = {
            "email": f"distributor_{unique_id}@test.com",
            "password": "password123",
            "name": "Test Distributor",
            "phone": "9876543213",
            "business_name": "Test Distribution Co",
            "address": "100 Distribution Lane",
            "city": "Mumbai",
            "state": "Maharashtra",
            "pincode": "400002",
            "user_type": "distributor"
        }
        
        response = requests.post(f"{BASE_URL}/api/auth/register", json=payload)
        print(f"Distributor registration response status: {response.status_code}")
        
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        
        data = response.json()
        assert data["user_type"] == "distributor", "User type should be distributor"
        print(f"SUCCESS: Distributor registered")


class TestAuthenticatedEndpoints:
    """Test that authenticated endpoints work after login"""
    
    def test_get_current_user_info(self):
        """Test /api/auth/me endpoint returns user info"""
        # Login first
        login_payload = {
            "email": "anita@littlestars.com",
            "password": "password123"
        }
        
        login_response = requests.post(f"{BASE_URL}/api/auth/login", json=login_payload)
        assert login_response.status_code == 200, f"Login failed: {login_response.text}"
        
        token = login_response.json()["access_token"]
        
        # Get current user info
        headers = {"Authorization": f"Bearer {token}"}
        me_response = requests.get(f"{BASE_URL}/api/auth/me", headers=headers)
        
        print(f"Get me response status: {me_response.status_code}")
        
        assert me_response.status_code == 200, f"Expected 200, got {me_response.status_code}"
        
        data = me_response.json()
        assert data["email"] == "anita@littlestars.com"
        print(f"SUCCESS: /api/auth/me returns user info")
        
    def test_dashboard_stats_requires_auth(self):
        """Test dashboard stats endpoint requires authentication"""
        response = requests.get(f"{BASE_URL}/api/dashboard/stats")
        
        assert response.status_code == 401, f"Expected 401, got {response.status_code}"
        print(f"SUCCESS: Dashboard stats requires authentication")
        
    def test_dashboard_stats_with_auth(self):
        """Test dashboard stats endpoint with authentication"""
        # Login first
        login_payload = {
            "email": "anita@littlestars.com",
            "password": "password123"
        }
        
        login_response = requests.post(f"{BASE_URL}/api/auth/login", json=login_payload)
        assert login_response.status_code == 200
        
        token = login_response.json()["access_token"]
        
        # Get dashboard stats
        headers = {"Authorization": f"Bearer {token}"}
        stats_response = requests.get(f"{BASE_URL}/api/dashboard/stats", headers=headers)
        
        print(f"Dashboard stats response status: {stats_response.status_code}")
        
        assert stats_response.status_code == 200, f"Expected 200, got {stats_response.status_code}"
        
        data = stats_response.json()
        assert "user_type" in data
        print(f"SUCCESS: Dashboard stats returned for {data['user_type']}")


if __name__ == "__main__":
    pytest.main([__file__, "-v", "--tb=short"])
