  // ======================================================
  // COURSES
  // ======================================================
  
  // Handle creating a new course.
  // Reads form input, sends it to the backend, and refreshes the course list and dropdowns.
  document.getElementById("createCourseForm").addEventListener("submit", async (e) => {
    e.preventDefault(); // Prevents the page from reloading on form submission
  
    const term = parseInt(document.getElementById("term").value);
    const name = sanitizeInput(document.getElementById("courseName").value);
    const section = parseInt(document.getElementById("section").value) || 1;
  
    // Send POST request to backend to create the course
    const res = await apiRequest("/api/course", "POST", { term, name, section });
  
    // Show success or error message to the user
    alert(res.error || `✅ Created: ${name} (Term ${term}, Section ${section})`);
  
    // Reload the visible list of courses and update dropdown menus everywhere
    await loadCourses();
    await refreshAfter("course", { term, section });
  });
  
  // Handle deleting an existing course.
  // Reads form input, calls backend to delete the course, and refreshes the UI.
  document.getElementById("deleteCourseForm").addEventListener("submit", async (e) => {
    e.preventDefault();
  
    const term = parseInt(document.getElementById("delTerm").value);
    const section = parseInt(document.getElementById("delSection").value) || 1;
  
    // Send DELETE request to remove the selected course
    const res = await apiRequest("/api/course", "DELETE", { term, section });
  
    // Display confirmation or error
    alert(res.error || `🗑️ Deleted Course: Term ${term}, Section ${section}`);
  
    // Refresh the course display and dropdowns
    await loadCourses();
    await refreshAfter("course");
  });
  
  // Loads all existing courses and displays them on the Courses tab.
  // Each course is shown with its name, term, section, and number of members.
  async function loadCourses() {
    const container = document.getElementById("courseList");
    clearElement(container); // Remove any previous entries
  
    // Request all course data from the backend
    const courses = await apiRequest("/api/courses");
  
    // If no courses exist yet, show a placeholder message
    if (!courses.length) {
      container.textContent = "No courses created yet.";
      return;
    }
  
    // Create and display a visual card for each course
    courses.forEach((c) => {
      const div = document.createElement("div");
      div.className = "courseCard";
      div.textContent = `${c.name} (Term ${c.term}, Section ${c.section}) – ${
        c.members?.length || 0
      } member(s)`;
      container.appendChild(div);
    });
  }
  
