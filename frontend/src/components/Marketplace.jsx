import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { toast } from 'sonner';
import axios from 'axios';
import { 
  Search, 
  Filter, 
  Star, 
  MapPin, 
  Package, 
  TrendingUp,
  ShoppingCart,
  Eye,
  MessageCircle,
  SlidersHorizontal,
  Heart,
  AlertCircle,
  RefreshCw,
  Crown,
  Badge as BadgeIcon,
  GitCompare,
  X,
  Plus,
  ArrowUpDown,
  Minus,
  Trash2
} from 'lucide-react';
import { Link } from 'react-router-dom';
import Navbar from './Navbar';

const ProductCard = ({ product, addToComparison, onWishlistToggle, isInWishlist, addToCart, cartQuantity }) => {
  const [wishlistLoading, setWishlistLoading] = useState(false);
  const [quantity, setQuantity] = useState(product.min_order_quantity || 1);
  
  const handleWishlistClick = async (e) => {
    e.preventDefault();
    e.stopPropagation();
    setWishlistLoading(true);
    await onWishlistToggle(product.id, product.name);
    setWishlistLoading(false);
  };

  return (
  <Card className="card-elevated hover-lift group relative" data-testid={`product-${product.id}`}>
    {/* Premium Badge */}
    {product.is_premium && (
      <div className="absolute top-3 left-3 z-10">
        <Badge className="bg-gradient-to-r from-yellow-400 to-yellow-600 text-yellow-900 border-0 shadow-md">
          <Crown className="w-3 h-3 mr-1" />
          {product.subscription_plan === 'enterprise' ? 'Top Seller' : 'Premium'}
        </Badge>
      </div>
    )}
    
    <div className="relative overflow-hidden rounded-t-3xl">
      <img 
        src={product.images?.[0] || 'https://images.unsplash.com/photo-1734599397715-f030c6d206a0?w=400&h=300&fit=crop'}
        alt={product.name}
        className="w-full h-48 object-cover group-hover:scale-105 transition-transform duration-300"
      />
      <div className="absolute top-3 right-3 flex space-x-2">
        <button
          onClick={handleWishlistClick}
          disabled={wishlistLoading}
          className={`bg-white/90 backdrop-blur-sm rounded-full p-2 hover:bg-white transition-colors ${isInWishlist ? 'text-red-500' : ''}`}
          title={isInWishlist ? 'Remove from wishlist' : 'Add to wishlist'}
          data-testid={`wishlist-btn-${product.id}`}
        >
          {wishlistLoading ? (
            <div className="w-4 h-4 border-2 border-primary border-t-transparent rounded-full animate-spin" />
          ) : (
            <Heart className={`w-4 h-4 ${isInWishlist ? 'fill-current text-red-500' : 'text-muted-foreground hover:text-primary'} transition-colors`} />
          )}
        </button>
        <button
          onClick={() => addToComparison(product)}
          className="bg-white/90 backdrop-blur-sm rounded-full p-2 hover:bg-white transition-colors"
          title="Add to comparison"
          data-testid={`add-comparison-${product.id}`}
        >
          <GitCompare className="w-4 h-4 text-muted-foreground hover:text-primary transition-colors" />
        </button>
      </div>
      <div className="absolute bottom-3 left-3">
        <Badge className="badge badge-primary">{product.category}</Badge>
      </div>
    </div>
    
    <CardContent className="p-6 space-y-4">
      <div className="space-y-2">
        <div className="flex items-start justify-between">
          <h3 className="font-heading text-lg font-semibold text-foreground line-clamp-2 flex-1 pr-2">{product.name}</h3>
          {product.distributor_verified && (
            <Badge className="bg-secondary/10 text-secondary border-secondary/20 text-xs">
              <BadgeIcon className="w-3 h-3 mr-1" />
              Verified
            </Badge>
          )}
        </div>
        <p className="text-sm text-muted-foreground line-clamp-2">{product.description}</p>
        
        {/* Distributor Info */}
        <div className="flex items-center space-x-2 text-xs text-muted-foreground">
          <span>by {product.distributor_name}</span>
          {product.distributor_rating && (
            <div className="flex items-center space-x-1">
              <Star className="w-3 h-3 text-yellow-500 fill-current" />
              <span>{product.distributor_rating}</span>
            </div>
          )}
        </div>
      </div>
      
      <div className="flex items-center justify-between">
        <div>
          <div className="font-heading text-2xl font-bold text-primary">
            ₹{product.price?.toLocaleString('en-IN')}
          </div>
          <div className="text-xs text-muted-foreground">per {product.unit}</div>
        </div>
        <Badge className="badge badge-secondary">
          Min: {product.min_order_quantity} {product.unit}
        </Badge>
      </div>
      
      <div className="flex items-center justify-between pt-2">
        <div className="flex items-center space-x-1 text-xs text-muted-foreground">
          <Package className="w-3 h-3" />
          <span>{product.stock_quantity} in stock</span>
        </div>
        <div className="text-xs text-muted-foreground">{product.brand}</div>
      </div>
      
      <div className="flex space-x-2 pt-2">
        <Link to={`/product/${product.id}`} className="flex-1">
          <Button size="sm" className="w-full" variant="outline" data-testid={`view-product-${product.id}`}>
            <Eye className="w-4 h-4 mr-2" />
            Details
          </Button>
        </Link>
        {cartQuantity > 0 ? (
          <Badge className="bg-primary text-white px-3 py-2">
            {cartQuantity} in cart
          </Badge>
        ) : (
          <Button 
            size="sm" 
            className="flex-1 btn-primary"
            onClick={() => addToCart(product, quantity)}
            data-testid={`add-to-cart-${product.id}`}
          >
            <Plus className="w-4 h-4 mr-1" />
            Add
          </Button>
        )}
      </div>
    </CardContent>
  </Card>
);
};

