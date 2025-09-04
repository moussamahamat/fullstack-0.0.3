import React, { useRef, useState, useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { closeSidebar } from "../store/slices/uiSlice";
import useClickOutside from "../hooks/useClickOutside";
import { Link, useLocation } from "react-router-dom";
import { selectEffectiveRole, selectUser } from "../store/slices/authSlice";
import {
  Home,
  Calendar,
  User,
  FileText,
  Users,
  ChevronDown,
  Clipboard,
  FlaskConical,
  CreditCard,
  Receipt,
  ShieldCheck,
  FileHeart,
  HeartPulse,
  Layers,
  Wrench,
  Hospital,
} from "lucide-react";

const menuItems = [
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
    name: "Doctor",
    icon: <User className="w-5 h-5" />,
    submenu: [
      { name: "Doctors", link: "/dashboard/doctor" },
      { name: "Working Hours", link: "/dashboard/working-hours" },
      { name: "Day Off", link: "/dashboard/day-off" },
      { name: "Break time", link: "/dashboard/break-time" },
      { name: "Config Apt", link: "/dashboard/config" },
      { name: "Appointment status", link: "/dashboard/appointment-status" },
    ],
  },
  {
    name: "Patient",
    icon: <Users className="w-5 h-5" />,
    submenu: [
      { name: "Patients", link: "/dashboard/patient" },
      { name: "Vital Sign", link: "/dashboard/vital-signs" },
      { name: "Surgerical History", link: "/dashboard/surgerical-histories" },
      { name: "Familly Medical History", link: "/dashboard/family-histories" },
      { name: "Patient Alergy", link: "/dashboard/allergy" },
      { name: "Chronic Condition", link: "/dashboard/chronic-condition" },
      { name: "Historical", link: "/dashboard/historical" },
    ],
  },
  {
    name: "Nurse",
    icon: <User className="w-5 h-5" />,
    submenu: [
      { name: "Nurses", link: "/dashboard/nurse" },
      { name: "Create Nurse", link: "/dashboard/nurse/create" },
    ],
  },
  {
    name: "Secretary",
    icon: <User className="w-5 h-5" />,
    submenu: [
      { name: "Secretaries", link: "/dashboard/secretary" },
      { name: "Create Secretary", link: "/dashboard/secretary/create" },
    ],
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
    name: "Payment",
    icon: <CreditCard className="w-5 h-5" />,
    link: "/dashboard/payment",
  },
  {
    name: "Billing",
    icon: <Receipt className="w-5 h-5" />,
    link: "/dashboard/billing",
  },
  {
    name: "Insurance",
    icon: <ShieldCheck className="w-5 h-5" />,
    link: "/dashboard/insurance",
  },
  {
    name: "Medical Record",
    icon: <FileHeart className="w-5 h-5" />,
    link: "/dashboard/medical-record",
  },
  {
    name: "Hospital",
    icon: <HeartPulse className="w-5 h-5" />,
    link: "/dashboard/hospital",
  },
  {
    name: "Department",
    icon: <Layers className="w-5 h-5" />,
    link: "/dashboard/department",
  },
  {
    name: "Service",
    icon: <Wrench className="w-5 h-5" />,
    link: "/dashboard/service",
  },
];

