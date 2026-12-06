package com.fixflow.repository.jdbc;

import com.fixflow.model.*;
import com.fixflow.repository.UserRepository;
import java.time.LocalDateTime;
import java.util.*;

public class JdbcUserRepository implements UserRepository {
    private static final String COLS = "id, full_name, username, email, phone_number, password_hash, role, status, created_at, updated_at";
    private static final Db.Mapper<User> M = rs -> new User(rs.getLong("id"), rs.getString("full_name"), rs.getString("username"),
            rs.getString("email"), rs.getString("phone_number"), rs.getString("password_hash"), Role.valueOf(rs.getString("role")),
            UserStatus.valueOf(rs.getString("status")), Db.ldt(rs.getTimestamp("created_at")), Db.ldt(rs.getTimestamp("updated_at")));

    private Optional<User> one(String where, Object... a) {
        return Db.query("SELECT " + COLS + " FROM users WHERE " + where, M, a).stream().findFirst();
    }
    @Override public Optional<User> findById(Long id) { return id == null ? Optional.empty() : one("id = ?", id); }
    @Override public Optional<User> findByUsername(String u) { return u == null ? Optional.empty() : one("LOWER(username) = LOWER(?)", u.trim()); }
    @Override public Optional<User> findByEmail(String e) { return e == null ? Optional.empty() : one("LOWER(email) = LOWER(?)", e.trim()); }
    @Override public boolean existsByUsername(String u) { return findByUsername(u).isPresent(); }
    @Override public boolean existsByEmail(String e) { return findByEmail(e).isPresent(); }

    @Override public User save(User u) {
        if (u == null) throw new IllegalArgumentException("User cannot be null");
        LocalDateTime now = LocalDateTime.now();
        long id = Db.insert("INSERT INTO users (full_name, username, email, phone_number, password_hash, role, status, created_at, updated_at) VALUES (?,?,?,?,?,?,?,?,?)",
                u.getFullName(), u.getUsername(), u.getEmail(), u.getPhoneNumber(), u.getPasswordHash(), u.getRole(), u.getStatus(),
                u.getCreatedAt() != null ? u.getCreatedAt() : now, now);
        return findById(id).orElseThrow();
    }
    @Override public User update(User u) {
        if (u == null || u.getId() == null) throw new IllegalArgumentException("User and User ID cannot be null when updating");
        int n = Db.exec("UPDATE users SET full_name=?, username=?, email=?, phone_number=?, password_hash=?, role=?, status=?, updated_at=? WHERE id=?",
                u.getFullName(), u.getUsername(), u.getEmail(), u.getPhoneNumber(), u.getPasswordHash(), u.getRole(), u.getStatus(), LocalDateTime.now(), u.getId());
        if (n == 0) throw new IllegalArgumentException("User with ID " + u.getId() + " does not exist");
        return findById(u.getId()).orElseThrow();
    }
    @Override public void delete(Long id) { if (id != null) Db.exec("DELETE FROM users WHERE id = ?", id); }
    @Override public List<User> findAll() { return Db.query("SELECT " + COLS + " FROM users ORDER BY id", M); }
    @Override public List<User> findByRole(Role r) { return r == null ? new ArrayList<>() : Db.query("SELECT " + COLS + " FROM users WHERE role = ? ORDER BY id", M, r); }
    @Override public void clear() { Db.wipe(); }
}
