// client/src/pages/CourseSheets.js

import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import api from "../components/api";
import { useAuth } from "../components/AuthContext";

export default function CourseSheets() {
  const { courseId } = useParams(); // /ta/course/:courseId/sheets
  const navigate = useNavigate();
  const { user, logout } = useAuth();

  const [course, setCourse] = useState(null);
  const [sheets, setSheets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [sheetName, setSheetName] = useState("");      // add single sheet
  const [deletingSheet, setDeletingSheet] = useState(null); // which sheet is being deleted

  // ---------------------------------------------------------------------------
  // Load course + its sheets from backend
  // GET /secure/course/:id/sheets
  // ---------------------------------------------------------------------------
  const loadData = async () => {
    setLoading(true);
    setError("");
    setSuccess("");

    try {
      const res = await api.get(`/secure/course/${courseId}/sheets`);
      setCourse(res.data.course);
      setSheets(res.data.sheets || []);
    } catch (err) {
      console.error("Error loading course sheets:", err);
      if (err.response?.status === 401) {
        setError("Unauthorized. Please log in again.");
        logout();
        navigate("/login");
      } else if (err.response?.data?.error) {
        setError(err.response.data.error);
      } else {
        setError("Failed to load course sheets");
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [courseId]);

  // ---------------------------------------------------------------------------
  // Add signup sheet
  // POST /secure/course/:id/sheet  { assignmentName }
  // ---------------------------------------------------------------------------
  const handleAddSheet = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");

    const name = sheetName.trim();
    if (!name) {
      setError("Assignment name is required");
      return;
    }

    const confirmed = window.confirm(
      `Create signup sheet "${name}" for course ${course?.termCode} ${course?.name}?`
    );
    if (!confirmed) return;

    try {
      await api.post(`/secure/course/${courseId}/sheet`, {
        assignmentName: name
      });
      setSuccess(`Signup sheet "${name}" created.`);
      setSheetName("");
      await loadData();
    } catch (err) {
      console.error("Error creating sheet:", err);
      if (err.response?.data?.error) {
        setError(err.response.data.error);
      } else {
        setError("Failed to create signup sheet");
      }
    }
  };

  // ---------------------------------------------------------------------------
  // Delete signup sheet
  // DELETE /secure/course/:id/sheet/:sheetId
  // ---------------------------------------------------------------------------
  const startDeleteSheet = (sheet) => {
    setError("");
    setSuccess("");
    setDeletingSheet(sheet);
  };

  const handleConfirmDeleteSheet = async () => {
    if (!deletingSheet) return;

    const confirmed = window.confirm(
      `Are you sure you want to delete signup sheet "${deletingSheet.assignmentName}"?`
    );
    if (!confirmed) {
      setDeletingSheet(null);
      return;
    }

    try {
      await api.delete(
        `/secure/course/${courseId}/sheet/${deletingSheet.id}`
      );
      setSuccess(
        `Signup sheet "${deletingSheet.assignmentName}" deleted successfully.`
      );
      setDeletingSheet(null);
      await loadData();
    } catch (err) {
      console.error("Error deleting sheet:", err);
      if (err.response?.data?.error) {
        setError(err.response.data.error);
      } else {
        setError("Failed to delete signup sheet");
      }
      setDeletingSheet(null);
    }
  };

  // ---------------------------------------------------------------------------
  // Render
  // ---------------------------------------------------------------------------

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
          fontSize: "1.3rem"
        }}
      >
        ⏳ Loading signup sheets...
      </div>
    );
  }

  if (!course) {
    return (
      <div
        style={{
          minHeight: "100vh",
          padding: "40px 20px",
          background: "linear-gradient(135deg, #667eea 0%, #764ba2 100%)"
        }}
      >
        <div
          style={{
            maxWidth: "800px",
            margin: "0 auto",
            background: "white",
            borderRadius: "20px",
            padding: "30px",
            boxShadow: "0 20px 60px rgba(0,0,0,0.3)"
          }}
        >
          <h2 style={{ color: "#764ba2", marginBottom: "10px" }}>
            Course not found
          </h2>
          {error && (
            <p style={{ color: "#d63031", marginBottom: "20px" }}>{error}</p>
          )}
          <button
            onClick={() => navigate("/ta")}
            style={{
              padding: "10px 20px",
              background: "linear-gradient(135deg, #667eea 0%, #764ba2 100%)",
              color: "white",
              border: "none",
              borderRadius: "10px",
              cursor: "pointer",
              fontWeight: "600"
            }}
          >
            ← Back to TA Dashboard
          </button>

        </div>
      </div>
    );
  }

  return (
    <div
      style={{
        minHeight: "100vh",
        background: "linear-gradient(135deg, #667eea 0%, #764ba2 100%)",
        padding: "40px 20px",
        position: "relative"
      }}
    >
      {/* Background */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          background:
            "radial-gradient(circle at 20% 50%, rgba(120,119,198,0.3) 0%, transparent 50%), radial-gradient(circle at 80% 80%, rgba(118,75,162,0.3) 0%, transparent 50%)",
          pointerEvents: "none"
        }}
      />

      <div
        style={{
          position: "relative",
          zIndex: 1,
          maxWidth: "1100px",
          margin: "0 auto"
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
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center"
          }}
        >
          <div>
            <h1
              style={{
                fontSize: "2rem",
                marginBottom: "5px",
                background:
                  "linear-gradient(135deg, #667eea 0%, #764ba2 100%)",
                WebkitBackgroundClip: "text",
                WebkitTextFillColor: "transparent",
                fontWeight: "700"
              }}
            >
              📝 Manage Sign-up Sheets
            </h1>
            <p style={{ color: "#666", margin: 0 }}>
              {course.termCode} – {course.name} (Section {course.section})
            </p>
            <p style={{ color: "#999", fontSize: "0.9rem", marginTop: "4px" }}>
              Logged in as: {user?.username} ({user?.role})
            </p>
          </div>
          <div style={{ display: "flex", gap: "10px" }}>
            <button
              onClick={() => navigate("/ta")}
              style={{
                padding: "10px 20px",
                background: "#f5f5f5",
                color: "#666",
                border: "2px solid #e0e0e0",
                borderRadius: "10px",
                cursor: "pointer",
                fontWeight: "600"
              }}
            >
              ← Back to TA Dashboard
            </button>
          </div>
        </div>

        {/* Messages */}
        {error && (
          <div
            style={{
              background:
                "linear-gradient(135deg, rgba(255,107,107,0.1) 0%, rgba(238,90,111,0.1) 100%)",
              border: "2px solid #ff6b6b",
              borderRadius: "12px",
              padding: "12px 18px",
              marginBottom: "15px",
              color: "#d63031",
              fontWeight: "500"
            }}
          >
            ⚠️ {error}
          </div>
        )}
        {success && (
          <div
            style={{
              background:
                "linear-gradient(135deg, rgba(46,213,115,0.1) 0%, rgba(39,174,96,0.1) 100%)",
              border: "2px solid #2ed573",
              borderRadius: "12px",
              padding: "12px 18px",
              marginBottom: "15px",
              color: "#00b894",
              fontWeight: "500"
            }}
          >
            ✅ {success}
          </div>
        )}

        {/* Add sheet */}
        <div
          style={{
            background: "rgba(255,255,255,0.95)",
            borderRadius: "20px",
            padding: "25px",
            marginBottom: "25px",
            boxShadow: "0 15px 45px rgba(0,0,0,0.25)"
          }}
        >
          <h2
            style={{
              fontSize: "1.4rem",
              color: "#764ba2",
              marginBottom: "15px"
            }}
          >
            ➕ Add Sign-up Sheet
          </h2>
          <form onSubmit={handleAddSheet}>
            <div style={{ maxWidth: "400px", marginBottom: "15px" }}>
              <label
                style={{
                  display: "block",
                  marginBottom: "6px",
                  color: "#764ba2",
                  fontWeight: "600"
                }}
              >
                Assignment Name *
              </label>
              <input
                type="text"
                value={sheetName}
                onChange={(e) => setSheetName(e.target.value)}
                placeholder="e.g., Lab 1 Demo, Assignment 2 Interview"
                style={{
                  width: "100%",
                  padding: "10px",
                  borderRadius: "8px",
                  border: "2px solid #e0e0e0",
                  outline: "none"
                }}
              />
            </div>
            <button
              type="submit"
              style={{
                padding: "10px 24px",
                background: "linear-gradient(135deg, #667eea 0%, #764ba2 100%)",
                color: "white",
                border: "none",
                borderRadius: "10px",
                cursor: "pointer",
                fontWeight: "600",
                boxShadow: "0 6px 20px rgba(102,126,234,0.4)"
              }}
            >
              Create Sign-up Sheet
            </button>
          </form>
        </div>

        {/* Existing sheets list */}
        <div
          style={{
            background: "rgba(255,255,255,0.95)",
            borderRadius: "20px",
            padding: "25px",
            marginBottom: "25px",
            boxShadow: "0 15px 45px rgba(0,0,0,0.25)"
          }}
        >
          <h2
            style={{
              fontSize: "1.4rem",
              color: "#764ba2",
              marginBottom: "15px"
            }}
          >
            📋 Existing Sign-up Sheets ({sheets.length})
          </h2>

          {sheets.length === 0 ? (
            <p style={{ color: "#999", fontStyle: "italic" }}>
              No sign-up sheets for this course yet.
            </p>
          ) : (
            <div style={{ display: "grid", gap: "15px" }}>
              {sheets.map((sheet) => (
                <div
                  key={sheet.id}
                  style={{
                    padding: "15px 20px",
                    borderRadius: "15px",
                    border: "2px solid rgba(102,126,234,0.2)",
                    background:
                      "linear-gradient(135deg, rgba(102,126,234,0.05) 0%, rgba(118,75,162,0.05) 100%)",
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center"
                  }}
                >
                  <div>
                    <h3
                      style={{
                        margin: 0,
                        marginBottom: "4px",
                        fontSize: "1.1rem",
                        color: "#764ba2"
                      }}
                    >
                      {sheet.assignmentName}
                    </h3>
                    <p
                      style={{
                        margin: 0,
                        color: "#999",
                        fontSize: "0.9rem"
                      }}
                    >
                      Sheet ID: {sheet.id}
                    </p>
                  </div>
                  <div style={{ display: "flex", gap: "10px" }}>
                    {/* Placeholder for slots page later */}
                    {<div style={{ display: "flex", gap: "10px" }}>
  <button
  onClick={() => navigate(`/ta/course/${courseId}/sheet/${sheet.id}/slots`)}
  style={{
    padding: "8px 16px",
    background: "linear-gradient(135deg, #667eea 0%, #764ba2 100%)",
    color: "white",
    border: "none",
    borderRadius: "10px",
    cursor: "pointer",
    fontWeight: "600",
    fontSize: "0.9rem",
    boxShadow: "0 6px 18px rgba(102,126,234,0.4)"
  }}
>
  🕒 Manage Slots
</button>

<button onClick={() => navigate(`/ta/grade/${sheet.id}`)}>
  Grade
</button>



</div>
}
                    <button
                      onClick={() => startDeleteSheet(sheet)}
                      style={{
                        padding: "8px 16px",
                        background:
                          "linear-gradient(135deg, #ff6b6b 0%, #ee5a6f 100%)",
                        color: "white",
                        border: "none",
                        borderRadius: "10px",
                        cursor: "pointer",
                        fontWeight: "600",
                        fontSize: "0.9rem",
                        boxShadow: "0 6px 18px rgba(255,107,107,0.4)"
                      }}
                    >
                      🗑️ Delete
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Delete confirmation overlay (plus browser confirm) */}
        {deletingSheet && (
          <div
            style={{
              position: "fixed",
              inset: 0,
              background: "rgba(0,0,0,0.4)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              zIndex: 1000
            }}
          >
            <div
              style={{
                background: "white",
                padding: "30px",
                borderRadius: "16px",
                maxWidth: "420px",
                width: "90%",
                boxShadow: "0 20px 60px rgba(0,0,0,0.5)"
              }}
            >
              <h3
                style={{
                  marginBottom: "10px",
                  color: "#764ba2",
                  fontSize: "1.2rem"
                }}
              >
                Deleting sign-up sheet…
              </h3>
              <p style={{ color: "#666", marginBottom: "20px" }}>
                You will be asked to confirm in the browser dialog before{" "}
                <strong>{deletingSheet.assignmentName}</strong> is removed.
              </p>
              <div style={{ display: "flex", gap: "10px", justifyContent: "flex-end" }}>
                <button
                  onClick={() => setDeletingSheet(null)}
                  style={{
                    padding: "8px 16px",
                    background: "#f5f5f5",
                    color: "#666",
                    borderRadius: "10px",
                    border: "2px solid #e0e0e0",
                    cursor: "pointer",
                    fontWeight: "600"
                  }}
                >
                  Close
                </button>
                <button
                  onClick={handleConfirmDeleteSheet}
                  style={{
                    padding: "8px 16px",
                    background:
                      "linear-gradient(135deg, #ff6b6b 0%, #ee5a6f 100%)",
                    color: "white",
                    borderRadius: "10px",
                    border: "none",
                    cursor: "pointer",
                    fontWeight: "600"
                  }}
                >
                  Continue
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
