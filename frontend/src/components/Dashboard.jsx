import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { toast } from 'sonner';
import axios from 'axios';
import { 
  ShoppingBag, 
  TrendingUp, 
  Users, 
  MessageCircle,
  Settings,
  LogOut,
  Heart,
  Plus,
  Eye,
  Package,
  IndianRupee,
  Clock,
  CheckCircle,
  Truck,
  BarChart3,
  Search,
  Filter,
  AlertCircle,
  RefreshCw
} from 'lucide-react';
import Navbar from './Navbar';
import QuickReorder from './QuickReorder';

const Dashboard = ({ user, onLogout, token }) => {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [activeTab, setActiveTab] = useState('overview');

  useEffect(() => {
    fetchDashboardStats();
  }, []);

  const fetchDashboardStats = async () => {
    try {
      setError(null);
      const response = await axios.get('/dashboard/stats');
      setStats(response.data);
    } catch (error) {
      console.error('Dashboard stats error:', error);
      setError('Failed to load dashboard statistics. Please try again later.');
      toast.error('Failed to load dashboard stats');
    } finally {
      setLoading(false);
    }
  };

  const StatCard = ({ title, value, subtitle, icon: Icon, trend, color = "primary" }) => (
    <Card className="card-elevated hover-lift" data-testid={`stat-${title.toLowerCase().replace(/\s/g, '-')}`}>
      <CardContent className="p-6">
        <div className="flex items-center justify-between">
          <div className="space-y-2">
            <p className="text-sm text-muted-foreground font-medium">{title}</p>
            <div className="flex items-baseline space-x-2">
              <h3 className="text-2xl font-heading font-bold text-foreground">{value}</h3>
              {trend && (
                <Badge className={`badge badge-${color} text-xs`}>
                  {trend}
                </Badge>
              )}
            </div>
            {subtitle && <p className="text-xs text-muted-foreground">{subtitle}</p>}
          </div>
          <div className={`w-12 h-12 rounded-xl bg-${color}/10 flex items-center justify-center`}>
            <Icon className={`w-6 h-6 text-${color}`} />
          </div>
        </div>
      </CardContent>
    </Card>
  );

  const RecentActivity = ({ user }) => {
    const activities = [
      {
        id: 1,
        type: 'order',
        title: user.user_type === 'retailer' ? 'New order placed' : 'Order received',
        description: 'Baby formula milk powder - 5 units',
        time: '2 hours ago',
        status: 'pending',
        icon: ShoppingBag
      },
      {
        id: 2,
        type: 'message',
        title: 'New message',
        description: user.user_type === 'retailer' ? 'From ABC Distributors' : 'From XYZ Baby Store',
        time: '4 hours ago',
        status: 'unread',
        icon: MessageCircle
      },
      {
        id: 3,
        type: 'payment',
        title: 'Payment processed',
        description: 'Order #12345 - ₹4,500',
        time: '1 day ago',
        status: 'completed',
        icon: CheckCircle
      }
    ];

    return (
      <Card className="card-elevated">
        <CardHeader className="pb-3">
          <CardTitle className="font-heading text-lg">Recent Activity</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {activities.map((activity) => {
            const Icon = activity.icon;
            return (
              <div key={activity.id} className="flex items-start space-x-4 p-3 rounded-xl hover:bg-muted/30 transition-colors duration-300">
                <div className={`w-10 h-10 rounded-full flex items-center justify-center ${
                  activity.status === 'completed' ? 'bg-secondary/10' :
                  activity.status === 'pending' ? 'bg-accent/10' : 'bg-primary/10'
                }`}>
                  <Icon className={`w-5 h-5 ${
                    activity.status === 'completed' ? 'text-secondary' :
                    activity.status === 'pending' ? 'text-accent-foreground' : 'text-primary'
                  }`} />
                </div>
                <div className="flex-1 space-y-1">
                  <p className="text-sm font-medium text-foreground">{activity.title}</p>
                  <p className="text-xs text-muted-foreground">{activity.description}</p>
                  <p className="text-xs text-muted-foreground">{activity.time}</p>
                </div>
              </div>
            );
          })}
        </CardContent>
      </Card>
    );
  };

  const QuickActions = ({ user }) => {
    const actions = user.user_type === 'retailer' ? [
      { title: 'Browse Products', description: 'Find new products', icon: Search, color: 'primary' },
      { title: 'View Orders', description: 'Track your orders', icon: Package, color: 'secondary' },
      { title: 'Messages', description: 'Connect with distributors', icon: MessageCircle, color: 'accent' },
      { title: 'Analytics', description: 'View insights', icon: BarChart3, color: 'primary' }
    ] : [
      { title: 'Add Product', description: 'List new products', icon: Plus, color: 'primary' },
      { title: 'Manage Orders', description: 'Process orders', icon: Truck, color: 'secondary' },
      { title: 'Messages', description: 'Connect with retailers', icon: MessageCircle, color: 'accent' },
      { title: 'Analytics', description: 'View performance', icon: BarChart3, color: 'primary' }
    ];

    return (
      <Card className="card-elevated">
        <CardHeader className="pb-3">
          <CardTitle className="font-heading text-lg">Quick Actions</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 gap-3">
            {actions.map((action, index) => {
              const Icon = action.icon;
              return (
                <Button
                  key={index}
                  variant="outline"
                  className="h-auto p-4 flex flex-col items-center space-y-2 hover:shadow-md transition-all duration-300 border-border hover:border-primary/50"
                  data-testid={`quick-action-${action.title.toLowerCase().replace(/\s/g, '-')}`}
                >
                  <Icon className={`w-6 h-6 text-${action.color}`} />
                  <div className="text-center">
                    <div className="font-medium text-sm text-foreground">{action.title}</div>
                    <div className="text-xs text-muted-foreground">{action.description}</div>
                  </div>
                </Button>
              );
            })}
          </div>
        </CardContent>
      </Card>
    );
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-background">
        <Navbar user={user} onLogout={onLogout} currentPage="dashboard" />
        <div className="flex items-center justify-center min-h-[60vh]">
          <div className="text-center space-y-4">
            <div className="animate-spin rounded-full h-12 w-12 border-4 border-primary border-t-transparent mx-auto"></div>
            <p className="text-muted-foreground animate-pulse">Loading your dashboard...</p>
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-background">
        <Navbar user={user} onLogout={onLogout} currentPage="dashboard" />
        <div className="flex items-center justify-center min-h-[60vh]">
          <div className="text-center space-y-4">
            <div className="w-16 h-16 bg-destructive/10 rounded-full flex items-center justify-center mx-auto">
              <AlertCircle className="w-8 h-8 text-destructive" />
            </div>
            <div className="space-y-2">
              <h2 className="font-heading text-xl font-bold text-foreground">Unable to Load Dashboard</h2>
              <p className="text-muted-foreground max-w-md">{error}</p>
              <Button onClick={fetchDashboardStats} className="btn-primary mt-4">
                <RefreshCw className="w-4 h-4 mr-2" />
                Try Again
              </Button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <Navbar user={user} onLogout={onLogout} currentPage="dashboard" />
      
      <main className="px-6 lg:px-8 py-8" data-testid="dashboard-main">
        <div className="max-w-7xl mx-auto space-y-8">
          {/* Header */}
          <div className="space-y-2">
            <h1 className="font-heading text-3xl font-bold text-foreground">
              Welcome back, {user.name}!
            </h1>
            <p className="text-muted-foreground">
              {user.user_type === 'retailer' 
                ? 'Discover great deals and manage your baby care inventory.'
                : 'Manage your products and connect with retailers across India.'
              }
            </p>
          </div>

          {/* Stats Overview */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {user.user_type === 'retailer' ? (
              <>
                <StatCard 
                  title="Total Orders" 
                  value={stats?.total_orders || 0}
                  subtitle="This month"
                  icon={ShoppingBag}
                  trend="+12%"
                />
                <StatCard 
                  title="Pending Orders" 
                  value={stats?.pending_orders || 0}
                  subtitle="Awaiting delivery"
                  icon={Clock}
                  color="accent"
                />
                <StatCard 
                  title="Total Spent" 
                  value={`₹${stats?.total_spent?.toLocaleString('en-IN') || 0}`}
                  subtitle="All time"
                  icon={IndianRupee}
                  color="secondary"
                  trend="+8%"
                />
              </>
            ) : (
              <>
                <StatCard 
                  title="Products Listed" 
                  value={stats?.total_products || 0}
                  subtitle="Active listings"
                  icon={Package}
                  trend="+5%"
                />
                <StatCard 
                  title="Total Orders" 
                  value={stats?.total_orders || 0}
                  subtitle="This month"
                  icon={Truck}
                  color="secondary"
                  trend="+15%"
                />
                <StatCard 
                  title="Revenue" 
                  value={`₹${stats?.total_revenue?.toLocaleString('en-IN') || 0}`}
                  subtitle="This month"
                  icon={TrendingUp}
                  color="accent"
                  trend="+22%"
                />
              </>
            )}
          </div>

          {/* Main Content */}
          <div className="grid lg:grid-cols-3 gap-8">
            <div className="lg:col-span-2 space-y-6">
              {/* Quick Reorder for Retailers */}
              {user.user_type === 'retailer' && token && (
                <QuickReorder token={token} />
              )}
              <RecentActivity user={user} />
            </div>
            
            <div className="space-y-6">
              <QuickActions user={user} />
              
              {/* Performance Summary */}
              <Card className="card-elevated">
                <CardHeader className="pb-3">
                  <CardTitle className="font-heading text-lg">This Month</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-muted-foreground">Orders</span>
                    <span className="font-medium text-foreground">{stats?.total_orders || 0}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-muted-foreground">Messages</span>
                    <span className="font-medium text-foreground">24</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-muted-foreground">Partners</span>
                    <span className="font-medium text-foreground">12</span>
                  </div>
                  <div className="pt-2 border-t border-border">
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-medium text-foreground">
                        {user.user_type === 'retailer' ? 'Total Spent' : 'Revenue'}
                      </span>
                      <span className="font-heading text-lg font-bold text-primary">
                        ₹{((user.user_type === 'retailer' ? stats?.total_spent : stats?.total_revenue) || 0).toLocaleString('en-IN')}
                      </span>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};

export default Dashboard;