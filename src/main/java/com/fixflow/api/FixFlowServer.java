package com.fixflow.api;

import com.fixflow.exception.*;
import com.fixflow.model.*;
import com.sun.net.httpserver.*;

import java.io.IOException;
import java.net.InetSocketAddress;
import java.net.URLDecoder;
import java.nio.charset.StandardCharsets;
import java.util.*;
import java.util.concurrent.ConcurrentHashMap;
import java.util.function.Supplier;

/** REST API + simple web pages for FixFlow. Run: mvn compile exec or java -cp ... com.fixflow.api.FixFlowServer */
public class FixFlowServer {
    private final AppContext app;
    private final Map<String, Long> sessions = new ConcurrentHashMap<>();
    private HttpServer server;

    public FixFlowServer(AppContext app) { this.app = app; }

    public static void main(String[] args) throws Exception {
        int port = Integer.parseInt(System.getenv().getOrDefault("FIXFLOW_PORT", args.length > 0 ? args[0] : "8080"));
        FixFlowServer s = new FixFlowServer(new AppContext());
        s.start(port);
        System.out.println("FixFlow server running on http://localhost:" + port + "  (web: /login, API: /api/health)");
    }

    public void start(int port) throws IOException {
        server = HttpServer.create(new InetSocketAddress(port), 0);
        server.createContext("/api", ex -> handle(ex, true));
        server.createContext("/", ex -> handle(ex, false));
        server.setExecutor(java.util.concurrent.Executors.newFixedThreadPool(8));
        server.start();
    }
    public void stop() { server.stop(0); }
    public int port() { return server.getAddress().getPort(); }

    // ---------------------------------------------------------------- plumbing
    static final class HttpError extends RuntimeException {
        final int code; HttpError(int code, String m) { super(m); this.code = code; }
    }
    static final class Req {
        final HttpExchange ex; final String method, path; final Map<String, String> query = new HashMap<>(); Map<String, Object> body;
        Req(HttpExchange ex) {
            this.ex = ex; this.method = ex.getRequestMethod();
            String p = ex.getRequestURI().getPath();
            this.path = p.length() > 1 && p.endsWith("/") ? p.substring(0, p.length() - 1) : p;
            parseForm(ex.getRequestURI().getRawQuery(), query);
        }
    }
    static void parseForm(String raw, Map<String, String> into) {
        if (raw == null || raw.isEmpty()) return;
        for (String kv : raw.split("&")) {
            int i = kv.indexOf('=');
            String k = URLDecoder.decode(i < 0 ? kv : kv.substring(0, i), StandardCharsets.UTF_8);
            String v = i < 0 ? "" : URLDecoder.decode(kv.substring(i + 1), StandardCharsets.UTF_8);
            into.put(k, v);
        }
    }
    private void send(HttpExchange ex, int code, String type, String body, String... headers) throws IOException {
        byte[] b = body.getBytes(StandardCharsets.UTF_8);
        ex.getResponseHeaders().set("Content-Type", type + "; charset=utf-8");
        for (int i = 0; i + 1 < headers.length; i += 2) ex.getResponseHeaders().add(headers[i], headers[i + 1]);
        ex.sendResponseHeaders(code, b.length == 0 ? -1 : b.length);
        if (b.length > 0) ex.getResponseBody().write(b);
        ex.close();
    }
    private int statusFor(Throwable t) {
        if (t instanceof HttpError h) return h.code;
        if (t instanceof ValidationException || t instanceof IllegalArgumentException) return 400;
        if (t instanceof AuthenticationException) return 401;
        if (t instanceof UnauthorizedOperationException) return 403;
        if (t instanceof TicketNotFoundException || t instanceof UserNotFoundException) return 404;
        if (t instanceof UserAlreadyExistsException || t instanceof InvalidTicketStatusException) return 409;
        return 500;
    }
    private void handle(HttpExchange ex, boolean api) throws IOException {
        Req r = new Req(ex);
        try {
            if (api) {
                if (r.method.equals("POST") || r.method.equals("PUT")) r.body = Json.parseObject(new String(ex.getRequestBody().readAllBytes(), StandardCharsets.UTF_8));
                Object out = apiRoute(r);
                int code = out instanceof Created c ? 201 : 200;
                send(ex, code, "application/json", Json.write(out instanceof Created c ? c.body : out));
            } else {
                web(r);
            }
        } catch (Throwable t) {
            int code = statusFor(t);
            if (code == 500) t.printStackTrace();
            if (api) {
                String msg = t instanceof IllegalArgumentException && !(t.getMessage() != null) ? "Bad request" : String.valueOf(t.getMessage());
                if (code == 500) msg = "Internal server error";
                Map<String, Object> e = new LinkedHashMap<>(); e.put("status", code); e.put("error", msg);
                send(ex, code, "application/json", Json.write(e));
            } else {
                send(ex, code, "text/html", page("Error", "<p id=\"error\" class=\"error\">" + esc(code == 500 ? "Internal server error" : t.getMessage()) + "</p><p><a id=\"homeLink\" href=\"/dashboard\">Back</a></p>", null));
            }
        }
    }
    record Created(Object body) {}

