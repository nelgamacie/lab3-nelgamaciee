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
        // Save username temporarily (for first-login page)
        localStorage.setItem("firstLoginUser", username);
        navigate("/first-login");
        return;
      }

      // Normal login flow
      login(res.data.token, res.data.role);

      if (res.data.role === "TA" || res.data.role === "Admin") {
        navigate("/ta");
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
    <div style={{ padding: "20px" }}>
      <h1>Login</h1>

      {error && <p style={{ color: "red" }}>{error}</p>}

      <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", width: "250px" }}>
        <label>Username:</label>
        <input 
          type="text"
          value={username}
          onChange={(e) => setUsername(e.target.value)}
          required
        />

        <label>Password:</label>
        <input 
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
        />

        <button type="submit" style={{ marginTop: "10px" }}>
          Login
        </button>
      </form>
    </div>
  );
}
