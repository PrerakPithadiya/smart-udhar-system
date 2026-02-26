import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { Icon } from '../ui/Icon';
import { useToast } from '../../context/ToastContext';

interface SignupPageProps {
  onSwitchToLogin: () => void;
  isFirstUser: boolean;
}

export const SignupPage: React.FC<SignupPageProps> = ({ onSwitchToLogin, isFirstUser }) => {
  const { signup } = useAuth();
  const { addToast } = useToast();
  
  const [formData, setFormData] = useState({
    fullName: '',
    businessName: '',
    email: '',
    mobile: '',
    password: '',
    confirmPassword: ''
  });
  
  const [termsAccepted, setTermsAccepted] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [passwordStrength, setPasswordStrength] = useState(0);
  const [emailAlreadyExists, setEmailAlreadyExists] = useState(false);

  // Password strength checker
  useEffect(() => {
    const pwd = formData.password;
    let strength = 0;
    if (pwd.length >= 8) strength += 1;
    if (pwd.match(/[A-Z]/)) strength += 1;
    if (pwd.match(/[0-9]/)) strength += 1;
    if (pwd.match(/[^A-Za-z0-9]/)) strength += 1;
    setPasswordStrength(strength);
  }, [formData.password]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
    // Clear error on type
    if (errors[e.target.name]) {
      setErrors({ ...errors, [e.target.name]: '' });
    }
    if (e.target.name === 'email') setEmailAlreadyExists(false);
  };

  const validate = () => {
    const newErrors: Record<string, string> = {};
    
    if (formData.fullName.length < 3) newErrors.fullName = 'Full name must be at least 3 characters';
    if (formData.businessName.length < 3) newErrors.businessName = 'Business name must be at least 3 characters';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) newErrors.email = 'Invalid email address';
    if (!/^\d{10}$/.test(formData.mobile)) newErrors.mobile = 'Mobile number must be 10 digits';
    if (formData.password.length < 8) newErrors.password = 'Password must be at least 8 characters';
    if (formData.password !== formData.confirmPassword) newErrors.confirmPassword = 'Passwords do not match';
    if (!termsAccepted) newErrors.terms = 'You must accept the terms and conditions';

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;

    setLoading(true);
    try {
      const result = await signup({
        name: formData.fullName,
        email: formData.email,
        mobile: formData.mobile,
        businessName: formData.businessName,
        password: formData.password
      });

      if (result.success) {
        addToast(result.message || 'Account created successfully!', 'success');
        // Do not redirect to login; App will show dashboard when isAuthenticated becomes true.
        // If email confirmation is required, the toast message tells the user to check email.
      } else {
        if (result.error === 'email_exists') {
          setEmailAlreadyExists(true);
          setErrors({ ...errors, email: 'This email is already associated with an existing account. Please use a different email address.' });
          addToast('This email is already in use. Please use a different email.', 'error');
        } else {
          const message = result.message || 'Registration failed. Please try again or use a different email.';
          setErrors({ ...errors, email: message });
          addToast(message, 'error');
        }
      }
    } catch (err) {
      addToast('Something went wrong. Please try again.', 'error');
    } finally {
      setLoading(false);
    }
  };

  const getStrengthColor = () => {
    if (passwordStrength <= 1) return 'bg-red-500';
    if (passwordStrength === 2) return 'bg-orange-500';
    if (passwordStrength === 3) return 'bg-yellow-500';
    return 'bg-green-500';
  };

  return (
    <div className="min-h-screen flex bg-white dark:bg-slate-900">
      {/* Left Side - Form */}
      <div className="w-full lg:w-1/2 flex items-center justify-center p-6 lg:p-12 animate-fade-in overflow-y-auto">
        <div className="w-full max-w-lg space-y-6">
          
          <div className="text-center lg:text-left">
            {isFirstUser && (
               <div className="mb-4 inline-block bg-primary-50 dark:bg-primary-900/30 text-primary-700 dark:text-primary-300 px-4 py-2 rounded-full text-sm font-semibold border border-primary-200 dark:border-primary-800 animate-bounce">
                  🎉 Welcome! Create your first admin account.
               </div>
            )}
            <h1 className="text-3xl font-bold text-slate-900 dark:text-white">Create Your Account</h1>
            <p className="mt-2 text-slate-500 dark:text-slate-400">Get started with your business management</p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5 mt-6">
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
               <div>
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Full Name</label>
                  <div className="relative">
                    <div className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"><Icon name="user" size={18} /></div>
                    <input name="fullName" value={formData.fullName} onChange={handleChange} className={`w-full pl-10 pr-4 py-2.5 bg-white dark:bg-slate-800 border rounded-lg focus:ring-2 focus:outline-none dark:text-white ${errors.fullName ? 'border-red-500 focus:ring-red-200' : 'border-slate-300 dark:border-slate-700 focus:ring-primary-500'}`} placeholder="John Doe" />
                  </div>
                  {errors.fullName && <p className="text-xs text-red-500 mt-1">{errors.fullName}</p>}
               </div>
               
               <div>
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Business Name</label>
                  <div className="relative">
                    <div className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"><Icon name="shopping-bag" size={18} /></div>
                    <input name="businessName" value={formData.businessName} onChange={handleChange} className={`w-full pl-10 pr-4 py-2.5 bg-white dark:bg-slate-800 border rounded-lg focus:ring-2 focus:outline-none dark:text-white ${errors.businessName ? 'border-red-500 focus:ring-red-200' : 'border-slate-300 dark:border-slate-700 focus:ring-primary-500'}`} placeholder="Acme Corp" />
                  </div>
                  {errors.businessName && <p className="text-xs text-red-500 mt-1">{errors.businessName}</p>}
               </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Email Address</label>
              <div className="relative">
                <div className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"><Icon name="mail" size={18} /></div>
                <input name="email" type="email" value={formData.email} onChange={handleChange} className={`w-full pl-10 pr-4 py-2.5 bg-white dark:bg-slate-800 border rounded-lg focus:ring-2 focus:outline-none dark:text-white ${errors.email ? 'border-red-500 focus:ring-red-200' : 'border-slate-300 dark:border-slate-700 focus:ring-primary-500'}`} placeholder="john@example.com" />
              </div>
              {errors.email && <p className="text-xs text-red-500 mt-1">{errors.email}</p>}
              {emailAlreadyExists && (
                <div className="mt-2 p-3 rounded-lg bg-primary-50 dark:bg-primary-900/20 border border-primary-200 dark:border-primary-800 text-sm text-primary-800 dark:text-primary-200">
                  This email is already registered. You can sign in to your existing account, or use a different email to create a new one.
                  <button type="button" onClick={onSwitchToLogin} className="mt-2 block w-full sm:w-auto font-medium text-primary-600 dark:text-primary-400 hover:underline">
                    Sign in with this email →
                  </button>
                </div>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Mobile Number</label>
              <div className="relative">
                <div className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"><Icon name="phone" size={18} /></div>
                <input name="mobile" type="tel" value={formData.mobile} onChange={handleChange} className={`w-full pl-10 pr-4 py-2.5 bg-white dark:bg-slate-800 border rounded-lg focus:ring-2 focus:outline-none dark:text-white ${errors.mobile ? 'border-red-500 focus:ring-red-200' : 'border-slate-300 dark:border-slate-700 focus:ring-primary-500'}`} placeholder="9876543210" maxLength={10} />
              </div>
              {errors.mobile && <p className="text-xs text-red-500 mt-1">{errors.mobile}</p>}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div>
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Password</label>
                  <div className="relative">
                    <div className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"><Icon name="lock" size={18} /></div>
                    <input 
                      name="password" 
                      type={showPassword ? "text" : "password"} 
                      value={formData.password} 
                      onChange={handleChange} 
                      className={`w-full pl-10 pr-10 py-2.5 bg-white dark:bg-slate-800 border rounded-lg focus:ring-2 focus:outline-none dark:text-white ${errors.password ? 'border-red-500 focus:ring-red-200' : 'border-slate-300 dark:border-slate-700 focus:ring-primary-500'}`} 
                      placeholder="••••••••" 
                    />
                    <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"><Icon name={showPassword ? "eye-off" : "eye"} size={16} /></button>
                  </div>
                  {/* Strength Bar */}
                  {formData.password && (
                      <div className="mt-2 flex gap-1 h-1">
                          {[...Array(4)].map((_, i) => (
                              <div key={i} className={`flex-1 rounded-full transition-colors ${i < passwordStrength ? getStrengthColor() : 'bg-slate-200 dark:bg-slate-700'}`}></div>
                          ))}
                      </div>
                  )}
                  {errors.password && <p className="text-xs text-red-500 mt-1">{errors.password}</p>}
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Confirm Password</label>
                  <div className="relative">
                    <div className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"><Icon name="lock" size={18} /></div>
                    <input 
                      name="confirmPassword" 
                      type={showConfirmPassword ? "text" : "password"} 
                      value={formData.confirmPassword} 
                      onChange={handleChange} 
                      className={`w-full pl-10 pr-10 py-2.5 bg-white dark:bg-slate-800 border rounded-lg focus:ring-2 focus:outline-none dark:text-white ${errors.confirmPassword ? 'border-red-500 focus:ring-red-200' : 'border-slate-300 dark:border-slate-700 focus:ring-primary-500'}`} 
                      placeholder="••••••••" 
                    />
                    <button type="button" onClick={() => setShowConfirmPassword(!showConfirmPassword)} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"><Icon name={showConfirmPassword ? "eye-off" : "eye"} size={16} /></button>
                  </div>
                  {errors.confirmPassword && <p className="text-xs text-red-500 mt-1">{errors.confirmPassword}</p>}
                </div>
            </div>

            <div>
               <div className="flex items-start">
                  <input
                    id="terms"
                    type="checkbox"
                    checked={termsAccepted}
                    onChange={(e) => {
                        setTermsAccepted(e.target.checked);
                        if(e.target.checked) setErrors({...errors, terms: ''});
                    }}
                    className="mt-1 h-4 w-4 text-primary-600 focus:ring-primary-500 border-slate-300 rounded cursor-pointer"
                  />
                  <label htmlFor="terms" className="ml-2 block text-sm text-slate-600 dark:text-slate-400">
                    I agree to the <a href="#" className="text-primary-600 hover:underline">Terms & Conditions</a> and <a href="#" className="text-primary-600 hover:underline">Privacy Policy</a>
                  </label>
               </div>
               {errors.terms && <p className="text-xs text-red-500 mt-1">{errors.terms}</p>}
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full flex justify-center items-center py-3 px-4 border border-transparent rounded-lg shadow-sm text-sm font-medium text-white bg-primary-600 hover:bg-primary-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary-500 disabled:opacity-70 disabled:cursor-not-allowed transition-all"
            >
              {loading ? (
                <>
                  <Icon name="loader-2" className="animate-spin mr-2" size={18} />
                  Creating Account...
                </>
              ) : (
                'Create Account'
              )}
            </button>

            {/* Show Login Link Always */}
            <div className="relative my-6">
                <div className="absolute inset-0 flex items-center">
                    <div className="w-full border-t border-slate-200 dark:border-slate-700"></div>
                </div>
                <div className="relative flex justify-center text-sm">
                    <span className="px-2 bg-white dark:bg-slate-900 text-slate-500">Or sign up with</span>
                </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
                <button type="button" className="flex items-center justify-center px-4 py-2 border border-slate-300 dark:border-slate-700 rounded-lg shadow-sm bg-white dark:bg-slate-800 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors">
                    <span className="mr-2">G</span> Google
                </button>
                <button type="button" className="flex items-center justify-center px-4 py-2 border border-slate-300 dark:border-slate-700 rounded-lg shadow-sm bg-white dark:bg-slate-800 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors">
                    <span className="mr-2">M</span> Microsoft
                </button>
            </div>
          </form>

          <p className="text-center text-sm text-slate-600 dark:text-slate-400">
            Already have an account?{' '}
            <button 
              onClick={onSwitchToLogin}
              className="font-medium text-primary-600 hover:text-primary-500 dark:text-primary-400 transition-colors"
            >
              Sign in
            </button>
          </p>
          
          {isFirstUser && (
              <p className="text-center text-xs text-slate-500 mt-4">
                  This is the setup for the administrator account. Please securely store these credentials.
              </p>
          )}
        </div>
      </div>

      {/* Right Side - Branding */}
      <div className="hidden lg:flex w-1/2 bg-slate-900 relative items-center justify-center overflow-hidden">
        <div className="absolute inset-0 opacity-20">
           {/* Abstract Pattern */}
           <svg className="h-full w-full" viewBox="0 0 100 100" preserveAspectRatio="none">
              <path d="M0 0 L100 0 L100 100 L0 100 Z" fill="url(#grad2)" />
              <circle cx="50" cy="50" r="40" fill="none" stroke="white" strokeWidth="0.5" opacity="0.5" />
              <defs>
                <linearGradient id="grad2" x1="0%" y1="100%" x2="100%" y2="0%">
                  <stop offset="0%" style={{stopColor:'#1e40af', stopOpacity:1}} />
                  <stop offset="100%" style={{stopColor:'#3b82f6', stopOpacity:1}} />
                </linearGradient>
              </defs>
           </svg>
        </div>
        
        <div className="relative z-10 max-w-lg text-center p-12 text-white">
          <div className="w-16 h-16 bg-white/10 backdrop-blur-md rounded-2xl flex items-center justify-center text-white font-bold text-3xl mb-6 mx-auto border border-white/20">
            <Icon name="rocket" size={32} />
          </div>
          <h2 className="text-3xl font-bold mb-4">Start Your Journey</h2>
          <p className="text-lg text-slate-300 mb-8">
            Join thousands of businesses streamlining their operations with Lumina Analytics.
          </p>
          
          <div className="grid grid-cols-2 gap-4 text-left">
             <div className="p-4 bg-slate-800/50 rounded-xl border border-slate-700 backdrop-blur-sm">
                <Icon name="bar-chart-2" className="text-primary-400 mb-2" size={24} />
                <h4 className="font-bold">Analytics</h4>
                <p className="text-xs text-slate-400 mt-1">Deep dive into sales data</p>
             </div>
             <div className="p-4 bg-slate-800/50 rounded-xl border border-slate-700 backdrop-blur-sm">
                <Icon name="users" className="text-primary-400 mb-2" size={24} />
                <h4 className="font-bold">Customers</h4>
                <p className="text-xs text-slate-400 mt-1">Manage relationships better</p>
             </div>
             <div className="p-4 bg-slate-800/50 rounded-xl border border-slate-700 backdrop-blur-sm">
                <Icon name="package" className="text-primary-400 mb-2" size={24} />
                <h4 className="font-bold">Inventory</h4>
                <p className="text-xs text-slate-400 mt-1">Track stock in real-time</p>
             </div>
             <div className="p-4 bg-slate-800/50 rounded-xl border border-slate-700 backdrop-blur-sm">
                <Icon name="shield" className="text-primary-400 mb-2" size={24} />
                <h4 className="font-bold">Secure</h4>
                <p className="text-xs text-slate-400 mt-1">Enterprise-grade security</p>
             </div>
          </div>
        </div>
      </div>
    </div>
  );
};