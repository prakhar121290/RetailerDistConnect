import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { 
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { 
  Heart,
  Home,
  ShoppingBag,
  MessageCircle,
  User,
  LogOut,
  Settings,
  Bell,
  Search,
  Crown,
  Package,
  Truck,
  Users,
  Box
} from 'lucide-react';
import { Link } from 'react-router-dom';

const Navbar = ({ user, onLogout, currentPage = 'dashboard' }) => {
  const [notifications] = useState(3); // Mock notification count

  // Conditional nav items based on user type
  const getNavItems = () => {
    const baseItems = [
      { id: 'dashboard', label: 'Dashboard', icon: Home, path: '/dashboard' },
      { id: 'marketplace', label: 'Marketplace', icon: ShoppingBag, path: '/marketplace' },
    ];
    
    // Add role-specific items
    if (user?.user_type === 'distributor') {
      baseItems.push({ id: 'products', label: 'My Products', icon: Box, path: '/products/manage' });
      baseItems.push({ id: 'directory', label: 'Retailers', icon: Users, path: '/directory' });
    } else {
      baseItems.push({ id: 'directory', label: 'Distributors', icon: Users, path: '/directory' });
    }
    
    baseItems.push(
      { id: 'orders', label: 'Orders', icon: Truck, path: '/orders' },
      { id: 'messages', label: 'Messages', icon: MessageCircle, path: '/messages' },
      { id: 'subscription', label: 'Upgrade', icon: Crown, path: '/subscription' }
    );
    
    return baseItems;
  };
  
  const navItems = getNavItems();

  const getInitials = (name) => {
    return name
      .split(' ')
      .map(n => n[0])
      .join('')
      .toUpperCase();
  };

  const getUserTypeColor = (userType) => {
    return userType === 'retailer' ? 'bg-primary' : 'bg-secondary';
  };

  return (
    <nav className="bg-card/90 backdrop-blur-sm border-b border-border sticky top-0 z-40" data-testid="main-navbar" role="navigation" aria-label="Main navigation">
      <div className="max-w-7xl mx-auto px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Logo */}
          <Link to="/dashboard" className="flex items-center space-x-3 hover:opacity-80 transition-opacity focus:outline-none focus:ring-2 focus:ring-primary focus:ring-opacity-50 rounded-lg" aria-label="BabyConnect home">
            <div className="w-10 h-10 bg-primary rounded-full flex items-center justify-center">
              <Heart className="w-6 h-6 text-white" aria-hidden="true" />
            </div>
            <div>
              <span className="font-heading text-xl font-bold text-foreground">BabyConnect</span>
              <div className="text-xs text-muted-foreground mt-0.5">B2B Marketplace</div>
            </div>
          </Link>

          {/* Navigation Items - Desktop */}
          <div className="hidden md:flex items-center space-x-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = currentPage === item.id;
              return (
                <Link key={item.id} to={item.path}>
                  <Button
                    variant={isActive ? "secondary" : "ghost"}
                    className={`nav-link ${isActive ? 'active' : ''} flex items-center space-x-2`}
                    data-testid={`nav-${item.id}`}
                    aria-current={isActive ? 'page' : undefined}
                    aria-label={`Navigate to ${item.label}`}
                  >
                    <Icon className="w-4 h-4" aria-hidden="true" />
                    <span>{item.label}</span>
                  </Button>
                </Link>
              );
            })}
          </div>

          {/* Right Side Actions */}
          <div className="flex items-center space-x-3">
            {/* Search Button */}
            <Button 
              variant="ghost" 
              size="sm" 
              className="hidden md:flex text-muted-foreground hover:text-foreground"
              aria-label="Search products"
            >
              <Search className="w-5 h-5" />
            </Button>

            {/* Notifications */}
            <div className="relative">
              <Button 
                variant="ghost" 
                size="sm" 
                className="text-muted-foreground hover:text-foreground" 
                data-testid="notifications-btn"
                aria-label={`Notifications ${notifications > 0 ? `(${notifications} unread)` : ''}`}
              >
                <Bell className="w-5 h-5" />
              </Button>
              {notifications > 0 && (
                <Badge className="absolute -top-1 -right-1 bg-primary text-white text-xs min-w-[18px] h-[18px] flex items-center justify-center p-0" aria-hidden="true">
                  {notifications}
                </Badge>
              )}
            </div>

            {/* User Menu */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button 
                  variant="ghost" 
                  className="flex items-center space-x-3 p-2 hover:bg-muted/50 rounded-xl" 
                  data-testid="user-menu-trigger"
                  aria-label={`User menu for ${user.name}`}
                  aria-haspopup="true"
                  aria-expanded="false"
                >
                  <Avatar className="w-8 h-8">
                    <AvatarImage src={user.profile_image} alt={`${user.name}'s profile picture`} />
                    <AvatarFallback className={`${getUserTypeColor(user.user_type)} text-white text-sm font-medium`} aria-label={`${user.name}'s initials`}>
                      {getInitials(user.name)}
                    </AvatarFallback>
                  </Avatar>
                  <div className="hidden md:block text-left">
                    <div className="text-sm font-medium text-foreground">{user.name}</div>
                    <div className="text-xs text-muted-foreground capitalize">{user.user_type}</div>
                  </div>
                </Button>
              </DropdownMenuTrigger>
              
              <DropdownMenuContent align="end" className="w-56 bg-card border-border rounded-xl shadow-lg">
                <DropdownMenuLabel className="font-normal">
                  <div className="flex flex-col space-y-1">
                    <p className="text-sm font-medium leading-none text-foreground">{user.name}</p>
                    <p className="text-xs leading-none text-muted-foreground">{user.email}</p>
                    <div className="pt-1">
                      <Badge className={`badge text-xs ${
                        user.user_type === 'retailer' ? 'badge-primary' : 'badge-secondary'
                      }`}>
                        {user.user_type === 'retailer' ? 'Retailer' : 'Distributor'}
                      </Badge>
                    </div>
                  </div>
                </DropdownMenuLabel>
                
                <DropdownMenuSeparator className="bg-border" />
                
                <Link to="/profile">
                  <DropdownMenuItem className="cursor-pointer hover:bg-muted/50 rounded-md focus:bg-muted/50" data-testid="profile-menu-item">
                    <User className="mr-2 h-4 w-4" aria-hidden="true" />
                    <span>Profile</span>
                  </DropdownMenuItem>
                </Link>

                <Link to="/wishlist">
                  <DropdownMenuItem className="cursor-pointer hover:bg-muted/50 rounded-md focus:bg-muted/50" data-testid="wishlist-menu-item">
                    <Heart className="mr-2 h-4 w-4" aria-hidden="true" />
                    <span>Wishlist</span>
                  </DropdownMenuItem>
                </Link>

                <Link to="/orders">
                  <DropdownMenuItem className="cursor-pointer hover:bg-muted/50 rounded-md focus:bg-muted/50" data-testid="orders-menu-item">
                    <Package className="mr-2 h-4 w-4" aria-hidden="true" />
                    <span>My Orders</span>
                  </DropdownMenuItem>
                </Link>
                
                <DropdownMenuItem className="cursor-pointer hover:bg-muted/50 rounded-md focus:bg-muted/50" data-testid="settings-menu-item">
                  <Settings className="mr-2 h-4 w-4" aria-hidden="true" />
                  <span>Settings</span>
                </DropdownMenuItem>
                
                <DropdownMenuSeparator className="bg-border" />
                
                <DropdownMenuItem 
                  onClick={onLogout}
                  className="cursor-pointer hover:bg-destructive/10 text-destructive focus:text-destructive focus:bg-destructive/10 rounded-md"
                  data-testid="logout-menu-item"
                >
                  <LogOut className="mr-2 h-4 w-4" />
                  <span>Log out</span>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
      </div>

      {/* Mobile Navigation */}
      <div className="md:hidden fixed bottom-0 left-0 right-0 bg-card/95 backdrop-blur-sm border-t border-border z-50 mobile-nav" role="navigation" aria-label="Mobile navigation">
        <div className="grid grid-cols-4 h-16">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = currentPage === item.id;
            return (
              <Link key={item.id} to={item.path}>
                <div 
                  className={`mobile-nav-item ${isActive ? 'text-primary' : 'text-muted-foreground'} hover:text-primary transition-colors focus:outline-none focus:ring-2 focus:ring-primary focus:ring-opacity-50 rounded-lg`}
                  role="button"
                  tabIndex={0}
                  aria-current={isActive ? 'page' : undefined}
                  aria-label={item.label}
                >
                  <Icon className="w-5 h-5" aria-hidden="true" />
                  <span className="font-medium">{item.label}</span>
                </div>
              </Link>
            );
          })}
        </div>
      </div>
    </nav>
  );
};

export default Navbar;