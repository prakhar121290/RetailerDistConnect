import { useState, useEffect } from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import axios from "axios";
import { Toaster } from "sonner";
import "@/App.css";

// Components
import ErrorBoundary from "@/components/ErrorBoundary";
import LandingPage from "@/components/LandingPage";
import AuthModal from "@/components/AuthModal";
import Dashboard from "@/components/Dashboard";
import Marketplace from "@/components/Marketplace";
import ProductDetail from "@/components/ProductDetail";
import Messages from "@/components/Messages";
import Profile from "@/components/Profile";
import PaymentSuccess from "@/components/PaymentSuccess";
import PaymentCancel from "@/components/PaymentCancel";
import SubscriptionPlans from "@/components/SubscriptionPlans";
import Orders from "@/components/Orders";
import WishlistPage from "@/components/WishlistPage";
import OrderPaymentSuccess from "@/components/OrderPaymentSuccess";
import OrderPaymentCancel from "@/components/OrderPaymentCancel";
import ProductManagement from "@/components/ProductManagement";
import UserDirectory from "@/components/UserDirectory";
import CheckoutPage from "@/components/CheckoutPage";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

// Setup axios defaults
axios.defaults.baseURL = API;

function App() {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showAuth, setShowAuth] = useState(false);

  useEffect(() => {
    checkAuth();
  }, []);

  const checkAuth = async () => {
    const storedToken = localStorage.getItem('token');
    if (storedToken) {
      try {
        axios.defaults.headers.common['Authorization'] = `Bearer ${storedToken}`;
        const response = await axios.get('/auth/me');
        setUser(response.data);
        setToken(storedToken);
      } catch (error) {
        localStorage.removeItem('token');
        delete axios.defaults.headers.common['Authorization'];
      }
    }
    setLoading(false);
  };

  const handleLogin = (userData, newToken) => {
    localStorage.setItem('token', newToken);
    axios.defaults.headers.common['Authorization'] = `Bearer ${newToken}`;
    setUser(userData);
    setToken(newToken);
    setShowAuth(false);
  };

  const handleLogout = () => {
    localStorage.removeItem('token');
    delete axios.defaults.headers.common['Authorization'];
    setUser(null);
    setToken(null);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-hero-gradient flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-4 border-primary border-t-transparent"></div>
      </div>
    );
  }

  return (
    <ErrorBoundary>
      <div className="App min-h-screen bg-background">
        <BrowserRouter>
          <Routes>
          <Route 
            path="/" 
            element={
              user ? 
                <Navigate to="/dashboard" replace /> : 
                <LandingPage onGetStarted={() => setShowAuth(true)} />
            } 
          />
          <Route 
            path="/dashboard" 
            element={
              user ? 
                <Dashboard user={user} onLogout={handleLogout} token={token} /> : 
                <Navigate to="/" replace />
            } 
          />
          <Route 
            path="/marketplace" 
            element={
              user ? 
                <Marketplace user={user} onLogout={handleLogout} token={token} /> : 
                <Navigate to="/" replace />
            } 
          />
          <Route 
            path="/product/:id" 
            element={
              user ? 
                <ProductDetail user={user} onLogout={handleLogout} token={token} /> : 
                <Navigate to="/" replace />
            } 
          />
          <Route 
            path="/messages" 
            element={
              user ? 
                <Messages user={user} onLogout={handleLogout} /> : 
                <Navigate to="/" replace />
            } 
          />
          <Route 
            path="/profile" 
            element={
              user ? 
                <Profile user={user} onLogout={handleLogout} /> : 
                <Navigate to="/" replace />
            } 
          />
          <Route 
            path="/payment/success" 
            element={
              user ? 
                <PaymentSuccess user={user} onLogout={handleLogout} /> : 
                <Navigate to="/" replace />
            } 
          />
          <Route 
            path="/payment/cancel" 
            element={
              user ? 
                <PaymentCancel user={user} onLogout={handleLogout} /> : 
                <Navigate to="/" replace />
            } 
          />
          <Route 
            path="/subscription" 
            element={
              user ? 
                <SubscriptionPlans user={user} onLogout={handleLogout} /> : 
                <Navigate to="/" replace />
            } 
          />
          <Route 
            path="/subscription/success" 
            element={
              user ? 
                <PaymentSuccess user={user} onLogout={handleLogout} /> : 
                <Navigate to="/" replace />
            } 
          />
          <Route 
            path="/subscription/cancel" 
            element={
              user ? 
                <PaymentCancel user={user} onLogout={handleLogout} /> : 
                <Navigate to="/" replace />
            } 
          />
          <Route 
            path="/orders" 
            element={
              user ? 
                <Orders user={user} onLogout={handleLogout} token={token} /> : 
                <Navigate to="/" replace />
            } 
          />
          <Route 
            path="/wishlist" 
            element={
              user ? 
                <WishlistPage user={user} onLogout={handleLogout} token={token} /> : 
                <Navigate to="/" replace />
            } 
          />
          <Route 
            path="/orders/payment/success" 
            element={
              user ? 
                <OrderPaymentSuccess user={user} onLogout={handleLogout} token={token} /> : 
                <Navigate to="/" replace />
            } 
          />
          <Route 
            path="/orders/payment/cancel" 
            element={
              user ? 
                <OrderPaymentCancel user={user} onLogout={handleLogout} /> : 
                <Navigate to="/" replace />
            } 
          />
          <Route 
            path="/products/manage" 
            element={
              user ? 
                <ProductManagement user={user} onLogout={handleLogout} token={token} /> : 
                <Navigate to="/" replace />
            } 
          />
          <Route 
            path="/directory" 
            element={
              user ? 
                <UserDirectory user={user} onLogout={handleLogout} token={token} /> : 
                <Navigate to="/" replace />
            } 
          />
          <Route 
            path="/checkout" 
            element={
              user ? 
                <CheckoutPage user={user} onLogout={handleLogout} token={token} /> : 
                <Navigate to="/" replace />
            } 
          />
        </Routes>
      </BrowserRouter>

      {showAuth && (
        <AuthModal 
          isOpen={showAuth}
          onClose={() => setShowAuth(false)}
          onLogin={handleLogin}
        />
      )}

      <Toaster 
        position="top-right"
        toastOptions={{
          style: {
            background: '#FFFFFF',
            color: '#3D405B',
            border: '1px solid #EDE0D4',
            borderRadius: '1.5rem',
            fontSize: '14px',
            fontFamily: 'Manrope, sans-serif'
          }
        }}
      />
    </div>
    </ErrorBoundary>
  );
}

export default App;