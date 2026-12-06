package com.fixflow.ui.gui;

import com.fixflow.data.DemoDataLoader;
import com.fixflow.exception.AuthenticationException;
import com.fixflow.exception.UserAlreadyExistsException;
import com.fixflow.exception.ValidationException;
import com.fixflow.model.Role;
import com.fixflow.model.User;
import com.fixflow.service.AuthenticationService;
import com.fixflow.service.UserService;
import com.fixflow.validation.ValidationUtils;
import javafx.geometry.Insets;
import javafx.geometry.Pos;
import javafx.scene.Node;
import javafx.scene.control.Button;
import javafx.scene.control.Hyperlink;
import javafx.scene.control.Label;
import javafx.scene.control.PasswordField;
import javafx.scene.control.ScrollPane;
import javafx.scene.control.Separator;
import javafx.scene.control.TextField;
import javafx.scene.image.ImageView;
import javafx.scene.layout.BorderPane;
import javafx.scene.layout.HBox;
import javafx.scene.layout.Priority;
import javafx.scene.layout.Region;
import javafx.scene.layout.StackPane;
import javafx.scene.layout.VBox;

import java.util.function.Consumer;

/**
 * Graphical Authentication, Registration, and Password Reset view for FixFlow Desktop Application.
 * Built with BorderPane layout and ScrollPane center to ensure all form controls and buttons are fully clickable and accessible on any screen size.
 */
public class AuthView extends BorderPane {

    private final AuthenticationService authService;
    private final UserService userService;
    private final Consumer<User> onLoginSuccess;

    private final StackPane cardContainer = new StackPane();
    private VBox loginCard;
    private VBox registerCard;
    private VBox forgotPasswordCard;

    private TextField loginUserField;
    private Label loginSuccessLabel;

    public AuthView(AuthenticationService authService,
                    UserService userService,
                    Consumer<User> onLoginSuccess) {
        this.authService = authService;
        this.userService = userService;
        this.onLoginSuccess = onLoginSuccess;

        getStyleClass().add("auth-container");

        // Top right theme toggle bar strictly positioned in the top area without overlaying center
        HBox topBar = new HBox();
        topBar.setAlignment(Pos.CENTER_RIGHT);
        topBar.setPadding(new Insets(16, 24, 8, 24));
        topBar.setPickOnBounds(false);

        Button themeBtn = FixFlowThemeFx.createThemeToggleButton(() -> getScene());
        topBar.getChildren().add(themeBtn);

        this.loginCard = buildLoginCard();
        this.registerCard = buildRegisterCard();
        this.forgotPasswordCard = buildForgotPasswordCard();

        cardContainer.setAlignment(Pos.CENTER);
        cardContainer.setPadding(new Insets(10, 20, 24, 20));
        cardContainer.getChildren().add(loginCard);

        ScrollPane scrollPane = new ScrollPane(cardContainer);
        scrollPane.setFitToWidth(true);
        scrollPane.setFitToHeight(true);
        scrollPane.setStyle("-fx-background-color: transparent; -fx-background: transparent;");

        setTop(topBar);
        setCenter(scrollPane);
    }

    private void switchCard(Node card) {
        cardContainer.getChildren().clear();
        cardContainer.getChildren().add(card);
    }

