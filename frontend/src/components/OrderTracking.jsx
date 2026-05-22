import React, { useState, useEffect, useCallback } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { toast } from 'sonner';
import axios from 'axios';
import { 
  Package, 
  Truck, 
  CheckCircle, 
  Clock, 
  MapPin,
  Phone,
  Building,
  ChevronDown,
  ChevronUp,
  Loader2,
  AlertCircle,
  XCircle,
  ArrowRight,
  Box,
  Home,
  FileText,
  Download
} from 'lucide-react';
import Invoice from './Invoice';

const API_URL = process.env.REACT_APP_BACKEND_URL;

const statusConfig = {
  pending: { label: 'Order Placed', icon: Clock, color: 'bg-yellow-500', textColor: 'text-yellow-600' },
  confirmed: { label: 'Confirmed', icon: CheckCircle, color: 'bg-blue-500', textColor: 'text-blue-600' },
  processing: { label: 'Processing', icon: Box, color: 'bg-purple-500', textColor: 'text-purple-600' },
  shipped: { label: 'Shipped', icon: Truck, color: 'bg-indigo-500', textColor: 'text-indigo-600' },
  out_for_delivery: { label: 'Out for Delivery', icon: Truck, color: 'bg-orange-500', textColor: 'text-orange-600' },
  delivered: { label: 'Delivered', icon: Home, color: 'bg-green-500', textColor: 'text-green-600' },
  cancelled: { label: 'Cancelled', icon: XCircle, color: 'bg-red-500', textColor: 'text-red-600' }
};

const statusOrder = ['pending', 'confirmed', 'processing', 'shipped', 'out_for_delivery', 'delivered'];

