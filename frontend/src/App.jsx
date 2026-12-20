
import { useEffect } from "react";
import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
  useNavigate
} from "react-router";

import Login from "./pages/Login";
import Register from "./pages/Register";
import Dashboard from "./pages/Dashboard";
import AdminDashboard from "./pages/AdminDashboard";

const INACTIVITY_LIMIT = 15 * 60 * 1000;

// Protect routes based on login and user role
function ProtectedRoute({ children, allowedRole }) {
  const navigate = useNavigate();

  const token = localStorage.getItem("token");

  let customer = null;

  try {
    customer = JSON.parse(localStorage.getItem("customer"));
  } catch {
    customer = null;
  }

  useEffect(() => {
    if (!token) {
      return;
    }

    let inactivityTimer;

    const logout = () => {
      localStorage.removeItem("token");
      localStorage.removeItem("customer");

      sessionStorage.setItem("sessionExpired", "true");

      navigate("/", { replace: true });
    };

    const resetTimer = () => {
      clearTimeout(inactivityTimer);

      inactivityTimer = setTimeout(() => {
        logout();
      }, INACTIVITY_LIMIT);
    };

    const activityEvents = [
      "mousemove",
      "mousedown",
      "keydown",
      "scroll",
      "touchstart",
      "click"
    ];

    activityEvents.forEach((event) => {
      window.addEventListener(event, resetTimer);
    });

    resetTimer();

    return () => {
      clearTimeout(inactivityTimer);

      activityEvents.forEach((event) => {
        window.removeEventListener(event, resetTimer);
      });
    };
  }, [token, navigate]);

  // Check login
  if (!token || !customer) {
    return <Navigate to="/" replace />;
  }

  // Check role authorization
  if (customer.role !== allowedRole) {
    if (customer.role === "ADMIN") {
      return <Navigate to="/admin" replace />;
    }

    return <Navigate to="/dashboard" replace />;
  }

  return children;
}

function App() {
  return (
    <BrowserRouter>
      <Routes>

        {/* Public Routes */}
        <Route path="/" element={<Login />} />

        <Route path="/register" element={<Register />} />

        {/* Customer Dashboard */}
        <Route
          path="/dashboard/*"
          element={
            <ProtectedRoute allowedRole="CUSTOMER">
              <Dashboard />
            </ProtectedRoute>
          }
        />

        {/* Admin Dashboard */}
        <Route
          path="/admin/*"
          element={
            <ProtectedRoute allowedRole="ADMIN">
              <AdminDashboard />
            </ProtectedRoute>
          }
        />

        {/* Redirect unknown URLs */}
        <Route path="*" element={<Navigate to="/" replace />} />

      </Routes>
    </BrowserRouter>
  );
}

export default App;
