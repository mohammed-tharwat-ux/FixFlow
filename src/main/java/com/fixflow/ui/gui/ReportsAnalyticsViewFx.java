package com.fixflow.ui.gui;

import com.fixflow.model.Category;
import com.fixflow.model.SystemSummaryReport;
import com.fixflow.service.ReportService;
import javafx.collections.FXCollections;
import javafx.collections.ObservableList;
import javafx.geometry.Insets;
import javafx.geometry.Pos;
import javafx.scene.chart.BarChart;
import javafx.scene.chart.CategoryAxis;
import javafx.scene.chart.NumberAxis;
import javafx.scene.chart.PieChart;
import javafx.scene.chart.XYChart;
import javafx.scene.control.Label;
import javafx.scene.control.ScrollPane;
import javafx.scene.layout.FlowPane;
import javafx.scene.layout.HBox;
import javafx.scene.layout.VBox;

import java.util.Map;

/**
 * Executive Analytics & Reports View featuring JavaFX PieCharts and BarCharts.
 */
public class ReportsAnalyticsViewFx extends ScrollPane {

    private final ReportService reportService;

    public ReportsAnalyticsViewFx(ReportService reportService) {
        this.reportService = reportService;

        setFitToWidth(true);
        VBox root = new VBox(20);
        root.setPadding(new Insets(24, 32, 32, 32));

        Label titleLbl = new Label("Executive Analytics & Operational Reports");
        titleLbl.getStyleClass().add("text-header-1");

        Label subLbl = new Label("Real-time aggregated metrics, SLA compliance performance, and incident category distributions");
        subLbl.getStyleClass().add("text-muted");

        root.getChildren().addAll(titleLbl, subLbl);

        SystemSummaryReport report = reportService.generateSummaryReport();

        String avgResText = String.format("%.2f hrs", report.averageResolutionTimeHours());
        String resNote = ("0.00 hrs".equals(avgResText) || report.averageResolutionTimeHours() == 0.0)
                ? "Based on sample/seed data resolution timestamps"
                : null;

        // Stat Cards
        FlowPane statPane = new FlowPane(16, 16);
        statPane.getChildren().addAll(
                FixFlowThemeFx.createStatCard("Total Volume", String.valueOf(report.totalTickets()), "📊"),
                FixFlowThemeFx.createStatCard("SLA Compliance", String.format("%.2f%%", report.slaComplianceRatePercentage()), "🛡️"),
                FixFlowThemeFx.createStatCard("Avg Resolution", avgResText, "⏱️", resNote),
                FixFlowThemeFx.createStatCard("Total SLA Violations", String.valueOf(report.slaViolations()), "⚠️")
        );
        root.getChildren().add(statPane);

        // Visual Charts Container
        HBox chartsBox1 = new HBox(24);
        chartsBox1.setAlignment(Pos.CENTER);

        // Chart 1: Status Distribution
        VBox card1 = new VBox(12);
        card1.getStyleClass().add("card");
        card1.setPrefWidth(480);
        Label c1Title = new Label("Incidents by Status");
        c1Title.getStyleClass().add("text-header-2");

        ObservableList<PieChart.Data> statusData = FXCollections.observableArrayList(
                new PieChart.Data("OPEN (" + report.openTickets() + ")", report.openTickets()),
                new PieChart.Data("ASSIGNED (" + report.assignedTickets() + ")", report.assignedTickets()),
                new PieChart.Data("IN PROGRESS (" + report.inProgressTickets() + ")", report.inProgressTickets()),
                new PieChart.Data("RESOLVED (" + report.resolvedTickets() + ")", report.resolvedTickets()),
                new PieChart.Data("CLOSED (" + report.closedTickets() + ")", report.closedTickets())
        );
        PieChart statusChart = new PieChart(statusData);
        statusChart.setPrefHeight(270);
        statusChart.setLegendVisible(true);
        statusChart.setLabelsVisible(true);

        // High-contrast Legend and Breakdown Pills for Statuses
        FlowPane statusLegendPane = new FlowPane(10, 8);
        statusLegendPane.setAlignment(Pos.CENTER);
        statusLegendPane.setPadding(new Insets(6, 0, 0, 0));
        statusLegendPane.getChildren().addAll(
                createChartLegendPill("● OPEN", String.valueOf(report.openTickets()), "#0284c7"),
                createChartLegendPill("● ASSIGNED", String.valueOf(report.assignedTickets()), "#0284c7"),
                createChartLegendPill("● IN PROGRESS", String.valueOf(report.inProgressTickets()), "#b45309"),
                createChartLegendPill("● RESOLVED", String.valueOf(report.resolvedTickets()), "#059669"),
                createChartLegendPill("● CLOSED", String.valueOf(report.closedTickets()), "#475569")
        );

        card1.getChildren().addAll(c1Title, statusChart, statusLegendPane);

        // Chart 2: Category Distribution
        VBox card2 = new VBox(12);
        card2.getStyleClass().add("card");
        card2.setPrefWidth(480);
        Label c2Title = new Label("Incidents by Category");
        c2Title.getStyleClass().add("text-header-2");

        ObservableList<PieChart.Data> catData = FXCollections.observableArrayList();
        FlowPane catLegendPane = new FlowPane(10, 8);
        catLegendPane.setAlignment(Pos.CENTER);
        catLegendPane.setPadding(new Insets(6, 0, 0, 0));

        String[] catColors = {"#0284c7", "#10b981", "#f59e0b", "#ef4444", "#8b5cf6", "#06b6d4"};
        int colorIdx = 0;
        for (Category c : Category.values()) {
            long count = report.ticketsByCategory().getOrDefault(c, 0L);
            if (count > 0) {
                catData.add(new PieChart.Data(c.name() + " (" + count + ")", count));
                String color = catColors[colorIdx % catColors.length];
                catLegendPane.getChildren().add(createChartLegendPill("● " + c.name(), String.valueOf(count), color));
                colorIdx++;
            }
        }
        PieChart catChart = new PieChart(catData);
        catChart.setPrefHeight(270);
        catChart.setLegendVisible(true);
        catChart.setLabelsVisible(true);

        card2.getChildren().addAll(c2Title, catChart, catLegendPane);

        chartsBox1.getChildren().addAll(card1, card2);
        root.getChildren().add(chartsBox1);

        // Chart 3: Technician Workload Bar Chart
        VBox card3 = new VBox(10);
        card3.getStyleClass().add("card");
        Label c3Title = new Label("Technician Incident Assignments & Workload");
        c3Title.getStyleClass().add("text-header-2");

        CategoryAxis xAxis = new CategoryAxis();
        xAxis.setLabel("Technician");
        NumberAxis yAxis = new NumberAxis();
        yAxis.setLabel("Assigned Tickets");

        BarChart<String, Number> barChart = new BarChart<>(xAxis, yAxis);
        barChart.setPrefHeight(260);
        barChart.setLegendVisible(false);

        XYChart.Series<String, Number> series = new XYChart.Series<>();
        for (Map.Entry<String, Long> entry : report.ticketsByTechnician().entrySet()) {
            series.getData().add(new XYChart.Data<>(entry.getKey(), entry.getValue()));
        }
        barChart.getData().add(series);

        card3.getChildren().addAll(c3Title, barChart);
        root.getChildren().add(card3);

        setContent(root);
    }

    private HBox createChartLegendPill(String name, String count, String colorHex) {
        HBox pill = new HBox(6);
        pill.setAlignment(Pos.CENTER_LEFT);
        pill.setStyle("-fx-background-color: rgba(2, 132, 199, 0.08); -fx-padding: 4px 10px; -fx-background-radius: 12px; -fx-border-color: rgba(2, 132, 199, 0.2); -fx-border-radius: 12px;");

        Label dotAndName = new Label(name);
        dotAndName.setStyle("-fx-font-weight: 700; -fx-text-fill: " + colorHex + "; -fx-font-size: 11px;");

        Label valLbl = new Label("[" + count + "]");
        valLbl.getStyleClass().add("bold-value");
        valLbl.setStyle("-fx-font-size: 11px; -fx-font-weight: 800;");

        pill.getChildren().addAll(dotAndName, valLbl);
        return pill;
    }
}
