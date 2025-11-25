// client/src/pages/StudentDashboard.js

import { useEffect, useState } from "react";
import api from "../components/api";
import { useAuth } from "../components/AuthContext";
import { useNavigate } from "react-router-dom";

export default function StudentDashboard() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const [loading, setLoading] = useState(true);
  const [mySlots, setMySlots] = useState([]);
  const [availableSlots, setAvailableSlots] = useState([]);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // ---------------------------------------------------------
  // Load dashboard data
  // ---------------------------------------------------------
  const loadData = async () => {
    setLoading(true);
    setError("");
    setSuccess("");

    try {
      const [myRes, availRes] = await Promise.all([
        api.get("/student/my-slots"),
        api.get("/student/available-slots"),
      ]);

      setMySlots(myRes.data || []);
      setAvailableSlots(availRes.data || []);
    } catch (err) {
      console.error("Dashboard load error:", err);
      if (err.response?.status === 401) {
        logout();
        navigate("/login");
      } else setError("Failed to load student dashboard.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  // ---------------------------------------------------------
  // Helpers
  // ---------------------------------------------------------
  const formatDT = (iso) =>
    new Date(iso).toLocaleString(undefined, {
      dateStyle: "medium",
      timeStyle: "short",
    });

  // ---------------------------------------------------------
  // Handle Signup
  // ---------------------------------------------------------
  const handleSignup = async (item) => {
    const { slot, course, sheet } = item;

    if (
      !window.confirm(
        `Sign up for ${course.termCode} ${course.name} – ${sheet.assignmentName}?\n` +
          `Slot: ${formatDT(slot.startTime)}`
      )
    )
      return;

    setError("");
    setSuccess("");

    try {
      await api.post(`/student/signup/${slot.id}`);
      setSuccess("Successfully signed up!");
      loadData();
    } catch (err) {
      console.error("Signup error:", err);
      setError(err.response?.data?.error || "Signup failed");
    }
  };

  // ---------------------------------------------------------
  // Handle Leave
  // ---------------------------------------------------------
  const handleLeave = async (item) => {
    const { slot, course, sheet } = item;

    if (
      !window.confirm(
        `Leave slot for ${course.termCode} ${course.name} – ${sheet.assignmentName}?\n` +
          `Slot: ${formatDT(slot.startTime)}`
      )
    )
      return;

    setError("");
    setSuccess("");

    try {
      await api.post(`/student/leave/${slot.id}`);
      setSuccess("Successfully left the slot.");
      loadData();
    } catch (err) {
      console.error("Leave error:", err);
      setError(err.response?.data?.error || "Failed to leave slot.");
    }
  };

  // ---------------------------------------------------------
  // UI Rendering
  // ---------------------------------------------------------

  if (loading) {
    return (
      <div
        style={{
          minHeight: "100vh",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          fontSize: "1.3rem",
          color: "white",
          background: "linear-gradient(135deg, #667eea, #764ba2)",
        }}
      >
        ⏳ Loading Dashboard…
      </div>
    );
  }

  return (
    <div
      style={{
        minHeight: "100vh",
        background: "linear-gradient(135deg, #667eea, #764ba2)",
        padding: "40px 20px",
        position: "relative",
      }}
    >
      {/* Glow Background */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          background:
            "radial-gradient(circle at 20% 50%, rgba(120,119,198,0.3), transparent 55%), radial-gradient(circle at 80% 80%, rgba(118,75,162,0.3), transparent 55%)",
          pointerEvents: "none",
        }}
      />

      <div style={{ position: "relative", zIndex: 1, maxWidth: "1100px", margin: "0 auto" }}>

        {/* HEADER */}
        <div
          style={{
            background: "white",
            padding: "25px 30px",
            borderRadius: "20px",
            boxShadow: "0 20px 60px rgba(0,0,0,0.3)",
            marginBottom: "25px",
          }}
        >
          <h1
            style={{
              fontSize: "2rem",
              margin: 0,
              background: "linear-gradient(135deg, #667eea, #764ba2)",
              WebkitBackgroundClip: "text",
              WebkitTextFillColor: "transparent",
              fontWeight: "700",
            }}
          >
            🎓 Student Dashboard
          </h1>

          <p style={{ color: "#555" }}>
            Logged in as: <strong>{user.username}</strong>
          </p>

          <div style={{ display: "flex", gap: "10px", marginTop: "10px" }}>
            <button
              onClick={loadData}
              style={{
                padding: "8px 14px",
                borderRadius: "10px",
                background: "#f5f5f5",
                border: "2px solid #e0e0e0",
                cursor: "pointer",
                fontWeight: 600,
              }}
            >
              🔄 Refresh
            </button>

            <button
              onClick={() => { logout(); navigate("/login"); }}
              style={{
                padding: "8px 14px",
                borderRadius: "10px",
                background: "linear-gradient(135deg, #ff6b6b, #ee5a6f)",
                border: "none",
                color: "white",
                cursor: "pointer",
                fontWeight: 600,
              }}
            >
              🚪 Logout
            </button>
          </div>
        </div>

        {/* ERRORS / SUCCESS */}
        {error && (
          <div
            style={{
              background: "rgba(255,0,0,0.1)",
              color: "#900",
              border: "2px solid #e11",
              padding: "12px 18px",
              borderRadius: "12px",
              marginBottom: "15px",
            }}
          >
            ⚠️ {error}
          </div>
        )}

        {success && (
          <div
            style={{
              background: "rgba(0,255,120,0.1)",
              color: "#064",
              border: "2px solid #0b5",
              padding: "12px 18px",
              borderRadius: "12px",
              marginBottom: "15px",
            }}
          >
            ✅ {success}
          </div>
        )}

        {/* MY SLOTS */}
        <div
          style={{
            background: "white",
            padding: "25px",
            borderRadius: "20px",
            marginBottom: "25px",
            boxShadow: "0 15px 45px rgba(0,0,0,0.25)",
          }}
        >
          <h2 style={{ fontSize: "1.4rem", color: "#764ba2" }}>
            📌 Your Signed-Up Slots ({mySlots.length})
          </h2>

          {mySlots.length === 0 ? (
            <p style={{ color: "#888", fontStyle: "italic" }}>
              You have no slot signups.
            </p>
          ) : (
            <div style={{ display: "grid", gap: "15px" }}>
              {mySlots.map((item) => (
                <div
                  key={item.slot.id}
                  style={{
                    padding: "15px 20px",
                    borderRadius: "15px",
                    background: "rgba(240,240,255,0.6)",
                    border: "2px solid rgba(102,126,234,0.2)",
                  }}
                >
                  <h3 style={{ margin: 0, color: "#764ba2" }}>
                    {item.course.termCode} – {item.course.name}
                    {" | "}
                    <span style={{ color: "#444" }}>
                      {item.sheet.assignmentName}
                    </span>
                  </h3>

                  <p style={{ margin: "6px 0", color: "#444" }}>
                    ⏰ {formatDT(item.slot.startTime)} →{" "}
                    {formatDT(item.slot.endTime)}
                  </p>

                  {item.grade ? (
                    <p style={{ margin: "6px 0", color: "#2d8659" }}>
                      🟢 <strong>Grade:</strong> {item.grade.mark}  
                      (Bonus {item.grade.bonus}, Penalty {item.grade.penalty})
                      <br />
                      💬 <em>{item.grade.comment}</em>
                    </p>
                  ) : (
                    <p style={{ color: "#555", fontStyle: "italic" }}>
                      Not graded yet
                    </p>
                  )}

                  <button
                    onClick={() => handleLeave(item)}
                    style={{
                      marginTop: "10px",
                      padding: "8px 14px",
                      borderRadius: "10px",
                      background: "linear-gradient(135deg, #ff6b6b, #ee5a6f)",
                      color: "white",
                      border: "none",
                      cursor: "pointer",
                      fontWeight: 600,
                    }}
                  >
                    ❌ Leave Slot
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* AVAILABLE SLOTS */}
        <div
          style={{
            background: "white",
            padding: "25px",
            borderRadius: "20px",
            marginBottom: "25px",
            boxShadow: "0 15px 45px rgba(0,0,0,0.25)",
          }}
        >
          <h2 style={{ fontSize: "1.4rem", color: "#764ba2" }}>
            🕒 Slots Available to Sign Up ({availableSlots.length})
          </h2>

          {availableSlots.length === 0 ? (
            <p style={{ color: "#888", fontStyle: "italic" }}>
              No available slots right now.
            </p>
          ) : (
            <div style={{ display: "grid", gap: "15px" }}>
              {availableSlots.map((item) => (
                <div
                  key={item.slot.id}
                  style={{
                    padding: "15px 20px",
                    borderRadius: "15px",
                    background: "rgba(255,255,255,0.9)",
                    border: "2px solid rgba(102,126,234,0.2)",
                  }}
                >
                  <h3 style={{ margin: 0, color: "#764ba2" }}>
                    {item.course.termCode} – {item.course.name}
                    {" | "}
                    <span style={{ color: "#444" }}>
                      {item.sheet.assignmentName}
                    </span>
                  </h3>

                  <p style={{ margin: "6px 0", color: "#444" }}>
                    ⏰ {formatDT(item.slot.startTime)} →{" "}
                    {formatDT(item.slot.endTime)}
                  </p>

                  <p style={{ margin: "6px 0", color: "#444" }}>
                    👥 {item.slot.members.length}/{item.slot.maxMembers} signed up
                  </p>

                  <button
                    onClick={() => handleSignup(item)}
                    style={{
                      marginTop: "10px",
                      padding: "8px 14px",
                      borderRadius: "10px",
                      background: "linear-gradient(135deg, #667eea, #764ba2)",
                      color: "white",
                      border: "none",
                      cursor: "pointer",
                      fontWeight: 600,
                      boxShadow: "0 5px 18px rgba(102,126,234,0.4)",
                    }}
                  >
                    ✔ Sign Up
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
