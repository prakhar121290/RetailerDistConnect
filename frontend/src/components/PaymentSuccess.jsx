import React, { useState, useEffect } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { toast } from 'sonner';
import axios from 'axios';
import { 
  CheckCircle, 
  Home, 
  Package, 
  Clock,
  IndianRupee,
  Download,
  Share2,
  MessageCircle
} from 'lucide-react';
import Navbar from './Navbar';

const PaymentSuccess = ({ user, onLogout }) => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const [paymentDetails, setPaymentDetails] = useState(null);
  const [loading, setLoading] = useState(true);
  const sessionId = searchParams.get('session_id');

  useEffect(() => {
    if (sessionId) {
      checkPaymentStatus();
    } else {
      navigate('/dashboard');
    }
  }, [sessionId]);

  const checkPaymentStatus = async () => {
    let attempts = 0;
    const maxAttempts = 5;
    const pollInterval = 2000; // 2 seconds

    const poll = async () => {
      if (attempts >= maxAttempts) {
        setLoading(false);
        toast.error('Payment status check timed out. Please check your email for confirmation.');
        return;
      }

      try {
        const response = await axios.get(`/payments/status/${sessionId}`);
        
        if (response.data.payment_status === 'paid') {
          setPaymentDetails({
            amount: response.data.amount,
            currency: response.data.currency,
            status: response.data.payment_status,
            sessionId: sessionId,
            orderId: `ORD-${sessionId.slice(-8).toUpperCase()}`,
            timestamp: new Date()
          });
          setLoading(false);
          toast.success('Payment confirmed successfully!');
          return;
        } else if (response.data.status === 'expired') {
          setLoading(false);
          toast.error('Payment session expired.');
          navigate('/dashboard');
          return;
        }

        // If payment is still pending, continue polling
        attempts++;
        setTimeout(poll, pollInterval);
      } catch (error) {
        console.error('Error checking payment status:', error);
        attempts++;
        setTimeout(poll, pollInterval);
      }
    };

    poll();
  };

  const handleDownloadReceipt = () => {
    // Mock receipt download
    toast.success('Receipt download started!');
  };

  const handleShareReceipt = () => {
    if (navigator.share) {
      navigator.share({
        title: 'Payment Receipt - BabyConnect',
        text: `Payment of ₹${paymentDetails?.amount?.toLocaleString('en-IN')} was successful!`,
        url: window.location.href
      });
    } else {
      // Fallback - copy to clipboard
      navigator.clipboard.writeText(window.location.href);
      toast.success('Payment link copied to clipboard!');
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-background">
        <Navbar user={user} onLogout={onLogout} currentPage="dashboard" />
        <div className="flex items-center justify-center min-h-[60vh]">
          <div className="text-center space-y-4">
            <div className="animate-spin rounded-full h-12 w-12 border-4 border-primary border-t-transparent mx-auto"></div>
            <p className="text-muted-foreground">Confirming your payment...</p>
          </div>
        </div>
      </div>
    );
  }

  if (!paymentDetails) {
    return (
      <div className="min-h-screen bg-background">
        <Navbar user={user} onLogout={onLogout} currentPage="dashboard" />
        <div className="text-center py-16">
          <h2 className="font-heading text-2xl font-bold text-foreground mb-2">Payment not found</h2>
          <p className="text-muted-foreground mb-6">Unable to verify payment details.</p>
          <Button onClick={() => navigate('/dashboard')} className="btn-primary">
            Go to Dashboard
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background pb-20 md:pb-0">
      <Navbar user={user} onLogout={onLogout} currentPage="dashboard" />
      
      <main className="px-6 lg:px-8 py-8" data-testid="payment-success-main">
        <div className="max-w-2xl mx-auto space-y-6">
          {/* Success Animation */}
          <div className="text-center space-y-6">
            <div className="inline-flex items-center justify-center w-20 h-20 bg-secondary/10 rounded-full animate-bounce-gentle">
              <CheckCircle className="w-12 h-12 text-secondary" />
            </div>
            
            <div className="space-y-2">
              <h1 className="font-heading text-3xl font-bold text-foreground" data-testid="success-title">
                Payment Successful!
              </h1>
              <p className="text-muted-foreground">
                Your order has been confirmed and payment processed successfully.
              </p>
            </div>
          </div>

          {/* Payment Details Card */}
          <Card className="card-elevated">
            <CardHeader className="text-center pb-3">
              <CardTitle className="font-heading text-xl">Payment Receipt</CardTitle>
              <p className="text-sm text-muted-foreground">Transaction completed on {paymentDetails.timestamp.toLocaleDateString()}</p>
            </CardHeader>
            <CardContent className="space-y-6">
              {/* Amount */}
              <div className="text-center space-y-2">
                <div className="font-heading text-4xl font-bold text-primary" data-testid="payment-amount">
                  ₹{paymentDetails.amount?.toLocaleString('en-IN')}
                </div>
                <Badge className="badge badge-success">
                  <CheckCircle className="w-3 h-3 mr-1" />
                  Payment Confirmed
                </Badge>
              </div>

              {/* Transaction Details */}
              <div className="bg-muted/30 rounded-xl p-4 space-y-3">
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Order ID:</span>
                  <span className="font-mono font-medium text-foreground" data-testid="order-id">
                    {paymentDetails.orderId}
                  </span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Transaction ID:</span>
                  <span className="font-mono font-medium text-foreground" data-testid="transaction-id">
                    {sessionId?.slice(-12).toUpperCase()}
                  </span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Payment Method:</span>
                  <span className="font-medium text-foreground">Card Payment</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Date & Time:</span>
                  <span className="font-medium text-foreground">
                    {paymentDetails.timestamp.toLocaleString()}
                  </span>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex flex-col sm:flex-row gap-3">
                <Button 
                  onClick={handleDownloadReceipt}
                  variant="outline" 
                  className="flex-1"
                  data-testid="download-receipt-btn"
                >
                  <Download className="w-4 h-4 mr-2" />
                  Download Receipt
                </Button>
                <Button 
                  onClick={handleShareReceipt}
                  variant="outline" 
                  className="flex-1"
                  data-testid="share-receipt-btn"
                >
                  <Share2 className="w-4 h-4 mr-2" />
                  Share Receipt
                </Button>
              </div>
            </CardContent>
          </Card>

          {/* Next Steps */}
          <Card className="card-elevated">
            <CardHeader>
              <CardTitle className="font-heading text-lg">What happens next?</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="flex items-start space-x-3">
                  <div className="w-8 h-8 bg-primary/10 rounded-full flex items-center justify-center flex-shrink-0">
                    <Clock className="w-4 h-4 text-primary" />
                  </div>
                  <div>
                    <h4 className="font-medium text-foreground">Order Processing</h4>
                    <p className="text-sm text-muted-foreground">
                      Your order is being prepared and will be dispatched within 24-48 hours.
                    </p>
                  </div>
                </div>
                
                <div className="flex items-start space-x-3">
                  <div className="w-8 h-8 bg-secondary/10 rounded-full flex items-center justify-center flex-shrink-0">
                    <Package className="w-4 h-4 text-secondary" />
                  </div>
                  <div>
                    <h4 className="font-medium text-foreground">Shipping Updates</h4>
                    <p className="text-sm text-muted-foreground">
                      You'll receive SMS and email updates about your order status and tracking information.
                    </p>
                  </div>
                </div>
                
                <div className="flex items-start space-x-3">
                  <div className="w-8 h-8 bg-accent/10 rounded-full flex items-center justify-center flex-shrink-0">
                    <MessageCircle className="w-4 h-4 text-accent-foreground" />
                  </div>
                  <div>
                    <h4 className="font-medium text-foreground">Stay Connected</h4>
                    <p className="text-sm text-muted-foreground">
                      Feel free to message the distributor directly for any questions about your order.
                    </p>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Action Buttons */}
          <div className="flex flex-col sm:flex-row gap-3">
            <Button 
              onClick={() => navigate('/dashboard')}
              className="btn-primary flex-1"
              data-testid="go-to-dashboard-btn"
            >
              <Home className="w-4 h-4 mr-2" />
              Go to Dashboard
            </Button>
            <Button 
              onClick={() => navigate('/marketplace')}
              variant="outline"
              className="flex-1"
              data-testid="continue-shopping-btn"
            >
              <Package className="w-4 h-4 mr-2" />
              Continue Shopping
            </Button>
          </div>
        </div>
      </main>
    </div>
  );
};

export default PaymentSuccess;