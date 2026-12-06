-- FixFlow database for Microsoft SQL Server (run in SSMS).
-- 4 tables: users, tickets, notifications, feedback.
IF DB_ID('FixFlow') IS NULL CREATE DATABASE FixFlow;
GO
USE FixFlow;
GO
IF OBJECT_ID('feedback') IS NOT NULL DROP TABLE feedback;
IF OBJECT_ID('notifications') IS NOT NULL DROP TABLE notifications;
IF OBJECT_ID('tickets') IS NOT NULL DROP TABLE tickets;
IF OBJECT_ID('users') IS NOT NULL DROP TABLE users;
GO
CREATE TABLE users (
    id            BIGINT IDENTITY(1,1) PRIMARY KEY,
    full_name     NVARCHAR(100) NOT NULL,
    username      NVARCHAR(50)  NOT NULL UNIQUE,
    email         NVARCHAR(120) NOT NULL UNIQUE,
    phone_number  NVARCHAR(30)  NULL,
    password_hash NVARCHAR(255) NOT NULL,
    role          NVARCHAR(20)  NOT NULL CHECK (role IN ('USER','TECHNICIAN','ADMIN')),
    status        NVARCHAR(20)  NOT NULL CHECK (status IN ('ACTIVE','INACTIVE')),
    created_at    DATETIME2     NOT NULL,
    updated_at    DATETIME2     NOT NULL
);
CREATE TABLE tickets (
    id               BIGINT IDENTITY(1,1) PRIMARY KEY,
    reporter_id      BIGINT         NOT NULL REFERENCES users(id),
    technician_id    BIGINT         NULL REFERENCES users(id),
    title            NVARCHAR(200)  NOT NULL,
    description      NVARCHAR(2000) NULL,
    category         NVARCHAR(20)   NOT NULL CHECK (category IN ('HARDWARE','SOFTWARE','NETWORK','ELECTRICAL','FACILITY','OTHER')),
    location         NVARCHAR(200)  NULL,
    priority         NVARCHAR(20)   NOT NULL CHECK (priority IN ('LOW','MEDIUM','HIGH','CRITICAL')),
    status           NVARCHAR(20)   NOT NULL CHECK (status IN ('OPEN','ASSIGNED','IN_PROGRESS','RESOLVED','CLOSED','CANCELLED')),
    created_at       DATETIME2      NOT NULL,
    updated_at       DATETIME2      NOT NULL,
    resolved_at      DATETIME2      NULL,
    closed_at        DATETIME2      NULL,
    resolution_notes NVARCHAR(2000) NULL
);
CREATE TABLE notifications (
    id           BIGINT IDENTITY(1,1) PRIMARY KEY,
    recipient_id BIGINT         NOT NULL REFERENCES users(id),
    ticket_id    BIGINT         NULL,
    title        NVARCHAR(200)  NOT NULL,
    message      NVARCHAR(1000) NULL,
    type         NVARCHAR(30)   NOT NULL,
    created_at   DATETIME2      NOT NULL,
    is_read      BIT            NOT NULL DEFAULT 0
);
CREATE TABLE feedback (
    id         BIGINT IDENTITY(1,1) PRIMARY KEY,
    ticket_id  BIGINT         NOT NULL UNIQUE REFERENCES tickets(id),
    user_id    BIGINT         NOT NULL REFERENCES users(id),
    rating     INT            NOT NULL CHECK (rating BETWEEN 1 AND 5),
    comment    NVARCHAR(1000) NULL,
    created_at DATETIME2      NOT NULL
);
GO
