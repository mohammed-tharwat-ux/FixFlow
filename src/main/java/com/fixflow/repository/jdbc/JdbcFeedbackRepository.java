package com.fixflow.repository.jdbc;

import com.fixflow.model.Feedback;
import com.fixflow.repository.FeedbackRepository;
import java.time.LocalDateTime;
import java.util.*;

public class JdbcFeedbackRepository implements FeedbackRepository {
    private static final String COLS = "id, ticket_id, user_id, rating, comment, created_at";
    private static final Db.Mapper<Feedback> M = rs -> new Feedback(rs.getLong("id"), rs.getLong("ticket_id"), rs.getLong("user_id"),
            rs.getInt("rating"), rs.getString("comment"), Db.ldt(rs.getTimestamp("created_at")));

    @Override public Optional<Feedback> findById(Long id) {
        return id == null ? Optional.empty() : Db.query("SELECT " + COLS + " FROM feedback WHERE id = ?", M, id).stream().findFirst();
    }
    @Override public Optional<Feedback> findByTicketId(Long t) {
        return t == null ? Optional.empty() : Db.query("SELECT " + COLS + " FROM feedback WHERE ticket_id = ?", M, t).stream().findFirst();
    }
    @Override public Feedback save(Feedback f) {
        long id = Db.insert("INSERT INTO feedback (ticket_id, user_id, rating, comment, created_at) VALUES (?,?,?,?,?)",
                f.getTicketId(), f.getUserId(), f.getRating(), f.getComment(), f.getCreatedAt() != null ? f.getCreatedAt() : LocalDateTime.now());
        return findById(id).orElseThrow();
    }
    @Override public List<Feedback> findAll() { return Db.query("SELECT " + COLS + " FROM feedback ORDER BY id", M); }
    @Override public void clear() { Db.wipe(); }
}
