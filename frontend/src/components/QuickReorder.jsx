import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { toast } from 'sonner';
import axios from 'axios';
import { 
  RefreshCw, 
  Package, 
  Clock, 
  CheckCircle, 
  XCircle,
  ChevronDown,
  ChevronUp,
  ShoppingCart,
  AlertTriangle,
  Loader2
} from 'lucide-react';

const API_URL = process.env.REACT_APP_BACKEND_URL;

const QuickReorder = ({ token }) => {
  const navigate = useNavigate();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [expandedOrder, setExpandedOrder] = useState(null);

  const fetchOrderHistory = useCallback(async () => {
    try {
      setLoading(true);
      const response = await axios.get(`${API_URL}/api/orders/history`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setOrders(response.data);
    } catch (error) {
      console.error('Error fetching order history:', error);
      toast.error('Failed to load order history');
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    fetchOrderHistory();
  }, [fetchOrderHistory]);

  const handleQuickReorder = async (orderId) => {
    try {
      setReorderingId(orderId);
      const response = await axios.post(
        `${API_URL}/api/orders/quick-reorder/${orderId}`,
        {},
        { headers: { Authorization: `Bearer ${token}` } }
      );
      
      const { unavailable_products, items_count, total_amount, distributor_name } = response.data;
      
      if (unavailable_products && unavailable_products.length > 0) {
        toast.warning(
          `Order placed! ${unavailable_products.length} product(s) were unavailable and excluded.`,
          { duration: 5000 }
        );
      } else {
        toast.success(
          `Order placed successfully! ${items_count} items from ${distributor_name} - ₹${total_amount.toLocaleString('en-IN')}`,
          { duration: 4000 }
        );
      }
      
      // Refresh order history
      fetchOrderHistory();
    } catch (error) {
      console.error('Error reordering:', error);
      const message = error.response?.data?.detail || 'Failed to place reorder';
      toast.error(message);
    } finally {
      setReorderingId(null);
    }
  };

  const getStatusColor = (status) => {
    const colors = {
      pending: 'bg-yellow-100 text-yellow-800',
      confirmed: 'bg-blue-100 text-blue-800',
      shipped: 'bg-purple-100 text-purple-800',
      delivered: 'bg-green-100 text-green-800',
      cancelled: 'bg-red-100 text-red-800'
    };
    return colors[status] || 'bg-gray-100 text-gray-800';
  };

  const getPaymentStatusIcon = (status) => {
    if (status === 'paid') return <CheckCircle className="w-4 h-4 text-green-500" />;
    if (status === 'failed') return <XCircle className="w-4 h-4 text-red-500" />;
    return <Clock className="w-4 h-4 text-yellow-500" />;
  };

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-IN', {
      day: 'numeric',
      month: 'short',
      year: 'numeric'
    });
  };

  if (loading) {
    return (
      <Card className="w-full" data-testid="quick-reorder-loading">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <RefreshCw className="w-5 h-5 text-primary" />
            Quick Reorder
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

  if (orders.length === 0) {
    return (
      <Card className="w-full" data-testid="quick-reorder-empty">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <RefreshCw className="w-5 h-5 text-primary" />
            Quick Reorder
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-center py-12 text-muted-foreground">
            <Package className="w-12 h-12 mx-auto mb-4 opacity-50" />
            <p>No previous orders found.</p>
            <p className="text-sm mt-2">Start shopping to see your order history here!</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="w-full" data-testid="quick-reorder">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <RefreshCw className="w-5 h-5 text-primary" />
          Quick Reorder
          <Badge variant="secondary" className="ml-2">{orders.length} orders</Badge>
        </CardTitle>
        <p className="text-sm text-muted-foreground">
          Quickly repeat your previous orders with one click
        </p>
      </CardHeader>
      <CardContent className="space-y-4">
        {orders.map((order) => (
          <div
            key={order.id}
            className="border rounded-xl overflow-hidden hover:border-primary/30 transition-colors"
            data-testid={`order-${order.id}`}
          >
            {/* Order Header */}
            <div 
              className="p-4 bg-muted/30 cursor-pointer"
              onClick={() => setExpandedOrder(expandedOrder === order.id ? null : order.id)}
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-primary/10 rounded-full flex items-center justify-center">
                    <Package className="w-5 h-5 text-primary" />
                  </div>
                  <div>
                    <p className="font-semibold text-foreground">
                      {order.distributor?.business_name || 'Unknown Distributor'}
                    </p>
                    <div className="flex items-center gap-2 text-sm text-muted-foreground">
                      <Clock className="w-3 h-3" />
                      {formatDate(order.created_at)}
                      <span className="mx-1">•</span>
                      {order.products.length} items
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <div className="text-right">
                    <p className="font-semibold text-lg">₹{order.total_amount.toLocaleString('en-IN')}</p>
                    <div className="flex items-center gap-2">
                      <Badge className={getStatusColor(order.status)}>
                        {order.status}
                      </Badge>
                      {getPaymentStatusIcon(order.payment_status)}
                    </div>
                  </div>
                  {expandedOrder === order.id ? (
                    <ChevronUp className="w-5 h-5 text-muted-foreground" />
                  ) : (
                    <ChevronDown className="w-5 h-5 text-muted-foreground" />
                  )}
                </div>
              </div>
            </div>

            {/* Expanded Order Details */}
            {expandedOrder === order.id && (
              <div className="p-4 border-t bg-background">
                <div className="space-y-3 mb-4">
                  {order.products.map((item, idx) => (
                    <div 
                      key={idx} 
                      className={`flex items-center gap-3 p-3 rounded-lg ${
                        item.is_available ? 'bg-muted/30' : 'bg-red-50'
                      }`}
                    >
                      {item.product_image ? (
                        <img 
                          src={item.product_image} 
                          alt={item.product_name}
                          className="w-12 h-12 rounded-lg object-cover"
                        />
                      ) : (
                        <div className="w-12 h-12 bg-muted rounded-lg flex items-center justify-center">
                          <Package className="w-6 h-6 text-muted-foreground" />
                        </div>
                      )}
                      <div className="flex-1">
                        <div className="flex items-center gap-2">
                          <p className="font-medium">{item.product_name}</p>
                          {!item.is_available && (
                            <Badge variant="destructive" className="text-xs">
                              <AlertTriangle className="w-3 h-3 mr-1" />
                              Unavailable
                            </Badge>
                          )}
                        </div>
                        <p className="text-sm text-muted-foreground">
                          {item.brand} • {item.category}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="font-semibold">₹{item.price.toLocaleString('en-IN')}</p>
                        <p className="text-sm text-muted-foreground">Qty: {item.quantity}</p>
                        {item.is_available && item.current_price !== item.price && (
                          <p className="text-xs text-orange-600">
                            Now: ₹{item.current_price.toLocaleString('en-IN')}
                          </p>
                        )}
                      </div>
                    </div>
                  ))}
                </div>

                {/* Quick Reorder Button */}
                <Button
                  onClick={() => handleQuickReorder(order.id)}
                  disabled={reorderingId === order.id || !order.products.some(p => p.is_available)}
                  className="w-full"
                  data-testid={`reorder-btn-${order.id}`}
                >
                  {reorderingId === order.id ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      Placing Order...
                    </>
                  ) : (
                    <>
                      <ShoppingCart className="w-4 h-4 mr-2" />
                      Reorder Now
                      {order.products.some(p => !p.is_available) && (
                        <span className="ml-2 text-xs opacity-75">
                          (available items only)
                        </span>
                      )}
                    </>
                  )}
                </Button>
              </div>
            )}
          </div>
        ))}
      </CardContent>
    </Card>
  );
};

export default QuickReorder;
