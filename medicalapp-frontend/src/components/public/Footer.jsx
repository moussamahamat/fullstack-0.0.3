import { Hospital } from 'lucide-react';

const Footer = () => {
  return (
    <footer className="bg-gray-900 text-white py-16 mt-4">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8 mb-8">
          {/* Company Info */}
          <div>
            <div className="flex items-center space-x-2 mb-4">
              <Hospital className="h-8 w-8 text-emerald-500" />
              <span className="text-2xl font-bold">MediCore</span>
            </div>
            <p className="text-gray-400 leading-relaxed">
              Revolutionizing healthcare management with cutting-edge technology and compassionate care.
            </p>
          </div>

          {/* Solutions Links */}
          <div>
            <h3 className="text-lg font-semibold mb-4">Solutions</h3>
            <div className="space-y-2">
              <a href="#" className="block text-gray-400 hover:text-white transition-colors duration-200">
                Hospital Management
              </a>
              <a href="#" className="block text-gray-400 hover:text-white transition-colors duration-200">
                Appointment Booking
              </a>
              <a href="#" className="block text-gray-400 hover:text-white transition-colors duration-200">
                Staff Management
              </a>
              <a href="#" className="block text-gray-400 hover:text-white transition-colors duration-200">
                Patient Records
              </a>
              <a href="#" className="block text-gray-400 hover:text-white transition-colors duration-200">
                Billing & Insurance
              </a>
            </div>
          </div>

          {/* Resources Links */}
          <div>
            <h3 className="text-lg font-semibold mb-4">Resources</h3>
            <div className="space-y-2">
              <a href="#" className="block text-gray-400 hover:text-white transition-colors duration-200">
                Documentation
              </a>
              <a href="#" className="block text-gray-400 hover:text-white transition-colors duration-200">
                API Reference
              </a>
              <a href="#" className="block text-gray-400 hover:text-white transition-colors duration-200">
                Case Studies
              </a>
              <a href="#" className="block text-gray-400 hover:text-white transition-colors duration-200">
                Best Practices
              </a>
              <a href="#" className="block text-gray-400 hover:text-white transition-colors duration-200">
                Training
              </a>
            </div>
          </div>

          {/* Support Links */}
          <div>
            <h3 className="text-lg font-semibold mb-4">Support</h3>
            <div className="space-y-2">
              <a href="#" className="block text-gray-400 hover:text-white transition-colors duration-200">
                Help Center
              </a>
              <a href="#" className="block text-gray-400 hover:text-white transition-colors duration-200">
                Contact Us
              </a>
              <a href="#" className="block text-gray-400 hover:text-white transition-colors duration-200">
                System Status
              </a>
              <a href="#" className="block text-gray-400 hover:text-white transition-colors duration-200">
                Community
              </a>
              <a href="#" className="block text-gray-400 hover:text-white transition-colors duration-200">
                24/7 Support
              </a>
            </div>
          </div>
        </div>

        <div className="border-t border-gray-800 pt-8 text-center text-gray-400">
          <p>
            &copy; 2025 MediCore. All rights reserved. |{' '}
            <a href="#" className="hover:text-white transition-colors duration-200">
              Privacy Policy
            </a>{' '}
            |{' '}
            <a href="#" className="hover:text-white transition-colors duration-200">
              Terms of Service
            </a>
          </p>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
