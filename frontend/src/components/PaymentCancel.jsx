import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { 
  XCircle, 
  Home, 
  RefreshCw, 
  ArrowLeft,
  AlertCircle,
  MessageCircle,
  Phone
} from 'lucide-react';
import Navbar from './Navbar';

const PaymentCancel = ({ user, onLogout }) => {
  const navigate = useNavigate();

  const handleRetryPayment = () => {
    // Navigate back to the previous page or marketplace
    navigate(-1);
  };

  const handleContactSupport = () => {
    // In a real implementation, this would open support chat or call
    window.open('mailto:support@babyconnect.com?subject=Payment Issue&body=I need help with my payment.');
  };

  return (
    <div className="min-h-screen bg-background pb-20 md:pb-0">
      <Navbar user={user} onLogout={onLogout} currentPage="dashboard" />
      
      <main className="px-6 lg:px-8 py-8" data-testid="payment-cancel-main">
        <div className="max-w-2xl mx-auto space-y-6">
          {/* Cancel Icon and Message */}
          <div className="text-center space-y-6">
            <div className="inline-flex items-center justify-center w-20 h-20 bg-destructive/10 rounded-full">
              <XCircle className="w-12 h-12 text-destructive" />
            </div>
            
            <div className="space-y-2">
              <h1 className="font-heading text-3xl font-bold text-foreground" data-testid="cancel-title">
                Payment Cancelled
              </h1>
              <p className="text-muted-foreground">
                Your payment was cancelled and no charges were made to your account.
              </p>
            </div>
          </div>

          {/* Information Card */}
          <Card className="card-elevated">
            <CardHeader className="text-center pb-3">
              <CardTitle className="font-heading text-xl flex items-center justify-center space-x-2">
                <AlertCircle className="w-5 h-5 text-accent-foreground" />
                <span>What happened?</span>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="bg-muted/30 rounded-xl p-4">
                <p className="text-sm text-muted-foreground text-center">
                  The payment process was interrupted or cancelled. This could happen due to:
                </p>
                <ul className="mt-3 space-y-2 text-sm text-muted-foreground">
                  <li className="flex items-start space-x-2">
                    <span className="w-1 h-1 bg-muted-foreground rounded-full mt-2 flex-shrink-0"></span>
                    <span>Clicking the back button during payment</span>
                  </li>
                  <li className="flex items-start space-x-2">
                    <span className="w-1 h-1 bg-muted-foreground rounded-full mt-2 flex-shrink-0"></span>
                    <span>Closing the browser window</span>
                  </li>
                  <li className="flex items-start space-x-2">
                    <span className="w-1 h-1 bg-muted-foreground rounded-full mt-2 flex-shrink-0"></span>
                    <span>Network connectivity issues</span>
                  </li>
                  <li className="flex items-start space-x-2">
                    <span className="w-1 h-1 bg-muted-foreground rounded-full mt-2 flex-shrink-0"></span>
                    <span>Choosing to cancel the payment</span>
                  </li>
                </ul>
              </div>
              
              <div className="bg-secondary/10 rounded-xl p-4">
                <div className="flex items-start space-x-3">
                  <div className="w-6 h-6 bg-secondary rounded-full flex items-center justify-center flex-shrink-0">
                    <span className="text-white text-xs font-bold">✓</span>
                  </div>
                  <div>
                    <h4 className="font-medium text-secondary mb-1">No charges applied</h4>
                    <p className="text-sm text-muted-foreground">
                      Your payment method was not charged. You can safely retry the payment or choose a different option.
                    </p>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Action Options */}
          <Card className="card-elevated">
            <CardHeader>
              <CardTitle className="font-heading text-lg">What would you like to do?</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid gap-3">
                <Button 
                  onClick={handleRetryPayment}
                  className="btn-primary justify-start h-auto p-4"
                  data-testid="retry-payment-btn"
                >
                  <div className="flex items-center space-x-3">
                    <div className="w-10 h-10 bg-primary-foreground/20 rounded-full flex items-center justify-center">
                      <RefreshCw className="w-5 h-5" />
                    </div>
                    <div className="text-left">
                      <div className="font-medium">Try Payment Again</div>
                      <div className="text-sm opacity-80">Return to complete your order</div>
                    </div>
                  </div>
                </Button>
                
                <Button 
                  onClick={() => navigate('/marketplace')}
                  variant="outline"
                  className="justify-start h-auto p-4"
                  data-testid="continue-shopping-btn"
                >
                  <div className="flex items-center space-x-3">
                    <div className="w-10 h-10 bg-muted rounded-full flex items-center justify-center">
                      <ArrowLeft className="w-5 h-5" />
                    </div>
                    <div className="text-left">
                      <div className="font-medium text-foreground">Continue Shopping</div>
                      <div className="text-sm text-muted-foreground">Browse more products</div>
                    </div>
                  </div>
                </Button>
                
                <Button 
                  onClick={() => navigate('/dashboard')}
                  variant="outline"
                  className="justify-start h-auto p-4"
                  data-testid="go-to-dashboard-btn"
                >
                  <div className="flex items-center space-x-3">
                    <div className="w-10 h-10 bg-muted rounded-full flex items-center justify-center">
                      <Home className="w-5 h-5" />
                    </div>
                    <div className="text-left">
                      <div className="font-medium text-foreground">Go to Dashboard</div>
                      <div className="text-sm text-muted-foreground">View your account overview</div>
                    </div>
                  </div>
                </Button>
              </div>
            </CardContent>
          </Card>

          {/* Support Options */}
          <Card className="card-elevated">
            <CardHeader>
              <CardTitle className="font-heading text-lg">Need Help?</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                <p className="text-sm text-muted-foreground text-center">
                  If you're experiencing payment issues or need assistance, our support team is here to help.
                </p>
                
                <div className="grid sm:grid-cols-2 gap-3">
                  <Button 
                    onClick={handleContactSupport}
                    variant="outline"
                    size="sm"
                    className="flex items-center space-x-2"
                    data-testid="contact-support-btn"
                  >
                    <MessageCircle className="w-4 h-4" />
                    <span>Email Support</span>
                  </Button>
                  
                  <Button 
                    variant="outline"
                    size="sm"
                    className="flex items-center space-x-2"
                    data-testid="call-support-btn"
                  >
                    <Phone className="w-4 h-4" />
                    <span>Call Support</span>
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  );
};

export default PaymentCancel;