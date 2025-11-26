import { BrowserRouter as Router, Routes, Route, Navigate } from "react-router-dom";

// Import all page components
import LandingPage from "./pages/LandingPage";
import LoginPage from "./pages/LoginPage";
import FirstLoginPage from "./pages/FirstLoginPage";
import TADashboard from "./pages/TADashboard";
import StudentDashboard from "./pages/StudentDashboard";
import AdminDashboard from "./pages/AdminDashboard";
import CourseMembers from "./pages/CourseMembers";
import CourseSheets from "./pages/CourseSheets";
import CourseSlots from "./pages/CourseSlots";
import GradingPage from "./pages/GradingPage";



// Authentication wrapper components
import ProtectedRoute from "./components/ProtectedRoute";
import { AuthProvider } from "./components/AuthContext";

/*
  App.js holds all routing logic for the React frontend.
  This determines:
  - which pages users can see
  - which routes require authentication
  - which routes require specific roles (TA, Student, Admin)
*/

function App() {
  return (
    // AuthProvider stores the logged-in user and JWT in context.
    <AuthProvider>

      <Router>
        <Routes>

          {/*
            PUBLIC ROUTES (no authentication required)
            These are always accessible.
          */}

          {/* Landing page (default homepage) */}
          <Route path="/" element={<LandingPage />} />

          {/* Login form page */}
          <Route path="/login" element={<LoginPage />} />

          {/* Page shown when a user must change password on first login */}
          <Route path="/first-login" element={<FirstLoginPage />} />


          {/*
            PROTECTED ROUTES
            These require:
            1. A valid JWT
            2. User role matching the route's required roles
          */}

          {/* TA dashboard — accessible to TA or Admin */}
          <Route
            path="/ta"
            element={
              <ProtectedRoute roles={["TA", "Admin"]}>
                <TADashboard />
              </ProtectedRoute>
            }
          />

           <Route
          path="/ta/course/:courseId/members"
          element={
            <ProtectedRoute roles={["TA", "Admin"]}>
              <CourseMembers />
            </ProtectedRoute>
          }
        />

          {/* Student dashboard — accessible only to students */}
          <Route
            path="/student"
            element={
              <ProtectedRoute roles={["Student"]}>
                <StudentDashboard />
              </ProtectedRoute>
            }
          />

          {/* Admin dashboard — accessible only to admin */}
          <Route
            path="/admin"
            element={
              <ProtectedRoute roles={["Admin"]}>
                <AdminDashboard />
              </ProtectedRoute>
            }
          />

          <Route
  path="/ta/course/:courseId/sheets"
  element={
    <ProtectedRoute roles={["TA", "Admin"]}>
      <CourseSheets />
    </ProtectedRoute>
  }
/>


<Route
  path="/ta/course/:courseId/sheet/:sheetId/slots"
  element={
    <ProtectedRoute roles={["TA", "Admin"]}>
      <CourseSlots />
    </ProtectedRoute>
  }
/>
<Route
  path="/ta/grading"
  element={
    <ProtectedRoute roles={["TA", "Admin"]}>
      <GradingPage />
    </ProtectedRoute>
  }
/>

{/* ============================= */}
{/* STUDENT ROUTES */}
{/* ============================= */}

<Route
  path="/student"
  element={
    <ProtectedRoute allowedRoles={['Student']}>
      <StudentDashboard />
    </ProtectedRoute>
  }
/>

<Route path="/admin" element={<AdminDashboard />} />





          {/*
            FALLBACK ROUTE
            Any unknown route will redirect to "/"
          */}
          <Route path="*" element={<Navigate to="/" />} />

        </Routes>
      </Router>

    </AuthProvider>
  );
}

export default App;
