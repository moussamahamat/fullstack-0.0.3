import React, { useRef, useMemo, useCallback } from "react";
import { useDispatch, useSelector } from "react-redux";
import { closeSidebar } from "../store/slices/uiSlice";
import useClickOutside from "../hooks/useClickOutside";
import { NavLink, Link } from "react-router-dom";
import {
  Calendar, Users, Clipboard, FlaskConical, Hospital, Home,
} from "lucide-react";

const SidebarPatient = () => {
  const isVisible = useSelector((state) => state.ui.isSidebarVisible);
  const dispatch = useDispatch();
  const sidebarRef = useRef(null);

  useClickOutside(sidebarRef, () => {
    if (isVisible) {
      dispatch(closeSidebar());
    }
  });

  // Close sidebar on navigation for small screens
  const handleNavigate = useCallback(() => {
    if (isVisible) dispatch(closeSidebar());
  }, [dispatch, isVisible]);

  // Strict patient-only menu: only show the 4 allowed sections, and use existing /dashboard routes
  const menuItems = useMemo(() => [
    {
        name: "Dashboard",
        icon: <Home className="w-5 h-5" />,
        link: "/dashboard",
    },
    {
      name: "Appointment",
      icon: <Calendar className="w-5 h-5" />,
      link: "/dashboard/appointment",
    },
    {
      name: "Prescription",
      icon: <Clipboard className="w-5 h-5" />,
      link: "/dashboard/prescription",
    },
    {
      name: "Lab Result",
      icon: <FlaskConical className="w-5 h-5" />,
      link: "/dashboard/lab-result",
    },
    {
      name: "Patient",
      icon: <Users className="w-5 h-5" />,
      link: "/dashboard/patient",
    },
  ], []);

  return (
    <aside
      ref={sidebarRef}
      className={`fixed inset-y-0 left-0 z-50 w-64 pt-6 h-screen bg-white border-r border-gray-200 shadow-sm overflow-y-auto transform transition-transform duration-300 ease-in-out
      ${isVisible ? "translate-x-0" : "-translate-x-full"} md:translate-x-0`}
      aria-label="Patient navigation"
    >
      <div className="flex items-center space-x-2">
        <Link to="/dashboard/" className="w-8 h-8 ml-4 rounded-lg bg-transparent flex items-center justify-center" onClick={handleNavigate}>
          <Hospital className="w-8 h-8 text-emerald-800" aria-hidden="true" />
        </Link>
        <Link to="/dashboard/" className="text-2xl font-bold text-emerald-800 no-underline hover:no-underline" onClick={handleNavigate}>
          MediCore
        </Link>
      </div>

      <button
        onClick={() => dispatch(closeSidebar())}
        type="button"
        className="sm:hidden absolute top-6 right-2.5 text-sm p-1.5 rounded-lg"
        aria-label="Close menu"
      >
        ✖
      </button>

      <div className="h-full px-3 py-4">
        <ul className="space-y-2">
          {menuItems.map((item, index) => (
            <li key={index}>
              <NavLink
                to={item.link}
                end={item.link === '/dashboard'}
                onClick={handleNavigate}
                className={({ isActive }) => `flex items-center p-2 text-sm rounded-lg group no-underline hover:no-underline transition-colors duration-200 ${
                  isActive ? "bg-gray-200 text-black" : "text-gray-800 hover:bg-gray-100"
                }`}
              >
                {item.icon}
                <span className="ms-3">{item.name}</span>
              </NavLink>
            </li>
          ))}
        </ul>
      </div>
    </aside>
  );
};

export default SidebarPatient;
