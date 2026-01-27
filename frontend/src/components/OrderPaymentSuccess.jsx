import React, { useEffect, useState } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';
import axios from 'axios';
import { CheckCircle, Package, FileText, Loader2 } from 'lucide-react';
import Navbar from './Navbar';

const API_URL = process.env.REACT_APP_BACKEND_URL;

const OrderPaymentSuccess = ({ user, onLogout, token }) => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [orderDetails, setOrderDetails] = useState(null);

  const orderId = searchParams.get('order_id');

  useEffect(() => {
    if (orderId && token) {
      verifyPayment();
    }
  }, [orderId, token]);

  const verifyPayment = async () => {
    try {
      setLoading(true);
      // Check payment status
      const response = await axios.get(
        `${API_URL}/api/orders/${orderId}/payment-status`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      
      setOrderDetails(response.data);
      
      if (response.data.payment_status === 'paid') {
        toast.success('Payment successful! Your order has been confirmed.');
      }
    } catch (error) {
      console.error('Error verifying payment:', error);
      toast.error('Failed to verify payment status');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <Navbar user={user} onLogout={onLogout} currentPage="orders" />
      
      <main className="px-6 lg:px-8 py-12">
        <div className="max-w-lg mx-auto">
          <Card className="text-center" data-testid="order-payment-success">
            <CardContent className="py-12 space-y-6">
              {loading ? (
                <div className="flex flex-col items-center gap-4">
                  <Loader2 className="w-12 h-12 animate-spin text-primary" />
                  <p className="text-muted-foreground">Verifying payment...</p>
                </div>
              ) : (
                <>
                  <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mx-auto">
                    <CheckCircle className="w-10 h-10 text-green-600" />
                  </div>
                  
                  <div className="space-y-2">
                    <h1 className="text-2xl font-bold text-foreground">Payment Successful!</h1>
                    <p className="text-muted-foreground">
                      Your order has been confirmed and is being processed.
                    </p>
                  </div>

                  {orderId && (
                    <div className="bg-muted/50 rounded-lg p-4 space-y-1">
                      <p className="text-sm text-muted-foreground">Order ID</p>
                      <p className="font-mono font-semibold">{orderId.slice(0, 8).toUpperCase()}</p>
                    </div>
                  )}

                  <div className="text-sm text-muted-foreground">
                    <p>You will receive SMS updates as your order progresses.</p>
                    <p>Invoice is available for download from order details.</p>
                  </div>

                  <div className="flex flex-col sm:flex-row gap-3 pt-4">
                    <Button 
                      onClick={() => navigate('/orders')}
                      className="flex-1"
                      data-testid="view-orders-btn"
                    >
                      <Package className="w-4 h-4 mr-2" />
                      Track Order
                    </Button>
                    <Button 
                      variant="outline"
                      onClick={() => navigate('/marketplace')}
                      className="flex-1"
                    >
                      Continue Shopping
                    </Button>
                  </div>
                </>
              )}
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  );
};

export default OrderPaymentSuccess;