    // ---------------------------------------------------------------- helpers
    private static String str(Map<String, Object> b, String k) { Object v = b.get(k); return v == null ? null : String.valueOf(v); }
    private static Long lng(Map<String, Object> b, String k) {
        Object v = b.get(k); if (v == null) return null;
        if (v instanceof Number n) return n.longValue();
        try { return Long.parseLong(String.valueOf(v).trim()); } catch (NumberFormatException e) { throw new ValidationException(k + " must be a number"); }
    }
    private static <E extends Enum<E>> E en(Class<E> c, String v, String field) {
        if (v == null || v.isBlank()) return null;
        try { return Enum.valueOf(c, v.trim().toUpperCase()); }
        catch (IllegalArgumentException e) { throw new ValidationException("Invalid " + field + ": " + v + " (allowed: " + Arrays.toString(c.getEnumConstants()) + ")"); }
    }
    private static long pathId(String s) {
        try { return Long.parseLong(s); } catch (NumberFormatException e) { throw new HttpError(400, "Invalid id: " + s); }
    }
    static Map<String, Object> userJson(User u) {
        Map<String, Object> m = new LinkedHashMap<>();
        if (u == null) return null;
        m.put("id", u.getId()); m.put("fullName", u.getFullName()); m.put("username", u.getUsername()); m.put("email", u.getEmail());
        m.put("phoneNumber", u.getPhoneNumber()); m.put("role", u.getRole()); m.put("status", u.getStatus()); m.put("createdAt", u.getCreatedAt());
        return m;
    }
    static Map<String, Object> ticketJson(Ticket t) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("id", t.getId()); m.put("title", t.getTitle()); m.put("description", t.getDescription()); m.put("category", t.getCategory());
        m.put("location", t.getLocation()); m.put("priority", t.getPriority()); m.put("status", t.getStatus());
        m.put("reporter", userJson(t.getReporter())); m.put("assignedTechnician", userJson(t.getAssignedTechnician()));
        m.put("createdAt", t.getCreatedAt()); m.put("updatedAt", t.getUpdatedAt()); m.put("resolvedAt", t.getResolvedAt());
        m.put("closedAt", t.getClosedAt()); m.put("resolutionNotes", t.getResolutionNotes());
        return m;
    }
    static Map<String, Object> noteJson(Notification n) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("id", n.getId()); m.put("ticketId", n.getTicketId()); m.put("type", n.getType()); m.put("title", n.getTitle());
        m.put("message", n.getMessage()); m.put("read", n.isRead()); m.put("createdAt", n.getCreatedAt());
        return m;
    }
    static Map<String, Object> fbJson(Feedback f) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("id", f.getId()); m.put("ticketId", f.getTicketId()); m.put("userId", f.getUserId()); m.put("rating", f.getRating());
        m.put("comment", f.getComment()); m.put("createdAt", f.getCreatedAt());
        return m;
    }
    private String newSession(User u) { String t = UUID.randomUUID().toString(); sessions.put(t, u.getId()); return t; }

    // ---------------------------------------------------------------- REST API
    private User apiUser(Req r) {
        String h = r.ex.getRequestHeaders().getFirst("Authorization");
        if (h == null || !h.regionMatches(true, 0, "Bearer ", 0, 7)) throw new HttpError(401, "Missing or invalid Authorization header (use: Bearer <token>)");
        Long id = sessions.get(h.substring(7).trim());
        if (id == null) throw new HttpError(401, "Invalid or expired token");
        return app.userService.getUserById(id);
    }

    private Object apiRoute(Req r) {
        String p = r.path.substring(4); // strip /api
        String m = r.method;
        if (p.isEmpty() || p.equals("/")) return Map.of("name", "FixFlow API", "docs", "See Postman collection");
        if (p.equals("/health") && m.equals("GET")) return Map.of("status", "UP");
        if (p.equals("/auth/register") && m.equals("POST")) {
            Map<String, Object> b = r.body;
            Role role = en(Role.class, str(b, "role"), "role");
            User u = app.userService.registerUser(str(b, "fullName"), str(b, "username"), str(b, "email"), str(b, "phoneNumber"), str(b, "password"), role == null ? Role.USER : role);
            return new Created(userJson(u));
        }
        if (p.equals("/auth/login") && m.equals("POST")) {
            User u = app.authService.login(str(r.body, "username"), str(r.body, "password"));
            Map<String, Object> o = new LinkedHashMap<>(); o.put("token", newSession(u)); o.put("user", userJson(u)); return o;
        }
        User me = apiUser(r);
        if (p.equals("/auth/me") && m.equals("GET")) return userJson(me);
        if (p.equals("/users") && m.equals("GET")) { List<Object> l = new ArrayList<>(); for (User u : app.userService.listUsers()) l.add(userJson(u)); return l; }
        if (p.startsWith("/users/") && m.equals("GET")) return userJson(app.userService.getUserById(pathId(p.substring(7))));
        if (p.equals("/tickets") && m.equals("POST")) {
            Map<String, Object> b = r.body;
            Category c = en(Category.class, str(b, "category"), "category");
            Priority pr = en(Priority.class, str(b, "priority"), "priority");
            Ticket t = app.ticketService.createTicket(me.getId(), str(b, "title"), str(b, "description"), c, str(b, "location"), pr);
            return new Created(ticketJson(t));
        }
        if (p.equals("/tickets") && m.equals("GET")) {
            List<Ticket> l;
            if (r.query.containsKey("q")) l = app.ticketService.searchTickets(r.query.get("q"));
            else if (r.query.containsKey("status")) l = app.ticketService.getTicketsByStatus(en(TicketStatus.class, r.query.get("status"), "status"));
            else if (r.query.containsKey("category")) l = app.ticketService.getTicketsByCategory(en(Category.class, r.query.get("category"), "category"));
            else if (r.query.containsKey("priority")) l = app.ticketService.getTicketsByPriority(en(Priority.class, r.query.get("priority"), "priority"));
            else if (me.getRole() == Role.USER) l = app.ticketService.getTicketsByReporter(me.getId());
            else l = app.ticketService.listAllTickets();
            List<Object> out = new ArrayList<>(); for (Ticket t : l) out.add(ticketJson(t)); return out;
        }
        if (p.startsWith("/tickets/")) {
            String[] seg = p.substring(9).split("/");
            long id = pathId(seg[0]);
            if (seg.length == 1 && m.equals("GET")) return ticketJson(app.ticketService.getTicketById(id));
            if (seg.length == 1 && m.equals("PUT")) {
                Map<String, Object> b = r.body;
                return ticketJson(app.ticketService.updateTicket(id, me.getId(), str(b, "title"), str(b, "description"), en(Category.class, str(b, "category"), "category"), str(b, "location")));
            }
            if (seg.length == 2 && m.equals("POST")) {
                switch (seg[1]) {
                    case "assign": return ticketJson(app.assignmentService.assignTechnician(id, lng(r.body, "technicianId"), me.getId()));
                    case "start": return ticketJson(app.ticketService.startProgress(id, me.getId()));
                    case "resolve": return ticketJson(app.ticketService.resolveTicket(id, me.getId(), str(r.body, "resolutionNotes")));
                    case "close": return ticketJson(app.ticketService.closeTicket(id, me.getId()));
                    case "cancel": return ticketJson(app.ticketService.cancelTicket(id, me.getId(), str(r.body, "reason")));
                    case "feedback": {
                        Long rating = lng(r.body, "rating");
                        if (rating == null) throw new ValidationException("rating is required");
                        return new Created(fbJson(app.feedbackService.submitFeedback(id, me.getId(), rating.intValue(), str(r.body, "comment"))));
                    }
                    default: break;
                }
            }
            if (seg.length == 2 && seg[1].equals("feedback") && m.equals("GET"))
                return app.feedbackService.getFeedbackForTicket(id).map(FixFlowServer::fbJson).orElseThrow(() -> new HttpError(404, "No feedback for ticket " + id));
        }
        if (p.equals("/notifications") && m.equals("GET")) { List<Object> l = new ArrayList<>(); for (Notification n : app.notificationService.getUserNotifications(me.getId())) l.add(noteJson(n)); return l; }
        if (p.equals("/technicians") && m.equals("GET")) { List<Object> l = new ArrayList<>(); for (User u : app.assignmentService.getAvailableTechnicians()) l.add(userJson(u)); return l; }
        if (p.equals("/reports/summary") && m.equals("GET")) {
            var s = app.reportService.generateSummaryReport();
            return Map.of("report", String.valueOf(s));
        }
        throw new HttpError(404, "No route for " + m + " /api" + p);
    }

    // ---------------------------------------------------------------- web pages
    static String esc(String s) {
        if (s == null) return "";
        return s.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;").replace("\"", "&quot;").replace("'", "&#39;");
    }
    private String page(String title, String content, User u) {
        String nav = u == null ? "" : "<nav><a id=\"navDashboard\" href=\"/dashboard\">Dashboard</a> <a id=\"navNew\" href=\"/tickets/new\">New Ticket</a> <a id=\"navLogout\" href=\"/logout\">Logout (<span id=\"currentUser\">" + esc(u.getUsername()) + "</span>)</a></nav>";
        return "<!DOCTYPE html><html lang=\"en\"><head><meta charset=\"utf-8\"><title>FixFlow - " + esc(title) + "</title>"
                + "<style>body{font-family:Arial,sans-serif;max-width:900px;margin:30px auto;padding:0 15px}input,select,textarea{display:block;margin:6px 0 12px;padding:6px;width:100%;max-width:420px}"
                + "button{padding:8px 16px;background:#2563eb;color:#fff;border:0;cursor:pointer}table{border-collapse:collapse;width:100%}td,th{border:1px solid #ccc;padding:6px;text-align:left}"
                + ".error{color:#b91c1c;font-weight:bold}.success{color:#15803d;font-weight:bold}nav a{margin-right:12px}</style></head><body>"
                + "<h1 id=\"pageTitle\">FixFlow</h1>" + nav + "<h2>" + esc(title) + "</h2>" + content + "</body></html>";
    }
    private User webUser(Req r) {
        String c = r.ex.getRequestHeaders().getFirst("Cookie");
        if (c == null) return null;
        for (String part : c.split(";")) {
            String[] kv = part.trim().split("=", 2);
            if (kv.length == 2 && kv[0].equals("FFSESSION")) {
                Long id = sessions.get(kv[1]);
                if (id != null) try { return app.userService.getUserById(id); } catch (RuntimeException e) { return null; }
            }
        }
        return null;
    }
    private void redirect(Req r, String to, String... headers) throws IOException {
        r.ex.getResponseHeaders().set("Location", to);
        for (int i = 0; i + 1 < headers.length; i += 2) r.ex.getResponseHeaders().add(headers[i], headers[i + 1]);
        r.ex.sendResponseHeaders(303, -1); r.ex.close();
    }
    private void html(Req r, int code, String title, String content, User u) throws IOException { send(r.ex, code, "text/html", page(title, content, u)); }
    private Map<String, String> form(Req r) throws IOException {
        Map<String, String> f = new HashMap<>();
        parseForm(new String(r.ex.getRequestBody().readAllBytes(), StandardCharsets.UTF_8), f);
        return f;
    }
    private static String options(Object[] vals, String sel) {
        StringBuilder sb = new StringBuilder();
        for (Object v : vals) sb.append("<option value=\"").append(v).append("\"").append(v.toString().equals(sel) ? " selected" : "").append(">").append(v).append("</option>");
        return sb.toString();
    }
    private String loginForm(String err, String ok) {
        return (err == null ? "" : "<p id=\"error\" class=\"error\">" + esc(err) + "</p>") + (ok == null ? "" : "<p id=\"message\" class=\"success\">" + esc(ok) + "</p>")
                + "<form id=\"loginForm\" method=\"post\" action=\"/login\"><label for=\"username\">Username</label><input id=\"username\" name=\"username\" type=\"text\">"
                + "<label for=\"password\">Password</label><input id=\"password\" name=\"password\" type=\"password\"><button id=\"loginBtn\" type=\"submit\">Login</button></form>"
                + "<p><a id=\"registerLink\" href=\"/register\">Create an account</a></p>";
    }

    private void web(Req r) throws IOException {
        String p = r.path, m = r.method;
        User u = webUser(r);
        if (p.equals("/") ) { redirect(r, u == null ? "/login" : "/dashboard"); return; }
        if (p.equals("/login")) {
            if (m.equals("GET")) { html(r, 200, "Login", loginForm(null, r.query.containsKey("registered") ? "Registration successful. Please log in." : null), null); return; }
            Map<String, String> f = form(r);
            try {
                User lu = app.authService.login(f.get("username"), f.get("password"));
                redirect(r, "/dashboard", "Set-Cookie", "FFSESSION=" + newSession(lu) + "; Path=/; HttpOnly");
            } catch (RuntimeException e) { html(r, statusFor(e) == 500 ? 500 : 401, "Login", loginForm(e.getMessage(), null), null); }
            return;
        }
        if (p.equals("/register")) {
            String formHtml = "<form id=\"registerForm\" method=\"post\" action=\"/register\"><label for=\"fullName\">Full name</label><input id=\"fullName\" name=\"fullName\">"
                    + "<label for=\"username\">Username</label><input id=\"username\" name=\"username\"><label for=\"email\">Email</label><input id=\"email\" name=\"email\">"
                    + "<label for=\"password\">Password</label><input id=\"password\" name=\"password\" type=\"password\">"
                    + "<label for=\"role\">Role</label><select id=\"role\" name=\"role\">" + options(Role.values(), "USER") + "</select>"
                    + "<button id=\"registerBtn\" type=\"submit\">Register</button></form><p><a id=\"loginLink\" href=\"/login\">Back to login</a></p>";
            if (m.equals("GET")) { html(r, 200, "Register", formHtml, null); return; }
            Map<String, String> f = form(r);
            try {
                app.userService.registerUser(f.get("fullName"), f.get("username"), f.get("email"), null, f.get("password"), en(Role.class, f.getOrDefault("role", "USER"), "role"));
                redirect(r, "/login?registered=1");
            } catch (RuntimeException e) {
                html(r, statusFor(e) == 500 ? 500 : statusFor(e), "Register", "<p id=\"error\" class=\"error\">" + esc(e.getMessage()) + "</p>" + formHtml, null);
            }
            return;
        }
        if (p.equals("/logout")) { redirect(r, "/login", "Set-Cookie", "FFSESSION=; Path=/; Max-Age=0"); return; }
        if (u == null) { redirect(r, "/login"); return; }

        if (p.equals("/dashboard")) {
            String q = r.query.getOrDefault("q", "");
            List<Ticket> l = !q.isBlank() ? app.ticketService.searchTickets(q) : u.getRole() == Role.USER ? app.ticketService.getTicketsByReporter(u.getId()) : app.ticketService.listAllTickets();
            StringBuilder sb = new StringBuilder("<form id=\"searchForm\" method=\"get\" action=\"/dashboard\"><input id=\"search\" name=\"q\" value=\"" + esc(q) + "\" placeholder=\"Search tickets\"><button id=\"searchBtn\" type=\"submit\">Search</button></form>");
            sb.append("<p id=\"ticketCount\">Tickets: ").append(l.size()).append("</p><table id=\"ticketTable\"><tr><th>ID</th><th>Title</th><th>Category</th><th>Priority</th><th>Status</th><th>Technician</th></tr>");
            for (Ticket t : l) sb.append("<tr><td>").append(t.getId()).append("</td><td><a class=\"ticketLink\" href=\"/tickets/").append(t.getId()).append("\">").append(esc(t.getTitle())).append("</a></td><td>")
                    .append(t.getCategory()).append("</td><td>").append(t.getPriority()).append("</td><td>").append(t.getStatus()).append("</td><td>")
                    .append(t.getAssignedTechnician() == null ? "-" : esc(t.getAssignedTechnician().getUsername())).append("</td></tr>");
            sb.append("</table>");
            html(r, 200, "Dashboard", "<p id=\"welcome\">Welcome, " + esc(u.getFullName()) + " (" + u.getRole() + ")</p>" + sb, u);
            return;
        }
        if (p.equals("/tickets/new")) {
            java.util.function.Function<String, String> formHtml = err -> (err == null ? "" : "<p id=\"error\" class=\"error\">" + esc(err) + "</p>")
                    + "<form id=\"ticketForm\" method=\"post\" action=\"/tickets/new\"><label for=\"title\">Title</label><input id=\"title\" name=\"title\">"
                    + "<label for=\"description\">Description</label><textarea id=\"description\" name=\"description\"></textarea>"
                    + "<label for=\"category\">Category</label><select id=\"category\" name=\"category\">" + options(Category.values(), null) + "</select>"
                    + "<label for=\"location\">Location</label><input id=\"location\" name=\"location\">"
                    + "<label for=\"priority\">Priority</label><select id=\"priority\" name=\"priority\">" + options(Priority.values(), "MEDIUM") + "</select>"
                    + "<button id=\"createBtn\" type=\"submit\">Create Ticket</button></form>";
            if (m.equals("GET")) { html(r, 200, "New Ticket", formHtml.apply(null), u); return; }
            Map<String, String> f = form(r);
            try {
                Ticket t = app.ticketService.createTicket(u.getId(), f.get("title"), f.get("description"), en(Category.class, f.get("category"), "category"), f.get("location"), en(Priority.class, f.get("priority"), "priority"));
                redirect(r, "/tickets/" + t.getId() + "?created=1");
            } catch (RuntimeException e) { html(r, statusFor(e), "New Ticket", formHtml.apply(e.getMessage()), u); }
            return;
        }
        if (p.startsWith("/tickets/")) {
            String[] seg = p.substring(9).split("/");
            long id = pathId(seg[0]);
            String msg = null, err = null;
            if (seg.length == 2 && m.equals("POST")) {
                Map<String, String> f = form(r);
                try {
                    switch (seg[1]) {
                        case "assign" -> app.assignmentService.assignTechnician(id, Long.parseLong(f.getOrDefault("technicianId", "").trim()), u.getId());
                        case "start" -> app.ticketService.startProgress(id, u.getId());
                        case "resolve" -> app.ticketService.resolveTicket(id, u.getId(), f.get("resolutionNotes"));
                        case "close" -> app.ticketService.closeTicket(id, u.getId());
                        case "cancel" -> app.ticketService.cancelTicket(id, u.getId(), f.get("reason"));
                        case "feedback" -> app.feedbackService.submitFeedback(id, u.getId(), Integer.parseInt(f.getOrDefault("rating", "").trim()), f.get("comment"));
                        default -> throw new HttpError(404, "Unknown action");
                    }
                    msg = "Action '" + seg[1] + "' completed.";
                } catch (NumberFormatException e) { err = "Invalid number"; }
                catch (RuntimeException e) { err = e.getMessage(); }
            }
            if (r.query.containsKey("created")) msg = "Ticket created successfully.";
            Ticket t = app.ticketService.getTicketById(id);
            StringBuilder sb = new StringBuilder();
            if (err != null) sb.append("<p id=\"error\" class=\"error\">").append(esc(err)).append("</p>");
            if (msg != null) sb.append("<p id=\"message\" class=\"success\">").append(esc(msg)).append("</p>");
            sb.append("<table id=\"ticketDetails\"><tr><th>ID</th><td id=\"ticketId\">").append(t.getId()).append("</td></tr><tr><th>Title</th><td id=\"ticketTitle\">").append(esc(t.getTitle()))
              .append("</td></tr><tr><th>Description</th><td id=\"ticketDescription\">").append(esc(t.getDescription())).append("</td></tr><tr><th>Category</th><td id=\"ticketCategory\">").append(t.getCategory())
              .append("</td></tr><tr><th>Location</th><td id=\"ticketLocation\">").append(esc(t.getLocation())).append("</td></tr><tr><th>Priority</th><td id=\"ticketPriority\">").append(t.getPriority())
              .append("</td></tr><tr><th>Status</th><td id=\"ticketStatus\">").append(t.getStatus()).append("</td></tr><tr><th>Reporter</th><td id=\"ticketReporter\">").append(esc(t.getReporter().getUsername()))
              .append("</td></tr><tr><th>Technician</th><td id=\"ticketTechnician\">").append(t.getAssignedTechnician() == null ? "Unassigned" : esc(t.getAssignedTechnician().getUsername()))
              .append("</td></tr><tr><th>Resolution</th><td id=\"ticketResolution\">").append(esc(t.getResolutionNotes())).append("</td></tr></table>");
            String base = "/tickets/" + id + "/";
            if (u.getRole() == Role.ADMIN) {
                sb.append("<form id=\"assignForm\" method=\"post\" action=\"").append(base).append("assign\"><label for=\"technicianId\">Technician</label><select id=\"technicianId\" name=\"technicianId\">");
                for (User tech : app.assignmentService.getAvailableTechnicians()) sb.append("<option value=\"").append(tech.getId()).append("\">").append(esc(tech.getUsername())).append("</option>");
                sb.append("</select><button id=\"assignBtn\" type=\"submit\">Assign</button></form>");
            }
            sb.append("<form id=\"startForm\" method=\"post\" action=\"").append(base).append("start\"><button id=\"startBtn\" type=\"submit\">Start Progress</button></form>");
            sb.append("<form id=\"resolveForm\" method=\"post\" action=\"").append(base).append("resolve\"><label for=\"resolutionNotes\">Resolution notes</label><input id=\"resolutionNotes\" name=\"resolutionNotes\"><button id=\"resolveBtn\" type=\"submit\">Resolve</button></form>");
            sb.append("<form id=\"closeForm\" method=\"post\" action=\"").append(base).append("close\"><button id=\"closeBtn\" type=\"submit\">Close</button></form>");
            sb.append("<form id=\"cancelForm\" method=\"post\" action=\"").append(base).append("cancel\"><label for=\"reason\">Reason</label><input id=\"reason\" name=\"reason\"><button id=\"cancelBtn\" type=\"submit\">Cancel Ticket</button></form>");
            sb.append("<form id=\"feedbackForm\" method=\"post\" action=\"").append(base).append("feedback\"><label for=\"rating\">Rating (1-5)</label><input id=\"rating\" name=\"rating\"><label for=\"comment\">Comment</label><input id=\"comment\" name=\"comment\"><button id=\"feedbackBtn\" type=\"submit\">Submit Feedback</button></form>");
            html(r, 200, "Ticket #" + id, sb.toString(), u);
            return;
        }
        throw new HttpError(404, "Page not found: " + p);
    }
}
