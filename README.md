# FixFlow - Smart Maintenance & Incident Management

Web application (REST API + browser pages) for reporting maintenance incidents, assigning
technicians, tracking SLA, notifications and feedback. Built for the DEPI / MCIT initiative.
Team: Mohamed Tharwat, Mariam Samy, Shahd Moaz, Salah Reda. Supervisor: Dr. Mina S. Younan.

## Run

Requirements: JDK 17+ and Maven.

    mvn compile exec:java        (or double-click run-server.bat on Windows)

Open http://localhost:8080/login

Demo accounts (sample data only, for local demo and tests): `admin`, `tech_bob`, `john_user`,
all with password `Password123!`. Change them before any real deployment.

## Tests

    mvn test
    python selenium/fixflow_selenium_test.py   (needs the server running + Selenium)

## Structure

- `src/main/java/com/fixflow` - models, services, repositories (JDBC / H2), validators, security, REST API
- `src/test/java` - unit, integration, security, regression and API tests
- `db/` - SQL scripts: schema-h2.sql, schema-sqlserver.sql, seed-data-sqlserver.sql, useful-queries.sql
- `postman/FixFlow.postman_collection.json` - API collection (run in order with the Collection Runner)
- `selenium/` - browser UI tests
- `docs/` - API and database notes, testing documentation, team contract, `reports/` (test report, Jira tasks and video script)

The database is an embedded H2 file created in `data/` on first start (not committed).
