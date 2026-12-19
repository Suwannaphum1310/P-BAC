import { Navigate } from 'react-router-dom';

// Teacher self-registration is disabled.
// Teacher/Staff accounts are provisioned only by an administrator from the backoffice.
const Signup = () => <Navigate to="/login" replace />;

export default Signup;