const OrderTrackingTimeline = ({ statusHistory, currentStatus }) => {
  const currentIndex = statusOrder.indexOf(currentStatus);
  
  return (
    <div className="relative" data-testid="tracking-timeline">
      {/* Progress Line */}
      <div className="absolute left-4 top-0 bottom-0 w-0.5 bg-muted" />
      
      {statusHistory.map((entry, index) => {
        const config = statusConfig[entry.status] || statusConfig.pending;
        const Icon = config.icon;
        const isCompleted = statusOrder.indexOf(entry.status) <= currentIndex;
        
        return (
          <div key={`${entry.status}-${entry.timestamp || index}`} className="relative flex gap-4 pb-6 last:pb-0">
            {/* Status Dot */}
            <div className={`relative z-10 w-8 h-8 rounded-full flex items-center justify-center ${
              isCompleted ? config.color : 'bg-muted'
            }`}>
              <Icon className={`w-4 h-4 ${isCompleted ? 'text-white' : 'text-muted-foreground'}`} />
            </div>
            
            {/* Content */}
            <div className="flex-1 pt-1">
              <div className="flex items-center gap-2">
                <span className={`font-semibold ${isCompleted ? config.textColor : 'text-muted-foreground'}`}>
                  {config.label}
                </span>
                {index === statusHistory.length - 1 && currentStatus !== 'cancelled' && currentStatus !== 'delivered' && (
                  <Badge variant="secondary" className="text-xs animate-pulse">Current</Badge>
                )}
              </div>
              
              {entry.note && (
                <p className="text-sm text-muted-foreground mt-1">{entry.note}</p>
              )}
              
              <div className="flex items-center gap-4 mt-1 text-xs text-muted-foreground">
                <span>
                  {new Date(entry.timestamp).toLocaleString('en-IN', {
                    day: 'numeric',
                    month: 'short',
                    hour: '2-digit',
                    minute: '2-digit'
                  })}
                </span>
                {entry.location && (
                  <span className="flex items-center gap-1">
                    <MapPin className="w-3 h-3" />
                    {entry.location}
                  </span>
                )}
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
};

const OrderTrackingCard = ({ order, onViewDetails }) => {
  const config = statusConfig[order.status] || statusConfig.pending;
  const Icon = config.icon;
  
  return (
    <div
      className="p-4 border rounded-xl hover:border-primary/30 transition-colors cursor-pointer"
      onClick={() => onViewDetails(order.id)}
      data-testid={`tracking-order-${order.id}`}
    >
      <div className="flex items-center gap-4">
        {/* Preview Image */}
        {order.preview_image ? (
          <img
            src={order.preview_image}
            alt={order.preview_name}
            className="w-16 h-16 rounded-lg object-cover"
          />
        ) : (
          <div className="w-16 h-16 bg-muted rounded-lg flex items-center justify-center">
            <Package className="w-8 h-8 text-muted-foreground" />
          </div>
        )}
        
        {/* Order Info */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <Badge className={`${config.color} text-white border-0`}>
              <Icon className="w-3 h-3 mr-1" />
              {config.label}
            </Badge>
          </div>
          
          <h3 className="font-semibold text-foreground mt-1 line-clamp-1">
            {order.preview_name}
            {order.items_count > 1 && ` +${order.items_count - 1} more`}
          </h3>
          
          <p className="text-sm text-muted-foreground">
            from {order.counterparty_name}
          </p>
          
          <div className="flex items-center gap-4 mt-1 text-xs text-muted-foreground">
            <span>₹{order.total_amount.toLocaleString('en-IN')}</span>
            {order.tracking_number && (
              <span className="flex items-center gap-1">
                <Truck className="w-3 h-3" />
                {order.tracking_number}
              </span>
            )}
          </div>
        </div>
        
        {/* Arrow */}
        <ArrowRight className="w-5 h-5 text-muted-foreground" />
      </div>
      
      {/* Estimated Delivery */}
      {order.estimated_delivery && order.status !== 'delivered' && order.status !== 'cancelled' && (
        <div className="mt-3 pt-3 border-t text-sm">
          <span className="text-muted-foreground">Expected delivery: </span>
          <span className="font-medium text-foreground">
            {new Date(order.estimated_delivery).toLocaleDateString('en-IN', {
              weekday: 'short',
              day: 'numeric',
              month: 'short'
            })}
          </span>
        </div>
      )}
    </div>
  );
};

const OrderTrackingDetail = ({ orderId, token, onBack }) => {
  const [tracking, setTracking] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchTracking = async () => {
      try {
        setLoading(true);
        const response = await axios.get(`${API_URL}/api/orders/${orderId}/tracking`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        setTracking(response.data);
      } catch (error) {
        toast.error('Failed to load tracking details');
        onBack();
      } finally {
        setLoading(false);
      }
    };
    
    fetchTracking();
  }, [orderId, token, onBack]);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!tracking) return null;

  const config = statusConfig[tracking.status] || statusConfig.pending;

  return (
    <div className="space-y-6" data-testid="tracking-detail">
      {/* Header */}
      <div className="flex items-center justify-between">
        <Button variant="outline" onClick={onBack}>
          ← Back to Orders
        </Button>
        <Badge className={`${config.color} text-white border-0 text-sm px-3 py-1`}>
          {config.label}
        </Badge>
      </div>

      {/* Order Summary */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-lg">Order #{tracking.order_id.slice(0, 8)}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Tracking Number & Estimated Delivery */}
          <div className="flex flex-wrap gap-4">
            {tracking.tracking_number && (
              <div className="flex items-center gap-2 text-sm">
                <Truck className="w-4 h-4 text-primary" />
                <span className="text-muted-foreground">Tracking:</span>
                <span className="font-medium">{tracking.tracking_number}</span>
              </div>
            )}
            {tracking.estimated_delivery && tracking.status !== 'delivered' && (
              <div className="flex items-center gap-2 text-sm">
                <Clock className="w-4 h-4 text-primary" />
                <span className="text-muted-foreground">Expected:</span>
                <span className="font-medium">
                  {new Date(tracking.estimated_delivery).toLocaleDateString('en-IN', {
                    weekday: 'long',
                    day: 'numeric',
                    month: 'short'
                  })}
                </span>
              </div>
            )}
          </div>

          {/* Products */}
          <div className="space-y-2">
            <h4 className="font-medium text-sm text-muted-foreground">Items</h4>
            {tracking.products.map((item, idx) => (
              <div key={item.product_id || `track-prod-${idx}`} className="flex items-center gap-3 p-2 bg-muted/30 rounded-lg">
                {item.product_image ? (
                  <img
                    src={item.product_image}
                    alt={item.product_name}
                    className="w-12 h-12 rounded object-cover"
                  />
                ) : (
                  <div className="w-12 h-12 bg-muted rounded flex items-center justify-center">
                    <Package className="w-6 h-6 text-muted-foreground" />
                  </div>
                )}
                <div className="flex-1">
                  <p className="font-medium text-sm">{item.product_name}</p>
                  <p className="text-xs text-muted-foreground">{item.brand}</p>
                </div>
                <div className="text-right text-sm">
                  <p className="font-medium">₹{item.price.toLocaleString('en-IN')}</p>
                  <p className="text-xs text-muted-foreground">Qty: {item.quantity}</p>
                </div>
              </div>
            ))}
          </div>

          {/* Total */}
          <div className="flex justify-between pt-2 border-t">
            <span className="font-medium">Total Amount</span>
            <span className="font-bold text-primary">₹{tracking.total_amount.toLocaleString('en-IN')}</span>
          </div>
        </CardContent>
      </Card>

      {/* Timeline */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-lg">Tracking History</CardTitle>
        </CardHeader>
        <CardContent>
          <OrderTrackingTimeline
            statusHistory={tracking.status_history}
            currentStatus={tracking.status}
          />
        </CardContent>
      </Card>

      {/* Addresses */}
      <div className="grid md:grid-cols-2 gap-4">
        {tracking.distributor && (
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm flex items-center gap-2">
                <Building className="w-4 h-4" />
                From
              </CardTitle>
            </CardHeader>
            <CardContent className="text-sm">
              <p className="font-medium">{tracking.distributor.business_name}</p>
              <p className="text-muted-foreground">{tracking.distributor.name}</p>
              <p className="text-muted-foreground">{tracking.distributor.city}</p>
              {tracking.distributor.phone && (
                <p className="flex items-center gap-1 mt-2 text-primary">
                  <Phone className="w-3 h-3" />
                  {tracking.distributor.phone}
                </p>
              )}
            </CardContent>
          </Card>
        )}

        {tracking.retailer && (
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm flex items-center gap-2">
                <Home className="w-4 h-4" />
                Delivery Address
              </CardTitle>
            </CardHeader>
            <CardContent className="text-sm">
              <p className="font-medium">{tracking.retailer.business_name}</p>
              <p className="text-muted-foreground">{tracking.retailer.name}</p>
              <p className="text-muted-foreground">{tracking.shipping_address}</p>
              {tracking.retailer.phone && (
                <p className="flex items-center gap-1 mt-2 text-primary">
                  <Phone className="w-3 h-3" />
                  {tracking.retailer.phone}
                </p>
              )}
            </CardContent>
          </Card>
        )}
      </div>

      {/* Invoice Download */}
      {(tracking.payment_status === 'paid' || tracking.status === 'delivered') && (
        <Card>
          <CardContent className="py-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-primary/10 rounded-full flex items-center justify-center">
                  <FileText className="w-5 h-5 text-primary" />
                </div>
                <div>
                  <p className="font-medium">Invoice Available</p>
                  <p className="text-sm text-muted-foreground">Download PDF invoice for your records</p>
                </div>
              </div>
              <Button 
                variant="outline"
                onClick={() => {
                  // Trigger invoice download
                  const downloadInvoice = async () => {
                    try {
                      const response = await axios.get(
                        `${API_URL}/api/orders/${orderId}/invoice`,
                        { 
                          headers: { Authorization: `Bearer ${token}` },
                          responseType: 'blob'
                        }
                      );
                      const url = window.URL.createObjectURL(new Blob([response.data]));
                      const link = document.createElement('a');
                      link.href = url;
                      link.setAttribute('download', `invoice-${orderId.slice(0, 8).toUpperCase()}.pdf`);
                      document.body.appendChild(link);
                      link.click();
                      link.remove();
                      toast.success('Invoice downloaded');
                    } catch (error) {
                      toast.error('Failed to download invoice');
                    }
                  };
                  downloadInvoice();
                }}
                data-testid="download-invoice-btn"
              >
                <Download className="w-4 h-4 mr-2" />
                Download Invoice
              </Button>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
};

const OrderTracking = ({ token, userType }) => {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedOrderId, setSelectedOrderId] = useState(null);

  const fetchActiveOrders = useCallback(async () => {
    try {
      setLoading(true);
      const response = await axios.get(`${API_URL}/api/orders/active`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setOrders(response.data);
    } catch (error) {
      console.error('Error fetching orders:', error);
      toast.error('Failed to load orders');
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    fetchActiveOrders();
  }, [fetchActiveOrders]);

  if (selectedOrderId) {
    return (
      <OrderTrackingDetail
        orderId={selectedOrderId}
        token={token}
        onBack={() => setSelectedOrderId(null)}
      />
    );
  }

  if (loading) {
    return (
      <Card data-testid="order-tracking-loading">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Truck className="w-5 h-5 text-primary" />
            Order Tracking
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

  return (
    <Card data-testid="order-tracking">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Truck className="w-5 h-5 text-primary" />
          Active Orders
          {orders.length > 0 && (
            <Badge variant="secondary" className="ml-2">{orders.length}</Badge>
          )}
        </CardTitle>
        <p className="text-sm text-muted-foreground">
          Track your {userType === 'retailer' ? 'purchases' : 'shipments'} in real-time
        </p>
      </CardHeader>
      <CardContent className="space-y-4">
        {orders.length === 0 ? (
          <div className="text-center py-12 text-muted-foreground">
            <Package className="w-12 h-12 mx-auto mb-4 opacity-50" />
            <p>No active orders</p>
            <p className="text-sm mt-2">
              {userType === 'retailer' 
                ? 'Your orders will appear here once placed'
                : 'Incoming orders will appear here'
              }
            </p>
          </div>
        ) : (
          orders.map((order) => (
            <OrderTrackingCard
              key={order.id}
              order={order}
              onViewDetails={setSelectedOrderId}
            />
          ))
        )}
      </CardContent>
    </Card>
  );
};

export default OrderTracking;
