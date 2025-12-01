import { useState } from "react";
import { useAuth } from "../components/AuthContext"; 
import api from "../components/api"; 
import { useNavigate } from "react-router-dom";

export default function LoginPage() {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");

  const { login } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    try {
      const res = await api.post("/auth/login", { username, password });

      // FIRST LOGIN FLOW: do NOT call login()
      if (res.data.firstLogin === true) {
        login(null, res.data.role, username); 
        navigate("/first-login");
        return;
      }
      // Normal login flow
login(res.data.token, res.data.role, username);

// Redirect by ROLE
if (res.data.role === "Admin") {
  navigate("/admin");              // <-- FIXED
} else if (res.data.role === "TA") {
  navigate("/ta");                 // <-- TA ONLY
} else if (res.data.role === "Student") {
  navigate("/student");
} else {
  setError("Unknown role.");
}

    } catch (err) {
      if (err.response && err.response.data && err.response.data.error) {
        setError(err.response.data.error);
      } else {
        setError("Login failed. Please try again.");
      }
    }
  };

  return (
    <div style={{ 
      minHeight: "100vh",
      background: "linear-gradient(135deg, #667eea 0%, #764ba2 100%)",
      padding: "0",
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      position: "relative"
    }}>
      {/* Decorative background elements */}
      <div style={{
        position: "absolute",
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        background: "radial-gradient(circle at 20% 50%, rgba(120, 119, 198, 0.3) 0%, transparent 50%), radial-gradient(circle at 80% 80%, rgba(118, 75, 162, 0.3) 0%, transparent 50%)",
        pointerEvents: "none"
      }} />

      <div style={{
        position: "relative",
        zIndex: 1,
        width: "100%",
        maxWidth: "450px",
        padding: "20px"
      }}>
        <div style={{
          background: "rgba(255, 255, 255, 0.95)",
          borderRadius: "20px",
          padding: "50px 40px",
          boxShadow: "0 20px 60px rgba(0, 0, 0, 0.3)",
          backdropFilter: "blur(10px)"
        }}>
          {/* Header */}
          <div style={{ textAlign: "center", marginBottom: "40px" }}>
            <h1 style={{
              fontSize: "2.5rem",
              marginBottom: "10px",
              background: "linear-gradient(135deg, #667eea 0%, #764ba2 100%)",
              WebkitBackgroundClip: "text",
              WebkitTextFillColor: "transparent",
              backgroundClip: "text",
              fontWeight: "700",
              letterSpacing: "-0.5px"
            }}>
              🔐 Login
            </h1>
            <p style={{
              color: "#666",
              fontSize: "1rem",
              marginTop: "10px"
            }}>
              Welcome back! Please sign in to continue.
            </p>
          </div>

          {/* Error Message */}
          {error && (
            <div style={{
              background: "linear-gradient(135deg, rgba(255, 107, 107, 0.1) 0%, rgba(238, 90, 111, 0.1) 100%)",
              border: "2px solid #ff6b6b",
              borderRadius: "12px",
              padding: "15px",
              marginBottom: "25px",
              color: "#d63031",
              fontSize: "0.95rem",
              fontWeight: "500",
              textAlign: "center"
            }}>
              ⚠️ {error}
            </div>
          )}

          {/* Login Form */}
          <form onSubmit={handleSubmit} style={{ 
            display: "flex", 
            flexDirection: "column",
            gap: "20px"
          }}>
            <div>
              <label style={{
                display: "block",
                marginBottom: "8px",
                color: "#764ba2",
                fontWeight: "600",
                fontSize: "0.95rem"
              }}>
                👤 Email/Username
              </label>
              <input 
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                required
                placeholder="Enter your username"
                style={{
                  width: "100%",
                  padding: "16px 20px",
                  fontSize: "1rem",
                  border: "2px solid #e0e0e0",
                  borderRadius: "12px",
                  outline: "none",
                  transition: "all 0.3s ease",
                  background: "#f8f9fa",
                  boxSizing: "border-box"
                }}
                onFocus={(e) => {
                  e.target.style.borderColor = "#667eea";
                  e.target.style.background = "#fff";
                  e.target.style.boxShadow = "0 0 0 4px rgba(102, 126, 234, 0.1)";
                }}
                onBlur={(e) => {
                  e.target.style.borderColor = "#e0e0e0";
                  e.target.style.background = "#f8f9fa";
                  e.target.style.boxShadow = "none";
                }}
              />
            </div>

            <div>
              <label style={{
                display: "block",
                marginBottom: "8px",
                color: "#764ba2",
                fontWeight: "600",
                fontSize: "0.95rem"
              }}>
                🔒 Password
              </label>
              <input 
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                placeholder="Enter your password"
                style={{
                  width: "100%",
                  padding: "16px 20px",
                  fontSize: "1rem",
                  border: "2px solid #e0e0e0",
                  borderRadius: "12px",
                  outline: "none",
                  transition: "all 0.3s ease",
                  background: "#f8f9fa",
                  boxSizing: "border-box"
                }}
                onFocus={(e) => {
                  e.target.style.borderColor = "#667eea";
                  e.target.style.background = "#fff";
                  e.target.style.boxShadow = "0 0 0 4px rgba(102, 126, 234, 0.1)";
                }}
                onBlur={(e) => {
                  e.target.style.borderColor = "#e0e0e0";
                  e.target.style.background = "#f8f9fa";
                  e.target.style.boxShadow = "none";
                }}
              />
            </div>

            <button 
              type="submit" 
              style={{
                marginTop: "10px",
                padding: "16px",
                fontSize: "1.1rem",
                background: "linear-gradient(135deg, #667eea 0%, #764ba2 100%)",
                color: "white",
                border: "none",
                borderRadius: "12px",
                cursor: "pointer",
                fontWeight: "600",
                transition: "all 0.3s ease",
                boxShadow: "0 10px 30px rgba(102, 126, 234, 0.4)",
                textTransform: "uppercase",
                letterSpacing: "1px"
              }}
              onMouseOver={(e) => {
                e.target.style.transform = "translateY(-2px)";
                e.target.style.boxShadow = "0 15px 40px rgba(102, 126, 234, 0.6)";
              }}
              onMouseOut={(e) => {
                e.target.style.transform = "translateY(0)";
                e.target.style.boxShadow = "0 10px 30px rgba(102, 126, 234, 0.4)";
              }}
            >
              Sign In
            </button>
          </form>

          {/* Back to Home Link */}
          <div style={{
            textAlign: "center",
            marginTop: "30px",
            paddingTop: "25px",
            borderTop: "1px solid #e0e0e0"
          }}>
            <button
              onClick={() => navigate("/")}
              style={{
                background: "none",
                border: "none",
                color: "#667eea",
                cursor: "pointer",
                fontSize: "0.95rem",
                fontWeight: "500",
                textDecoration: "underline",
                transition: "color 0.3s ease"
              }}
              onMouseOver={(e) => e.target.style.color = "#764ba2"}
              onMouseOut={(e) => e.target.style.color = "#667eea"}
            >
              ← Back to Home
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
