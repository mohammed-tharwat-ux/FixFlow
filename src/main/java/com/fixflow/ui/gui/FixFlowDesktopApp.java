package com.fixflow.ui.gui;

import com.fixflow.data.SharedServiceRegistry;
import com.fixflow.model.User;
import com.fixflow.qa.TestingCenterService;
import com.fixflow.service.AssignmentService;
import com.fixflow.service.AuthenticationService;
import com.fixflow.service.FeedbackService;
import com.fixflow.service.NotificationService;
import com.fixflow.service.PriorityService;
import com.fixflow.service.ReportService;
import com.fixflow.service.SLAService;
import com.fixflow.service.TicketService;
import com.fixflow.service.UserService;
import javafx.application.Application;
import javafx.scene.Scene;
import javafx.scene.layout.StackPane;
import javafx.stage.Stage;

import java.util.Objects;

/**
 * Main JavaFX Desktop Application Launcher for FixFlow.
 */
public class FixFlowDesktopApp extends Application {

    private UserService userService;
    private AuthenticationService authService;
    private TicketService ticketService;
    private AssignmentService assignmentService;
    private PriorityService priorityService;
    private SLAService slaService;
    private NotificationService notificationService;
    private FeedbackService feedbackService;
    private ReportService reportService;
    private TestingCenterService testingCenterService;

    private Stage primaryStage;
    private StackPane rootPane;
    private Scene mainScene;

    /**
     * Initialises all services by wiring them from the shared singleton registry.
     * Data is seeded exactly once — both the Desktop GUI and the Web App will
     * always see the same records (Single Source of Truth).
     */
    @Override
    public void init() {
        SharedServiceRegistry reg = SharedServiceRegistry.getInstance();
        this.userService         = reg.getUserService();
        this.authService         = reg.getAuthService();
        this.notificationService = reg.getNotificationService();
        this.priorityService     = reg.getPriorityService();
        this.slaService          = reg.getSlaService();
        this.ticketService       = reg.getTicketService();
        this.assignmentService   = reg.getAssignmentService();
        this.feedbackService     = reg.getFeedbackService();
        this.reportService       = reg.getReportService();
        this.testingCenterService = reg.getTestingCenterService();
    }

    @Override
    public void start(Stage stage) {
        this.primaryStage = stage;
        this.primaryStage.setTitle("FixFlow — Smart Maintenance & Incident Management System");
        this.primaryStage.setMinWidth(1000);
        this.primaryStage.setMinHeight(700);

        // Set Application Window Icon (Title Bar & Taskbar)
        javafx.scene.image.Image appIcon = FixFlowThemeFx.getBrandLogoImage();
        if (appIcon != null && !appIcon.isError()) {
            this.primaryStage.getIcons().add(appIcon);
        }

        rootPane = new StackPane();
        mainScene = new Scene(rootPane, 1200, 800);
        FixFlowThemeFx.applyTheme(mainScene);

        // Attach stylesheet
        try {
            String css = Objects.requireNonNull(getClass().getResource("styles.css")).toExternalForm();
            mainScene.getStylesheets().add(css);
        } catch (Exception e) {
            System.err.println("Warning: Could not load styles.css directly: " + e.getMessage());
        }

        primaryStage.setScene(mainScene);
        showSplashScreen();
        primaryStage.show();
    }

    public void showSplashScreen() {
        SplashScreenView splash = new SplashScreenView(this::showAuthScreen);
        rootPane.getChildren().setAll(splash);
        FixFlowThemeFx.applyTheme(mainScene);
    }

    public void showAuthScreen() {
        AuthView authView = new AuthView(authService, userService, this::showMainAppShell);
        rootPane.getChildren().setAll(authView);
        FixFlowThemeFx.applyTheme(mainScene);
    }

    public void showMainAppShell(User authenticatedUser) {
        MainShellView shell = new MainShellView(
                userService, authService, ticketService, assignmentService,
                priorityService, slaService, notificationService, feedbackService,
                reportService, testingCenterService, authenticatedUser,
                this::showAuthScreen
        );
        rootPane.getChildren().setAll(shell);
        FixFlowThemeFx.applyTheme(mainScene);
    }

    public static void main(String[] args) {
        launch(args);
    }
}
