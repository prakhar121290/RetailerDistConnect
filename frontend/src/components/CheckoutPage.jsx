import React, { useState, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Separator } from '@/components/ui/separator';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { toast } from 'sonner';
import axios from 'axios';
import Navbar from './Navbar';
import { 
  ShoppingCart, 
  CreditCard, 
  Package, 
  MapPin,
  Loader2,
  CheckCircle,
  Shield,
  Truck,
  ArrowLeft,
  Wallet,
  Building,
  Minus,
  Plus,
  Trash2
} from 'lucide-react';

const API_URL = process.env.REACT_APP_BACKEND_URL;

const CheckoutPage = ({ user, onLogout, token }) => {
  const location = useLocation();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState('online');
  const [shippingAddress, setShippingAddress] = useState(user?.address || '');
  
  // Get cart items from location state
  const [cartItems, setCartItems] = useState(location.state?.items || []);
  const distributorId = location.state?.distributorId;
  const distributorName = location.state?.distributorName;
  const isReorder = location.state?.isReorder || false;

  useEffect(() => {
    if (!cartItems.length && !location.state) {
      toast.error('No items in cart');
      navigate('/marketplace');
    }
  }, [cartItems, location.state, navigate]);

  // Calculate totals
  const subtotal = cartItems.reduce((sum, item) => sum + (item.price * item.quantity), 0);
  const gst = subtotal * 0.18;
  const total = subtotal + gst;

  const updateQuantity = (index, newQuantity) => {
    if (newQuantity < 1) return;
    const updated = [...cartItems];
    updated[index].quantity = newQuantity;
    setCartItems(updated);
  };

  const removeItem = (index) => {
    if (cartItems.length === 1) {
      toast.error('Cannot remove the last item. Go back to cancel order.');
      return;
    }
    const updated = cartItems.filter((_, i) => i !== index);
    setCartItems(updated);
    toast.success('Item removed from cart');
  };

  const handleCheckout = async () => {
    if (!cartItems.length) {
      toast.error('No items in cart');
      return;
    }

    if (!shippingAddress.trim()) {
      toast.error('Please enter a shipping address');
      return;
    }

    try {
      setLoading(true);
      
      const checkoutData = {
        distributor_id: distributorId,
        products: cartItems.map(item => ({
          product_id: item.product_id || item.id,
          quantity: item.quantity
        })),
        shipping_address: shippingAddress
      };

      if (paymentMethod === 'online') {
        // Online payment via Stripe
        const response = await axios.post(
          `${API_URL}/api/orders/checkout`,
          checkoutData,
          { headers: { Authorization: `Bearer ${token}` } }
        );

        if (response.data.checkout_url) {
          toast.success('Redirecting to secure payment...');
          window.location.href = response.data.checkout_url;
        } else {
          throw new Error('No checkout URL received');
        }
      } else {
        // Cash on delivery - create order directly
        const response = await axios.post(
          `${API_URL}/api/orders/create`,
          { ...checkoutData, payment_method: 'cod' },
          { headers: { Authorization: `Bearer ${token}` } }
        );

        toast.success('Order placed successfully!');
        navigate('/orders/payment/success', { 
          state: { 
            orderId: response.data.id,
            paymentMethod: 'cod'
          } 
        });
      }

    } catch (error) {
      console.error('Checkout error:', error);
      const message = error.response?.data?.detail || 'Failed to process checkout';
      toast.error(message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-background pb-20 md:pb-0">
      <Navbar user={user} onLogout={onLogout} currentPage="checkout" />
      
      <main className="px-6 lg:px-8 py-8">
        <div className="max-w-4xl mx-auto space-y-6">
          {/* Header */}
          <div className="flex items-center gap-4">
            <Button 
              variant="ghost" 
              onClick={() => navigate(-1)}
              className="p-2"
            >
              <ArrowLeft className="w-5 h-5" />
            </Button>
            <div>
              <h1 className="font-heading text-2xl md:text-3xl font-bold text-foreground">Checkout</h1>
              <p className="text-muted-foreground">
                {isReorder ? 'Reorder' : 'Complete your order'} from {distributorName}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Left Column - Order Items & Shipping */}
            <div className="lg:col-span-2 space-y-6">
              {/* Order Items */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-lg">
                    <ShoppingCart className="w-5 h-5 text-primary" />
                    Order Items ({cartItems.length})
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  {cartItems.map((item, idx) => (
                    <div key={item.product_id || item.id || `cart-${idx}`} className="flex items-center gap-4 p-3 bg-muted/30 rounded-xl" data-testid={`cart-item-${idx}`}>
                      {item.image ? (
                        <img 
                          src={item.image} 
                          alt={item.name}
                          className="w-20 h-20 rounded-lg object-cover"
                        />
                      ) : (
                        <div className="w-20 h-20 bg-muted rounded-lg flex items-center justify-center">
                          <Package className="w-10 h-10 text-muted-foreground" />
                        </div>
                      )}
                      <div className="flex-1 min-w-0">
                        <h4 className="font-medium line-clamp-1">{item.name}</h4>
                        <p className="text-sm text-muted-foreground">₹{item.price.toLocaleString('en-IN')} per unit</p>
                        
                        {/* Quantity Controls */}
                        <div className="flex items-center gap-2 mt-2">
                          <Button 
                            variant="outline" 
                            size="icon" 
                            className="h-8 w-8"
                            onClick={() => updateQuantity(idx, item.quantity - 1)}
                          >
                            <Minus className="w-4 h-4" />
                          </Button>
                          <span className="w-12 text-center font-medium">{item.quantity}</span>
                          <Button 
                            variant="outline" 
                            size="icon" 
                            className="h-8 w-8"
                            onClick={() => updateQuantity(idx, item.quantity + 1)}
                          >
                            <Plus className="w-4 h-4" />
                          </Button>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="font-bold text-lg">₹{(item.price * item.quantity).toLocaleString('en-IN')}</p>
                        <Button 
                          variant="ghost" 
                          size="sm"
                          className="text-red-500 hover:text-red-600 mt-1"
                          onClick={() => removeItem(idx)}
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    </div>
                  ))}
                </CardContent>
              </Card>

              {/* Shipping Address */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-lg">
                    <MapPin className="w-5 h-5 text-primary" />
                    Shipping Address
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <Textarea
                    placeholder="Enter your complete delivery address"
                    value={shippingAddress}
                    onChange={(e) => setShippingAddress(e.target.value)}
                    rows={3}
                    className="resize-none"
                    data-testid="checkout-shipping-address"
                  />
                </CardContent>
              </Card>

              {/* Payment Method */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-lg">
                    <CreditCard className="w-5 h-5 text-primary" />
                    Payment Method
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <RadioGroup value={paymentMethod} onValueChange={setPaymentMethod} className="space-y-3">
                    <div className={`flex items-center space-x-3 p-4 border rounded-xl cursor-pointer transition-colors ${
                      paymentMethod === 'online' ? 'border-primary bg-primary/5' : 'hover:border-primary/50'
                    }`}>
                      <RadioGroupItem value="online" id="online" />
                      <Label htmlFor="online" className="flex-1 cursor-pointer">
                        <div className="flex items-center gap-3">
                          <CreditCard className="w-5 h-5 text-blue-500" />
                          <div>
                            <p className="font-medium">Pay Online (Recommended)</p>
                            <p className="text-sm text-muted-foreground">Secure payment via Stripe - Cards, UPI, Net Banking</p>
                          </div>
                        </div>
                      </Label>
                      <Badge className="bg-green-100 text-green-700">Instant</Badge>
                    </div>
                    
                    <div className={`flex items-center space-x-3 p-4 border rounded-xl cursor-pointer transition-colors ${
                      paymentMethod === 'cod' ? 'border-primary bg-primary/5' : 'hover:border-primary/50'
                    }`}>
                      <RadioGroupItem value="cod" id="cod" />
                      <Label htmlFor="cod" className="flex-1 cursor-pointer">
                        <div className="flex items-center gap-3">
                          <Wallet className="w-5 h-5 text-orange-500" />
                          <div>
                            <p className="font-medium">Cash on Delivery</p>
                            <p className="text-sm text-muted-foreground">Pay when you receive the order</p>
                          </div>
                        </div>
                      </Label>
                    </div>
                  </RadioGroup>
                </CardContent>
              </Card>
            </div>

            {/* Right Column - Order Summary */}
            <div className="space-y-6">
              <Card className="sticky top-24">
                <CardHeader>
                  <CardTitle className="text-lg">Order Summary</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-2">
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">Subtotal ({cartItems.reduce((sum, i) => sum + i.quantity, 0)} items)</span>
                      <span>₹{subtotal.toLocaleString('en-IN')}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">GST (18%)</span>
                      <span>₹{gst.toLocaleString('en-IN', { maximumFractionDigits: 2 })}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">Shipping</span>
                      <span className="text-green-600">Free</span>
                    </div>
                  </div>
                  
                  <Separator />
                  
                  <div className="flex justify-between font-bold text-xl">
                    <span>Total</span>
                    <span className="text-primary">₹{total.toLocaleString('en-IN', { maximumFractionDigits: 0 })}</span>
                  </div>

                  <Button 
                    onClick={handleCheckout}
                    className="w-full btn-primary py-6 text-lg"
                    disabled={loading || cartItems.length === 0}
                    data-testid="place-order-btn"
                  >
                    {loading ? (
                      <>
                        <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                        Processing...
                      </>
                    ) : paymentMethod === 'online' ? (
                      <>
                        <CreditCard className="w-5 h-5 mr-2" />
                        Pay ₹{total.toLocaleString('en-IN', { maximumFractionDigits: 0 })}
                      </>
                    ) : (
                      <>
                        <CheckCircle className="w-5 h-5 mr-2" />
                        Place Order (COD)
                      </>
                    )}
                  </Button>

                  {/* Trust Signals */}
                  <div className="grid grid-cols-2 gap-3 pt-4">
                    <div className="flex items-center gap-2 text-xs text-muted-foreground">
                      <Shield className="w-4 h-4 text-green-500" />
                      <span>Secure Payment</span>
                    </div>
                    <div className="flex items-center gap-2 text-xs text-muted-foreground">
                      <Truck className="w-4 h-4 text-blue-500" />
                      <span>Fast Delivery</span>
                    </div>
                    <div className="flex items-center gap-2 text-xs text-muted-foreground">
                      <CheckCircle className="w-4 h-4 text-purple-500" />
                      <span>Quality Assured</span>
                    </div>
                    <div className="flex items-center gap-2 text-xs text-muted-foreground">
                      <Building className="w-4 h-4 text-orange-500" />
                      <span>Verified Seller</span>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};

export default CheckoutPage;
