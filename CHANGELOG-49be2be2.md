# Changelog

## FixFlow v2.0 - Web version

FixFlow v2 turns the project from a JavaFX desktop app with in-memory data into a web application with a real SQL database and a REST API. The business logic is unchanged: the same services, validation rules, SLA logic and ticket workflow now sit behind a browser UI and a JSON API.

The original desktop (JavaFX) version is kept as the **v1.0-desktop** release.

### Highlights

- **Web app instead of desktop.** Run the server and open `http://localhost:8080/login` in any browser. No JavaFX or desktop runtime needed.
- **Real SQL database.** Data is stored through JDBC in an embedded H2 file database (`data/`), created and seeded on first start. v1 kept everything in memory and lost it on exit.
- **REST API.** JSON endpoints with token (Bearer) authentication for auth, users, tickets, assignment, status workflow, feedback, notifications and reports.
- **SQL scripts included.** `db/` has the H2 schema, a SQL Server (T-SQL) schema and seed data, and a file of useful demo queries.
- **Much wider test coverage.** API and UI tests added on top of the unit tests (see below).

### What's new

**Web pages**
- `/login`, `/register`, `/dashboard`, `/tickets/new` and `/tickets/{id}`.
- Session cookie login (HttpOnly) and logout.
- Every field and button has a stable `id`, so the pages can be driven by Selenium.

**Database**
- 4 tables: `users`, `tickets`, `notifications`, `feedback`, with primary keys, foreign keys, UNIQUE and CHECK constraints.
- JDBC repositories replace the in-memory ones. The services were not changed, and the old in-memory repositories still exist.
- Optional SQL Server setup: `db/schema-sqlserver.sql` and `db/seed-data-sqlserver.sql`.

**REST API**
- `GET /api/health`
- `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me`
- `GET /api/users`, `GET /api/users/{id}`
- `POST /api/tickets`, `GET /api/tickets` (filters: `q`, `status`, `category`, `priority`), `GET /api/tickets/{id}`, `PUT /api/tickets/{id}`
- `POST /api/tickets/{id}/assign`, `/start`, `/resolve`, `/close`, `/cancel`
- `POST` and `GET /api/tickets/{id}/feedback` (rating 1-5)
- `GET /api/notifications`, `GET /api/technicians`, `GET /api/reports/summary`
- Consistent JSON errors: 400 validation, 401 auth, 403 forbidden, 404 not found, 409 conflict.

**Testing and docs**
- 208 JUnit tests: the 201 original tests plus 7 new tests for the SQL repositories and REST API.
- Postman collection (`postman/FixFlow.postman_collection.json`): 30 requests, 48 assertions.
- Selenium UI tests (`selenium/fixflow_selenium_test.py`): 12 valid and invalid test cases.
- Test report (30 Nov 2026) reports all of the above passing: 250 of 250 (208 JUnit + 30 API + 12 UI). See `docs/reports/`.
- New docs: `docs/API-AND-DATABASE.md`, the test report, and the Jira tasks and video script document.
- Cleaner repo: short README, `.gitignore`, no build output or prebuilt jars.

### Changed

- Lower requirements: the pom targets Java 17, and the README states JDK 17+ and Maven (v1 targeted Java 25 with JavaFX).
- Run with `mvn compile exec:java` or `run-server.bat`. The port can be changed with the `FIXFLOW_PORT` environment variable.

### Removed

- The JavaFX desktop GUI (`ui/gui` screens, splash screen, launchers and run scripts for the GUI). It remains available in the v1.0-desktop release.

### Unchanged from v1

- Domain model, validators, PBKDF2 password hashing, ticket state machine (OPEN, ASSIGNED, IN_PROGRESS, RESOLVED, CLOSED), priority evaluation, assignment rules, SLA monitoring, notifications, feedback and report services.

### Known limitations

- Demo accounts (`admin`, `tech_bob`, `tech_alice`, `john_user`, `emily_w`) all use the password `Password123!`. This is sample data for local demos and tests only. Change it before any real deployment.
- The SQL Server scripts are written in T-SQL but have not been executed yet (per the test report).
- Some docs still describe the old desktop app: `docs/PROJECT-OVERVIEW-OLD.md` and `GUIDE-AR.md`. Some docs say JDK 25 while the pom and README say 17+.
- The web UI is a simple server-rendered interface built for testing and demo, not a full dashboard like the v1 desktop UI.

## FixFlow v1.0 - Desktop (JavaFX)

- Desktop app built with JavaFX: role-based dashboards for USER, ADMIN and TECHNICIAN, ticket directory with search and filters, ticket detail with SLA card and lifecycle timeline, charts, notifications, feedback and a built-in QA Testing Center.
- Clean-architecture core: models, services, validators, PBKDF2 password hashing, in-memory repositories.
- Multi-tier SLA monitoring, automatic priority evaluation and technician assignment.
- 199 automated tests (per the v1 README).
