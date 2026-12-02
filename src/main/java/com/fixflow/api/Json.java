package com.fixflow.api;

import java.time.LocalDateTime;
import java.util.*;

/** Minimal JSON writer/parser (no external libraries). */
public final class Json {
    private Json() {}

    public static String write(Object o) { StringBuilder sb = new StringBuilder(); w(sb, o); return sb.toString(); }

    private static void w(StringBuilder sb, Object o) {
        if (o == null) sb.append("null");
        else if (o instanceof Number || o instanceof Boolean) sb.append(o);
        else if (o instanceof Map<?, ?> m) {
            sb.append('{'); boolean f = true;
            for (Map.Entry<?, ?> e : m.entrySet()) { if (!f) sb.append(','); f = false; str(sb, String.valueOf(e.getKey())); sb.append(':'); w(sb, e.getValue()); }
            sb.append('}');
        } else if (o instanceof Collection<?> c) {
            sb.append('['); boolean f = true;
            for (Object x : c) { if (!f) sb.append(','); f = false; w(sb, x); }
            sb.append(']');
        } else if (o instanceof LocalDateTime t) str(sb, t.toString());
        else str(sb, String.valueOf(o));
    }
    private static void str(StringBuilder sb, String s) {
        sb.append('"');
        for (char c : s.toCharArray()) {
            switch (c) {
                case '"' -> sb.append("\\\""); case '\\' -> sb.append("\\\\"); case '\n' -> sb.append("\\n");
                case '\r' -> sb.append("\\r"); case '\t' -> sb.append("\\t");
                default -> { if (c < 0x20) sb.append(String.format("\\u%04x", (int) c)); else sb.append(c); }
            }
        }
        sb.append('"');
    }

    public static Map<String, Object> parseObject(String s) {
        if (s == null || s.isBlank()) return new LinkedHashMap<>();
        P p = new P(s); p.ws(); Object v = p.val(); p.ws();
        if (p.i != s.length()) throw new IllegalArgumentException("Invalid JSON");
        if (!(v instanceof Map)) throw new IllegalArgumentException("JSON body must be an object");
        @SuppressWarnings("unchecked") Map<String, Object> m = (Map<String, Object>) v;
        return m;
    }

    private static final class P {
        final String s; int i;
        P(String s) { this.s = s; }
        void ws() { while (i < s.length() && Character.isWhitespace(s.charAt(i))) i++; }
        char peek() { if (i >= s.length()) throw new IllegalArgumentException("Invalid JSON"); return s.charAt(i); }
        Object val() {
            ws(); char c = peek();
            if (c == '{') { i++; Map<String, Object> m = new LinkedHashMap<>(); ws();
                if (peek() == '}') { i++; return m; }
                while (true) { ws(); String k = string(); ws(); expect(':'); m.put(k, val()); ws();
                    if (peek() == ',') { i++; continue; } expect('}'); return m; } }
            if (c == '[') { i++; List<Object> l = new ArrayList<>(); ws();
                if (peek() == ']') { i++; return l; }
                while (true) { l.add(val()); ws(); if (peek() == ',') { i++; continue; } expect(']'); return l; } }
            if (c == '"') return string();
            if (s.startsWith("true", i)) { i += 4; return true; }
            if (s.startsWith("false", i)) { i += 5; return false; }
            if (s.startsWith("null", i)) { i += 4; return null; }
            int st = i; while (i < s.length() && "+-0123456789.eE".indexOf(s.charAt(i)) >= 0) i++;
            if (st == i) throw new IllegalArgumentException("Invalid JSON");
            String n = s.substring(st, i);
            try { return n.contains(".") || n.contains("e") || n.contains("E") ? (Object) Double.parseDouble(n) : (Object) Long.parseLong(n); }
            catch (NumberFormatException e) { throw new IllegalArgumentException("Invalid JSON number"); }
        }
        void expect(char c) { if (peek() != c) throw new IllegalArgumentException("Invalid JSON"); i++; }
        String string() {
            expect('"'); StringBuilder sb = new StringBuilder();
            while (true) {
                char c = peek(); i++;
                if (c == '"') return sb.toString();
                if (c == '\\') { char e = peek(); i++;
                    switch (e) { case 'n' -> sb.append('\n'); case 't' -> sb.append('\t'); case 'r' -> sb.append('\r'); case 'b' -> sb.append('\b'); case 'f' -> sb.append('\f');
                        case 'u' -> { sb.append((char) Integer.parseInt(s.substring(i, i + 4), 16)); i += 4; }
                        default -> sb.append(e); }
                } else sb.append(c);
            }
        }
    }
}
