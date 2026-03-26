import React, { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { toast } from 'sonner';
import axios from 'axios';
import { 
  Mail, 
  Lock, 
  User, 
  Phone, 
  Building, 
  MapPin, 
  Store, 
  Truck,
  Heart
} from 'lucide-react';

const AuthModal = ({ isOpen, onClose, onLogin }) => {
  const [activeTab, setActiveTab] = useState('login');
  const [userType, setUserType] = useState('retailer');
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});
  const [formData, setFormData] = useState({
    email: '',
    password: '',
    name: '',
    phone: '',
    business_name: '',
    address: '',
    city: '',
    state: '',
    pincode: '',
    user_type: 'retailer'
  });

  // Validation functions
  const validateEmail = (email) => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  };

  const validatePhone = (phone) => {
    const phoneDigits = phone.replace(/\D/g, '');
    return phoneDigits.length === 10;
  };

  const validatePincode = (pincode) => {
    // Pincode must be exactly 6 digits (numbers only)
    return /^\d{6}$/.test(pincode);
  };

  const validatePassword = (password) => {
    return password.length >= 6;
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    
    // For pincode, only allow numeric input
    if (name === 'pincode') {
      // Remove all non-digit characters and limit to 6 digits
      const numericValue = value.replace(/[^0-9]/g, '').slice(0, 6);
      setFormData({ ...formData, [name]: numericValue });
    } else if (name === 'phone') {
      // For phone, only allow numeric input (10 digits max)
      const numericValue = value.replace(/[^0-9]/g, '').slice(0, 10);
      setFormData({ ...formData, [name]: numericValue });
    } else {
      setFormData({ ...formData, [name]: value });
    }
    
    // Clear error when user starts typing
    if (errors[name]) {
      setErrors({ ...errors, [name]: '' });
    }
  };

  const handleUserTypeChange = (type) => {
    setUserType(type);
    setFormData({ ...formData, user_type: type });
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    
    // Validate login fields
    const newErrors = {};
    if (!validateEmail(formData.email)) {
      newErrors.email = 'Enter a valid email address';
    }
    if (!validatePassword(formData.password)) {
      newErrors.password = 'Password must be at least 6 characters';
    }
    
    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }
    
    setLoading(true);
    
    try {
      const response = await axios.post('/auth/login', {
        email: formData.email,
        password: formData.password
      });
      
      toast.success('Login successful!');
      onLogin(response.data.user, response.data.access_token);
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    
    // Validate all registration fields
    const newErrors = {};
    
    if (!formData.name.trim()) {
      newErrors.name = 'Name is required';
    }
    
    if (!validateEmail(formData.email)) {
      newErrors.email = 'Enter a valid email address';
    }
    
    if (!validatePassword(formData.password)) {
      newErrors.password = 'Password must be at least 6 characters';
    }
    
    if (!validatePhone(formData.phone)) {
      newErrors.phone = 'Phone number must be exactly 10 digits';
    }
    
    if (!formData.business_name.trim()) {
      newErrors.business_name = 'Business name is required';
    }
    
    if (!formData.address.trim()) {
      newErrors.address = 'Address is required';
    }
    
    if (!formData.city.trim()) {
      newErrors.city = 'City is required';
    }
    
    if (!formData.state) {
      newErrors.state = 'Please select a state';
    }
    
    if (!validatePincode(formData.pincode)) {
      newErrors.pincode = 'Pincode must be exactly 6 digits';
    }
    
    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      toast.error('Please fix the validation errors');
      return;
    }
    
    setLoading(true);
    
    try {
      // Clean phone number to only digits
      const cleanPhone = formData.phone.replace(/\D/g, '');
      const cleanPincode = formData.pincode.replace(/\D/g, '');
      
      const registerData = { 
        ...formData, 
        user_type: userType,
        phone: cleanPhone,
        pincode: cleanPincode
      };
      await axios.post('/auth/register', registerData);
      
      // Auto login after registration
      const loginResponse = await axios.post('/auth/login', {
        email: formData.email,
        password: formData.password
      });
      
      toast.success('Registration successful!');
      onLogin(loginResponse.data.user, loginResponse.data.access_token);
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Registration failed');
    } finally {
      setLoading(false);
    }
  };

  const indianStates = [
    'Andhra Pradesh', 'Arunachal Pradesh', 'Assam', 'Bihar', 'Chhattisgarh',
    'Goa', 'Gujarat', 'Haryana', 'Himachal Pradesh', 'Jharkhand', 'Karnataka',
    'Kerala', 'Madhya Pradesh', 'Maharashtra', 'Manipur', 'Meghalaya', 'Mizoram',
    'Nagaland', 'Odisha', 'Punjab', 'Rajasthan', 'Sikkim', 'Tamil Nadu',
    'Telangana', 'Tripura', 'Uttar Pradesh', 'Uttarakhand', 'West Bengal',
    'Delhi', 'Puducherry', 'Jammu and Kashmir', 'Ladakh'
  ];

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto glass-modal border-0" data-testid="auth-modal" aria-describedby="auth-modal-description">
        <DialogHeader className="pb-4">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 bg-primary rounded-full flex items-center justify-center">
              <Heart className="w-6 h-6 text-white" />
            </div>
            <DialogTitle className="font-heading text-xl sm:text-2xl font-bold text-foreground">
              Welcome to BabyConnect
            </DialogTitle>
          </div>
          <p id="auth-modal-description" className="text-sm sm:text-base text-muted-foreground mt-2">
            {activeTab === 'login' 
              ? 'Sign in to access your dashboard and connect with business partners.'
              : 'Join India\'s leading baby care B2B marketplace and grow your business.'
            }
          </p>
        </DialogHeader>

        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
          <TabsList className="grid w-full grid-cols-2 bg-muted/50 rounded-full p-1" data-testid="auth-tabs">
            <TabsTrigger value="login" className="rounded-full font-medium text-sm sm:text-base" data-testid="login-tab">
              Sign In
            </TabsTrigger>
            <TabsTrigger value="register" className="rounded-full font-medium text-sm sm:text-base" data-testid="register-tab">
              Create Account
            </TabsTrigger>
          </TabsList>

          <TabsContent value="login" className="space-y-6">
            <form onSubmit={handleLogin} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="login-email" className="font-medium text-sm">Email Address</Label>
                <div className="relative flex items-center">
                  <Mail className="absolute left-3 w-4 h-4 sm:w-5 sm:h-5 text-muted-foreground pointer-events-none z-10" />
                  <Input
                    id="login-email"
                    name="email"
                    type="email"
                    placeholder="Enter your email"
                    value={formData.email}
                    onChange={handleInputChange}
                    className={`input-field pl-10 sm:pl-10 ${errors.email ? 'border-red-500' : ''}`}
                    required
                    data-testid="login-email-input"
                  />
                </div>
                {errors.email && <p className="text-red-500 text-xs mt-1">{errors.email}</p>}
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="login-password" className="font-medium text-sm">Password</Label>
                <div className="relative flex items-center">
                  <Lock className="absolute left-3 w-4 h-4 sm:w-5 sm:h-5 text-muted-foreground pointer-events-none z-10" />
                  <Input
                    id="login-password"
                    name="password"
                    type="password"
                    placeholder="Enter your password (min 6 characters)"
                    value={formData.password}
                    onChange={handleInputChange}
                    className={`input-field pl-10 sm:pl-10 ${errors.password ? 'border-red-500' : ''}`}
                    required
                    minLength={6}
                    data-testid="login-password-input"
                  />
                </div>
                {errors.password && <p className="text-red-500 text-xs mt-1">{errors.password}</p>}
              </div>
              
              <Button 
                type="submit" 
                className="w-full btn-primary text-base sm:text-lg py-5 sm:py-6"
                disabled={loading}
                data-testid="login-submit-btn"
              >
                {loading ? (
                  <div className="flex items-center space-x-2">
                    <div className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent"></div>
                    <span>Signing In...</span>
                  </div>
                ) : (
                  'Sign In to Dashboard'
                )}
              </Button>
            </form>
          </TabsContent>

          <TabsContent value="register" className="space-y-6">
            {/* User Type Selection */}
            <Card className="border-border/50">
              <CardHeader className="pb-3 px-4 sm:px-6">
                <CardTitle className="text-base sm:text-lg font-heading">I am a...</CardTitle>
              </CardHeader>
              <CardContent className="pt-0 px-4 sm:px-6">
                <div className="grid grid-cols-2 gap-2 sm:gap-3">
                  <div 
                    onClick={() => handleUserTypeChange('retailer')}
                    className={`p-3 sm:p-4 rounded-xl border-2 cursor-pointer transition-all duration-300 hover:shadow-md ${
                      userType === 'retailer' 
                        ? 'border-primary bg-primary/5' 
                        : 'border-border hover:border-primary/50'
                    }`}
                    data-testid="user-type-retailer"
                  >
                    <div className="flex flex-col items-center space-y-2 sm:space-y-3">
                      <div className={`w-10 h-10 sm:w-12 sm:h-12 rounded-full flex items-center justify-center ${
                        userType === 'retailer' ? 'bg-primary text-white' : 'bg-muted text-muted-foreground'
                      }`}>
                        <Store className="w-5 h-5 sm:w-6 sm:h-6" />
                      </div>
                      <div className="text-center">
                        <div className="font-medium text-sm sm:text-base text-foreground">Retailer</div>
                        <div className="text-[10px] sm:text-xs text-muted-foreground">I want to buy products</div>
                      </div>
                    </div>
                  </div>
                  
                  <div 
                    onClick={() => handleUserTypeChange('distributor')}
                    className={`p-3 sm:p-4 rounded-xl border-2 cursor-pointer transition-all duration-300 hover:shadow-md ${
                      userType === 'distributor' 
                        ? 'border-primary bg-primary/5' 
                        : 'border-border hover:border-primary/50'
                    }`}
                    data-testid="user-type-distributor"
                  >
                    <div className="flex flex-col items-center space-y-2 sm:space-y-3">
                      <div className={`w-10 h-10 sm:w-12 sm:h-12 rounded-full flex items-center justify-center ${
                        userType === 'distributor' ? 'bg-primary text-white' : 'bg-muted text-muted-foreground'
                      }`}>
                        <Truck className="w-5 h-5 sm:w-6 sm:h-6" />
                      </div>
                      <div className="text-center">
                        <div className="font-medium text-sm sm:text-base text-foreground">Distributor</div>
                        <div className="text-[10px] sm:text-xs text-muted-foreground">I want to sell products</div>
                      </div>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>

            <form onSubmit={handleRegister} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="name" className="font-medium text-sm">Full Name</Label>
                  <div className="relative flex items-center">
                    <User className="absolute left-3 w-4 h-4 sm:w-5 sm:h-5 text-muted-foreground pointer-events-none z-10" />
                    <Input
                      id="name"
                      name="name"
                      placeholder="Your full name"
                      value={formData.name}
                      onChange={handleInputChange}
                      className={`input-field pl-10 sm:pl-10 ${errors.name ? 'border-red-500' : ''}`}
                      required
                      data-testid="register-name-input"
                    />
                  </div>
                  {errors.name && <p className="text-red-500 text-xs mt-1">{errors.name}</p>}
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="phone" className="font-medium text-sm">Phone Number (10 digits)</Label>
                  <div className="relative flex items-center">
                    <Phone className="absolute left-3 w-4 h-4 sm:w-5 sm:h-5 text-muted-foreground pointer-events-none z-10" />
                    <Input
                      id="phone"
                      name="phone"
                      type="text"
                      inputMode="numeric"
                      pattern="[0-9]*"
                      placeholder="9876543210"
                      value={formData.phone}
                      onChange={handleInputChange}
                      className={`input-field pl-10 sm:pl-10 ${errors.phone ? 'border-red-500' : ''}`}
                      required
                      maxLength={10}
                      data-testid="register-phone-input"
                    />
                  </div>
                  {errors.phone && <p className="text-red-500 text-xs mt-1">{errors.phone}</p>}
                </div>
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="register-email" className="font-medium text-sm">Email Address</Label>
                <div className="relative flex items-center">
                  <Mail className="absolute left-3 w-4 h-4 sm:w-5 sm:h-5 text-muted-foreground pointer-events-none z-10" />
                  <Input
                    id="register-email"
                    name="email"
                    type="email"
                    placeholder="your@email.com"
                    value={formData.email}
                    onChange={handleInputChange}
                    className={`input-field pl-10 sm:pl-10 ${errors.email ? 'border-red-500' : ''}`}
                    required
                    data-testid="register-email-input"
                  />
                </div>
                {errors.email && <p className="text-red-500 text-xs mt-1">{errors.email}</p>}
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="register-password" className="font-medium text-sm">Password (min 6 characters)</Label>
                <div className="relative flex items-center">
                  <Lock className="absolute left-3 w-4 h-4 sm:w-5 sm:h-5 text-muted-foreground pointer-events-none z-10" />
                  <Input
                    id="register-password"
                    name="password"
                    type="password"
                    placeholder="Create a strong password"
                    value={formData.password}
                    onChange={handleInputChange}
                    className={`input-field pl-10 sm:pl-10 ${errors.password ? 'border-red-500' : ''}`}
                    required
                    minLength={6}
                    data-testid="register-password-input"
                  />
                </div>
                {errors.password && <p className="text-red-500 text-xs mt-1">{errors.password}</p>}
              </div>
              
              <Separator className="my-4 sm:my-6" />
              
              <div className="space-y-4">
                <h4 className="font-heading text-base sm:text-lg font-semibold text-foreground">Business Information</h4>
                
                <div className="space-y-2">
                  <Label htmlFor="business_name" className="font-medium text-sm">Business Name</Label>
                  <div className="relative flex items-center">
                    <Building className="absolute left-3 w-4 h-4 sm:w-5 sm:h-5 text-muted-foreground pointer-events-none z-10" />
                    <Input
                      id="business_name"
                      name="business_name"
                      placeholder={`Your ${userType} business name`}
                      value={formData.business_name}
                      onChange={handleInputChange}
                      className={`input-field pl-10 sm:pl-10 ${errors.business_name ? 'border-red-500' : ''}`}
                      required
                      data-testid="register-business-name-input"
                    />
                  </div>
                  {errors.business_name && <p className="text-red-500 text-xs mt-1">{errors.business_name}</p>}
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="address" className="font-medium text-sm">Business Address</Label>
                  <div className="relative">
                    <MapPin className="absolute left-3 top-3 w-4 h-4 sm:w-5 sm:h-5 text-muted-foreground pointer-events-none z-10" />
                    <Textarea
                      id="address"
                      name="address"
                      placeholder="Complete business address"
                      value={formData.address}
                      onChange={handleInputChange}
                      className={`input-field pl-10 sm:pl-10 min-h-[60px] resize-none ${errors.address ? 'border-red-500' : ''}`}
                      required
                      data-testid="register-address-input"
                    />
                  </div>
                  {errors.address && <p className="text-red-500 text-xs mt-1">{errors.address}</p>}
                </div>
                
                <div className="grid grid-cols-2 gap-3 sm:gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="city" className="font-medium text-sm">City</Label>
                    <Input
                      id="city"
                      name="city"
                      placeholder="City"
                      value={formData.city}
                      onChange={handleInputChange}
                      className={`input-field ${errors.city ? 'border-red-500' : ''}`}
                      required
                      data-testid="register-city-input"
                    />
                    {errors.city && <p className="text-red-500 text-xs mt-1">{errors.city}</p>}
                  </div>
                  
                  <div className="space-y-2">
                    <Label htmlFor="pincode" className="font-medium text-sm">Pincode (6 digits)</Label>
                    <Input
                      id="pincode"
                      name="pincode"
                      type="text"
                      inputMode="numeric"
                      pattern="[0-9]*"
                      placeholder="123456"
                      value={formData.pincode}
                      onChange={handleInputChange}
                      className={`input-field ${errors.pincode ? 'border-red-500' : ''}`}
                      required
                      maxLength={6}
                      data-testid="register-pincode-input"
                    />
                    {errors.pincode && <p className="text-red-500 text-xs mt-1">{errors.pincode}</p>}
                  </div>
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="state" className="font-medium text-sm">State</Label>
                  <Select name="state" value={formData.state} onValueChange={(value) => { setFormData({...formData, state: value}); if (errors.state) setErrors({...errors, state: ''}); }}>
                    <SelectTrigger className={`input-field ${errors.state ? 'border-red-500' : ''}`} data-testid="register-state-select">
                      <SelectValue placeholder="Select your state" />
                    </SelectTrigger>
                    <SelectContent className="z-[60]">
                      {indianStates.map((state) => (
                        <SelectItem key={state} value={state} className="cursor-pointer">{state}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {errors.state && <p className="text-red-500 text-xs mt-1">{errors.state}</p>}
                </div>
              </div>
              
              <Button 
                type="submit" 
                className="w-full btn-primary text-base sm:text-lg py-5 sm:py-6 mt-6 sm:mt-8"
                disabled={loading}
                data-testid="register-submit-btn"
              >
                {loading ? (
                  <div className="flex items-center space-x-2">
                    <div className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent"></div>
                    <span>Creating Account...</span>
                  </div>
                ) : (
                  `Create ${userType === 'retailer' ? 'Retailer' : 'Distributor'} Account`
                )}
              </Button>
            </form>
          </TabsContent>
        </Tabs>
        
        <div className="pt-4 border-t border-border/50">
          <p className="text-center text-xs sm:text-sm text-muted-foreground">
            By continuing, you agree to our Terms of Service and Privacy Policy.
          </p>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default AuthModal;