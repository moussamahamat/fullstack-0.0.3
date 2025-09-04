
// utils/DoctorRoute.js

import PrivateRoute from './PrivateRoute';

const DoctorRoute = () => <PrivateRoute allowedRoles={['doctor', 'admin', 'employee']} />;

export default DoctorRoute;