const DistributorCard = ({ distributor }) => (
  <Card className="card-elevated hover-lift" data-testid={`distributor-${distributor.id}`}>
    <CardContent className="p-6 space-y-4">
      <div className="flex items-start space-x-4">
        <div className="w-16 h-16 bg-gradient-to-br from-primary to-secondary rounded-xl flex items-center justify-center text-white font-heading text-xl font-bold">
          {distributor.name.charAt(0)}
        </div>
        <div className="flex-1 space-y-2">
          <div className="flex items-start justify-between">
            <h3 className="font-heading text-lg font-semibold text-foreground">{distributor.business_name}</h3>
            <div className="flex items-center space-x-1">
              <Star className="w-4 h-4 text-yellow-500 fill-current" />
              <span className="text-sm font-medium text-foreground">{distributor.rating || 4.5}</span>
              <span className="text-xs text-muted-foreground">({distributor.total_reviews || 24})</span>
            </div>
          </div>
          <p className="text-sm text-muted-foreground">{distributor.name}</p>
          <div className="flex items-center space-x-1 text-sm text-muted-foreground">
            <MapPin className="w-4 h-4" />
            <span>{distributor.city}, {distributor.state}</span>
          </div>
        </div>
      </div>
      
      <div className="flex items-center space-x-4 text-xs text-muted-foreground">
        <div className="flex items-center space-x-1">
          <Package className="w-3 h-3" />
          <span>50+ Products</span>
        </div>
        <div className="flex items-center space-x-1">
          <TrendingUp className="w-3 h-3" />
          <span>98% On-time</span>
        </div>
        <div className="flex items-center space-x-1">
          <ShoppingCart className="w-3 h-3" />
          <span>200+ Orders</span>
        </div>
      </div>
      
      <div className="flex space-x-2 pt-2">
        <Button size="sm" className="flex-1 btn-primary">
          View Profile
        </Button>
        <Button size="sm" variant="outline" className="px-3">
          <MessageCircle className="w-4 h-4" />
        </Button>
      </div>
    </CardContent>
  </Card>
);

