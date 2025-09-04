
import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { selectUser } from '../store/selectors/authSelectors';
import { logout } from '../store/slices/authSlice';
import {
  Calendar,
  Users,
  FileText,
  Package,
  CreditCard,
  BarChart3,
  Hospital,
  Settings,
  GraduationCap,
  Cloud,
  Shield,
  Phone,
  Menu,
  X,
  ArrowRight,
  Play,
  CheckCircle,
  Star,
  Quote,
  Award,
  Clock,
  Heart,
  Activity,
  Stethoscope,
  User,
  UserCheck,
  Building,
  MapPin,
  Mail,
  ChevronRight
} from 'lucide-react';

const HospitalLandingPage = () => {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [loadingText, setLoadingText] = useState('');
  const [activeTestimonial, setActiveTestimonial] = useState(0);

  const navigate = useNavigate();
  const dispatch = useDispatch();
  const user = useSelector(selectUser);

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 50);
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // Testimonial carousel effect
  useEffect(() => {
    const interval = setInterval(() => {
      setActiveTestimonial((prev) => (prev + 1) % testimonials.length);
    }, 5000);
    return () => clearInterval(interval);
  }, []);

  const handleBookingAction = () => {
    if (user) {
      // Authenticated: always go to unified dashboard
      navigate('/dashboard');
    } else {
      // Not authenticated: go to booking/demo page (kept as-is)
      navigate('/booking');
    }
  };

  const handleSignOut = () => {
    dispatch(logout());
    navigate('/landing');
  };

  const handleAuthAction = (action) => {
    if (user) {
      // User is already authenticated
      handleBookingAction();
    } else {
      // Redirect to appropriate auth page
      if (action === 'signin') {
        navigate('/signin');
      } else {
        navigate('/signup');
      }
    }
  };

  const handleStartDemo = async () => {
    if (user) {
      handleBookingAction();
      return;
    }

    setIsLoading(true);
    setLoadingText('Preparing demo experience...');

    await new Promise(resolve => setTimeout(resolve, 1500));
    setLoadingText('Setting up dashboard...');

    await new Promise(resolve => setTimeout(resolve, 1500));
    setLoadingText('Almost ready...');

    await new Promise(resolve => setTimeout(resolve, 1000));

    // Navigate to signup with demo intent
    navigate('/signup', { state: { isDemoMode: true } });
    setIsLoading(false);
    setLoadingText('');
  };

  const features = [
    {
      icon: Calendar,
      title: 'Smart Appointment System',
      description: 'AI-powered scheduling with automated reminders, conflict resolution, and multi-channel booking options.',
      highlight: 'AI-Powered'
    },
    {
      icon: Users,
      title: 'Complete Staff Management',
      description: 'Comprehensive HR solution with shift scheduling, performance tracking, and automated payroll.',
      highlight: 'All-in-One'
    },
    {
      icon: FileText,
      title: 'Secure Patient Records',
      description: 'HIPAA-compliant electronic health records with advanced search and real-time collaboration.',
      highlight: 'HIPAA Compliant'
    },
    {
      icon: Package,
      title: 'Smart Inventory Control',
      description: 'Automated tracking, medication management, expiry alerts, and supplier integration.',
      highlight: 'Automated'
    },
    {
      icon: CreditCard,
      title: 'Streamlined Billing',
      description: 'Insurance claim automation, payment tracking, and comprehensive financial reporting.',
      highlight: 'Automated Claims'
    },
    {
      icon: BarChart3,
      title: 'Advanced Analytics',
      description: 'Real-time dashboards, predictive analytics, and KPI tracking for optimal operations.',
      highlight: 'Predictive AI'
    }
  ];

  const services = [
    { icon: Hospital, title: 'Digital Transformation', description: 'Complete modernization of healthcare facilities with cutting-edge technology' },
    { icon: Settings, title: 'System Integration', description: 'Seamless integration with existing medical equipment and third-party systems' },
    { icon: GraduationCap, title: 'Professional Training', description: 'Comprehensive training programs ensuring smooth technology adoption' },
    { icon: Cloud, title: 'Cloud Infrastructure', description: 'Secure cloud hosting with 99.9% uptime and automated disaster recovery' },
    { icon: Shield, title: 'Security & Compliance', description: 'Enterprise-grade security with HIPAA compliance and regular audits' },
    { icon: Phone, title: '24/7 Expert Support', description: 'Round-the-clock technical support from healthcare technology specialists' }
  ];

  const testimonials = [
    {
      name: 'Dr. Sarah Mitchell',
      role: 'Chief Medical Officer',
      hospital: 'Metro General Hospital',
      content: 'MediCore transformed our operations completely. Patient satisfaction increased by 40% and our staff efficiency improved dramatically.',
      rating: 5,
      avatar: '/api/placeholder/60/60'
    },
    {
      name: 'Michael Chen',
      role: 'Hospital Administrator',
      hospital: 'City Medical Center',
      content: 'The integration was seamless and the support team is exceptional. Our billing accuracy improved by 95% in just 3 months.',
      rating: 5,
      avatar: '/api/placeholder/60/60'
    },
    {
      name: 'Dr. Emily Rodriguez',
      role: 'Department Head',
      hospital: 'Regional Health System',
      content: 'Finally, a system that understands healthcare workflows. Our patient care quality has never been better.',
      rating: 5,
      avatar: '/api/placeholder/60/60'
    }
  ];

  const stats = [
    { number: '500+', label: 'Healthcare Facilities', icon: Building },
    { number: '1M+', label: 'Patients Served', icon: Heart },
    { number: '99.9%', label: 'System Uptime', icon: Activity },
    { number: '24/7', label: 'Expert Support', icon: Clock }
  ];

  const FloatingCard = ({ title, description, delay = 0 }) => (
    <div
      className={`bg-white/20 backdrop-blur-lg rounded-2xl p-6 mb-4 border border-white/30 transform transition-all duration-1000 hover:scale-105`}
      style={{ 
        animation: `float 6s ease-in-out infinite`,
        animationDelay: `${delay}s`
      }}
    >
      <h4 className="text-white font-semibold mb-2">{title}</h4>
      <p className="text-white/80 text-sm">{description}</p>
    </div>
  );

  return (
    <div className="min-h-screen bg-gradient-to-br from-green-50 via-emerald-50 to-teal-50">
      {/* Add floating animation keyframes */}
      <style>{`
        @keyframes float {
          0%, 100% { transform: translateY(0px); }
          50% { transform: translateY(-20px); }
        }
        @keyframes pulse-gentle {
          0%, 100% { opacity: 0.8; }
          50% { opacity: 0.4; }
        }
      `}</style>

      {/* Enhanced Navigation */}
      <nav className={`fixed top-0 w-full z-50 transition-all duration-300 ${
        isScrolled ? 'bg-white/95 backdrop-blur-xl shadow-xl border-b border-emerald-100' : 'bg-white/90 backdrop-blur-md'
      }`}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-20">
            <div className="flex items-center space-x-3">
              <div className="relative">
                <Hospital className="h-10 w-10 text-emerald-600" />
                <div className="absolute -top-1 -right-1 w-4 h-4 bg-green-400 rounded-full animate-pulse"></div>
              </div>
              <div>
                <span className="text-3xl font-bold bg-gradient-to-r from-emerald-600 to-green-600 bg-clip-text text-transparent">
                  MediCore
                </span>
                <p className="text-xs text-gray-500 font-medium">Healthcare Excellence</p>
              </div>
            </div>

            <div className="hidden md:flex items-center space-x-8">
              <a href="#home" className="text-gray-700 hover:text-emerald-600 font-medium transition-all duration-200 hover:scale-105">Home</a>
              <a href="#features" className="text-gray-700 hover:text-emerald-600 font-medium transition-all duration-200 hover:scale-105">Features</a>
              <a href="#services" className="text-gray-700 hover:text-emerald-600 font-medium transition-all duration-200 hover:scale-105">Services</a>
              <a href="#testimonials" className="text-gray-700 hover:text-emerald-600 font-medium transition-all duration-200 hover:scale-105">Reviews</a>
              <a href="#contact" className="text-gray-700 hover:text-emerald-600 font-medium transition-all duration-200 hover:scale-105">Contact</a>
              
              {user ? (
                <div className="flex items-center space-x-3">
                  <span className="text-sm text-gray-600">Welcome, {user.first_name}</span>
                  <button
                    onClick={handleBookingAction}
                    className="btn-primary flex items-center gap-2"
                  >
                    <Activity className="h-4 w-4" />
                    Dashboard
                  </button>
                  <button
                    onClick={handleSignOut}
                    className="px-5 py-3 rounded-full font-semibold border border-gray-300 text-gray-700 hover:bg-gray-100 transition-colors"
                  >
                    Sign Out
                  </button>
                </div>
              ) : (
                <div className="flex items-center space-x-3">
                  <button
                    onClick={() => handleAuthAction('signin')}
                    className="text-emerald-600 hover:text-emerald-700 font-medium transition-colors duration-200"
                  >
                    Sign In
                  </button>
                  <button
                    onClick={handleStartDemo}
                    disabled={isLoading}
                    className="btn-primary flex items-center gap-2 disabled:opacity-70"
                  >
                    {isLoading ? (
                      <>
                        <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                        {loadingText}
                      </>
                    ) : (
                      <>
                        <Star className="h-4 w-4" />
                        Start Free Trial
                      </>
                    )}
                  </button>
                </div>
              )}
            </div>

            <button
              className="md:hidden p-2 rounded-lg hover:bg-gray-100 transition-colors"
              onClick={() => setIsMenuOpen(!isMenuOpen)}
            >
              {isMenuOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
            </button>
          </div>
        </div>

        {/* Enhanced Mobile Menu */}
        {isMenuOpen && (
          <div className="md:hidden bg-white/95 backdrop-blur-lg border-t shadow-xl">
            <div className="px-4 pt-4 pb-6 space-y-3">
              <a href="#home" className="block px-4 py-3 text-gray-700 hover:text-emerald-600 hover:bg-emerald-50 rounded-lg transition-all">Home</a>
              <a href="#features" className="block px-4 py-3 text-gray-700 hover:text-emerald-600 hover:bg-emerald-50 rounded-lg transition-all">Features</a>
              <a href="#services" className="block px-4 py-3 text-gray-700 hover:text-emerald-600 hover:bg-emerald-50 rounded-lg transition-all">Services</a>
              <a href="#testimonials" className="block px-4 py-3 text-gray-700 hover:text-emerald-600 hover:bg-emerald-50 rounded-lg transition-all">Reviews</a>
              <a href="#contact" className="block px-4 py-3 text-gray-700 hover:text-emerald-600 hover:bg-emerald-50 rounded-lg transition-all">Contact</a>
              
              {user ? (
                <>
                  <button
                    onClick={handleBookingAction}
                    className="btn-primary w-full text-left"
                  >
                    Go to Dashboard
                  </button>
                  <button
                    onClick={handleSignOut}
                    className="w-full text-left px-4 py-3 mt-2 border border-gray-300 rounded-lg font-medium text-gray-700 hover:bg-gray-50"
                  >
                    Sign Out
                  </button>
                </>
              ) : (
                <div className="space-y-2">
                  <button
                    onClick={() => handleAuthAction('signin')}
                    className="w-full text-left px-4 py-3 text-emerald-600 hover:bg-emerald-50 rounded-lg font-medium transition-all"
                  >
                    Sign In
                  </button>
                  <button
                    onClick={handleStartDemo}
                    disabled={isLoading}
                    className="btn-primary w-full text-left disabled:opacity-70"
                  >
                    {isLoading ? loadingText : 'Start Free Trial'}
                  </button>
                </div>
              )}
            </div>
          </div>
        )}
      </nav>

      {/* Enhanced Hero Section */}
      <section id="home" className="min-h-screen flex items-center pt-20 bg-gradient-to-br from-emerald-600 via-green-600 to-teal-700 relative overflow-hidden">
        {/* Enhanced Background Elements */}
        <div className="absolute inset-0 overflow-hidden">
          <div className="absolute -top-40 -right-40 w-96 h-96 bg-white/10 rounded-full blur-3xl" style={{ animation: 'pulse-gentle 4s ease-in-out infinite' }}></div>
          <div className="absolute -bottom-40 -left-40 w-[500px] h-[500px] bg-white/5 rounded-full blur-3xl" style={{ animation: 'pulse-gentle 6s ease-in-out infinite', animationDelay: '2s' }}></div>
          <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-80 h-80 bg-white/5 rounded-full blur-2xl animate-ping" style={{ animationDuration: '8s' }}></div>
          {/* Medical icons floating */}
          <div className="absolute top-1/4 left-1/4 text-white/20" style={{ animation: 'float 4s ease-in-out infinite' }}>
            <Stethoscope className="h-8 w-8" />
          </div>
          <div className="absolute top-3/4 right-1/4 text-white/20" style={{ animation: 'float 5s ease-in-out infinite', animationDelay: '1s' }}>
            <Heart className="h-6 w-6" />
          </div>
        </div>

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-16 items-center">
            <div className="text-white">
              <div className="mb-6">
                <span className="inline-flex items-center px-4 py-2 rounded-full text-sm font-medium bg-white/20 backdrop-blur-lg border border-white/30 mb-6">
                  <Award className="h-4 w-4 mr-2" />
                  #1 Healthcare Management Platform
                </span>
              </div>
              
              <h1 className="text-5xl md:text-7xl font-bold mb-6 leading-tight">
                Transform
                <span className="block text-transparent bg-clip-text bg-gradient-to-r from-green-200 via-emerald-200 to-teal-200">
                  Healthcare
                </span>
                <span className="block text-4xl md:text-5xl text-green-100">
                  Operations
                </span>
              </h1>
              
              <p className="text-xl md:text-2xl mb-8 text-green-100 leading-relaxed max-w-2xl">
                Empower your healthcare facility with our comprehensive, AI-driven platform.
                Streamline appointments, manage staff, secure patient data, and optimize resources.
              </p>
              
              <div className="flex flex-col sm:flex-row gap-4 mb-8">
                <button
                  onClick={handleStartDemo}
                  disabled={isLoading}
                  className="group bg-white text-emerald-600 px-8 py-4 rounded-xl font-bold text-lg hover:bg-green-50 transform transition-all duration-200 hover:scale-105 shadow-2xl hover:shadow-3xl flex items-center justify-center gap-3 disabled:opacity-70 min-w-[200px]"
                >
                  {isLoading ? (
                    <>
                      <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-emerald-600"></div>
                      <span className="text-sm">{loadingText}</span>
                    </>
                  ) : (
                    <>
                      <CheckCircle className="h-5 w-5 group-hover:scale-110 transition-transform" />
                      {user ? 'Access Dashboard' : 'Start Free Trial'}
                      <ArrowRight className="h-5 w-5 group-hover:translate-x-1 transition-transform" />
                    </>
                  )}
                </button>
                
                <button
                  onClick={handleBookingAction}
                  className="group border-2 border-white text-white px-8 py-4 rounded-xl font-bold text-lg hover:bg-white hover:text-emerald-600 transform transition-all duration-200 hover:scale-105 flex items-center justify-center gap-3"
                >
                  <Calendar className="h-5 w-5 group-hover:scale-110 transition-transform" />
                  {user ? 'Book Appointment' : 'Schedule Demo'}
                  <Play className="h-4 w-4 group-hover:translate-x-1 transition-transform" />
                </button>
              </div>

              <div className="flex items-center gap-6 text-emerald-200 text-sm">
                <div className="flex items-center gap-2">
                  <Shield className="h-4 w-4" />
                  HIPAA Compliant
                </div>
                <div className="flex items-center gap-2">
                  <Award className="h-4 w-4" />
                  SOC 2 Certified
                </div>
                <div className="flex items-center gap-2">
                  <Clock className="h-4 w-4" />
                  No Setup Fees
                </div>
              </div>
            </div>

            <div className="relative lg:pl-8">
              <FloatingCard
                title="📊 Real-time Analytics Dashboard"
                description="Monitor hospital performance with AI insights"
                delay={0}
              />
              <FloatingCard
                title="👥 Integrated Staff Management"
                description="Efficient workforce coordination and scheduling"
                delay={1}
              />
              <FloatingCard
                title="📱 Mobile-First Experience"
                description="Access anywhere, anytime on any device"
                delay={2}
              />
              <FloatingCard
                title="🔒 Enterprise Security"
                description="Bank-level encryption and compliance"
                delay={3}
              />
            </div>
          </div>
        </div>
      </section>

      {/* Stats Section */}
      <section className="py-16 bg-white border-b border-gray-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
            {stats.map((stat, index) => (
              <div key={index} className="text-center group hover:scale-105 transition-transform duration-300">
                <div className="bg-gradient-to-br from-emerald-500 to-green-500 w-16 h-16 rounded-2xl flex items-center justify-center mx-auto mb-4 group-hover:shadow-xl transition-shadow">
                  <stat.icon className="h-8 w-8 text-white" />
                </div>
                <div className="text-3xl font-bold text-gray-900 mb-2">{stat.number}</div>
                <div className="text-gray-600 font-medium">{stat.label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Enhanced Features Section */}
      <section id="features" className="py-24 bg-gradient-to-br from-gray-50 to-emerald-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-20">
            <span className="inline-flex items-center px-4 py-2 rounded-full text-sm font-medium bg-emerald-100 text-emerald-800 mb-4">
              <Star className="h-4 w-4 mr-2" />
              Comprehensive Solutions
            </span>
            <h2 className="text-5xl font-bold text-gray-900 mb-6">
              Everything Healthcare Needs
            </h2>
            <p className="text-xl text-gray-600 max-w-3xl mx-auto leading-relaxed">
              From patient care to administrative excellence, our platform covers every aspect 
              of modern healthcare management with cutting-edge technology.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {features.map((feature, index) => (
              <div
                key={index}
                className="group bg-white rounded-3xl p-8 shadow-lg hover:shadow-2xl transform transition-all duration-500 hover:-translate-y-4 border border-emerald-100 hover:border-emerald-200 relative overflow-hidden"
              >
                <div className="absolute top-4 right-4">
                  <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-medium bg-emerald-100 text-emerald-800">
                    {feature.highlight}
                  </span>
                </div>
                
                <div className="bg-gradient-to-br from-emerald-500 to-green-500 w-20 h-20 rounded-2xl flex items-center justify-center mb-6 group-hover:scale-110 group-hover:rotate-3 transition-all duration-300">
                  <feature.icon className="h-10 w-10 text-white" />
                </div>
                
                <h3 className="text-2xl font-bold text-gray-900 mb-4 group-hover:text-emerald-600 transition-colors duration-300">
                  {feature.title}
                </h3>
                
                <p className="text-gray-600 leading-relaxed text-lg">
                  {feature.description}
                </p>
                
                <div className="mt-6 opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                  <ChevronRight className="h-5 w-5 text-emerald-600" />
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Enhanced Services Section */}
      <section id="services" className="py-24 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-20">
            <span className="inline-flex items-center px-4 py-2 rounded-full text-sm font-medium bg-blue-100 text-blue-800 mb-4">
              <Settings className="h-4 w-4 mr-2" />
              Professional Services
            </span>
            <h2 className="text-5xl font-bold text-gray-900 mb-6">
              Expert Implementation & Support
            </h2>
            <p className="text-xl text-gray-600 max-w-3xl mx-auto leading-relaxed">
              Our certified healthcare technology experts ensure seamless implementation 
              and ongoing success for your organization.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {services.map((service, index) => (
              <div
                key={index}
                className="group text-center p-8 rounded-3xl bg-gradient-to-br from-gray-50 to-emerald-50 hover:from-emerald-600 hover:to-green-600 transform transition-all duration-500 hover:-translate-y-4 hover:text-white border border-emerald-100 hover:shadow-2xl"
              >
                <div className="bg-white w-24 h-24 rounded-3xl flex items-center justify-center mx-auto mb-6 group-hover:bg-white/20 transition-all duration-300 group-hover:scale-110 group-hover:rotate-6 shadow-lg">
                  <service.icon className="h-12 w-12 text-emerald-600 group-hover:text-white transition-colors duration-300" />
                </div>
                
                <h3 className="text-2xl font-bold mb-4 text-gray-900 group-hover:text-white transition-colors duration-300">
                  {service.title}
                </h3>
                
                <p className="text-gray-600 group-hover:text-green-100 transition-colors duration-300 leading-relaxed text-lg">
                  {service.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* New Testimonials Section */}
      <section id="testimonials" className="py-24 bg-gradient-to-br from-emerald-50 to-green-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <span className="inline-flex items-center px-4 py-2 rounded-full text-sm font-medium bg-yellow-100 text-yellow-800 mb-4">
              <Star className="h-4 w-4 mr-2" />
              Customer Success Stories
            </span>
            <h2 className="text-5xl font-bold text-gray-900 mb-6">
              Trusted by Healthcare Leaders
            </h2>
            <p className="text-xl text-gray-600 max-w-3xl mx-auto">
              See how healthcare facilities worldwide are transforming their operations with MediCore
            </p>
          </div>

          <div className="relative max-w-4xl mx-auto">
            <div className="bg-white rounded-3xl shadow-2xl p-8 md:p-12 border border-emerald-100">
              <div className="flex items-center justify-center mb-8">
                {[...Array(5)].map((_, i) => (
                  <Star key={i} className="h-6 w-6 text-yellow-400 fill-current" />
                ))}
              </div>
              
              <Quote className="h-12 w-12 text-emerald-300 mx-auto mb-6" />
              
              <blockquote className="text-2xl text-gray-700 text-center leading-relaxed mb-8">
                "{testimonials[activeTestimonial].content}"
              </blockquote>
              
              <div className="flex items-center justify-center space-x-4">
                <div className="w-16 h-16 bg-gradient-to-br from-emerald-400 to-green-500 rounded-full flex items-center justify-center">
                  <User className="h-8 w-8 text-white" />
                </div>
                <div className="text-left">
                  <div className="font-bold text-gray-900 text-lg">{testimonials[activeTestimonial].name}</div>
                  <div className="text-emerald-600 font-medium">{testimonials[activeTestimonial].role}</div>
                  <div className="text-gray-500 text-sm">{testimonials[activeTestimonial].hospital}</div>
                </div>
              </div>
            </div>
            
            {/* Testimonial indicators */}
            <div className="flex justify-center space-x-2 mt-8">
              {testimonials.map((_, index) => (
                <button
                  key={index}
                  onClick={() => setActiveTestimonial(index)}
                  className={`w-3 h-3 rounded-full transition-all duration-300 ${
                    index === activeTestimonial ? 'bg-emerald-600 w-8' : 'bg-emerald-200'
                  }`}
                />
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Enhanced CTA Section */}
      <section className="py-24 bg-gradient-to-r from-gray-900 via-emerald-900 to-green-900 text-white relative overflow-hidden">
        <div className="absolute inset-0">
          <div className="absolute top-0 left-1/4 w-64 h-64 bg-emerald-400/20 rounded-full blur-3xl"></div>
          <div className="absolute bottom-0 right-1/4 w-80 h-80 bg-green-400/20 rounded-full blur-3xl"></div>
        </div>
        
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center relative z-10">
          <span className="inline-flex items-center px-4 py-2 rounded-full text-sm font-medium bg-white/20 backdrop-blur-lg border border-white/30 mb-6">
            <CheckCircle className="h-4 w-4 mr-2" />
            Ready to Transform?
          </span>
          
          <h2 className="text-5xl md:text-6xl font-bold mb-6">
            Start Your Healthcare Revolution
          </h2>
          
          <p className="text-xl md:text-2xl mb-12 text-gray-300 max-w-4xl mx-auto leading-relaxed">
            Join thousands of healthcare professionals who trust MediCore for their daily operations.
            Transform patient care, streamline operations, and achieve excellence.
          </p>
          
          <div className="flex flex-col sm:flex-row gap-6 justify-center items-center mb-12">
            <button
              onClick={handleStartDemo}
              disabled={isLoading}
              className="btn-primary group flex items-center justify-center gap-3 disabled:opacity-70 min-w-[280px]"
            >
              {isLoading ? (
                <>
                  <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-white"></div>
                  {loadingText}
                </>
              ) : (
                <>
                  <CheckCircle className="h-6 w-6 group-hover:scale-110 transition-transform" />
                  {user ? 'Access Your Dashboard' : 'Start Free 30-Day Trial'}
                  <ArrowRight className="h-6 w-6 group-hover:translate-x-1 transition-transform" />
                </>
              )}
            </button>
            
            <button
              onClick={handleBookingAction}
              className="group border-2 border-white text-white px-10 py-5 rounded-2xl font-bold text-xl hover:bg-white hover:text-gray-900 transform transition-all duration-200 hover:scale-105 flex items-center gap-3"
            >
              <Calendar className="h-6 w-6 group-hover:scale-110 transition-transform" />
              {user ? 'Book Appointment' : 'Schedule Personal Demo'}
            </button>
          </div>
          
          <div className="flex flex-wrap justify-center items-center gap-8 text-emerald-200">
            <div className="flex items-center gap-2">
              <Shield className="h-5 w-5" />
              <span className="font-medium">HIPAA Compliant</span>
            </div>
            <div className="flex items-center gap-2">
              <Award className="h-5 w-5" />
              <span className="font-medium">SOC 2 Certified</span>
            </div>
            <div className="flex items-center gap-2">
              <Clock className="h-5 w-5" />
              <span className="font-medium">24/7 Support</span>
            </div>
            <div className="flex items-center gap-2">
              <UserCheck className="h-5 w-5" />
              <span className="font-medium">No Setup Fees</span>
            </div>
          </div>
        </div>
      </section>

      {/* Enhanced Footer */}
      <footer id="contact" className="bg-gray-900 text-white py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-12 mb-12">
            <div className="lg:col-span-2">
              <div className="flex items-center space-x-3 mb-6">
                <div className="relative">
                  <Hospital className="h-10 w-10 text-emerald-500" />
                  <div className="absolute -top-1 -right-1 w-4 h-4 bg-green-400 rounded-full animate-pulse"></div>
                </div>
                <div>
                  <span className="text-3xl font-bold">MediCore</span>
                  <p className="text-sm text-gray-400">Healthcare Excellence</p>
                </div>
              </div>
              <p className="text-gray-400 leading-relaxed text-lg mb-6 max-w-md">
                Revolutionizing healthcare management with cutting-edge technology, 
                AI-driven insights, and compassionate care solutions for modern medical facilities.
              </p>
              <div className="flex space-x-4">
                <div className="flex items-center space-x-2 text-emerald-400">
                  <MapPin className="h-5 w-5" />
                  <span className="text-sm">San Francisco, CA</span>
                </div>
                <div className="flex items-center space-x-2 text-emerald-400">
                  <Mail className="h-5 w-5" />
                  <span className="text-sm">hello@medicore.com</span>
                </div>
              </div>
            </div>

            <div>
              <h3 className="text-xl font-semibold mb-6 text-emerald-400">Healthcare Solutions</h3>
              <div className="space-y-3">
                <a href="#" className="block text-gray-400 hover:text-white transition-colors duration-200 hover:translate-x-2 transform">Hospital Management</a>
                <a href="#" className="block text-gray-400 hover:text-white transition-colors duration-200 hover:translate-x-2 transform">Smart Scheduling</a>
                <a href="#" className="block text-gray-400 hover:text-white transition-colors duration-200 hover:translate-x-2 transform">Staff Management</a>
                <a href="#" className="block text-gray-400 hover:text-white transition-colors duration-200 hover:translate-x-2 transform">Patient Records</a>
                <a href="#" className="block text-gray-400 hover:text-white transition-colors duration-200 hover:translate-x-2 transform">Billing & Insurance</a>
                <a href="#" className="block text-gray-400 hover:text-white transition-colors duration-200 hover:translate-x-2 transform">Analytics Dashboard</a>
              </div>
            </div>

            <div>
              <h3 className="text-xl font-semibold mb-6 text-emerald-400">Support & Resources</h3>
              <div className="space-y-3">
                <a href="#" className="block text-gray-400 hover:text-white transition-colors duration-200 hover:translate-x-2 transform">Help Center</a>
                <a href="#" className="block text-gray-400 hover:text-white transition-colors duration-200 hover:translate-x-2 transform">API Documentation</a>
                <a href="#" className="block text-gray-400 hover:text-white transition-colors duration-200 hover:translate-x-2 transform">Case Studies</a>
                <a href="#" className="block text-gray-400 hover:text-white transition-colors duration-200 hover:translate-x-2 transform">Best Practices</a>
                <a href="#" className="block text-gray-400 hover:text-white transition-colors duration-200 hover:translate-x-2 transform">Training Center</a>
                <a href="#" className="block text-gray-400 hover:text-white transition-colors duration-200 hover:translate-x-2 transform">24/7 Support</a>
              </div>
            </div>
          </div>

          <div className="border-t border-gray-800 pt-8">
            <div className="flex flex-col md:flex-row justify-between items-center">
              <div className="text-gray-400 text-sm mb-4 md:mb-0">
                <p>&copy; 2025 MediCore. All rights reserved. | 
                  <a href="#" className="hover:text-white transition-colors ml-1">Privacy Policy</a> | 
                  <a href="#" className="hover:text-white transition-colors ml-1">Terms of Service</a>
                </p>
              </div>
              <div className="flex items-center space-x-6">
                <div className="flex items-center space-x-2">
                  <Shield className="h-4 w-4 text-emerald-400" />
                  <span className="text-sm text-gray-400">SOC 2 Compliant</span>
                </div>
                <div className="flex items-center space-x-2">
                  <Award className="h-4 w-4 text-emerald-400" />
                  <span className="text-sm text-gray-400">HIPAA Certified</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default HospitalLandingPage;
