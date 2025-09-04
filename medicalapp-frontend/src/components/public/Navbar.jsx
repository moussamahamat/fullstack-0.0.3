import { useState, useEffect, useRef } from 'react';
import { NavLink, useNavigate, useLocation } from 'react-router-dom';
import { useDispatch, useSelector } from "react-redux";
import { logout } from "../../store/slices/authSlice";
import { Hospital, Menu, X, LogIn, User, Settings, LogOut, HelpCircle } from 'lucide-react';
import { useLogoutMutation } from "../../store/slices/authApi";

// Utility function to sanitize user input
const sanitizeInput = (input) => {
  if (typeof input !== 'string') return '';
  return input.replace(/</g, '&lt;').replace(/>/g, '&gt;');
};

// Security logging
const logSecurityEvent = (event, details = {}) => {
  const timestamp = new Date().toISOString();
  const logData = {
    timestamp,
    event,
    details: {
      ...details,
      sessionId: sessionStorage.getItem('sessionId') || 'unknown',
    },
    userAgent: navigator.userAgent,
    url: window.location.href,
  };
  console.log('Security Event:', logData);
};

// Enhanced click outside hook with security checks
const useClickOutside = (ref, callback) => {
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (!event.isTrusted) return;
      if (!document.contains(event.target)) return;
      if (ref.current && !ref.current.contains(event.target)) {
        callback();
      }
    };

    document.addEventListener('mousedown', handleClickOutside, { capture: true });
    return () => document.removeEventListener('mousedown', handleClickOutside, { capture: true });
  }, [ref, callback]);
};

const Navbar = ({ handleStartDemo }) => {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);
  const [isUserDropdownOpen, setIsUserDropdownOpen] = useState(false);
  const [activeSection, setActiveSection] = useState('home');

  const dispatch = useDispatch();
  const navigate = useNavigate();
  const location = useLocation();
  const userDropdownRef = useRef(null);
  const [logoutMutation] = useLogoutMutation();

  const authState = useSelector((state) => state.auth);
  const user = authState && typeof authState === 'object' ? authState.user : null;
  const refreshToken = authState && typeof authState === 'object' ? authState.refreshToken : null;
  const isAuthenticated = !!(authState && (authState.isAuthenticated || authState.user));
  const userRole = user && typeof user === 'object' ? (user.role || user.user_type) : undefined; // Check both role and user_type
  const first = user && typeof user === 'object' && user.first_name ? String(user.first_name) : '';
  const last = user && typeof user === 'object' && user.last_name ? String(user.last_name) : '';
  const fullName = `${first} ${last}`.trim();
  const email = user && typeof user === 'object' && user.email ? String(user.email) : "";

  useClickOutside(userDropdownRef, () => {
    if (isUserDropdownOpen) setIsUserDropdownOpen(false);
  });

  const handleNavLinkClick = (e) => {
    if (e && !e.isTrusted) return;
    setIsMenuOpen(false);
  };

  const handleSignOut = async () => {
    try {
      // Call mutation without args; it handles tokens internally
      await logoutMutation().unwrap();
      logSecurityEvent('LOGOUT_SUCCESS', { email });
    } catch (error) {
      // Silently handle logout errors - user should still be logged out locally
      console.log('Logout API error (continuing with local logout):', error);
      logSecurityEvent('LOGOUT_FAILED', { email, error: error?.data || error?.message });
    } finally {
      // Always clear client state and navigate away
      dispatch(logout());
      navigate("/landing", { replace: true });
      setIsUserDropdownOpen(false);
      setIsMenuOpen(false);
    }
  };

  const smoothScrollTo = (elementId) => {
    const validIds = ['home', 'features', 'services', 'contact'];
    if (!validIds.includes(elementId)) return;

    const element = document.getElementById(elementId);
    if (element) {
      const navbarHeight = 80;
      const elementTop = element.getBoundingClientRect().top + window.pageYOffset;
      const documentHeight = document.documentElement.scrollHeight;
      const windowHeight = window.innerHeight;
      const maxScrollTop = documentHeight - windowHeight;

      let scrollTop = elementTop - navbarHeight;
      if (scrollTop > maxScrollTop) scrollTop = maxScrollTop;

      window.scrollTo({ top: scrollTop, behavior: 'smooth' });
    }
    handleNavLinkClick();
  };

  const navLinks = [
    { id: 'home', label: 'Home', isRoute: false },
    { id: 'features', label: 'Features', isRoute: false },
    { id: 'services', label: 'Services', isRoute: false },
    { id: 'contact', label: 'Contact', isRoute: false }
  ];

