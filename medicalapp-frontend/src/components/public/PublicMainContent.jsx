import {
  Calendar,
  Users,
  FileText,
  Package,
  CreditCard,
  BarChart3,
  Hospital,
  Settings,
  Cloud,
  Shield,
  Phone,
  ArrowRight,
  CheckCircle,
  Star,
  Award,
  Mail,
  MessageSquare,
  Send,
  Sparkles,
  Zap,
  Heart,
  Globe,
  Lock,
  Eye,
  TrendingUp
} from 'lucide-react';
import { useState, useEffect } from 'react';
import { useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import { ROUTES } from '../../constants';

const PublicMainContent = () => {
  const [isLoading, setIsLoading] = useState(false);
  const [loadingText, setLoadingText] = useState('');
  
  // Redux selectors for authentication
  const user = useSelector((state) => state.auth.user);
  const accessToken = useSelector((state) => state.auth.accessToken);
  const bootstrapped = useSelector((state) => state.auth.bootstrapped);
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    organization: '',
    message: '',
    website: '' // Honeypot field
  });
  const [formErrors, setFormErrors] = useState({});
  const [lastSubmission, setLastSubmission] = useState(0);
  const [startTime] = useState(Date.now());
  const [mousePosition, setMousePosition] = useState({ x: 0, y: 0 });
  const [isVisible, setIsVisible] = useState({});
  const [sessionToken] = useState(() => Math.random().toString(36).substring(2, 15));
  const [interactionCount, setInteractionCount] = useState(0);

  // Mouse tracking for interactive effects
  useEffect(() => {
    const handleMouseMove = (e) => {
      setMousePosition({ x: e.clientX, y: e.clientY });
    };
    window.addEventListener('mousemove', handleMouseMove);
    return () => window.removeEventListener('mousemove', handleMouseMove);
  }, []);

  // Intersection Observer for scroll animations
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          setIsVisible(prev => ({
            ...prev,
            [entry.target.id]: entry.isIntersecting
          }));
        });
      },
      { threshold: 0.1 }
    );

    document.querySelectorAll('[id]').forEach((el) => {
      observer.observe(el);
    });

    return () => observer.disconnect();
  }, []);

  // Security: Enhanced input sanitization with additional protection
  const sanitizeInput = (input) => {
    return input
      .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
      .replace(/javascript:/gi, '')
      .replace(/on\w+=/gi, '')
      .replace(/data:(?!image\/)/gi, '') // Block data URLs except images
      .replace(/[<>&"']/g, (match) => {
        const entityMap = {
          '<': '&lt;',
          '>': '&gt;',
          '&': '&amp;',
          '"': '&quot;',
          "'": '&#x27;'
        };
        return entityMap[match];
      })
      .replace(/[\u0000-\u001F\u007F-\u009F]/g, '') // Remove control characters
      .trim();
  };

  // Security: Enhanced input validation
  const validateForm = () => {
    const errors = {};
    const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
    const nameRegex = /^[a-zA-Z\s'-]{2,50}$/;
    
    if (!formData.name.trim() || !nameRegex.test(formData.name)) {
      errors.name = 'Name must be 2-50 characters, letters only';
    }
    
    if (!emailRegex.test(formData.email) || formData.email.length > 100) {
      errors.email = 'Please enter a valid email address';
    }
    
    if (!formData.organization.trim() || formData.organization.length < 2) {
      errors.organization = 'Organization name is required';
    }
    
    if (!formData.message.trim() || formData.message.length < 10) {
      errors.message = 'Message must be at least 10 characters';
    }
    
    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    // Security: Sanitize input and limit length
    const sanitizedValue = sanitizeInput(value).substring(0, name === 'message' ? 500 : 100);
    
    // Track user interactions for bot detection
    setInteractionCount(prev => prev + 1);
    
    setFormData(prev => ({
      ...prev,
      [name]: sanitizedValue
    }));
    
    // Clear error when user starts typing
    if (formErrors[name]) {
      setFormErrors(prev => ({
        ...prev,
        [name]: ''
      }));
    }
  };

  // Smart navigation function based on authentication and role
  const handleSmartNavigation = () => {
    // Wait for auth bootstrap to complete
    if (!bootstrapped) {
      return;
    }

    // If not authenticated, go to sign in
    if (!user || !accessToken) {
      navigate(ROUTES.PUBLIC.SIGNIN);
      return;
    }

    // If authenticated, route based on role
    const role = ((user?.role || user?.user_type || '') + '').toLowerCase();
    
    switch (role) {
      case 'patient':
        navigate(ROUTES.DASHBOARD.BASE);
        break;
      case 'doctor':
      case 'admin':
      case 'employee':
        navigate(ROUTES.DASHBOARD.BASE);
        break;
      default:
        // Fallback for unknown roles
        navigate(ROUTES.PUBLIC.SIGNIN);
    }
  };

  const handleStartDemo = () => {
    // Use smart navigation instead of scrolling
    handleSmartNavigation();
  };

  const handleBookAppointment = () => {
    setIsLoading(true);
    setLoadingText('Redirecting...');

    setTimeout(() => {
      // Use smart navigation for booking
      handleSmartNavigation();
      setIsLoading(false);
    }, 1000);
  };

  // Security: Enhanced secure form submission
  const handleSubmit = async () => {
    // Bot detection: honeypot field check
    if (formData.website) {
      return; // Silent fail for bots
    }

    // Enhanced bot detection: insufficient interaction count
    if (interactionCount < 3) {
      alert('Please fill out the form completely.');
      return;
    }

    // Rate limiting: prevent spam (30 seconds between submissions)
    const now = Date.now();
    if (now - lastSubmission < 30000) {
      alert('Please wait before submitting again.');
      return;
    }

    // Timing attack protection: minimum form interaction time
    if (now - startTime < 5000) {
      alert('Please take your time filling out the form.');
      return;
    }

    // Session validation
    if (!sessionToken || sessionToken.length < 10) {
      alert('Session error. Please refresh the page.');
      return;
    }

    if (!validateForm()) {
      return;
    }

    setIsLoading(true);
    setLastSubmission(now);
    
    try {
      // Generate client fingerprint for additional security
      const fingerprint = btoa(JSON.stringify({
        userAgent: navigator.userAgent.substring(0, 100),
        language: navigator.language,
        timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
        screen: `${screen.width}x${screen.height}`
      }));

      const response = await fetch('/api/contact', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Requested-With': 'XMLHttpRequest',
          'X-Client-Time': now.toString(),
          'X-Session-Token': sessionToken,
          'X-Client-Fingerprint': fingerprint,
          'X-Interaction-Count': interactionCount.toString()
        },
        credentials: 'include',
        body: JSON.stringify({
          name: formData.name,
          email: formData.email,
          organization: formData.organization,
          message: formData.message,
          timestamp: now,
          formStartTime: startTime,
          sessionToken: sessionToken,
          interactionCount: interactionCount
        })
      });

      if (response.ok) {
        setFormData({ name: '', email: '', organization: '', message: '', website: '' });
        setInteractionCount(0);
        alert('✅ Message sent successfully! We\'ll get back to you soon.');
      } else {
        throw new Error('Failed to send message');
      }
    } catch (error) {
      console.error('Form submission error:', error);
      alert('❌ Failed to send message. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const features = [
    {
      icon: Calendar,
      title: 'Appointment Management',
      description: 'Efficient scheduling system with automated reminders and conflict resolution for optimal patient care.'
    },
    {
      icon: Users,
      title: 'Staff Coordination',
      description: 'Comprehensive workforce management with shift scheduling and performance monitoring.'
    },
    {
      icon: FileText,
      title: 'Electronic Health Records',
      description: 'Secure, HIPAA-compliant patient records with instant access and comprehensive medical history.'
    },
    {
      icon: Package,
      title: 'Medical Inventory',
      description: 'Automated inventory tracking with expiry monitoring and supplier management integration.'
    },
    {
      icon: CreditCard,
      title: 'Billing & Insurance',
      description: 'Streamlined billing processes with insurance claim automation and payment tracking.'
    },
    {
      icon: BarChart3,
      title: 'Clinical Analytics',
      description: 'Data-driven insights for improved patient outcomes and operational efficiency.'
    }
  ];

  const services = [
    { 
      icon: Hospital, 
      title: 'Healthcare System Integration', 
      description: 'Complete digital infrastructure setup for modern healthcare facilities with seamless integration.' 
    },
    { 
      icon: Cloud, 
      title: 'Secure Cloud Infrastructure', 
      description: 'HIPAA-compliant cloud solutions with 99.9% uptime and automated backup systems.' 
    },
    { 
      icon: Shield, 
      title: 'Compliance & Security', 
      description: 'Industry-standard security protocols with regular compliance audits and data protection.' 
    },
    { 
      icon: Phone, 
      title: 'Professional Support', 
      description: 'Dedicated technical support team available around the clock for critical healthcare operations.' 
    }
  ];

  return (
    <main className="relative overflow-hidden">
      {/* Animated Background Elements */}
      <div className="fixed inset-0 pointer-events-none z-0">
        <div 
          className="absolute w-96 h-96 bg-emerald-400/20 rounded-full blur-3xl transition-all duration-1000 ease-out"
          style={{
            transform: `translate(${mousePosition.x * 0.02}px, ${mousePosition.y * 0.02}px)`,
            left: '10%',
            top: '20%'
          }}
        />
        <div 
          className="absolute w-80 h-80 bg-teal-400/20 rounded-full blur-3xl transition-all duration-1000 ease-out"
          style={{
            transform: `translate(${mousePosition.x * -0.015}px, ${mousePosition.y * -0.015}px)`,
            right: '20%',
            bottom: '30%'
          }}
        />
        <div 
          className="absolute w-64 h-64 bg-cyan-400/15 rounded-full blur-3xl transition-all duration-1000 ease-out"
          style={{
            transform: `translate(${mousePosition.x * 0.01}px, ${mousePosition.y * 0.01}px)`,
            left: '60%',
            top: '60%'
          }}
        />
      </div>

      {/* Hero Section */}
      <section id="home" className="min-h-[90vh] flex items-center pt-20 pb-16 bg-gradient-to-br from-emerald-600 via-emerald-700 to-teal-800 relative overflow-hidden">
        {/* Enhanced Background Pattern */}
        <div className="absolute inset-0 bg-black/10"></div>
        <div className="absolute inset-0 opacity-30">
          <div className="w-full h-full bg-gradient-to-r from-transparent via-white/5 to-transparent"></div>
        </div>
        
        {/* Floating Elements */}
        <div className="absolute top-20 left-10 animate-bounce" style={{ animationDelay: '0s', animationDuration: '3s' }}>
          <div className="w-4 h-4 bg-yellow-300/30 rounded-full blur-sm"></div>
        </div>
        <div className="absolute top-40 right-20 animate-bounce" style={{ animationDelay: '1s', animationDuration: '4s' }}>
          <div className="w-3 h-3 bg-emerald-300/40 rounded-full blur-sm"></div>
        </div>
        <div className="absolute bottom-40 left-20 animate-pulse" style={{ animationDelay: '2s' }}>
          <Sparkles className="h-6 w-6 text-emerald-200/50" />
        </div>
        
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-16 items-center">
            <div className={`text-white space-y-8 transition-all duration-1000 ${isVisible.home ? 'translate-y-0 opacity-100' : 'translate-y-10 opacity-0'}`}>
              <div className="space-y-6">
                <div className="inline-flex items-center bg-white/20 backdrop-blur-md rounded-full px-6 py-3 border border-white/30 shadow-lg hover:bg-white/25 transition-all duration-300 group">
                  <Award className="h-5 w-5 text-yellow-300 mr-3 group-hover:scale-110 transition-transform duration-300" />
                  <span className="text-sm font-semibold">Trusted by 500+ Healthcare Facilities</span>
                  <div className="ml-2 flex space-x-1">
                    {[1,2,3,4,5].map(i => (
                      <Star key={i} className="h-3 w-3 text-yellow-300 fill-current" />
                    ))}
                  </div>
                </div>

                <h1 className="text-4xl md:text-6xl lg:text-7xl font-bold leading-tight tracking-tight">
                  <span className="bg-clip-text text-transparent bg-gradient-to-r from-white to-emerald-100">
                    Professional Healthcare
                  </span>
                  <span className="block text-emerald-200 relative">
                    Management System
                    <div className="absolute -bottom-2 left-0 w-32 h-1 bg-gradient-to-r from-yellow-300 to-emerald-300 rounded-full"></div>
                  </span>
                </h1>

                <p className="text-xl text-emerald-50 leading-relaxed max-w-2xl font-light">
                  Streamline your healthcare operations with our comprehensive, 
                  <span className="font-semibold text-white"> HIPAA-compliant platform </span>
                  designed for modern medical facilities.
                </p>
              </div>

              <div className="flex flex-col sm:flex-row gap-6">
                <button
                  onClick={handleStartDemo}
                  disabled={isLoading}
                  className="group bg-white text-emerald-600 px-10 py-4 rounded-2xl font-bold hover:bg-emerald-50 hover:shadow-2xl hover:scale-105 transition-all duration-300 flex items-center justify-center gap-3 disabled:opacity-70 shadow-xl border-2 border-white/20"
                >
                  {isLoading && !loadingText.includes('booking') ? (
                    <>
                      <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-emerald-600"></div>
                      <span className="text-lg">{loadingText}</span>
                    </>
                  ) : (
                    <>
                      <div className="relative">
                        <CheckCircle className="h-6 w-6 group-hover:scale-110 transition-transform duration-300" />
                        <div className="absolute inset-0 bg-emerald-400 rounded-full opacity-0 group-hover:opacity-20 group-hover:animate-ping"></div>
                      </div>
                      <span className="text-lg">Start Free Trial</span>
                      <ArrowRight className="h-5 w-5 group-hover:translate-x-1 transition-transform duration-300" />
                    </>
                  )}
                </button>

                <button
                  onClick={handleBookAppointment}
                  disabled={isLoading}
                  className="group border-2 border-white/60 text-white px-10 py-4 rounded-2xl font-bold hover:bg-white hover:text-emerald-600 hover:shadow-2xl hover:scale-105 transition-all duration-300 flex items-center justify-center gap-3 disabled:opacity-70 backdrop-blur-sm bg-white/10"
                >
                  {isLoading && loadingText.includes('booking') ? (
                    <>
                      <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-current"></div>
                      <span className="text-lg">Loading...</span>
                    </>
                  ) : (
                    <>
                      <Calendar className="h-6 w-6 group-hover:scale-110 transition-transform duration-300" />
                      <span className="text-lg">Book Appointment</span>
                      <Zap className="h-5 w-5 group-hover:translate-x-1 transition-transform duration-300" />
                    </>
                  )}
                </button>
              </div>

              <div className="flex flex-col sm:flex-row items-start sm:items-center gap-8 pt-4">
                <div className="flex items-center gap-4">
                  <div className="flex -space-x-2">
                    {[1,2,3,4].map(i => (
                      <div key={i} className="w-12 h-12 rounded-full bg-gradient-to-br from-emerald-200 to-emerald-300 border-3 border-white flex items-center justify-center text-emerald-700 font-bold text-sm shadow-lg hover:scale-110 transition-transform duration-300 cursor-pointer">
                        {String.fromCharCode(64 + i)}
                      </div>
                    ))}
                    <div className="w-12 h-12 rounded-full bg-emerald-400 border-3 border-white flex items-center justify-center text-white font-bold text-xs shadow-lg hover:scale-110 transition-transform duration-300 cursor-pointer">
                      +5K
                    </div>
                  </div>
                  <div>
                    <span className="text-emerald-100 text-base font-semibold block">5,000+ Healthcare Professionals</span>
                    <span className="text-emerald-200 text-sm">Join our community</span>
                  </div>
                </div>
                <div className="flex items-center gap-3 bg-white/20 backdrop-blur-sm rounded-full px-4 py-2 border border-white/30">
                  <div className="flex items-center gap-1">
                    {[1,2,3,4,5].map(i => (
                      <Star key={i} className="h-5 w-5 text-yellow-300 fill-current hover:scale-125 transition-transform duration-200" />
                    ))}
                  </div>
                  <span className="text-white font-semibold">4.9/5 Rating</span>
                  <TrendingUp className="h-4 w-4 text-emerald-200" />
                </div>
              </div>
            </div>

            <div className="hidden lg:block relative">
              <div className="bg-white/10 backdrop-blur-sm rounded-2xl p-8 border border-white/20 shadow-2xl">
                <div className="space-y-6">
                  <div className="flex items-center gap-4">
                    <div className="w-14 h-14 bg-emerald-500 rounded-xl flex items-center justify-center shadow-lg">
                      <BarChart3 className="h-8 w-8 text-white" />
                    </div>
                    <div>
                      <h4 className="text-white font-bold text-lg">Real-time Analytics</h4>
                      <p className="text-emerald-100">Monitor performance metrics instantly</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-4">
                    <div className="w-14 h-14 bg-emerald-500 rounded-xl flex items-center justify-center shadow-lg">
                      <Shield className="h-8 w-8 text-white" />
                    </div>
                    <div>
                      <h4 className="text-white font-bold text-lg">HIPAA Compliant</h4>
                      <p className="text-emerald-100">Industry-standard security protocols</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-4">
                    <div className="w-14 h-14 bg-emerald-500 rounded-xl flex items-center justify-center shadow-lg">
                      <Users className="h-8 w-8 text-white" />
                    </div>
                    <div>
                      <h4 className="text-white font-bold text-lg">Team Collaboration</h4>
                      <p className="text-emerald-100">Seamless team communication</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Stats Section */}
      <section className="py-16 bg-white border-b border-gray-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
            {[
              { number: '500+', label: 'Healthcare Facilities', icon: Hospital },
              { number: '99.9%', label: 'System Uptime', icon: TrendingUp },
              { number: '40%', label: 'Efficiency Improvement', icon: BarChart3 },
              { number: '24/7', label: 'Professional Support', icon: Phone }
            ].map((stat, index) => (
              <div key={index} className="text-center group hover:scale-105 transition-transform duration-300">
                <div className="mb-4 flex justify-center">
                  <div className="w-16 h-16 bg-emerald-100 rounded-2xl flex items-center justify-center group-hover:bg-emerald-500 transition-colors duration-300">
                    <stat.icon className="h-8 w-8 text-emerald-600 group-hover:text-white transition-colors duration-300" />
                  </div>
                </div>
                <div className="text-3xl md:text-4xl font-bold text-emerald-600 mb-2">
                  {stat.number}
                </div>
                <div className="text-gray-600 font-semibold">{stat.label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section id="features" className="py-20 bg-gradient-to-br from-gray-50 to-emerald-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className={`text-center mb-16 transition-all duration-1000 ${isVisible.features ? 'translate-y-0 opacity-100' : 'translate-y-10 opacity-0'}`}>
            <div className="inline-flex items-center gap-2 bg-emerald-100 text-emerald-700 px-4 py-2 rounded-full text-sm font-semibold mb-6">
              <Sparkles className="h-4 w-4" />
              Comprehensive Solutions
            </div>
            <h2 className="text-4xl md:text-5xl font-bold text-gray-900 mb-6">
              Healthcare Solutions for <span className="text-emerald-600">Modern Facilities</span>
            </h2>
            <p className="text-xl text-gray-600 max-w-3xl mx-auto leading-relaxed">
              Professional tools designed to enhance patient care and operational efficiency across all departments.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {features.map((feature, index) => (
              <div
                key={index}
                className="bg-white rounded-2xl p-8 shadow-lg hover:shadow-2xl transition-all duration-300 border border-gray-100 group hover:scale-105"
              >
                <div className="bg-emerald-50 w-16 h-16 rounded-2xl flex items-center justify-center mb-6 group-hover:bg-emerald-500 transition-colors duration-300">
                  <feature.icon className="h-8 w-8 text-emerald-600 group-hover:text-white transition-colors duration-300" />
                </div>

                <h3 className="text-xl font-bold text-gray-900 mb-4">
                  {feature.title}
                </h3>

                <p className="text-gray-600 leading-relaxed mb-6">
                  {feature.description}
                </p>

                <button className="text-emerald-600 font-semibold flex items-center gap-2 hover:gap-3 transition-all duration-300 group-hover:text-emerald-700">
                  Learn More
                  <ArrowRight className="h-5 w-5" />
                </button>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Contact Section */}
      <section id="contact" className="py-20 bg-gradient-to-br from-emerald-600 to-teal-700 relative overflow-hidden">
        {/* Background Elements */}
        <div className="absolute inset-0 opacity-20">
          <div className="absolute top-20 right-20 w-32 h-32 bg-white rounded-full blur-2xl"></div>
          <div className="absolute bottom-20 left-20 w-24 h-24 bg-emerald-300 rounded-full blur-2xl"></div>
        </div>
        
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <div className={`text-center mb-16 transition-all duration-1000 ${isVisible.contact ? 'translate-y-0 opacity-100' : 'translate-y-10 opacity-0'}`}>
            <div className="inline-flex items-center gap-2 bg-white/20 text-white px-4 py-2 rounded-full text-sm font-semibold mb-6 backdrop-blur-sm">
              <MessageSquare className="h-4 w-4" />
              Get in Touch
            </div>
            <h2 className="text-4xl md:text-5xl font-bold text-white mb-6">
              Contact Our <span className="text-emerald-200">Healthcare Experts</span>
            </h2>
            <p className="text-xl text-emerald-100 max-w-3xl mx-auto leading-relaxed">
              Ready to transform your healthcare operations? Our specialists are here to help you every step of the way.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
            {/* Contact Form */}
            <div className="bg-white rounded-3xl p-8 shadow-2xl border border-emerald-100 relative overflow-hidden">
              {/* Form Background Effect */}
              <div className="absolute top-0 right-0 w-32 h-32 bg-gradient-to-br from-emerald-100 to-transparent rounded-full -mr-16 -mt-16"></div>
              
              <div className="relative z-10">
                <div className="flex items-center gap-3 mb-8">
                  <div className="w-12 h-12 bg-emerald-500 rounded-xl flex items-center justify-center">
                    <Send className="h-6 w-6 text-white" />
                  </div>
                  <div>
                    <h3 className="text-2xl font-bold text-gray-900">Send us a message</h3>
                    <p className="text-gray-600">We'll respond within 24 hours</p>
                  </div>
                </div>
                
                <div className="space-y-6">
                  <div>
                    <label htmlFor="name" className="block text-sm font-semibold text-gray-700 mb-2">
                      Full Name *
                    </label>
                    <input
                      type="text"
                      id="name"
                      name="name"
                      value={formData.name}
                      onChange={handleInputChange}
                      className={`w-full px-4 py-4 rounded-xl border-2 ${formErrors.name ? 'border-red-500 bg-red-50' : 'border-gray-200 hover:border-emerald-300'} focus:border-emerald-500 focus:ring-4 focus:ring-emerald-100 outline-none transition-all duration-300 text-gray-900 placeholder-gray-400`}
                      placeholder="Your full name"
                      maxLength="100"
                      required
                    />
                    {formErrors.name && <p className="text-red-500 text-sm mt-2">{formErrors.name}</p>}
                  </div>
                  
                  <div>
                    <label htmlFor="email" className="block text-sm font-semibold text-gray-700 mb-2">
                      Email Address *
                    </label>
                    <input
                      type="email"
                      id="email"
                      name="email"
                      value={formData.email}
                      onChange={handleInputChange}
                      className={`w-full px-4 py-4 rounded-xl border-2 ${formErrors.email ? 'border-red-500 bg-red-50' : 'border-gray-200 hover:border-emerald-300'} focus:border-emerald-500 focus:ring-4 focus:ring-emerald-100 outline-none transition-all duration-300 text-gray-900 placeholder-gray-400`}
                      placeholder="your.email@healthcare.com"
                      maxLength="100"
                      required
                    />
                    {formErrors.email && <p className="text-red-500 text-sm mt-2">{formErrors.email}</p>}
                  </div>
                  
                  <div>
                    <label htmlFor="organization" className="block text-sm font-semibold text-gray-700 mb-2">
                      Healthcare Organization *
                    </label>
                    <input
                      type="text"
                      id="organization"
                      name="organization"
                      value={formData.organization}
                      onChange={handleInputChange}
                      className={`w-full px-4 py-4 rounded-xl border-2 ${formErrors.organization ? 'border-red-500 bg-red-50' : 'border-gray-200 hover:border-emerald-300'} focus:border-emerald-500 focus:ring-4 focus:ring-emerald-100 outline-none transition-all duration-300 text-gray-900 placeholder-gray-400`}
                      placeholder="Hospital or clinic name"
                      maxLength="100"
                      required
                    />
                    {formErrors.organization && <p className="text-red-500 text-sm mt-2">{formErrors.organization}</p>}
                  </div>
                  
                  <div>
                    <label htmlFor="message" className="block text-sm font-semibold text-gray-700 mb-2">
                      Message *
                    </label>
                    <textarea
                      id="message"
                      name="message"
                      value={formData.message}
                      onChange={handleInputChange}
                      rows="4"
                      className={`w-full px-4 py-4 rounded-xl border-2 ${formErrors.message ? 'border-red-500 bg-red-50' : 'border-gray-200 hover:border-emerald-300'} focus:border-emerald-500 focus:ring-4 focus:ring-emerald-100 outline-none transition-all duration-300 text-gray-900 placeholder-gray-400 resize-none`}
                      placeholder="How can we help your healthcare facility?"
                      maxLength="500"
                      required
                    ></textarea>
                    {formErrors.message && <p className="text-red-500 text-sm mt-2">{formErrors.message}</p>}
                    <p className="text-gray-500 text-sm mt-2">{formData.message.length}/500 characters</p>
                  </div>
                  
                  {/* Honeypot field - hidden from users */}
                  <div style={{ display: 'none' }}>
                    <input
                      type="text"
                      name="website"
                      value={formData.website}
                      onChange={handleInputChange}
                      tabIndex="-1"
                      autoComplete="off"
                    />
                  </div>
                  
                  <button
                    onClick={handleSubmit}
                    disabled={isLoading}
                    className="w-full bg-emerald-600 text-white px-8 py-4 rounded-xl font-bold hover:bg-emerald-700 hover:shadow-lg transition-all duration-300 flex items-center justify-center gap-3 disabled:opacity-70"
                  >
                    {isLoading ? (
                      <>
                        <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-white"></div>
                        <span>Sending...</span>
                      </>
                    ) : (
                      <>
                        <Send className="h-6 w-6" />
                        Send Message
                        <ArrowRight className="h-5 w-5" />
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>

            {/* Contact Info */}
            <div className="space-y-8">
              <div className="bg-white/10 backdrop-blur-sm rounded-2xl p-8 border border-white/20">
                <div className="flex items-center gap-4 mb-6">
                  <div className="w-12 h-12 bg-white rounded-xl flex items-center justify-center">
                    <Phone className="h-6 w-6 text-emerald-600" />
                  </div>
                  <div>
                    <h4 className="text-white font-bold text-lg">Call Us</h4>
                    <p className="text-emerald-100">Mon-Fri 9AM-6PM EST</p>
                  </div>
                </div>
                <p className="text-white text-xl font-semibold">1-800-MEDICORE</p>
              </div>

              <div className="bg-white/10 backdrop-blur-sm rounded-2xl p-8 border border-white/20">
                <div className="flex items-center gap-4 mb-6">
                  <div className="w-12 h-12 bg-white rounded-xl flex items-center justify-center">
                    <Mail className="h-6 w-6 text-emerald-600" />
                  </div>
                  <div>
                    <h4 className="text-white font-bold text-lg">Email Us</h4>
                    <p className="text-emerald-100">Quick response guaranteed</p>
                  </div>
                </div>
                <p className="text-white text-xl font-semibold">support@medicore.com</p>
              </div>

              <div className="bg-white/10 backdrop-blur-sm rounded-2xl p-8 border border-white/20">
                <div className="flex items-center gap-4 mb-6">
                  <div className="w-12 h-12 bg-white rounded-xl flex items-center justify-center">
                    <MessageSquare className="h-6 w-6 text-emerald-600" />
                  </div>
                  <div>
                    <h4 className="text-white font-bold text-lg">Live Chat</h4>
                    <p className="text-emerald-100">Available 24/7 for urgent matters</p>
                  </div>
                </div>
                <button
                  className="text-white font-semibold hover:text-emerald-200 transition-colors duration-300"
                  onClick={() => alert('Live chat feature coming soon!')}
                >
                  Start Live Chat →
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <div className="max-w-4xl mx-auto">
            <div className="inline-flex items-center gap-2 bg-emerald-100 text-emerald-700 px-4 py-2 rounded-full text-sm font-semibold mb-8">
              <Heart className="h-4 w-4" />
              Ready to Get Started?
            </div>
            <h2 className="text-4xl md:text-5xl font-bold mb-8 text-gray-900">
              Ready to Modernize Your <span className="text-emerald-600">Healthcare Operations?</span>
            </h2>
            <p className="text-xl mb-12 text-gray-600 leading-relaxed">
              Join thousands of healthcare professionals who trust MediCore for their daily operations and patient care management.
            </p>

            <div className="flex flex-col sm:flex-row gap-6 justify-center">
              <button
                onClick={handleSmartNavigation}
                disabled={isLoading || !bootstrapped}
                className="bg-emerald-600 text-white px-10 py-4 rounded-2xl font-bold hover:bg-emerald-700 hover:shadow-xl hover:scale-105 transition-all duration-300 flex items-center justify-center gap-3 disabled:opacity-70"
              >
                {!bootstrapped ? (
                  <>
                    <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-white"></div>
                    <span>Loading...</span>
                  </>
                ) : (
                  <>
                    <CheckCircle className="h-6 w-6" />
                    <span className="text-lg">{user && accessToken ? 'Go to Dashboard' : 'Start Free Trial'}</span>
                    <ArrowRight className="h-5 w-5" />
                  </>
                )}
              </button>

              <button
                onClick={handleSmartNavigation}
                disabled={isLoading || !bootstrapped}
                className="border-2 border-emerald-600 text-emerald-600 px-10 py-4 rounded-2xl font-bold hover:bg-emerald-600 hover:text-white hover:shadow-xl hover:scale-105 transition-all duration-300 flex items-center justify-center gap-3 disabled:opacity-70"
              >
                {!bootstrapped ? (
                  <>
                    <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-current"></div>
                    <span>Loading...</span>
                  </>
                ) : (
                  <>
                    <Calendar className="h-6 w-6" />
                    <span className="text-lg">{user && accessToken ? 'Access Dashboard' : 'Schedule Demo'}</span>
                    <Zap className="h-5 w-5" />
                  </>
                )}
              </button>
            </div>

            <div className="flex items-center justify-center gap-8 mt-12 text-gray-500">
              <div className="flex items-center gap-2">
                <Shield className="h-5 w-5 text-emerald-600" />
                <span className="font-semibold">HIPAA Compliant</span>
              </div>
              <div className="flex items-center gap-2">
                <Lock className="h-5 w-5 text-emerald-600" />
                <span className="font-semibold">SOC 2 Certified</span>
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle className="h-5 w-5 text-emerald-600" />
                <span className="font-semibold">No Setup Fees</span>
              </div>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
};

export default PublicMainContent;