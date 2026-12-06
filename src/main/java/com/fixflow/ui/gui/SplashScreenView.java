package com.fixflow.ui.gui;

import javafx.geometry.Insets;
import javafx.geometry.Pos;
import javafx.scene.control.Button;
import javafx.scene.control.Label;
import javafx.scene.control.ScrollPane;
import javafx.scene.control.Separator;
import javafx.scene.image.ImageView;
import javafx.scene.layout.HBox;
import javafx.scene.layout.Priority;
import javafx.scene.layout.Region;
import javafx.scene.layout.VBox;

/**
 * Official DEPI Splash & Welcome Introduction Screen featuring the high-resolution FixFlow brand identity.
 */
public class SplashScreenView extends ScrollPane {

    public SplashScreenView(Runnable onGetStarted) {
        setFitToWidth(true);
        setFitToHeight(true);
        setStyle("-fx-background-color: transparent; -fx-background: transparent;");

        VBox root = new VBox(16);
        root.setAlignment(Pos.CENTER);
        root.setPadding(new Insets(20, 40, 24, 40));
        root.getStyleClass().add("splash-container");

        // Top Bar with Theme Toggle Button
        HBox topBar = new HBox();
        topBar.setAlignment(Pos.CENTER_RIGHT);
        topBar.setMaxWidth(800);
        Region spacer = new Region();
        HBox.setHgrow(spacer, Priority.ALWAYS);
        Button themeBtn = FixFlowThemeFx.createThemeToggleButton(() -> getScene());
        topBar.getChildren().addAll(spacer, themeBtn);

        // DEPI Initiative Header
        VBox depiHeader = new VBox(3);
        depiHeader.setAlignment(Pos.CENTER);

        Label depiTag = new Label("DIGITAL EGYPT PIONEERS INITIATIVE (DEPI)");
        depiTag.setStyle("-fx-text-fill: #0284c7; -fx-font-weight: bold; -fx-font-size: 13px; -fx-letter-spacing: 1px;");

        Label mcitLabel = new Label("Ministry of Communications & Information Technology (MCIT)");
        mcitLabel.getStyleClass().add("text-muted");
        mcitLabel.setStyle("-fx-font-size: 11px;");

        depiHeader.getChildren().addAll(depiTag, mcitLabel);

        // FixFlow Brand Hero Container
        VBox brandBox = new VBox(10);
        brandBox.setAlignment(Pos.CENTER);
        brandBox.getStyleClass().add("splash-box");
        brandBox.setPadding(new Insets(18, 30, 18, 30));
        brandBox.setMaxWidth(800);

        ImageView logoView = FixFlowThemeFx.createBrandLogoView(340, 130);
        if (logoView != null) {
            brandBox.getChildren().add(logoView);
        } else {
            Label logoLabel = new Label("FixFlow");
            logoLabel.setStyle("-fx-text-fill: #0284c7; -fx-font-size: 32px; -fx-font-weight: bold; -fx-letter-spacing: 2px;");
            Label subtitleLabel = new Label("Smart Maintenance & Incident Management System");
            subtitleLabel.getStyleClass().add("bold-value");
            subtitleLabel.setStyle("-fx-font-size: 15px;");
            brandBox.getChildren().addAll(logoLabel, subtitleLabel);
        }

        Label descLabel = new Label(
                "\"FixFlow is a smart maintenance and incident management system designed to organize maintenance " +
                "requests from reporting to resolution. It helps users submit incidents, administrators assign technicians, " +
                "technicians manage repairs, and the system monitor priorities, SLA performance, notifications, feedback, and reports.\""
        );
        descLabel.getStyleClass().add("text-muted");
        descLabel.setStyle("-fx-font-size: 12px; -fx-text-alignment: center;");
        descLabel.setWrapText(true);
        descLabel.setMaxWidth(720);

        brandBox.getChildren().addAll(new Separator(), descLabel);

        // Team & Supervision Cards
        HBox creditsBox = new HBox(20);
        creditsBox.setAlignment(Pos.CENTER);
        creditsBox.setMaxWidth(800);

        VBox supervBox = new VBox(4);
        supervBox.getStyleClass().add("splash-card");
        supervBox.setPadding(new Insets(12, 16, 12, 16));
        supervBox.setPrefWidth(390);

        Label supTitle = new Label("UNDER THE SUPERVISION OF");
        supTitle.setStyle("-fx-text-fill: #0284c7; -fx-font-size: 10px; -fx-font-weight: bold;");
        Label supName1 = new Label("Team Dr/ Hacker");
        supName1.getStyleClass().add("bold-value");
        Label supName2 = new Label("Dr / Mina S. Younan");
        supName2.setStyle("-fx-text-fill: #0284c7; -fx-font-weight: bold; -fx-font-size: 13px;");
        supervBox.getChildren().addAll(supTitle, supName1, supName2);

        VBox teamBox = new VBox(4);
        teamBox.getStyleClass().add("splash-card");
        teamBox.setPadding(new Insets(12, 16, 12, 16));
        teamBox.setPrefWidth(390);

        Label teamTitle = new Label("PRESENTED BY: TEAM DR/ HACKER");
        teamTitle.setStyle("-fx-text-fill: #0284c7; -fx-font-size: 10px; -fx-font-weight: bold;");
        Label teamMembers = new Label("Mohamed Tharwat  |  Mariam Samy  |  Shahd Moaz  |  Salah Reda");
        teamMembers.getStyleClass().add("bold-value");
        teamMembers.setStyle("-fx-font-size: 11px;");
        teamBox.getChildren().addAll(teamTitle, teamMembers);

        creditsBox.getChildren().addAll(supervBox, teamBox);

        // Software Testing Footnote
        Label testingNote = new Label(
                "Software Testing Foundation: Verified test suite covering Unit, Integration, Regression, " +
                "Validation, Security, Negative Scenarios, BVA, and Equivalence Partitioning (201 Tests, 100% Pass Rate)."
        );
        testingNote.getStyleClass().add("text-muted");
        testingNote.setStyle("-fx-font-size: 11px; -fx-font-style: italic; -fx-text-alignment: center;");
        testingNote.setWrapText(true);
        testingNote.setMaxWidth(740);

        // Action Button
        Button getStartedBtn = new Button("GET STARTED ->");
        getStartedBtn.getStyleClass().add("button-primary");
        getStartedBtn.setStyle("-fx-font-size: 13px; -fx-padding: 10px 32px; -fx-background-radius: 8px; -fx-cursor: hand;");
        getStartedBtn.setOnAction(e -> onGetStarted.run());

        root.getChildren().addAll(topBar, depiHeader, brandBox, creditsBox, testingNote, getStartedBtn);
        setContent(root);
    }
}
