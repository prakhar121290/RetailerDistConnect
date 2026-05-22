import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { toast } from 'sonner';
import axios from 'axios';
import { 
  FileText, 
  Download, 
  Printer,
  Package,
  Building,
  Home,
  Loader2,
  CheckCircle,
  Clock
} from 'lucide-react';

const API_URL = process.env.REACT_APP_BACKEND_URL;

const Invoice = ({ orderId, token, onClose }) => {
  const [invoice, setInvoice] = useState(null);
  const [loading, setLoading] = useState(true);
  const [downloading, setDownloading] = useState(false);

  useEffect(() => {
    fetchInvoice();
  }, [orderId]);

  const fetchInvoice = async () => {
    try {
      setLoading(true);
      const response = await axios.get(
        `${API_URL}/api/orders/${orderId}/invoice/preview`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setInvoice(response.data);
    } catch (error) {
      console.error('Error fetching invoice:', error);
      toast.error('Failed to load invoice');
      if (onClose) onClose();
    } finally {
      setLoading(false);
    }
  };

  const handleDownload = async () => {
    try {
      setDownloading(true);
      const response = await axios.get(
        `${API_URL}/api/orders/${orderId}/invoice`,
        { 
          headers: { Authorization: `Bearer ${token}` },
          responseType: 'blob'
        }
      );
      
      // Create download link
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `invoice-${orderId.slice(0, 8).toUpperCase()}.pdf`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
      
      toast.success('Invoice downloaded successfully');
    } catch (error) {
      console.error('Error downloading invoice:', error);
      toast.error('Failed to download invoice');
    } finally {
      setDownloading(false);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  if (loading) {
    return (
      <Card className="max-w-3xl mx-auto" data-testid="invoice-loading">
        <CardContent className="py-12">
          <div className="flex items-center justify-center">
            <Loader2 className="w-8 h-8 animate-spin text-primary" />
          </div>
        </CardContent>
      </Card>
    );
  }

  if (!invoice) return null;

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-IN', {
      day: 'numeric',
      month: 'long',
      year: 'numeric'
    });
  };

  return (
    <div className="max-w-3xl mx-auto space-y-4 print:space-y-2" data-testid="invoice">
      {/* Action Buttons - Hide on print */}
      <div className="flex justify-between items-center print:hidden">
        <Button variant="outline" onClick={onClose}>
          ← Back
        </Button>
        <div className="flex gap-2">
          <Button variant="outline" onClick={handlePrint}>
            <Printer className="w-4 h-4 mr-2" />
            Print
          </Button>
          <Button onClick={handleDownload} disabled={downloading}>
            {downloading ? (
              <Loader2 className="w-4 h-4 mr-2 animate-spin" />
            ) : (
              <Download className="w-4 h-4 mr-2" />
            )}
            Download PDF
          </Button>
        </div>
      </div>

      {/* Invoice Card */}
      <Card className="border-2 print:border-0 print:shadow-none">
        <CardHeader className="bg-gradient-to-r from-primary/10 to-secondary/10 print:bg-white">
          <div className="flex items-start justify-between">
            <div>
              <CardTitle className="text-2xl text-primary">BabyConnect</CardTitle>
              <p className="text-sm text-muted-foreground">B2B Baby Care Marketplace</p>
            </div>
            <div className="text-right">
              <h2 className="text-2xl font-bold">INVOICE</h2>
              <p className="text-sm text-muted-foreground">#{invoice.invoice_number}</p>
            </div>
          </div>
        </CardHeader>

        <CardContent className="space-y-6 p-6">
          {/* Invoice Info */}
          <div className="flex justify-between text-sm">
            <div>
              <span className="text-muted-foreground">Date: </span>
              <span className="font-medium">{formatDate(invoice.date)}</span>
            </div>
            <div>
              <span className="text-muted-foreground">Order ID: </span>
              <span className="font-medium">{invoice.order_id}</span>
            </div>
            <div>
              <Badge className={invoice.payment_status === 'paid' ? 'bg-green-500' : 'bg-yellow-500'}>
                {invoice.payment_status === 'paid' ? (
                  <><CheckCircle className="w-3 h-3 mr-1" /> Paid</>
                ) : (
                  <><Clock className="w-3 h-3 mr-1" /> Pending</>
                )}
              </Badge>
            </div>
          </div>

          <Separator />

          {/* Bill To / From */}
          <div className="grid md:grid-cols-2 gap-6">
            <div className="space-y-2">
              <div className="flex items-center gap-2 font-semibold text-sm text-muted-foreground">
                <Home className="w-4 h-4" />
                BILL TO
              </div>
              <div className="p-4 bg-muted/30 rounded-lg">
                <p className="font-semibold">{invoice.retailer?.business_name || invoice.retailer?.name || 'N/A'}</p>
                {invoice.retailer?.name && invoice.retailer?.business_name && (
                  <p className="text-sm text-muted-foreground">{invoice.retailer.name}</p>
                )}
                <p className="text-sm text-muted-foreground mt-1">
                  {invoice.retailer?.address}<br />
                  {invoice.retailer?.city}, {invoice.retailer?.state}
                </p>
                <p className="text-sm text-muted-foreground mt-1">
                  {invoice.retailer?.phone}<br />
                  {invoice.retailer?.email}
                </p>
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex items-center gap-2 font-semibold text-sm text-muted-foreground">
                <Building className="w-4 h-4" />
                FROM
              </div>
              <div className="p-4 bg-muted/30 rounded-lg">
                <p className="font-semibold">{invoice.distributor?.business_name || invoice.distributor?.name || 'N/A'}</p>
                {invoice.distributor?.name && invoice.distributor?.business_name && (
                  <p className="text-sm text-muted-foreground">{invoice.distributor.name}</p>
                )}
                <p className="text-sm text-muted-foreground mt-1">
                  {invoice.distributor?.address}<br />
                  {invoice.distributor?.city}, {invoice.distributor?.state}
                </p>
                <p className="text-sm text-muted-foreground mt-1">
                  {invoice.distributor?.phone}<br />
                  {invoice.distributor?.email}
                </p>
              </div>
            </div>
          </div>

          <Separator />

          {/* Products Table */}
          <div className="space-y-4">
            <h3 className="font-semibold flex items-center gap-2">
              <Package className="w-4 h-4" />
              Order Details
            </h3>
            
            <div className="border rounded-lg overflow-hidden">
              <table className="w-full">
                <thead className="bg-primary text-white">
                  <tr>
                    <th className="text-left p-3 text-sm font-medium">#</th>
                    <th className="text-left p-3 text-sm font-medium">Product</th>
                    <th className="text-center p-3 text-sm font-medium">Qty</th>
                    <th className="text-right p-3 text-sm font-medium">Unit Price</th>
                    <th className="text-right p-3 text-sm font-medium">Total</th>
                  </tr>
                </thead>
                <tbody>
                  {invoice.products.map((product, idx) => (
                    <tr key={product.product_id || `inv-${idx}`} className="border-t">
                      <td className="p-3 text-sm">{idx + 1}</td>
                      <td className="p-3">
                        <p className="font-medium text-sm">{product.product_name}</p>
                        {product.brand && (
                          <p className="text-xs text-muted-foreground">{product.brand}</p>
                        )}
                      </td>
                      <td className="p-3 text-center text-sm">{product.quantity}</td>
                      <td className="p-3 text-right text-sm">₹{product.price.toLocaleString('en-IN')}</td>
                      <td className="p-3 text-right text-sm font-medium">₹{product.total.toLocaleString('en-IN')}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Totals */}
          <div className="flex justify-end">
            <div className="w-64 space-y-2">
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Subtotal</span>
                <span>₹{invoice.subtotal.toLocaleString('en-IN')}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">GST (18%)</span>
                <span>₹{invoice.gst.toLocaleString('en-IN', { maximumFractionDigits: 2 })}</span>
              </div>
              <Separator />
              <div className="flex justify-between font-bold text-lg">
                <span>Total</span>
                <span className="text-primary">₹{invoice.total.toLocaleString('en-IN', { maximumFractionDigits: 2 })}</span>
              </div>
            </div>
          </div>

          <Separator />

          {/* Footer */}
          <div className="text-center space-y-2 text-sm text-muted-foreground">
            <p className="font-medium text-foreground">Thank you for your business!</p>
            <p>For any queries, contact support@babyconnect.com</p>
            <p className="text-xs">This is a computer-generated invoice and does not require a signature.</p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default Invoice;
