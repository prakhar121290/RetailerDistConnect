import React, { useState, useEffect, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { toast } from 'sonner';
import axios from 'axios';
import { 
  Check, 
  Crown, 
  Star, 
  Zap, 
  TrendingUp,
  Users,
  MessageCircle,
  BarChart3,
  Shield,
  Phone,
  Settings,
  Sparkles
} from 'lucide-react';
import Navbar from './Navbar';

const SubscriptionPlans = ({ user, onLogout }) => {
  const [plans, setPlans] = useState([]);
  const [currentPlan, setCurrentPlan] = useState(null);
  const [loading, setLoading] = useState(true);
  const [upgrading, setUpgrading] = useState(null);

  const fetchPlansAndSubscription = useCallback(async () => {
    try {
      const [plansResponse, subscriptionResponse] = await Promise.all([
        axios.get('/subscription/plans'),
        axios.get('/subscription/current')
      ]);
      
      setPlans(plansResponse.data);
      setCurrentPlan(subscriptionResponse.data);
    } catch (error) {
      toast.error('Failed to load subscription information');
      console.error('Subscription fetch error:', error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchPlansAndSubscription();
  }, [fetchPlansAndSubscription]);

  const handleUpgrade = async (planId) => {
    if (planId === 'free' || planId === currentPlan?.plan_id) {
      return;
    }

    setUpgrading(planId);
    try {
      const response = await axios.post('/subscription/upgrade', {
        plan_id: planId,
        origin: window.location.origin
      });

      if (response.data.url) {
        window.location.href = response.data.url;
      }
    } catch (error) {
      toast.error('Failed to start subscription upgrade');
      console.error('Upgrade error:', error);
    } finally {
      setUpgrading(null);
    }
  };

  const getFeatureIcon = (feature) => {
    if (feature.includes('Priority') || feature.includes('Top placement')) return <Crown className="w-4 h-4" />;
    if (feature.includes('Analytics')) return <BarChart3 className="w-4 h-4" />;
    if (feature.includes('support')) return <MessageCircle className="w-4 h-4" />;
    if (feature.includes('products')) return <Users className="w-4 h-4" />;
    if (feature.includes('API') || feature.includes('integrations')) return <Settings className="w-4 h-4" />;
    return <Check className="w-4 h-4" />;
  };

  const PlanCard = ({ plan, isCurrentPlan, userType }) => {
    const isUpgrading = upgrading === plan.id;
    const canUpgrade = !isCurrentPlan && plan.id !== 'free';

    return (
      <Card className={`relative overflow-hidden transition-all duration-300 hover:shadow-xl ${
        plan.popular ? 'ring-2 ring-primary shadow-lg' : ''
      } ${isCurrentPlan ? 'ring-2 ring-secondary' : ''}`}>
        {plan.popular && (
          <div className="absolute top-0 left-1/2 transform -translate-x-1/2 -translate-y-1/2">
            <Badge className="bg-primary text-white px-4 py-1 rounded-full">
              <Star className="w-3 h-3 mr-1" />
              Most Popular
            </Badge>
          </div>
        )}
        
        {isCurrentPlan && (
          <div className="absolute top-3 right-3">
            <Badge className="bg-secondary text-white">
              <Crown className="w-3 h-3 mr-1" />
              Current Plan
            </Badge>
          </div>
        )}

        <CardHeader className="text-center space-y-4 pb-8 pt-8">
          <div className={`w-16 h-16 rounded-full mx-auto flex items-center justify-center ${
            plan.color === 'primary' ? 'bg-primary/10' : 
            plan.color === 'secondary' ? 'bg-secondary/10' : 'bg-muted/50'
          }`}>
            {plan.id === 'free' && <Users className={`w-8 h-8 text-muted-foreground`} />}
            {plan.id === 'premium' && <Crown className={`w-8 h-8 text-primary`} />}
            {plan.id === 'enterprise' && <Sparkles className={`w-8 h-8 text-secondary`} />}
          </div>
          
          <div>
            <CardTitle className="font-heading text-2xl font-bold text-foreground mb-2">
              {plan.name}
            </CardTitle>
            <div className="space-y-1">
              <div className="flex items-center justify-center space-x-1">
                <span className="text-4xl font-heading font-bold text-foreground">
                  {plan.price === 0 ? 'Free' : `₹${plan.price.toLocaleString('en-IN')}`}
                </span>
                {plan.price > 0 && (
                  <span className="text-muted-foreground">/{plan.duration}</span>
                )}
              </div>
              {plan.price > 0 && (
                <p className="text-sm text-muted-foreground">
                  Billed monthly • Cancel anytime
                </p>
              )}
            </div>
          </div>
        </CardHeader>

        <CardContent className="space-y-6">
          <div className="space-y-3">
            {plan.features.map((feature) => (
              <div key={feature} className="flex items-start space-x-3">
                <div className={`mt-0.5 ${
                  plan.color === 'primary' ? 'text-primary' : 
                  plan.color === 'secondary' ? 'text-secondary' : 'text-muted-foreground'
                }`}>
                  {getFeatureIcon(feature)}
                </div>
                <span className="text-sm text-foreground">{feature}</span>
              </div>
            ))}
          </div>

          <Separator />

          <div className="space-y-3">
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">Search Priority</span>
              <div className="flex items-center space-x-1">
                {[...Array(3)].map((_, i) => (
                  <div key={`priority-dot-${i}`} className={`w-2 h-2 rounded-full ${
                    i < (plan.priority_score / 50) ? 'bg-primary' : 'bg-muted'
                  }`} />
                ))}
              </div>
            </div>
            
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">Support Level</span>
              <span className="font-medium text-foreground">
                {plan.dedicated_support ? 'Dedicated' : 
                 plan.id === 'premium' ? 'Priority' : 'Standard'}
              </span>
            </div>

            {userType === 'distributor' && (
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Max Products</span>
                <span className="font-medium text-foreground">
                  {plan.max_products ? plan.max_products : 'Unlimited'}
                </span>
              </div>
            )}
          </div>

          <Button
            onClick={() => handleUpgrade(plan.id)}
            disabled={isCurrentPlan || plan.id === 'free' || isUpgrading}
            className={`w-full ${
              plan.popular ? 'btn-primary' : 
              plan.id === 'enterprise' ? 'bg-secondary hover:bg-secondary/90 text-white' :
              'btn-secondary'
            }`}
            data-testid={`upgrade-${plan.id}-btn`}
          >
            {isUpgrading ? (
              <div className="flex items-center space-x-2">
                <div className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent"></div>
                <span>Processing...</span>
              </div>
            ) : isCurrentPlan ? (
              'Current Plan'
            ) : plan.id === 'free' ? (
              'Free Forever'
            ) : (
              `Upgrade to ${plan.name}`
            )}
          </Button>
        </CardContent>
      </Card>
    );
  };

  const benefits = {
    retailer: [
      {
        icon: <Crown className="w-8 h-8 text-primary" />,
        title: "Priority Access",
        description: "Get access to deals and products before free users"
      },
      {
        icon: <BarChart3 className="w-8 h-8 text-secondary" />,
        title: "Advanced Analytics",
        description: "Track your purchasing patterns and optimize inventory"
      },
      {
        icon: <TrendingUp className="w-8 h-8 text-accent-foreground" />,
        title: "Bulk Savings",
        description: "Access exclusive bulk pricing and volume discounts"
      }
    ],
    distributor: [
      {
        icon: <Zap className="w-8 h-8 text-primary" />,
        title: "Top Visibility",
        description: "Your products appear at the top of search results"
      },
      {
        icon: <Users className="w-8 h-8 text-secondary" />,
        title: "More Retailers",
        description: "Connect with premium retailers looking for quality products"
      },
      {
        icon: <Shield className="w-8 h-8 text-accent-foreground" />,
        title: "Trust Badges",
        description: "Premium verification badges increase customer confidence"
      }
    ]
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-background">
        <Navbar user={user} onLogout={onLogout} currentPage="subscription" />
        <div className="flex items-center justify-center min-h-[60vh]">
          <div className="text-center space-y-4">
            <div className="animate-spin rounded-full h-12 w-12 border-4 border-primary border-t-transparent mx-auto"></div>
            <p className="text-muted-foreground animate-pulse">Loading subscription plans...</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background pb-20 md:pb-0">
      <Navbar user={user} onLogout={onLogout} currentPage="subscription" />
      
      <main className="px-6 lg:px-8 py-8" data-testid="subscription-plans-main">
        <div className="max-w-7xl mx-auto space-y-12">
          
          {/* Header */}
          <div className="text-center space-y-4">
            <h1 className="font-heading text-4xl font-bold text-foreground">
              Choose Your Plan
            </h1>
            <p className="text-xl text-muted-foreground max-w-3xl mx-auto">
              Unlock premium features and grow your business faster with our subscription plans.
              {user.user_type === 'distributor' 
                ? ' Get priority placement and reach more retailers.'
                : ' Access better deals and advanced tools for smarter purchasing.'
              }
            </p>
          </div>

          {/* Benefits Section */}
          <div className="bg-muted/30 rounded-3xl p-8">
            <h2 className="font-heading text-2xl font-bold text-foreground text-center mb-8">
              Why Upgrade to Premium?
            </h2>
            <div className="grid md:grid-cols-3 gap-6">
              {benefits[user.user_type].map((benefit) => (
                <div key={benefit.title} className="text-center space-y-3">
                  <div className="flex justify-center">
                    {benefit.icon}
                  </div>
                  <h3 className="font-heading text-lg font-semibold text-foreground">
                    {benefit.title}
                  </h3>
                  <p className="text-muted-foreground">
                    {benefit.description}
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* Subscription Plans */}
          <div className="grid md:grid-cols-3 gap-8">
            {plans.map((plan) => (
              <PlanCard
                key={plan.id}
                plan={plan}
                isCurrentPlan={currentPlan?.plan_id === plan.id}
                userType={user.user_type}
              />
            ))}
          </div>

          {/* Trust Indicators */}
          <div className="bg-primary/5 rounded-3xl p-8 text-center">
            <h3 className="font-heading text-xl font-bold text-foreground mb-4">
              Trusted by 2000+ Businesses
            </h3>
            <div className="flex justify-center items-center space-x-8 text-sm text-muted-foreground">
              <div className="flex items-center space-x-2">
                <Shield className="w-4 h-4 text-secondary" />
                <span>Secure Payments</span>
              </div>
              <div className="flex items-center space-x-2">
                <Phone className="w-4 h-4 text-secondary" />
                <span>24/7 Support</span>
              </div>
              <div className="flex items-center space-x-2">
                <TrendingUp className="w-4 h-4 text-secondary" />
                <span>Proven ROI</span>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};

export default SubscriptionPlans;