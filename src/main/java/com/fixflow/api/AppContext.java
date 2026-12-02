package com.fixflow.api;

import com.fixflow.data.DemoDataLoader;
import com.fixflow.repository.*;
import com.fixflow.repository.jdbc.*;
import com.fixflow.security.*;
import com.fixflow.service.*;
import com.fixflow.validation.*;

/** Wires the existing FixFlow services to the SQL (JDBC) repositories. */
public class AppContext {
    public final UserService userService;
    public final AuthenticationService authService;
    public final TicketService ticketService;
    public final AssignmentService assignmentService;
    public final FeedbackService feedbackService;
    public final NotificationService notificationService;
    public final ReportService reportService;

    public AppContext() {
        Db.init();
        UserRepository users = new JdbcUserRepository();
        TicketRepository tickets = new JdbcTicketRepository(users);
        NotificationRepository notes = new JdbcNotificationRepository();
        FeedbackRepository feedback = new JdbcFeedbackRepository();
        PasswordHasher hasher = new PBKDF2PasswordHasher();
        UserValidator uv = new UserValidator();
        TicketValidator tv = new TicketValidator();
        userService = new UserService(users, uv, hasher);
        authService = new AuthenticationService(users, hasher, uv);
        notificationService = new NotificationService(notes);
        PriorityService ps = new PriorityService();
        SLAService sla = new SLAService();
        ticketService = new TicketService(tickets, users, tv, notificationService, ps);
        assignmentService = new AssignmentService(tickets, users, notificationService);
        feedbackService = new FeedbackService(feedback, tickets);
        reportService = new ReportService(tickets, sla);
        if (userService.listUsers().isEmpty()) DemoDataLoader.loadDemoData(userService, ticketService, assignmentService, sla);
    }
}
