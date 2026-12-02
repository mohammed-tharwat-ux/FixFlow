package com.fixflow.repository.jdbc;

import com.fixflow.model.*;
import com.fixflow.repository.NotificationRepository;
import java.time.LocalDateTime;
import java.util.*;

public class JdbcNotificationRepository implements NotificationRepository {
    private static final String COLS = "id, recipient_id, title, message, ticket_id, type, created_at, is_read";
    private static final Db.Mapper<Notification> M = rs -> new Notification(rs.getLong("id"), rs.getLong("recipient_id"), rs.getString("title"),
            rs.getString("message"), Db.longOrNull(rs, "ticket_id"), NotificationType.valueOf(rs.getString("type")),
            Db.ldt(rs.getTimestamp("created_at")), rs.getBoolean("is_read"));

    @Override public Optional<Notification> findById(Long id) {
        return id == null ? Optional.empty() : Db.query("SELECT " + COLS + " FROM notifications WHERE id = ?", M, id).stream().findFirst();
    }
    @Override public Notification save(Notification n) {
        long id = Db.insert("INSERT INTO notifications (recipient_id, ticket_id, title, message, type, created_at, is_read) VALUES (?,?,?,?,?,?,?)",
                n.getRecipientId(), n.getTicketId(), n.getTitle(), n.getMessage(), n.getType(),
                n.getCreatedAt() != null ? n.getCreatedAt() : LocalDateTime.now(), n.isRead());
        return findById(id).orElseThrow();
    }
    @Override public Notification update(Notification n) {
        int c = Db.exec("UPDATE notifications SET title=?, message=?, type=?, is_read=? WHERE id=?", n.getTitle(), n.getMessage(), n.getType(), n.isRead(), n.getId());
        if (c == 0) throw new IllegalArgumentException("Notification with ID " + n.getId() + " does not exist");
        return findById(n.getId()).orElseThrow();
    }
    @Override public List<Notification> findByRecipientId(Long r) { return Db.query("SELECT " + COLS + " FROM notifications WHERE recipient_id = ? ORDER BY id DESC", M, r); }
    @Override public List<Notification> findUnreadByRecipientId(Long r) { return Db.query("SELECT " + COLS + " FROM notifications WHERE recipient_id = ? AND is_read = FALSE ORDER BY id DESC", M, r); }
    @Override public List<Notification> findAll() { return Db.query("SELECT " + COLS + " FROM notifications ORDER BY id", M); }
    @Override public void clear() { Db.wipe(); }
}
