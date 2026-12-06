# FixFlow - REST API, SQL Database and Web Pages

## Run
    ./run-server.sh        (Windows: run-server.bat)     -> http://localhost:8080
Needs JDK 25 + Maven. Change the port with the FIXFLOW_PORT environment variable.
Demo users (password `Password123!`): admin, tech_bob, tech_alice, john_user, emily_w.

## Database (4 tables: users, tickets, notifications, feedback)
- The app stores everything in a real SQL database through JDBC (`com.fixflow.repository.jdbc.*`). Default: embedded H2 file DB in `./data/fixflow` (created and seeded automatically on first start). The existing services are unchanged: only the repositories were swapped (the old In-Memory ones still exist, and all 201 original tests still pass).
- `db/schema-h2.sql` : schema used by the app.
- `db/schema-sqlserver.sql` + `db/seed-data-sqlserver.sql` : same schema and demo data for Microsoft SQL Server (SSMS). Run schema first, then seed.
- `db/useful-queries.sql` : demo queries (joins, group by).
- To use SQL Server from the app, add the mssql-jdbc dependency and set FIXFLOW_DB_URL / FIXFLOW_DB_USER / FIXFLOW_DB_PASSWORD (the schema in `src/main/resources/db/schema.sql` is H2 syntax; create the tables with schema-sqlserver.sql and skip auto-init).

## REST API (JSON)  - import `postman/FixFlow.postman_collection.json` in Postman
Login first, then send `Authorization: Bearer <token>`.
| Method | Path | Notes |
|---|---|---|
| GET | /api/health | no auth |
| POST | /api/auth/register | fullName, username, email, password, role(optional) -> 201 |
| POST | /api/auth/login | username, password -> token |
| GET | /api/auth/me, /api/users, /api/users/{id} | |
| POST | /api/tickets | title, description, category, location, priority -> 201 |
| GET | /api/tickets, /api/tickets/{id} | filters: ?q= ?status= ?category= ?priority= |
| PUT | /api/tickets/{id} | edit title/description/category/location |
| POST | /api/tickets/{id}/assign | {"technicianId":2} (admin) |
| POST | /api/tickets/{id}/start, /resolve, /close, /cancel | status workflow |
| POST/GET | /api/tickets/{id}/feedback | rating 1-5, comment |
| GET | /api/notifications, /api/technicians, /api/reports/summary | |
Errors return `{"status":<code>,"error":"..."}` with 400 validation, 401 auth, 403 forbidden, 404 not found, 409 conflict.

## Web pages (for Selenium)
/login, /register, /dashboard, /tickets/new, /tickets/{id}. Every field and button has a stable `id` (username, password, loginBtn, title, createBtn, ticketStatus, error, message...).
`selenium/fixflow_selenium_test.py` has 12 valid/invalid test cases: `pip install selenium` then `python selenium/fixflow_selenium_test.py http://localhost:8080`.

## Tests
`mvn test` -> 208 tests (201 original + 7 for SQL repositories and the REST API).
