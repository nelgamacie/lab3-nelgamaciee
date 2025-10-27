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
  
  // ======================================================
// SIGN-UP SHEETS
// ======================================================

// Handle creating a new signup sheet
document.getElementById("createSignupForm").addEventListener("submit", async (e) => {
    e.preventDefault(); // Prevents the default page reload behavior
  
    // Gather all input values from the signup sheet creation form
    const body = {
      term: document.getElementById("sheetTerm").value,
      section: document.getElementById("sheetSection").value || 1, // Default section = 1 if empty
      name: sanitizeInput(document.getElementById("sheetName").value),
      notBefore: document.getElementById("sheetBefore").value,
      notAfter: document.getElementById("sheetAfter").value,
    };
  
    // Send POST request to create a new signup sheet on the backend
    const res = await apiRequest("/api/signup", "POST", body);
  
    // Display server response (either success or error)
    alert(res.error || res.message);
  
    // Refresh the sheet dropdowns and displays to show the new sheet if successful
    if (!res.error) await refreshAfter("sheet", { term: body.term, section: body.section });
  });
  
  
  // Handle deleting an existing signup sheet
  document.getElementById("deleteSignupForm").addEventListener("submit", async (e) => {
    e.preventDefault();
  
    // Read the sheet ID from the delete form
    const id = document.getElementById("deleteSheetID").value;
  
    // Send DELETE request to backend
    const res = await apiRequest("/api/signup", "DELETE", { id });
  
    // Show confirmation or error message
    alert(res.message || res.error);
  
    // Refresh dropdowns and lists after deletion
    await refreshAfter("sheet");
  });
  
  
  // Handle viewing a specific signup sheet and displaying its details
  document.getElementById("viewSignupForm").addEventListener("submit", async (e) => {
    e.preventDefault();
  
    const select = document.getElementById("viewSheetSelect");
    const id = select.value;
  
    // Ensure a signup sheet is selected
    if (!id) return alert("Please select a sign-up sheet.");
  
    // Retrieve all signup sheets for the hardcoded course (Term 1259, Section 1)
    // In a full version, this could dynamically use the selected course.
    const sheets = await apiRequest(`/api/signups?term=1259&section=1`);
    const sheet = sheets.find((s) => s.id === parseInt(id));
  
    // Clear existing displayed sheets
    const list = document.getElementById("signupList");
    clearElement(list);
  
    // Handle case where no data is found for the given ID
    if (!sheet) {
      list.textContent = "No data found for that sheet.";
      return;
    }
  
    // Create a visual card showing the signup sheet's information
    const div = document.createElement("div");
    div.className = "courseCard";
    div.textContent = `ID: ${sheet.id} — ${sheet.name} (${sheet.notBefore} → ${sheet.notAfter})`;
    list.appendChild(div);
  });
  

  // ======================================================
  // SLOTS
  // ======================================================
  
  // Handle creating time slots under a specific signup sheet
  document.getElementById("addSlotForm").addEventListener("submit", async (e) => {
    e.preventDefault(); // Prevents page reload
  
    // Gather all slot parameters from form inputs
    const body = {
      signupID: document.getElementById("slotSheetID").value,
      start: document.getElementById("slotStart").value,
      duration: document.getElementById("slotDuration").value,
      numSlots: document.getElementById("slotNum").value,
      maxMembers: document.getElementById("slotMax").value,
    };
  
    // Send POST request to backend to create slots
    const res = await apiRequest("/api/slots", "POST", body);
  
    // Show the backend response message
    alert(res.message || res.error);
  
    // Refresh dropdowns and lists to reflect the new slots
    await refreshAfter("slot", { signupID: body.signupID });
  });
  
  
  // Handle viewing all slots for a specific signup sheet
  document.getElementById("viewSlotsForm").addEventListener("submit", async (e) => {
    e.preventDefault();
  
    // Read the signup sheet ID to view its slots
    const id = document.getElementById("viewSlotSheet").value;
  
    // Request all slots for that signup sheet from backend
    const slots = await apiRequest(`/api/slots?signupID=${id}`);
  
    // Clear existing slot display list
    const list = document.getElementById("slotList");
    clearElement(list);
  
    // Handle case where no slots exist for this sheet
    if (!slots.length) {
      list.textContent = "No slots found.";
      return;
    }
  
    // For each slot, create a visual card with its information
    slots.forEach((sl) => {
      const div = document.createElement("div");
      div.className = "memberCard";
      div.textContent = `Slot ${sl.id}: ${sl.start} (${sl.duration} min, max ${sl.maxMembers}) - Members: ${
        sl.members?.length || 0
      }`;
      list.appendChild(div);
    });
  });
  
  // ======================================================
// SIGN-UP / REMOVE
// ======================================================

