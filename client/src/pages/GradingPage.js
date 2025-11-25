import { useEffect, useState, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import api from "../components/api";
import { useAuth } from "../components/AuthContext";

export default function GradingPage() {
  const navigate = useNavigate();
  const { user, logout } = useAuth();

  const [loading, setLoading] = useState(true);

  const [course, setCourse] = useState(null);
  const [sheet, setSheet] = useState(null);
  const [slot, setSlot] = useState(null);

  const [slotIndex, setSlotIndex] = useState(1); // logical "slot number" in grading mode

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // For grading modal
  const [gradingUser, setGradingUser] = useState(null); // username
  const [gradingName, setGradingName] = useState("");
  const [existingGrade, setExistingGrade] = useState(null);
  const [gradeForm, setGradeForm] = useState({
    mark: "",
    bonus: "",
    penalty: "",
    comment: ""
  });
  const [showGradeModal, setShowGradeModal] = useState(false);

  // For audit info
  const [auditInfo, setAuditInfo] = useState(null); // { username, gradedBy, gradedAt, comment }

  // ---------------------------------------------------------------------------
  // Helpers
  // ---------------------------------------------------------------------------

  function formatDateTime(iso) {
    if (!iso) return "";
    const d = new Date(iso);
    return d.toLocaleString();
  }

  function parseNumberOrZero(value) {
    if (value === null || value === undefined) return 0;
    const s = String(value).trim();
    if (s === "") return 0;
    const n = Number(s);
    return Number.isNaN(n) ? 0 : n;
  }

  // Build a quick map of username -> {firstName, lastName}
  const memberNameMap = useMemo(() => {
    const map = {};
    if (course && course.members) {
      course.members.forEach((m) => {
        map[m.username] = { firstName: m.firstName, lastName: m.lastName };
      });
    }
    return map;
  }, [course]);

  // Build table data for members signed up in current slot
  const membersForSlot = useMemo(() => {
    if (!slot) return [];

    const gradesByUser = {};
    if (slot.grades && Array.isArray(slot.grades)) {
      slot.grades.forEach((g) => {
        gradesByUser[g.username] = g;
      });
    }

    const members = slot.members || [];

    return members.map((username) => {
      const nameInfo = memberNameMap[username] || {};
      const grade = gradesByUser[username];
      const mark = grade ? parseNumberOrZero(grade.mark) : null;
      const bonus = grade ? parseNumberOrZero(grade.bonus) : 0;
      const penalty = grade ? parseNumberOrZero(grade.penalty) : 0;
      const finalMark =
        mark === null ? null : mark + bonus - penalty;

      return {
        username,
        firstName: nameInfo.firstName || "",
        lastName: nameInfo.lastName || "",
        mark,
        bonus,
        penalty,
        finalMark,
        gradedBy: grade ? grade.gradedBy : "",
        gradedAt: grade ? grade.gradedAt : "",
        comment: grade ? grade.comment : ""
      };
    });
  }, [slot, memberNameMap]);

  // ---------------------------------------------------------------------------
  // Initial load: current grading slot
  // GET /secure/grading/current  -> { slot, sheet }
  // Then /secure/course -> find course by sheet.courseId
  // ---------------------------------------------------------------------------

  const loadCurrentSlot = async () => {
    setLoading(true);
    setError("");
    setSuccess("");
    setAuditInfo(null);
    setShowGradeModal(false);

    try {
      const res = await api.get("/secure/grading/current");

      if (!res.data || !res.data.slot) {
        setSlot(null);
        setSheet(null);
        setCourse(null);
        setError(res.data?.message || "No slots available for grading");
        return;
      }

      const currentSlot = res.data.slot;
      const currentSheet = res.data.sheet;

      setSlot(currentSlot);
      setSheet(currentSheet);
      setSlotIndex(1); // base index when entering grading mode

      // Find the course that owns this sheet
      try {
        const resCourses = await api.get("/secure/course");
        const allCourses = resCourses.data || [];
        const foundCourse = allCourses.find(
          (c) => c.id === currentSheet.courseId
        );
        if (!foundCourse) {
          setCourse(null);
          setError("Course for current sheet not found");
        } else {
          if (!foundCourse.members) foundCourse.members = [];
          setCourse(foundCourse);
        }
      } catch (err2) {
        console.error("Error loading courses for grading:", err2);
        setError("Failed to load course information for grading");
      }
    } catch (err) {
      console.error("Error loading current grading slot:", err);
      if (err.response?.status === 401) {
        setError("Unauthorized. Please log in again.");
        logout();
        navigate("/login");
      } else if (err.response?.data?.error) {
        setError(err.response.data.error);
      } else {
        setError("Failed to load grading information");
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCurrentSlot();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ---------------------------------------------------------------------------
  // Navigate to previous / next slot
  // GET /secure/grading/slot/:slotId/previous  -> { slot } or { message }
  // GET /secure/grading/slot/:slotId/next      -> { slot } or { message }
  // ---------------------------------------------------------------------------

  const goToPrevSlot = async () => {
    if (!slot) return;
    setError("");
    setSuccess("");
    setAuditInfo(null);
    setShowGradeModal(false);

    try {
      const res = await api.get(`/secure/grading/slot/${slot.id}/previous`);
      if (!res.data || !res.data.slot) {
        setError(res.data?.message || "No previous slot");
        return;
      }
      setSlot(res.data.slot);
      setSlotIndex((idx) => (idx > 1 ? idx - 1 : 1));
      setSuccess("Moved to previous slot");
    } catch (err) {
      console.error("Error loading previous slot:", err);
      if (err.response?.data?.error) {
        setError(err.response.data.error);
      } else {
        setError("Failed to load previous slot");
      }
    }
  };

  const goToNextSlot = async () => {
    if (!slot) return;
    setError("");
    setSuccess("");
    setAuditInfo(null);
    setShowGradeModal(false);

    try {
      const res = await api.get(`/secure/grading/slot/${slot.id}/next`);
      if (!res.data || !res.data.slot) {
        setError(res.data?.message || "No next slot");
        return;
      }
      setSlot(res.data.slot);
      setSlotIndex((idx) => idx + 1);
      setSuccess("Moved to next slot");
    } catch (err) {
      console.error("Error loading next slot:", err);
      if (err.response?.data?.error) {
        setError(err.response.data.error);
      } else {
        setError("Failed to load next slot");
      }
    }
  };

  // ---------------------------------------------------------------------------
  // Open grading modal for a member
  // ---------------------------------------------------------------------------

  const openGradeModal = (memberRow) => {
    setError("");
    setSuccess("");
    setAuditInfo(null);

    setGradingUser(memberRow.username);
    setGradingName(
      `${memberRow.firstName || ""} ${memberRow.lastName || ""}`.trim() ||
        memberRow.username
    );

    const existing = {
      mark: memberRow.mark,
      bonus: memberRow.bonus,
      penalty: memberRow.penalty,
      comment: memberRow.comment,
      gradedBy: memberRow.gradedBy,
      gradedAt: memberRow.gradedAt
    };
    setExistingGrade(existing);

    setGradeForm({
      mark:
        memberRow.mark === null || memberRow.mark === undefined
          ? ""
          : String(memberRow.mark),
      bonus:
        memberRow.bonus === null || memberRow.bonus === undefined
          ? ""
          : String(memberRow.bonus),
      penalty:
        memberRow.penalty === null || memberRow.penalty === undefined
          ? ""
          : String(memberRow.penalty),
      comment: ""
    });

    setShowGradeModal(true);
  };

  const closeGradeModal = () => {
    setShowGradeModal(false);
    setGradingUser(null);
    setGradingName("");
    setExistingGrade(null);
    setGradeForm({
      mark: "",
      bonus: "",
      penalty: "",
      comment: ""
    });
  };

  // ---------------------------------------------------------------------------
  // Save grade (new or modify)
  // POST /secure/grade/:slotId/:username
  // body: { mark, bonus, penalty, comment }
  // ---------------------------------------------------------------------------

  const handleSaveGrade = async (e) => {
    e.preventDefault();
    if (!slot || !gradingUser) return;

    setError("");
    setSuccess("");

    const markStr = String(gradeForm.mark || "").trim();
    const bonusStr = String(gradeForm.bonus || "").trim();
    const penaltyStr = String(gradeForm.penalty || "").trim();
    const commentStr = String(gradeForm.comment || "").trim();

    // Require mark as a number
    if (markStr === "" || Number.isNaN(Number(markStr))) {
      setError("Please enter a numeric mark.");
      return;
    }

    // Require comment for both new & modified grades (matches back-end)
    if (commentStr === "") {
      setError("A comment is required when saving or modifying a grade.");
      return;
    }

    const mark = Number(markStr);
    const bonus =
      bonusStr === "" || Number.isNaN(Number(bonusStr))
        ? 0
        : Number(bonusStr);
    const penalty =
      penaltyStr === "" || Number.isNaN(Number(penaltyStr))
        ? 0
        : Number(penaltyStr);

    const confirmed = window.confirm(
      `Save grade for ${gradingName}?\n\nMark: ${mark}\nBonus: ${bonus}\nPenalty: ${penalty}\nComment: ${commentStr}`
    );
    if (!confirmed) return;

    try {
      await api.post(`/secure/grade/${slot.id}/${encodeURIComponent(gradingUser)}`, {
        mark,
        bonus,
        penalty,
        comment: commentStr
      });

      setSuccess("Grade saved successfully");
      closeGradeModal();
      // reload slot from /grading/current or /grading/slot/:id?
      // easiest: re-fetch current slot by id using previous/next logic.
      // But we have only /grading/current, /next, /previous.
      // We'll call /grading/current and let back-end pick current slot again.
      await loadCurrentSlot();
    } catch (err) {
      console.error("Error saving grade:", err);
      if (err.response?.data?.error) {
        setError(err.response.data.error);
      } else {
        setError("Failed to save grade");
      }
    }
  };

  // ---------------------------------------------------------------------------
  // View audit history for a particular student
  // GET /secure/grade/:slotId/:username/history
  // ---------------------------------------------------------------------------

  const loadAuditHistory = async (username) => {
    if (!slot) return;
    setError("");
    setSuccess("");
    setAuditInfo(null);

    try {
      const res = await api.get(
        `/secure/grade/${slot.id}/${encodeURIComponent(username)}/history`
      );

      if (res.data && !res.data.message) {
        setAuditInfo({
          username,
          gradedBy: res.data.gradedBy,
          gradedAt: res.data.gradedAt,
          comment: res.data.comment
        });
      } else {
        setAuditInfo({
          username,
          gradedBy: "",
          gradedAt: "",
          comment: res.data?.message || "No grade recorded."
        });
      }
    } catch (err) {
      console.error("Error loading audit history:", err);
      setError("Failed to load audit history");
    }
  };

  // ---------------------------------------------------------------------------
  // Rendering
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
        ⏳ Loading grading view...
      </div>
    );
  }

  if (!slot || !sheet || !course) {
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
            No active slot available for grading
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
              ✅ Grading Mode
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

        {/* Slot summary + navigation */}
        <div
          style={{
            background: "rgba(255,255,255,0.95)",
            borderRadius: "20px",
            padding: "20px 25px",
            marginBottom: "20px",
            boxShadow: "0 15px 45px rgba(0,0,0,0.25)",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            gap: "20px"
          }}
        >
          <div>
            <h2
              style={{
                fontSize: "1.4rem",
                color: "#764ba2",
                marginBottom: "6px"
              }}
            >
              Current Slot
            </h2>
            <p style={{ margin: 0, color: "#444" }}>
              Slot number: <strong>#{slotIndex}</strong>
            </p>
            <p style={{ margin: 0, color: "#444" }}>
              Starts: <strong>{formatDateTime(slot.startTime)}</strong>
            </p>
            <p style={{ margin: 0, color: "#444" }}>
              Ends: <strong>{formatDateTime(slot.endTime)}</strong>
            </p>
          </div>
          <div style={{ display: "flex", gap: "10px" }}>
            <button
              onClick={goToPrevSlot}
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
              ⬅ Previous Slot
            </button>
            <button
              onClick={goToNextSlot}
              style={{
                padding: "10px 20px",
                background:
                  "linear-gradient(135deg, #667eea 0%, #764ba2 100%)",
                color: "white",
                border: "none",
                borderRadius: "10px",
                cursor: "pointer",
                fontWeight: "600",
                boxShadow: "0 6px 18px rgba(102,126,234,0.4)"
              }}
            >
              Next Slot ➡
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

        {/* Audit info */}
        {auditInfo && (
          <div
            style={{
              background: "rgba(255,255,255,0.95)",
              borderRadius: "12px",
              padding: "12px 18px",
              marginBottom: "15px",
              boxShadow: "0 10px 30px rgba(0,0,0,0.2)",
              fontSize: "0.9rem"
            }}
          >
            <strong>Audit history for {auditInfo.username}:</strong>
            <div style={{ marginTop: "4px", color: "#444" }}>
              {auditInfo.gradedBy && (
                <>
                  Last changed by <strong>{auditInfo.gradedBy}</strong> at{" "}
                  <strong>{formatDateTime(auditInfo.gradedAt)}</strong>
                  <br />
                </>
              )}
              Comment:{" "}
              <span style={{ fontStyle: "italic" }}>
                {auditInfo.comment || "No comment available."}
              </span>
            </div>
          </div>
        )}

        {/* Members + grades table */}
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
            👥 Students in this slot ({(slot.members || []).length})
          </h2>

          {membersForSlot.length === 0 ? (
            <p style={{ color: "#999", fontStyle: "italic" }}>
              No students signed up for this slot.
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
                      Name
                    </th>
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
                        textAlign: "right",
                        padding: "10px",
                        borderBottom: "2px solid #e0e0e0"
                      }}
                    >
                      Mark
                    </th>
                    <th
                      style={{
                        textAlign: "right",
                        padding: "10px",
                        borderBottom: "2px solid #e0e0e0"
                      }}
                    >
                      Bonus
                    </th>
                    <th
                      style={{
                        textAlign: "right",
                        padding: "10px",
                        borderBottom: "2px solid #e0e0e0"
                      }}
                    >
                      Penalty
                    </th>
                    <th
                      style={{
                        textAlign: "right",
                        padding: "10px",
                        borderBottom: "2px solid #e0e0e0"
                      }}
                    >
                      Final Mark
                    </th>
                    <th
                      style={{
                        textAlign: "left",
                        padding: "10px",
                        borderBottom: "2px solid #e0e0e0"
                      }}
                    >
                      TA / Time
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
                  {membersForSlot.map((m) => (
                    <tr key={m.username}>
                      <td
  style={{
    padding: "10px",
    borderBottom: "1px solid #f0f0f0",
    cursor: "pointer",
    color: "#764ba2",
    fontWeight: "600",
    textDecoration: "underline"
  }}
  onClick={() => openGradeModal(m)}
  title="Click to grade this student"
>
  {(m.firstName || m.lastName) ? (
    `${m.firstName} ${m.lastName}`
  ) : (
    <span style={{ color: "#999" }}>Unknown name</span>
  )}
</td>

                      <td
                        style={{
                          padding: "10px",
                          borderBottom: "1px solid #f0f0f0"
                        }}
                      >
                        {m.username}
                      </td>
                      <td
                        style={{
                          padding: "10px",
                          borderBottom: "1px solid #f0f0f0",
                          textAlign: "right"
                        }}
                      >
                        {m.mark === null ? "—" : m.mark}
                      </td>
                      <td
                        style={{
                          padding: "10px",
                          borderBottom: "1px solid #f0f0f0",
                          textAlign: "right"
                        }}
                      >
                        {m.mark === null ? "—" : m.bonus}
                      </td>
                      <td
                        style={{
                          padding: "10px",
                          borderBottom: "1px solid #f0f0f0",
                          textAlign: "right"
                        }}
                      >
                        {m.mark === null ? "—" : m.penalty}
                      </td>
                      <td
                        style={{
                          padding: "10px",
                          borderBottom: "1px solid #f0f0f0",
                          textAlign: "right"
                        }}
                      >
                        {m.finalMark === null ? "—" : m.finalMark}
                      </td>
                      <td
                        style={{
                          padding: "10px",
                          borderBottom: "1px solid #f0f0f0"
                        }}
                      >
                        {m.gradedBy ? (
                          <>
                            <span style={{ fontWeight: "600" }}>
                              {m.gradedBy}
                            </span>
                            <br />
                            <span style={{ fontSize: "0.85rem", color: "#666" }}>
                              {formatDateTime(m.gradedAt)}
                            </span>
                          </>
                        ) : (
                          <span style={{ color: "#999", fontStyle: "italic" }}>
                            Not graded yet
                          </span>
                        )}
                      </td>
                      <td
                        style={{
                          padding: "10px",
                          borderBottom: "1px solid #f0f0f0",
                          textAlign: "right"
                        }}
                      >
                        <div
                          style={{
                            display: "flex",
                            gap: "6px",
                            justifyContent: "flex-end"
                          }}
                        >
                          <button
                            onClick={() => openGradeModal(m)}
                            style={{
                              padding: "6px 12px",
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
                            ✏️ Grade
                          </button>
                          <button
                            onClick={() => loadAuditHistory(m.username)}
                            style={{
                              padding: "6px 12px",
                              background: "#f5f5f5",
                              color: "#555",
                              borderRadius: "8px",
                              border: "2px solid #e0e0e0",
                              cursor: "pointer",
                              fontSize: "0.8rem",
                              fontWeight: "600"
                            }}
                          >
                            📜 Audit
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Grading Modal */}
        {showGradeModal && (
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
                maxWidth: "480px",
                width: "90%",
                boxShadow: "0 20px 60px rgba(0,0,0,0.5)"
              }}
            >
              <h3
                style={{
                  marginBottom: "10px",
                  color: "#764ba2",
                  fontSize: "1.3rem"
                }}
              >
                Grade Student
              </h3>
              <p style={{ marginTop: 0, marginBottom: "10px", color: "#444" }}>
                <strong>{gradingName}</strong> ({gradingUser})
              </p>

              {existingGrade && existingGrade.mark !== null && (
                <div
                  style={{
                    marginBottom: "12px",
                    padding: "10px",
                    borderRadius: "10px",
                    background: "rgba(102,126,234,0.06)",
                    fontSize: "0.9rem",
                    color: "#555"
                  }}
                >
                  <strong>Existing grade:</strong>
                  <br />
                  Mark: {existingGrade.mark},{" "}
                  Bonus: {existingGrade.bonus || 0},{" "}
                  Penalty: {existingGrade.penalty || 0}
                  <br />
                  {existingGrade.gradedBy && (
                    <>
                      Graded by <strong>{existingGrade.gradedBy}</strong> at{" "}
                      <strong>{formatDateTime(existingGrade.gradedAt)}</strong>
                      <br />
                    </>
                  )}
                  Comment:{" "}
                  <span style={{ fontStyle: "italic" }}>
                    {existingGrade.comment || "No previous comment"}
                  </span>
                </div>
              )}

              <form onSubmit={handleSaveGrade}>
                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "repeat(3, minmax(0, 1fr))",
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
                      Mark *
                    </label>
                    <input
                      type="number"
                      value={gradeForm.mark}
                      onChange={(e) =>
                        setGradeForm({ ...gradeForm, mark: e.target.value })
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
                      Bonus
                    </label>
                    <input
                      type="number"
                      value={gradeForm.bonus}
                      onChange={(e) =>
                        setGradeForm({ ...gradeForm, bonus: e.target.value })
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
                      Penalty
                    </label>
                    <input
                      type="number"
                      value={gradeForm.penalty}
                      onChange={(e) =>
                        setGradeForm({
                          ...gradeForm,
                          penalty: e.target.value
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

                <div style={{ marginBottom: "12px" }}>
                  <label
                    style={{
                      display: "block",
                      marginBottom: "4px",
                      color: "#764ba2",
                      fontWeight: "600",
                      fontSize: "0.9rem"
                    }}
                  >
                    Comment (required) *
                  </label>
                  <textarea
                    rows={3}
                    value={gradeForm.comment}
                    onChange={(e) =>
                      setGradeForm({
                        ...gradeForm,
                        comment: e.target.value
                      })
                    }
                    style={{
                      width: "100%",
                      padding: "8px",
                      borderRadius: "10px",
                      border: "2px solid #e0e0e0",
                      resize: "vertical"
                    }}
                    placeholder="Explain this grade or describe any changes..."
                  />
                </div>

                <div
                  style={{
                    display: "flex",
                    justifyContent: "flex-end",
                    gap: "10px"
                  }}
                >
                  <button
                    type="button"
                    onClick={closeGradeModal}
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
                    Cancel
                  </button>
                  <button
                    type="submit"
                    style={{
                      padding: "8px 18px",
                      background:
                        "linear-gradient(135deg, #667eea 0%, #764ba2 100%)",
                      color: "white",
                      borderRadius: "10px",
                      border: "none",
                      cursor: "pointer",
                      fontWeight: "600"
                    }}
                  >
                    Save Grade
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
