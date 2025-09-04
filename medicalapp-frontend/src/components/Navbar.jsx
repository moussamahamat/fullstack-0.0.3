import { useDispatch, useSelector } from "react-redux";
import { toggleSidebar, toggleNavbar, toggleNavbarUser, closeNavbarUser } from "../store/slices/uiSlice";
import useClickOutside from "../hooks/useClickOutside";
import { Link } from "react-router-dom";
// Dark mode removed
import React, { useRef, useState } from "react";
import { useLocation } from "react-router-dom";
import { logout } from "../store/slices/authSlice";
import { useNavigate } from "react-router-dom";
import { useLogoutMutation } from "../store/slices/authApi";
import SearchBar from "./SearchBar";

const Navbar = () => {
  const dispatch = useDispatch();
  const isNavbarVisible = useSelector((state) => state.ui.isNavbarVisible);
  const isNavbarUserVisible = useSelector((state) => state.ui.isNavbarUserVisible);
  // Dark mode removed
  const navigate = useNavigate();
  const [searchResults, setSearchResults] = useState([]);
  const [logoutMutation] = useLogoutMutation();

  /* authenticated user first name last name and email */
  const authState = useSelector((state) => state.auth);
  const user = authState && typeof authState === 'object' ? authState.user : null;
  const fullName = user && typeof user === 'object'
    ? `${user.first_name || "Guest"} ${user.last_name || ""}`.trim()
    : "Guest";
  const email = user && typeof user === 'object' && user.email ? String(user.email) : "guest@example.com";
  const userRole = user && typeof user === 'object' && user.role ? user.role : "patient";
  const isDoctorOrAdmin = ["doctor", "admin"].includes(userRole);
  const initials = (() => {
    if (user && typeof user === 'object') {
      const f = (user.first_name || '').trim();
      const l = (user.last_name || '').trim();
      if (f || l) return `${f.charAt(0)}${l.charAt(0)}`.toUpperCase() || 'G';
    }
    return (email?.charAt(0) || 'G').toUpperCase();
  })();

  const userMenuRef = useRef(null);
  const location = useLocation();
  const { pathname } = location;

  const getLinkClasses = (path) => {
    const isActive = pathname === path;
    return `flex items-center p-2 text-sm rounded-lg no-underline group hover:no-underline transition-colors duration-200 ${
      isActive ? "bg-gray-100 text-gray-600" : "text-gray-700 hover:bg-gray-100"
    }`;
  };

  useClickOutside(userMenuRef, () => {
    if (isNavbarUserVisible) {
      dispatch(closeNavbarUser());
    }
  });

  // Auto-close user dropdown on route change
  React.useEffect(() => {
    if (isNavbarUserVisible) dispatch(closeNavbarUser());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname]);

  // Close dropdown on Escape key
  React.useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape' && isNavbarUserVisible) {
        dispatch(closeNavbarUser());
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isNavbarUserVisible]);

  return (
    <header className="sticky top-0 z-30 flex items-center justify-between h-20 bg-white border-b border-gray-200 px-4 shadow-sm">
      {/* Sidebar Toggle (Mobile only) */}
      <button
        onClick={() => dispatch(toggleSidebar())}
        type="button"
        className="p-2 rounded-lg sm:hidden hover:bg-gray-100 focus:ring-2 focus:ring-gray-200"
      >
        <span className="sr-only">Open sidebar</span>
        <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 20 20">
          <path
            fillRule="evenodd"
            clipRule="evenodd"
            d="M2 4.75A.75.75 0 012.75 4h14.5a.75.75 0 010 1.5H2.75A.75.75 0 012 4.75zm0 10.5a.75.75 0 01.75-.75h7.5a.75.75 0 010 1.5h-7.5a.75.75 0 01-.75-.75zM2 10a.75.75 0 01.75-.75h14.5a.75.75 0 010 1.5H2.75A.75.75 0 012 10z"
          />
        </svg>
      </button>

      {/* Navigation Menu (Desktop) */}
      <nav className="hidden md:flex flex-grow justify-start items-center space-x-6">
        {isDoctorOrAdmin && (
          <ul className="flex space-x-6">
            <li>
              <Link to="/dashboard/appointment" className={getLinkClasses("/appointment/create")}>
                Recent appointment
              </Link>
            </li>
            <li>
              <Link to="/dashboard/prescription" className={getLinkClasses("/prescription/create")}>
                Write a prescription
              </Link>
            </li>
            <li>
              <Link to="/dashboard/billing" className={getLinkClasses("/billing/create")}>
                Generate Billing
              </Link>
            </li>
          </ul>
        )}
      </nav>

      {/* Right side (User + Navbar toggle) */}
      <div ref={userMenuRef} className="flex items-center ml-auto space-x-3">

        <button
          onClick={() => dispatch(toggleNavbarUser())}
          type="button"
          className="flex text-sm bg-gray-800 rounded-full md:me-0 focus:ring-4 focus:ring-gray-300"
          id="user-menu-button"
          aria-expanded="false"
          data-dropdown-toggle="user-dropdown"
          data-dropdown-placement="bottom"
        >
          <span className="sr-only">Open user menu</span>
          <div
            className="w-10 h-10 rounded-full bg-emerald-600 text-white flex items-center justify-center text-sm font-medium"
            aria-hidden="true"
          >
            {initials}
          </div>
        </button>

        {isNavbarUserVisible && (
          <div className="absolute right-0 top-full mt-1 z-50 my-4 w-64 list-none bg-white divide-y divide-gray-100 rounded-lg shadow-sm border border-gray-200">
            <div className="px-3 py-3 text-sm">
              <span className="block capitalize">{user.first_name || "Guest"} {user.last_name || ""}</span>
              <span className="block truncate text-gray-500">{email}</span>
            </div>
            <ul className="py-2 px-2 space-y-2" aria-labelledby="user-menu-button">
              <li>
                <Link to="/dashboard/doctor" className={getLinkClasses("/dashboard/user/profile")} onClick={() => dispatch(closeNavbarUser())}>
                  Edit profile
                </Link>
              </li>
              <li>
                <Link to="/dashboard/doctor" className={getLinkClasses("/dashboard/doctor")} onClick={() => dispatch(closeNavbarUser())}>
                  Account settings
                </Link>
              </li>
              <li>
                <Link to="/#contact" className={getLinkClasses("/landing")} onClick={() => dispatch(closeNavbarUser())}>
                  Support
                </Link>
              </li>
              <li>
                <button
                  onClick={async () => {
                    try {
                      await logoutMutation().unwrap();
                    } catch (error) {
                      console.error('Logout error:', error);
                    } finally {
                      dispatch(logout());
                      dispatch(closeNavbarUser());
                      navigate("/landing", { replace: true });
                    }
                  }}
                  className="w-full text-left px-3 py-2 text-sm rounded-lg text-gray-700 hover:bg-gray-100 transition-colors duration-200"
                >
                  Sign out
                </button>
              </li>
            </ul>
          </div>
        )}

        {/* Navbar Toggle Button (Mobile) */}
        <button
          onClick={() => dispatch(toggleNavbar())}
          type="button"
          className="p-2 rounded-lg md:hidden hover:bg-gray-100 focus:ring-2 focus:ring-gray-200"
        >
          <svg className="w-5 h-5" fill="none" viewBox="0 0 17 14">
            <path stroke="currentColor" strokeWidth="2" d="M1 1h15M1 7h15M1 13h15" />
          </svg>
        </button>
      </div>

      {/* Mobile Navbar Menu */}
      {isNavbarVisible && (
        <nav className="fixed top-20 left-0 w-full bg-white border border-gray-300 md:hidden shadow-md rounded-md">
          <div className="px-4 py-3">
            {/* Mobile Search Box */}
            <div className="mb-4">
              <SearchBar isMobile={true} />
            </div>

            <ul className="flex flex-col space-y-1">
              <li>
                <Link to="/" className={getLinkClasses("/")}>
                  Home
                </Link>
              </li>
              <li>
                <Link to="/patient" className={getLinkClasses("/patient")}>
                  About
                </Link>
              </li>
              <li>
                <Link to="/doctor" className={getLinkClasses("/doctor")}>
                  Services
                </Link>
              </li>
            </ul>
          </div>
        </nav>
      )}
    </header>
  );
};

export default Navbar;
