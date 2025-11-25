import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import api from "../components/api";
import { useAuth } from "../components/AuthContext";

export default function CourseSlots() {
  const { courseId, sheetId } = useParams();
  const navigate = useNavigate();
  const { user, logout } = useAuth();

  const [loading, setLoading] = useState(true);
  const [course, setCourse] = useState(null);
  const [sheet, setSheet] = useState(null);
  const [slots, setSlots] = useState([]);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // Add slot form
  const [slotForm, setSlotForm] = useState({
    date: "",
    startTime: "",
    endTime: "",
    maxMembers: ""
  });

  // Edit slot state
  const [editingSlotId, setEditingSlotId] = useState(null);
  const [editForm, setEditForm] = useState({
    date: "",
    startTime: "",
    endTime: "",
    maxMembers: ""
  });

  // Slot pending deletion (for modal)
  const [deletingSlotId, setDeletingSlotId] = useState(null);

  // ---------------------------------------------------------------------------
  // Helpers
  // ---------------------------------------------------------------------------

  function toISO(dateStr, timeStr) {
    // dateStr: "2024-11-30", timeStr: "13:30"
    if (!dateStr || !timeStr) return null;
    return new Date(`${dateStr}T${timeStr}:00`).toISOString();
  }

  function fromISO(iso) {
    // returns { date, time } for pre-filling forms
    const d = new Date(iso);
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    const hours = String(d.getHours()).padStart(2, "0");
    const minutes = String(d.getMinutes()).padStart(2, "0");
    return {
      date: `${year}-${month}-${day}`,
      time: `${hours}:${minutes}`
    };
  }

  function formatDateTime(iso) {
    const d = new Date(iso);
    return d.toLocaleString();
  }

  // ---------------------------------------------------------------------------
  // Load course + sheet + slots
  // ---------------------------------------------------------------------------

  const loadData = async () => {
    setLoading(true);
    setError("");
    setSuccess("");

    try {
      // 1) Get course + sheets (for context)
      const resCourse = await api.get(`/secure/course/${courseId}/sheets`);
      const courseData = resCourse.data.course;
      const sheetsData = resCourse.data.sheets || [];
      const foundSheet = sheetsData.find(s => s.id === Number(sheetId));

      if (!courseData || !foundSheet) {
        setError("Course or signup sheet not found");
        setCourse(null);
        setSheet(null);
        setSlots([]);
        return;
      }

      setCourse(courseData);
      setSheet(foundSheet);

      // 2) Get slots for this sheet
      //    This expects a backend route: GET /api/secure/sheet/:sheetId/slots
      try {
        const resSlots = await api.get(`/secure/sheet/${sheetId}/slots`);
        const slotList = resSlots.data.slots || [];
        // sort by startTime
        slotList.sort(
          (a, b) => new Date(a.startTime) - new Date(b.startTime)
        );
        setSlots(slotList);
      } catch (err2) {
        console.error("Error loading slots:", err2);
        if (err2.response?.data?.error) {
          setError(
            `Failed to load slots: ${err2.response.data.error} (check backend route /secure/sheet/:sheetId/slots)`
          );
        } else {
          setError("Failed to load slots");
        }
      }
    } catch (err) {
      console.error("Error loading course & sheet:", err);
      if (err.response?.status === 401) {
        setError("Unauthorized. Please log in again.");
        logout();
        navigate("/login");
      } else if (err.response?.data?.error) {
        setError(err.response.data.error);
      } else {
        setError("Failed to load course/sign-up sheet");
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [courseId, sheetId]);

  // ---------------------------------------------------------------------------
  // Add a new slot
  // ---------------------------------------------------------------------------

  const handleAddSlot = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");

    const { date, startTime, endTime, maxMembers } = slotForm;

    if (!date || !startTime || !endTime || !maxMembers) {
      setError("All fields are required to create a slot");
      return;
    }

    const startISO = toISO(date, startTime);
    const endISO = toISO(date, endTime);

    if (!startISO || !endISO) {
      setError("Invalid date/time format");
      return;
    }

    const confirmed = window.confirm(
      `Create slot on ${date} from ${startTime} to ${endTime} (max ${maxMembers} members)?`
    );
    if (!confirmed) return;

    try {
      await api.post(`/secure/sheet/${sheetId}/slot`, {
        startTime: startISO,
        endTime: endISO,
        maxMembers: Number(maxMembers)
      });

      setSuccess("Slot created successfully");
      setSlotForm({
        date: "",
        startTime: "",
        endTime: "",
        maxMembers: ""
      });
      await loadData();
    } catch (err) {
      console.error("Error creating slot:", err);
      if (err.response?.data?.error) {
        setError(err.response.data.error);
      } else {
        setError("Failed to create slot");
      }
    }
  };

  // ---------------------------------------------------------------------------
  // Start editing a slot
  // ---------------------------------------------------------------------------

  const startEditSlot = (slot) => {
    const start = fromISO(slot.startTime);
    const end = fromISO(slot.endTime);

    setEditingSlotId(slot.id);
    setEditForm({
      date: start.date,
      startTime: start.time,
      endTime: end.time,
      maxMembers: String(slot.maxMembers ?? "")
    });
    setError("");
    setSuccess("");
  };

  const cancelEditSlot = () => {
    setEditingSlotId(null);
    setEditForm({
      date: "",
      startTime: "",
      endTime: "",
      maxMembers: ""
    });
  };

  // ---------------------------------------------------------------------------
  // Save edited slot
  // ---------------------------------------------------------------------------

  const handleSaveSlot = async (e) => {
    e.preventDefault();
    if (!editingSlotId) return;

    setError("");
    setSuccess("");

    const { date, startTime, endTime, maxMembers } = editForm;
    if (!date || !startTime || !endTime || !maxMembers) {
      setError("All fields are required");
      return;
    }

    const startISO = toISO(date, startTime);
    const endISO = toISO(date, endTime);

    if (!startISO || !endISO) {
      setError("Invalid date/time format");
      return;
    }

    const confirmed = window.confirm(
      `Save changes to slot (date ${date}, ${startTime}–${endTime}, max ${maxMembers})?`
    );
    if (!confirmed) return;

    try {
      await api.put(`/secure/slot/${editingSlotId}`, {
        startTime: startISO,
        endTime: endISO,
        maxMembers: Number(maxMembers)
      });

      setSuccess("Slot updated successfully");
      cancelEditSlot();
      await loadData();
    } catch (err) {
      console.error("Error updating slot:", err);
      if (err.response?.data?.error) {
        setError(err.response.data.error);
      } else {
        setError("Failed to update slot");
      }
    }
  };

  // ---------------------------------------------------------------------------
  // Delete a slot
  // ---------------------------------------------------------------------------

  const confirmDeleteSlot = (slotId) => {
    setError("");
    setSuccess("");
    setDeletingSlotId(slotId);
  };

  const handleDeleteSlot = async () => {
    if (!deletingSlotId) return;

    const slot = slots.find(s => s.id === deletingSlotId);
    const label = slot
      ? `${formatDateTime(slot.startTime)} – ${formatDateTime(
          slot.endTime
        )}`
      : "";

    const confirmed = window.confirm(
      `Are you sure you want to delete this slot?\n${label}`
    );
    if (!confirmed) {
      setDeletingSlotId(null);
      return;
    }

    try {
      await api.delete(`/secure/slot/${deletingSlotId}`);
      setSuccess("Slot deleted successfully");
      setDeletingSlotId(null);
      await loadData();
    } catch (err) {
      console.error("Error deleting slot:", err);
      if (err.response?.data?.error) {
        setError(err.response.data.error);
      } else {
        setError("Failed to delete slot");
      }
      setDeletingSlotId(null);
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
        ⏳ Loading slots...
      </div>
    );
  }

  if (!course || !sheet) {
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
            Course or signup sheet not found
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
              🕒 Manage Slots
            </h1>
            <p style={{ color: "#666", margin: 0 }}>
              {course.termCode} – {course.name} (Section {course.section})
            </p>
            <p style={{ color: "#666", margin: 0 }}>
              Sheet: <strong>{sheet.assignmentName}</strong>
            </p>
            <p style={{ color: "#999", fontSize: "0.9rem", marginTop: "4px" }}>
              Logged in as: {user?.username} ({user?.role})
            </p>
          </div>
          <div style={{ display: "flex", gap: "10px" }}>
            <button
              onClick={() => navigate(`/ta/course/${courseId}/sheets`)}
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
              ← Back to Sheets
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

        {/* Add slot */}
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
            ➕ Add New Slot
          </h2>
          <form onSubmit={handleAddSlot}>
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
                  Date *
                </label>
                <input
                  type="date"
                  value={slotForm.date}
                  onChange={(e) =>
                    setSlotForm({ ...slotForm, date: e.target.value })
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
                  Start Time *
                </label>
                <input
                  type="time"
                  value={slotForm.startTime}
                  onChange={(e) =>
                    setSlotForm({ ...slotForm, startTime: e.target.value })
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
                  End Time *
                </label>
                <input
                  type="time"
                  value={slotForm.endTime}
                  onChange={(e) =>
                    setSlotForm({ ...slotForm, endTime: e.target.value })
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
                  Max Members *
                </label>
                <input
                  type="number"
                  min="1"
                  value={slotForm.maxMembers}
                  onChange={(e) =>
                    setSlotForm({ ...slotForm, maxMembers: e.target.value })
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
              Create Slot
            </button>
          </form>
        </div>

        {/* Slots list */}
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
            📋 Existing Slots ({slots.length})
          </h2>

          {slots.length === 0 ? (
            <p style={{ color: "#999", fontStyle: "italic" }}>
              No slots defined yet. Create one above.
            </p>
          ) : (
            <div style={{ display: "grid", gap: "15px" }}>
              {slots.map((slot) => {
                const isEditing = editingSlotId === slot.id;

                if (isEditing) {
                  return (
                    <form
                      key={slot.id}
                      onSubmit={handleSaveSlot}
                      style={{
                        padding: "15px",
                        borderRadius: "12px",
                        border: "2px solid rgba(102,126,234,0.3)",
                        background:
                          "linear-gradient(135deg, rgba(102,126,234,0.07) 0%, rgba(118,75,162,0.07) 100%)"
                      }}
                    >
                      <h3
                        style={{
                          margin: "0 0 10px",
                          color: "#764ba2",
                          fontSize: "1.1rem"
                        }}
                      >
                        ✏️ Edit Slot
                      </h3>
                      <div
                        style={{
                          display: "grid",
                          gridTemplateColumns:
                            "repeat(auto-fit, minmax(160px, 1fr))",
                          gap: "10px",
                          marginBottom: "10px"
                        }}
                      >
                        <div>
                          <label
                            style={{
                              display: "block",
                              marginBottom: "4px",
                              color: "#764ba2",
                              fontWeight: "600",
                              fontSize: "0.9rem"
                            }}
                          >
                            Date *
                          </label>
                          <input
                            type="date"
                            value={editForm.date}
                            onChange={(e) =>
                              setEditForm({
                                ...editForm,
                                date: e.target.value
                              })
                            }
                            style={{
                              width: "100%",
                              padding: "8px",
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
                              marginBottom: "4px",
                              color: "#764ba2",
                              fontWeight: "600",
                              fontSize: "0.9rem"
                            }}
                          >
                            Start Time *
                          </label>
                          <input
                            type="time"
                            value={editForm.startTime}
                            onChange={(e) =>
                              setEditForm({
                                ...editForm,
                                startTime: e.target.value
                              })
                            }
                            style={{
                              width: "100%",
                              padding: "8px",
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
                              marginBottom: "4px",
                              color: "#764ba2",
                              fontWeight: "600",
                              fontSize: "0.9rem"
                            }}
                          >
                            End Time *
                          </label>
                          <input
                            type="time"
                            value={editForm.endTime}
                            onChange={(e) =>
                              setEditForm({
                                ...editForm,
                                endTime: e.target.value
                              })
                            }
                            style={{
                              width: "100%",
                              padding: "8px",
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
                              marginBottom: "4px",
                              color: "#764ba2",
                              fontWeight: "600",
                              fontSize: "0.9rem"
                            }}
                          >
                            Max Members *
                          </label>
                          <input
                            type="number"
                            min="1"
                            value={editForm.maxMembers}
                            onChange={(e) =>
                              setEditForm({
                                ...editForm,
                                maxMembers: e.target.value
                              })
                            }
                            style={{
                              width: "100%",
                              padding: "8px",
                              borderRadius: "8px",
                              border: "2px solid #e0e0e0",
                              outline: "none"
                            }}
                          />
                        </div>
                      </div>
                      <div style={{ display: "flex", gap: "10px" }}>
                        <button
                          type="submit"
                          style={{
                            padding: "8px 18px",
                            background:
                              "linear-gradient(135deg, #667eea 0%, #764ba2 100%)",
                            color: "white",
                            border: "none",
                            borderRadius: "10px",
                            cursor: "pointer",
                            fontWeight: "600",
                            fontSize: "0.9rem",
                            boxShadow: "0 4px 15px rgba(102,126,234,0.4)"
                          }}
                        >
                          Save
                        </button>
                        <button
                          type="button"
                          onClick={cancelEditSlot}
                          style={{
                            padding: "8px 18px",
                            background: "#f5f5f5",
                            color: "#666",
                            borderRadius: "10px",
                            border: "2px solid #e0e0e0",
                            cursor: "pointer",
                            fontWeight: "600",
                            fontSize: "0.9rem"
                          }}
                        >
                          Cancel
                        </button>
                      </div>
                    </form>
                  );
                }

                // Non-editing view
                return (
                  <div
                    key={slot.id}
                    style={{
                      padding: "15px",
                      borderRadius: "12px",
                      border: "1px solid #eee",
                      background:
                        "linear-gradient(135deg, rgba(102,126,234,0.03) 0%, rgba(118,75,162,0.03) 100%)",
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      gap: "10px"
                    }}
                  >
                    <div>
                      <div
                        style={{
                          fontWeight: "600",
                          color: "#764ba2",
                          marginBottom: "4px"
                        }}
                      >
                        {formatDateTime(slot.startTime)} –{" "}
                        {formatDateTime(slot.endTime)}
                      </div>
                      <div style={{ color: "#666", fontSize: "0.9rem" }}>
                        Max members: {slot.maxMembers} |{" "}
                        Members signed up: {(slot.members || []).length}
                      </div>
                    </div>
                    <div style={{ display: "flex", gap: "8px" }}>
                      <button
                        onClick={() => startEditSlot(slot)}
                        style={{
                          padding: "8px 14px",
                          background:
                            "linear-gradient(135deg, #667eea 0%, #764ba2 100%)",
                          color: "white",
                          border: "none",
                          borderRadius: "8px",
                          cursor: "pointer",
                          fontSize: "0.85rem",
                          fontWeight: "600"
                        }}
                      >
                        ✏️ Edit
                      </button>
                      <button
                        onClick={() => confirmDeleteSlot(slot.id)}
                        style={{
                          padding: "8px 14px",
                          background:
                            "linear-gradient(135deg, #ff6b6b 0%, #ee5a6f 100%)",
                          color: "white",
                          border: "none",
                          borderRadius: "8px",
                          cursor: "pointer",
                          fontSize: "0.85rem",
                          fontWeight: "600"
                        }}
                      >
                        🗑️ Delete
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Delete confirmation overlay message (uses window.confirm for actual OK/Cancel) */}
        {deletingSlotId && (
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
                maxWidth: "400px",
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
                Removing slot…
              </h3>
              <p style={{ color: "#666", marginBottom: "20px" }}>
                You will be asked to confirm in the browser dialog (OK / Cancel).
              </p>
              <div style={{ display: "flex", gap: "10px", justifyContent: "flex-end" }}>
                <button
                  onClick={() => setDeletingSlotId(null)}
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
                  onClick={handleDeleteSlot}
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
