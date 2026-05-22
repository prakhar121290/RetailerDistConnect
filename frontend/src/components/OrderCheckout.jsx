import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Separator } from '@/components/ui/separator';
import { toast } from 'sonner';
import axios from 'axios';
import { 
  ShoppingCart, 
  CreditCard, 
  Package, 
  MapPin,
  Loader2,
  CheckCircle,
  Shield,
  Truck
} from 'lucide-react';

const API_URL = process.env.REACT_APP_BACKEND_URL;

const OrderCheckout = ({ 
  products, // [{product_id, quantity, name, price, image}]
  distributorId,
  distributorName,
  token,
  onSuccess,
  onCancel 
}) => {
  const [loading, setLoading] = useState(false);
  const [shippingAddress, setShippingAddress] = useState('');

  // Calculate totals
  const subtotal = products.reduce((sum, p) => sum + (p.price * p.quantity), 0);
  const gst = subtotal * 0.18;
  const total = subtotal + gst;

  const handleCheckout = async () => {
    try {
      setLoading(true);
      
      const checkoutData = {
        distributor_id: distributorId,
        products: products.map(p => ({
          product_id: p.product_id,
          quantity: p.quantity
        })),
        shipping_address: shippingAddress || undefined
      };

      const response = await axios.post(
        `${API_URL}/api/orders/checkout`,
        checkoutData,
        { headers: { Authorization: `Bearer ${token}` } }
      );

      // Redirect to Stripe checkout
      if (response.data.checkout_url) {
        toast.success('Redirecting to payment...');
        window.location.href = response.data.checkout_url;
      } else {
        throw new Error('No checkout URL received');
      }

    } catch (error) {
      console.error('Checkout error:', error);
      const message = error.response?.data?.detail || 'Failed to create checkout';
      toast.error(message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6" data-testid="order-checkout">
      {/* Order Summary */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <ShoppingCart className="w-5 h-5 text-primary" />
            Order Summary
          </CardTitle>
          <p className="text-sm text-muted-foreground">
            {products.length} item{products.length > 1 ? 's' : ''} from {distributorName}
          </p>
        </CardHeader>
        <CardContent className="space-y-4">
          {products.map((item, idx) => (
            <div key={item.product_id || item.id || `co-${idx}`} className="flex items-center gap-4 p-3 bg-muted/30 rounded-lg">
              {item.image ? (
                <img 
                  src={item.image} 
                  alt={item.name}
                  className="w-16 h-16 rounded-lg object-cover"
                />
              ) : (
                <div className="w-16 h-16 bg-muted rounded-lg flex items-center justify-center">
                  <Package className="w-8 h-8 text-muted-foreground" />
                </div>
              )}
              <div className="flex-1">
                <h4 className="font-medium">{item.name}</h4>
                <p className="text-sm text-muted-foreground">Qty: {item.quantity}</p>
              </div>
              <div className="text-right">
                <p className="font-semibold">₹{(item.price * item.quantity).toLocaleString('en-IN')}</p>
                <p className="text-xs text-muted-foreground">₹{item.price.toLocaleString('en-IN')} each</p>
              </div>
            </div>
          ))}

          <Separator />

          {/* Price Breakdown */}
          <div className="space-y-2">
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">Subtotal</span>
              <span>₹{subtotal.toLocaleString('en-IN')}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">GST (18%)</span>
              <span>₹{gst.toLocaleString('en-IN', { maximumFractionDigits: 2 })}</span>
            </div>
            <Separator />
            <div className="flex justify-between font-bold text-lg">
              <span>Total</span>
              <span className="text-primary">₹{total.toLocaleString('en-IN', { maximumFractionDigits: 2 })}</span>
            </div>
          </div>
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
            placeholder="Enter your delivery address (optional - will use default from profile)"
            value={shippingAddress}
            onChange={(e) => setShippingAddress(e.target.value)}
            rows={3}
            data-testid="shipping-address"
          />
        </CardContent>
      </Card>

      {/* Trust Signals */}
      <div className="flex items-center justify-center gap-6 text-sm text-muted-foreground">
        <div className="flex items-center gap-1">
          <Shield className="w-4 h-4 text-green-500" />
          <span>Secure Payment</span>
        </div>
        <div className="flex items-center gap-1">
          <Truck className="w-4 h-4 text-blue-500" />
          <span>Fast Delivery</span>
        </div>
        <div className="flex items-center gap-1">
          <CheckCircle className="w-4 h-4 text-purple-500" />
          <span>Quality Assured</span>
        </div>
      </div>

      {/* Action Buttons */}
      <div className="flex gap-4">
        {onCancel && (
          <Button 
            variant="outline" 
            onClick={onCancel}
            className="flex-1"
            disabled={loading}
          >
            Cancel
          </Button>
        )}
        <Button 
          onClick={handleCheckout}
          className="flex-1"
          disabled={loading || products.length === 0}
          data-testid="proceed-to-payment"
        >
          {loading ? (
            <>
              <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              Processing...
            </>
          ) : (
            <>
              <CreditCard className="w-4 h-4 mr-2" />
              Pay ₹{total.toLocaleString('en-IN', { maximumFractionDigits: 0 })}
            </>
          )}
        </Button>
      </div>

      <p className="text-xs text-center text-muted-foreground">
        By proceeding, you agree to our terms of service. Payment processed securely via Stripe.
      </p>
    </div>
  );
};

export default OrderCheckout;
