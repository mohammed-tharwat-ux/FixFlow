package com.fixflow.repository.jdbc;

import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import java.sql.*;
import java.time.LocalDateTime;

/** Small JDBC helper. Default DB: H2 file database (./data/fixflow). Override with FIXFLOW_DB_URL. */
public final class Db {
    private static String url = System.getenv().getOrDefault("FIXFLOW_DB_URL", "jdbc:h2:file:./data/fixflow;DB_CLOSE_DELAY=-1;AUTO_SERVER=TRUE");
    private static String user = System.getenv().getOrDefault("FIXFLOW_DB_USER", "sa");
    private static String pass = System.getenv().getOrDefault("FIXFLOW_DB_PASSWORD", "");
    private Db() {}

    public static void configure(String u, String usr, String pw) { url = u; user = usr; pass = pw; }
    public static String url() { return url; }

    public static Connection conn() {
        try { return DriverManager.getConnection(url, user, pass); }
        catch (SQLException e) { throw new IllegalStateException("Database connection failed: " + e.getMessage(), e); }
    }

    /** Creates tables from db/schema.sql if they do not exist. */
    public static void init() {
        try (InputStream in = Db.class.getResourceAsStream("/db/schema.sql")) {
            String sql = new String(in.readAllBytes(), StandardCharsets.UTF_8);
            try (Connection c = conn(); Statement st = c.createStatement()) {
                for (String part : sql.split(";\\s*\\n")) {
                    String s = part.replaceAll("(?m)^--.*$", "").trim();
                    if (!s.isEmpty()) st.execute(s);
                }
            }
        } catch (Exception e) { throw new IllegalStateException("Schema init failed: " + e.getMessage(), e); }
    }

    public static void wipe() {
        try (Connection c = conn(); Statement st = c.createStatement()) {
            st.execute("DELETE FROM feedback"); st.execute("DELETE FROM notifications");
            st.execute("DELETE FROM tickets"); st.execute("DELETE FROM users");
            for (String t : new String[]{"feedback","notifications","tickets","users"})
                st.execute("ALTER TABLE " + t + " ALTER COLUMN id RESTART WITH 1");
        } catch (SQLException e) { throw new IllegalStateException(e); }
    }

    public static Timestamp ts(LocalDateTime t) { return t == null ? null : Timestamp.valueOf(t); }
    public static LocalDateTime ldt(Timestamp t) { return t == null ? null : t.toLocalDateTime(); }
    public static Long longOrNull(ResultSet rs, String col) throws SQLException { long v = rs.getLong(col); return rs.wasNull() ? null : v; }

    /** Inserts with generated key. */
    public static long insert(String sql, Object... args) {
        try (Connection c = conn(); PreparedStatement ps = c.prepareStatement(sql, Statement.RETURN_GENERATED_KEYS)) {
            bind(ps, args); ps.executeUpdate();
            try (ResultSet k = ps.getGeneratedKeys()) { k.next(); return k.getLong(1); }
        } catch (SQLException e) { throw new IllegalStateException(e.getMessage(), e); }
    }
    public static int exec(String sql, Object... args) {
        try (Connection c = conn(); PreparedStatement ps = c.prepareStatement(sql)) { bind(ps, args); return ps.executeUpdate(); }
        catch (SQLException e) { throw new IllegalStateException(e.getMessage(), e); }
    }
    public interface Mapper<T> { T map(ResultSet rs) throws SQLException; }
    public static <T> java.util.List<T> query(String sql, Mapper<T> m, Object... args) {
        try (Connection c = conn(); PreparedStatement ps = c.prepareStatement(sql)) {
            bind(ps, args);
            try (ResultSet rs = ps.executeQuery()) {
                java.util.List<T> out = new java.util.ArrayList<>();
                while (rs.next()) out.add(m.map(rs));
                return out;
            }
        } catch (SQLException e) { throw new IllegalStateException(e.getMessage(), e); }
    }
    private static void bind(PreparedStatement ps, Object[] args) throws SQLException {
        for (int i = 0; i < args.length; i++) {
            Object a = args[i];
            if (a instanceof Enum<?> e) a = e.name();
            else if (a instanceof LocalDateTime t) a = Timestamp.valueOf(t);
            ps.setObject(i + 1, a);
        }
    }
}
