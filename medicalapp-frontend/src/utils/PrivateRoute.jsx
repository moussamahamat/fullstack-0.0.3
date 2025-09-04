// utils/PrivateRoute.js

import React from 'react';

import { useSelector } from 'react-redux';

import { Navigate, Outlet, useLocation } from 'react-router-dom';

const PrivateRoute = ({ allowedRoles }) => {
  const user = useSelector((state) => state.auth.user);
  const accessToken = useSelector((state) => state.auth.accessToken);
  const bootstrapped = useSelector((state) => state.auth.bootstrapped);
  const location = useLocation();

  // Wait for auth bootstrap to finish before deciding
  if (!bootstrapped) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="flex flex-col items-center">
          <div className="h-10 w-10 animate-spin rounded-full border-4 border-blue-600 border-t-transparent mb-3" />
          <p className="text-gray-600">Initializing session…</p>
        </div>
      </div>
    );
  }

  if (!user || !accessToken) {
    return <Navigate to="/signin" state={{ from: location }} replace />;
  }

  const effectiveRole = ((user?.role || user?.user_type || '') + '').toLowerCase();
  if (allowedRoles && !allowedRoles.map(r => (r + '').toLowerCase()).includes(effectiveRole)) {
    return <Navigate to="/unauthorized" replace />;
  }

  return <Outlet />;
};

export default PrivateRoute;