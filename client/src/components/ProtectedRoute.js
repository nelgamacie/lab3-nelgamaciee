import { Navigate } from "react-router-dom";
import { useAuth } from "../components/AuthContext";

export default function ProtectedRoute({ children, role }) {
  const { user } = useAuth();

  // Not logged in → redirect to login
  if (!user) return <Navigate to="/login" />;

  // Logged in but wrong role → redirect home
  if (role && user.role !== role) return <Navigate to="/" />;

  return children;
}
