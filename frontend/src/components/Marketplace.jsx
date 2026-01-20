import React, { useState, useEffect } from 'react';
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
  Compare,
  X,
  Plus,
  ArrowUpDown
} from 'lucide-react';
import { Link } from 'react-router-dom';
import Navbar from './Navbar';

const ProductCard = ({ product, addToComparison }) => (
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
        <div className="bg-white/90 backdrop-blur-sm rounded-full p-2">
          <Heart className="w-4 h-4 text-muted-foreground hover:text-primary cursor-pointer transition-colors" />
        </div>
        <button
          onClick={() => addToComparison(product)}
          className="bg-white/90 backdrop-blur-sm rounded-full p-2 hover:bg-white transition-colors"
          title="Add to comparison"
          data-testid={`add-comparison-${product.id}`}
        >
          <Compare className="w-4 h-4 text-muted-foreground hover:text-primary transition-colors" />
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
          <Button size="sm" className="w-full btn-primary" data-testid={`view-product-${product.id}`}>
            <Eye className="w-4 h-4 mr-2" />
            View Details
          </Button>
        </Link>
        <Button size="sm" variant="outline" className="px-3">
          <MessageCircle className="w-4 h-4" />
        </Button>
      </div>
    </CardContent>
  </Card>
);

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

const Marketplace = ({ user, onLogout }) => {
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

  useEffect(() => {
    const delayedSearch = setTimeout(() => {
      fetchData();
    }, 300); // Debounce search
    
    return () => clearTimeout(delayedSearch);
  }, [activeTab, selectedCategory, selectedCity, searchTerm, sortBy, priceRange]);

  const fetchData = async () => {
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

  const categories = [
    'Baby Food', 'Diapers', 'Baby Care', 'Toys', 'Clothing', 'Feeding', 'Health & Safety', 'Baby Gear'
  ];

  const cities = [
    'Mumbai', 'Delhi', 'Bangalore', 'Hyderabad', 'Chennai', 'Kolkata', 'Pune', 'Ahmedabad', 'Jaipur', 'Surat'
  ];

  const ProductCard = ({ product }) => (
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
          <div className="bg-white/90 backdrop-blur-sm rounded-full p-2">
            <Heart className="w-4 h-4 text-muted-foreground hover:text-primary cursor-pointer transition-colors" />
          </div>
          <button
            onClick={() => addToComparison(product)}
            className="bg-white/90 backdrop-blur-sm rounded-full p-2 hover:bg-white transition-colors"
            title="Add to comparison"
            data-testid={`add-comparison-${product.id}`}
          >
            <Compare className="w-4 h-4 text-muted-foreground hover:text-primary transition-colors" />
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
            <Button size="sm" className="w-full btn-primary" data-testid={`view-product-${product.id}`}>
              <Eye className="w-4 h-4 mr-2" />
              View Details
            </Button>
          </Link>
          <Button size="sm" variant="outline" className="px-3">
            <MessageCircle className="w-4 h-4" />
          </Button>
        </div>
      </CardContent>
    </Card>
  );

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
              <Button variant="outline" className="hidden md:flex items-center space-x-2">
                <SlidersHorizontal className="w-4 h-4" />
                <span>Advanced Filters</span>
              </Button>
            </div>
            
            {/* Search and Filters */}
            <div className="flex flex-col md:flex-row gap-4">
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
                <Select value={selectedCategory} onValueChange={setSelectedCategory}>
                  <SelectTrigger className="w-full md:w-48" data-testid="category-filter">
                    <SelectValue placeholder="All Categories" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Categories</SelectItem>
                    {categories.map((category) => (
                      <SelectItem key={category} value={category}>{category}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              ) : (
                <Select value={selectedCity} onValueChange={setSelectedCity}>
                  <SelectTrigger className="w-full md:w-48" data-testid="city-filter">
                    <SelectValue placeholder="All Cities" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Cities</SelectItem>
                    {cities.map((city) => (
                      <SelectItem key={city} value={city}>{city}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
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
                  {products
                    .filter(product => 
                      product.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                      product.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
                      product.brand.toLowerCase().includes(searchTerm.toLowerCase())
                    )
                    .map((product) => (
                      <ProductCard key={product.id} product={product} />
                    ))
                  }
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
                  {distributors
                    .filter(distributor => 
                      distributor.business_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                      distributor.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                      distributor.city.toLowerCase().includes(searchTerm.toLowerCase())
                    )
                    .map((distributor) => (
                      <DistributorCard key={distributor.id} distributor={distributor} />
                    ))
                  }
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
    </div>
  );
};

export default Marketplace;