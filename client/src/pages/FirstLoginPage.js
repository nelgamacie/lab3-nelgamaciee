import { useState } from "react";
import { useAuth } from "../components/AuthContext";
import api from "../components/api";
import { useNavigate } from "react-router-dom";

export default function FirstLoginPage() {
  const [oldPassword, setOldPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const { user } = useAuth();  // get current username from context
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");
  
    // FRONT-END VALIDATION
    if (oldPassword === newPassword) {
      setError("New password must be different from the old password.");
      return;
    }
  
    try {
      const res = await api.post("/auth/first-login-change", {
        username: user.username,
        oldPassword,
        newPassword
      });
  
      setSuccess("Password changed successfully. Redirecting to login...");
  
      setTimeout(() => navigate("/login"), 1500);
  
    } catch (err) {
      if (err.response?.data?.error) {
        setError(err.response.data.error);
      } else {
        setError("Failed to update password.");
      }
    }
  };
  

  return (
    <div style={{ padding: "20px" }}>
      <h1>First Login: Change Password</h1>

      {error && <p style={{ color: "red" }}>{error}</p>}
      {success && <p style={{ color: "green" }}>{success}</p>}

      <form onSubmit={handleSubmit} style={{ width: "250px", display: "flex", flexDirection: "column" }}>
        <label>Current Password:</label>
        <input
          type="password"
          value={oldPassword}
          onChange={(e) => setOldPassword(e.target.value)}
          required
        />

        <label>New Password:</label>
        <input
          type="password"
          value={newPassword}
          onChange={(e) => setNewPassword(e.target.value)}
          required
        />

        <button type="submit" style={{ marginTop: "10px" }}>Update Password</button>
      </form>
    </div>
  );
}
