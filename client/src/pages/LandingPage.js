import { useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../components/api";

export default function LandingPage() {
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState([]);
  const [expandedSheets, setExpandedSheets] = useState(new Set());
  const [sheetDetails, setSheetDetails] = useState({});
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleSearch = async (e) => {
    e.preventDefault();
    const query = searchQuery.trim();
    
    if (!query) {
      setSearchResults([]);
      return;
    }

    setLoading(true);
    try {
      const res = await api.get("/open/search", {
        params: { course: query }
      });
      setSearchResults(res.data || []);
    } catch (err) {
      console.error("Search error:", err);
      setSearchResults([]);
    } finally {
      setLoading(false);
    }
  };

  const toggleSheet = async (sheetId) => {
    const newExpanded = new Set(expandedSheets);
    
    if (newExpanded.has(sheetId)) {
      newExpanded.delete(sheetId);
    } else {
      newExpanded.add(sheetId);
      
      // Fetch sheet details if not already loaded
      if (!sheetDetails[sheetId]) {
        try {
          const res = await api.get(`/open/sheet/${sheetId}`);
          setSheetDetails(prev => ({
            ...prev,
            [sheetId]: res.data
          }));
        } catch (err) {
          console.error("Error loading sheet details:", err);
        }
      }
    }
    
    setExpandedSheets(newExpanded);
  };

  const formatDateTime = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
      hour: "numeric",
      minute: "2-digit",
      hour12: true
    });
  };

  return (
    <div style={{ 
      minHeight: "100vh", 
      background: "linear-gradient(135deg, #667eea 0%, #764ba2 100%)",
      padding: "0",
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
        maxWidth: "1200px",
        margin: "0 auto",
        padding: "60px 20px"
      }}>
        {/* Header Section */}
        <div style={{ 
          textAlign: "center", 
          marginBottom: "60px",
          padding: "50px 30px",
          background: "rgba(255, 255, 255, 0.95)",
          borderRadius: "20px",
          boxShadow: "0 20px 60px rgba(0, 0, 0, 0.3)",
          backdropFilter: "blur(10px)"
        }}>
          <h1 style={{ 
            fontSize: "3rem", 
            marginBottom: "20px",
            background: "linear-gradient(135deg, #667eea 0%, #764ba2 100%)",
            WebkitBackgroundClip: "text",
            WebkitTextFillColor: "transparent",
            backgroundClip: "text",
            fontWeight: "700",
            letterSpacing: "-0.5px"
          }}>
            Office Hours Sign-Up System
          </h1>
          
          <p style={{ 
            fontSize: "1.2rem", 
            color: "#555",
            maxWidth: "700px",
            margin: "0 auto 40px",
            lineHeight: "1.8",
            fontWeight: "400"
          }}>
            A modern platform for students to search and sign up for office hours slots 
            with teaching assistants. Browse available time slots by course code 
            and manage your appointments with ease.
          </p>

          <button
            onClick={() => navigate("/login")}
            style={{
              padding: "16px 40px",
              fontSize: "1.1rem",
              background: "linear-gradient(135deg, #667eea 0%, #764ba2 100%)",
              color: "white",
              border: "none",
              borderRadius: "50px",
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
            Login
          </button>
        </div>

        {/* Search Section */}
        <div style={{ 
          marginBottom: "40px",
          background: "rgba(255, 255, 255, 0.95)",
          borderRadius: "20px",
          padding: "40px",
          boxShadow: "0 20px 60px rgba(0, 0, 0, 0.3)",
          backdropFilter: "blur(10px)"
        }}>
          <h2 style={{ 
            marginBottom: "25px", 
            color: "#764ba2",
            fontSize: "2rem",
            fontWeight: "600",
            textAlign: "center"
          }}>
            🔍 Search Sign-Up Sheets
          </h2>
          
          <form onSubmit={handleSearch} style={{ 
            display: "flex", 
            gap: "15px", 
            marginBottom: "40px",
            maxWidth: "800px",
            margin: "0 auto 40px"
          }}>
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Enter course code (e.g., CS101, MATH 200)"
              style={{
                flex: 1,
                padding: "16px 20px",
                fontSize: "1rem",
                border: "2px solid #e0e0e0",
                borderRadius: "50px",
                outline: "none",
                transition: "all 0.3s ease",
                background: "#f8f9fa"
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
            <button
              type="submit"
              disabled={loading}
              style={{
                padding: "16px 35px",
                fontSize: "1rem",
                background: loading 
                  ? "linear-gradient(135deg, #ccc 0%, #999 100%)" 
                  : "linear-gradient(135deg, #667eea 0%, #764ba2 100%)",
                color: "white",
                border: "none",
                borderRadius: "50px",
                cursor: loading ? "not-allowed" : "pointer",
                opacity: loading ? 0.7 : 1,
                fontWeight: "600",
                transition: "all 0.3s ease",
                boxShadow: loading 
                  ? "none" 
                  : "0 8px 25px rgba(102, 126, 234, 0.4)",
                textTransform: "uppercase",
                letterSpacing: "0.5px"
              }}
              onMouseOver={(e) => {
                if (!loading) {
                  e.target.style.transform = "translateY(-2px)";
                  e.target.style.boxShadow = "0 12px 35px rgba(102, 126, 234, 0.6)";
                }
              }}
              onMouseOut={(e) => {
                if (!loading) {
                  e.target.style.transform = "translateY(0)";
                  e.target.style.boxShadow = "0 8px 25px rgba(102, 126, 234, 0.4)";
                }
              }}
            >
              {loading ? "⏳ Searching..." : "🔎 Search"}
            </button>
          </form>

          {/* Search Results */}
          {searchResults.length > 0 && (
            <div>
              <h3 style={{ 
                marginBottom: "30px", 
                color: "#764ba2",
                fontSize: "1.5rem",
                fontWeight: "600",
                textAlign: "center"
              }}>
                📚 Found {searchResults.length} course{searchResults.length !== 1 ? "s" : ""}
              </h3>
              
              {searchResults.map(({ course, sheets }) => (
                <div 
                  key={course.id} 
                  style={{ 
                    marginBottom: "30px",
                    border: "none",
                    borderRadius: "15px",
                    padding: "30px",
                    background: "linear-gradient(135deg, rgba(102, 126, 234, 0.1) 0%, rgba(118, 75, 162, 0.1) 100%)",
                    boxShadow: "0 10px 30px rgba(102, 126, 234, 0.2)",
                    transition: "all 0.3s ease"
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.transform = "translateY(-5px)";
                    e.currentTarget.style.boxShadow = "0 15px 40px rgba(102, 126, 234, 0.3)";
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.transform = "translateY(0)";
                    e.currentTarget.style.boxShadow = "0 10px 30px rgba(102, 126, 234, 0.2)";
                  }}
                >
                  <h3 style={{ 
                    marginBottom: "20px",
                    background: "linear-gradient(135deg, #667eea 0%, #764ba2 100%)",
                    WebkitBackgroundClip: "text",
                    WebkitTextFillColor: "transparent",
                    backgroundClip: "text",
                    fontSize: "1.8rem",
                    fontWeight: "700"
                  }}>
                    {course.termCode} - {course.name}
                    {course.section && ` (Section ${course.section})`}
                  </h3>

                  {sheets.length === 0 ? (
                    <p style={{ 
                      color: "#999", 
                      fontStyle: "italic",
                      fontSize: "1.1rem",
                      textAlign: "center",
                      padding: "20px"
                    }}>
                      No sign-up sheets available for this course.
                    </p>
                  ) : (
                    <div>
                      {sheets.map((sheet) => {
                        const isExpanded = expandedSheets.has(sheet.id);
                        const details = sheetDetails[sheet.id];
                        const slots = details?.slots || [];

                        return (
                          <div 
                            key={sheet.id}
                            style={{
                              marginTop: "20px",
                              border: "2px solid rgba(102, 126, 234, 0.2)",
                              borderRadius: "12px",
                              overflow: "hidden",
                              background: "#fff",
                              transition: "all 0.3s ease"
                            }}
                          >
                            <div
                              onClick={() => toggleSheet(sheet.id)}
                              style={{
                                padding: "20px",
                                background: isExpanded 
                                  ? "linear-gradient(135deg, rgba(102, 126, 234, 0.15) 0%, rgba(118, 75, 162, 0.15) 100%)"
                                  : "#fff",
                                cursor: "pointer",
                                display: "flex",
                                justifyContent: "space-between",
                                alignItems: "center",
                                transition: "all 0.3s ease"
                              }}
                              onMouseOver={(e) => {
                                if (!isExpanded) {
                                  e.currentTarget.style.background = "linear-gradient(135deg, rgba(102, 126, 234, 0.1) 0%, rgba(118, 75, 162, 0.1) 100%)";
                                }
                              }}
                              onMouseOut={(e) => {
                                if (!isExpanded) {
                                  e.currentTarget.style.background = "#fff";
                                }
                              }}
                            >
                              <div>
                                <strong style={{ 
                                  fontSize: "1.3rem",
                                  color: "#764ba2",
                                  fontWeight: "600"
                                }}>
                                  📋 {sheet.assignmentName}
                                </strong>
                                {details && (
                                  <span style={{ 
                                    marginLeft: "15px", 
                                    color: "#667eea",
                                    fontSize: "1rem",
                                    fontWeight: "500",
                                    background: "rgba(102, 126, 234, 0.1)",
                                    padding: "4px 12px",
                                    borderRadius: "20px"
                                  }}>
                                    {slots.length} slot{slots.length !== 1 ? "s" : ""}
                                  </span>
                                )}
                              </div>
                              <span style={{ 
                                fontSize: "1.5rem",
                                color: "#764ba2",
                                transition: "transform 0.3s ease"
                              }}>
                                {isExpanded ? "▼" : "▶"}
                              </span>
                            </div>

                            {isExpanded && details && (
                              <div style={{ 
                                padding: "25px",
                                background: "linear-gradient(135deg, rgba(102, 126, 234, 0.05) 0%, rgba(118, 75, 162, 0.05) 100%)",
                                borderTop: "2px solid rgba(102, 126, 234, 0.2)"
                              }}>
                                {slots.length === 0 ? (
                                  <p style={{ 
                                    color: "#999", 
                                    fontStyle: "italic",
                                    textAlign: "center",
                                    fontSize: "1.1rem",
                                    padding: "20px"
                                  }}>
                                    No slots available for this sign-up sheet.
                                  </p>
                                ) : (
                                  <div>
                                    <h4 style={{ 
                                      marginBottom: "20px",
                                      color: "#764ba2",
                                      fontSize: "1.4rem",
                                      fontWeight: "600"
                                    }}>
                                      ⏰ Available Slots:
                                    </h4>
                                    <div style={{ display: "grid", gap: "15px" }}>
                                      {slots.map((slot) => {
                                        const signupCount = slot.signupCount || (slot.members ? slot.members.length : 0);
                                        const isFull = signupCount >= slot.maxMembers;
                                        return (
                                          <div
                                            key={slot.id}
                                            style={{
                                              padding: "20px",
                                              border: `2px solid ${isFull ? "#ff6b6b" : "#667eea"}`,
                                              borderRadius: "12px",
                                              background: isFull 
                                                ? "linear-gradient(135deg, rgba(255, 107, 107, 0.1) 0%, rgba(255, 107, 107, 0.05) 100%)"
                                                : "linear-gradient(135deg, rgba(102, 126, 234, 0.1) 0%, rgba(118, 75, 162, 0.05) 100%)",
                                              transition: "all 0.3s ease"
                                            }}
                                            onMouseEnter={(e) => {
                                              e.currentTarget.style.transform = "translateX(5px)";
                                              e.currentTarget.style.boxShadow = "0 5px 15px rgba(102, 126, 234, 0.3)";
                                            }}
                                            onMouseLeave={(e) => {
                                              e.currentTarget.style.transform = "translateX(0)";
                                              e.currentTarget.style.boxShadow = "none";
                                            }}
                                          >
                                            <div style={{ 
                                              display: "flex", 
                                              justifyContent: "space-between",
                                              flexWrap: "wrap",
                                              gap: "15px",
                                              alignItems: "center"
                                            }}>
                                              <div style={{ flex: 1 }}>
                                                <div style={{
                                                  color: "#764ba2",
                                                  fontWeight: "600",
                                                  marginBottom: "8px",
                                                  fontSize: "1.1rem"
                                                }}>
                                                  📅 Date & Time:
                                                </div>
                                                <div style={{ color: "#555", fontSize: "1rem" }}>
                                                  {formatDateTime(slot.startTime)} - {formatDateTime(slot.endTime)}
                                                </div>
                                              </div>
                                              <div style={{
                                                background: isFull 
                                                  ? "linear-gradient(135deg, #ff6b6b 0%, #ee5a6f 100%)"
                                                  : "linear-gradient(135deg, #667eea 0%, #764ba2 100%)",
                                                color: "white",
                                                padding: "10px 20px",
                                                borderRadius: "25px",
                                                fontWeight: "600",
                                                fontSize: "1rem",
                                                boxShadow: "0 4px 15px rgba(102, 126, 234, 0.3)"
                                              }}>
                                                👥 {signupCount} / {slot.maxMembers}
                                              </div>
                                            </div>
                                          </div>
                                        );
                                      })}
                                    </div>
                                  </div>
                                )}
                              </div>
                            )}

                            {isExpanded && !details && (
                              <div style={{ 
                                padding: "25px",
                                background: "linear-gradient(135deg, rgba(102, 126, 234, 0.05) 0%, rgba(118, 75, 162, 0.05) 100%)",
                                borderTop: "2px solid rgba(102, 126, 234, 0.2)",
                                textAlign: "center",
                                color: "#764ba2",
                                fontSize: "1.1rem"
                              }}>
                                ⏳ Loading...
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}

          {searchQuery && searchResults.length === 0 && !loading && (
            <div style={{
              textAlign: "center",
              padding: "40px",
              background: "rgba(102, 126, 234, 0.1)",
              borderRadius: "15px",
              border: "2px dashed rgba(102, 126, 234, 0.3)"
            }}>
              <p style={{ 
                color: "#764ba2", 
                fontStyle: "italic", 
                fontSize: "1.2rem",
                fontWeight: "500"
              }}>
                🔍 No courses found matching "{searchQuery}".
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