    private VBox buildLoginCard() {
        VBox card = new VBox(12);
        card.setAlignment(Pos.CENTER);
        card.getStyleClass().add("card");
        card.setMaxWidth(430);

        ImageView logoView = FixFlowThemeFx.createBrandLogoView(200, 70);
        if (logoView != null) {
            card.getChildren().add(logoView);
        } else {
            Label brandTitle = new Label("FixFlow");
            brandTitle.getStyleClass().add("text-header-1");
            brandTitle.setStyle("-fx-text-fill: #0284c7; -fx-font-weight: 800;");
            card.getChildren().add(brandTitle);
        }

        Label subTitle = new Label("Sign in to your maintenance portal account");
        subTitle.getStyleClass().add("text-muted");
        card.getChildren().add(subTitle);

        loginSuccessLabel = new Label();
        loginSuccessLabel.getStyleClass().add("success-label");
        loginSuccessLabel.setWrapText(true);
        loginSuccessLabel.setVisible(false);

        Label errorLabel = new Label();
        errorLabel.getStyleClass().add("error-label");
        errorLabel.setWrapText(true);
        errorLabel.setVisible(false);

        VBox formBox = new VBox(10);
        formBox.setAlignment(Pos.CENTER_LEFT);

        Label userLbl = new Label("Username");
        userLbl.getStyleClass().add("form-label");
        loginUserField = new TextField();
        loginUserField.setPromptText("e.g. admin, tech_bob, john_user");

        HBox passHeader = new HBox(8);
        passHeader.setAlignment(Pos.CENTER_LEFT);
        Label passLbl = new Label("Password");
        passLbl.getStyleClass().add("form-label");
        Region pSpacer = new Region();
        HBox.setHgrow(pSpacer, Priority.ALWAYS);

        // Forgot Password Link
        Hyperlink forgotLink = new Hyperlink("Forgot Password?");
        forgotLink.setStyle("-fx-font-size: 11px; -fx-text-fill: #0284c7; -fx-font-weight: bold; -fx-cursor: hand;");
        forgotLink.setOnAction(e -> {
            errorLabel.setVisible(false);
            loginSuccessLabel.setVisible(false);
            switchCard(forgotPasswordCard);
        });
        passHeader.getChildren().addAll(passLbl, pSpacer, forgotLink);

        PasswordField passField = new PasswordField();
        passField.setPromptText("Enter your password");

        Button loginBtn = new Button("SIGN IN");
        loginBtn.getStyleClass().add("button-primary");
        loginBtn.setMaxWidth(Double.MAX_VALUE);
        loginBtn.setOnAction(e -> {
            errorLabel.setVisible(false);
            loginSuccessLabel.setVisible(false);
            try {
                User user = authService.login(loginUserField.getText(), passField.getText());
                onLoginSuccess.accept(user);
            } catch (AuthenticationException | ValidationException ex) {
                errorLabel.setText(ex.getMessage());
                errorLabel.setVisible(true);
            } catch (Exception ex) {
                errorLabel.setText("Login error: " + ex.getMessage());
                errorLabel.setVisible(true);
            }
        });

        // Keyboard Enter triggers
        loginUserField.setOnAction(e -> passField.requestFocus());
        passField.setOnAction(e -> loginBtn.fire());

        formBox.getChildren().addAll(userLbl, loginUserField, passHeader, passField, loginBtn);

        // Quick Demo Fill Shortcuts
        VBox demoBox = new VBox(6);
        demoBox.setAlignment(Pos.CENTER_LEFT);
        Label quickLbl = new Label("Quick Demo Credentials:");
        quickLbl.setStyle("-fx-font-size: 11px; -fx-text-fill: #64748b; -fx-font-weight: bold;");

        HBox demoButtons = new HBox(8);
        demoButtons.setAlignment(Pos.CENTER_LEFT);
        Button adminBtn = new Button("Admin");
        adminBtn.setStyle("-fx-font-size: 11px; -fx-padding: 4px 8px; -fx-background-color: #e0f2fe; -fx-text-fill: #0369a1; -fx-font-weight: bold; -fx-cursor: hand;");
        adminBtn.setOnAction(e -> {
            loginUserField.setText("admin");
            passField.setText(DemoDataLoader.DEFAULT_PASSWORD);
            errorLabel.setVisible(false);
        });

        Button techBtn = new Button("Tech (Bob)");
        techBtn.setStyle("-fx-font-size: 11px; -fx-padding: 4px 8px; -fx-background-color: #fef3c7; -fx-text-fill: #b45309; -fx-font-weight: bold; -fx-cursor: hand;");
        techBtn.setOnAction(e -> {
            loginUserField.setText("tech_bob");
            passField.setText(DemoDataLoader.DEFAULT_PASSWORD);
            errorLabel.setVisible(false);
        });

        Button userBtn = new Button("User (John)");
        userBtn.setStyle("-fx-font-size: 11px; -fx-padding: 4px 8px; -fx-background-color: #d1fae5; -fx-text-fill: #047857; -fx-font-weight: bold; -fx-cursor: hand;");
        userBtn.setOnAction(e -> {
            loginUserField.setText("john_user");
            passField.setText(DemoDataLoader.DEFAULT_PASSWORD);
            errorLabel.setVisible(false);
        });

        demoButtons.getChildren().addAll(adminBtn, techBtn, userBtn);
        demoBox.getChildren().addAll(quickLbl, demoButtons);

        HBox linkBox = new HBox();
        linkBox.setAlignment(Pos.CENTER);
        Hyperlink regLink = new Hyperlink("Don't have an account? Register new user");
        regLink.setStyle("-fx-cursor: hand;");
        regLink.setOnAction(e -> {
            errorLabel.setVisible(false);
            loginSuccessLabel.setVisible(false);
            switchCard(registerCard);
        });
        linkBox.getChildren().add(regLink);

        card.getChildren().addAll(
                loginSuccessLabel,
                errorLabel,
                formBox,
                new Separator(),
                demoBox,
                linkBox
        );
        return card;
    }

