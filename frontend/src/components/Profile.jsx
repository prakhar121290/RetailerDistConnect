import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { toast } from 'sonner';
import axios from 'axios';
import { 
  User, 
  Building, 
  MapPin, 
  Phone, 
  Mail, 
  Edit, 
  Save, 
  X,
  Camera,
  Star,
  Package,
  TrendingUp,
  ShoppingBag,
  Settings,
  Shield,
  Bell,
  Eye,
  EyeOff
} from 'lucide-react';
import Navbar from './Navbar';

const Profile = ({ user, onLogout }) => {
  const [isEditing, setIsEditing] = useState(false);
  const [loading, setLoading] = useState(false);
  const [profileData, setProfileData] = useState({
    name: user.name,
    email: user.email,
    phone: user.phone,
    business_name: user.business_name,
    address: user.address,
    city: user.city,
    state: user.state,
    pincode: user.pincode
  });
  
  const [changePasswordMode, setChangePasswordMode] = useState(false);
  const [passwordData, setPasswordData] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: ''
  });
  const [showPasswords, setShowPasswords] = useState({
    current: false,
    new: false,
    confirm: false
  });

  const indianStates = [
    'Andhra Pradesh', 'Arunachal Pradesh', 'Assam', 'Bihar', 'Chhattisgarh',
    'Goa', 'Gujarat', 'Haryana', 'Himachal Pradesh', 'Jharkhand', 'Karnataka',
    'Kerala', 'Madhya Pradesh', 'Maharashtra', 'Manipur', 'Meghalaya', 'Mizoram',
    'Nagaland', 'Odisha', 'Punjab', 'Rajasthan', 'Sikkim', 'Tamil Nadu',
    'Telangana', 'Tripura', 'Uttar Pradesh', 'Uttarakhand', 'West Bengal',
    'Delhi', 'Puducherry', 'Jammu and Kashmir', 'Ladakh'
  ];

  const handleInputChange = (e) => {
    setProfileData({ ...profileData, [e.target.name]: e.target.value });
  };

  const handlePasswordChange = (e) => {
    setPasswordData({ ...passwordData, [e.target.name]: e.target.value });
  };

  const handleSaveProfile = async () => {
    setLoading(true);
    try {
      // In a real implementation, this would update the profile via API
      await new Promise(resolve => setTimeout(resolve, 1000)); // Mock API call
      
      toast.success('Profile updated successfully!');
      setIsEditing(false);
    } catch (error) {
      toast.error('Failed to update profile');
    } finally {
      setLoading(false);
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    
    if (passwordData.newPassword !== passwordData.confirmPassword) {
      toast.error('New passwords do not match');
      return;
    }
    
    if (passwordData.newPassword.length < 6) {
      toast.error('Password must be at least 6 characters long');
      return;
    }

    setLoading(true);
    try {
      // In a real implementation, this would change the password via API
      await new Promise(resolve => setTimeout(resolve, 1000)); // Mock API call
      
      toast.success('Password changed successfully!');
      setChangePasswordMode(false);
      setPasswordData({ currentPassword: '', newPassword: '', confirmPassword: '' });
    } catch (error) {
      toast.error('Failed to change password');
    } finally {
      setLoading(false);
    }
  };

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

  const mockStats = {
    retailer: {
      totalOrders: 45,
      totalSpent: 125000,
      partnersConnected: 12,
      avgRating: 4.8
    },
    distributor: {
      totalProducts: 156,
      totalSales: 450000,
      partnersConnected: 28,
      avgRating: 4.9
    }
  };

  const stats = mockStats[user.user_type];

  return (
    <div className="min-h-screen bg-background pb-20 md:pb-0">
      <Navbar user={user} onLogout={onLogout} currentPage="profile" />
      
      <main className="px-6 lg:px-8 py-8" data-testid="profile-main">
        <div className="max-w-4xl mx-auto space-y-6">
          {/* Header */}
          <div className="flex items-center justify-between">
            <div>
              <h1 className="font-heading text-3xl font-bold text-foreground">Profile</h1>
              <p className="text-muted-foreground">Manage your account settings and business information</p>
            </div>
            
            {!isEditing ? (
              <Button 
                onClick={() => setIsEditing(true)}
                className="btn-primary"
                data-testid="edit-profile-btn"
              >
                <Edit className="w-4 h-4 mr-2" />
                Edit Profile
              </Button>
            ) : (
              <div className="flex space-x-2">
                <Button 
                  onClick={() => setIsEditing(false)}
                  variant="outline"
                  data-testid="cancel-edit-btn"
                >
                  <X className="w-4 h-4 mr-2" />
                  Cancel
                </Button>
                <Button 
                  onClick={handleSaveProfile}
                  disabled={loading}
                  className="btn-primary"
                  data-testid="save-profile-btn"
                >
                  <Save className="w-4 h-4 mr-2" />
                  {loading ? 'Saving...' : 'Save Changes'}
                </Button>
              </div>
            )}
          </div>

          <div className="grid lg:grid-cols-3 gap-6">
            {/* Profile Card */}
            <Card className="lg:col-span-1 card-elevated">
              <CardContent className="p-6 text-center space-y-6">
                <div className="relative inline-block">
                  <Avatar className="w-24 h-24 mx-auto">
                    <AvatarImage src={user.profile_image} />
                    <AvatarFallback className={`${getUserTypeColor(user.user_type)} text-white text-2xl font-bold`}>
                      {getInitials(user.name)}
                    </AvatarFallback>
                  </Avatar>
                  {isEditing && (
                    <Button 
                      size="sm" 
                      className="absolute -bottom-2 -right-2 rounded-full w-8 h-8 p-0 bg-primary hover:bg-primary/90"
                      data-testid="change-avatar-btn"
                    >
                      <Camera className="w-4 h-4" />
                    </Button>
                  )}
                </div>
                
                <div className="space-y-2">
                  <h2 className="font-heading text-xl font-bold text-foreground">{user.name}</h2>
                  <p className="text-muted-foreground">{user.email}</p>
                  <Badge className={`${
                    user.user_type === 'retailer' ? 'badge-primary' : 'badge-secondary'
                  } text-sm`}>
                    {user.user_type === 'retailer' ? 'Retailer' : 'Distributor'}
                  </Badge>
                </div>
                
                <div className="flex items-center justify-center space-x-1">
                  <Star className="w-5 h-5 text-yellow-500 fill-current" />
                  <span className="font-medium text-foreground">{stats.avgRating}</span>
                  <span className="text-sm text-muted-foreground">(24 reviews)</span>
                </div>
                
                <Separator />
                
                <div className="space-y-3 text-sm">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Member since:</span>
                    <span className="font-medium text-foreground">Jan 2024</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Verified:</span>
                    <Badge className="badge badge-success text-xs">
                      <Shield className="w-3 h-3 mr-1" />
                      Verified
                    </Badge>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Partners:</span>
                    <span className="font-medium text-foreground">{stats.partnersConnected}</span>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Profile Form */}
            <div className="lg:col-span-2 space-y-6">
              {/* Business Statistics */}
              <Card className="card-elevated">
                <CardHeader>
                  <CardTitle className="font-heading text-lg">Business Overview</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    {user.user_type === 'retailer' ? (
                      <>
                        <div className="text-center space-y-1">
                          <div className="font-heading text-2xl font-bold text-primary">{stats.totalOrders}</div>
                          <div className="text-sm text-muted-foreground">Total Orders</div>
                        </div>
                        <div className="text-center space-y-1">
                          <div className="font-heading text-2xl font-bold text-secondary">₹{(stats.totalSpent/1000).toFixed(0)}K</div>
                          <div className="text-sm text-muted-foreground">Total Spent</div>
                        </div>
                        <div className="text-center space-y-1">
                          <div className="font-heading text-2xl font-bold text-accent-foreground">{stats.partnersConnected}</div>
                          <div className="text-sm text-muted-foreground">Distributors</div>
                        </div>
                        <div className="text-center space-y-1">
                          <div className="font-heading text-2xl font-bold text-primary">{stats.avgRating}</div>
                          <div className="text-sm text-muted-foreground">Avg Rating</div>
                        </div>
                      </>
                    ) : (
                      <>
                        <div className="text-center space-y-1">
                          <div className="font-heading text-2xl font-bold text-primary">{stats.totalProducts}</div>
                          <div className="text-sm text-muted-foreground">Products</div>
                        </div>
                        <div className="text-center space-y-1">
                          <div className="font-heading text-2xl font-bold text-secondary">₹{(stats.totalSales/1000).toFixed(0)}K</div>
                          <div className="text-sm text-muted-foreground">Revenue</div>
                        </div>
                        <div className="text-center space-y-1">
                          <div className="font-heading text-2xl font-bold text-accent-foreground">{stats.partnersConnected}</div>
                          <div className="text-sm text-muted-foreground">Retailers</div>
                        </div>
                        <div className="text-center space-y-1">
                          <div className="font-heading text-2xl font-bold text-primary">{stats.avgRating}</div>
                          <div className="text-sm text-muted-foreground">Avg Rating</div>
                        </div>
                      </>
                    )}
                  </div>
                </CardContent>
              </Card>

              {/* Profile Information */}
              <Card className="card-elevated">
                <CardHeader>
                  <CardTitle className="font-heading text-lg">Personal Information</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="name">Full Name</Label>
                      {isEditing ? (
                        <div className="relative">
                          <User className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                          <Input
                            id="name"
                            name="name"
                            value={profileData.name}
                            onChange={handleInputChange}
                            className="input-field pl-10"
                            data-testid="edit-name-input"
                          />
                        </div>
                      ) : (
                        <p className="text-foreground font-medium">{profileData.name}</p>
                      )}
                    </div>
                    
                    <div className="space-y-2">
                      <Label htmlFor="phone">Phone Number</Label>
                      {isEditing ? (
                        <div className="relative">
                          <Phone className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                          <Input
                            id="phone"
                            name="phone"
                            value={profileData.phone}
                            onChange={handleInputChange}
                            className="input-field pl-10"
                            data-testid="edit-phone-input"
                          />
                        </div>
                      ) : (
                        <p className="text-foreground font-medium">{profileData.phone}</p>
                      )}
                    </div>
                  </div>
                  
                  <div className="space-y-2">
                    <Label htmlFor="email">Email Address</Label>
                    <div className="flex items-center space-x-2">
                      {isEditing ? (
                        <div className="relative flex-1">
                          <Mail className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                          <Input
                            id="email"
                            name="email"
                            type="email"
                            value={profileData.email}
                            onChange={handleInputChange}
                            className="input-field pl-10"
                            data-testid="edit-email-input"
                          />
                        </div>
                      ) : (
                        <p className="text-foreground font-medium flex-1">{profileData.email}</p>
                      )}
                      <Badge className="badge badge-success text-xs">
                        <Shield className="w-3 h-3 mr-1" />
                        Verified
                      </Badge>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Business Information */}
              <Card className="card-elevated">
                <CardHeader>
                  <CardTitle className="font-heading text-lg">Business Information</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="business_name">Business Name</Label>
                    {isEditing ? (
                      <div className="relative">
                        <Building className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                        <Input
                          id="business_name"
                          name="business_name"
                          value={profileData.business_name}
                          onChange={handleInputChange}
                          className="input-field pl-10"
                          data-testid="edit-business-name-input"
                        />
                      </div>
                    ) : (
                      <p className="text-foreground font-medium">{profileData.business_name}</p>
                    )}
                  </div>
                  
                  <div className="space-y-2">
                    <Label htmlFor="address">Business Address</Label>
                    {isEditing ? (
                      <div className="relative">
                        <MapPin className="absolute left-3 top-3 w-4 h-4 text-muted-foreground" />
                        <Textarea
                          id="address"
                          name="address"
                          value={profileData.address}
                          onChange={handleInputChange}
                          className="input-field pl-10 min-h-[60px] resize-none"
                          data-testid="edit-address-input"
                        />
                      </div>
                    ) : (
                      <p className="text-foreground font-medium">{profileData.address}</p>
                    )}
                  </div>
                  
                  <div className="grid grid-cols-3 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="city">City</Label>
                      {isEditing ? (
                        <Input
                          id="city"
                          name="city"
                          value={profileData.city}
                          onChange={handleInputChange}
                          className="input-field"
                          data-testid="edit-city-input"
                        />
                      ) : (
                        <p className="text-foreground font-medium">{profileData.city}</p>
                      )}
                    </div>
                    
                    <div className="space-y-2">
                      <Label htmlFor="state">State</Label>
                      {isEditing ? (
                        <Select 
                          value={profileData.state} 
                          onValueChange={(value) => setProfileData({...profileData, state: value})}
                        >
                          <SelectTrigger className="input-field" data-testid="edit-state-select">
                            <SelectValue placeholder="Select state" />
                          </SelectTrigger>
                          <SelectContent className="z-[60]">
                            {indianStates.map((state) => (
                              <SelectItem key={state} value={state} className="cursor-pointer">{state}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      ) : (
                        <p className="text-foreground font-medium">{profileData.state}</p>
                      )}
                    </div>
                    
                    <div className="space-y-2">
                      <Label htmlFor="pincode">Pincode</Label>
                      {isEditing ? (
                        <Input
                          id="pincode"
                          name="pincode"
                          value={profileData.pincode}
                          onChange={handleInputChange}
                          className="input-field"
                          data-testid="edit-pincode-input"
                        />
                      ) : (
                        <p className="text-foreground font-medium">{profileData.pincode}</p>
                      )}
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Security Settings */}
              <Card className="card-elevated">
                <CardHeader>
                  <CardTitle className="font-heading text-lg">Security Settings</CardTitle>
                </CardHeader>
                <CardContent>
                  {!changePasswordMode ? (
                    <div className="flex items-center justify-between">
                      <div>
                        <h4 className="font-medium text-foreground">Password</h4>
                        <p className="text-sm text-muted-foreground">Change your account password</p>
                      </div>
                      <Button 
                        variant="outline" 
                        onClick={() => setChangePasswordMode(true)}
                        data-testid="change-password-btn"
                      >
                        <Settings className="w-4 h-4 mr-2" />
                        Change Password
                      </Button>
                    </div>
                  ) : (
                    <form onSubmit={handleChangePassword} className="space-y-4">
                      <div className="space-y-2">
                        <Label htmlFor="currentPassword">Current Password</Label>
                        <div className="relative">
                          <Input
                            id="currentPassword"
                            name="currentPassword"
                            type={showPasswords.current ? 'text' : 'password'}
                            value={passwordData.currentPassword}
                            onChange={handlePasswordChange}
                            className="input-field pr-10"
                            required
                            data-testid="current-password-input"
                          />
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            className="absolute right-0 top-0 h-full px-3"
                            onClick={() => setShowPasswords(prev => ({ ...prev, current: !prev.current }))}
                          >
                            {showPasswords.current ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                          </Button>
                        </div>
                      </div>
                      
                      <div className="space-y-2">
                        <Label htmlFor="newPassword">New Password</Label>
                        <div className="relative">
                          <Input
                            id="newPassword"
                            name="newPassword"
                            type={showPasswords.new ? 'text' : 'password'}
                            value={passwordData.newPassword}
                            onChange={handlePasswordChange}
                            className="input-field pr-10"
                            required
                            data-testid="new-password-input"
                          />
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            className="absolute right-0 top-0 h-full px-3"
                            onClick={() => setShowPasswords(prev => ({ ...prev, new: !prev.new }))}
                          >
                            {showPasswords.new ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                          </Button>
                        </div>
                      </div>
                      
                      <div className="space-y-2">
                        <Label htmlFor="confirmPassword">Confirm New Password</Label>
                        <div className="relative">
                          <Input
                            id="confirmPassword"
                            name="confirmPassword"
                            type={showPasswords.confirm ? 'text' : 'password'}
                            value={passwordData.confirmPassword}
                            onChange={handlePasswordChange}
                            className="input-field pr-10"
                            required
                            data-testid="confirm-password-input"
                          />
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            className="absolute right-0 top-0 h-full px-3"
                            onClick={() => setShowPasswords(prev => ({ ...prev, confirm: !prev.confirm }))}
                          >
                            {showPasswords.confirm ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                          </Button>
                        </div>
                      </div>
                      
                      <div className="flex space-x-3">
                        <Button 
                          type="submit" 
                          disabled={loading}
                          className="btn-primary"
                          data-testid="save-password-btn"
                        >
                          {loading ? 'Updating...' : 'Update Password'}
                        </Button>
                        <Button 
                          type="button" 
                          variant="outline" 
                          onClick={() => {
                            setChangePasswordMode(false);
                            setPasswordData({ currentPassword: '', newPassword: '', confirmPassword: '' });
                          }}
                          data-testid="cancel-password-btn"
                        >
                          Cancel
                        </Button>
                      </div>
                    </form>
                  )}
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};

export default Profile;