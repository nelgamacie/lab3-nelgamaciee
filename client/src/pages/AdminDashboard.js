// client/src/pages/AdminDashboard.js
import { useEffect, useState } from "react";
import api from "../components/api";
import { useAuth } from "../components/AuthContext";
import { useNavigate } from "react-router-dom";

export default function AdminDashboard() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const [loading, setLoading] = useState(true);

  const [allUsers, setAllUsers] = useState([]);
  const [tas, setTAs] = useState([]);

  // Forms
  const [newTA, setNewTA] = useState({
    firstName: "",
    lastName: "",
    username: "",
    password: "",
  });

  const [resetUser, setResetUser] = useState({
    username: "",
    password: "",
  });

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // ----------------------------------------------------
  // Load all users so admin can see TAs
  // ----------------------------------------------------
  const loadUsers = async () => {
    setLoading(true);
    setError("");
    setSuccess("");

    try {
      const res = await api.get("/admin/users"); // You will create this route
      setAllUsers(res.data || []);
      setTAs((res.data || []).filter((u) => u.role === "TA"));
    } catch (err) {
      console.error("Error loading users:", err);
      if (err.response?.status === 401) {
        logout();
        navigate("/login");
      } else {
        setError("Failed to load user list");
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadUsers();
  }, []);

  // ----------------------------------------------------
  // Add TA
  // ----------------------------------------------------
  const handleAddTA = async (e) => {
    e.preventDefault();

    const confirmed = window.confirm(
      `Add new TA: ${newTA.firstName} ${newTA.lastName}?`
    );
    if (!confirmed) return;

    try {
      await api.post("/admin/add-ta", newTA);
      setSuccess("TA added successfully");
      setNewTA({
        firstName: "",
        lastName: "",
        username: "",
        password: "",
      });
      loadUsers();
    } catch (err) {
      console.error("Add TA error:", err);
      setError(err.response?.data?.error || "Failed to add TA");
    }
  };

  // ----------------------------------------------------
  // Remove TA
  // ----------------------------------------------------
  const handleRemoveTA = async (username) => {
    const confirmed = window.confirm(`Remove TA '${username}'?`);
    if (!confirmed) return;

    try {
      await api.delete(`/admin/remove-ta/${username}`);
      setSuccess(`TA '${username}' removed`);
      loadUsers();
    } catch (err) {
      console.error("Remove TA error:", err);
      setError(err.response?.data?.error || "Failed to remove TA");
    }
  };

  // ----------------------------------------------------
  // Reset password
  // ----------------------------------------------------
  const handleResetPassword = async (e) => {
    e.preventDefault();

    const confirmed = window.confirm(
      `Reset password for user '${resetUser.username}'?`
    );
    if (!confirmed) return;

    try {
      await api.post("/admin/reset-password", resetUser);
      setSuccess("Password reset successfully");
      setResetUser({ username: "", password: "" });
    } catch (err) {
      console.error("Reset password error:", err);
      setError(err.response?.data?.error || "Failed to reset password");
    }
  };

  // ----------------------------------------------------
  // Rendering
  // ----------------------------------------------------

  if (loading) {
    return (
      <div
        style={{
          minHeight: "100vh",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "linear-gradient(135deg, #667eea 0%, #764ba2 100%)",
          color: "white",
          fontSize: "1.3rem",
        }}
      >
        ⏳ Loading admin console...
      </div>
    );
  }

  return (
    <div
      style={{
        minHeight: "100vh",
        background: "linear-gradient(135deg, #667eea 0%, #764ba2 100%)",
        padding: "40px 20px",
        position: "relative",
      }}
    >
      <div
        style={{
          position: "absolute",
          inset: 0,
          background:
            "radial-gradient(circle at 20% 50%, rgba(120,119,198,0.3) 0%, transparent 50%), radial-gradient(circle at 80% 80%, rgba(118,75,162,0.3) 0%, transparent 50%)",
          pointerEvents: "none",
        }}
      />

      <div
        style={{
          position: "relative",
          zIndex: 1,
          maxWidth: "1100px",
          margin: "0 auto",
        }}
      >
        {/* Header */}
        <div
          style={{
            background: "rgba(255,255,255,0.95)",
            borderRadius: "20px",
            padding: "25px 30px",
            marginBottom: "25px",
            boxShadow: "0 20px 60px rgba(0,0,0,0.3)",
          }}
        >
          <h1
            style={{
              fontSize: "2rem",
              background:
                "linear-gradient(135deg, #667eea 0%, #764ba2 100%)",
              WebkitBackgroundClip: "text",
              WebkitTextFillColor: "transparent",
              fontWeight: "700",
              margin: 0,
            }}
          >
            👑 Administrator Console
          </h1>

          <p style={{ color: "#666", marginTop: "4px" }}>
            Logged in as: {user.username} (Admin)
          </p>

          <div style={{ marginTop: "10px", display: "flex", gap: "10px" }}>
            <button
              onClick={() => navigate("/ta")}
              style={{
                padding: "10px 20px",
                borderRadius: "10px",
                border: "none",
                cursor: "pointer",
                background: "#f5f5f5",
                fontWeight: 600,
              }}
            >
              📘 TA Dashboard
            </button>
            <button
              onClick={() => navigate("/grading")}
              style={{
                padding: "10px 20px",
                borderRadius: "10px",
                border: "none",
                cursor: "pointer",
                background: "#f5f5f5",
                fontWeight: 600,
              }}
            >
              📝 Grading Mode
            </button>
          </div>
        </div>

        {/* Alerts */}
        {error && (
          <div
            style={{
              background: "rgba(255,100,100,0.15)",
              border: "2px solid #ff6b6b",
              padding: "12px 18px",
              borderRadius: "12px",
              marginBottom: "15px",
              color: "#b00",
            }}
          >
            ⚠️ {error}
          </div>
        )}

        {success && (
          <div
            style={{
              background: "rgba(0,255,120,0.15)",
              border: "2px solid #2ed573",
              padding: "12px 18px",
              borderRadius: "12px",
              marginBottom: "15px",
              color: "#064",
            }}
          >
            ✅ {success}
          </div>
        )}

        {/* ------------------------- Add TA --------------------------- */}
        <div
          style={{
            background: "white",
            padding: "25px",
            borderRadius: "20px",
            marginBottom: "25px",
            boxShadow: "0 15px 45px rgba(0,0,0,0.25)",
          }}
        >
          <h2 style={{ color: "#764ba2", marginBottom: "15px" }}>
            ➕ Add New TA
          </h2>

          <form onSubmit={handleAddTA}>
            <div style={{ display: "grid", gap: "10px", maxWidth: "400px" }}>
              {["firstName", "lastName", "username", "password"].map((f) => (
                <input
                  key={f}
                  type={f === "password" ? "password" : "text"}
                  placeholder={f}
                  value={newTA[f]}
                  onChange={(e) =>
                    setNewTA({ ...newTA, [f]: e.target.value })
                  }
                  style={{
                    padding: "10px",
                    borderRadius: "10px",
                    border: "2px solid #e0e0e0",
                  }}
                />
              ))}
            </div>

            <button
              type="submit"
              style={{
                marginTop: "12px",
                padding: "10px 20px",
                borderRadius: "10px",
                border: "none",
                cursor: "pointer",
                background:
                  "linear-gradient(135deg, #667eea 0%, #764ba2 100%)",
                color: "white",
                fontWeight: 600,
              }}
            >
              Add TA
            </button>
          </form>
        </div>

        {/* ------------------------- Remove TA --------------------------- */}
        <div
          style={{
            background: "white",
            padding: "25px",
            borderRadius: "20px",
            marginBottom: "25px",
            boxShadow: "0 15px 45px rgba(0,0,0,0.25)",
          }}
        >
          <h2 style={{ color: "#764ba2", marginBottom: "15px" }}>
            ❌ Remove TA
          </h2>

          {tas.length === 0 ? (
            <p style={{ color: "#888", fontStyle: "italic" }}>
              No TA accounts found.
            </p>
          ) : (
            <div style={{ display: "grid", gap: "10px" }}>
              {tas.map((ta) => (
                <div
                  key={ta.username}
                  style={{
                    padding: "10px 15px",
                    borderRadius: "12px",
                    background: "rgba(240,240,255,0.6)",
                    border: "2px solid rgba(102,126,234,0.2)",
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                  }}
                >
                  <div>
                    <strong>{ta.username}</strong>{" "}
                    <span style={{ color: "#666" }}>
                      ({ta.firstName} {ta.lastName})
                    </span>
                  </div>
                  <button
                    onClick={() => handleRemoveTA(ta.username)}
                    style={{
                      padding: "6px 12px",
                      borderRadius: "10px",
                      background:
                        "linear-gradient(135deg, #ff6b6b 0%, #ee5a6f 100%)",
                      border: "none",
                      color: "white",
                      cursor: "pointer",
                      fontWeight: 600,
                    }}
                  >
                    Remove
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* ------------------------- Reset Password --------------------------- */}
        <div
          style={{
            background: "white",
            padding: "25px",
            borderRadius: "20px",
            boxShadow: "0 15px 45px rgba(0,0,0,0.25)",
          }}
        >
          <h2 style={{ color: "#764ba2", marginBottom: "15px" }}>
            🔑 Reset User Password
          </h2>

          <form onSubmit={handleResetPassword}>
            <div style={{ maxWidth: "400px", display: "grid", gap: "10px" }}>
              <input
                type="text"
                placeholder="Username"
                value={resetUser.username}
                onChange={(e) =>
                  setResetUser({ ...resetUser, username: e.target.value })
                }
                style={{
                  padding: "10px",
                  borderRadius: "10px",
                  border: "2px solid #e0e0e0",
                }}
              />
              <input
                type="password"
                placeholder="New Password"
                value={resetUser.password}
                onChange={(e) =>
                  setResetUser({ ...resetUser, password: e.target.value })
                }
                style={{
                  padding: "10px",
                  borderRadius: "10px",
                  border: "2px solid #e0e0e0",
                }}
              />
            </div>

            <button
              type="submit"
              style={{
                marginTop: "12px",
                padding: "10px 20px",
                borderRadius: "10px",
                border: "none",
                cursor: "pointer",
                background:
                  "linear-gradient(135deg, #667eea 0%, #764ba2 100%)",
                color: "white",
                fontWeight: 600,
              }}
            >
              Reset Password
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