    private VBox buildRegisterCard() {
        VBox card = new VBox(11);
        card.setAlignment(Pos.CENTER_LEFT);
        card.getStyleClass().add("card");
        card.setMaxWidth(460);

        Label brandTitle = new Label("Create Account");
        brandTitle.getStyleClass().add("text-header-2");
        brandTitle.setStyle("-fx-text-fill: #0284c7; -fx-font-weight: 800;");

        Label subTitle = new Label("Join FixFlow Maintenance Management System");
        subTitle.getStyleClass().add("text-muted");

        Label errorLabel = new Label();
        errorLabel.getStyleClass().add("error-label");
        errorLabel.setWrapText(true);
        errorLabel.setVisible(false);

        Label nameLbl = new Label("Full Name *");
        nameLbl.getStyleClass().add("form-label");
        TextField nameField = new TextField();
        nameField.setPromptText("2 - 50 characters");

        Label userLbl = new Label("Username *");
        userLbl.getStyleClass().add("form-label");
        TextField userField = new TextField();
        userField.setPromptText("3 - 20 characters (alphanumeric)");

        Label emailLbl = new Label("Email Address *");
        emailLbl.getStyleClass().add("form-label");
        TextField emailField = new TextField();
        emailField.setPromptText("valid.email@example.com");

        // Phone Number Input Field with Validation
        Label phoneLbl = new Label("Phone Number *");
        phoneLbl.getStyleClass().add("form-label");
        TextField phoneField = new TextField();
        phoneField.setPromptText("e.g. +1 555-0199 or 01012345678");

        Label passLbl = new Label("Password *");
        passLbl.getStyleClass().add("form-label");
        PasswordField passField = new PasswordField();
        passField.setPromptText("8 - 64 characters (upper, lower, digit, special)");

        Label confirmLbl = new Label("Confirm Password *");
        confirmLbl.getStyleClass().add("form-label");
        PasswordField confirmField = new PasswordField();
        confirmField.setPromptText("Re-type your password");

        Button regBtn = new Button("CREATE ACCOUNT");
        regBtn.getStyleClass().add("button-primary");
        regBtn.setMaxWidth(Double.MAX_VALUE);
        regBtn.setOnAction(e -> {
            errorLabel.setVisible(false);
            if (!passField.getText().equals(confirmField.getText())) {
                errorLabel.setText("Passwords do not match.");
                errorLabel.setVisible(true);
                return;
            }
            if (ValidationUtils.isNullOrBlank(phoneField.getText())) {
                errorLabel.setText("Phone number is required.");
                errorLabel.setVisible(true);
                return;
            }
            try {
                User registered = userService.registerUser(
                        nameField.getText(),
                        userField.getText(),
                        emailField.getText(),
                        phoneField.getText(),
                        passField.getText(),
                        Role.USER
                );
                onLoginSuccess.accept(registered);
            } catch (ValidationException | UserAlreadyExistsException ex) {
                errorLabel.setText(ex.getMessage());
                errorLabel.setVisible(true);
            } catch (Exception ex) {
                errorLabel.setText("Registration error: " + ex.getMessage());
                errorLabel.setVisible(true);
            }
        });

        // Enter key flow
        nameField.setOnAction(e -> userField.requestFocus());
        userField.setOnAction(e -> emailField.requestFocus());
        emailField.setOnAction(e -> phoneField.requestFocus());
        phoneField.setOnAction(e -> passField.requestFocus());
        passField.setOnAction(e -> confirmField.requestFocus());
        confirmField.setOnAction(e -> regBtn.fire());

        HBox linkBox = new HBox();
        linkBox.setAlignment(Pos.CENTER);
        Hyperlink loginLink = new Hyperlink("Already have an account? Sign in");
        loginLink.setStyle("-fx-cursor: hand;");
        loginLink.setOnAction(e -> {
            errorLabel.setVisible(false);
            switchCard(loginCard);
        });
        linkBox.getChildren().add(loginLink);

        card.getChildren().addAll(
                brandTitle, subTitle, errorLabel,
                nameLbl, nameField,
                userLbl, userField,
                emailLbl, emailField,
                phoneLbl, phoneField,
                passLbl, passField,
                confirmLbl, confirmField,
                regBtn,
                linkBox
        );
        return card;
    }

