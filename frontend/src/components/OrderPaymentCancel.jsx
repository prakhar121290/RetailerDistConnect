import React from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { XCircle, ShoppingCart, RotateCcw } from 'lucide-react';
import Navbar from './Navbar';

const OrderPaymentCancel = ({ user, onLogout }) => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const orderId = searchParams.get('order_id');

  return (
    <div className="min-h-screen bg-background">
      <Navbar user={user} onLogout={onLogout} currentPage="orders" />
      
      <main className="px-6 lg:px-8 py-12">
        <div className="max-w-lg mx-auto">
          <Card className="text-center" data-testid="order-payment-cancel">
            <CardContent className="py-12 space-y-6">
              <div className="w-20 h-20 bg-red-100 rounded-full flex items-center justify-center mx-auto">
                <XCircle className="w-10 h-10 text-red-600" />
              </div>
              
              <div className="space-y-2">
                <h1 className="text-2xl font-bold text-foreground">Payment Cancelled</h1>
                <p className="text-muted-foreground">
                  Your payment was cancelled. No charges have been made.
                </p>
              </div>

              {orderId && (
                <div className="bg-muted/50 rounded-lg p-4 space-y-1">
                  <p className="text-sm text-muted-foreground">Order ID (Pending)</p>
                  <p className="font-mono font-semibold">{orderId.slice(0, 8).toUpperCase()}</p>
                </div>
              )}

              <div className="text-sm text-muted-foreground">
                <p>Your order is saved and you can complete payment anytime.</p>
                <p>Items in your cart are reserved for 24 hours.</p>
              </div>

              <div className="flex flex-col sm:flex-row gap-3 pt-4">
                <Button 
                  onClick={() => navigate('/marketplace')}
                  className="flex-1"
                >
                  <ShoppingCart className="w-4 h-4 mr-2" />
                  Back to Shopping
                </Button>
                <Button 
                  variant="outline"
                  onClick={() => navigate('/orders')}
                  className="flex-1"
                >
                  <RotateCcw className="w-4 h-4 mr-2" />
                  View Orders
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  );
};

export default OrderPaymentCancel;