const navigateTo = (path) => {
  try {
    // Close any open menus
    setIsUserDropdownOpen(false);
    setIsMenuOpen(false);

    // Check if the route requires authentication
    const protectedRoutes = ['/profile', '/settings', '/support'];
    const requiresAuth = protectedRoutes.some(route => path.startsWith(route));

    if (requiresAuth && !isAuthenticated) {
      // Save the intended path for after login
      navigate('/signin', { 
        state: { from: path },
        replace: true 
      });
      return;
    }

    // If authenticated or public route, navigate directly
    navigate(path);
  } catch (error) {
    console.error('Navigation error:', error);
    logSecurityEvent('NAVIGATION_ERROR', { 
      path, 
      email: user?.email,
      error: error.message 
    });
  }
};

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 0);
      const sections = ['home', 'features', 'services', 'contact'];
      const navbarHeight = 80;

      for (let i = sections.length - 1; i >= 0; i--) {
        const section = document.getElementById(sections[i]);
        if (section) {
          const rect = section.getBoundingClientRect();
          const sectionTop = rect.top + window.pageYOffset;
          const sectionBottom = sectionTop + section.offsetHeight;
          const scrollPosition = window.pageYOffset + navbarHeight + 100;

          if (scrollPosition >= sectionTop && scrollPosition < sectionBottom) {
            setActiveSection(sections[i]);
            break;
          }
        }
      }
    };

    handleScroll();
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  return (
    <nav className={`fixed top-0 w-full z-50 transition-all duration-300 ${
      isScrolled ? 'bg-white/95 backdrop-blur-lg shadow-lg' : 'bg-white/90 backdrop-blur-md'
    }`}>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-20 text-sm">
          <div className="flex items-center space-x-2">
            <Hospital className="h-8 w-8 text-emerald-600" />
            <span className="text-2xl font-bold text-emerald-800">MediCore</span>
          </div>

          <div className="hidden md:flex items-center space-x-8 text-sm">
            <div className="flex items-center space-x-6">
              {navLinks.map((link) => (
                <button
                  key={link.id}
                  onClick={() => smoothScrollTo(link.id)}
                  className={`font-normal transition-colors duration-200 relative group ${
                    activeSection === link.id ? 'text-emerald-600' : 'text-gray-700 hover:text-emerald-600'
                  }`}
                  style={{ textDecoration: 'none' }}
                >
                  {link.label}
                  <span className={`absolute -bottom-1 left-0 h-0.5 bg-emerald-600 transition-all duration-200 ${
                    activeSection === link.id ? 'w-full' : 'w-0 group-hover:w-full'
                  }`}></span>
                </button>
              ))}
              {isAuthenticated && (
                <NavLink
                  to="/dashboard"
                  className="font-normal text-emerald-600 hover:text-emerald-700 transition-colors duration-200 relative group"
                  style={{ textDecoration: 'none' }}
                >
                  My Dashboard
                  <span className="absolute -bottom-1 left-0 h-0.5 bg-emerald-600 w-0 group-hover:w-full transition-all duration-200"></span>
                </NavLink>
              )}
            </div>

            <div className="flex items-center space-x-3 text-sm">
              {isAuthenticated ? (
                <div className="relative" ref={userDropdownRef}>
                  <button
                    onClick={() => setIsUserDropdownOpen(!isUserDropdownOpen)}
                    className="flex items-center space-x-2 text-gray-700 hover:text-emerald-600 font-normal transition-colors duration-200 relative group"
                    aria-expanded={isUserDropdownOpen}
                    aria-haspopup="true"
                  >
                    <div className="w-8 h-8 bg-emerald-600 rounded-full flex items-center justify-center text-white text-sm font-semibold capitalize">
                      {fullName ? sanitizeInput(fullName.charAt(0).toUpperCase()) : 'U'}
                    </div>
                    {fullName && <span className="hidden sm:block capitalize">{sanitizeInput(fullName)}</span>}
                    <svg className="w-4 h-4 ml-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7" />
                    </svg>
                    <span className="absolute -bottom-1 left-0 w-0 h-0.5 bg-emerald-600 transition-all duration-200 group-hover:w-full"></span>
                  </button>

                  {isUserDropdownOpen && (
                    <div className="absolute right-0 mt-2 w-56 sm:w-64 bg-white rounded-lg shadow-xl border border-gray-200 py-2 z-[60] max-w-[calc(100vw-2rem)]">
                      <div className="px-4 py-3 border-b border-gray-100">
                        {fullName && <p className="text-sm font-medium text-gray-900 truncate capitalize">{sanitizeInput(fullName)}</p>}
                        {email && <p className="text-xs sm:text-sm text-gray-600 truncate">{email}</p>}
                      </div>
                      <div className="py-1">
                        <button
                          onClick={() => { navigateTo('/profile'); }}
                          className="flex items-center w-full px-4 py-2 text-gray-700 hover:text-emerald-600 transition-colors duration-200 relative group"
                        >
                          <User className="w-4 h-4 mr-3 flex-shrink-0" />
                          <span>Edit Profile</span>
                        </button>
                        <button
                          onClick={() => { navigateTo('/settings'); }}
                          className="flex items-center w-full px-4 py-2 text-gray-700 hover:text-emerald-600 transition-colors duration-200 relative group"
                        >
                          <Settings className="w-4 h-4 mr-3 flex-shrink-0" />
                          <span>Account Settings</span>
                        </button>
                        <button
                          onClick={() => { navigateTo('/support'); }}
                          className="flex items-center w-full px-4 py-2 text-gray-700 hover:text-emerald-600 transition-colors duration-200 relative group"
                        >
                          <HelpCircle className="w-4 h-4 mr-3 flex-shrink-0" />
                          <span>Support</span>
                        </button>
                        <div className="border-t border-gray-100 my-1"></div>
                        <button
                          onClick={handleSignOut}
                          className="flex items-center w-full px-4 py-2 text-red-600 hover:bg-red-50 transition-colors duration-200 relative group"
                        >
                          <LogOut className="w-4 h-4 mr-3 flex-shrink-0" />
                          <span>Sign Out</span>
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <NavLink
                  to="/signin"
                  className="flex items-center space-x-1 text-sm text-gray-700 hover:text-emerald-600 font-normal transition-colors duration-200 px-3 py-2 rounded-lg hover:bg-emerald-50"
                  style={{ textDecoration: 'none' }}
                >
                  <LogIn className="h-4 w-4" />
                  <span>Sign In</span>
                </NavLink>
              )}
            </div>
          </div>

          <button
            className="md:hidden text-gray-700 p-2"
            onClick={() => setIsMenuOpen(!isMenuOpen)}
            aria-label="Toggle menu"
            aria-expanded={isMenuOpen}
          >
            {isMenuOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
          </button>
        </div>
      </div>

      {isMenuOpen && (
        <div className="md:hidden bg-white/95 backdrop-blur-lg border-t border-gray-200 text-sm">
          <div className="px-2 pt-2 pb-3 space-y-1">
            {navLinks.map((link) => (
              <button
                key={link.id}
                onClick={() => smoothScrollTo(link.id)}
                className={`w-full text-left block px-3 py-2 rounded-md font-normal ${
                  activeSection === link.id ? 'text-emerald-600 bg-emerald-50' : 'text-gray-700 hover:text-emerald-600 hover:bg-emerald-50'
                }`}
              >
                {link.label}
              </button>
            ))}

            <div className="border-t border-gray-200 my-2"></div>

            {isAuthenticated ? (
              <>
                <div className="px-3 py-3 text-sm border-b border-gray-200 mb-2">
                  <div className="flex items-center space-x-3">
                    <div className="w-10 h-10 bg-emerald-600 rounded-full flex items-center justify-center text-white text-sm font-semibold flex-shrink-0 capitalize">
                      {fullName ? sanitizeInput(fullName.charAt(0).toUpperCase()) : 'U'}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-gray-900 truncate capitalize">{sanitizeInput(fullName)}</p>
                      <p className="text-gray-600 truncate text-xs">{email}</p>
                    </div>
                  </div>
                </div>


                <button 
                  onClick={(e) => { 
                    if (e.isTrusted) {
                      navigateTo('/profile'); 
                      handleNavLinkClick(e); 
                    }
                  }} 
                  className="w-full text-left px-3 py-2 text-gray-700 hover:text-emerald-600 hover:bg-emerald-50 rounded-md flex items-center space-x-2 font-normal"
                >
                  <User className="h-4 w-4 flex-shrink-0" />
                  <span>Edit Profile</span>
                </button>

                <button 
                  onClick={(e) => { 
                    if (e.isTrusted) {
                      navigateTo('/settings'); 
                      handleNavLinkClick(e); 
                    }
                  }} 
                  className="w-full text-left px-3 py-2 text-gray-700 hover:text-emerald-600 hover:bg-emerald-50 rounded-md flex items-center space-x-2 font-normal"
                >
                  <Settings className="h-4 w-4 flex-shrink-0" />
                  <span>Account Settings</span>
                </button>

                <button 
                  onClick={(e) => { 
                    if (e.isTrusted) {
                      navigateTo('/support'); 
                      handleNavLinkClick(e); 
                    }
                  }} 
                  className="w-full text-left px-3 py-2 text-gray-700 hover:text-emerald-600 hover:bg-emerald-50 rounded-md flex items-center space-x-2 font-normal"
                >
                  <HelpCircle className="h-4 w-4 flex-shrink-0" />
                  <span>Support</span>
                </button>

                <button 
                  onClick={(e) => { 
                    if (e.isTrusted) {
                      handleSignOut(); 
                      handleNavLinkClick(e); 
                    }
                  }} 
                  className="w-full text-left px-3 py-2 text-red-600 hover:bg-red-50 rounded-md flex items-center space-x-2 font-normal"
                >
                  <LogOut className="h-4 w-4 flex-shrink-0" />
                  <span>Sign Out</span>
                </button>
              </>
            ) : (
              <NavLink
                to="/signin"
                className="w-full text-left px-3 py-2 text-gray-700 hover:text-emerald-600 hover:bg-emerald-50 rounded-md flex items-center space-x-2 font-normal"
                onClick={handleNavLinkClick}
              >
                <LogIn className="h-4 w-4" />
                <span>Sign In</span>
              </NavLink>
            )}
          </div>
        </div>
      )}
    </nav>
  );
};

export default Navbar;