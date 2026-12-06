USE FixFlow;
GO

BEGIN TRANSACTION;

BEGIN TRY
    INSERT INTO dbo.users (
        full_name, username, email, phone_number, password_hash, role, status, created_at, updated_at
    )
    VALUES
        ('mariam', 'mary', 'reporter01@test.local', '01000000001', 'hash_123', 'user', 'active', GETDATE(), GETDATE()),
        ('Test Technician', 'test_tech_01', 'tech01@test.local', '01000000002', 'hash_456', 'technician', 'active', GETDATE(), GETDATE());

    DECLARE @reporter_id INT = (SELECT TOP 1 id FROM dbo.users WHERE username = 'mary');
    DECLARE @tech_id     INT = (SELECT TOP 1 id FROM dbo.users WHERE username = 'test_tech_01');

    INSERT INTO dbo.tickets (
        reporter_id, technician_id, title, description, category, location, priority, status, created_at, updated_at
    )
    VALUES (
        @reporter_id,
        @tech_id,
        'AC issue in Lab 2',
        'Air conditioner has not been cooling since morning',
        'FACILITY',
        'Building A - Lab 2',
        'HIGH',
        'OPEN',
        GETDATE(),
        GETDATE()
    );

    DECLARE @ticket_id INT = SCOPE_IDENTITY();

    INSERT INTO dbo.feedback (
        ticket_id, user_id, rating, comment, created_at
    )
    VALUES (
        @ticket_id,
        @reporter_id,
        5,
        'Handled quickly and effectively',
        GETDATE()
    );

    INSERT INTO dbo.notifications (
        recipient_id, title, message, type, created_at, is_read
    )
    VALUES (
        @reporter_id,
        'Ticket status updated',
        'A technician has been assigned to your ticket',
        'ticket_update',
        GETDATE(),
        0
    );

    SELECT
        t.id AS ticket_id,
        t.title,
        t.status,
        rep.username AS reporter_username,
        tech.username AS technician_username,
        f.rating,
        f.comment AS feedback_comment,
        n.title AS notification_title
    FROM dbo.tickets t
    INNER JOIN dbo.users rep
        ON t.reporter_id = rep.id
    LEFT JOIN dbo.users tech
        ON t.technician_id = tech.id
    LEFT JOIN dbo.feedback f
        ON f.ticket_id = t.id
    LEFT JOIN dbo.notifications n
        ON n.recipient_id = rep.id
    WHERE t.id = @ticket_id;

    PRINT 'Basic insert and JOIN test succeeded with no errors.';
END TRY
BEGIN CATCH
    PRINT 'Error occurred during basic test:';
    PRINT ERROR_MESSAGE();
END CATCH;

-- Negative test: attempt inserting a ticket with a non-existent reporter_id
BEGIN TRY
    INSERT INTO dbo.tickets (
        reporter_id, technician_id, title, description, category, location, priority, status, created_at, updated_at
    )
    VALUES (
        999999, NULL, 'Invalid ticket', 'FK negative test', 'OTHER', 'Lab 1', 'LOW', 'OPEN', GETDATE(), GETDATE()
    );

    PRINT 'Warning: Inserted with a non-existent user ID! Check Foreign Key on reporter_id.';
END TRY
BEGIN CATCH
    PRINT 'Success: Blocked non-existent reporter_id due to Foreign Key constraint:';
    PRINT ERROR_MESSAGE();
END CATCH;

ROLLBACK TRANSACTION;
PRINT 'ROLLBACK completed — no test data was saved to the database.';
GO