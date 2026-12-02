# FixFlow

**Smart maintenance and incident management, as a web application.**

FixFlow lets people report maintenance incidents, routes them to technicians, tracks every ticket against an SLA target, and keeps everyone informed through notifications, feedback and reports. It ships with a REST API, a lightweight browser interface and a real SQL database.

Built for the DEPI / MCIT initiative.

> **Version 2.0 is the web version.** The original JavaFX desktop application is preserved as the [`v1.0-desktop` release](https://github.com/mohammed-tharwat-ux/FixFlow/releases/tag/v1.0-desktop). See the [CHANGELOG](CHANGELOG.md) for what changed.

---

## Table of contents

- [Overview](#overview)
- [Features](#features)
- [Tech stack](#tech-stack)
- [Architecture and project structure](#architecture-and-project-structure)
- [Getting started](#getting-started)
- [Demo accounts](#demo-accounts)
- [Database](#database)
- [REST API](#rest-api)
- [Web pages](#web-pages)
- [Testing](#testing)
- [Documentation](#documentation)
- [Team](#team)
- [Changelog and releases](#changelog-and-releases)

---

## Overview

A ticket in FixFlow moves through a fixed lifecycle:

```
OPEN  ->  ASSIGNED  ->  IN_PROGRESS  ->  RESOLVED  ->  CLOSED
                                  \->  CANCELLED
```

Each ticket has a category, a priority and a location. The priority sets an SLA target, and the system tracks whether that target is met, still pending or violated. Users, technicians and administrators each see and do what their role allows.

## Features

### Tickets and workflow
- Create, edit, search and filter tickets (by text, status, category and priority).
- Categories: `HARDWARE`, `SOFTWARE`, `NETWORK`, `ELECTRICAL`, `FACILITY`, `OTHER`.
- Priorities: `LOW`, `MEDIUM`, `HIGH`, `CRITICAL`, with automatic priority evaluation.
- Status workflow enforced by a state machine: start, resolve, close or cancel.

### By role

| Role | What they do |
|---|---|
| **USER** | Registers, reports incidents, follows their own tickets, receives notifications and leaves feedback (rating 1 to 5) on resolved work. |
| **TECHNICIAN** | Sees the tickets assigned to them, starts work and resolves tickets. |
| **ADMIN** | Manages users, assigns tickets to technicians, sees all tickets and the summary report. |

### SLA monitoring
Each priority has a resolution target:

| Priority | Target |
|---|---|
| CRITICAL | 2 hours |
| HIGH | 8 hours |
| MEDIUM | 24 hours |
| LOW | 72 hours |

SLA status is `MET`, `VIOLATED` or `PENDING`, and remaining time is calculated per ticket.

### Notifications and feedback
Notification types: ticket created, technician assigned, status changed, ticket resolved, ticket closed, SLA warning and SLA violated. Feedback is a 1 to 5 rating with an optional comment.

### Reports
A summary report endpoint (`/api/reports/summary`) gives a system-wide overview of tickets.

### Security
- Passwords are hashed with PBKDF2 (HMAC-SHA256), never stored in plain text.
- API access uses Bearer tokens; the web pages use an HttpOnly session cookie.
- Input validation on users and tickets, with consistent JSON error responses.

## Tech stack

| Layer | Technology |
|---|---|
| Language | Java 17 |
| Build | Maven |
| Server | Java built-in HTTP server (no web framework) |
| Database | H2 (embedded, default) through JDBC. SQL Server scripts included |
| Tests | JUnit 5, Postman, Selenium (Python) |

## Architecture and project structure

The code follows a layered design. The REST API and web pages call services, services hold the business rules, and repositories hide storage. The JDBC repositories replaced the in-memory ones from v1 without any change to the services.

```
FixFlow/
├── src/
│   ├── main/java/com/fixflow/
│   │   ├── api/          HTTP server, JSON helper, REST endpoints and web pages
│   │   ├── model/        User, Ticket, Notification, Feedback and enums
│   │   ├── service/      Authentication, User, Ticket, Assignment, Priority,
│   │   │                 SLA, Notification, Feedback, Report
│   │   ├── repository/   Repository interfaces, in-memory versions, jdbc/ (H2)
│   │   ├── validation/   User and ticket validators
│   │   ├── security/     PBKDF2 password hasher
│   │   ├── exception/    Domain exceptions
│   │   └── qa/           Built-in testing center (carried over from v1)
│   ├── main/resources/db/schema.sql
│   └── test/java/        Unit, integration, security, regression and API tests
├── db/                   SQL scripts (H2, SQL Server, demo queries)
├── postman/              Postman collection
├── selenium/             Browser UI tests
├── docs/                 API and database notes, testing documentation, reports
├── pom.xml
└── run-server.bat        One-click start on Windows
```

## Getting started

### Requirements
- **JDK 17 or newer**
- **Maven**
- A modern web browser
- Optional: Python 3 and `selenium` for the UI tests, Postman for the API collection

### Run the server

Clone the repository and start the server from its root folder.

**Windows**

Double-click `run-server.bat`, or run:

```powershell
mvn compile exec:java
```

**macOS and Linux**

```bash
mvn compile exec:java
```

Then open **http://localhost:8080/login**.

The default port is 8080. To change it, set the `FIXFLOW_PORT` environment variable (or pass the port as the first argument):

```bash
FIXFLOW_PORT=9090 mvn compile exec:java        # macOS / Linux
```

```powershell
$env:FIXFLOW_PORT = "9090"; mvn compile exec:java   # Windows PowerShell
```

On first start the database is created and seeded automatically, so there is nothing to install or configure.

### Build a jar

```bash
mvn package
```

The jar manifest points to `com.fixflow.api.FixFlowServer`.

## Demo accounts

> **For local demos and tests only.** These accounts come from the sample data and all share one known password. Change or remove them before any real deployment.

| Username | Role | Password |
|---|---|---|
| `admin` | ADMIN | `Password123!` |
| `tech_bob` | TECHNICIAN | `Password123!` |
| `tech_alice` | TECHNICIAN | `Password123!` |
| `john_user` | USER | `Password123!` |
| `emily_w` | USER | `Password123!` |

## Database

The app stores everything in a real SQL database through JDBC, in four tables: `users`, `tickets`, `notifications` and `feedback`. They use primary keys, foreign keys, UNIQUE and CHECK constraints.

### H2 (default)
An embedded file database is created in `./data/fixflow` on first start and seeded with sample data. The `data/` folder is not committed. The schema used by the app is `src/main/resources/db/schema.sql`, with a copy in `db/schema-h2.sql`.

### SQL Server
Scripts for Microsoft SQL Server (SSMS) are in `db/`:

1. `schema-sqlserver.sql` creates the tables.
2. `seed-data-sqlserver.sql` loads the demo data. Run it after the schema.
3. `useful-queries.sql` has demo queries with joins and grouping.

To point the app at another database, set `FIXFLOW_DB_URL`, `FIXFLOW_DB_USER` and `FIXFLOW_DB_PASSWORD`. For SQL Server you also need to add the `mssql-jdbc` dependency, create the tables with the SQL Server schema, and skip the automatic H2 initialisation.

> **Note:** the SQL Server scripts are written in T-SQL but have not been executed yet, according to the project test report.

## REST API

Log in first, then send `Authorization: Bearer <token>` with each request. Request and response bodies are JSON.

| Method | Path | Notes |
|---|---|---|
| GET | `/api/health` | No auth |
| POST | `/api/auth/register` | `fullName`, `username`, `email`, `password`, optional `role`. Returns 201 |
| POST | `/api/auth/login` | `username`, `password`. Returns a token |
| GET | `/api/auth/me` | Current user |
| GET | `/api/users`, `/api/users/{id}` | Users |
| POST | `/api/tickets` | `title`, `description`, `category`, `location`, `priority`. Returns 201 |
| GET | `/api/tickets`, `/api/tickets/{id}` | Filters: `q`, `status`, `category`, `priority` |
| PUT | `/api/tickets/{id}` | Edit title, description, category, location |
| POST | `/api/tickets/{id}/assign` | `{"technicianId": 2}` (admin) |
| POST | `/api/tickets/{id}/start`, `/resolve`, `/close`, `/cancel` | Status workflow |
| POST, GET | `/api/tickets/{id}/feedback` | Rating 1 to 5, comment |
| GET | `/api/notifications` | Notifications |
| GET | `/api/technicians` | Technicians |
| GET | `/api/reports/summary` | Summary report |

Errors use one shape: `{"status": <code>, "error": "..."}`, with `400` validation, `401` authentication, `403` forbidden, `404` not found and `409` conflict.

Example:

```bash
curl -X POST http://localhost:8080/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"username":"admin","password":"Password123!"}'
```

## Web pages

A simple server-rendered interface sits on top of the same services: `/login`, `/register`, `/dashboard`, `/tickets/new` and `/tickets/{id}`. Every field and button has a stable `id`, which keeps the pages easy to drive with Selenium.

## Testing

| Suite | What it covers | How to run |
|---|---|---|
| **JUnit 5** | 208 tests: services, validators, security, repositories, integration, regression and REST API | `mvn test` |
| **Postman** | 30 requests with 48 assertions across the API | Import `postman/FixFlow.postman_collection.json` and run it in order with the Collection Runner |
| **Selenium** | 12 valid and invalid UI test cases | `pip install selenium`, start the server, then `python selenium/fixflow_selenium_test.py http://localhost:8080` |

The test report dated 30 November 2026 records all of them passing: 250 of 250 (208 JUnit, 30 API, 12 UI).

## Documentation

- [API and database notes](docs/API-AND-DATABASE.md)
- [Testing documentation](docs/testing-documentation.md)
- [Test report](docs/reports/FixFlow-Test-Report.docx)
- [Jira tasks and video script](docs/reports/FixFlow-Jira-Tasks-and-Video-Script.docx)
- [Team contract, member 1](docs/team-contracts/member-1-contract.md)
- [Arabic guide](GUIDE-AR.md) and [original project overview](docs/PROJECT-OVERVIEW-OLD.md) (both describe the older desktop version)

## Team

| Name | Role |
|---|---|
| Mohamed Tharwat | _TODO: add role_ |
| Mariam Samy | _TODO: add role_ |
| Shahd Moaz | _TODO: add role_ |
| Salah Reda | _TODO: add role_ |

**Supervisor:** Dr. Mina S. Younan

_TODO: add contact or profile links for each member._

## Changelog and releases

- Full history: [CHANGELOG.md](CHANGELOG.md)
- Original JavaFX desktop version: [v1.0-desktop](https://github.com/mohammed-tharwat-ux/FixFlow/releases/tag/v1.0-desktop)

### Known limitations
- The web interface is intentionally simple, built for testing and demo, and is not a full dashboard like the v1 desktop UI.
- Some older documents still mention the desktop app or JDK 25. The `pom.xml` targets Java 17.

## License

_TODO: add a license, or remove this section._
