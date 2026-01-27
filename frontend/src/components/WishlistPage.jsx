import React from 'react';
import { useNavigate } from 'react-router-dom';
import Navbar from './Navbar';
import Wishlist from './Wishlist';

const WishlistPage = ({ user, onLogout, token }) => {
  const navigate = useNavigate();

  const handleAddToCart = (product) => {
    // Navigate to product detail page for ordering
    navigate(`/product/${product.id}`);
  };

  return (
    <div className="min-h-screen bg-background">
      <Navbar user={user} onLogout={onLogout} currentPage="wishlist" />
      
      <main className="px-6 lg:px-8 py-8" data-testid="wishlist-main">
        <div className="max-w-4xl mx-auto space-y-6">
          <div className="space-y-2">
            <h1 className="font-heading text-3xl font-bold text-foreground">
              My Wishlist
            </h1>
            <p className="text-muted-foreground">
              Products you've saved for later
            </p>
          </div>

          <Wishlist token={token} onAddToCart={handleAddToCart} />
        </div>
      </main>
    </div>
  );
};

export default WishlistPage;
