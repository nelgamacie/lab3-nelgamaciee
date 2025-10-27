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
  
// ======================================================
// MEMBERS (Dropdown-Driven + Checkbox Delete)
// ======================================================

// Handle adding a new member to a selected course
document.getElementById("addMemberForm").addEventListener("submit", async (e) => {
    e.preventDefault(); // Prevents the page from reloading after submission
  
    // Check that a course has been selected from the dropdown
    const courseSel = document.getElementById("memberCourseSelect").value;
    if (!courseSel) return alert("Please select a course first.");
  
    // Parse selected course (term and section values)
    const { term, section } = JSON.parse(courseSel);
  
    // Build the new member object from input fields
    const member = {
      id: sanitizeInput(document.getElementById("memberID").value),
      first: sanitizeInput(document.getElementById("firstName").value),
      last: sanitizeInput(document.getElementById("lastName").value),
      role: sanitizeInput(document.getElementById("role").value),
    };
  
    // Send a POST request to the backend to add this member to the selected course
    const res = await apiRequest("/api/members", "POST", { term, section, members: [member] });
  
    // Show confirmation or error message
    alert(res.error || `✅ Added: ${member.first} ${member.last} (${member.id})`);
  
    // Reset the form after successful submission
    e.target.reset();
  
    // Refresh all member dropdowns and related lists to reflect changes
    await refreshAfter("member", { term, section });
  });
  
  
  // Handle viewing members for the selected course
  document.getElementById("viewMembersBtn").addEventListener("click", async () => {
    // Ensure a course is selected before trying to view members
    const courseSel = document.getElementById("memberCourseSelect").value;
    if (!courseSel) return alert("Select a course first.");
  
    const { term, section } = JSON.parse(courseSel);
  
    // Get all members for the selected course from the backend
    const members = await apiRequest(`/api/members?term=${term}&section=${section}`);
  
    // Get the container where members will be displayed
    const container = document.getElementById("memberList");
    clearElement(container); // Clear existing content
  
    // If there are no members, display a friendly message
    if (!members.length) {
      container.textContent = "No members found.";
      return;
    }
  
    // --- Create a "Select All" checkbox at the top ---
    const selectAllDiv = document.createElement("div");
    const selectAll = document.createElement("input");
    selectAll.type = "checkbox";
    selectAll.id = "selectAll";
    const label = document.createElement("label");
    label.textContent = "Select All";
    label.htmlFor = "selectAll";
    selectAllDiv.appendChild(selectAll);
    selectAllDiv.appendChild(label);
    container.appendChild(selectAllDiv);
  
    // --- Display each member as a checkbox card ---
    members.forEach((m) => {
      const div = document.createElement("div");
      div.className = "memberCard";
  
      // Create a checkbox for each member
      const cb = document.createElement("input");
      cb.type = "checkbox";
      cb.className = "memberCheckbox";
      cb.value = m.id;
  
      // Show member ID, name, and role next to the checkbox
      const span = document.createElement("span");
      span.textContent = `${m.id} - ${m.first} ${m.last} (${m.role})`;
  
      // Add the checkbox and text to the div
      div.appendChild(cb);
      div.appendChild(span);
      container.appendChild(div);
    });
  
    // --- Handle "Select All" checkbox toggle ---
    selectAll.addEventListener("change", () => {
      // If "Select All" is checked, check all member checkboxes; otherwise, uncheck them
      document.querySelectorAll(".memberCheckbox").forEach((cb) => {
        cb.checked = selectAll.checked;
      });
    });
  });
  
  
  // Handle deleting selected members from a course
  document.getElementById("deleteSelectedBtn").addEventListener("click", async () => {
    // Ensure a course is selected first
    const courseSel = document.getElementById("memberCourseSelect").value;
    if (!courseSel) return alert("Select a course first.");
  
    const { term, section } = JSON.parse(courseSel);
  
    // Collect the IDs of all checked members
    const ids = Array.from(document.querySelectorAll(".memberCheckbox"))
      .filter((cb) => cb.checked)
      .map((cb) => cb.value);
  
    // If no members are selected, show a warning
    if (ids.length === 0) return alert("Select at least one member to delete.");
  
    // Send DELETE request to the backend to remove those members
    const res = await apiRequest("/api/members", "DELETE", { term, section, ids });
  
    // Display result message
    alert(res.message || res.error);
  
    // Refresh the member dropdowns and list after deletion
    await refreshAfter("member", { term, section });
  
    // Automatically reload the member list to reflect the updated data
    document.getElementById("viewMembersBtn").click();
  });  
  