    private VBox buildForgotPasswordCard() {
        VBox card = new VBox(12);
        card.setAlignment(Pos.CENTER_LEFT);
        card.getStyleClass().add("card");
        card.setMaxWidth(440);

        Label brandTitle = new Label("Reset Account Password");
        brandTitle.getStyleClass().add("text-header-2");
        brandTitle.setStyle("-fx-text-fill: #0284c7; -fx-font-weight: 800;");

        Label subTitle = new Label("Enter your registered username or email to create a new password");
        subTitle.getStyleClass().add("text-muted");

        Label errorLabel = new Label();
        errorLabel.getStyleClass().add("error-label");
        errorLabel.setWrapText(true);
        errorLabel.setVisible(false);

        Label userOrEmailLbl = new Label("Username or Registered Email *");
        userOrEmailLbl.getStyleClass().add("form-label");
        TextField userOrEmailField = new TextField();
        userOrEmailField.setPromptText("e.g. admin or user@fixflow.com");

        Label newPassLbl = new Label("New Password *");
        newPassLbl.getStyleClass().add("form-label");
        PasswordField newPassField = new PasswordField();
        newPassField.setPromptText("8 - 64 characters (upper, lower, digit, special)");

        Label confirmPassLbl = new Label("Confirm New Password *");
        confirmPassLbl.getStyleClass().add("form-label");
        PasswordField confirmPassField = new PasswordField();
        confirmPassField.setPromptText("Re-type your new password");

        Button resetBtn = new Button("RESET PASSWORD");
        resetBtn.getStyleClass().add("button-primary");
        resetBtn.setMaxWidth(Double.MAX_VALUE);
        resetBtn.setOnAction(e -> {
            errorLabel.setVisible(false);
            if (ValidationUtils.isNullOrBlank(userOrEmailField.getText())) {
                errorLabel.setText("Please enter your username or registered email.");
                errorLabel.setVisible(true);
                return;
            }
            if (!newPassField.getText().equals(confirmPassField.getText())) {
                errorLabel.setText("Passwords do not match.");
                errorLabel.setVisible(true);
                return;
            }
            try {
                User updated = userService.resetPassword(userOrEmailField.getText(), newPassField.getText());
                // Successfully reset password: prefill username in login and return to sign in
                loginUserField.setText(updated.getUsername());
                loginSuccessLabel.setText("Password reset successfully for " + updated.getUsername() + "! Please sign in with your new password.");
                loginSuccessLabel.setVisible(true);
                switchCard(loginCard);
            } catch (Exception ex) {
                errorLabel.setText("Reset Failed: " + ex.getMessage());
                errorLabel.setVisible(true);
            }
        });

        // Enter key flow
        userOrEmailField.setOnAction(e -> newPassField.requestFocus());
        newPassField.setOnAction(e -> confirmPassField.requestFocus());
        confirmPassField.setOnAction(e -> resetBtn.fire());

        HBox backBox = new HBox();
        backBox.setAlignment(Pos.CENTER);
        Hyperlink backToLoginLink = new Hyperlink("<- Back to Sign In");
        backToLoginLink.setStyle("-fx-cursor: hand;");
        backToLoginLink.setOnAction(e -> {
            errorLabel.setVisible(false);
            switchCard(loginCard);
        });
        backBox.getChildren().add(backToLoginLink);

        card.getChildren().addAll(
                brandTitle, subTitle, errorLabel,
                userOrEmailLbl, userOrEmailField,
                newPassLbl, newPassField,
                confirmPassLbl, confirmPassField,
                resetBtn,
                backBox
        );
        return card;
    }
}
