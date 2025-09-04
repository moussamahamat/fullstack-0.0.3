// utils/PatientRoute.js

import PrivateRoute from './PrivateRoute';

const PatientRoute = () => <PrivateRoute allowedRoles={['patient']} />;

export default PatientRoute;