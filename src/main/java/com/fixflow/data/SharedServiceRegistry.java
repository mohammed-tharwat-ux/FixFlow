package com.fixflow.data;

import com.fixflow.qa.TestingCenterService;
import com.fixflow.repository.FeedbackRepository;
import com.fixflow.repository.InMemoryFeedbackRepository;
import com.fixflow.repository.InMemoryNotificationRepository;
import com.fixflow.repository.InMemoryTicketRepository;
import com.fixflow.repository.InMemoryUserRepository;
import com.fixflow.repository.NotificationRepository;
import com.fixflow.repository.TicketRepository;
import com.fixflow.repository.UserRepository;
import com.fixflow.security.PBKDF2PasswordHasher;
import com.fixflow.security.PasswordHasher;
import com.fixflow.service.AssignmentService;
import com.fixflow.service.AuthenticationService;
import com.fixflow.service.FeedbackService;
import com.fixflow.service.NotificationService;
import com.fixflow.service.PriorityService;
import com.fixflow.service.ReportService;
import com.fixflow.service.SLAService;
import com.fixflow.service.TicketService;
import com.fixflow.service.UserService;
import com.fixflow.validation.TicketValidator;
import com.fixflow.validation.UserValidator;

/**
 * Singleton registry that holds ONE shared set of repositories and services.
 * Both the Desktop GUI and the Web App reference this singleton so they always
 * read and write the exact same in-memory data — the Single Source of Truth.
 *
 * <p>Thread-safe: getInstance() is synchronized; all underlying repositories
 * already use ConcurrentHashMap.</p>
 */
public final class SharedServiceRegistry {

    // -------------------------------------------------------------------------
    // Singleton
    // -------------------------------------------------------------------------

    private static volatile SharedServiceRegistry instance;

    /** Returns the single shared instance, creating and seeding it on first call. */
    public static SharedServiceRegistry getInstance() {
        if (instance == null) {
            synchronized (SharedServiceRegistry.class) {
                if (instance == null) {
                    instance = new SharedServiceRegistry();
                }
            }
        }
        return instance;
    }

    // -------------------------------------------------------------------------
    // Services
    // -------------------------------------------------------------------------

    private final UserService userService;
    private final AuthenticationService authService;
    private final TicketService ticketService;
    private final AssignmentService assignmentService;
    private final PriorityService priorityService;
    private final SLAService slaService;
    private final NotificationService notificationService;
    private final FeedbackService feedbackService;
    private final ReportService reportService;
    private final TestingCenterService testingCenterService;

    // -------------------------------------------------------------------------
    // Constructor — private, called once
    // -------------------------------------------------------------------------

    private SharedServiceRegistry() {
        // Repositories
        UserRepository userRepository             = new InMemoryUserRepository();
        TicketRepository ticketRepository         = new InMemoryTicketRepository();
        NotificationRepository notifRepository    = new InMemoryNotificationRepository();
        FeedbackRepository feedbackRepository     = new InMemoryFeedbackRepository();

        // Infrastructure
        PasswordHasher passwordHasher = new PBKDF2PasswordHasher();
        UserValidator  userValidator  = new UserValidator();
        TicketValidator ticketValidator = new TicketValidator();

        // Services (construction order respects dependencies)
        this.userService          = new UserService(userRepository, userValidator, passwordHasher);
        this.authService          = new AuthenticationService(userRepository, passwordHasher, userValidator);
        this.notificationService  = new NotificationService(notifRepository);
        this.priorityService      = new PriorityService();
        this.slaService           = new SLAService();
        this.ticketService        = new TicketService(ticketRepository, userRepository, ticketValidator,
                                                      notificationService, priorityService);
        this.assignmentService    = new AssignmentService(ticketRepository, userRepository, notificationService);
        this.feedbackService      = new FeedbackService(feedbackRepository, ticketRepository);
        this.reportService        = new ReportService(ticketRepository, slaService);
        this.testingCenterService = new TestingCenterService();

        // Seed demo data exactly once
        DemoDataLoader.loadDemoData(userService, ticketService, assignmentService, slaService);
    }

    // -------------------------------------------------------------------------
    // Getters
    // -------------------------------------------------------------------------

    public UserService getUserService()                 { return userService; }
    public AuthenticationService getAuthService()       { return authService; }
    public TicketService getTicketService()             { return ticketService; }
    public AssignmentService getAssignmentService()     { return assignmentService; }
    public PriorityService getPriorityService()         { return priorityService; }
    public SLAService getSlaService()                   { return slaService; }
    public NotificationService getNotificationService() { return notificationService; }
    public FeedbackService getFeedbackService()         { return feedbackService; }
    public ReportService getReportService()             { return reportService; }
    public TestingCenterService getTestingCenterService() { return testingCenterService; }
}