const Sidebar = () => {
  const isVisible = useSelector((state) => state.ui.isSidebarVisible);
  const user = useSelector(selectUser);
  const userRole = useSelector(selectEffectiveRole);
  const dispatch = useDispatch();
  const sidebarRef = useRef(null);
  const [activeSubmenu, setActiveSubmenu] = useState(null);
  const location = useLocation();

  useClickOutside(sidebarRef, () => {
    if (isVisible) {
      dispatch(closeSidebar());
    }
  });

  const handleSubmenuToggle = (index) => {
    setActiveSubmenu((prevIndex) => (prevIndex === index ? null : index));
  };

  // Filter items by role: default to patient-safe menu until a role is known
  const patientAllow = new Set(["Dashboard", "Appointment", "Prescription", "Lab Result", "Patient"]);
  const secretaryAllow = new Set(["Dashboard", "Appointment", "Doctor", "Patient", "Secretary", "Payment", "Billing", "Insurance", "Hospital", "Department", "Service"]);
  const nurseAllow = new Set(["Dashboard", "Appointment", "Doctor", "Patient", "Nurse", "Prescription", "Lab Result", "Insurance", "Hospital", "Department", "Service"]);
  const secretaryRestrictedDoctor = ["Config Apt", "Appointment status"]; // Secretary cannot access these doctor submenu items
  const secretaryRestrictedPatient = ["Vital Sign", "Surgerical History", "Familly Medical History", "Patient Alergy", "Chronic Condition", "Historical"]; // Secretary cannot access these patient submenu items
  const nurseRestrictedDoctor = ["Config Apt", "Appointment status"]; // Nurse has limited access to some doctor configuration items
  const nurseRestrictedPatient = ["Vital Sign", "Surgerical History", "Familly Medical History", "Patient Alergy", "Chronic Condition", "Historical"]; // Nurse cannot access these sensitive patient submenu items
  const patientRestrictedPatient = ["Vital Sign", "Surgerical History", "Familly Medical History", "Patient Alergy", "Chronic Condition", "Historical"]; // Patient cannot access these sensitive medical submenu items
  
  const isPatient = userRole === 'patient' || !userRole; // unknown -> restrict like patient
  const isSecretary = userRole === 'secretary';
  const isNurse = userRole === 'nurse';
  const isStaff = userRole === 'doctor' || userRole === 'admin' || userRole === 'employee' || userRole === 'nurse';
  
  let filteredMenuItems = [];
  
  if (isPatient) {
    filteredMenuItems = menuItems.filter(item => patientAllow.has(item.name))
      .map(item => {
        if (item.submenu) {
          // Filter submenu items based on patient restrictions
          if (item.name === "Patient") {
            return {
              ...item,
              submenu: item.submenu.filter(subItem => !patientRestrictedPatient.includes(subItem.name))
            };
          }
        }
        return item;
      });
  } else if (isSecretary) {
    filteredMenuItems = menuItems.filter(item => secretaryAllow.has(item.name))
      .map(item => {
        if (item.submenu) {
          // Filter submenu items based on secretary restrictions
          if (item.name === "Doctor") {
            return {
              ...item,
              submenu: item.submenu.filter(subItem => !secretaryRestrictedDoctor.includes(subItem.name))
            };
          } else if (item.name === "Patient") {
            return {
              ...item,
              submenu: item.submenu.filter(subItem => !secretaryRestrictedPatient.includes(subItem.name))
            };
          }
        }
        return item;
      });
  } else if (isNurse) {
    filteredMenuItems = menuItems.filter(item => nurseAllow.has(item.name))
      .map(item => {
        if (item.submenu) {
          // Filter submenu items based on nurse restrictions
          if (item.name === "Doctor") {
            return {
              ...item,
              submenu: item.submenu.filter(subItem => !nurseRestrictedDoctor.includes(subItem.name))
            };
          } else if (item.name === "Patient") {
            return {
              ...item,
              submenu: item.submenu.filter(subItem => !nurseRestrictedPatient.includes(subItem.name))
            };
          }
        }
        return item;
      });
  } else if (isStaff) {
    filteredMenuItems = menuItems;
  } else {
    filteredMenuItems = menuItems.filter(item => patientAllow.has(item.name));
  }

  // Debug role and user state (non-intrusive)
  useEffect(() => {
    try {
      // Only log in development
      if (process.env.NODE_ENV !== 'production') {
        // eslint-disable-next-line no-console
        console.log('[Sidebar] role:', userRole, 'user:', user);
      }
    } catch (_) { /* noop */ }
  }, [userRole, user]);

  return (
    <aside
      ref={sidebarRef}
      className={`fixed inset-y-0 top-0 left-0 z-50 w-64 pt-6 h-screen bg-white border-r border-gray-200 shadow-sm overflow-y-auto transform transition-transform duration-300 ease-in-out
      ${isVisible ? "translate-x-0" : "-translate-x-full"} md:translate-x-0`}
    >
      <div className="flex items-center space-x-2">
        <div className="w-8 h-8 ml-4 rounded-lg bg-transparent flex items-center justify-center">
          <Hospital className="w-8 h-8 text-emerald-800" />
        </div>
        <span className="text-2xl font-bold text-emerald-800">MediCore</span>
      </div>

      <button
        onClick={() => dispatch(closeSidebar())}
        type="button"
        className="sm:hidden bg-transparent hover:bg-gray-200 hover:text-gray-700 rounded-lg text-sm p-1.5 absolute top-6 end-2.5 inline-flex items-center"
      >
        <span className="sr-only">Close menu</span>
        ✖
      </button>

      <div className="h-full px-3 py-4 overflow-y-auto bg-white">
        <ul className="space-y-2">
          {filteredMenuItems.map((item, index) => (
            <li key={index}>
              {item.submenu ? (
                <div>
                  <button
                    type="button"
                    onClick={() => handleSubmenuToggle(index)}
                    className="flex items-center w-full p-2 text-sm transition duration-75 rounded-lg group hover:bg-gray-100"
                  >
                    {item.icon}
                    <span className="flex-1 ms-3 text-left whitespace-nowrap">
                      {item.name}
                    </span>
                    <ChevronDown
                      className={`w-4 h-4 transition-transform ${
                        activeSubmenu === index ? "rotate-180" : ""
                      }`}
                    />
                  </button>
                  {activeSubmenu === index && (
                    <ul className="py-2 space-y-1">
                      {item.submenu
                        .filter((sub) => {
                          if ((isPatient) && item.name === 'Patient') {
                            return sub.name === 'Patients';
                          }
                          return true;
                        })
                        .map((sub, idx) => (
                          <li key={idx}>
                            <Link
                              to={sub.link}
                              className={`flex items-center w-full p-2 pl-11 text-sm rounded-lg group no-underline hover:no-underline transition-colors duration-200 ${
                                location.pathname === sub.link
                                  ? "bg-gray-200 text-black"
                                  : "text-gray-700 hover:bg-gray-100"
                              }`}
                            >
                              {sub.name}
                            </Link>
                          </li>
                        ))}
                    </ul>
                  )}
                </div>
              ) : (
                <Link
                  to={item.link}
                  className={`flex items-center p-2 text-sm rounded-lg group no-underline hover:no-underline transition-colors duration-200 ${
                    location.pathname === item.link
                      ? "bg-gray-200 text-black"
                      : "text-gray-800 hover:bg-gray-100"
                  }`}
                >
                  {item.icon}
                  <span className="ms-3">{item.name}</span>
                </Link>
              )}
            </li>
          ))}
        </ul>
      </div>
    </aside>
  );
};

export default Sidebar;