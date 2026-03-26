import React, { useState, useEffect, useCallback } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { toast } from 'sonner';
import axios from 'axios';
import Navbar from './Navbar';
import { Link } from 'react-router-dom';
import { 
  Search, 
  MapPin, 
  Phone, 
  Mail, 
  Building,
  Star,
  Users,
  Loader2,
  MessageCircle,
  Store,
  Truck,
  Crown,
  BadgeCheck
} from 'lucide-react';

const API_URL = process.env.REACT_APP_BACKEND_URL;

const UserDirectory = ({ user, onLogout, token }) => {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCity, setSelectedCity] = useState('all');

  // Retailers see distributors, distributors see retailers
  const targetUserType = user.user_type === 'retailer' ? 'distributor' : 'retailer';
  const title = user.user_type === 'retailer' ? 'Find Distributors' : 'Find Retailers';
  const description = user.user_type === 'retailer' 
    ? 'Connect with verified baby care distributors'
    : 'Connect with retailers interested in your products';

  const cities = [
    'Mumbai', 'Delhi', 'Bangalore', 'Hyderabad', 'Chennai', 'Kolkata', 'Pune', 'Ahmedabad', 'Jaipur', 'Surat', 'Ghaziabad'
  ];

  const fetchUsers = useCallback(async () => {
    try {
      setLoading(true);
      const endpoint = targetUserType === 'distributor' ? '/api/distributors' : '/api/retailers';
      const response = await axios.get(`${API_URL}${endpoint}`, {
        headers: { Authorization: `Bearer ${token}` },
        params: {
          city: selectedCity !== 'all' ? selectedCity : undefined,
          search: searchTerm || undefined
        }
      });
      setUsers(response.data);
    } catch (error) {
      console.error('Error fetching users:', error);
      toast.error(`Failed to load ${targetUserType}s`);
    } finally {
      setLoading(false);
    }
  }, [token, targetUserType, selectedCity, searchTerm]);

  useEffect(() => {
    const delayedSearch = setTimeout(() => {
      fetchUsers();
    }, 300);
    return () => clearTimeout(delayedSearch);
  }, [fetchUsers]);

  const UserIcon = targetUserType === 'distributor' ? Truck : Store;

  return (
    <div className="min-h-screen bg-background pb-20 md:pb-0">
      <Navbar user={user} onLogout={onLogout} currentPage="directory" />
      
      <main className="px-6 lg:px-8 py-8">
        <div className="max-w-7xl mx-auto space-y-6">
          {/* Header */}
          <div className="space-y-2">
            <h1 className="font-heading text-3xl font-bold text-foreground flex items-center gap-3">
              <Users className="w-8 h-8 text-primary" />
              {title}
            </h1>
            <p className="text-muted-foreground">{description}</p>
          </div>

          {/* Filters */}
          <Card>
            <CardContent className="p-4">
              <div className="flex flex-col md:flex-row gap-4">
                <div className="flex-1 relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                  <Input
                    placeholder={`Search ${targetUserType}s by name or business...`}
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="pl-10"
                    data-testid="user-search-input"
                  />
                </div>
                <Select value={selectedCity} onValueChange={setSelectedCity}>
                  <SelectTrigger className="w-full md:w-48" data-testid="city-filter">
                    <SelectValue placeholder="Filter by city" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Cities</SelectItem>
                    {cities.map(city => (
                      <SelectItem key={city} value={city}>{city}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </CardContent>
          </Card>

          {/* Users Grid */}
          {loading ? (
            <div className="flex items-center justify-center py-20">
              <Loader2 className="w-8 h-8 animate-spin text-primary" />
            </div>
          ) : users.length === 0 ? (
            <Card className="text-center py-16">
              <CardContent>
                <UserIcon className="w-16 h-16 mx-auto text-muted-foreground mb-4" />
                <h3 className="text-xl font-semibold mb-2">No {targetUserType}s Found</h3>
                <p className="text-muted-foreground">Try adjusting your search or filter criteria.</p>
              </CardContent>
            </Card>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {users.map(u => (
                <Card 
                  key={u.id} 
                  className="overflow-hidden hover:shadow-lg transition-all hover:border-primary/30"
                  data-testid={`user-card-${u.id}`}
                >
                  <CardHeader className="pb-3">
                    <div className="flex items-start gap-4">
                      <div className={`w-14 h-14 rounded-full flex items-center justify-center ${
                        targetUserType === 'distributor' ? 'bg-secondary/10' : 'bg-primary/10'
                      }`}>
                        <UserIcon className={`w-7 h-7 ${
                          targetUserType === 'distributor' ? 'text-secondary' : 'text-primary'
                        }`} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <CardTitle className="text-lg line-clamp-1">{u.business_name || u.name}</CardTitle>
                          {u.verified && (
                            <BadgeCheck className="w-5 h-5 text-blue-500 flex-shrink-0" />
                          )}
                        </div>
                        <p className="text-sm text-muted-foreground line-clamp-1">{u.name}</p>
                        {u.subscription_status === 'premium' && (
                          <Badge className="mt-1 bg-gradient-to-r from-yellow-400 to-yellow-600 text-yellow-900">
                            <Crown className="w-3 h-3 mr-1" />
                            Premium
                          </Badge>
                        )}
                      </div>
                    </div>
                  </CardHeader>
                  
                  <CardContent className="space-y-3">
                    {u.city && (
                      <div className="flex items-center gap-2 text-sm text-muted-foreground">
                        <MapPin className="w-4 h-4 flex-shrink-0" />
                        <span className="line-clamp-1">{u.city}{u.state ? `, ${u.state}` : ''}</span>
                      </div>
                    )}
                    
                    {u.phone && (
                      <div className="flex items-center gap-2 text-sm text-muted-foreground">
                        <Phone className="w-4 h-4 flex-shrink-0" />
                        <a href={`tel:${u.phone}`} className="hover:text-primary">{u.phone}</a>
                      </div>
                    )}
                    
                    {u.email && (
                      <div className="flex items-center gap-2 text-sm text-muted-foreground">
                        <Mail className="w-4 h-4 flex-shrink-0" />
                        <a href={`mailto:${u.email}`} className="hover:text-primary line-clamp-1">{u.email}</a>
                      </div>
                    )}
                    
                    {u.rating && (
                      <div className="flex items-center gap-1 text-sm">
                        <Star className="w-4 h-4 text-yellow-500 fill-yellow-500" />
                        <span className="font-medium">{u.rating.toFixed(1)}</span>
                        <span className="text-muted-foreground">({u.total_reviews || 0} reviews)</span>
                      </div>
                    )}
                    
                    <div className="flex gap-2 pt-3">
                      <Link to="/messages" className="flex-1">
                        <Button variant="outline" className="w-full" size="sm">
                          <MessageCircle className="w-4 h-4 mr-2" />
                          Message
                        </Button>
                      </Link>
                      {targetUserType === 'distributor' && (
                        <Link to="/marketplace" className="flex-1">
                          <Button className="w-full btn-primary" size="sm">
                            <Store className="w-4 h-4 mr-2" />
                            View Products
                          </Button>
                        </Link>
                      )}
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </div>
      </main>
    </div>
  );
};

export default UserDirectory;
