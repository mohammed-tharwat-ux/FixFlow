-- FixFlow schema (H2 / standard SQL). Run automatically at server start.
CREATE TABLE IF NOT EXISTS users (
    id            BIGINT AUTO_INCREMENT PRIMARY KEY,
    full_name     VARCHAR(100) NOT NULL,
    username      VARCHAR(50)  NOT NULL UNIQUE,
    email         VARCHAR(120) NOT NULL UNIQUE,
    phone_number  VARCHAR(30),
    password_hash VARCHAR(255) NOT NULL,
    role          VARCHAR(20)  NOT NULL CHECK (role IN ('USER','TECHNICIAN','ADMIN')),
    status        VARCHAR(20)  NOT NULL CHECK (status IN ('ACTIVE','INACTIVE')),
    created_at    TIMESTAMP    NOT NULL,
    updated_at    TIMESTAMP    NOT NULL
);
CREATE TABLE IF NOT EXISTS tickets (
    id               BIGINT AUTO_INCREMENT PRIMARY KEY,
    reporter_id      BIGINT        NOT NULL,
    technician_id    BIGINT,
    title            VARCHAR(200)  NOT NULL,
    description      VARCHAR(2000),
    category         VARCHAR(20)   NOT NULL,
    location         VARCHAR(200),
    priority         VARCHAR(20)   NOT NULL,
    status           VARCHAR(20)   NOT NULL,
    created_at       TIMESTAMP     NOT NULL,
    updated_at       TIMESTAMP     NOT NULL,
    resolved_at      TIMESTAMP,
    closed_at        TIMESTAMP,
    resolution_notes VARCHAR(2000),
    FOREIGN KEY (reporter_id)   REFERENCES users(id),
    FOREIGN KEY (technician_id) REFERENCES users(id)
);
CREATE TABLE IF NOT EXISTS notifications (
    id           BIGINT AUTO_INCREMENT PRIMARY KEY,
    recipient_id BIGINT       NOT NULL,
    ticket_id    BIGINT,
    title        VARCHAR(200) NOT NULL,
    message      VARCHAR(1000),
    type         VARCHAR(30)  NOT NULL,
    created_at   TIMESTAMP    NOT NULL,
    is_read      BOOLEAN      NOT NULL DEFAULT FALSE,
    FOREIGN KEY (recipient_id) REFERENCES users(id)
);
CREATE TABLE IF NOT EXISTS feedback (
    id         BIGINT AUTO_INCREMENT PRIMARY KEY,
    ticket_id  BIGINT    NOT NULL UNIQUE,
    user_id    BIGINT    NOT NULL,
    rating     INT       NOT NULL CHECK (rating BETWEEN 1 AND 5),
    comment    VARCHAR(1000),
    created_at TIMESTAMP NOT NULL,
    FOREIGN KEY (ticket_id) REFERENCES tickets(id),
    FOREIGN KEY (user_id)   REFERENCES users(id)
);
