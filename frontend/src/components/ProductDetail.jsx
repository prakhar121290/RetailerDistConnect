import React, { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Separator } from '@/components/ui/separator';
import { toast } from 'sonner';
import axios from 'axios';
import { 
  ArrowLeft,
  Star,
  Package,
  Truck,
  ShoppingCart,
  MessageCircle,
  Share2,
  Heart,
  MapPin,
  Phone,
  Mail,
  Building,
  CheckCircle,
  Clock,
  TrendingUp,
  Shield,
  Loader2
} from 'lucide-react';
import Navbar from './Navbar';
import ProductReviews from './ProductReviews';

const API_URL = process.env.REACT_APP_BACKEND_URL;

const ProductDetail = ({ user, onLogout, token }) => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [product, setProduct] = useState(null);
  const [distributor, setDistributor] = useState(null);
  const [loading, setLoading] = useState(true);
  const [quantity, setQuantity] = useState(1);
  const [orderLoading, setOrderLoading] = useState(false);
  const [activeImageIndex, setActiveImageIndex] = useState(0);
  const [inWishlist, setInWishlist] = useState(false);
  const [wishlistLoading, setWishlistLoading] = useState(false);

  useEffect(() => {
    fetchProductDetails();
  }, [fetchProductDetails]);

  useEffect(() => {
    if (token && id) {
      checkWishlistStatus();
    }
  }, [token, id, checkWishlistStatus]);

  const checkWishlistStatus = useCallback(async () => {
    try {
      const response = await axios.get(`${API_URL}/api/wishlist/check/${id}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setInWishlist(response.data.in_wishlist);
    } catch (error) {
      console.error('Error checking wishlist:', error);
    }
  }, [id, token]);

  const toggleWishlist = async () => {
    if (!token) {
      toast.error('Please login to add to wishlist');
      return;
    }

    try {
      setWishlistLoading(true);
      if (inWishlist) {
        await axios.delete(`${API_URL}/api/wishlist/${id}`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        setInWishlist(false);
        toast.success('Removed from wishlist');
      } else {
        await axios.post(`${API_URL}/api/wishlist/${id}`, {}, {
          headers: { Authorization: `Bearer ${token}` }
        });
        setInWishlist(true);
        toast.success('Added to wishlist');
      }
    } catch (error) {
      toast.error('Failed to update wishlist');
    } finally {
      setWishlistLoading(false);
    }
  };

  const fetchProductDetails = useCallback(async () => {
    try {
      const productResponse = await axios.get(`/products/${id}`);
      setProduct(productResponse.data);
      
      // Fetch distributor details
      const distributorResponse = await axios.get(`/distributors`);
      const distributorData = distributorResponse.data.find(d => d.id === productResponse.data.distributor_id);
      setDistributor(distributorData);
    } catch (error) {
      toast.error('Failed to load product details');
      navigate('/marketplace');
    } finally {
      setLoading(false);
    }
  }, [id, navigate]);

  const handleOrderNow = async () => {
    if (quantity < product.min_order_quantity) {
      toast.error(`Minimum order quantity is ${product.min_order_quantity}`);
      return;
    }

    setOrderLoading(true);
    try {
      // Create order
      const orderData = {
        retailer_id: user.id,
        distributor_id: product.distributor_id,
        products: [{
          product_id: product.id,
          quantity: quantity,
          price: product.price
        }],
        total_amount: quantity * product.price
      };

      const response = await axios.post('/orders', orderData);
      
      // Redirect to payment
      const paymentResponse = await axios.post('/payments/checkout', {
        order_id: response.data.id,
        origin: window.location.origin
      });

      if (paymentResponse.data.url) {
        window.location.href = paymentResponse.data.url;
      }
    } catch (error) {
      toast.error('Failed to place order');
    } finally {
      setOrderLoading(false);
    }
  };

  const handleSendMessage = () => {
    // Navigate to messages with pre-filled conversation
    navigate(`/messages?to=${product.distributor_id}`);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-background">
        <Navbar user={user} onLogout={onLogout} currentPage="marketplace" />
        <div className="flex items-center justify-center min-h-[60vh]">
          <div className="animate-spin rounded-full h-12 w-12 border-4 border-primary border-t-transparent"></div>
        </div>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="min-h-screen bg-background">
        <Navbar user={user} onLogout={onLogout} currentPage="marketplace" />
        <div className="text-center py-12">
          <h2 className="font-heading text-2xl font-bold text-foreground mb-2">Product not found</h2>
          <Button onClick={() => navigate('/marketplace')} className="btn-primary">
            Back to Marketplace
          </Button>
        </div>
      </div>
    );
  }

  const images = product.images && product.images.length > 0 
    ? product.images 
    : ['https://images.unsplash.com/photo-1734599397715-f030c6d206a0?w=600&h=600&fit=crop'];

  return (
    <div className="min-h-screen bg-background pb-20 md:pb-0">
      <Navbar user={user} onLogout={onLogout} currentPage="marketplace" />
      
      <main className="px-6 lg:px-8 py-8" data-testid="product-detail-main">
        <div className="max-w-7xl mx-auto space-y-6">
          {/* Back Button */}
          <Button 
            variant="outline" 
            onClick={() => navigate('/marketplace')}
            className="flex items-center space-x-2"
            data-testid="back-button"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Marketplace</span>
          </Button>

          <div className="grid lg:grid-cols-2 gap-8">
            {/* Product Images */}
            <div className="space-y-4">
              <div className="aspect-square rounded-3xl overflow-hidden bg-muted">
                <img 
                  src={images[activeImageIndex]}
                  alt={product.name}
                  className="w-full h-full object-cover"
                  data-testid="main-product-image"
                />
              </div>
              
              {images.length > 1 && (
                <div className="flex space-x-2 overflow-x-auto pb-2">
                  {images.map((image, index) => (
                    <button
                      key={image}
                      onClick={() => setActiveImageIndex(index)}
                      className={`flex-shrink-0 w-20 h-20 rounded-xl overflow-hidden border-2 transition-all ${
                        index === activeImageIndex ? 'border-primary' : 'border-transparent'
                      }`}
                      data-testid={`thumbnail-${index}`}
                    >
                      <img 
                        src={image}
                        alt={`${product.name} ${index + 1}`}
                        className="w-full h-full object-cover"
                      />
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Product Info */}
            <div className="space-y-6">
              <div className="space-y-4">
                <div className="flex items-start justify-between">
                  <div className="space-y-2">
                    <Badge className="badge badge-primary">{product.category}</Badge>
                    <h1 className="font-heading text-3xl font-bold text-foreground" data-testid="product-title">
                      {product.name}
                    </h1>
                    <p className="text-muted-foreground">{product.description}</p>
                  </div>
                  
                  <div className="flex space-x-2">
                    <Button 
                      variant="outline" 
                      size="sm" 
                      className={`p-2 ${inWishlist ? 'text-red-500 border-red-500' : ''}`}
                      onClick={toggleWishlist}
                      disabled={wishlistLoading}
                      data-testid="wishlist-btn"
                    >
                      {wishlistLoading ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <Heart className={`w-4 h-4 ${inWishlist ? 'fill-current' : ''}`} />
                      )}
                    </Button>
                    <Button variant="outline" size="sm" className="p-2">
                      <Share2 className="w-4 h-4" />
                    </Button>
                  </div>
                </div>

                <div className="flex items-baseline space-x-4">
                  <div className="font-heading text-4xl font-bold text-primary" data-testid="product-price">
                    ₹{product.price.toLocaleString('en-IN')}
                  </div>
                  <div className="text-muted-foreground">per {product.unit}</div>
                </div>

                <div className="flex items-center space-x-6 text-sm">
                  <div className="flex items-center space-x-2">
                    <Package className="w-4 h-4 text-secondary" />
                    <span className="text-muted-foreground">Stock: </span>
                    <span className="font-medium text-foreground">{product.stock_quantity}</span>
                  </div>
                  <div className="flex items-center space-x-2">
                    <CheckCircle className="w-4 h-4 text-secondary" />
                    <span className="text-muted-foreground">Brand: </span>
                    <span className="font-medium text-foreground">{product.brand}</span>
                  </div>
                </div>

                <div className="bg-accent/10 rounded-xl p-4 space-y-2">
                  <div className="flex items-center space-x-2 text-sm">
                    <Shield className="w-4 h-4 text-accent-foreground" />
                    <span className="font-medium text-accent-foreground">Minimum Order Quantity</span>
                  </div>
                  <p className="text-2xl font-heading font-bold text-accent-foreground">
                    {product.min_order_quantity} {product.unit}
                  </p>
                </div>
              </div>

              {/* Order Section */}
              {user.user_type === 'retailer' && (
                <Card className="card-elevated">
                  <CardHeader>
                    <CardTitle className="font-heading text-lg">Place Order</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="space-y-2">
                      <Label htmlFor="quantity">Quantity ({product.unit})</Label>
                      <Input
                        id="quantity"
                        type="number"
                        min={product.min_order_quantity}
                        max={product.stock_quantity}
                        value={quantity}
                        onChange={(e) => setQuantity(parseInt(e.target.value) || 1)}
                        className="input-field"
                        data-testid="quantity-input"
                      />
                      <p className="text-xs text-muted-foreground">
                        Minimum: {product.min_order_quantity} {product.unit}
                      </p>
                    </div>

                    <div className="bg-muted/50 rounded-xl p-4 space-y-2">
                      <div className="flex justify-between text-sm">
                        <span>Unit Price:</span>
                        <span>₹{product.price.toLocaleString('en-IN')}</span>
                      </div>
                      <div className="flex justify-between text-sm">
                        <span>Quantity:</span>
                        <span>{quantity} {product.unit}</span>
                      </div>
                      <Separator />
                      <div className="flex justify-between font-heading text-lg font-bold">
                        <span>Total:</span>
                        <span className="text-primary">
                          ₹{(quantity * product.price).toLocaleString('en-IN')}
                        </span>
                      </div>
                    </div>

                    <div className="flex space-x-3">
                      <Button 
                        onClick={handleOrderNow}
                        disabled={orderLoading || quantity < product.min_order_quantity}
                        className="flex-1 btn-primary"
                        data-testid="order-now-btn"
                      >
                        {orderLoading ? (
                          <Clock className="w-4 h-4 mr-2 animate-spin" />
                        ) : (
                          <ShoppingCart className="w-4 h-4 mr-2" />
                        )}
                        {orderLoading ? 'Processing...' : 'Order Now'}
                      </Button>
                      <Button 
                        variant="outline" 
                        onClick={handleSendMessage}
                        className="px-4"
                        data-testid="message-distributor-btn"
                      >
                        <MessageCircle className="w-4 h-4" />
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              )}

              {/* Distributor Info */}
              {distributor && (
                <Card className="card-elevated">
                  <CardHeader>
                    <CardTitle className="font-heading text-lg">Distributor Information</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="flex items-start space-x-4">
                      <div className="w-12 h-12 bg-gradient-to-br from-primary to-secondary rounded-xl flex items-center justify-center text-white font-heading text-lg font-bold">
                        {distributor.name.charAt(0)}
                      </div>
                      <div className="flex-1 space-y-1">
                        <h3 className="font-medium text-foreground">{distributor.business_name}</h3>
                        <p className="text-sm text-muted-foreground">{distributor.name}</p>
                        <div className="flex items-center space-x-1">
                          <Star className="w-4 h-4 text-yellow-500 fill-current" />
                          <span className="text-sm font-medium">{distributor.rating || 4.5}</span>
                          <span className="text-xs text-muted-foreground">({distributor.total_reviews || 24} reviews)</span>
                        </div>
                      </div>
                    </div>
                    
                    <div className="space-y-2 text-sm">
                      <div className="flex items-center space-x-2 text-muted-foreground">
                        <MapPin className="w-4 h-4" />
                        <span>{distributor.city}, {distributor.state}</span>
                      </div>
                      <div className="flex items-center space-x-2 text-muted-foreground">
                        <Phone className="w-4 h-4" />
                        <span>{distributor.phone}</span>
                      </div>
                      <div className="flex items-center space-x-2 text-muted-foreground">
                        <Mail className="w-4 h-4" />
                        <span>{distributor.email}</span>
                      </div>
                    </div>
                    
                    <Button 
                      variant="outline" 
                      size="sm" 
                      className="w-full"
                      data-testid="view-distributor-profile-btn"
                    >
                      View Full Profile
                    </Button>
                  </CardContent>
                </Card>
              )}
            </div>
          </div>

          {/* Product Reviews Section */}
          <div className="mt-8">
            <ProductReviews 
              productId={id} 
              token={token} 
              canReview={user?.user_type === 'retailer'}
            />
          </div>
        </div>
      </main>
    </div>
  );
};

export default ProductDetail;