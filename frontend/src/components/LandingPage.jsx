import React from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { 
  ShoppingBag, 
  Truck, 
  MessageCircle, 
  TrendingUp, 
  Shield, 
  Users,
  Star,
  Heart,
  Zap,
  CheckCircle
} from 'lucide-react';

const LandingPage = ({ onGetStarted }) => {
  return (
    <div className="min-h-screen bg-hero-gradient">
      {/* Header */}
      <header className="px-6 lg:px-8 py-4">
        <div className="flex items-center justify-between max-w-7xl mx-auto">
          <div className="flex items-center space-x-2">
            <div className="w-10 h-10 bg-primary rounded-full flex items-center justify-center">
              <Heart className="w-6 h-6 text-white" />
            </div>
            <span className="font-heading text-2xl font-bold text-foreground">BabyConnect</span>
          </div>
          
          <nav className="hidden md:flex items-center space-x-8">
            <a href="#features" className="nav-link">Features</a>
            <a href="#how-it-works" className="nav-link">How it Works</a>
            <a href="#testimonials" className="nav-link">Reviews</a>
          </nav>
          
          <Button 
            onClick={onGetStarted}
            className="btn-primary"
            data-testid="header-get-started-btn"
          >
            Get Started
          </Button>
        </div>
      </header>

      {/* Hero Section */}
      <section className="px-6 lg:px-8 py-16 lg:py-24">
        <div className="max-w-7xl mx-auto">
          <div className="grid lg:grid-cols-2 gap-12 items-center">
            <div className="space-y-8 animate-fade-in">
              <div className="space-y-4">
                <Badge className="badge badge-primary" data-testid="hero-badge">
                  <Zap className="w-4 h-4 mr-2" />
                  India's #1 Baby Care B2B Platform
                </Badge>
                <h1 className="font-heading text-4xl sm:text-5xl lg:text-6xl font-bold text-foreground leading-tight">
                  Connect Retailers with 
                  <span className="text-gradient"> Trusted Distributors</span>
                </h1>
                <p className="text-lg text-muted-foreground max-w-xl">
                  Discover the best deals on baby care products. Build lasting partnerships. 
                  Grow your business with India's most trusted B2B marketplace for baby care and development products.
                </p>
              </div>
              
              <div className="flex flex-col sm:flex-row gap-4">
                <Button 
                  onClick={onGetStarted}
                  size="lg"
                  className="btn-primary text-lg px-8 py-4"
                  data-testid="hero-cta-btn"
                >
                  <ShoppingBag className="w-5 h-5 mr-2" />
                  Start Trading Today
                </Button>
                <Button 
                  variant="outline"
                  size="lg"
                  className="btn-secondary text-lg px-8 py-4"
                  data-testid="hero-learn-more-btn"
                >
                  Learn More
                </Button>
              </div>
              
              <div className="flex items-center space-x-8 pt-4">
                <div className="text-center">
                  <div className="font-heading text-2xl font-bold text-primary">500+</div>
                  <div className="text-sm text-muted-foreground">Active Distributors</div>
                </div>
                <div className="text-center">
                  <div className="font-heading text-2xl font-bold text-primary">2000+</div>
                  <div className="text-sm text-muted-foreground">Happy Retailers</div>
                </div>
                <div className="text-center">
                  <div className="font-heading text-2xl font-bold text-primary">50K+</div>
                  <div className="text-sm text-muted-foreground">Products</div>
                </div>
              </div>
            </div>
            
            <div className="relative animate-slide-up">
              <div className="relative z-10">
                <img 
                  src="https://images.unsplash.com/photo-1685358332341-f1e6d357dfa7?w=800&h=600&fit=crop" 
                  alt="Child playing with baby care products"
                  className="rounded-3xl shadow-2xl shadow-primary/20"
                  data-testid="hero-image"
                />
              </div>
              <div className="absolute -top-4 -left-4 w-full h-full bg-secondary/20 rounded-3xl -z-10"></div>
              <div className="absolute -bottom-4 -right-4 w-full h-full bg-accent/20 rounded-3xl -z-20"></div>
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section id="features" className="px-6 lg:px-8 py-20 bg-background" data-testid="features-section">
        <div className="max-w-7xl mx-auto">
          <div className="text-center space-y-4 mb-16">
            <h2 className="font-heading text-3xl lg:text-4xl font-bold text-foreground">
              Everything You Need to Succeed
            </h2>
            <p className="text-xl text-muted-foreground max-w-3xl mx-auto">
              From product discovery to payment processing, we've got all the tools to help your baby care business thrive.
            </p>
          </div>
          
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
            <Card className="card-elevated hover-lift" data-testid="feature-deals">
              <CardContent className="p-8 space-y-4">
                <div className="w-12 h-12 bg-primary/10 rounded-xl flex items-center justify-center">
                  <TrendingUp className="w-6 h-6 text-primary" />
                </div>
                <h3 className="font-heading text-xl font-bold">Smart Deal Comparison</h3>
                <p className="text-muted-foreground">
                  Compare prices, quantities, and terms from multiple distributors. Get the best deals for your business automatically.
                </p>
              </CardContent>
            </Card>
            
            <Card className="card-elevated hover-lift" data-testid="feature-messaging">
              <CardContent className="p-8 space-y-4">
                <div className="w-12 h-12 bg-secondary/10 rounded-xl flex items-center justify-center">
                  <MessageCircle className="w-6 h-6 text-secondary" />
                </div>
                <h3 className="font-heading text-xl font-bold">Real-time Messaging</h3>
                <p className="text-muted-foreground">
                  Connect instantly with distributors and retailers. Negotiate deals, discuss requirements, and build relationships.
                </p>
              </CardContent>
            </Card>
            
            <Card className="card-elevated hover-lift" data-testid="feature-analytics">
              <CardContent className="p-8 space-y-4">
                <div className="w-12 h-12 bg-accent/10 rounded-xl flex items-center justify-center">
                  <Shield className="w-6 h-6 text-accent-foreground" />
                </div>
                <h3 className="font-heading text-xl font-bold">Analytics & Insights</h3>
                <p className="text-muted-foreground">
                  Track your performance, monitor market trends, and make data-driven decisions to grow your business.
                </p>
              </CardContent>
            </Card>
            
            <Card className="card-elevated hover-lift" data-testid="feature-payments">
              <CardContent className="p-8 space-y-4">
                <div className="w-12 h-12 bg-primary/10 rounded-xl flex items-center justify-center">
                  <Shield className="w-6 h-6 text-primary" />
                </div>
                <h3 className="font-heading text-xl font-bold">Secure Payments</h3>
                <p className="text-muted-foreground">
                  Process payments safely with our integrated payment gateway. Support for cards, UPI, and crypto payments.
                </p>
              </CardContent>
            </Card>
            
            <Card className="card-elevated hover-lift" data-testid="feature-tracking">
              <CardContent className="p-8 space-y-4">
                <div className="w-12 h-12 bg-secondary/10 rounded-xl flex items-center justify-center">
                  <Truck className="w-6 h-6 text-secondary" />
                </div>
                <h3 className="font-heading text-xl font-bold">Order Tracking</h3>
                <p className="text-muted-foreground">
                  Monitor your orders from placement to delivery. Get real-time updates via SMS and in-app notifications.
                </p>
              </CardContent>
            </Card>
            
            <Card className="card-elevated hover-lift" data-testid="feature-network">
              <CardContent className="p-8 space-y-4">
                <div className="w-12 h-12 bg-accent/10 rounded-xl flex items-center justify-center">
                  <Users className="w-6 h-6 text-accent-foreground" />
                </div>
                <h3 className="font-heading text-xl font-bold">Verified Network</h3>
                <p className="text-muted-foreground">
                  Connect with verified distributors and retailers. Build trust through our rating and review system.
                </p>
              </CardContent>
            </Card>
          </div>
        </div>
      </section>

      {/* How It Works Section */}
      <section id="how-it-works" className="px-6 lg:px-8 py-20 bg-muted/50" data-testid="how-it-works-section">
        <div className="max-w-7xl mx-auto">
          <div className="text-center space-y-4 mb-16">
            <h2 className="font-heading text-3xl lg:text-4xl font-bold text-foreground">
              How BabyConnect Works
            </h2>
            <p className="text-xl text-muted-foreground max-w-3xl mx-auto">
              Get started in minutes and connect with the right business partners for your baby care venture.
            </p>
          </div>
          
          <div className="grid md:grid-cols-3 gap-8">
            <div className="text-center space-y-6" data-testid="step-register">
              <div className="w-20 h-20 bg-primary rounded-full flex items-center justify-center mx-auto">
                <span className="text-white font-heading text-2xl font-bold">1</span>
              </div>
              <h3 className="font-heading text-xl font-bold">Sign Up & Verify</h3>
              <p className="text-muted-foreground">
                Create your account as a retailer or distributor. Complete verification to join our trusted network.
              </p>
            </div>
            
            <div className="text-center space-y-6" data-testid="step-connect">
              <div className="w-20 h-20 bg-secondary rounded-full flex items-center justify-center mx-auto">
                <span className="text-white font-heading text-2xl font-bold">2</span>
              </div>
              <h3 className="font-heading text-xl font-bold">Browse & Connect</h3>
              <p className="text-muted-foreground">
                Explore products, compare deals, and connect with potential business partners through our platform.
              </p>
            </div>
            
            <div className="text-center space-y-6" data-testid="step-trade">
              <div className="w-20 h-20 bg-accent rounded-full flex items-center justify-center mx-auto">
                <span className="text-accent-foreground font-heading text-2xl font-bold">3</span>
              </div>
              <h3 className="font-heading text-xl font-bold">Trade & Grow</h3>
              <p className="text-muted-foreground">
                Place orders, process payments securely, and track deliveries. Build lasting business relationships.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Testimonials Section */}
      <section id="testimonials" className="px-6 lg:px-8 py-20 bg-background" data-testid="testimonials-section">
        <div className="max-w-7xl mx-auto">
          <div className="text-center space-y-4 mb-16">
            <h2 className="font-heading text-3xl lg:text-4xl font-bold text-foreground">
              Trusted by Thousands
            </h2>
            <p className="text-xl text-muted-foreground">
              See what our community of retailers and distributors have to say.
            </p>
          </div>
          
          <div className="grid md:grid-cols-3 gap-8">
            <Card className="card-elevated" data-testid="testimonial-1">
              <CardContent className="p-8 space-y-6">
                <div className="flex text-yellow-500">
                  {[...Array(5)].map((_, i) => (
                    <Star key={i} className="w-5 h-5 fill-current" />
                  ))}
                </div>
                <p className="text-muted-foreground italic">
                  "BabyConnect helped me find reliable distributors for my retail store. The platform is easy to use and the deals are amazing!"
                </p>
                <div className="flex items-center space-x-3">
                  <img 
                    src={`https://api.dicebear.com/7.x/adventurer/svg?seed=retailer-female&backgroundColor=f1c2b0,fdbcb4&clothingColor=d084c0,f59e0b&eyesColor=6366f1&hairColor=0f172a,78716c&mouth=happy&skinColor=f3d2c1`}
                    alt="Retailer testimonial"
                    className="w-12 h-12 rounded-full"
                  />
                  <div>
                    <div className="font-medium">Priya Sharma</div>
                    <div className="text-sm text-muted-foreground">Baby Care Retailer, Mumbai</div>
                  </div>
                </div>
              </CardContent>
            </Card>
            
            <Card className="card-elevated" data-testid="testimonial-2">
              <CardContent className="p-8 space-y-6">
                <div className="flex text-yellow-500">
                  {[...Array(5)].map((_, i) => (
                    <Star key={i} className="w-5 h-5 fill-current" />
                  ))}
                </div>
                <p className="text-muted-foreground italic">
                  "As a distributor, BabyConnect gave me access to hundreds of retailers. My business has grown 300% in just 6 months!"
                </p>
                <div className="flex items-center space-x-3">
                  <img 
                    src={`https://api.dicebear.com/7.x/adventurer/svg?seed=distributor-male&backgroundColor=b6e2d3,a7f3d0&clothingColor=3b82f6,1e40af&eyesColor=059669&hairColor=0f172a,374151&mouth=smile&skinColor=ddd6fe`}
                    alt="Distributor testimonial"
                    className="w-12 h-12 rounded-full"
                  />
                  <div>
                    <div className="font-medium">Rajesh Kumar</div>
                    <div className="text-sm text-muted-foreground">Baby Products Distributor, Delhi</div>
                  </div>
                </div>
              </CardContent>
            </Card>
            
            <Card className="card-elevated" data-testid="testimonial-3">
              <CardContent className="p-8 space-y-6">
                <div className="flex text-yellow-500">
                  {[...Array(5)].map((_, i) => (
                    <Star key={i} className="w-5 h-5 fill-current" />
                  ))}
                </div>
                <p className="text-muted-foreground italic">
                  "The real-time messaging and payment system makes business so much smoother. Highly recommend BabyConnect!"
                </p>
                <div className="flex items-center space-x-3">
                  <img 
                    src={`https://api.dicebear.com/7.x/adventurer/svg?seed=business-owner-female&backgroundColor=fde2e4,fad2e1&clothingColor=be185d,ec4899&eyesColor=7c3aed&hairColor=451a03,78716c&mouth=happy&skinColor=fed7aa`}
                    alt="User testimonial"
                    className="w-12 h-12 rounded-full"
                  />
                  <div>
                    <div className="font-medium">Sneha Patel</div>
                    <div className="text-sm text-muted-foreground">Retail Chain Owner, Bangalore</div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="px-6 lg:px-8 py-20 bg-primary/5" data-testid="cta-section">
        <div className="max-w-4xl mx-auto text-center space-y-8">
          <h2 className="font-heading text-3xl lg:text-4xl font-bold text-foreground">
            Ready to Transform Your Baby Care Business?
          </h2>
          <p className="text-xl text-muted-foreground">
            Join thousands of retailers and distributors who are already growing their businesses with BabyConnect.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Button 
              onClick={onGetStarted}
              size="lg"
              className="btn-primary text-lg px-12 py-4"
              data-testid="cta-get-started-btn"
            >
              <Heart className="w-5 h-5 mr-2" />
              Get Started Free
            </Button>
          </div>
          <div className="flex items-center justify-center space-x-6 pt-6 text-sm text-muted-foreground">
            <div className="flex items-center space-x-2">
              <CheckCircle className="w-4 h-4 text-secondary" />
              <span>No setup fees</span>
            </div>
            <div className="flex items-center space-x-2">
              <CheckCircle className="w-4 h-4 text-secondary" />
              <span>Free for 30 days</span>
            </div>
            <div className="flex items-center space-x-2">
              <CheckCircle className="w-4 h-4 text-secondary" />
              <span>24/7 support</span>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="px-6 lg:px-8 py-12 bg-foreground text-background">
        <div className="max-w-7xl mx-auto">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <div className="w-8 h-8 bg-primary rounded-full flex items-center justify-center">
                <Heart className="w-5 h-5 text-white" />
              </div>
              <span className="font-heading text-xl font-bold">BabyConnect</span>
            </div>
            <p className="text-background/80">
              © 2026 BabyConnect. Building better baby care businesses.
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default LandingPage;