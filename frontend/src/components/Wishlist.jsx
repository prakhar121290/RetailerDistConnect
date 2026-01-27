import React, { useState, useEffect, useCallback } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { toast } from 'sonner';
import axios from 'axios';
import { Link } from 'react-router-dom';
import { 
  Heart, 
  Trash2, 
  ShoppingCart, 
  Package,
  Loader2,
  AlertTriangle
} from 'lucide-react';

const API_URL = process.env.REACT_APP_BACKEND_URL;

const Wishlist = ({ token, onAddToCart }) => {
  const [wishlistItems, setWishlistItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [removingId, setRemovingId] = useState(null);

  const fetchWishlist = useCallback(async () => {
    try {
      setLoading(true);
      const response = await axios.get(`${API_URL}/api/wishlist`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setWishlistItems(response.data);
    } catch (error) {
      console.error('Error fetching wishlist:', error);
      toast.error('Failed to load wishlist');
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    fetchWishlist();
  }, [fetchWishlist]);

  const handleRemove = async (productId, productName) => {
    try {
      setRemovingId(productId);
      await axios.delete(`${API_URL}/api/wishlist/${productId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setWishlistItems(prev => prev.filter(item => item.product.id !== productId));
      toast.success(`${productName} removed from wishlist`);
    } catch (error) {
      toast.error('Failed to remove item');
    } finally {
      setRemovingId(null);
    }
  };

  if (loading) {
    return (
      <Card className="w-full" data-testid="wishlist-loading">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Heart className="w-5 h-5 text-primary fill-primary" />
            My Wishlist
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-center py-12">
            <Loader2 className="w-8 h-8 animate-spin text-primary" />
          </div>
        </CardContent>
      </Card>
    );
  }

  if (wishlistItems.length === 0) {
    return (
      <Card className="w-full" data-testid="wishlist-empty">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Heart className="w-5 h-5 text-primary" />
            My Wishlist
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-center py-12 text-muted-foreground">
            <Heart className="w-12 h-12 mx-auto mb-4 opacity-50" />
            <p>Your wishlist is empty</p>
            <p className="text-sm mt-2">Save products you like to find them easily later!</p>
            <Link to="/marketplace">
              <Button className="mt-4">Browse Products</Button>
            </Link>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="w-full" data-testid="wishlist">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Heart className="w-5 h-5 text-primary fill-primary" />
          My Wishlist
          <Badge variant="secondary" className="ml-2">{wishlistItems.length} items</Badge>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {wishlistItems.map((item) => (
          <div
            key={item.id}
            className="flex items-center gap-4 p-4 border rounded-xl hover:border-primary/30 transition-colors"
            data-testid={`wishlist-item-${item.product.id}`}
          >
            {/* Product Image */}
            <Link to={`/product/${item.product.id}`} className="flex-shrink-0">
              {item.product.images?.[0] ? (
                <img
                  src={item.product.images[0]}
                  alt={item.product.name}
                  className="w-20 h-20 rounded-lg object-cover"
                />
              ) : (
                <div className="w-20 h-20 bg-muted rounded-lg flex items-center justify-center">
                  <Package className="w-8 h-8 text-muted-foreground" />
                </div>
              )}
            </Link>

            {/* Product Info */}
            <div className="flex-1 min-w-0">
              <Link to={`/product/${item.product.id}`}>
                <h3 className="font-semibold text-foreground hover:text-primary transition-colors line-clamp-1">
                  {item.product.name}
                </h3>
              </Link>
              <p className="text-sm text-muted-foreground">{item.product.brand} • {item.product.category}</p>
              <p className="text-xs text-muted-foreground">by {item.product.distributor_name}</p>
              
              <div className="flex items-center gap-2 mt-2">
                <span className="font-bold text-primary">
                  ₹{item.product.price?.toLocaleString('en-IN')}
                </span>
                <span className="text-xs text-muted-foreground">per {item.product.unit}</span>
                
                {!item.product.active && (
                  <Badge variant="destructive" className="text-xs">
                    <AlertTriangle className="w-3 h-3 mr-1" />
                    Unavailable
                  </Badge>
                )}
              </div>
            </div>

            {/* Actions */}
            <div className="flex flex-col gap-2">
              {item.product.active && onAddToCart && (
                <Button
                  size="sm"
                  onClick={() => onAddToCart(item.product)}
                  data-testid={`add-to-cart-${item.product.id}`}
                >
                  <ShoppingCart className="w-4 h-4 mr-1" />
                  Order
                </Button>
              )}
              <Button
                variant="outline"
                size="sm"
                onClick={() => handleRemove(item.product.id, item.product.name)}
                disabled={removingId === item.product.id}
                data-testid={`remove-wishlist-${item.product.id}`}
              >
                {removingId === item.product.id ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Trash2 className="w-4 h-4" />
                )}
              </Button>
            </div>
          </div>
        ))}
      </CardContent>
    </Card>
  );
};

export default Wishlist;