// Handle signing up a member for a specific slot in a signup sheet
document.getElementById("signupMemberForm").addEventListener("submit", async (e) => {
    e.preventDefault(); // Prevent page reload on form submission
  
    // Collect form input values to send to backend
    const body = {
      signupID: document.getElementById("signupSheetID").value,
      slotID: document.getElementById("signupSlotID").value,
      memberID: document.getElementById("signupMemberID").value,
    };
  
    // Send POST request to backend to sign up a member
    const res = await apiRequest("/api/signup/member", "POST", body);
  
    // Show success or error message from backend
    alert(res.error || `✅ ${body.memberID} signed up for Sheet ${body.signupID}, Slot ${body.slotID}`);
  
    // Refresh the slot dropdown and lists to show the updated data
    await refreshAfter("slot", { signupID: body.signupID });
  });
  
  
  // Handle removing a member from a signup sheet slot
  document.getElementById("removeSignupForm").addEventListener("submit", async (e) => {
    e.preventDefault(); // Prevent form reload
  
    // Gather input data for member removal
    const body = {
      signupID: document.getElementById("removeSheetID").value,
      memberID: document.getElementById("removeMemberID").value,
    };
  
    // Send DELETE request to backend to remove member from that sheet
    const res = await apiRequest("/api/signup/member", "DELETE", body);
  
    // Display confirmation or error to the user
    alert(res.error || `❌ ${body.memberID} removed from Sheet ${body.signupID}`);
  
    // Refresh the slot dropdowns so the UI reflects updated data
    await refreshAfter("slot", { signupID: body.signupID });
  });
  
  
  // ======================================================
  // MODIFY SLOT
  // ======================================================
  
  // Handle modifying slot details such as duration, max members, or start time
  document.getElementById("modifySlotForm").addEventListener("submit", async (e) => {
    e.preventDefault(); // ✅ Prevent page reload when form is submitted
  
    // Read and parse form inputs
    const id = parseInt(document.getElementById("modSlotID").value);
    const duration = parseInt(document.getElementById("modDuration").value);
    const maxMembers = parseInt(document.getElementById("modMax").value);
    const start = document.getElementById("modStart").value;
  
    // Ensure a valid slot is selected
    if (!id) return alert("Please select a slot to modify.");
  
    // Build an updates object only for provided fields
    const updates = {};
    if (!isNaN(duration) && duration > 0) updates.duration = duration;
    if (!isNaN(maxMembers) && maxMembers > 0) updates.maxMembers = maxMembers;
    if (start) updates.start = start;
  
    // Require at least one field to update
    if (Object.keys(updates).length === 0)
      return alert("Please provide at least one field to update.");
  
    // Send PUT request to backend with slot ID and updates
    const res = await apiRequest("/api/slot", "PUT", { id, updates });
  
    // Handle different response cases (error, warning, success)
    if (res.error) {
      alert(`❌ ${res.error}`);
    } else if (res.warning) {
      // If slot already has members, display their IDs as a warning
      const memberList = res.members
        ? res.members.map(m => (typeof m === "object" ? m.id : m)).join(", ")
        : "None";
      alert(`⚠️ ${res.warning}\nMembers: ${memberList}`);
    } else {
      alert(`✅ Slot ${id} updated successfully.`);
    }
  
    // Refresh the slot dropdown to show the latest data
    await refreshAfter("slot", { signupID: document.getElementById("slotSheetID").value });
  });
  

  // ======================================================
  // GRADING
  // ======================================================
  
  // Handle entering or updating a member's grade and comment for a signup sheet
  document.getElementById("enterGradeForm").addEventListener("submit", async (e) => {
    e.preventDefault(); // Prevent form submission reload
  
    // Collect grade entry input values
    const payload = {
      memberID: document.getElementById("gradeMemberID").value.trim(),
      sheetID: parseInt(document.getElementById("gradeSheetID").value),
      grade: parseInt(document.getElementById("gradeValue").value),
      comment: document.getElementById("gradeComment").value.trim(),
    };
  
    // Send PUT request to backend to record or update grade
    const res = await apiRequest("/api/grade", "PUT", payload);
  
    // Display the result message from backend (success or error)
    const resultDiv = document.getElementById("gradeResult");
    clearElement(resultDiv);
    const p = document.createElement("p");
    p.textContent = res.message || res.error;
    resultDiv.appendChild(p);
  });
  
  
  // ======================================================
  // VIEW GRADES BY SLOT
  // ======================================================
  
  // Handle displaying all member grades for a specific slot
  document.getElementById("viewGradesForm").addEventListener("submit", async (e) => {
    e.preventDefault(); // Prevent default reload
  
    const slotID = document.getElementById("gradeSlotID").value.trim();
    const list = document.getElementById("gradeList");
    clearElement(list); // Clear any existing results
  
    // Ensure a slot is selected before requesting grades
    if (!slotID) {
      list.textContent = "Select a slot first.";
      return;
    }
  
    // Fetch all members and their grades for the selected slot
    const members = await apiRequest(`/api/grades?slotID=${slotID}`);
  
    // Handle case where no grades exist for the slot
    if (!members.length) {
      list.textContent = "No grades found.";
      return;
    }
  
    // Display each member's grade and comment as a card element
    members.forEach((m) => {
      const div = document.createElement("div");
      div.className = "memberCard";
      div.textContent = `${m.first} ${m.last} (${m.memberID}) – Grade: ${m.grade ?? "N/A"} | Comment: ${
        m.comment || "None"
      }`;
      list.appendChild(div);
    });
  });

