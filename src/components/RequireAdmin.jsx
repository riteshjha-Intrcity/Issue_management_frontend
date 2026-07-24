import { Navigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

function RequireAdmin({ children }) {
  const { user, loading } = useAuth();

  if (loading) {
    return <p>Checking permissions...</p>;
  }

  if (!user || user.role !== "admin") {
    return <Navigate to="/dashboard/my-issues" replace />;
  }

  return children;
}

export default RequireAdmin;