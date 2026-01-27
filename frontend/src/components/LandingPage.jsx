import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { toast } from 'sonner';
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
  CheckCircle,
  Search,
  ArrowRight,
  Play,
  Award,
  Clock,
  Phone,
  Mail,
  MapPin
} from 'lucide-react';

const LandingPage = ({ onGetStarted }) => {
  const [loading, setLoading] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    setIsVisible(true);
    
    // Smooth scroll behavior for anchor links
    const handleAnchorClick = (e) => {
      const href = e.target.getAttribute('href');
      if (href && href.startsWith('#')) {
        e.preventDefault();
        const element = document.querySelector(href);
        if (element) {
          element.scrollIntoView({ behavior: 'smooth', block: 'start' });
          // Update focus for accessibility
          element.focus({ preventScroll: true });
        }
      }
    };
    
    document.addEventListener('click', handleAnchorClick);
    return () => document.removeEventListener('click', handleAnchorClick);
  }, []);

  const handleGetStarted = async () => {
    setLoading(true);
    // Add loading delay for better UX feedback
    setTimeout(() => {
      onGetStarted();
      setLoading(false);
    }, 800);
  };

  const handleQuickSearch = (category) => {
    setSearchTerm(category);
    setTimeout(handleGetStarted, 300);
  };

  return (
    <div className="min-h-screen bg-hero-gradient">
      {/* Accessibility Skip Links */}
      <nav aria-label="Skip links" className="sr-only focus-within:not-sr-only">
        <a href="#main-content" className="skip-link">Skip to main content</a>
        <a href="#navigation" className="skip-link">Skip to navigation</a>
      </nav>

      {/* Header */}
      <header className="px-6 lg:px-8 py-4 bg-white/80 backdrop-blur-md border-b border-white/20 sticky top-0 z-50" role="banner">
        <div className="flex items-center justify-between max-w-7xl mx-auto">
          <div className="flex items-center space-x-2">
            <div className="w-10 h-10 bg-primary rounded-full flex items-center justify-center shadow-lg shadow-primary/20" aria-hidden="true">
              <Heart className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="font-heading text-2xl font-bold text-foreground">BabyConnect</h1>
              <p className="text-xs text-muted-foreground -mt-1">Trusted B2B Marketplace</p>
            </div>
          </div>
          
          <nav id="navigation" className="hidden md:flex items-center space-x-8" role="navigation" aria-label="Main navigation">
            <a href="#features" className="nav-link" aria-describedby="features-desc">Features</a>
            <a href="#how-it-works" className="nav-link" aria-describedby="how-it-works-desc">How it Works</a>
            <a href="#testimonials" className="nav-link" aria-describedby="testimonials-desc">Reviews</a>
            <a href="#contact" className="nav-link" aria-describedby="contact-desc">Contact</a>
          </nav>
          
          <Button 
            onClick={handleGetStarted}
            disabled={loading}
            className="btn-primary relative overflow-hidden"
            data-testid="header-get-started-btn"
            aria-label="Get started with BabyConnect"
          >
            {loading ? (
              <>
                <div className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent mr-2"></div>
                Starting...
              </>
            ) : (
              <>
                Get Started
                <ArrowRight className="w-4 h-4 ml-2 group-hover:translate-x-1 transition-transform" />
              </>
            )}
          </Button>
        </div>
      </header>

      {/* Hero Section */}
      <main id="main-content">
        <section className="px-6 lg:px-8 py-16 lg:py-24" role="main" aria-labelledby="hero-heading">
          <div className="max-w-7xl mx-auto">
            <div className="grid lg:grid-cols-2 gap-12 items-center">
              <div className={`space-y-8 ${isVisible ? 'animate-fade-in' : 'opacity-0'}`}>
                <div className="space-y-4">
                  <Badge className="badge badge-primary animate-bounce-gentle" data-testid="hero-badge">
                    <Zap className="w-4 h-4 mr-2" aria-hidden="true" />
                    India's #1 Baby Care B2B Platform
                  </Badge>
                  <h2 id="hero-heading" className="font-heading text-4xl sm:text-5xl lg:text-6xl font-bold text-foreground leading-tight">
                    Connect Retailers with 
                    <span className="text-gradient"> Trusted Distributors</span>
                  </h2>
                  <p className="text-lg text-muted-foreground max-w-xl">
                    Discover the best deals on baby care products. Build lasting partnerships. 
                    Grow your business with India's most trusted B2B marketplace for baby care and development products.
                  </p>
                </div>
                
                {/* Quick Search */}
                <div className="bg-white/80 backdrop-blur-sm rounded-2xl p-6 shadow-lg border border-white/20">
                  <h3 className="font-heading text-lg font-semibold text-foreground mb-4">Quick Product Search</h3>
                  <div className="flex space-x-2 mb-4">
                    <div className="relative flex-1">
                      <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-muted-foreground" aria-hidden="true" />
                      <Input
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        placeholder="Search baby care products..."
                        className="pl-10 border-0 bg-white/50 focus:bg-white/80 transition-colors"
                        aria-label="Search baby care products"
                      />
                    </div>
                    <Button 
                      onClick={() => handleQuickSearch(searchTerm)}
                      disabled={loading}
                      className="btn-primary px-6"
                      aria-label="Search products"
                    >
                      <Search className="w-4 h-4" />
                    </Button>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {['Diapers', 'Baby Food', 'Toys', 'Clothing'].map((category) => (
                      <button
                        key={category}
                        onClick={() => handleQuickSearch(category)}
                        className="px-3 py-1 bg-primary/10 hover:bg-primary/20 text-primary rounded-full text-sm font-medium transition-colors focus:outline-none focus:ring-2 focus:ring-primary focus:ring-opacity-50"
                        aria-label={`Quick search for ${category}`}
                      >
                        {category}
                      </button>
                    ))}
                  </div>
                </div>
                
                <div className="flex flex-col sm:flex-row gap-4">
                  <Button 
                    onClick={handleGetStarted}
                    disabled={loading}
                    size="lg"
                    className="btn-primary text-lg px-8 py-4 relative overflow-hidden group"
                    data-testid="hero-cta-btn"
                    aria-describedby="cta-description"
                  >
                    {loading ? (
                      <>
                        <div className="animate-spin rounded-full h-5 w-5 border-2 border-white border-t-transparent mr-2"></div>
                        Starting Your Journey...
                      </>
                    ) : (
                      <>
                        <ShoppingBag className="w-5 h-5 mr-2" aria-hidden="true" />
                        Start Trading Today
                        <div className="absolute inset-0 bg-gradient-to-r from-primary-600 to-primary-400 transform scale-x-0 group-hover:scale-x-100 transition-transform origin-left -z-10"></div>
                      </>
                    )}
                  </Button>
                  <Button 
                    variant="outline"
                    size="lg"
                    className="btn-secondary text-lg px-8 py-4 group border-2 border-primary/20 hover:border-primary/40"
                    data-testid="hero-learn-more-btn"
                    onClick={() => document.querySelector('#features')?.scrollIntoView({ behavior: 'smooth' })}
                    aria-label="Learn more about our features"
                  >
                    <Play className="w-5 h-5 mr-2 group-hover:scale-110 transition-transform" aria-hidden="true" />
                    Watch Demo
                  </Button>
                </div>
                
                <div id="cta-description" className="sr-only">
                  Join thousands of retailers and distributors in India's leading baby care marketplace
                </div>
                
                {/* Trust Indicators */}
                <div className="flex items-center space-x-8 pt-4">
                  <div className="text-center" role="group" aria-labelledby="active-distributors">
                    <div id="active-distributors" className="font-heading text-2xl font-bold text-primary">500+</div>
                    <div className="text-sm text-muted-foreground">Active Distributors</div>
                  </div>
                  <div className="text-center" role="group" aria-labelledby="happy-retailers">
                    <div id="happy-retailers" className="font-heading text-2xl font-bold text-primary">2000+</div>
                    <div className="text-sm text-muted-foreground">Happy Retailers</div>
                  </div>
                  <div className="text-center" role="group" aria-labelledby="products-available">
                    <div id="products-available" className="font-heading text-2xl font-bold text-primary">50K+</div>
                    <div className="text-sm text-muted-foreground">Products</div>
                  </div>
                </div>

                {/* Security & Trust Badges */}
                <div className="flex items-center space-x-4 pt-4">
                  <div className="flex items-center space-x-2 text-sm text-muted-foreground">
                    <Shield className="w-4 h-4 text-secondary" aria-hidden="true" />
                    <span>SSL Secured</span>
                  </div>
                  <div className="flex items-center space-x-2 text-sm text-muted-foreground">
                    <Award className="w-4 h-4 text-secondary" aria-hidden="true" />
                    <span>ISO Certified</span>
                  </div>
                  <div className="flex items-center space-x-2 text-sm text-muted-foreground">
                    <Clock className="w-4 h-4 text-secondary" aria-hidden="true" />
                    <span>24/7 Support</span>
                  </div>
                </div>
              </div>
              
              <div className={`relative mt-8 lg:mt-0 ${isVisible ? 'animate-slide-up' : 'opacity-0 translate-y-8'}`}>
                <div className="relative z-10 mx-4 sm:mx-8 lg:mx-0">
                  <img 
                    src="https://images.unsplash.com/photo-1685358332341-f1e6d357dfa7?w=800&h=600&fit=crop" 
                    alt="Happy parent and child using baby care products in a modern, safe environment"
                    className="rounded-3xl shadow-2xl shadow-primary/20 w-full h-auto"
                    data-testid="hero-image"
                    loading="eager"
                    width="800"
                    height="600"
                  />
                </div>
                <div className="absolute top-4 left-4 sm:top-0 sm:left-0 lg:-top-4 lg:-left-4 w-[calc(100%-2rem)] sm:w-full h-full bg-secondary/20 rounded-3xl -z-10 animate-pulse-soft" aria-hidden="true"></div>
                <div className="absolute bottom-4 right-4 sm:bottom-0 sm:right-0 lg:-bottom-4 lg:-right-4 w-[calc(100%-2rem)] sm:w-full h-full bg-accent/20 rounded-3xl -z-20 animate-pulse-soft animation-delay-1000" aria-hidden="true"></div>
                
                {/* Floating Trust Elements - Positioned inside image bounds on mobile */}
                <div className="absolute top-2 right-2 sm:top-4 sm:right-4 lg:-top-6 lg:-right-6 bg-white/95 backdrop-blur-sm rounded-xl p-2 sm:p-3 lg:p-4 shadow-lg border border-white/20 animate-bounce-gentle animation-delay-500 z-20">
                  <div className="flex items-center space-x-2 sm:space-x-3">
                    <div className="w-6 h-6 sm:w-8 sm:h-8 bg-secondary/20 rounded-full flex items-center justify-center">
                      <CheckCircle className="w-4 h-4 sm:w-5 sm:h-5 text-secondary" aria-hidden="true" />
                    </div>
                    <div>
                      <div className="font-semibold text-xs sm:text-sm text-foreground">Verified</div>
                      <div className="text-[10px] sm:text-xs text-muted-foreground">Quality Products</div>
                    </div>
                  </div>
                </div>
                
                <div className="absolute bottom-2 left-2 sm:bottom-4 sm:left-4 lg:-bottom-6 lg:-left-6 bg-white/95 backdrop-blur-sm rounded-xl p-2 sm:p-3 lg:p-4 shadow-lg border border-white/20 animate-bounce-gentle animation-delay-1500 z-20">
                  <div className="flex items-center space-x-2 sm:space-x-3">
                    <div className="w-6 h-6 sm:w-8 sm:h-8 bg-primary/20 rounded-full flex items-center justify-center">
                      <TrendingUp className="w-4 h-4 sm:w-5 sm:h-5 text-primary" aria-hidden="true" />
                    </div>
                    <div>
                      <div className="font-semibold text-xs sm:text-sm text-foreground">98%</div>
                      <div className="text-[10px] sm:text-xs text-muted-foreground">Success Rate</div>
                    </div>
                  </div>
                </div>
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

      {/* Contact Section */}
      <section id="contact" className="px-6 lg:px-8 py-20 bg-foreground text-background" data-testid="contact-section">
        <div className="max-w-7xl mx-auto">
          <div className="grid lg:grid-cols-2 gap-12 items-center">
            <div className="space-y-6">
              <div className="space-y-4">
                <h2 className="font-heading text-3xl lg:text-4xl font-bold">
                  Ready to Start Your Journey?
                </h2>
                <p className="text-xl text-background/80">
                  Join thousands of businesses already growing with BabyConnect. 
                  Our team is here to help you get started.
                </p>
              </div>
              
              <div className="space-y-4">
                <div className="flex items-center space-x-3">
                  <Phone className="w-5 h-5 text-primary" aria-hidden="true" />
                  <div>
                    <div className="font-semibold">Call Us</div>
                    <a href="tel:+918008229227" className="text-background/80 hover:text-white transition-colors">
                      +91-800-BABY-CARE (2229)
                    </a>
                  </div>
                </div>
                <div className="flex items-center space-x-3">
                  <Mail className="w-5 h-5 text-secondary" aria-hidden="true" />
                  <div>
                    <div className="font-semibold">Email Support</div>
                    <a href="mailto:hello@babyconnect.in" className="text-background/80 hover:text-white transition-colors">
                      hello@babyconnect.in
                    </a>
                  </div>
                </div>
                <div className="flex items-center space-x-3">
                  <MapPin className="w-5 h-5 text-accent-foreground" aria-hidden="true" />
                  <div>
                    <div className="font-semibold">Office</div>
                    <p className="text-background/80">Mumbai, Maharashtra, India</p>
                  </div>
                </div>
              </div>

              <div className="flex items-center space-x-4 pt-4">
                <Button 
                  onClick={handleGetStarted}
                  disabled={loading}
                  className="bg-primary hover:bg-primary/90 text-white px-8 py-3 rounded-full font-semibold transition-all duration-300 shadow-lg shadow-primary/20 hover:shadow-xl hover:shadow-primary/30"
                >
                  {loading ? (
                    <>
                      <div className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent mr-2"></div>
                      Starting...
                    </>
                  ) : (
                    <>
                      Start Free Trial
                      <ArrowRight className="w-4 h-4 ml-2" aria-hidden="true" />
                    </>
                  )}
                </Button>
                <p className="text-sm text-background/60">No credit card required</p>
              </div>
            </div>
            
            <div className="bg-white/5 backdrop-blur-sm rounded-3xl p-8 border border-white/10">
              <h3 className="font-heading text-xl font-bold text-background mb-6">Quick Contact Form</h3>
              <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); toast.success('Thank you! We\'ll be in touch soon.'); }}>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="contact-name" className="block text-sm font-medium text-background/80 mb-2">Name</label>
                    <Input 
                      id="contact-name"
                      type="text" 
                      placeholder="Your name"
                      className="bg-white/10 border-white/20 text-white placeholder:text-white/60 focus:border-white/40 focus:bg-white/15"
                      required
                      aria-describedby="contact-name-desc"
                    />
                    <div id="contact-name-desc" className="sr-only">Enter your full name</div>
                  </div>
                  <div>
                    <label htmlFor="contact-company" className="block text-sm font-medium text-background/80 mb-2">Company</label>
                    <Input 
                      id="contact-company"
                      type="text" 
                      placeholder="Company name"
                      className="bg-white/10 border-white/20 text-white placeholder:text-white/60 focus:border-white/40 focus:bg-white/15"
                      required
                    />
                  </div>
                </div>
                <div>
                  <label htmlFor="contact-email" className="block text-sm font-medium text-background/80 mb-2">Email</label>
                  <Input 
                    id="contact-email"
                    type="email" 
                    placeholder="your@email.com"
                    className="bg-white/10 border-white/20 text-white placeholder:text-white/60 focus:border-white/40 focus:bg-white/15"
                    required
                  />
                </div>
                <div>
                  <label htmlFor="contact-message" className="block text-sm font-medium text-background/80 mb-2">Message</label>
                  <textarea 
                    id="contact-message"
                    rows="4"
                    placeholder="Tell us about your business needs..."
                    className="w-full bg-white/10 border border-white/20 text-white placeholder:text-white/60 focus:border-white/40 focus:bg-white/15 rounded-xl px-4 py-3 focus:outline-none focus:ring-2 focus:ring-white/20"
                    required
                  ></textarea>
                </div>
                <Button 
                  type="submit"
                  className="w-full bg-secondary hover:bg-secondary/90 text-white font-semibold py-3 rounded-xl transition-all duration-300"
                >
                  Send Message
                </Button>
              </form>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="px-6 lg:px-8 py-12 bg-foreground text-background border-t border-foreground/10" role="contentinfo">
        <div className="max-w-7xl mx-auto">
          <div className="grid md:grid-cols-4 gap-8 mb-8">
            {/* Brand Column */}
            <div className="space-y-4">
              <div className="flex items-center space-x-2">
                <div className="w-8 h-8 bg-primary rounded-full flex items-center justify-center">
                  <Heart className="w-5 h-5 text-white" aria-hidden="true" />
                </div>
                <span className="font-heading text-xl font-bold">BabyConnect</span>
              </div>
              <p className="text-background/80 text-sm">
                India's leading B2B marketplace connecting baby care retailers with trusted distributors.
              </p>
              <div className="flex items-center space-x-3">
                <Shield className="w-4 h-4 text-secondary" aria-hidden="true" />
                <span className="text-sm text-background/80">SSL Secured & ISO Certified</span>
              </div>
            </div>
            
            {/* Quick Links */}
            <div className="space-y-4">
              <h3 className="font-heading font-semibold text-background">Quick Links</h3>
              <nav className="space-y-2" aria-label="Footer navigation">
                <a href="#features" className="block text-sm text-background/80 hover:text-white transition-colors">Features</a>
                <a href="#how-it-works" className="block text-sm text-background/80 hover:text-white transition-colors">How it Works</a>
                <a href="#testimonials" className="block text-sm text-background/80 hover:text-white transition-colors">Reviews</a>
                <a href="/subscription" className="block text-sm text-background/80 hover:text-white transition-colors">Pricing</a>
              </nav>
            </div>
            
            {/* Support */}
            <div className="space-y-4">
              <h3 className="font-heading font-semibold text-background">Support</h3>
              <nav className="space-y-2">
                <a href="mailto:help@babyconnect.in" className="block text-sm text-background/80 hover:text-white transition-colors">Help Center</a>
                <a href="tel:+918008229227" className="block text-sm text-background/80 hover:text-white transition-colors">24/7 Phone Support</a>
                <a href="/privacy-policy" className="block text-sm text-background/80 hover:text-white transition-colors">Privacy Policy</a>
                <a href="/terms-of-service" className="block text-sm text-background/80 hover:text-white transition-colors">Terms of Service</a>
              </nav>
            </div>
            
            {/* Business Info */}
            <div className="space-y-4">
              <h3 className="font-heading font-semibold text-background">Business</h3>
              <div className="space-y-2 text-sm text-background/80">
                <p>For Retailers: Find trusted distributors</p>
                <p>For Distributors: Reach more retailers</p>
                <p>Secure payments via Stripe</p>
                <p>Real-time order tracking</p>
              </div>
            </div>
          </div>
          
          {/* Bottom Footer */}
          <div className="pt-8 border-t border-background/10">
            <div className="flex flex-col md:flex-row items-center justify-between space-y-4 md:space-y-0">
              <div className="flex items-center space-x-6 text-sm text-background/80">
                <p>&copy; 2026 BabyConnect. All rights reserved.</p>
                <p>Building better baby care businesses.</p>
              </div>
              <div className="flex items-center space-x-4">
                <div className="flex items-center space-x-2 text-sm text-background/80">
                  <Award className="w-4 h-4 text-secondary" aria-hidden="true" />
                  <span>Trusted by 2000+ businesses</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </footer>
      </main>
    </div>
  );
};

export default LandingPage;