package com.fixflow.api;

import com.fixflow.model.*;
import com.fixflow.repository.jdbc.*;
import org.junit.jupiter.api.*;

import java.net.URI;
import java.net.http.*;
import java.util.Map;

import static org.junit.jupiter.api.Assertions.*;

@TestMethodOrder(MethodOrderer.OrderAnnotation.class)
class SqlAndRestApiTest {
    static FixFlowServer server;
    static String base;
    static HttpClient http = HttpClient.newHttpClient();
    static String adminToken, userToken;

    @BeforeAll
    static void start() throws Exception {
        Db.configure("jdbc:h2:mem:fixflowtest;DB_CLOSE_DELAY=-1", "sa", "");
        server = new FixFlowServer(new AppContext());
        server.start(0);
        base = "http://localhost:" + server.port() + "/api";
    }
    @AfterAll static void stop() { server.stop(); }

    static HttpResponse<String> call(String method, String path, String token, String body) throws Exception {
        HttpRequest.Builder b = HttpRequest.newBuilder(URI.create(base + path));
        if (token != null) b.header("Authorization", "Bearer " + token);
        b.method(method, body == null ? HttpRequest.BodyPublishers.noBody() : HttpRequest.BodyPublishers.ofString(body));
        return http.send(b.build(), HttpResponse.BodyHandlers.ofString());
    }
    static String login(String u) throws Exception {
        return (String) Json.parseObject(call("POST", "/auth/login", null, "{\"username\":\"" + u + "\",\"password\":\"Password123!\"}").body()).get("token");
    }

    @Test @Order(1) void jdbcUserRepositoryPersistsAndFinds() {
        JdbcUserRepository repo = new JdbcUserRepository();
        assertTrue(repo.findByUsername("ADMIN").isPresent(), "seeded admin found case-insensitively");
        assertTrue(repo.existsByEmail("admin@fixflow.com"));
        assertEquals(2, repo.findByRole(Role.TECHNICIAN).size());
        assertEquals(5, repo.findAll().size());
    }
    @Test @Order(2) void jdbcTicketRepositoryLoadsRelations() {
        JdbcUserRepository users = new JdbcUserRepository();
        JdbcTicketRepository repo = new JdbcTicketRepository(users);
        Ticket t = repo.findById(2L).orElseThrow();
        assertNotNull(t.getReporter());
        assertNotNull(t.getAssignedTechnician());
        assertFalse(repo.search("projector").isEmpty());
        assertEquals(t.getStatus(), repo.findByStatus(t.getStatus()).stream().filter(x -> x.getId().equals(2L)).findFirst().orElseThrow().getStatus());
    }
    @Test @Order(3) void healthIsUp() throws Exception {
        var r = call("GET", "/health", null, null);
        assertEquals(200, r.statusCode());
        assertEquals("UP", Json.parseObject(r.body()).get("status"));
    }
    @Test @Order(4) void loginValidAndInvalid() throws Exception {
        adminToken = login("admin"); userToken = login("john_user");
        assertNotNull(adminToken);
        assertEquals(401, call("POST", "/auth/login", null, "{\"username\":\"admin\",\"password\":\"nope\"}").statusCode());
    }
    @Test @Order(5) void registerValidInvalidDuplicate() throws Exception {
        String ok = "{\"fullName\":\"Api Tester\",\"username\":\"api_tester\",\"email\":\"api@fixflow.com\",\"password\":\"Password123!\"}";
        assertEquals(201, call("POST", "/auth/register", null, ok).statusCode());
        assertEquals(409, call("POST", "/auth/register", null, ok).statusCode());
        assertEquals(400, call("POST", "/auth/register", null, "{\"fullName\":\"X\",\"username\":\"x1\",\"email\":\"x@y.com\",\"password\":\"1\"}").statusCode());
        assertEquals(400, call("POST", "/auth/register", null, "not json").statusCode());
    }
    @Test @Order(6) void ticketLifecycleThroughRest() throws Exception {
        String body = "{\"title\":\"REST ticket\",\"description\":\"Created over HTTP by test\",\"category\":\"software\",\"location\":\"Lab\",\"priority\":\"HIGH\"}";
        var c = call("POST", "/tickets", userToken, body);
        assertEquals(201, c.statusCode());
        Map<String, Object> t = Json.parseObject(c.body());
        long id = ((Number) t.get("id")).longValue();
        assertEquals("OPEN", t.get("status"));
        assertEquals(401, call("POST", "/tickets", null, body).statusCode());
        long techId = ((Number) ((Map<?, ?>) Json.parseObject(call("POST", "/auth/login", null, "{\"username\":\"tech_bob\",\"password\":\"Password123!\"}").body()).get("user")).get("id")).longValue();
        assertEquals(403, call("POST", "/tickets/" + id + "/assign", userToken, "{\"technicianId\":" + techId + "}").statusCode());
        assertEquals(200, call("POST", "/tickets/" + id + "/assign", adminToken, "{\"technicianId\":" + techId + "}").statusCode());
        String techToken = login("tech_bob");
        assertEquals(200, call("POST", "/tickets/" + id + "/start", techToken, "{}").statusCode());
        assertEquals(200, call("POST", "/tickets/" + id + "/resolve", techToken, "{\"resolutionNotes\":\"Fixed by test\"}").statusCode());
        assertEquals(200, call("POST", "/tickets/" + id + "/close", userToken, "{}").statusCode());
        assertEquals(201, call("POST", "/tickets/" + id + "/feedback", userToken, "{\"rating\":4,\"comment\":\"ok\"}").statusCode());
        assertEquals("CLOSED", Json.parseObject(call("GET", "/tickets/" + id, userToken, null).body()).get("status"));
        assertEquals(404, call("GET", "/tickets/999999", userToken, null).statusCode());
    }
    @Test @Order(7) void jsonRoundTrip() {
        Map<String, Object> m = Json.parseObject("{\"a\":\"x\\\"y\",\"b\":[1,2.5,true,null],\"c\":{\"d\":\"é\"}}");
        assertEquals(m, Json.parseObject(Json.write(m)));
    }
}
