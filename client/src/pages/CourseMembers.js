// client/src/pages/CourseMembers.js

import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import api from "../components/api";
import { useAuth } from "../components/AuthContext";

export default function CourseMembers() {
  const { courseId } = useParams(); // from URL /ta/course/:courseId/members
  const navigate = useNavigate();
  const { user, logout } = useAuth();

  const [course, setCourse] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // single member form
  const [memberForm, setMemberForm] = useState({
    firstName: "",
    lastName: "",
    username: "",
    password: ""
  });

  // CSV bulk add
  const [csvText, setCsvText] = useState("");

  // For delete confirmation modal
  const [deletingUsername, setDeletingUsername] = useState(null);

  // ---------------------------------------------------------------------------
  // Load course + members
  // NOTE: we reuse /secure/course (all courses) and pick the one we need
  // to avoid changing backend.
  // ---------------------------------------------------------------------------
  const loadCourse = async () => {
    setLoading(true);
    setError("");
    setSuccess("");
    try {
      const res = await api.get("/secure/course");
      const courses = res.data || [];
      const found = courses.find((c) => c.id === Number(courseId));
      if (!found) {
        setError("Course not found");
        setCourse(null);
      } else {
        // Ensure members array exists
        if (!found.members) found.members = [];
        setCourse(found);
      }
    } catch (err) {
      console.error("Error loading course:", err);
      if (err.response?.status === 401) {
        setError("Unauthorized. Please log in again.");
        logout();
        navigate("/login");
      } else if (err.response?.data?.error) {
        setError(err.response.data.error);
      } else {
        setError("Failed to load course");
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCourse();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [courseId]);

  // ---------------------------------------------------------------------------
  // Handle add single member
  // POST /secure/course/:id/member
  // ---------------------------------------------------------------------------
  const handleAddMember = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");

    const { firstName, lastName, username, password } = memberForm;
    if (
      !firstName.trim() ||
      !lastName.trim() ||
      !username.trim() ||
      !password.trim()
    ) {
      setError("All fields are required for adding a member");
      return;
    }

    const confirmed = window.confirm(
      `Add member ${firstName} ${lastName} (${username}) to course ${course?.termCode} ${course?.name}?`
    );
    if (!confirmed) return;

    try {
      await api.post(`/secure/course/${courseId}/member`, {
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        username: username.trim(),
        password: password.trim()
      });
      setSuccess("Member added successfully");
      setMemberForm({
        firstName: "",
        lastName: "",
        username: "",
        password: ""
      });
      // reload course to refresh members list
      await loadCourse();
    } catch (err) {
      console.error("Error adding member:", err);
      if (err.response?.data?.error) {
        setError(err.response.data.error);
      } else {
        setError("Failed to add member");
      }
    }
  };

  // ---------------------------------------------------------------------------
  // Handle delete member
  // DELETE /secure/course/:id/member/:username
  // ---------------------------------------------------------------------------
  const confirmDeleteMember = (username) => {
    setError("");
    setSuccess("");
    setDeletingUsername(username);
  };

const handleDeleteMember = async (username) => {
  setError("");
  setSuccess("");

  const confirmed = window.confirm(
    `Are you sure you want to remove ${username} from this course?`
  );
  if (!confirmed) return;

  try {
    await api.delete(
      `/secure/course/${courseId}/member/${encodeURIComponent(username)}`
    );
    setSuccess(`Member ${username} removed`);
    loadCourse();
  } catch (err) {
    console.error("Error deleting member:", err);
    setError(err.response?.data?.error || "Failed to delete member");
  }
};


  // ---------------------------------------------------------------------------
  // Handle CSV bulk add
  // POST /secure/course/:id/members-csv  { csv: "..." }
  // ---------------------------------------------------------------------------
  const handleCsvSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");

    if (!csvText.trim()) {
      setError("Please paste CSV content before submitting");
      return;
    }

    const confirmed = window.confirm(
      "Add all NEW members from this CSV to the course?"
    );
    if (!confirmed) return;

    try {
      const res = await api.post(`/secure/course/${courseId}/members-csv`, {
        csv: csvText
      });
      setSuccess(`CSV processed. Added ${res.data.added || 0} members.`);
      setCsvText("");
      await loadCourse();
    } catch (err) {
      console.error("Error processing CSV:", err);
      if (err.response?.data?.error) {
        setError(err.response.data.error);
      } else {
        setError("Failed to process CSV");
      }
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
        ⏳ Loading course members...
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

  const members = course.members || [];

  return (
    <div
      style={{
        minHeight: "100vh",
        background: "linear-gradient(135deg, #667eea 0%, #764ba2 100%)",
        padding: "40px 20px",
        position: "relative"
      }}
    >
      {/* Backdrop */}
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
              👥 Manage Members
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

        {/* Add single member */}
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
            ➕ Add Single Member
          </h2>
          <form onSubmit={handleAddMember}>
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
                gap: "15px",
                marginBottom: "15px"
              }}
            >
              <div>
                <label
                  style={{
                    display: "block",
                    marginBottom: "6px",
                    color: "#764ba2",
                    fontWeight: "600"
                  }}
                >
                  First Name *
                </label>
                <input
                  type="text"
                  value={memberForm.firstName}
                  onChange={(e) =>
                    setMemberForm({
                      ...memberForm,
                      firstName: e.target.value
                    })
                  }
                  style={{
                    width: "100%",
                    padding: "10px",
                    borderRadius: "8px",
                    border: "2px solid #e0e0e0",
                    outline: "none"
                  }}
                />
              </div>
              <div>
                <label
                  style={{
                    display: "block",
                    marginBottom: "6px",
                    color: "#764ba2",
                    fontWeight: "600"
                  }}
                >
                  Last Name *
                </label>
                <input
                  type="text"
                  value={memberForm.lastName}
                  onChange={(e) =>
                    setMemberForm({
                      ...memberForm,
                      lastName: e.target.value
                    })
                  }
                  style={{
                    width: "100%",
                    padding: "10px",
                    borderRadius: "8px",
                    border: "2px solid #e0e0e0",
                    outline: "none"
                  }}
                />
              </div>
              <div>
                <label
                  style={{
                    display: "block",
                    marginBottom: "6px",
                    color: "#764ba2",
                    fontWeight: "600"
                  }}
                >
                  Username *
                </label>
                <input
                  type="text"
                  value={memberForm.username}
                  onChange={(e) =>
                    setMemberForm({
                      ...memberForm,
                      username: e.target.value
                    })
                  }
                  style={{
                    width: "100%",
                    padding: "10px",
                    borderRadius: "8px",
                    border: "2px solid #e0e0e0",
                    outline: "none"
                  }}
                />
              </div>
              <div>
                <label
                  style={{
                    display: "block",
                    marginBottom: "6px",
                    color: "#764ba2",
                    fontWeight: "600"
                  }}
                >
                  Password *
                </label>
                <input
                  type="password"
                  value={memberForm.password}
                  onChange={(e) =>
                    setMemberForm({
                      ...memberForm,
                      password: e.target.value
                    })
                  }
                  style={{
                    width: "100%",
                    padding: "10px",
                    borderRadius: "8px",
                    border: "2px solid #e0e0e0",
                    outline: "none"
                  }}
                />
              </div>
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
              Add Member
            </button>
          </form>
        </div>

        {/* Bulk CSV */}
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
              marginBottom: "10px"
            }}
          >
            📄 Bulk Add via CSV
          </h2>
          <p
            style={{
              color: "#666",
              fontSize: "0.9rem",
              marginBottom: "10px"
            }}
          >
            Format: <code>last-name, first-name, user-name, password</code> one
            per line.
          </p>
          <form onSubmit={handleCsvSubmit}>
            <textarea
              value={csvText}
              onChange={(e) => setCsvText(e.target.value)}
              rows={6}
              placeholder={`Example:
Doe, John, jdoe, Password123!
Smith, Jane, jsmith, Abc123!!`}
              style={{
                width: "100%",
                padding: "10px",
                borderRadius: "10px",
                border: "2px solid #e0e0e0",
                resize: "vertical",
                marginBottom: "10px"
              }}
            />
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
              Process CSV
            </button>
          </form>
        </div>

        {/* Members list */}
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
            📋 Current Members ({members.length})
          </h2>
          {members.length === 0 ? (
            <p style={{ color: "#999", fontStyle: "italic" }}>
              No members in this course yet.
            </p>
          ) : (
            <div style={{ overflowX: "auto" }}>
              <table
                style={{
                  width: "100%",
                  borderCollapse: "collapse",
                  fontSize: "0.95rem"
                }}
              >
                <thead>
                  <tr
                    style={{
                      background:
                        "linear-gradient(135deg, rgba(102,126,234,0.1) 0%, rgba(118,75,162,0.1) 100%)"
                    }}
                  >
                    <th
                      style={{
                        textAlign: "left",
                        padding: "10px",
                        borderBottom: "2px solid #e0e0e0"
                      }}
                    >
                      Username
                    </th>
                    <th
                      style={{
                        textAlign: "left",
                        padding: "10px",
                        borderBottom: "2px solid #e0e0e0"
                      }}
                    >
                      First Name
                    </th>
                    <th
                      style={{
                        textAlign: "left",
                        padding: "10px",
                        borderBottom: "2px solid #e0e0e0"
                      }}
                    >
                      Last Name
                    </th>
                    <th
                      style={{
                        textAlign: "right",
                        padding: "10px",
                        borderBottom: "2px solid #e0e0e0"
                      }}
                    >
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {members.map((m) => (
                    <tr key={m.username}>
                      <td style={{ padding: "10px", borderBottom: "1px solid #f0f0f0" }}>
                        {m.username}
                      </td>
                      <td style={{ padding: "10px", borderBottom: "1px solid #f0f0f0" }}>
                        {m.firstName}
                      </td>
                      <td style={{ padding: "10px", borderBottom: "1px solid #f0f0f0" }}>
                        {m.lastName}
                      </td>
                      <td
                        style={{
                          padding: "10px",
                          borderBottom: "1px solid #f0f0f0",
                          textAlign: "right"
                        }}
                      >
                        <button
  onClick={() => handleDeleteMember(m.username)}
  style={{
    padding: "8px 18px",
    background: "linear-gradient(135deg, #ff6b6b 0%, #ee5a6f 100%)",
    color: "white",
    border: "none",
    borderRadius: "10px",
    cursor: "pointer",
    fontSize: "0.9rem",
    fontWeight: "600",
    boxShadow: "0 4px 12px rgba(255, 107, 107, 0.3)",
    transition: "all 0.25s ease"
  }}
  onMouseOver={(e) => {
    e.target.style.transform = "translateY(-2px)";
    e.target.style.boxShadow = "0 6px 18px rgba(255, 107, 107, 0.45)";
  }}
  onMouseOut={(e) => {
    e.target.style.transform = "translateY(0)";
    e.target.style.boxShadow = "0 4px 12px rgba(255, 107, 107, 0.3)";
  }}
>
  🗑 Remove
</button>

                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        
      </div>
    </div>
  );
}
