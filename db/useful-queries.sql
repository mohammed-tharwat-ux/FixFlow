-- Demo queries for SSMS / H2 console
SELECT * FROM users;
SELECT id, title, category, priority, status, reporter_id, technician_id FROM tickets;
-- tickets with reporter and technician names
SELECT t.id, t.title, t.status, r.username AS reporter, tech.username AS technician
FROM tickets t JOIN users r ON r.id = t.reporter_id LEFT JOIN users tech ON tech.id = t.technician_id;
-- tickets per status
SELECT status, COUNT(*) AS total FROM tickets GROUP BY status;
-- average rating per technician
SELECT tech.username, AVG(f.rating) AS avg_rating FROM feedback f JOIN tickets t ON t.id = f.ticket_id JOIN users tech ON tech.id = t.technician_id GROUP BY tech.username;
