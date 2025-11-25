import { useState, useEffect } from "react";
import { useAuth } from "../components/AuthContext";
import api from "../components/api";
import { useNavigate } from "react-router-dom";



export default function TADashboard() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // Create course state
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [createForm, setCreateForm] = useState({
    termCode: "",
    name: "",
    section: ""
  });

  // Modify course state
  const [editingCourse, setEditingCourse] = useState(null);
  const [editForm, setEditForm] = useState({
    termCode: "",
    name: "",
    section: ""
  });

  // Delete course state
  const [deletingCourse, setDeletingCourse] = useState(null);

  useEffect(() => {
    loadCourses(true); // Show loading spinner on initial load
  }, []);

  const loadCourses = async (showLoading = false) => {
    if (showLoading) {
      setLoading(true);
    }
    try {
      const res = await api.get("/secure/course");
      console.log("Courses loaded:", res.data);
      const coursesData = res.data || [];
      setCourses(coursesData);
      setError(""); // Clear any previous errors
      console.log("Courses state updated, count:", coursesData.length);
    } catch (err) {
      console.error("Error loading courses:", err);
      console.error("Error response:", err.response);
      if (err.response?.data?.error) {
        setError(err.response.data.error);
      } else if (err.response?.status === 401) {
        setError("Unauthorized. Please log in again.");
        logout();
        navigate("/login");
      } else {
        setError("Failed to load courses: " + (err.message || "Unknown error"));
      }
    } finally {
      if (showLoading) {
        setLoading(false);
      }
    }
  };

  const handleCreateCourse = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");

    if (!createForm.termCode.trim() || !createForm.name.trim() || !createForm.section.trim()) {
      setError("All fields are required");
      return;
    }

    try {
      const res = await api.post("/secure/course", {
        termCode: createForm.termCode.trim(),
        name: createForm.name.trim(),
        section: createForm.section.trim()
      });
      console.log("Course created:", res.data);
      setSuccess("Course created successfully!");
      setCreateForm({ termCode: "", name: "", section: "" });
      setShowCreateForm(false);
      setError(""); // Clear any errors
      // Reload courses - don't show loading spinner for this refresh
      setTimeout(() => {
        loadCourses(false);
      }, 200); // Small delay to ensure backend has saved
    } catch (err) {
      console.error("Error creating course:", err);
      if (err.response?.data?.error) {
        setError(err.response.data.error);
      } else {
        setError("Failed to create course: " + (err.message || "Unknown error"));
      }
      setSuccess(""); // Clear success message on error
    }
  };

  const handleEditCourse = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");

    const course = courses.find(c => c.id === editingCourse);
    if (!course) return;

    const hasSheets = course.hasSheets;

    if (hasSheets) {
      // Only name can be edited
      if (!editForm.name.trim()) {
        setError("Course name is required");
        return;
      }
    } else {
      // All fields required
      if (!editForm.termCode.trim() || !editForm.name.trim() || !editForm.section.trim()) {
        setError("All fields are required");
        return;
      }
    }

    try {
      await api.put(`/secure/course/${editingCourse}`, {
        termCode: editForm.termCode.trim(),
        name: editForm.name.trim(),
        section: editForm.section.trim()
      });
      setSuccess("Course updated successfully!");
      setEditingCourse(null);
      setEditForm({ termCode: "", name: "", section: "" });
      setTimeout(() => {
        loadCourses(false);
      }, 200);
    } catch (err) {
      if (err.response?.data?.error) {
        setError(err.response.data.error);
      } else {
        setError("Failed to update course");
      }
    }
  };

  const handleDeleteCourse = async () => {
    if (!deletingCourse) return;

    setError("");
    setSuccess("");

    try {
      await api.delete(`/secure/course/${deletingCourse}`);
      setSuccess("Course deleted successfully!");
      setDeletingCourse(null);
      setTimeout(() => {
        loadCourses(false);
      }, 200);
    } catch (err) {
      if (err.response?.data?.error) {
        setError(err.response.data.error);
      } else {
        setError("Failed to delete course");
      }
      setDeletingCourse(null);
    }
  };

  const startEdit = (course) => {
    setEditingCourse(course.id);
    setEditForm({
      termCode: course.termCode,
      name: course.name,
      section: course.section
    });
    setError("");
    setSuccess("");
  };

  const cancelEdit = () => {
    setEditingCourse(null);
    setEditForm({ termCode: "", name: "", section: "" });
  };

  return (
    <div style={{
      minHeight: "100vh",
      background: "linear-gradient(135deg, #667eea 0%, #764ba2 100%)",
      padding: "40px 20px",
      position: "relative"
    }}>
      {/* Decorative background */}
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
        maxWidth: "1200px",
        margin: "0 auto"
      }}>
        {/* Header */}
        <div style={{
          background: "rgba(255, 255, 255, 0.95)",
          borderRadius: "20px",
          padding: "30px 40px",
          marginBottom: "30px",
          boxShadow: "0 20px 60px rgba(0, 0, 0, 0.3)",
          backdropFilter: "blur(10px)",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center"
        }}>
          <div>
            <h1 style={{
              fontSize: "2.5rem",
              marginBottom: "10px",
              background: "linear-gradient(135deg, #667eea 0%, #764ba2 100%)",
              WebkitBackgroundClip: "text",
              WebkitTextFillColor: "transparent",
              backgroundClip: "text",
              fontWeight: "700"
            }}>
              👨‍🏫 TA Dashboard
            </h1>
            <p style={{ color: "#666", fontSize: "1rem" }}>
              Welcome, {user?.username}
            </p>
          </div>
          <button
            onClick={logout}
            style={{
              padding: "12px 25px",
              background: "linear-gradient(135deg, #ff6b6b 0%, #ee5a6f 100%)",
              color: "white",
              border: "none",
              borderRadius: "12px",
              cursor: "pointer",
              fontWeight: "600",
              transition: "all 0.3s ease",
              boxShadow: "0 8px 25px rgba(255, 107, 107, 0.4)"
            }}
            onMouseOver={(e) => {
              e.target.style.transform = "translateY(-2px)";
              e.target.style.boxShadow = "0 12px 35px rgba(255, 107, 107, 0.6)";
            }}
            onMouseOut={(e) => {
              e.target.style.transform = "translateY(0)";
              e.target.style.boxShadow = "0 8px 25px rgba(255, 107, 107, 0.4)";
            }}
          >
            Logout
          </button>
        </div>

        {/* Messages */}
        {error && (
          <div style={{
            background: "linear-gradient(135deg, rgba(255, 107, 107, 0.1) 0%, rgba(238, 90, 111, 0.1) 100%)",
            border: "2px solid #ff6b6b",
            borderRadius: "12px",
            padding: "15px 20px",
            marginBottom: "20px",
            color: "#d63031",
            fontWeight: "500"
          }}>
            ⚠️ {error}
          </div>
        )}

        {success && (
          <div style={{
            background: "linear-gradient(135deg, rgba(46, 213, 115, 0.1) 0%, rgba(39, 174, 96, 0.1) 100%)",
            border: "2px solid #2ed573",
            borderRadius: "12px",
            padding: "15px 20px",
            marginBottom: "20px",
            color: "#00b894",
            fontWeight: "500"
          }}>
            ✅ {success}
          </div>
        )}

        {/* Create Course Section */}
        <div style={{
          background: "rgba(255, 255, 255, 0.95)",
          borderRadius: "20px",
          padding: "30px",
          marginBottom: "30px",
          boxShadow: "0 20px 60px rgba(0, 0, 0, 0.3)",
          backdropFilter: "blur(10px)"
        }}>
          <div style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            marginBottom: "20px"
          }}>
            <h2 style={{
              fontSize: "1.8rem",
              color: "#764ba2",
              fontWeight: "600"
            }}>
              📚 Course Management
            </h2>
            <button
              onClick={() => {
                setShowCreateForm(!showCreateForm);
                setError("");
                setSuccess("");
              }}
              style={{
                padding: "12px 25px",
                background: showCreateForm
                  ? "linear-gradient(135deg, #ff6b6b 0%, #ee5a6f 100%)"
                  : "linear-gradient(135deg, #667eea 0%, #764ba2 100%)",
                color: "white",
                border: "none",
                borderRadius: "12px",
                cursor: "pointer",
                fontWeight: "600",
                transition: "all 0.3s ease",
                boxShadow: "0 8px 25px rgba(102, 126, 234, 0.4)"
              }}
              onMouseOver={(e) => {
                e.target.style.transform = "translateY(-2px)";
              }}
              onMouseOut={(e) => {
                e.target.style.transform = "translateY(0)";
              }}
            >
              {showCreateForm ? "✖ Cancel" : "➕ Create Course"}
            </button>
          </div>

          {showCreateForm && (
            <form onSubmit={handleCreateCourse} style={{
              background: "linear-gradient(135deg, rgba(102, 126, 234, 0.05) 0%, rgba(118, 75, 162, 0.05) 100%)",
              padding: "25px",
              borderRadius: "15px",
              border: "2px solid rgba(102, 126, 234, 0.2)"
            }}>
              <h3 style={{ marginBottom: "20px", color: "#764ba2", fontSize: "1.3rem" }}>
                Create New Course
              </h3>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: "20px", marginBottom: "20px" }}>
                <div>
                  <label style={{
                    display: "block",
                    marginBottom: "8px",
                    color: "#764ba2",
                    fontWeight: "600"
                  }}>
                    Term Code *
                  </label>
                  <input
                    type="text"
                    value={createForm.termCode}
                    onChange={(e) => setCreateForm({ ...createForm, termCode: e.target.value })}
                    placeholder="e.g., F2024"
                    required
                    style={{
                      width: "100%",
                      padding: "12px",
                      border: "2px solid #e0e0e0",
                      borderRadius: "10px",
                      fontSize: "1rem",
                      outline: "none",
                      transition: "all 0.3s ease"
                    }}
                    onFocus={(e) => {
                      e.target.style.borderColor = "#667eea";
                      e.target.style.boxShadow = "0 0 0 4px rgba(102, 126, 234, 0.1)";
                    }}
                    onBlur={(e) => {
                      e.target.style.borderColor = "#e0e0e0";
                      e.target.style.boxShadow = "none";
                    }}
                  />
                </div>
                <div>
                  <label style={{
                    display: "block",
                    marginBottom: "8px",
                    color: "#764ba2",
                    fontWeight: "600"
                  }}>
                    Course Name *
                  </label>
                  <input
                    type="text"
                    value={createForm.name}
                    onChange={(e) => setCreateForm({ ...createForm, name: e.target.value })}
                    placeholder="e.g., Introduction to CS"
                    required
                    style={{
                      width: "100%",
                      padding: "12px",
                      border: "2px solid #e0e0e0",
                      borderRadius: "10px",
                      fontSize: "1rem",
                      outline: "none",
                      transition: "all 0.3s ease"
                    }}
                    onFocus={(e) => {
                      e.target.style.borderColor = "#667eea";
                      e.target.style.boxShadow = "0 0 0 4px rgba(102, 126, 234, 0.1)";
                    }}
                    onBlur={(e) => {
                      e.target.style.borderColor = "#e0e0e0";
                      e.target.style.boxShadow = "none";
                    }}
                  />
                </div>
                <div>
                  <label style={{
                    display: "block",
                    marginBottom: "8px",
                    color: "#764ba2",
                    fontWeight: "600"
                  }}>
                    Section *
                  </label>
                  <input
                    type="text"
                    value={createForm.section}
                    onChange={(e) => setCreateForm({ ...createForm, section: e.target.value })}
                    placeholder="e.g., 001"
                    required
                    style={{
                      width: "100%",
                      padding: "12px",
                      border: "2px solid #e0e0e0",
                      borderRadius: "10px",
                      fontSize: "1rem",
                      outline: "none",
                      transition: "all 0.3s ease"
                    }}
                    onFocus={(e) => {
                      e.target.style.borderColor = "#667eea";
                      e.target.style.boxShadow = "0 0 0 4px rgba(102, 126, 234, 0.1)";
                    }}
                    onBlur={(e) => {
                      e.target.style.borderColor = "#e0e0e0";
                      e.target.style.boxShadow = "none";
                    }}
                  />
                </div>
              </div>
              <button
                type="submit"
                style={{
                  padding: "12px 30px",
                  background: "linear-gradient(135deg, #667eea 0%, #764ba2 100%)",
                  color: "white",
                  border: "none",
                  borderRadius: "12px",
                  cursor: "pointer",
                  fontWeight: "600",
                  transition: "all 0.3s ease",
                  boxShadow: "0 8px 25px rgba(102, 126, 234, 0.4)"
                }}
                onMouseOver={(e) => {
                  e.target.style.transform = "translateY(-2px)";
                  e.target.style.boxShadow = "0 12px 35px rgba(102, 126, 234, 0.6)";
                }}
                onMouseOut={(e) => {
                  e.target.style.transform = "translateY(0)";
                  e.target.style.boxShadow = "0 8px 25px rgba(102, 126, 234, 0.4)";
                }}
              >
                Create Course
              </button>
            </form>
          )}
        </div>

        {/* Courses List */}
        <div style={{
          background: "rgba(255, 255, 255, 0.95)",
          borderRadius: "20px",
          padding: "30px",
          boxShadow: "0 20px 60px rgba(0, 0, 0, 0.3)",
          backdropFilter: "blur(10px)"
        }}>
          <div style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            marginBottom: "25px"
          }}>
            <h2 style={{
              fontSize: "1.8rem",
              color: "#764ba2",
              fontWeight: "600",
              margin: 0
            }}>
              📋 All Courses {courses.length > 0 && `(${courses.length})`}
            </h2>
           <button
  onClick={() => navigate("/ta/grading")}
  style={{
    padding: "10px 20px",
    background: "linear-gradient(135deg, #667eea 0%, #764ba2 100%)",
    color: "white",
    border: "none",
    borderRadius: "10px",
    cursor: "pointer",
    fontWeight: "600",
    marginLeft: "10px"
  }}
