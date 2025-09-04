import React from "react";
import { useSelector } from "react-redux";
import Navbar from "../Navbar";
import Sidebar from "../Sidebar";
import Footer from "../Footer";
import NavbarPatient from "../NavbarPatient";
import SidebarPatient from "../SidebarPatient";

const MainContent = ({ children }) => {
  const user = useSelector((state) => state.auth.user);
  const role = ((user?.role || user?.user_type || '') + '').toLowerCase();
  const isPatient = role === 'patient';

  return (
    <div className="flex flex-col flex-1 min-h-screen md:ml-64 bg-inherit text-inherit">
      {isPatient ? <NavbarPatient /> : <Navbar />}
      {isPatient ? <SidebarPatient /> : <Sidebar />}
      <main className="flex-1 p-4 bg-inherit text-inherit">
        {children}
      </main>
    </div>
  );
};

export default MainContent;
