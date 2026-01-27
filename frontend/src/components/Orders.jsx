import React from 'react';
import Navbar from './Navbar';
import OrderTracking from './OrderTracking';

const Orders = ({ user, onLogout, token }) => {
  return (
    <div className="min-h-screen bg-background">
      <Navbar user={user} onLogout={onLogout} currentPage="orders" />
      
      <main className="px-6 lg:px-8 py-8" data-testid="orders-main">
        <div className="max-w-4xl mx-auto space-y-6">
          <div className="space-y-2">
            <h1 className="font-heading text-3xl font-bold text-foreground">
              My Orders
            </h1>
            <p className="text-muted-foreground">
              Track and manage your {user.user_type === 'retailer' ? 'purchases' : 'sales'}
            </p>
          </div>

          <OrderTracking token={token} userType={user.user_type} />
        </div>
      </main>
    </div>
  );
};

export default Orders;