>
  🎯 Grading Mode
</button>


            <button
              onClick={() => loadCourses(true)}
              style={{
                padding: "10px 20px",
                background: "linear-gradient(135deg, #667eea 0%, #764ba2 100%)",
                color: "white",
                border: "none",
                borderRadius: "10px",
                cursor: "pointer",
                fontWeight: "600",
                fontSize: "0.9rem",
                transition: "all 0.3s ease",
                boxShadow: "0 4px 15px rgba(102, 126, 234, 0.3)"
              }}
              onMouseOver={(e) => {
                e.target.style.transform = "translateY(-2px)";
              }}
              onMouseOut={(e) => {
                e.target.style.transform = "translateY(0)";
              }}
            >
              🔄 Refresh
            </button>
          </div>

          {/* Debug info - remove in production */}
          {process.env.NODE_ENV === 'development' && (
            <div style={{
              padding: "10px",
              background: "#f0f0f0",
              borderRadius: "5px",
              marginBottom: "15px",
              fontSize: "0.85rem",
              color: "#666"
            }}>
              Debug: Loading={loading ? "true" : "false"}, Courses count={courses.length}
            </div>
          )}

          {loading ? (
            <div style={{ textAlign: "center", padding: "40px", color: "#764ba2" }}>
              ⏳ Loading courses...
            </div>
          ) : courses.length === 0 ? (
            <div style={{
              textAlign: "center",
              padding: "40px",
              color: "#999",
              fontStyle: "italic"
            }}>
              No courses found. Create your first course above!
            </div>
          ) : (
            <div style={{ display: "grid", gap: "20px" }}>
              {courses.map((course) => (
                <div
                  key={course.id}
                  style={{
                    background: editingCourse === course.id
                      ? "linear-gradient(135deg, rgba(102, 126, 234, 0.15) 0%, rgba(118, 75, 162, 0.15) 100%)"
                      : "linear-gradient(135deg, rgba(102, 126, 234, 0.05) 0%, rgba(118, 75, 162, 0.05) 100%)",
                    padding: "25px",
                    borderRadius: "15px",
                    border: "2px solid rgba(102, 126, 234, 0.2)",
                    transition: "all 0.3s ease"
                  }}
                >
                  {editingCourse === course.id ? (
                    <form onSubmit={handleEditCourse}>
                      <h3 style={{ marginBottom: "20px", color: "#764ba2", fontSize: "1.3rem" }}>
                        Edit Course
                      </h3>
                      {course.hasSheets && (
                        <div style={{
                          background: "rgba(255, 193, 7, 0.1)",
                          border: "2px solid #ffc107",
                          borderRadius: "10px",
                          padding: "12px",
                          marginBottom: "20px",
                          color: "#856404",
                          fontSize: "0.9rem"
                        }}>
                          ⚠️ This course has sign-up sheets. Only the course name can be edited.
                        </div>
                      )}
                      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: "20px", marginBottom: "20px" }}>
                        <div>
                          <label style={{
                            display: "block",
                            marginBottom: "8px",
                            color: "#764ba2",
                            fontWeight: "600"
                          }}>
                            Term Code {course.hasSheets && <span style={{ color: "#999" }}>(locked)</span>}
                          </label>
                          <input
                            type="text"
                            value={editForm.termCode}
                            onChange={(e) => setEditForm({ ...editForm, termCode: e.target.value })}
                            disabled={course.hasSheets}
                            required={!course.hasSheets}
                            style={{
                              width: "100%",
                              padding: "12px",
                              border: "2px solid #e0e0e0",
                              borderRadius: "10px",
                              fontSize: "1rem",
                              outline: "none",
                              transition: "all 0.3s ease",
                              background: course.hasSheets ? "#f5f5f5" : "#fff",
                              cursor: course.hasSheets ? "not-allowed" : "text"
                            }}
                          />
                        </div>
                        <div>
                          <label style={{
                            display: "block",
                            marginBottom: "8px",
                            color: "#764ba2",
                            fontWeight: "600"
                          }}>
                            Course Name *
                          </label>
                          <input
                            type="text"
                            value={editForm.name}
                            onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                            required
                            style={{
                              width: "100%",
                              padding: "12px",
                              border: "2px solid #e0e0e0",
                              borderRadius: "10px",
                              fontSize: "1rem",
                              outline: "none",
                              transition: "all 0.3s ease"
                            }}
                            onFocus={(e) => {
                              e.target.style.borderColor = "#667eea";
                              e.target.style.boxShadow = "0 0 0 4px rgba(102, 126, 234, 0.1)";
                            }}
                            onBlur={(e) => {
                              e.target.style.borderColor = "#e0e0e0";
                              e.target.style.boxShadow = "none";
                            }}
                          />
                        </div>
                        <div>
                          <label style={{
                            display: "block",
                            marginBottom: "8px",
                            color: "#764ba2",
                            fontWeight: "600"
                          }}>
                            Section {course.hasSheets && <span style={{ color: "#999" }}>(locked)</span>}
                          </label>
                          <input
                            type="text"
                            value={editForm.section}
                            onChange={(e) => setEditForm({ ...editForm, section: e.target.value })}
                            disabled={course.hasSheets}
                            required={!course.hasSheets}
                            style={{
                              width: "100%",
                              padding: "12px",
                              border: "2px solid #e0e0e0",
                              borderRadius: "10px",
                              fontSize: "1rem",
                              outline: "none",
                              transition: "all 0.3s ease",
                              background: course.hasSheets ? "#f5f5f5" : "#fff",
                              cursor: course.hasSheets ? "not-allowed" : "text"
                            }}
                          />
                        </div>
                      </div>
                      <div style={{ display: "flex", gap: "10px" }}>
                        <button
                          type="submit"
                          style={{
                            padding: "12px 25px",
                            background: "linear-gradient(135deg, #667eea 0%, #764ba2 100%)",
                            color: "white",
                            border: "none",
                            borderRadius: "12px",
                            cursor: "pointer",
                            fontWeight: "600",
                            transition: "all 0.3s ease",
                            boxShadow: "0 8px 25px rgba(102, 126, 234, 0.4)"
                          }}
                          onMouseOver={(e) => {
                            e.target.style.transform = "translateY(-2px)";
                          }}
                          onMouseOut={(e) => {
                            e.target.style.transform = "translateY(0)";
                          }}
                        >
                          Save Changes
                        </button>
                        <button
                          type="button"
                          onClick={cancelEdit}
                          style={{
                            padding: "12px 25px",
                            background: "#f5f5f5",
                            color: "#666",
                            border: "2px solid #e0e0e0",
                            borderRadius: "12px",
                            cursor: "pointer",
                            fontWeight: "600",
                            transition: "all 0.3s ease"
                          }}
                          onMouseOver={(e) => {
                            e.target.style.background = "#e0e0e0";
                          }}
                          onMouseOut={(e) => {
                            e.target.style.background = "#f5f5f5";
                          }}
                        >
                          Cancel
                        </button>
                      </div>
                    </form>
                  ) : (
                    <>
                      <div style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "flex-start",
                        marginBottom: "15px"
                      }}>
                        <div>
                          <h3 style={{
                            fontSize: "1.5rem",
                            color: "#764ba2",
                            fontWeight: "600",
                            marginBottom: "8px"
                          }}>
                            {course.termCode} - {course.name}
                          </h3>
                          <p style={{ color: "#666", fontSize: "1rem" }}>
                            Section: {course.section}
                          </p>
                          {course.hasSheets && (
                            <span style={{
                              display: "inline-block",
                              marginTop: "8px",
                              padding: "4px 12px",
                              background: "rgba(102, 126, 234, 0.1)",
                              color: "#667eea",
                              borderRadius: "20px",
                              fontSize: "0.85rem",
                              fontWeight: "500"
                            }}>
                              Has sign-up sheets
                            </span>
                          )}
                        </div>
                        <div style={{ display: "flex", gap: "10px" }}>
                          <button
                            onClick={() => startEdit(course)}
                            style={{
                              padding: "10px 20px",
                              background: "linear-gradient(135deg, #667eea 0%, #764ba2 100%)",
                              color: "white",
                              border: "none",
                              borderRadius: "10px",
                              cursor: "pointer",
                              fontWeight: "600",
                              fontSize: "0.9rem",
                              transition: "all 0.3s ease",
                              boxShadow: "0 4px 15px rgba(102, 126, 234, 0.3)"
                            }}
                            onMouseOver={(e) => {
                              e.target.style.transform = "translateY(-2px)";
                            }}
                            onMouseOut={(e) => {
                              e.target.style.transform = "translateY(0)";
                            }}
                          >
                            ✏️ Edit
                          </button>
                          <button
                            onClick={() => setDeletingCourse(course.id)}
                            style={{
                              padding: "10px 20px",
                              background: "linear-gradient(135deg, #ff6b6b 0%, #ee5a6f 100%)",
                              color: "white",
                              border: "none",
                              borderRadius: "10px",
                              cursor: "pointer",
                              fontWeight: "600",
                              fontSize: "0.9rem",
                              transition: "all 0.3s ease",
                              boxShadow: "0 4px 15px rgba(255, 107, 107, 0.3)"
                            }}
                            onMouseOver={(e) => {
                              e.target.style.transform = "translateY(-2px)";
                            }}
                            onMouseOut={(e) => {
                              e.target.style.transform = "translateY(0)";
                            }}
                          >
                            🗑️ Delete
                          </button>
                          <button
  onClick={() => navigate(`/ta/course/${course.id}/members`)}
  style={{
    padding: "10px 20px",
    background: "#f5f5f5",
    color: "#666",
    border: "2px solid #e0e0e0",
    borderRadius: "10px",
    cursor: "pointer",
    fontWeight: "600",
    fontSize: "0.9rem",
    transition: "all 0.3s ease",
    marginRight: "8px"
  }}
>
  👥 Manage Members
</button>

<button
  onClick={() => navigate(`/ta/course/${course.id}/sheets`)}
  style={{
    padding: "10px 20px",
    background: "#f5f5f5",
    color: "#666",
    border: "2px solid #e0e0e0",
    borderRadius: "10px",
    cursor: "pointer",
    fontWeight: "600",
    fontSize: "0.9rem",
    transition: "all 0.3s ease"
  }}
>
  📄 Sheets
</button>


                        </div>
                      </div>
                    </>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Delete Confirmation Modal */}
        {deletingCourse && (
          <div style={{
            position: "fixed",
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: "rgba(0, 0, 0, 0.5)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 1000
          }}>
            <div style={{
              background: "white",
              borderRadius: "20px",
              padding: "40px",
              maxWidth: "500px",
              width: "90%",
              boxShadow: "0 20px 60px rgba(0, 0, 0, 0.5)"
            }}>
              <h3 style={{
                fontSize: "1.5rem",
                color: "#764ba2",
                marginBottom: "15px",
                fontWeight: "600"
              }}>
                ⚠️ Confirm Deletion
              </h3>
              <p style={{ color: "#666", marginBottom: "30px", lineHeight: "1.6" }}>
                Are you sure you want to delete this course? This action cannot be undone.
                {courses.find(c => c.id === deletingCourse)?.hasSheets && (
                  <strong style={{ display: "block", marginTop: "10px", color: "#ff6b6b" }}>
                    This course has sign-up sheets and cannot be deleted!
                  </strong>
                )}
              </p>
              <div style={{ display: "flex", gap: "15px", justifyContent: "flex-end" }}>
                <button
                  onClick={() => setDeletingCourse(null)}
                  style={{
                    padding: "12px 25px",
                    background: "#f5f5f5",
                    color: "#666",
                    border: "2px solid #e0e0e0",
                    borderRadius: "12px",
                    cursor: "pointer",
                    fontWeight: "600",
                    transition: "all 0.3s ease"
                  }}
                  onMouseOver={(e) => {
                    e.target.style.background = "#e0e0e0";
                  }}
                  onMouseOut={(e) => {
                    e.target.style.background = "#f5f5f5";
                  }}
                >
                  Cancel
                </button>
                <button
                  onClick={handleDeleteCourse}
                  disabled={courses.find(c => c.id === deletingCourse)?.hasSheets}
                  style={{
                    padding: "12px 25px",
                    background: courses.find(c => c.id === deletingCourse)?.hasSheets
                      ? "#ccc"
                      : "linear-gradient(135deg, #ff6b6b 0%, #ee5a6f 100%)",
                    color: "white",
                    border: "none",
                    borderRadius: "12px",
                    cursor: courses.find(c => c.id === deletingCourse)?.hasSheets ? "not-allowed" : "pointer",
                    fontWeight: "600",
                    transition: "all 0.3s ease",
                    boxShadow: courses.find(c => c.id === deletingCourse)?.hasSheets
                      ? "none"
                      : "0 8px 25px rgba(255, 107, 107, 0.4)"
                  }}
                  onMouseOver={(e) => {
                    if (!courses.find(c => c.id === deletingCourse)?.hasSheets) {
                      e.target.style.transform = "translateY(-2px)";
                    }
                  }}
                  onMouseOut={(e) => {
                    e.target.style.transform = "translateY(0)";
                  }}
                >
                  Delete
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
