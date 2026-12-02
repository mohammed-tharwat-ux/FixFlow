package com.fixflow.repository.jdbc;

import com.fixflow.model.*;
import com.fixflow.repository.*;
import java.time.LocalDateTime;
import java.util.*;

public class JdbcTicketRepository implements TicketRepository {
    private final UserRepository users;
    public JdbcTicketRepository(UserRepository users) { this.users = users; }

    private static final String COLS = "id, reporter_id, technician_id, title, description, category, location, priority, status, created_at, updated_at, resolved_at, closed_at, resolution_notes";
    private Ticket map(java.sql.ResultSet rs) throws java.sql.SQLException {
        Long rep = Db.longOrNull(rs, "reporter_id"), tech = Db.longOrNull(rs, "technician_id");
        return new Ticket(rs.getLong("id"), users.findById(rep).orElse(null), rs.getString("title"), rs.getString("description"),
                Category.valueOf(rs.getString("category")), rs.getString("location"), Priority.valueOf(rs.getString("priority")),
                TicketStatus.valueOf(rs.getString("status")), tech == null ? null : users.findById(tech).orElse(null),
                Db.ldt(rs.getTimestamp("created_at")), Db.ldt(rs.getTimestamp("updated_at")), Db.ldt(rs.getTimestamp("resolved_at")),
                Db.ldt(rs.getTimestamp("closed_at")), rs.getString("resolution_notes"));
    }
    private List<Ticket> list(String where, Object... a) {
        return Db.query("SELECT " + COLS + " FROM tickets " + where + " ORDER BY id", this::map, a);
    }
    private static Long id(User u) { return u == null ? null : u.getId(); }

    @Override public Optional<Ticket> findById(Long id) { return id == null ? Optional.empty() : list("WHERE id = ?", id).stream().findFirst(); }
    @Override public Ticket save(Ticket t) {
        if (t == null) throw new IllegalArgumentException("Ticket cannot be null");
        LocalDateTime now = LocalDateTime.now();
        long id = Db.insert("INSERT INTO tickets (reporter_id, technician_id, title, description, category, location, priority, status, created_at, updated_at, resolved_at, closed_at, resolution_notes) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)",
                id(t.getReporter()), id(t.getAssignedTechnician()), t.getTitle(), t.getDescription(), t.getCategory(), t.getLocation(), t.getPriority(),
                t.getStatus(), t.getCreatedAt() != null ? t.getCreatedAt() : now, now, t.getResolvedAt(), t.getClosedAt(), t.getResolutionNotes());
        return findById(id).orElseThrow();
    }
    @Override public Ticket update(Ticket t) {
        if (t == null || t.getId() == null) throw new IllegalArgumentException("Ticket and Ticket ID cannot be null when updating");
        int n = Db.exec("UPDATE tickets SET reporter_id=?, technician_id=?, title=?, description=?, category=?, location=?, priority=?, status=?, updated_at=?, resolved_at=?, closed_at=?, resolution_notes=? WHERE id=?",
                id(t.getReporter()), id(t.getAssignedTechnician()), t.getTitle(), t.getDescription(), t.getCategory(), t.getLocation(), t.getPriority(),
                t.getStatus(), LocalDateTime.now(), t.getResolvedAt(), t.getClosedAt(), t.getResolutionNotes(), t.getId());
        if (n == 0) throw new IllegalArgumentException("Ticket with ID " + t.getId() + " does not exist");
        return findById(t.getId()).orElseThrow();
    }
    @Override public void delete(Long id) { if (id != null) { Db.exec("DELETE FROM feedback WHERE ticket_id = ?", id); Db.exec("DELETE FROM tickets WHERE id = ?", id); } }
    @Override public List<Ticket> findAll() { return list(""); }
    @Override public List<Ticket> findByReporterId(Long id) { return id == null ? new ArrayList<>() : list("WHERE reporter_id = ?", id); }
    @Override public List<Ticket> findByTechnicianId(Long id) { return id == null ? new ArrayList<>() : list("WHERE technician_id = ?", id); }
    @Override public List<Ticket> findByStatus(TicketStatus s) { return s == null ? new ArrayList<>() : list("WHERE status = ?", s.name()); }
    @Override public List<Ticket> findByCategory(Category c) { return c == null ? new ArrayList<>() : list("WHERE category = ?", c.name()); }
    @Override public List<Ticket> findByPriority(Priority p) { return p == null ? new ArrayList<>() : list("WHERE priority = ?", p.name()); }
    @Override public List<Ticket> search(String k) {
        if (k == null || k.trim().isEmpty()) return findAll();
        String like = "%" + k.trim().toLowerCase() + "%";
        return list("WHERE LOWER(title) LIKE ? OR LOWER(description) LIKE ? OR LOWER(location) LIKE ?", like, like, like);
    }
    @Override public void clear() { Db.wipe(); }
}
