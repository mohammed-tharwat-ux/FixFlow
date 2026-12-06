/* ==========================================================================
   FixFlow Core Domain Models, Demo Seed Data, Validation & Service Layer
   Mirrors com.fixflow.data.DemoDataLoader, validation/*, and service/*
   ========================================================================== */

(function (global) {
  "use strict";

  const STORAGE_KEY = "fixflow_web_state_v1";
  const DEFAULT_PASSWORD = "Password123!";

  const ROLES = Object.freeze({
    ADMIN: "ADMIN",
    TECHNICIAN: "TECHNICIAN",
    USER: "USER"
  });

  const CATEGORIES = ["HARDWARE", "SOFTWARE", "NETWORK", "ELECTRICAL", "FACILITY", "OTHER"];
  const PRIORITIES = ["LOW", "MEDIUM", "HIGH", "CRITICAL"];
  const TICKET_STATUSES = ["OPEN", "ASSIGNED", "IN_PROGRESS", "RESOLVED", "CLOSED", "CANCELLED"];

  const SLA_HOURS = Object.freeze({
    CRITICAL: 2,
    HIGH: 8,
    MEDIUM: 24,
    LOW: 72
  });

  const CRITICAL_KEYWORDS = [
    "emergency", "danger", "hazard", "fire", "outage", "spark", "explosion", "blackout", "smoke"
  ];

  const ALLOWED_TRANSITIONS = Object.freeze({
    OPEN: new Set(["ASSIGNED", "CANCELLED"]),
    ASSIGNED: new Set(["IN_PROGRESS", "CANCELLED"]),
    IN_PROGRESS: new Set(["RESOLVED"]),
    RESOLVED: new Set(["CLOSED"]),
    CLOSED: new Set(),
    CANCELLED: new Set()
  });

  // --- Validation Rules (mirrors ValidationUtils / UserValidator / TicketValidator) ---
  const FULL_NAME_PATTERN = /^[\p{L}][\p{L}\s'-]*[\p{L}]$/u;
  const USERNAME_PATTERN = /^[a-zA-Z][a-zA-Z0-9_]{2,19}$/;
  const EMAIL_PATTERN = /^[a-zA-Z0-9_+&*-]+(?:\.[a-zA-Z0-9_+&*-]+)*@(?:[a-zA-Z0-9-]+\.)+[a-zA-Z]{2,7}$/;
  const PHONE_PATTERN = /^\+?[0-9\s\-().]{7,20}$/;

  function validateFullName(fullName) {
    if (!fullName || !fullName.trim()) throw new Error("Full name cannot be null or empty");
    const trimmed = fullName.trim();
    if (trimmed.length < 2) throw new Error("Full name must be at least 2 characters long");
    if (trimmed.length > 50) throw new Error("Full name cannot exceed 50 characters");
    if (!FULL_NAME_PATTERN.test(trimmed)) throw new Error("Full name contains invalid characters");
  }

  function validateUsername(username) {
    if (!username || !username.trim()) throw new Error("Username cannot be null or empty");
    if (username !== username.trim()) throw new Error("Username cannot have leading or trailing whitespace");
    if (username.length < 3) throw new Error("Username must be at least 3 characters long");
    if (username.length > 20) throw new Error("Username cannot exceed 20 characters");
    if (!USERNAME_PATTERN.test(username)) {
      throw new Error("Username must start with a letter and contain only alphanumeric characters or underscores");
    }
  }

  function validateEmail(email) {
    if (!email || !email.trim()) throw new Error("Email cannot be null or empty");
    const trimmed = email.trim();
    if (trimmed.length > 100) throw new Error("Email cannot exceed 100 characters");
    if (!EMAIL_PATTERN.test(trimmed)) throw new Error("Email format is invalid: " + email);
  }

  function validatePhoneNumber(phone) {
    if (!phone || !phone.trim()) throw new Error("Phone number is required.");
    const trimmed = phone.trim();
    if (trimmed.length < 7 || trimmed.length > 20 || !PHONE_PATTERN.test(trimmed)) {
      throw new Error("Phone number format is invalid: " + phone);
    }
    const digits = (trimmed.match(/\d/g) || []).length;
    if (digits < 7 || digits > 15) {
      throw new Error("Phone number must contain between 7 and 15 digits");
    }
  }

  function validatePassword(password) {
    if (!password) throw new Error("Password cannot be null or empty");
    if (password.length < 8) throw new Error("Password must be at least 8 characters long");
    if (password.length > 64) throw new Error("Password cannot exceed 64 characters");
    const hasUpper = /[A-Z]/.test(password);
    const hasLower = /[a-z]/.test(password);
    const hasDigit = /\d/.test(password);
    const hasSpecial = /[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(password);
    if (!hasUpper || !hasLower || !hasDigit || !hasSpecial) {
      throw new Error("Password must contain at least one uppercase letter, one lowercase letter, one digit, and one special character");
    }
  }

  function validateTicketFields(title, description, category, location) {
    if (!title || !title.trim()) throw new Error("Ticket title cannot be null or empty");
    const t = title.trim();
    if (t.length < 3) throw new Error("Ticket title must be at least 3 characters long");
    if (t.length > 100) throw new Error("Ticket title cannot exceed 100 characters");

    if (!description || !description.trim()) throw new Error("Ticket description cannot be null or empty");
    const d = description.trim();
    if (d.length < 5) throw new Error("Ticket description must be at least 5 characters long");
    if (d.length > 1000) throw new Error("Ticket description cannot exceed 1000 characters");

    if (!category || !CATEGORIES.includes(category)) throw new Error("Ticket category cannot be null");

    if (!location || !location.trim()) throw new Error("Location cannot be null or empty");
    const l = location.trim();
    if (l.length < 2) throw new Error("Location must be at least 2 characters long");
    if (l.length > 100) throw new Error("Location cannot exceed 100 characters");
  }

  // --- Priority Service (mirrors PriorityService.java) ---
  function evaluatePriority(category, title, description, explicitPriority) {
    if (explicitPriority && PRIORITIES.includes(explicitPriority)) {
      return explicitPriority;
    }
    if (!category) throw new Error("Category cannot be null for priority evaluation");
    const combined = ((title || "") + " " + (description || "")).toLowerCase();
    for (const kw of CRITICAL_KEYWORDS) {
      if (combined.includes(kw)) return "CRITICAL";
    }
    switch (category) {
      case "ELECTRICAL":
        return "HIGH";
      case "NETWORK":
      case "HARDWARE":
        return "MEDIUM";
      case "SOFTWARE":
      case "FACILITY":
      case "OTHER":
      default:
        return "LOW";
    }
  }

  // --- Seed Factory (mirrors DemoDataLoader.java) ---
  function createInitialState() {
    const now = Date.now();
    // Stagger seed timestamps slightly (minutes ago) for realistic SLA and resolution metrics while staying strictly within SLA
    const minsAgo = (m) => new Date(now - m * 60000).toISOString();

    const users = [
      {
        id: 1,
        fullName: "Sarah Admin",
        username: "admin",
        email: "admin@fixflow.com",
        phoneNumber: null,
        password: DEFAULT_PASSWORD,
        role: ROLES.ADMIN,
        status: "ACTIVE",
        createdAt: minsAgo(240),
        updatedAt: minsAgo(240)
      },
      {
        id: 2,
        fullName: "Bob Technician",
        username: "tech_bob",
        email: "tech@fixflow.com",
        phoneNumber: null,
        password: DEFAULT_PASSWORD,
        role: ROLES.TECHNICIAN,
        status: "ACTIVE",
        createdAt: minsAgo(240),
        updatedAt: minsAgo(240)
      },
      {
        id: 3,
        fullName: "Alice Technician",
        username: "tech_alice",
        email: "alice.tech@fixflow.com",
        phoneNumber: null,
        password: DEFAULT_PASSWORD,
        role: ROLES.TECHNICIAN,
        status: "ACTIVE",
        createdAt: minsAgo(240),
        updatedAt: minsAgo(240)
      },
      {
        id: 4,
        fullName: "John User",
        username: "john_user",
        email: "user@fixflow.com",
        phoneNumber: null,
        password: DEFAULT_PASSWORD,
        role: ROLES.USER,
        status: "ACTIVE",
        createdAt: minsAgo(240),
        updatedAt: minsAgo(240)
      },
      {
        id: 5,
        fullName: "Emily Watson",
        username: "emily_w",
        email: "emily@fixflow.com",
        phoneNumber: null,
        password: DEFAULT_PASSWORD,
        role: ROLES.USER,
        status: "ACTIVE",
        createdAt: minsAgo(240),
        updatedAt: minsAgo(240)
      }
    ];

    const tickets = [
      {
        id: 1,
        reporterId: 4,
        title: "Projector not working in Room 302",
        description: "The ceiling HDMI projector fails to turn on and displays a red lamp warning indicator.",
        category: "HARDWARE",
        location: "Building A, Room 302",
        priority: "MEDIUM",
        status: "OPEN",
        assignedTechnicianId: null,
        createdAt: minsAgo(45),
        updatedAt: minsAgo(45),
        resolvedAt: null,
        closedAt: null,
        resolutionNotes: null
      },
      {
        id: 2,
        reporterId: 5,
        title: "Total Internet outage on 2nd floor",
        description: "All ethernet and WiFi access points on the second floor are down.",
        category: "NETWORK",
        location: "Building B, Floor 2",
        priority: "CRITICAL",
        status: "IN_PROGRESS",
        assignedTechnicianId: 2,
        createdAt: minsAgo(35),
        updatedAt: minsAgo(25),
        resolvedAt: null,
        closedAt: null,
        resolutionNotes: null
      },
      {
        id: 3,
        reporterId: 4,
        title: "Broken air conditioner in Server Room",
        description: "Server room temperature reaching 32C due to AC unit failure.",
        category: "FACILITY",
        location: "Data Center 1",
        priority: "HIGH",
        status: "RESOLVED",
        assignedTechnicianId: 3,
        createdAt: minsAgo(150),
        updatedAt: minsAgo(42),
        resolvedAt: minsAgo(42),
        closedAt: null,
        resolutionNotes: "Replaced compressor capacitor and refilled coolant."
      },
      {
        id: 4,
        reporterId: 5,
        title: "Electrical outlet sparking",
        description: "Wall socket near desk 14 is sparking when plugging in chargers.",
        category: "ELECTRICAL",
        location: "Building A, Room 104",
        priority: "HIGH",
        status: "CLOSED",
        assignedTechnicianId: 2,
        createdAt: minsAgo(210),
        updatedAt: minsAgo(90),
        resolvedAt: minsAgo(125),
        closedAt: minsAgo(90),
        resolutionNotes: "Replaced faulty socket and insulated wiring."
      }
    ];

    const notifications = [
      {
        id: 1,
        recipientId: 4,
        ticketId: 1,
        type: "TICKET_CREATED",
        title: "Ticket Created #1",
        message: "Your maintenance ticket 'Projector not working in Room 302' has been submitted successfully.",
        createdAt: minsAgo(45),
        isRead: false
      },
      {
        id: 2,
        recipientId: 5,
        ticketId: 2,
        type: "TICKET_CREATED",
        title: "Ticket Created #2",
        message: "Your maintenance ticket 'Total Internet outage on 2nd floor' has been submitted successfully.",
        createdAt: minsAgo(35),
        isRead: false
      },
      {
        id: 3,
        recipientId: 2,
        ticketId: 2,
        type: "TECHNICIAN_ASSIGNED",
        title: "New Ticket Assigned #2",
        message: "You have been assigned to maintenance ticket: Total Internet outage on 2nd floor (CRITICAL)",
        createdAt: minsAgo(30),
        isRead: false
      },
      {
        id: 4,
        recipientId: 5,
        ticketId: 2,
        type: "STATUS_CHANGED",
        title: "Technician Assigned #2",
        message: "Technician Bob Technician has been assigned to your ticket.",
        createdAt: minsAgo(30),
        isRead: false
      },
      {
        id: 5,
        recipientId: 5,
        ticketId: 2,
        type: "STATUS_CHANGED",
        title: "Ticket In Progress #2",
        message: "Work has started on your ticket by Bob Technician",
        createdAt: minsAgo(25),
        isRead: false
      },
      {
        id: 6,
        recipientId: 4,
        ticketId: 3,
        type: "TICKET_CREATED",
        title: "Ticket Created #3",
        message: "Your maintenance ticket 'Broken air conditioner in Server Room' has been submitted successfully.",
        createdAt: minsAgo(150),
        isRead: false
      },
      {
        id: 7,
        recipientId: 3,
        ticketId: 3,
        type: "TECHNICIAN_ASSIGNED",
        title: "New Ticket Assigned #3",
        message: "You have been assigned to maintenance ticket: Broken air conditioner in Server Room (HIGH)",
        createdAt: minsAgo(130),
        isRead: false
      },
      {
        id: 8,
        recipientId: 4,
        ticketId: 3,
        type: "TICKET_RESOLVED",
        title: "Ticket Resolved #3",
        message: "Your ticket has been resolved: Replaced compressor capacitor and refilled coolant.",
        createdAt: minsAgo(42),
        isRead: false
      },
      {
        id: 9,
        recipientId: 5,
        ticketId: 4,
        type: "TICKET_RESOLVED",
        title: "Ticket Resolved #4",
        message: "Your ticket has been resolved: Replaced faulty socket and insulated wiring.",
        createdAt: minsAgo(125),
        isRead: false
      },
      {
        id: 10,
        recipientId: 2,
        ticketId: 4,
        type: "TICKET_CLOSED",
        title: "Ticket Closed #4",
        message: "Ticket #4 has been closed.",
        createdAt: minsAgo(90),
        isRead: false
      }
    ];

    return {
      nextUserId: 6,
      nextTicketId: 5,
      nextNotificationId: 11,
      nextFeedbackId: 1,
      users,
      tickets,
      notifications,
      feedbacks: [],
      currentUserId: null,
      darkMode: false
    };
  }

  function loadState() {
    try {
      const raw = global.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && Array.isArray(parsed.users) && Array.isArray(parsed.tickets)) {
          return parsed;
        }
      }
    } catch (_) {
      // Ignore corrupted or blocked storage
    }
    const fresh = createInitialState();
    saveState(fresh);
    return fresh;
  }

  function saveState(state) {
    try {
      global.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (_) {
      // Storage unavailable (private mode/quota)
    }
  }

  let state = loadState();

  function getUserById(id) {
    return state.users.find((u) => u.id === id) || null;
  }

  function getCurrentUser() {
    return state.currentUserId ? getUserById(state.currentUserId) : null;
  }

  function setDarkMode(dark) {
    state.darkMode = Boolean(dark);
    saveState(state);
  }

  function isDarkMode() {
    return Boolean(state.darkMode);
  }

  function resetDemoData() {
    const dark = state.darkMode;
    state = createInitialState();
    state.darkMode = dark;
    saveState(state);
    return state;
  }

  // --- Auth & User Service ---
  function login(username, password) {
    if (!username || !username.trim()) throw new Error("Username cannot be empty");
    if (!password) throw new Error("Password cannot be empty");
    const u = state.users.find((item) => item.username.toLowerCase() === username.trim().toLowerCase());
    if (!u) throw new Error("Invalid username or password");
    if (u.status !== "ACTIVE") throw new Error("User account is not active");
    if (u.password !== password) throw new Error("Invalid username or password");
    state.currentUserId = u.id;
    saveState(state);
    return u;
  }

  function logout() {
    state.currentUserId = null;
    saveState(state);
  }

  function registerUser({ fullName, username, email, phoneNumber, password }) {
    validateFullName(fullName);
    validateUsername(username);
    validateEmail(email);
    validatePhoneNumber(phoneNumber);
    validatePassword(password);

    if (state.users.some((u) => u.username.toLowerCase() === username.trim().toLowerCase())) {
      throw new Error("Username '" + username.trim() + "' is already taken");
    }
    if (state.users.some((u) => u.email.toLowerCase() === email.trim().toLowerCase())) {
      throw new Error("Email '" + email.trim() + "' is already registered");
    }

    const nowIso = new Date().toISOString();
    const newUser = {
      id: state.nextUserId++,
      fullName: fullName.trim(),
      username: username.trim(),
      email: email.trim(),
      phoneNumber: phoneNumber.trim(),
      password,
      role: ROLES.USER,
      status: "ACTIVE",
      createdAt: nowIso,
      updatedAt: nowIso
    };
    state.users.push(newUser);
    state.currentUserId = newUser.id;
    saveState(state);
    return newUser;
  }

  function resetPassword(usernameOrEmail, newPassword) {
    if (!usernameOrEmail || !usernameOrEmail.trim()) {
      throw new Error("Please enter your username or registered email.");
    }
    validatePassword(newPassword);
    const needle = usernameOrEmail.trim().toLowerCase();
    const user = state.users.find(
      (u) => u.username.toLowerCase() === needle || u.email.toLowerCase() === needle
    );
    if (!user) throw new Error("No account found matching '" + usernameOrEmail.trim() + "'");
    user.password = newPassword;
    user.updatedAt = new Date().toISOString();
    saveState(state);
    return user;
  }

  // --- Notification Service ---
  function pushNotification(recipientId, ticketId, type, title, message) {
    if (!recipientId) return;
    state.notifications.unshift({
      id: state.nextNotificationId++,
      recipientId,
      ticketId,
      type,
      title,
      message,
      createdAt: new Date().toISOString(),
      isRead: false
    });
  }

  function getUserNotifications(userId) {
    return state.notifications
      .filter((n) => n.recipientId === userId)
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  }

  function getUnreadNotificationCount(userId) {
    return state.notifications.filter((n) => n.recipientId === userId && !n.isRead).length;
  }

  function markNotificationAsRead(notifId) {
    const n = state.notifications.find((x) => x.id === notifId);
    if (n) {
      n.isRead = true;
      saveState(state);
    }
  }

  function markAllNotificationsRead(userId) {
    state.notifications.forEach((n) => {
      if (n.recipientId === userId) n.isRead = true;
    });
    saveState(state);
  }

  // --- SLA Service (mirrors SLAService.java) ---
  function getSlaTargetHours(priority) {
    return SLA_HOURS[priority] || SLA_HOURS.MEDIUM;
  }

  function calculateDeadline(createdAtIso, priority) {
    const createdMs = new Date(createdAtIso).getTime();
    return new Date(createdMs + getSlaTargetHours(priority) * 3600 * 1000);
  }

  function calculateResolutionMs(ticket) {
    const startMs = new Date(ticket.createdAt).getTime();
    const endIso = ticket.resolvedAt || ticket.closedAt;
    if (!endIso) return 0;
    return Math.max(0, new Date(endIso).getTime() - startMs);
  }

  function calculateSlaStatus(ticket, nowMs = Date.now()) {
    const deadlineMs = calculateDeadline(ticket.createdAt, ticket.priority).getTime();
    if (ticket.status === "CANCELLED") return "PENDING";
    if (ticket.status === "RESOLVED" || ticket.status === "CLOSED") {
      const finishIso = ticket.resolvedAt || ticket.closedAt || ticket.updatedAt;
      return new Date(finishIso).getTime() > deadlineMs ? "VIOLATED" : "MET";
    }
    return nowMs > deadlineMs ? "VIOLATED" : "PENDING";
  }

  function getRemainingMs(ticket, nowMs = Date.now()) {
    const deadlineMs = calculateDeadline(ticket.createdAt, ticket.priority).getTime();
    return deadlineMs - nowMs;
  }

  function formatDurationHm(ms) {
    const absMs = Math.abs(ms);
    const totalMins = Math.floor(absMs / 60000);
    const hours = Math.floor(totalMins / 60);
    const mins = totalMins % 60;
    return hours + "h " + mins + "m";
  }

  // --- Ticket & Assignment Services ---
  function listAllTickets() {
    return state.tickets.slice();
  }

  function getTicketById(id) {
    return state.tickets.find((t) => t.id === Number(id)) || null;
  }

  function getTicketsByReporter(userId) {
    return state.tickets.filter((t) => t.reporterId === userId);
  }

  function getTicketsByTechnician(techId) {
    return state.tickets.filter((t) => t.assignedTechnicianId === techId);
  }

  function getAvailableTechnicians() {
    return state.users.filter((u) => u.role === ROLES.TECHNICIAN && u.status === "ACTIVE");
  }

  function createTicket({ reporterId, title, description, category, location, explicitPriority }) {
    const reporter = getUserById(reporterId);
    if (!reporter) throw new Error("Reporter not found");
    if (reporter.status !== "ACTIVE") throw new Error("Inactive user cannot create maintenance tickets");

    validateTicketFields(title, description, category, location);
    const resolvedPriority = evaluatePriority(category, title, description, explicitPriority || null);
    const nowIso = new Date().toISOString();

    const ticket = {
      id: state.nextTicketId++,
      reporterId: reporter.id,
      title: title.trim(),
      description: description.trim(),
      category,
      location: location.trim(),
      priority: resolvedPriority,
      status: "OPEN",
      assignedTechnicianId: null,
      createdAt: nowIso,
      updatedAt: nowIso,
      resolvedAt: null,
      closedAt: null,
      resolutionNotes: null
    };

    state.tickets.push(ticket);
    pushNotification(
      reporter.id,
      ticket.id,
      "TICKET_CREATED",
      "Ticket Created #" + ticket.id,
      "Your maintenance ticket '" + ticket.title + "' has been submitted successfully."
    );
    saveState(state);
    return ticket;
  }

  function updateTicket(ticketId, userId, { title, description, category, location }) {
    const ticket = getTicketById(ticketId);
    if (!ticket) throw new Error("Ticket not found");
    if (ticket.status === "CLOSED" || ticket.status === "CANCELLED") {
      throw new Error("Cannot modify a closed or cancelled ticket");
    }
    const user = getUserById(userId);
    if (!user) throw new Error("User not found");
    if (ticket.reporterId !== userId && user.role !== ROLES.ADMIN) {
      throw new Error("Only the reporter or an administrator can update this ticket");
    }
    validateTicketFields(title, description, category, location);
    ticket.title = title.trim();
    ticket.description = description.trim();
    ticket.category = category;
    ticket.location = location.trim();
    ticket.updatedAt = new Date().toISOString();
    saveState(state);
    return ticket;
  }

  function assignTechnician(ticketId, technicianId, assignedById) {
    const ticket = getTicketById(ticketId);
    if (!ticket) throw new Error("Ticket not found");
    if (ticket.status === "CLOSED" || ticket.status === "CANCELLED") {
      throw new Error("Cannot assign technician to a " + ticket.status + " ticket");
    }
    const tech = getUserById(technicianId);
    if (!tech || (tech.role !== ROLES.TECHNICIAN && tech.role !== ROLES.ADMIN)) {
      throw new Error("Assigned user must possess the TECHNICIAN or ADMIN role");
    }
    if (tech.status !== "ACTIVE") throw new Error("Cannot assign ticket to an inactive technician account");

    const assigner = getUserById(assignedById);
    if (!assigner || (assigner.role !== ROLES.ADMIN && assigner.id !== technicianId)) {
      throw new Error("Only administrators can assign tickets to technicians");
    }

    ticket.assignedTechnicianId = tech.id;
    if (ticket.status === "OPEN") {
      ticket.status = "ASSIGNED";
    }
    ticket.updatedAt = new Date().toISOString();

    pushNotification(
      tech.id,
      ticket.id,
      "TECHNICIAN_ASSIGNED",
      "New Ticket Assigned #" + ticket.id,
      "You have been assigned to maintenance ticket: " + ticket.title + " (" + ticket.priority + ")"
    );
    if (ticket.reporterId) {
      pushNotification(
        ticket.reporterId,
        ticket.id,
        "STATUS_CHANGED",
        "Technician Assigned #" + ticket.id,
        "Technician " + tech.fullName + " has been assigned to your ticket."
      );
    }

    saveState(state);
    return ticket;
  }

  function validateStatusTransition(ticket, targetStatus) {
    if (ticket.status === targetStatus) return;
    const allowed = ALLOWED_TRANSITIONS[ticket.status];
    if (!allowed || !allowed.has(targetStatus)) {
      throw new Error("Invalid ticket status transition from " + ticket.status + " to " + targetStatus);
    }
  }

  function startProgress(ticketId, actorId) {
    const ticket = getTicketById(ticketId);
    if (!ticket) throw new Error("Ticket not found");
    const actor = getUserById(actorId);
    if (!actor) throw new Error("User not found");
    if (ticket.assignedTechnicianId !== actorId && actor.role !== ROLES.ADMIN) {
      throw new Error("Only the assigned technician can start progress on this ticket");
    }
    validateStatusTransition(ticket, "IN_PROGRESS");
    ticket.status = "IN_PROGRESS";
    ticket.updatedAt = new Date().toISOString();

    if (ticket.reporterId) {
      pushNotification(
        ticket.reporterId,
        ticket.id,
        "STATUS_CHANGED",
        "Ticket In Progress #" + ticket.id,
        "Work has started on your ticket by " + actor.fullName
      );
    }
    saveState(state);
    return ticket;
  }

  function resolveTicket(ticketId, actorId, resolutionNotes) {
    if (!resolutionNotes || !resolutionNotes.trim()) {
      throw new Error("Resolution notes cannot be empty");
    }
    const ticket = getTicketById(ticketId);
    if (!ticket) throw new Error("Ticket not found");
    const actor = getUserById(actorId);
    if (!actor) throw new Error("User not found");
    if (ticket.assignedTechnicianId !== actorId && actor.role !== ROLES.ADMIN) {
      throw new Error("Only the assigned technician can resolve this ticket");
    }
    validateStatusTransition(ticket, "RESOLVED");
    const nowIso = new Date().toISOString();
    ticket.status = "RESOLVED";
    ticket.resolvedAt = nowIso;
    ticket.resolutionNotes = resolutionNotes.trim();
    ticket.updatedAt = nowIso;

    if (ticket.reporterId) {
      pushNotification(
        ticket.reporterId,
        ticket.id,
        "TICKET_RESOLVED",
        "Ticket Resolved #" + ticket.id,
        "Your ticket has been resolved: " + ticket.resolutionNotes
      );
    }
    saveState(state);
    return ticket;
  }

  function closeTicket(ticketId, actorId) {
    const ticket = getTicketById(ticketId);
    if (!ticket) throw new Error("Ticket not found");
    const actor = getUserById(actorId);
    if (!actor) throw new Error("User not found");
    if (ticket.reporterId !== actorId && actor.role !== ROLES.ADMIN) {
      throw new Error("Only the reporter or an administrator can close this ticket");
    }
    validateStatusTransition(ticket, "CLOSED");
    const nowIso = new Date().toISOString();
    ticket.status = "CLOSED";
    ticket.closedAt = nowIso;
    ticket.updatedAt = nowIso;

    if (ticket.assignedTechnicianId) {
      pushNotification(
        ticket.assignedTechnicianId,
        ticket.id,
        "TICKET_CLOSED",
        "Ticket Closed #" + ticket.id,
        "Ticket #" + ticket.id + " has been closed."
      );
    }
    saveState(state);
    return ticket;
  }

  function cancelTicket(ticketId, actorId, reason) {
    const ticket = getTicketById(ticketId);
    if (!ticket) throw new Error("Ticket not found");
    const actor = getUserById(actorId);
    if (!actor) throw new Error("User not found");
    if (ticket.reporterId !== actorId && actor.role !== ROLES.ADMIN) {
      throw new Error("Only the reporter or an administrator can cancel this ticket");
    }
    validateStatusTransition(ticket, "CANCELLED");
    ticket.status = "CANCELLED";
    ticket.resolutionNotes = "Cancelled: " + (reason && reason.trim() ? reason.trim() : "No reason provided");
    ticket.updatedAt = new Date().toISOString();
    saveState(state);
    return ticket;
  }

  // --- Feedback Service ---
  function getFeedbackForTicket(ticketId) {
    return state.feedbacks.find((f) => f.ticketId === Number(ticketId)) || null;
  }

  function submitFeedback(ticketId, userId, rating, comment) {
    const ticket = getTicketById(ticketId);
    if (!ticket) throw new Error("Ticket not found");
    if (ticket.status !== "RESOLVED" && ticket.status !== "CLOSED") {
      throw new Error("Feedback can only be submitted for RESOLVED or CLOSED tickets");
    }
    if (ticket.reporterId !== userId) {
      throw new Error("Only the ticket reporter can submit feedback for this ticket");
    }
    const r = Number(rating);
    if (!Number.isInteger(r) || r < 1 || r > 5) {
      throw new Error("Rating must be between 1 and 5");
    }
    if (getFeedbackForTicket(ticketId)) {
      throw new Error("Feedback has already been submitted for Ticket ID #" + ticketId);
    }
    const sanitized = (comment || "").trim();
    if (sanitized.length > 500) {
      throw new Error("Feedback comment cannot exceed 500 characters");
    }
    const fb = {
      id: state.nextFeedbackId++,
      ticketId: ticket.id,
      userId,
      rating: r,
      comment: sanitized,
      createdAt: new Date().toISOString()
    };
    state.feedbacks.push(fb);
    saveState(state);
    return fb;
  }

  // --- Report Service (mirrors ReportService.java) ---
  function generateSummaryReport(nowMs = Date.now()) {
    const all = state.tickets;
    const totalTickets = all.length;
    const openTickets = all.filter((t) => t.status === "OPEN").length;
    const assignedTickets = all.filter((t) => t.status === "ASSIGNED").length;
    const inProgressTickets = all.filter((t) => t.status === "IN_PROGRESS").length;
    const resolvedTickets = all.filter((t) => t.status === "RESOLVED").length;
    const closedTickets = all.filter((t) => t.status === "CLOSED").length;
    const cancelledTickets = all.filter((t) => t.status === "CANCELLED").length;
    const criticalTickets = all.filter((t) => t.priority === "CRITICAL").length;

    const slaViolations = all.filter((t) => calculateSlaStatus(t, nowMs) === "VIOLATED").length;
    const slaMet = all.filter((t) => calculateSlaStatus(t, nowMs) === "MET").length;

    const completedCount = resolvedTickets + closedTickets;
    const slaComplianceRatePercentage = completedCount > 0 ? Math.round(((slaMet / completedCount) * 100) * 100) / 100 : 100.0;

    const completedWithTimes = all.filter(
      (t) => (t.status === "RESOLVED" || t.status === "CLOSED") && (t.resolvedAt || t.closedAt)
    );
    let averageResolutionTimeHours = 0.0;
    if (completedWithTimes.length > 0) {
      const totalHours = completedWithTimes.reduce((acc, t) => {
        const mins = calculateResolutionMs(t) / 60000;
        return acc + mins / 60;
      }, 0);
      averageResolutionTimeHours = Math.round((totalHours / completedWithTimes.length) * 100) / 100;
    }

    const ticketsByCategory = {};
    CATEGORIES.forEach((c) => {
      ticketsByCategory[c] = 0;
    });
    all.forEach((t) => {
      if (t.category) ticketsByCategory[t.category] = (ticketsByCategory[t.category] || 0) + 1;
    });

    const ticketsByTechnician = {};
    all.forEach((t) => {
      const tech = t.assignedTechnicianId ? getUserById(t.assignedTechnicianId) : null;
      const name = tech ? tech.fullName : "Unassigned";
      ticketsByTechnician[name] = (ticketsByTechnician[name] || 0) + 1;
    });

    return {
      totalTickets,
      openTickets,
      assignedTickets,
      inProgressTickets,
      resolvedTickets,
      closedTickets,
      cancelledTickets,
      criticalTickets,
      slaViolations,
      slaMet,
      slaComplianceRatePercentage,
      averageResolutionTimeHours,
      ticketsByCategory,
      ticketsByTechnician
    };
  }

  function formatTimestamp(iso, includeSeconds = false) {
    if (!iso) return "N/A";
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return "N/A";
    const pad = (n) => String(n).padStart(2, "0");
    const base =
      d.getFullYear() +
      "-" +
      pad(d.getMonth() + 1) +
      "-" +
      pad(d.getDate()) +
      " " +
      pad(d.getHours()) +
      ":" +
      pad(d.getMinutes());
    return includeSeconds ? base + ":" + pad(d.getSeconds()) : base;
  }

  global.FixFlowCore = {
    DEFAULT_PASSWORD,
    ROLES,
    CATEGORIES,
    PRIORITIES,
    TICKET_STATUSES,
    SLA_HOURS,
    getUserById,
    getCurrentUser,
    isDarkMode,
    setDarkMode,
    resetDemoData,
    login,
    logout,
    registerUser,
    resetPassword,
    evaluatePriority,
    getSlaTargetHours,
    calculateDeadline,
    calculateResolutionMs,
    calculateSlaStatus,
    getRemainingMs,
    formatDurationHm,
    formatTimestamp,
    listAllTickets,
    getTicketById,
    getTicketsByReporter,
    getTicketsByTechnician,
    getAvailableTechnicians,
    createTicket,
    updateTicket,
    assignTechnician,
    startProgress,
    resolveTicket,
    closeTicket,
    cancelTicket,
    getFeedbackForTicket,
    submitFeedback,
    getUserNotifications,
    getUnreadNotificationCount,
    markNotificationAsRead,
    markAllNotificationsRead,
    generateSummaryReport
  };
})(window);