const Marketplace = ({ user, onLogout, token }) => {
  const navigate = useNavigate();
  const [products, setProducts] = useState([]);
  const [distributors, setDistributors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [selectedCity, setSelectedCity] = useState('all');
  const [activeTab, setActiveTab] = useState('products');
  const [sortBy, setSortBy] = useState('relevance');
  const [priceRange, setPriceRange] = useState({ min: '', max: '' });
  const [comparison, setComparison] = useState([]);
  const [showComparison, setShowComparison] = useState(false);
  const [wishlistIds, setWishlistIds] = useState(new Set());
  const [cart, setCart] = useState([]); // Cart state
  const [showCart, setShowCart] = useState(false); // Show cart panel

  const API_URL = process.env.REACT_APP_BACKEND_URL;

  const fetchWishlist = useCallback(async () => {
    if (!token) return;
    try {
      const response = await axios.get(`${API_URL}/api/wishlist`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      const ids = new Set(response.data.map(item => item.product.id));
      setWishlistIds(ids);
    } catch (error) {
      console.error('Error fetching wishlist:', error);
    }
  }, [token, API_URL]);

  const fetchData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      if (activeTab === 'products') {
        // Use enhanced products API with subscription priority
        const params = {
          category: selectedCategory !== 'all' ? selectedCategory : undefined,
          search: searchTerm || undefined,
          min_price: priceRange.min || undefined,
          max_price: priceRange.max || undefined,
          sort_by: sortBy,
          skip: 0,
          limit: 50
        };
        
        // Remove undefined params
        Object.keys(params).forEach(key => params[key] === undefined && delete params[key]);
        
        const response = await axios.get('/products/enhanced', { params });
        setProducts(response.data);
      } else {
        const response = await axios.get('/distributors', {
          params: {
            city: selectedCity !== 'all' ? selectedCity : undefined,
            skip: 0,
            limit: 20
          }
        });
        setDistributors(response.data);
      }
    } catch (error) {
      console.error('Fetch data error:', error);
      setError(`Failed to load ${activeTab}. Please check your connection and try again.`);
      toast.error(`Failed to load ${activeTab}`);
    } finally {
      setLoading(false);
    }
  }, [activeTab, selectedCategory, selectedCity, searchTerm, sortBy, priceRange]);

  // Memoize expensive filters so we don't recompute on every render
  const filteredProducts = useMemo(() => {
    const q = searchTerm.toLowerCase();
    if (!q) return products;
    return products.filter(product =>
      product.name.toLowerCase().includes(q) ||
      product.description.toLowerCase().includes(q) ||
      product.brand.toLowerCase().includes(q)
    );
  }, [products, searchTerm]);

  const filteredDistributors = useMemo(() => {
    const q = searchTerm.toLowerCase();
    if (!q) return distributors;
    return distributors.filter(distributor =>
      distributor.business_name.toLowerCase().includes(q) ||
      distributor.name.toLowerCase().includes(q) ||
      distributor.city.toLowerCase().includes(q)
    );
  }, [distributors, searchTerm]);

  useEffect(() => {
    fetchWishlist();
  }, [fetchWishlist]);

  useEffect(() => {
    const delayedSearch = setTimeout(() => {
      fetchData();
    }, 300); // Debounce search
    
    return () => clearTimeout(delayedSearch);
  }, [fetchData]);

  const handleWishlistToggle = async (productId, productName) => {
    if (!token) {
      toast.error('Please login to add to wishlist');
      return;
    }

    try {
      if (wishlistIds.has(productId)) {
        await axios.delete(`${API_URL}/api/wishlist/${productId}`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        setWishlistIds(prev => {
          const newSet = new Set(prev);
          newSet.delete(productId);
          return newSet;
        });
        toast.success(`${productName} removed from wishlist`);
      } else {
        await axios.post(`${API_URL}/api/wishlist/${productId}`, {}, {
          headers: { Authorization: `Bearer ${token}` }
        });
        setWishlistIds(prev => new Set([...prev, productId]));
        toast.success(`${productName} added to wishlist`);
      }
    } catch (error) {
      toast.error('Failed to update wishlist');
    }
  };

  const addToComparison = (product) => {
    if (comparison.find(p => p.id === product.id)) {
      toast.info('Product already in comparison');
      return;
    }
    if (comparison.length >= 3) {
      toast.error('Maximum 3 products can be compared');
      return;
    }
    setComparison([...comparison, product]);
    toast.success(`${product.name} added to comparison`);
  };

  const removeFromComparison = (productId) => {
    setComparison(comparison.filter(p => p.id !== productId));
  };

  const clearComparison = () => {
    setComparison([]);
    setShowComparison(false);
  };

  // Cart functions
  const addToCart = (product, quantity = 1) => {
    const existingItem = cart.find(item => item.id === product.id);
    
    if (existingItem) {
      // Check if different distributor
      if (cart.length > 0 && cart[0].distributor_id !== product.distributor_id) {
        toast.error('You can only order from one distributor at a time. Please clear cart first.');
        return;
      }
      setCart(cart.map(item => 
        item.id === product.id 
          ? { ...item, quantity: item.quantity + quantity }
          : item
      ));
      toast.success(`Updated quantity for ${product.name}`);
    } else {
      // Check if different distributor
      if (cart.length > 0 && cart[0].distributor_id !== product.distributor_id) {
        toast.error('You can only order from one distributor at a time. Please clear cart first.');
        return;
      }
      setCart([...cart, {
        id: product.id,
        product_id: product.id,
        name: product.name,
        price: product.price,
        quantity: quantity,
        image: product.images?.[0],
        distributor_id: product.distributor_id,
        distributor_name: product.distributor_name,
        brand: product.brand,
        category: product.category
      }]);
      toast.success(`${product.name} added to cart`);
    }
    setShowCart(true);
  };

  const updateCartQuantity = (productId, newQuantity) => {
    if (newQuantity < 1) {
      removeFromCart(productId);
      return;
    }
    setCart(cart.map(item => 
      item.id === productId ? { ...item, quantity: newQuantity } : item
    ));
  };

  const removeFromCart = (productId) => {
    setCart(cart.filter(item => item.id !== productId));
    toast.success('Item removed from cart');
  };

  const clearCart = () => {
    setCart([]);
    setShowCart(false);
  };

  const getCartQuantity = (productId) => {
    const item = cart.find(item => item.id === productId);
    return item ? item.quantity : 0;
  };

  const cartTotal = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
  const cartItemCount = cart.reduce((sum, item) => sum + item.quantity, 0);

  const proceedToCheckout = () => {
    if (cart.length === 0) {
      toast.error('Your cart is empty');
      return;
    }
    navigate('/checkout', {
      state: {
        items: cart,
        distributorId: cart[0].distributor_id,
        distributorName: cart[0].distributor_name
      }
    });
  };

  const categories = [
    'Baby Food', 'Diapers', 'Baby Care', 'Toys', 'Clothing', 'Feeding', 'Health & Safety', 'Baby Gear'
  ];

  const cities = [
    'Mumbai', 'Delhi', 'Bangalore', 'Hyderabad', 'Chennai', 'Kolkata', 'Pune', 'Ahmedabad', 'Jaipur', 'Surat'
  ];

  return (
    <div className="min-h-screen bg-background pb-20 md:pb-0">
      <Navbar user={user} onLogout={onLogout} currentPage="marketplace" />
      
      <main className="px-6 lg:px-8 py-8" data-testid="marketplace-main">
        <div className="max-w-7xl mx-auto space-y-6">
          {/* Header */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h1 className="font-heading text-3xl font-bold text-foreground">Marketplace</h1>
                <p className="text-muted-foreground">
                  {user.user_type === 'retailer' 
                    ? 'Discover products and connect with trusted distributors'
                    : 'Connect with retailers and grow your business network'
                  }
                </p>
              </div>
              <div className="flex items-center gap-3">
                {cart.length > 0 && (
                  <Button 
                    onClick={() => setShowCart(!showCart)}
                    className="btn-primary relative"
                    data-testid="cart-button"
                  >
                    <ShoppingCart className="w-5 h-5 mr-2" />
                    Cart
                    <Badge className="absolute -top-2 -right-2 bg-secondary text-white rounded-full h-5 w-5 p-0 flex items-center justify-center text-xs">
                      {cartItemCount}
                    </Badge>
                  </Button>
                )}
                <Button variant="outline" className="hidden md:flex items-center space-x-2">
                  <SlidersHorizontal className="w-4 h-4" />
                  <span>Advanced Filters</span>
                </Button>
              </div>
            </div>
            
            {/* Search and Filters */}
            <div className="space-y-4">
              <div className="flex flex-col lg:flex-row gap-4">
                <div className="relative flex-1">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-muted-foreground" />
                  <Input
                    placeholder={`Search ${activeTab}...`}
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="input-field pl-10"
                    data-testid="search-input"
                  />
                </div>
                
                {activeTab === 'products' ? (
                  <>
                    <Select value={selectedCategory} onValueChange={setSelectedCategory}>
                      <SelectTrigger className="w-full lg:w-48" data-testid="category-filter">
                        <SelectValue placeholder="All Categories" />
                      </SelectTrigger>
                      <SelectContent className="z-[60]">
                        <SelectItem value="all">All Categories</SelectItem>
                        {categories.map((category) => (
                          <SelectItem key={category} value={category} className="cursor-pointer">{category}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    
                    <Select value={sortBy} onValueChange={setSortBy}>
                      <SelectTrigger className="w-full lg:w-48" data-testid="sort-filter">
                        <ArrowUpDown className="w-4 h-4 mr-2" />
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent className="z-[60]">
                        <SelectItem value="relevance">Relevance (Premium first)</SelectItem>
                        <SelectItem value="price_low">Price: Low to High</SelectItem>
                        <SelectItem value="price_high">Price: High to Low</SelectItem>
                        <SelectItem value="newest">Newest First</SelectItem>
                      </SelectContent>
                    </Select>
                  </>
                ) : (
                  <Select value={selectedCity} onValueChange={setSelectedCity}>
                    <SelectTrigger className="w-full lg:w-48" data-testid="city-filter">
                      <SelectValue placeholder="All Cities" />
                    </SelectTrigger>
                    <SelectContent className="z-[60]">
                      <SelectItem value="all">All Cities</SelectItem>
                      {cities.map((city) => (
                        <SelectItem key={city} value={city} className="cursor-pointer">{city}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              </div>
              
              {/* Advanced Filters for Products */}
              {activeTab === 'products' && (
                <div className="flex flex-col md:flex-row gap-4 p-4 bg-muted/30 rounded-xl">
                  <div className="flex items-center space-x-4">
                    <span className="text-sm font-medium text-foreground">Price Range:</span>
                    <Input
                      type="number"
                      placeholder="Min ₹"
                      value={priceRange.min}
                      onChange={(e) => setPriceRange({...priceRange, min: e.target.value})}
                      className="w-24 h-8"
                    />
                    <span className="text-muted-foreground">to</span>
                    <Input
                      type="number"
                      placeholder="Max ₹"
                      value={priceRange.max}
                      onChange={(e) => setPriceRange({...priceRange, max: e.target.value})}
                      className="w-24 h-8"
                    />
                  </div>
                  
                  {comparison.length > 0 && (
                    <Button
                      onClick={() => setShowComparison(!showComparison)}
                      variant="outline"
                      className="flex items-center space-x-2"
                      data-testid="toggle-comparison-btn"
                    >
                      <GitCompare className="w-4 h-4" />
                      <span>Compare ({comparison.length})</span>
                    </Button>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Tabs */}
          <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
            <TabsList className="grid w-full grid-cols-2 max-w-md bg-muted/50 rounded-full p-1" data-testid="marketplace-tabs">
              <TabsTrigger value="products" className="rounded-full font-medium" data-testid="products-tab">
                Products
              </TabsTrigger>
              <TabsTrigger value="distributors" className="rounded-full font-medium" data-testid="distributors-tab">
                Distributors
              </TabsTrigger>
            </TabsList>

            <TabsContent value="products" className="space-y-6">
              {loading ? (
                <div className="text-center py-12 space-y-4">
                  <div className="animate-spin rounded-full h-12 w-12 border-4 border-primary border-t-transparent mx-auto"></div>
                  <p className="text-muted-foreground animate-pulse">Loading products...</p>
                </div>
              ) : error ? (
                <div className="text-center py-12 space-y-4">
                  <div className="w-16 h-16 bg-destructive/10 rounded-full flex items-center justify-center mx-auto">
                    <AlertCircle className="w-8 h-8 text-destructive" />
                  </div>
                  <div className="space-y-2">
                    <h3 className="font-heading text-xl font-bold text-foreground">Unable to Load Products</h3>
                    <p className="text-muted-foreground max-w-md mx-auto">{error}</p>
                    <Button onClick={fetchData} className="btn-primary mt-4">
                      <RefreshCw className="w-4 h-4 mr-2" />
                      Try Again
                    </Button>
                  </div>
                </div>
              ) : products.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {filteredProducts.map((product) => (
                    <ProductCard 
                      key={product.id} 
                      product={product} 
                      addToComparison={addToComparison}
                      onWishlistToggle={handleWishlistToggle}
                      isInWishlist={wishlistIds.has(product.id)}
                      addToCart={addToCart}
                      cartQuantity={getCartQuantity(product.id)}
                    />
                  ))}
                </div>
              ) : (
                <div className="text-center py-12">
                  <Package className="w-16 h-16 text-muted-foreground mx-auto mb-4" />
                  <h3 className="font-heading text-lg font-semibold text-foreground mb-2">No products found</h3>
                  <p className="text-muted-foreground">Try adjusting your search criteria or check back later for new listings.</p>
                </div>
              )}
            </TabsContent>

            <TabsContent value="distributors" className="space-y-6">
              {loading ? (
                <div className="text-center py-12 space-y-4">
                  <div className="animate-spin rounded-full h-12 w-12 border-4 border-primary border-t-transparent mx-auto"></div>
                  <p className="text-muted-foreground animate-pulse">Loading distributors...</p>
                </div>
              ) : error ? (
                <div className="text-center py-12 space-y-4">
                  <div className="w-16 h-16 bg-destructive/10 rounded-full flex items-center justify-center mx-auto">
                    <AlertCircle className="w-8 h-8 text-destructive" />
                  </div>
                  <div className="space-y-2">
                    <h3 className="font-heading text-xl font-bold text-foreground">Unable to Load Distributors</h3>
                    <p className="text-muted-foreground max-w-md mx-auto">{error}</p>
                    <Button onClick={fetchData} className="btn-primary mt-4">
                      <RefreshCw className="w-4 h-4 mr-2" />
                      Try Again
                    </Button>
                  </div>
                </div>
              ) : distributors.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {filteredDistributors.map((distributor) => (
                    <DistributorCard key={distributor.id} distributor={distributor} />
                  ))}
                </div>
              ) : (
                <div className="text-center py-12">
                  <TrendingUp className="w-16 h-16 text-muted-foreground mx-auto mb-4" />
                  <h3 className="font-heading text-lg font-semibold text-foreground mb-2">No distributors found</h3>
                  <p className="text-muted-foreground">Try adjusting your search criteria or check back later for new distributors.</p>
                </div>
              )}
            </TabsContent>
          </Tabs>
        </div>
      </main>

      {/* Comparison Panel */}
      {showComparison && comparison.length > 0 && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-end justify-center p-4">
          <div className="bg-background rounded-t-3xl w-full max-w-6xl max-h-[80vh] overflow-hidden shadow-2xl">
            <div className="p-6 border-b border-border">
              <div className="flex items-center justify-between">
                <h3 className="font-heading text-xl font-bold text-foreground">
                  Product Comparison ({comparison.length}/3)
                </h3>
                <div className="flex items-center space-x-2">
                  <Button
                    onClick={clearComparison}
                    variant="outline"
                    size="sm"
                    className="text-muted-foreground"
                  >
                    Clear All
                  </Button>
                  <Button
                    onClick={() => setShowComparison(false)}
                    variant="ghost"
                    size="sm"
                    className="p-2"
                  >
                    <X className="w-4 h-4" />
                  </Button>
                </div>
              </div>
            </div>
            
            <div className="p-6 overflow-y-auto max-h-[60vh]">
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {comparison.map((product) => (
                  <div key={product.id} className="relative">
                    <Button
                      onClick={() => removeFromComparison(product.id)}
                      variant="ghost"
                      size="sm"
                      className="absolute top-2 right-2 z-10 p-1 h-auto bg-white/90 hover:bg-white"
                    >
                      <X className="w-3 h-3" />
                    </Button>
                    
                    <Card className="card-elevated">
                      <div className="relative overflow-hidden rounded-t-3xl">
                        <img 
                          src={product.images?.[0] || 'https://images.unsplash.com/photo-1734599397715-f030c6d206a0?w=400&h=300&fit=crop'}
                          alt={product.name}
                          className="w-full h-32 object-cover"
                        />
                        {product.is_premium && (
                          <div className="absolute top-2 left-2">
                            <Badge className="bg-gradient-to-r from-yellow-400 to-yellow-600 text-yellow-900 border-0 text-xs">
                              <Crown className="w-3 h-3 mr-1" />
                              Premium
                            </Badge>
                          </div>
                        )}
                      </div>
                      
                      <CardContent className="p-4 space-y-3">
                        <div>
                          <h4 className="font-semibold text-sm line-clamp-2 mb-1">{product.name}</h4>
                          <p className="text-xs text-muted-foreground">by {product.distributor_name}</p>
                        </div>
                        
                        <div className="space-y-2 text-xs">
                          <div className="flex justify-between">
                            <span className="text-muted-foreground">Price:</span>
                            <span className="font-semibold text-primary">₹{product.price?.toLocaleString('en-IN')}</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-muted-foreground">Category:</span>
                            <span>{product.category}</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-muted-foreground">Brand:</span>
                            <span>{product.brand}</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-muted-foreground">Min Order:</span>
                            <span>{product.min_order_quantity} {product.unit}</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-muted-foreground">Stock:</span>
                            <span>{product.stock_quantity} units</span>
                          </div>
                          {product.distributor_rating && (
                            <div className="flex justify-between">
                              <span className="text-muted-foreground">Distributor:</span>
                              <div className="flex items-center space-x-1">
                                <Star className="w-3 h-3 text-yellow-500 fill-current" />
                                <span>{product.distributor_rating}</span>
                              </div>
                            </div>
                          )}
                        </div>
                        
                        <Link to={`/product/${product.id}`} className="block">
                          <Button size="sm" className="w-full btn-primary text-xs">
                            View Details
                          </Button>
                        </Link>
                      </CardContent>
                    </Card>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Cart Sidebar */}
      {showCart && cart.length > 0 && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <div className="absolute inset-0 bg-black/50" onClick={() => setShowCart(false)} />
          <div className="relative w-full max-w-md bg-background shadow-xl flex flex-col animate-in slide-in-from-right">
            {/* Cart Header */}
            <div className="p-4 border-b flex items-center justify-between bg-card">
              <div className="flex items-center gap-3">
                <ShoppingCart className="w-5 h-5 text-primary" />
                <div>
                  <h3 className="font-heading font-semibold">Shopping Cart</h3>
                  <p className="text-xs text-muted-foreground">{cartItemCount} items from {cart[0]?.distributor_name}</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Button 
                  variant="ghost" 
                  size="sm"
                  className="text-red-500 text-xs"
                  onClick={clearCart}
                >
                  Clear All
                </Button>
                <Button variant="ghost" size="icon" onClick={() => setShowCart(false)}>
                  <X className="w-5 h-5" />
                </Button>
              </div>
            </div>
            
            {/* Cart Items */}
            <div className="flex-1 overflow-y-auto p-4 space-y-3">
              {cart.map((item) => (
                <div key={item.id} className="flex gap-3 p-3 bg-muted/30 rounded-xl">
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
                  <div className="flex-1 min-w-0">
                    <h4 className="font-medium text-sm line-clamp-1">{item.name}</h4>
                    <p className="text-xs text-muted-foreground">₹{item.price.toLocaleString('en-IN')} each</p>
                    
                    {/* Quantity Controls */}
                    <div className="flex items-center gap-2 mt-2">
                      <Button 
                        variant="outline" 
                        size="icon" 
                        className="h-7 w-7"
                        onClick={() => updateCartQuantity(item.id, item.quantity - 1)}
                      >
                        <Minus className="w-3 h-3" />
                      </Button>
                      <span className="w-8 text-center text-sm font-medium">{item.quantity}</span>
                      <Button 
                        variant="outline" 
                        size="icon" 
                        className="h-7 w-7"
                        onClick={() => updateCartQuantity(item.id, item.quantity + 1)}
                      >
                        <Plus className="w-3 h-3" />
                      </Button>
                      <Button 
                        variant="ghost" 
                        size="icon" 
                        className="h-7 w-7 text-red-500 hover:text-red-600 ml-auto"
                        onClick={() => removeFromCart(item.id)}
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="font-bold text-sm">₹{(item.price * item.quantity).toLocaleString('en-IN')}</p>
                  </div>
                </div>
              ))}
            </div>
            
            {/* Cart Footer */}
            <div className="p-4 border-t bg-card space-y-4">
              <div className="flex justify-between items-center">
                <span className="text-muted-foreground">Subtotal</span>
                <span className="font-bold text-xl text-primary">₹{cartTotal.toLocaleString('en-IN')}</span>
              </div>
              <p className="text-xs text-muted-foreground">Taxes and shipping calculated at checkout</p>
              <Button 
                onClick={proceedToCheckout}
                className="w-full btn-primary py-6"
                data-testid="proceed-to-checkout-btn"
              >
                Proceed to Checkout
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Marketplace;