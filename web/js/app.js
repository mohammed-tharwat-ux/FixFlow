/* ==========================================================================
   FixFlow Web Application Controller & View Renderer
   Mirrors MainShellView, AuthView, DashboardViewFx, TicketsViewFx,
   TicketDetailViewFx, CreateTicketDialog, TechnicianWorkspaceViewFx,
   SlaMonitoringViewFx, ReportsAnalyticsViewFx, NotificationsViewFx,
   and ProfileSettingsViewFx.
   ========================================================================== */

(function (global) {
  "use strict";

  const Core = global.FixFlowCore;
  const Charts = global.FixFlowCharts;
  const appEl = document.getElementById("app");
  const modalRoot = document.getElementById("modal-root");
  const toastRoot = document.getElementById("toast-root");

  const uiState = {
    authMode: "login", // "login" | "register" | "forgot"
    authNotice: null,
    authPrefillUsername: "",
    activeView: "dashboard", // "dashboard" | "tickets" | "create" | "detail" | "workbench" | "sla" | "reports" | "notifications" | "profile"
    selectedTicketId: null,
    mobileSidebarOpen: false,
    ticketFilters: {
      query: "",
      status: "ALL",
      priority: "ALL",
      category: "ALL"
    }
  };

  function escapeHtml(str) {
    if (str === null || str === undefined) return "";
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function showToast(message) {
    const el = document.createElement("div");
    el.className = "toast";
    el.textContent = message;
    toastRoot.appendChild(el);
    setTimeout(() => {
      el.remove();
    }, 3200);
  }

  function applyThemeClass() {
    if (Core.isDarkMode()) {
      document.body.classList.add("theme-dark");
    } else {
      document.body.classList.remove("theme-dark");
    }
  }

  function toggleTheme() {
    Core.setDarkMode(!Core.isDarkMode());
    applyThemeClass();
    render();
  }

  function renderPriorityBadge(priority) {
    if (!priority) return '<span class="badge badge-low">NONE</span>';
    const cls = "badge-" + priority.toLowerCase();
    const label = priority === "CRITICAL" ? "CRITICAL !" : priority;
    return `<span class="badge ${cls}">${escapeHtml(label)}</span>`;
  }

  function renderStatusBadge(status) {
    if (!status) return '<span class="badge badge-closed">UNKNOWN</span>';
    const map = {
      OPEN: "badge-open",
      ASSIGNED: "badge-assigned",
      IN_PROGRESS: "badge-in-progress",
      RESOLVED: "badge-resolved",
      CLOSED: "badge-closed",
      CANCELLED: "badge-cancelled"
    };
    return `<span class="badge ${map[status] || "badge-closed"}">${escapeHtml(status)}</span>`;
  }

  function renderSlaBadge(slaStatus) {
    const map = {
      MET: "badge-sla-met",
      VIOLATED: "badge-sla-violated",
      PENDING: "badge-sla-pending"
    };
    return `<span class="badge ${map[slaStatus] || "badge-closed"}">${escapeHtml(slaStatus)}</span>`;
  }

  function renderStatCard(label, value, icon, note) {
    return `
      <div class="card-stat">
        <div class="stat-label">${escapeHtml(icon ? icon + " " + label : label)}</div>
        <div class="stat-value">${escapeHtml(value)}</div>
        ${note ? `<div class="stat-note">${escapeHtml(note)}</div>` : ""}
      </div>
    `;
  }

  function themeButtonHtml() {
    return Core.isDarkMode()
      ? `<button type="button" class="theme-toggle-btn" data-action="toggle-theme">&#9728;&#65039; Light Mode</button>`
      : `<button type="button" class="theme-toggle-btn" data-action="toggle-theme">&#127769; Dark Mode</button>`;
  }

  // --- Auth Views ---
  function renderAuth() {
    const logoHtml = `
      <div class="auth-logo-wrap">
        <img src="assets/logo.png" alt="FixFlow Logo" onerror="this.style.display='none'" />
      </div>
    `;

    let cardHtml = "";

    if (uiState.authMode === "login") {
      cardHtml = `
        <div class="card auth-card">
          ${logoHtml}
          <p class="text-muted" style="text-align:center;margin-bottom:14px;">Sign in to your maintenance portal account</p>
          ${uiState.authNotice ? `<div class="alert-banner alert-success">${escapeHtml(uiState.authNotice)}</div>` : ""}
          <div id="auth-error" class="alert-banner alert-error hidden"></div>
          <form id="login-form">
            <div style="margin-bottom:12px;">
              <label class="form-label" for="login-username">Username</label>
              <input id="login-username" class="input-control" type="text" value="${escapeHtml(uiState.authPrefillUsername)}" placeholder="e.g. admin, tech_bob, john_user" autocomplete="username" />
            </div>
            <div style="margin-bottom:14px;">
              <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:5px;">
                <label class="form-label" for="login-password" style="margin:0;">Password</label>
                <button type="button" class="link-btn" data-auth-switch="forgot" style="font-size:11px;text-decoration:none;">Forgot Password?</button>
              </div>
              <input id="login-password" class="input-control" type="password" placeholder="Enter your password" autocomplete="current-password" />
            </div>
            <button type="submit" class="button-primary button-full">SIGN IN</button>
          </form>
          <hr class="divider" />
          <div>
            <div class="text-muted" style="font-weight:700;font-size:11px;">Quick Demo Credentials (Password: ${escapeHtml(Core.DEFAULT_PASSWORD)}):</div>
            <div class="demo-btn-row">
              <button type="button" class="demo-chip demo-chip-admin" data-demo-user="admin">Admin (Sarah)</button>
              <button type="button" class="demo-chip demo-chip-tech" data-demo-user="tech_bob">Tech (Bob)</button>
              <button type="button" class="demo-chip demo-chip-tech" data-demo-user="tech_alice">Tech (Alice)</button>
              <button type="button" class="demo-chip demo-chip-user" data-demo-user="john_user">User (John)</button>
              <button type="button" class="demo-chip demo-chip-user" data-demo-user="emily_w">User (Emily)</button>
            </div>
          </div>
          <div style="text-align:center;margin-top:16px;">
            <button type="button" class="link-btn" data-auth-switch="register">Don't have an account? Register new user</button>
          </div>
        </div>
      `;
    } else if (uiState.authMode === "register") {
      cardHtml = `
        <div class="card auth-card">
          <h2 class="text-header-2" style="color:var(--brand-primary);font-weight:800;">Create Account</h2>
          <p class="text-muted" style="margin:4px 0 14px;">Join FixFlow Maintenance Management System</p>
          <div id="auth-error" class="alert-banner alert-error hidden"></div>
          <form id="register-form">
            <div style="margin-bottom:10px;">
              <label class="form-label" for="reg-fullname">Full Name *</label>
              <input id="reg-fullname" class="input-control" type="text" placeholder="2 - 50 characters" />
            </div>
            <div style="margin-bottom:10px;">
              <label class="form-label" for="reg-username">Username *</label>
              <input id="reg-username" class="input-control" type="text" placeholder="3 - 20 characters (alphanumeric)" />
            </div>
            <div style="margin-bottom:10px;">
              <label class="form-label" for="reg-email">Email Address *</label>
              <input id="reg-email" class="input-control" type="email" placeholder="valid.email@example.com" />
            </div>
            <div style="margin-bottom:10px;">
              <label class="form-label" for="reg-phone">Phone Number *</label>
              <input id="reg-phone" class="input-control" type="text" placeholder="e.g. +1 555-0199 or 01012345678" />
            </div>
            <div style="margin-bottom:10px;">
              <label class="form-label" for="reg-password">Password *</label>
              <input id="reg-password" class="input-control" type="password" placeholder="8 - 64 chars (upper, lower, digit, special)" />
            </div>
            <div style="margin-bottom:14px;">
              <label class="form-label" for="reg-confirm">Confirm Password *</label>
              <input id="reg-confirm" class="input-control" type="password" placeholder="Re-type your password" />
            </div>
            <button type="submit" class="button-primary button-full">CREATE ACCOUNT</button>
          </form>
          <div style="text-align:center;margin-top:14px;">
            <button type="button" class="link-btn" data-auth-switch="login">Already have an account? Sign in</button>
          </div>
        </div>
      `;
    } else {
      cardHtml = `
        <div class="card auth-card">
          <h2 class="text-header-2" style="color:var(--brand-primary);font-weight:800;">Reset Account Password</h2>
          <p class="text-muted" style="margin:4px 0 14px;">Enter your registered username or email to create a new password</p>
          <div id="auth-error" class="alert-banner alert-error hidden"></div>
          <form id="forgot-form">
            <div style="margin-bottom:10px;">
              <label class="form-label" for="forgot-ident">Username or Registered Email *</label>
              <input id="forgot-ident" class="input-control" type="text" placeholder="e.g. admin or user@fixflow.com" />
            </div>
            <div style="margin-bottom:10px;">
              <label class="form-label" for="forgot-pass">New Password *</label>
              <input id="forgot-pass" class="input-control" type="password" placeholder="8 - 64 chars (upper, lower, digit, special)" />
            </div>
            <div style="margin-bottom:14px;">
              <label class="form-label" for="forgot-confirm">Confirm New Password *</label>
              <input id="forgot-confirm" class="input-control" type="password" placeholder="Re-type your new password" />
            </div>
            <button type="submit" class="button-primary button-full">RESET PASSWORD</button>
          </form>
          <div style="text-align:center;margin-top:14px;">
            <button type="button" class="link-btn" data-auth-switch="login">&lt;- Back to Sign In</button>
          </div>
        </div>
      `;
    }

    appEl.innerHTML = `
      <div class="auth-wrapper">
        <div class="auth-topbar">
          <span class="top-bar-badge">Web Edition &bull; Static Edge Ready</span>
          ${themeButtonHtml()}
        </div>
        <div class="auth-center">${cardHtml}</div>
      </div>
    `;

    bindAuthEvents();
  }

  function showAuthError(msg) {
    const errEl = document.getElementById("auth-error");
    if (errEl) {
      errEl.textContent = msg;
      errEl.classList.remove("hidden");
    }
  }

  function bindAuthEvents() {
    appEl.querySelectorAll("[data-auth-switch]").forEach((btn) => {
      btn.addEventListener("click", () => {
        uiState.authMode = btn.getAttribute("data-auth-switch");
        uiState.authNotice = null;
        render();
      });
    });

    appEl.querySelectorAll("[data-demo-user]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const u = btn.getAttribute("data-demo-user");
        const uInput = document.getElementById("login-username");
        const pInput = document.getElementById("login-password");
        if (uInput && pInput) {
          uInput.value = u;
          pInput.value = Core.DEFAULT_PASSWORD;
          const errEl = document.getElementById("auth-error");
          if (errEl) errEl.classList.add("hidden");
        }
      });
    });

    const loginForm = document.getElementById("login-form");
    if (loginForm) {
      loginForm.addEventListener("submit", (e) => {
        e.preventDefault();
        try {
          const username = document.getElementById("login-username").value;
          const password = document.getElementById("login-password").value;
          Core.login(username, password);
          uiState.authNotice = null;
          uiState.activeView = "dashboard";
          render();
        } catch (err) {
          showAuthError(err.message);
        }
      });
    }

    const regForm = document.getElementById("register-form");
    if (regForm) {
      regForm.addEventListener("submit", (e) => {
        e.preventDefault();
        const fullName = document.getElementById("reg-fullname").value;
        const username = document.getElementById("reg-username").value;
        const email = document.getElementById("reg-email").value;
        const phoneNumber = document.getElementById("reg-phone").value;
        const password = document.getElementById("reg-password").value;
        const confirm = document.getElementById("reg-confirm").value;
        if (password !== confirm) {
          showAuthError("Passwords do not match.");
          return;
        }
        try {
          Core.registerUser({ fullName, username, email, phoneNumber, password });
          uiState.activeView = "dashboard";
          showToast("Account created and signed in.");
          render();
        } catch (err) {
          showAuthError(err.message);
        }
      });
    }

    const forgotForm = document.getElementById("forgot-form");
    if (forgotForm) {
      forgotForm.addEventListener("submit", (e) => {
        e.preventDefault();
        const ident = document.getElementById("forgot-ident").value;
        const pass = document.getElementById("forgot-pass").value;
        const confirm = document.getElementById("forgot-confirm").value;
        if (pass !== confirm) {
          showAuthError("Passwords do not match.");
          return;
        }
        try {
          const updated = Core.resetPassword(ident, pass);
          uiState.authPrefillUsername = updated.username;
          uiState.authNotice =
            "Password reset successfully for " + updated.username + "! Please sign in with your new password.";
          uiState.authMode = "login";
          render();
        } catch (err) {
          showAuthError("Reset Failed: " + err.message);
        }
      });
    }
  }

  // --- Shared Ticket Table ---
  function renderTicketTableHtml(tickets, { includeSlaAndDate = false } = {}) {
    if (!tickets.length) {
      return '<div class="text-muted" style="padding:18px 8px;">No tickets match the current view or filters.</div>';
    }
    const rows = tickets
      .map((t) => {
        const tech = t.assignedTechnicianId ? Core.getUserById(t.assignedTechnicianId) : null;
        const techName = tech ? tech.fullName : "Unassigned";
        const sla = Core.calculateSlaStatus(t);
        return `
          <tr data-open-ticket="${t.id}">
            <td class="bold-value">#${t.id}</td>
            <td class="col-title">${escapeHtml(t.title)}</td>
            <td>${escapeHtml(t.category)}</td>
            <td>${renderPriorityBadge(t.priority)}</td>
            <td>${renderStatusBadge(t.status)}</td>
            <td>${escapeHtml(techName)}</td>
            ${includeSlaAndDate ? `<td>${renderSlaBadge(sla)}</td>` : ""}
            ${includeSlaAndDate ? `<td>${escapeHtml(Core.formatTimestamp(t.createdAt, false))}</td>` : ""}
            <td>
              <button type="button" class="button-primary button-sm" data-open-ticket="${t.id}">Inspect</button>
            </td>
          </tr>
        `;
      })
      .join("");

    return `
      <div class="table-scroll">
        <table class="fixflow-table">
          <thead>
            <tr>
              <th>ID</th>
              <th>Title</th>
              <th>Category</th>
              <th>Priority</th>
              <th>Status</th>
              <th>Technician</th>
              ${includeSlaAndDate ? "<th>SLA Status</th><th>Created At</th>" : ""}
              <th>Action</th>
            </tr>
          </thead>
          <tbody>${rows}</tbody>
        </table>
      </div>
    `;
  }

  // --- Page Views ---
  function getSectionTitle(user) {
    switch (uiState.activeView) {
      case "dashboard":
        return "Dashboard Overview";
      case "tickets":
        return "Ticket Management Directory";
      case "create":
        return "Report New Incident";
      case "detail":
        return "Ticket #" + uiState.selectedTicketId + " - Lifecycle & Details";
      case "workbench":
        return "Technician Dedicated Workbench";
      case "sla":
        return "SLA Real-time Compliance Monitoring";
      case "reports":
        return "Executive Analytics & Operational Reports";
      case "notifications":
        return "Notification Center";
      case "profile":
        return "Account Profile & System Settings";
      default:
        return "Dashboard Overview";
    }
  }

  function renderDashboardView(user) {
    let kpis = "";
    let tableSection = "";

    if (user.role === Core.ROLES.ADMIN) {
      const report = Core.generateSummaryReport();
      kpis = `
        <div class="kpi-grid">
          ${renderStatCard("Total Incidents", String(report.totalTickets), "📊")}
          ${renderStatCard("Open / Unassigned", String(report.openTickets), "📂")}
          ${renderStatCard("In Progress", String(report.inProgressTickets), "⚡")}
          ${renderStatCard("Resolved & Closed", String(report.resolvedTickets + report.closedTickets), "✓")}
          ${renderStatCard("Critical Priority", String(report.criticalTickets), "🚨")}
          ${renderStatCard("SLA Compliance", report.slaComplianceRatePercentage.toFixed(1) + "%", "🛡️")}
          ${renderStatCard("SLA Violations", String(report.slaViolations), "⚠️")}
        </div>
      `;
      const recent = Core.listAllTickets().slice(0, 6);
      tableSection = `
        <div class="card" style="display:flex;flex-direction:column;gap:12px;">
          <h2 class="text-header-2">Recent System Incidents</h2>
          ${renderTicketTableHtml(recent)}
        </div>
      `;
    } else if (user.role === Core.ROLES.TECHNICIAN) {
      const myTickets = Core.getTicketsByTechnician(user.id);
      const pending = myTickets.filter((t) => t.status === "ASSIGNED").length;
      const inProgress = myTickets.filter((t) => t.status === "IN_PROGRESS").length;
      const resolved = myTickets.filter((t) => t.status === "RESOLVED" || t.status === "CLOSED").length;
      const critical = myTickets.filter((t) => t.priority === "CRITICAL" && t.status !== "CLOSED").length;
      const active = myTickets.filter((t) => t.status !== "CLOSED" && t.status !== "RESOLVED");

      kpis = `
        <div class="kpi-grid">
          ${renderStatCard("Assigned to Me", String(myTickets.length), "🔧")}
          ${renderStatCard("Pending Action", String(pending), "⏱️")}
          ${renderStatCard("Work In Progress", String(inProgress), "⚡")}
          ${renderStatCard("Completed", String(resolved), "✓")}
          ${renderStatCard("Critical Incidents", String(critical), "🚨")}
        </div>
      `;
      tableSection = `
        <div class="card" style="display:flex;flex-direction:column;gap:12px;">
          <h2 class="text-header-2">My Active Work Queue</h2>
          ${renderTicketTableHtml(active)}
        </div>
      `;
    } else {
      const myTickets = Core.getTicketsByReporter(user.id);
      const open = myTickets.filter((t) => t.status === "OPEN" || t.status === "ASSIGNED").length;
      const inProgress = myTickets.filter((t) => t.status === "IN_PROGRESS").length;
      const resolved = myTickets.filter((t) => t.status === "RESOLVED").length;
      const closed = myTickets.filter((t) => t.status === "CLOSED").length;

      kpis = `
        <div>
          <button type="button" class="button-primary" data-nav="create">+ Report New Incident</button>
        </div>
        <div class="kpi-grid">
          ${renderStatCard("My Reported Tickets", String(myTickets.length), "📋")}
          ${renderStatCard("Awaiting Assignment", String(open), "⏱️")}
          ${renderStatCard("Being Repaired", String(inProgress), "⚡")}
          ${renderStatCard("Resolved (Pending Review)", String(resolved), "✓")}
          ${renderStatCard("Closed", String(closed), "📁")}
        </div>
      `;
      tableSection = `
        <div class="card" style="display:flex;flex-direction:column;gap:12px;">
          <h2 class="text-header-2">My Recent Incident Reports</h2>
          ${renderTicketTableHtml(myTickets)}
        </div>
      `;
    }

    return `
      <div>
        <h1 class="text-header-1">Dashboard Overview</h1>
        <p class="text-muted" style="margin-top:4px;">Welcome back, ${escapeHtml(user.fullName)}  |  Role: ${escapeHtml(user.role)}</p>
      </div>
      ${kpis}
      ${tableSection}
    `;
  }

  function renderTicketsDirectoryView(user) {
    const baseTickets =
      user.role === Core.ROLES.USER ? Core.getTicketsByReporter(user.id) : Core.listAllTickets();
    const q = uiState.ticketFilters.query.trim().toLowerCase();
    const filtered = baseTickets.filter((t) => {
      const matchesQ =
        !q ||
        t.title.toLowerCase().includes(q) ||
        t.location.toLowerCase().includes(q) ||
        t.description.toLowerCase().includes(q);
      const matchesStatus = uiState.ticketFilters.status === "ALL" || t.status === uiState.ticketFilters.status;
      const matchesPri = uiState.ticketFilters.priority === "ALL" || t.priority === uiState.ticketFilters.priority;
      const matchesCat = uiState.ticketFilters.category === "ALL" || t.category === uiState.ticketFilters.category;
      return matchesQ && matchesStatus && matchesPri && matchesCat;
    });

    const statusOpts = ["ALL", ...Core.TICKET_STATUSES]
      .map(
        (s) =>
          `<option value="${s}" ${uiState.ticketFilters.status === s ? "selected" : ""}>${s === "ALL" ? "All Statuses" : s}</option>`
      )
      .join("");
    const priOpts = ["ALL", ...Core.PRIORITIES]
      .map(
        (p) =>
          `<option value="${p}" ${uiState.ticketFilters.priority === p ? "selected" : ""}>${p === "ALL" ? "All Priorities" : p}</option>`
      )
      .join("");
    const catOpts = ["ALL", ...Core.CATEGORIES]
      .map(
        (c) =>
          `<option value="${c}" ${uiState.ticketFilters.category === c ? "selected" : ""}>${c === "ALL" ? "All Categories" : c}</option>`
      )
      .join("");

    return `
      <div class="page-header-row">
        <div>
          <h1 class="text-header-1">Ticket Management Directory</h1>
          <p class="text-muted" style="margin-top:4px;">Filter, search, track SLA, and inspect maintenance requests across the system</p>
        </div>
        <button type="button" class="button-primary" data-nav="create">+ Create Ticket</button>
      </div>

      <div class="card filter-bar">
        <input id="filter-query" class="input-control search-input" type="text" value="${escapeHtml(uiState.ticketFilters.query)}" placeholder="🔍 Search by title, description, or location..." />
        <select id="filter-status" class="input-control">${statusOpts}</select>
        <select id="filter-priority" class="input-control">${priOpts}</select>
        <select id="filter-category" class="input-control">${catOpts}</select>
        <button type="button" id="filter-reset" class="button-secondary">Reset</button>
      </div>

      <div id="tickets-table-host">
        ${renderTicketTableHtml(filtered, { includeSlaAndDate: true })}
      </div>
    `;
  }

  function renderCreateTicketView() {
    const catOpts = Core.CATEGORIES.map(
      (c) => `<option value="${c}" ${c === "FACILITY" ? "selected" : ""}>${c}</option>`
    ).join("");

    return `
      <div style="display:flex;justify-content:center;">
        <div class="card" style="width:100%;max-width:640px;">
          <h1 class="text-header-1">Report New Maintenance Incident</h1>
          <p class="text-muted" style="margin:4px 0 14px;">Please provide clear details regarding the maintenance problem.</p>
          <div id="create-error" class="alert-banner alert-error hidden"></div>
          <form id="create-ticket-form" style="display:flex;flex-direction:column;gap:12px;">
            <div>
              <label class="form-label" for="ct-title">Incident Title *</label>
              <input id="ct-title" class="input-control" type="text" placeholder="Brief headline (3 - 100 characters)" />
            </div>
            <div>
              <label class="form-label" for="ct-category">Incident Category *</label>
              <select id="ct-category" class="input-control">${catOpts}</select>
            </div>
            <div>
              <label class="form-label" for="ct-location">Specific Location *</label>
              <input id="ct-location" class="input-control" type="text" placeholder="e.g. Building B, Room 302 or Server Room 2" />
            </div>
            <div>
              <label class="form-label" for="ct-priority">Priority Level (Optional - Auto-evaluated if left default)</label>
              <select id="ct-priority" class="input-control">
                <option value="Auto-evaluated" selected>Auto-evaluated</option>
                <option value="LOW">LOW</option>
                <option value="MEDIUM">MEDIUM</option>
                <option value="HIGH">HIGH</option>
                <option value="CRITICAL">CRITICAL</option>
              </select>
              <p id="ct-priority-hint" class="text-muted" style="margin-top:4px;"></p>
            </div>
            <div>
              <label class="form-label" for="ct-desc">Detailed Description *</label>
              <textarea id="ct-desc" class="input-control" placeholder="Describe the symptom, safety hazard, or problem details (5 - 1000 characters)..."></textarea>
            </div>
            <div style="display:flex;justify-content:flex-end;gap:10px;margin-top:6px;">
              <button type="button" class="button-secondary" data-nav="tickets">Cancel</button>
              <button type="submit" class="button-primary">Submit Ticket</button>
            </div>
          </form>
        </div>
      </div>
    `;
  }

  function renderTicketDetailView(user) {
    const ticket = Core.getTicketById(uiState.selectedTicketId);
    if (!ticket) {
      return `
        <div class="card">
          <p class="text-muted">Ticket not found.</p>
          <button type="button" class="button-secondary" data-nav="tickets" style="margin-top:10px;">&lt;- Back to Tickets</button>
        </div>
      `;
    }

    const reporter = ticket.reporterId ? Core.getUserById(ticket.reporterId) : null;
    const tech = ticket.assignedTechnicianId ? Core.getUserById(ticket.assignedTechnicianId) : null;
    const slaStatus = Core.calculateSlaStatus(ticket);
    const targetHours = Core.getSlaTargetHours(ticket.priority);
    const remainingMs = Core.getRemainingMs(ticket);
    const isCompleted = ticket.status === "RESOLVED" || ticket.status === "CLOSED";
    const feedback = Core.getFeedbackForTicket(ticket.id);

    const timePerfText = isCompleted
      ? "Resolved in " + Core.formatDurationHm(Core.calculateResolutionMs(ticket))
      : remainingMs < 0
      ? "OVERDUE by " + Core.formatDurationHm(remainingMs)
      : Core.formatDurationHm(remainingMs) + " remaining";

    const timePerfStyle =
      !isCompleted && remainingMs < 0 ? "color:#dc2626;font-weight:800;font-size:15px;" : "font-size:15px;font-weight:700;";

    const resStatusText = isCompleted
      ? "Resolved (" + (ticket.resolvedAt ? Core.formatTimestamp(ticket.resolvedAt, true) : "Completed") + ")"
      : "Pending (" + ticket.status + ")";
    const resStatusColor = isCompleted ? "#16a34a" : "#b45309";

    const timeline = [
      { label: "1. Reported", active: true },
      { label: "2. Assigned", active: Boolean(ticket.assignedTechnicianId) },
      { label: "3. In Progress", active: ["IN_PROGRESS", "RESOLVED", "CLOSED"].includes(ticket.status) },
      { label: "4. Resolved", active: ["RESOLVED", "CLOSED"].includes(ticket.status) },
      { label: "5. Closed", active: ticket.status === "CLOSED" }
    ]
      .map((s, idx) => `${idx > 0 ? '<span class="timeline-arrow">-&gt;</span>' : ""}<span class="timeline-step ${s.active ? "active" : ""}">${s.label}</span>`)
      .join("");

    // Action Buttons (mirrors TicketDetailViewFx)
    const buttons = [];
    if ((ticket.reporterId === user.id || user.role === Core.ROLES.ADMIN) && ticket.status !== "CLOSED" && ticket.status !== "CANCELLED") {
      buttons.push(`<button type="button" class="button-secondary" data-ticket-action="edit">Edit Details</button>`);
    }
    if ((ticket.reporterId === user.id || user.role === Core.ROLES.ADMIN) && (ticket.status === "OPEN" || ticket.status === "ASSIGNED")) {
      buttons.push(`<button type="button" class="button-danger" data-ticket-action="cancel">Cancel Ticket</button>`);
    }
    if (user.role === Core.ROLES.ADMIN && ticket.status === "OPEN") {
      buttons.push(`<button type="button" class="button-primary" data-ticket-action="assign">Assign Technician</button>`);
    }
    if ((user.role === Core.ROLES.TECHNICIAN || user.role === Core.ROLES.ADMIN) && ticket.status === "ASSIGNED") {
      if (ticket.assignedTechnicianId === user.id || user.role === Core.ROLES.ADMIN) {
        buttons.push(`<button type="button" class="button-primary" data-ticket-action="start">Start Work (IN_PROGRESS)</button>`);
      }
    }
    if ((user.role === Core.ROLES.TECHNICIAN || user.role === Core.ROLES.ADMIN) && ticket.status === "IN_PROGRESS") {
      if (ticket.assignedTechnicianId === user.id || user.role === Core.ROLES.ADMIN) {
        buttons.push(`<button type="button" class="button-success" data-ticket-action="resolve">Resolve Ticket</button>`);
      }
    }
    if ((user.role === Core.ROLES.USER || user.role === Core.ROLES.ADMIN) && ticket.status === "RESOLVED") {
      if (ticket.reporterId === user.id || user.role === Core.ROLES.ADMIN) {
        buttons.push(`<button type="button" class="button-primary" data-ticket-action="close">Close Ticket</button>`);
      }
    }
    if (user.role === Core.ROLES.USER && ticket.reporterId === user.id && isCompleted && !feedback) {
      buttons.push(`<button type="button" class="button-secondary" data-ticket-action="feedback">Submit Feedback</button>`);
    }

    return `
      <div style="display:flex;flex-direction:column;gap:10px;">
        <div class="detail-nav-row">
          <button type="button" class="button-secondary" data-nav="tickets">&lt;- Back to Tickets</button>
          <div class="badge-group">
            ${renderPriorityBadge(ticket.priority)}
            ${renderStatusBadge(ticket.status)}
          </div>
        </div>
        <h1 class="text-header-1">Ticket #${ticket.id} - ${escapeHtml(ticket.title)}</h1>
      </div>

      <div class="card" style="display:flex;flex-direction:column;gap:14px;">
        <h2 class="text-header-2">Incident Core Metadata</h2>
        <div class="meta-grid">
          <div class="meta-item">
            <span class="meta-label">Category:</span>
            <span class="meta-value">${escapeHtml(ticket.category)}</span>
          </div>
          <div class="meta-item">
            <span class="meta-label">Assigned Technician:</span>
            <span class="meta-value" style="color:var(--brand-primary);">
              ${tech ? escapeHtml(tech.fullName + " (" + tech.username + ")") : "Unassigned"}
            </span>
          </div>
          <div class="meta-item">
            <span class="meta-label">Location:</span>
            <span class="meta-value">${escapeHtml(ticket.location)}</span>
          </div>
          <div class="meta-item">
            <span class="meta-label">Created At:</span>
            <span class="meta-value">${escapeHtml(Core.formatTimestamp(ticket.createdAt, true))}</span>
          </div>
          <div class="meta-item">
            <span class="meta-label">Reported By:</span>
            <span class="meta-value">${reporter ? escapeHtml(reporter.fullName + " (" + reporter.email + ")") : "N/A"}</span>
          </div>
          <div class="meta-item">
            <span class="meta-label">Resolution Status:</span>
            <span class="meta-value" style="color:${resStatusColor};">${escapeHtml(resStatusText)}</span>
          </div>
        </div>
        <hr class="divider" style="margin:4px 0;" />
        <div>
          <span class="form-label">Problem Description:</span>
          <div class="description-box">${escapeHtml(ticket.description)}</div>
        </div>
      </div>

      <div class="card" style="display:flex;flex-direction:column;gap:14px;">
        <h2 class="text-header-2">SLA Target &amp; Deadline Performance</h2>
        <div class="sla-metrics-row">
          <div class="meta-item">
            <span class="form-label" style="margin:0;">Target Window:</span>
            <span class="bold-value" style="font-size:15px;">${targetHours} Hours</span>
          </div>
          <div class="meta-item">
            <span class="form-label" style="margin:0;">Time Performance:</span>
            <span style="${timePerfStyle}">${escapeHtml(timePerfText)}</span>
          </div>
          <div class="meta-item">
            <span class="form-label" style="margin:0;">SLA Status:</span>
            <div>${renderSlaBadge(slaStatus)}</div>
          </div>
        </div>
      </div>

      <div class="card" style="display:flex;flex-direction:column;gap:12px;">
        <h2 class="text-header-2">Incident Progress Timeline</h2>
        <div class="timeline-row">${timeline}</div>
      </div>

      ${
        ticket.resolutionNotes
          ? `<div class="card" style="display:flex;flex-direction:column;gap:10px;">
               <h2 class="text-header-2">Technician Resolution Notes</h2>
               <div class="description-box" style="font-style:italic;">"${escapeHtml(ticket.resolutionNotes)}"</div>
             </div>`
          : ""
      }

      ${
        feedback
          ? `<div class="card" style="display:flex;flex-direction:column;gap:8px;">
               <h2 class="text-header-2">Customer Satisfaction Feedback</h2>
               <div style="color:#f59e0b;font-weight:800;font-size:14px;">Rating: ${"★ ".repeat(feedback.rating)}(${feedback.rating} / 5 Stars)</div>
               <div class="bold-value">"${escapeHtml(feedback.comment || "No comment provided.")}"</div>
             </div>`
          : ""
      }

      ${buttons.length ? `<div class="actions-toolbar">${buttons.join("")}</div>` : ""}
    `;
  }

  function renderWorkbenchView(user) {
    const myTickets = Core.getTicketsByTechnician(user.id);
    const active = myTickets.filter((t) => t.status === "ASSIGNED" || t.status === "IN_PROGRESS");
    const criticalCount = active.filter((t) => t.priority === "CRITICAL").length;

    const rows = active
      .map((t) => {
        const sla = Core.calculateSlaStatus(t);
        return `
          <tr data-open-ticket="${t.id}">
            <td class="bold-value">#${t.id}</td>
            <td class="col-title">${escapeHtml(t.title)}</td>
            <td>${escapeHtml(t.location)}</td>
            <td>${renderPriorityBadge(t.priority)}</td>
            <td>${renderStatusBadge(t.status)}</td>
            <td>${renderSlaBadge(sla)}</td>
            <td><button type="button" class="button-primary button-sm" data-open-ticket="${t.id}">Open Ticket</button></td>
          </tr>
        `;
      })
      .join("");

    return `
      <div>
        <h1 class="text-header-1">Technician Incident Workbench</h1>
        <p class="text-muted" style="margin-top:4px;">Manage assigned repairs, track SLA risk alerts, and update resolution notes</p>
      </div>
      <div class="kpi-grid">
        ${renderStatCard("Active Queue", String(active.length), "⚡")}
        ${renderStatCard("Critical Incidents", String(criticalCount), "🚨")}
        ${renderStatCard("Total Completed", String(myTickets.length - active.length), "✓")}
      </div>
      <div class="card" style="display:flex;flex-direction:column;gap:12px;">
        <h2 class="text-header-2">Active Assignments Queue</h2>
        ${
          active.length
            ? `<div class="table-scroll">
                 <table class="fixflow-table">
                   <thead>
                     <tr><th>ID</th><th>Incident Title</th><th>Location</th><th>Priority</th><th>Status</th><th>SLA Status</th><th>Actions</th></tr>
                   </thead>
                   <tbody>${rows}</tbody>
                 </table>
               </div>`
            : '<div class="text-muted">Your active queue is currently empty.</div>'
        }
      </div>
    `;
  }

  function renderSlaMonitoringView() {
    const all = Core.listAllTickets();
    const met = all.filter((t) => Core.calculateSlaStatus(t) === "MET").length;
    const violated = all.filter((t) => Core.calculateSlaStatus(t) === "VIOLATED").length;
    const pending = all.filter((t) => Core.calculateSlaStatus(t) === "PENDING").length;

    const rows = all
      .map((t) => {
        const target = Core.getSlaTargetHours(t.priority) + " Hours";
        const sla = Core.calculateSlaStatus(t);
        let remLabel = "";
        let remColor = "#0284c7";
        if (t.status === "RESOLVED" || t.status === "CLOSED") {
          remLabel = "Resolved (" + Core.formatDurationHm(Core.calculateResolutionMs(t)) + ")";
          remColor = "#16a34a";
        } else {
          const remMs = Core.getRemainingMs(t);
          if (remMs < 0) {
            remLabel = "OVERDUE (" + Core.formatDurationHm(remMs) + ")";
            remColor = "#dc2626";
          } else {
            remLabel = Core.formatDurationHm(remMs) + " remaining";
          }
        }
        return `
          <tr data-open-ticket="${t.id}">
            <td class="bold-value">#${t.id}</td>
            <td class="col-title">${escapeHtml(t.title)}</td>
            <td>${renderPriorityBadge(t.priority)}</td>
            <td class="bold-value">${escapeHtml(target)}</td>
            <td style="font-weight:700;color:${remColor};">${escapeHtml(remLabel)}</td>
            <td>${renderSlaBadge(sla)}</td>
          </tr>
        `;
      })
      .join("");

    return `
      <div>
        <h1 class="text-header-1">SLA Real-time Compliance Monitoring</h1>
        <p class="text-muted" style="margin-top:4px;">Multi-tier incident deadline enforcement, overdue tracking, and SLA resolution performance</p>
      </div>

      <div class="kpi-grid">
        ${renderStatCard("Total Monitored", String(all.length), "🛡️")}
        ${renderStatCard("SLA Compliant (Met)", String(met), "✓")}
        ${renderStatCard("SLA Violations", String(violated), "⚠️")}
        ${renderStatCard("Active / Pending", String(pending), "⏱️")}
      </div>

      <div class="card policy-grid">
        <div class="policy-item"><span class="policy-title">CRITICAL : 2 Hours</span><span class="text-muted">🚨 Emergency / Hazard</span></div>
        <div class="policy-item"><span class="policy-title">HIGH : 8 Hours</span><span class="text-muted">⚡ System / Server</span></div>
        <div class="policy-item"><span class="policy-title">MEDIUM : 24 Hours</span><span class="text-muted">🔧 Hardware / Network</span></div>
        <div class="policy-item"><span class="policy-title">LOW : 72 Hours</span><span class="text-muted">📋 Routine Facility</span></div>
      </div>

      <div class="card" style="display:flex;flex-direction:column;gap:12px;">
        <h2 class="text-header-2">Live Incident SLA Performance Table</h2>
        <div class="table-scroll">
          <table class="fixflow-table">
            <thead>
              <tr><th>ID</th><th>Incident Title</th><th>Priority</th><th>SLA Target</th><th>Remaining Time</th><th>SLA Status</th></tr>
            </thead>
            <tbody>${rows}</tbody>
          </table>
        </div>
      </div>
    `;
  }

  function renderReportsView() {
    const report = Core.generateSummaryReport();
    const avgResText = report.averageResolutionTimeHours.toFixed(2) + " hrs";
    const resNote = report.averageResolutionTimeHours === 0 ? "Based on sample/seed data resolution timestamps" : null;

    const statusItems = [
      { label: "OPEN", value: report.openTickets, color: "#0284c7" },
      { label: "ASSIGNED", value: report.assignedTickets, color: "#38bdf8" },
      { label: "IN PROGRESS", value: report.inProgressTickets, color: "#f59e0b" },
      { label: "RESOLVED", value: report.resolvedTickets, color: "#10b981" },
      { label: "CLOSED", value: report.closedTickets, color: "#64748b" }
    ];

    const catPalette = ["#0284c7", "#10b981", "#f59e0b", "#ef4444", "#8b5cf6", "#06b6d4"];
    const catItems = Core.CATEGORIES.map((c, idx) => ({
      label: c,
      value: report.ticketsByCategory[c] || 0,
      color: catPalette[idx % catPalette.length]
    })).filter((x) => x.value > 0);

    const statusPills = statusItems
      .map(
        (s) =>
          `<span class="legend-pill"><span style="color:${s.color};">● ${s.label}</span><span class="bold-value">[${s.value}]</span></span>`
      )
      .join("");

    const catPills = catItems
      .map(
        (c) =>
          `<span class="legend-pill"><span style="color:${c.color};">● ${c.label}</span><span class="bold-value">[${c.value}]</span></span>`
      )
      .join("");

    const techEntries = Object.entries(report.ticketsByTechnician);

    return `
      <div>
        <h1 class="text-header-1">Executive Analytics &amp; Operational Reports</h1>
        <p class="text-muted" style="margin-top:4px;">Real-time aggregated metrics, SLA compliance performance, and incident category distributions</p>
      </div>

      <div class="kpi-grid">
        ${renderStatCard("Total Volume", String(report.totalTickets), "📊")}
        ${renderStatCard("SLA Compliance", report.slaComplianceRatePercentage.toFixed(2) + "%", "🛡️")}
        ${renderStatCard("Avg Resolution", avgResText, "⏱️", resNote)}
        ${renderStatCard("Total SLA Violations", String(report.slaViolations), "⚠️")}
      </div>

      <div class="charts-grid-2">
        <div class="card chart-host">
          <h2 class="text-header-2" style="align-self:flex-start;">Incidents by Status</h2>
          ${Charts.renderPieChartSvg(statusItems)}
          <div class="legend-pills">${statusPills}</div>
        </div>
        <div class="card chart-host">
          <h2 class="text-header-2" style="align-self:flex-start;">Incidents by Category</h2>
          ${Charts.renderPieChartSvg(catItems)}
          <div class="legend-pills">${catPills}</div>
        </div>
      </div>

      <div class="card" style="display:flex;flex-direction:column;gap:12px;">
        <h2 class="text-header-2">Technician Incident Assignments &amp; Workload</h2>
        <div style="display:flex;justify-content:center;">
          ${Charts.renderBarChartSvg(techEntries)}
        </div>
      </div>
    `;
  }

  function renderNotificationsView(user) {
    const list = Core.getUserNotifications(user.id);
    const itemsHtml = list.length
      ? list
          .map(
            (n) => `
          <div class="notif-item ${n.isRead ? "" : "unread"}">
            <span class="notif-type-badge">${escapeHtml(n.type)}</span>
            <div style="flex:1;min-width:0;">
              <div class="bold-value">${escapeHtml(n.title)}</div>
              <div class="text-muted" style="margin-top:2px;">${escapeHtml(n.message)}</div>
              <div style="font-size:10px;color:var(--text-faint);margin-top:4px;">${escapeHtml(Core.formatTimestamp(n.createdAt, true))}</div>
            </div>
            ${
              n.ticketId
                ? `<button type="button" class="button-secondary button-sm" data-open-ticket="${n.ticketId}">View #${n.ticketId}</button>`
                : ""
            }
          </div>
        `
          )
          .join("")
      : '<p class="text-muted">You have no notifications at this time.</p>';

    // Mark visible notifications as read after rendering state
    const unreadCount = list.filter((n) => !n.isRead).length;

    return `
      <div class="page-header-row">
        <div>
          <h1 class="text-header-1">Notification Center</h1>
          <p class="text-muted" style="margin-top:4px;">Real-time event dispatches, technician assignments, ticket updates, and SLA alerts</p>
        </div>
        <button type="button" id="mark-all-read" class="button-secondary" ${unreadCount === 0 ? "disabled" : ""}>
          ${unreadCount === 0 ? "✓ All Marked as Read" : "Mark All as Read"}
        </button>
      </div>
      <div class="card notif-list">${itemsHtml}</div>
    `;
  }

  function renderProfileSettingsView(user) {
    return `
      <div>
        <h1 class="text-header-1">Account Profile &amp; System Settings</h1>
        <p class="text-muted" style="margin-top:4px;">Inspect your authenticated session parameters, appearance preferences, and environment configurations</p>
      </div>

      <div class="card" style="display:flex;flex-direction:column;gap:14px;">
        <h2 class="text-header-2">User Profile Information</h2>
        <div class="profile-kv-grid">
          <span class="form-label" style="margin:0;">User ID:</span><span class="bold-value">#${user.id}</span>
          <span class="form-label" style="margin:0;">Full Name:</span><span class="bold-value">${escapeHtml(user.fullName)}</span>
          <span class="form-label" style="margin:0;">Username:</span><span class="bold-value">${escapeHtml(user.username)}</span>
          <span class="form-label" style="margin:0;">Email Address:</span><span class="bold-value">${escapeHtml(user.email)}</span>
          <span class="form-label" style="margin:0;">Phone Number:</span><span class="bold-value">${escapeHtml(user.phoneNumber || "Not Provided")}</span>
          <span class="form-label" style="margin:0;">Assigned Role:</span><span class="bold-value">${escapeHtml(user.role)}</span>
          <span class="form-label" style="margin:0;">Account Status:</span><span><span class="badge badge-resolved">${escapeHtml(user.status)}</span></span>
          <span class="form-label" style="margin:0;">Member Since:</span><span class="bold-value">${escapeHtml(Core.formatTimestamp(user.createdAt, true))}</span>
          <span class="form-label" style="margin:0;">Security Credentials:</span><span style="color:var(--brand-primary);font-weight:700;">PBKDF2-HMAC-SHA256 (Protected Demo Seed)</span>
        </div>
      </div>

      <div class="card" style="display:flex;flex-direction:column;gap:12px;">
        <h2 class="text-header-2">Display &amp; Appearance Theme</h2>
        <p class="text-muted">Toggle between High-Contrast Light Mode and Dark Mode across all views, tables, cards, and charts.</p>
        <div style="display:flex;align-items:center;gap:14px;flex-wrap:wrap;">
          ${themeButtonHtml()}
          <span class="bold-value">${Core.isDarkMode() ? "Active: High-Contrast Dark Mode" : "Active: High-Contrast Light Mode"}</span>
        </div>
      </div>

      <div class="card" style="display:flex;flex-direction:column;gap:14px;">
        <h2 class="text-header-2">FixFlow Web Application Environment</h2>
        <div class="profile-kv-grid">
          <span class="form-label" style="margin:0;">Deployment Target:</span><span class="bold-value">Static Web Frontend (Cloudflare Pages / Workers Assets)</span>
          <span class="form-label" style="margin:0;">State Persistence:</span><span class="bold-value">Browser localStorage (Preloaded with JavaFX DemoDataLoader seed)</span>
          <span class="form-label" style="margin:0;">Incident SLA Engine:</span><span class="bold-value">Active Multi-Tier Surveillance (2h / 8h / 24h / 72h)</span>
          <span class="form-label" style="margin:0;">Auto-Priority Rules:</span><span class="bold-value">Keyword &amp; Category Classifier (Mirrors PriorityService.java)</span>
        </div>
        <div style="margin-top:4px;">
          <button type="button" id="reset-demo-btn" class="button-danger button-sm">Reset Demo Seed Data</button>
        </div>
      </div>
    `;
  }

  // --- Shell ---
  function renderShell(user) {
    const unread = Core.getUnreadNotificationCount(user.id);
    const isStaff = user.role === Core.ROLES.ADMIN || user.role === Core.ROLES.TECHNICIAN;

    const navItems = [
      { id: "dashboard", label: "📊  Dashboard" },
      { id: "tickets", label: "📋  Tickets Directory" },
      ...(isStaff
        ? [
            { id: "workbench", label: "🔧  Technician Workbench" },
            { id: "sla", label: "🛡️  SLA Monitoring" },
            { id: "reports", label: "📈  Reports & Analytics" }
          ]
        : []),
      { id: "notifications", label: "🔔  Notifications", badge: unread },
      { id: "profile", label: "⚙️  Profile & Settings" }
    ];

    const navHtml = navItems
      .map((item) => {
        const active =
          uiState.activeView === item.id ||
          ((uiState.activeView === "create" || uiState.activeView === "detail") && item.id === "tickets");
        return `
          <button type="button" class="nav-button ${active ? "nav-button-active" : ""}" data-nav="${item.id}">
            <span>${item.label}</span>
            ${item.badge ? `<span class="nav-unread-pill">${item.badge}</span>` : ""}
          </button>
        `;
      })
      .join("");

    let bodyHtml = "";
    switch (uiState.activeView) {
      case "tickets":
        bodyHtml = renderTicketsDirectoryView(user);
        break;
      case "create":
        bodyHtml = renderCreateTicketView();
        break;
      case "detail":
        bodyHtml = renderTicketDetailView(user);
        break;
      case "workbench":
        bodyHtml = isStaff ? renderWorkbenchView(user) : renderDashboardView(user);
        break;
      case "sla":
        bodyHtml = isStaff ? renderSlaMonitoringView() : renderDashboardView(user);
        break;
      case "reports":
        bodyHtml = isStaff ? renderReportsView() : renderDashboardView(user);
        break;
      case "notifications":
        bodyHtml = renderNotificationsView(user);
        break;
      case "profile":
        bodyHtml = renderProfileSettingsView(user);
        break;
      case "dashboard":
      default:
        bodyHtml = renderDashboardView(user);
        break;
    }

    appEl.innerHTML = `
      <div class="app-shell">
        <div id="sidebar-backdrop" class="sidebar-backdrop ${uiState.mobileSidebarOpen ? "open" : ""}"></div>
        <aside class="sidebar ${uiState.mobileSidebarOpen ? "open" : ""}">
          <div class="sidebar-logo-container">
            <img src="assets/logo.png" alt="FixFlow" onerror="this.style.display='none'" />
          </div>
          <hr class="sidebar-divider" />
          <nav class="nav-list" aria-label="Main navigation">${navHtml}</nav>
          <div class="sidebar-spacer"></div>
          <div class="sidebar-user-card">
            <div class="sidebar-user-name">${escapeHtml(user.fullName)}</div>
            <div class="sidebar-role-row">
              <span class="sidebar-role-badge">${escapeHtml(user.role)}</span>
              <span class="sidebar-online">&#9679; Online</span>
            </div>
            <button type="button" id="sign-out-btn" class="sidebar-signout-btn">Sign Out</button>
          </div>
        </aside>

        <div class="main-area">
          <header class="top-bar">
            <button type="button" id="mobile-menu-btn" class="mobile-menu-btn" aria-label="Toggle Menu">&#9776;</button>
            <h2 class="top-bar-title">${escapeHtml(getSectionTitle(user))}</h2>
            ${themeButtonHtml()}
            <span class="live-indicator">&#9679; System Live</span>
            <span class="top-bar-badge">&#128100; ${escapeHtml(user.fullName)} (${escapeHtml(user.role)})</span>
          </header>
          <main class="page-content">${bodyHtml}</main>
        </div>
      </div>
    `;

    bindShellEvents(user);
  }

  // --- Modals ---
  function closeModal() {
    modalRoot.classList.add("hidden");
    modalRoot.innerHTML = "";
  }

  function openModal(html, onBind) {
    modalRoot.innerHTML = `<div class="modal-card">${html}</div>`;
    modalRoot.classList.remove("hidden");
    modalRoot.querySelectorAll("[data-close-modal]").forEach((btn) => btn.addEventListener("click", closeModal));
    if (onBind) onBind();
  }

  function openAssignModal(ticketId, actorId) {
    const techs = Core.getAvailableTechnicians();
    const opts = techs.map((t) => `<option value="${t.id}">${escapeHtml(t.fullName)} (${escapeHtml(t.username)})</option>`).join("");
    openModal(
      `
        <h2 class="text-header-2">Assign Technician</h2>
        <p class="text-muted">Select an active technician for Ticket #${ticketId}</p>
        <div>
          <label class="form-label" for="modal-tech-select">Select Technician:</label>
          <select id="modal-tech-select" class="input-control">${opts}</select>
        </div>
        <div class="actions-toolbar">
          <button type="button" class="button-secondary" data-close-modal>Cancel</button>
          <button type="button" id="modal-assign-confirm" class="button-primary">Assign</button>
        </div>
      `,
      () => {
        document.getElementById("modal-assign-confirm").addEventListener("click", () => {
          try {
            const techId = Number(document.getElementById("modal-tech-select").value);
            Core.assignTechnician(ticketId, techId, actorId);
            closeModal();
            showToast("Technician assigned to Ticket #" + ticketId);
            render();
          } catch (err) {
            showToast("Error: " + err.message);
          }
        });
      }
    );
  }

  function openResolveModal(ticketId, actorId) {
    openModal(
      `
        <h2 class="text-header-2">Resolve Ticket #${ticketId}</h2>
        <p class="text-muted">Enter resolution summary notes for the repair actions taken.</p>
        <div id="modal-err" class="alert-banner alert-error hidden"></div>
        <div>
          <label class="form-label" for="modal-res-notes">Resolution Notes *</label>
          <textarea id="modal-res-notes" class="input-control" placeholder="Describe the repair or resolution actions taken..."></textarea>
        </div>
        <div class="actions-toolbar">
          <button type="button" class="button-secondary" data-close-modal>Cancel</button>
          <button type="button" id="modal-resolve-confirm" class="button-success">Resolve Ticket</button>
        </div>
      `,
      () => {
        document.getElementById("modal-resolve-confirm").addEventListener("click", () => {
          try {
            const notes = document.getElementById("modal-res-notes").value;
            Core.resolveTicket(ticketId, actorId, notes);
            closeModal();
            showToast("Ticket #" + ticketId + " resolved.");
            render();
          } catch (err) {
            const e = document.getElementById("modal-err");
            e.textContent = err.message;
            e.classList.remove("hidden");
          }
        });
      }
    );
  }

  function openFeedbackModal(ticketId, actorId) {
    openModal(
      `
        <h2 class="text-header-2">Customer Feedback</h2>
        <p class="text-muted">Rate the maintenance repair service for Ticket #${ticketId}</p>
        <div id="modal-err" class="alert-banner alert-error hidden"></div>
        <div>
          <label class="form-label" for="modal-fb-rating">Rating (1-5 Stars):</label>
          <select id="modal-fb-rating" class="input-control">
            <option value="5">5 - Excellent</option>
            <option value="4">4 - Good</option>
            <option value="3">3 - Average</option>
            <option value="2">2 - Fair</option>
            <option value="1">1 - Poor</option>
          </select>
        </div>
        <div>
          <label class="form-label" for="modal-fb-comment">Comments:</label>
          <input id="modal-fb-comment" class="input-control" type="text" placeholder="Optional comments..." />
        </div>
        <div class="actions-toolbar">
          <button type="button" class="button-secondary" data-close-modal>Cancel</button>
          <button type="button" id="modal-fb-confirm" class="button-primary">Submit Feedback</button>
        </div>
      `,
      () => {
        document.getElementById("modal-fb-confirm").addEventListener("click", () => {
          try {
            const rating = Number(document.getElementById("modal-fb-rating").value);
            const comment = document.getElementById("modal-fb-comment").value;
            Core.submitFeedback(ticketId, actorId, rating, comment);
            closeModal();
            showToast("Thank you for your feedback!");
            render();
          } catch (err) {
            const e = document.getElementById("modal-err");
            e.textContent = err.message;
            e.classList.remove("hidden");
          }
        });
      }
    );
  }

  function openEditModal(ticket, actorId) {
    const catOpts = Core.CATEGORIES.map(
      (c) => `<option value="${c}" ${c === ticket.category ? "selected" : ""}>${c}</option>`
    ).join("");
    openModal(
      `
        <h2 class="text-header-2">Edit Ticket #${ticket.id}</h2>
        <div id="modal-err" class="alert-banner alert-error hidden"></div>
        <div>
          <label class="form-label" for="modal-edit-title">Title *</label>
          <input id="modal-edit-title" class="input-control" type="text" value="${escapeHtml(ticket.title)}" />
        </div>
        <div>
          <label class="form-label" for="modal-edit-cat">Category *</label>
          <select id="modal-edit-cat" class="input-control">${catOpts}</select>
        </div>
        <div>
          <label class="form-label" for="modal-edit-loc">Location *</label>
          <input id="modal-edit-loc" class="input-control" type="text" value="${escapeHtml(ticket.location)}" />
        </div>
        <div>
          <label class="form-label" for="modal-edit-desc">Description *</label>
          <textarea id="modal-edit-desc" class="input-control">${escapeHtml(ticket.description)}</textarea>
        </div>
        <div class="actions-toolbar">
          <button type="button" class="button-secondary" data-close-modal>Cancel</button>
          <button type="button" id="modal-edit-confirm" class="button-primary">Save Changes</button>
        </div>
      `,
      () => {
        document.getElementById("modal-edit-confirm").addEventListener("click", () => {
          try {
            Core.updateTicket(ticket.id, actorId, {
              title: document.getElementById("modal-edit-title").value,
              category: document.getElementById("modal-edit-cat").value,
              location: document.getElementById("modal-edit-loc").value,
              description: document.getElementById("modal-edit-desc").value
            });
            closeModal();
            showToast("Ticket #" + ticket.id + " updated.");
            render();
          } catch (err) {
            const e = document.getElementById("modal-err");
            e.textContent = err.message;
            e.classList.remove("hidden");
          }
        });
      }
    );
  }

  function openCancelModal(ticketId, actorId) {
    openModal(
      `
        <h2 class="text-header-2">Cancel Ticket #${ticketId}</h2>
        <p class="text-muted">Provide an optional cancellation reason.</p>
        <div>
          <label class="form-label" for="modal-cancel-reason">Reason</label>
          <input id="modal-cancel-reason" class="input-control" type="text" placeholder="e.g. Issue resolved independently" />
        </div>
        <div class="actions-toolbar">
          <button type="button" class="button-secondary" data-close-modal>Keep Ticket</button>
          <button type="button" id="modal-cancel-confirm" class="button-danger">Confirm Cancellation</button>
        </div>
      `,
      () => {
        document.getElementById("modal-cancel-confirm").addEventListener("click", () => {
          try {
            const reason = document.getElementById("modal-cancel-reason").value;
            Core.cancelTicket(ticketId, actorId, reason);
            closeModal();
            showToast("Ticket #" + ticketId + " cancelled.");
            render();
          } catch (err) {
            showToast("Error: " + err.message);
          }
        });
      }
    );
  }

  function bindShellEvents(user) {
    appEl.querySelectorAll("[data-nav]").forEach((el) => {
      el.addEventListener("click", () => {
        uiState.activeView = el.getAttribute("data-nav");
        uiState.mobileSidebarOpen = false;
        render();
      });
    });

    appEl.querySelectorAll("[data-open-ticket]").forEach((el) => {
      el.addEventListener("click", (e) => {
        e.stopPropagation();
        uiState.selectedTicketId = Number(el.getAttribute("data-open-ticket"));
        uiState.activeView = "detail";
        uiState.mobileSidebarOpen = false;
        render();
      });
    });

    const signOutBtn = document.getElementById("sign-out-btn");
    if (signOutBtn) {
      signOutBtn.addEventListener("click", () => {
        Core.logout();
        uiState.authMode = "login";
        uiState.authPrefillUsername = "";
        render();
      });
    }

    const menuBtn = document.getElementById("mobile-menu-btn");
    const backdrop = document.getElementById("sidebar-backdrop");
    if (menuBtn) {
      menuBtn.addEventListener("click", () => {
        uiState.mobileSidebarOpen = !uiState.mobileSidebarOpen;
        render();
      });
    }
    if (backdrop) {
      backdrop.addEventListener("click", () => {
        uiState.mobileSidebarOpen = false;
        render();
      });
    }

    // Tickets directory filters
    const filterQ = document.getElementById("filter-query");
    const filterS = document.getElementById("filter-status");
    const filterP = document.getElementById("filter-priority");
    const filterC = document.getElementById("filter-category");
    const filterR = document.getElementById("filter-reset");
    if (filterQ) {
      filterQ.addEventListener("input", () => {
        uiState.ticketFilters.query = filterQ.value;
        const host = document.getElementById("tickets-table-host");
        const base =
          user.role === Core.ROLES.USER ? Core.getTicketsByReporter(user.id) : Core.listAllTickets();
        const q = uiState.ticketFilters.query.trim().toLowerCase();
        const filtered = base.filter(
          (t) =>
            (!q ||
              t.title.toLowerCase().includes(q) ||
              t.location.toLowerCase().includes(q) ||
              t.description.toLowerCase().includes(q)) &&
            (uiState.ticketFilters.status === "ALL" || t.status === uiState.ticketFilters.status) &&
            (uiState.ticketFilters.priority === "ALL" || t.priority === uiState.ticketFilters.priority) &&
            (uiState.ticketFilters.category === "ALL" || t.category === uiState.ticketFilters.category)
        );
        host.innerHTML = renderTicketTableHtml(filtered, { includeSlaAndDate: true });
        host.querySelectorAll("[data-open-ticket]").forEach((el) => {
          el.addEventListener("click", (e) => {
            e.stopPropagation();
            uiState.selectedTicketId = Number(el.getAttribute("data-open-ticket"));
            uiState.activeView = "detail";
            render();
          });
        });
      });
      filterS.addEventListener("change", () => {
        uiState.ticketFilters.status = filterS.value;
        render();
      });
      filterP.addEventListener("change", () => {
        uiState.ticketFilters.priority = filterP.value;
        render();
      });
      filterC.addEventListener("change", () => {
        uiState.ticketFilters.category = filterC.value;
        render();
      });
      filterR.addEventListener("click", () => {
        uiState.ticketFilters = { query: "", status: "ALL", priority: "ALL", category: "ALL" };
        render();
      });
    }

    // Create ticket form + live auto-priority hint
    const createForm = document.getElementById("create-ticket-form");
    if (createForm) {
      const ctTitle = document.getElementById("ct-title");
      const ctCat = document.getElementById("ct-category");
      const ctLoc = document.getElementById("ct-location");
      const ctPri = document.getElementById("ct-priority");
      const ctDesc = document.getElementById("ct-desc");
      const ctHint = document.getElementById("ct-priority-hint");

      const updatePriorityHint = () => {
        if (ctPri.value.startsWith("Auto")) {
          const evaluated = Core.evaluatePriority(ctCat.value, ctTitle.value, ctDesc.value, null);
          ctHint.textContent = "Auto-evaluated priority preview: " + evaluated;
        } else {
          ctHint.textContent = "Explicit priority override: " + ctPri.value;
        }
      };
      [ctTitle, ctCat, ctPri, ctDesc].forEach((el) => el.addEventListener("input", updatePriorityHint));
      [ctCat, ctPri].forEach((el) => el.addEventListener("change", updatePriorityHint));
      updatePriorityHint();

      createForm.addEventListener("submit", (e) => {
        e.preventDefault();
        const errEl = document.getElementById("create-error");
        errEl.classList.add("hidden");
        try {
          const explicitPriority = ctPri.value.startsWith("Auto") ? null : ctPri.value;
          const created = Core.createTicket({
            reporterId: user.id,
            title: ctTitle.value,
            description: ctDesc.value,
            category: ctCat.value,
            location: ctLoc.value,
            explicitPriority
          });
          uiState.selectedTicketId = created.id;
          uiState.activeView = "detail";
          showToast("Ticket #" + created.id + " created successfully!");
          render();
        } catch (err) {
          errEl.textContent = err.message;
          errEl.classList.remove("hidden");
        }
      });
    }

    // Ticket Detail Actions
    appEl.querySelectorAll("[data-ticket-action]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const action = btn.getAttribute("data-ticket-action");
        const ticket = Core.getTicketById(uiState.selectedTicketId);
        if (!ticket) return;
        try {
          if (action === "assign") openAssignModal(ticket.id, user.id);
          else if (action === "start") {
            Core.startProgress(ticket.id, user.id);
            showToast("Ticket #" + ticket.id + " moved to IN_PROGRESS.");
            render();
          } else if (action === "resolve") openResolveModal(ticket.id, user.id);
          else if (action === "close") {
            Core.closeTicket(ticket.id, user.id);
            showToast("Ticket #" + ticket.id + " closed.");
            render();
          } else if (action === "feedback") openFeedbackModal(ticket.id, user.id);
          else if (action === "edit") openEditModal(ticket, user.id);
          else if (action === "cancel") openCancelModal(ticket.id, user.id);
        } catch (err) {
          showToast("Error: " + err.message);
        }
      });
    });

    // Notifications Mark All Read
    const markAllBtn = document.getElementById("mark-all-read");
    if (markAllBtn) {
      markAllBtn.addEventListener("click", () => {
        Core.markAllNotificationsRead(user.id);
        showToast("All notifications marked as read.");
        render();
      });
    }

    // Reset Demo Seed Data
    const resetDemoBtn = document.getElementById("reset-demo-btn");
    if (resetDemoBtn) {
      resetDemoBtn.addEventListener("click", () => {
        const currentUsername = user.username;
        Core.resetDemoData();
        // Keep current seed user logged in if they were a seed user; otherwise go to login
        const seedMatch = ["admin", "tech_bob", "tech_alice", "john_user", "emily_w"].includes(currentUsername);
        if (seedMatch) {
          Core.login(currentUsername, Core.DEFAULT_PASSWORD);
          uiState.activeView = "dashboard";
        }
        showToast("Demo seed data restored to initial state.");
        render();
      });
    }
  }

  function render() {
    applyThemeClass();
    const user = Core.getCurrentUser();
    if (!user) {
      renderAuth();
    } else {
      renderShell(user);
    }

    appEl.querySelectorAll('[data-action="toggle-theme"]').forEach((btn) => {
      btn.addEventListener("click", toggleTheme);
    });
  }

  modalRoot.addEventListener("click", (e) => {
    if (e.target === modalRoot) closeModal();
  });

  render();
})(window);
