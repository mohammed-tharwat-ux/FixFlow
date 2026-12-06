package com.fixflow.ui.gui;

import com.fixflow.model.Priority;
import com.fixflow.model.SlaStatus;
import com.fixflow.model.TicketStatus;
import javafx.geometry.Insets;
import javafx.geometry.Pos;
import javafx.scene.Node;
import javafx.scene.Scene;
import javafx.scene.control.Button;
import javafx.scene.control.Label;
import javafx.scene.image.Image;
import javafx.scene.image.ImageView;
import javafx.scene.layout.HBox;
import javafx.scene.layout.VBox;

import java.io.InputStream;
import java.util.List;
import java.util.concurrent.CopyOnWriteArrayList;
import java.util.function.Consumer;
import java.util.function.Supplier;

/**
 * JavaFX Theme, Badge Factory, Theme Switcher, and High-Resolution Brand Asset Builder for FixFlow.
 */
public final class FixFlowThemeFx {

    private static Image cachedLogo = null;
    private static boolean darkMode = false;
    private static final List<Consumer<Boolean>> themeListeners = new CopyOnWriteArrayList<>();

    private FixFlowThemeFx() {
    }

    public static boolean isDarkMode() {
        return darkMode;
    }

    public static void setDarkMode(Scene scene, boolean dark) {
        darkMode = dark;
        if (scene != null) {
            applyTheme(scene);
        }
        for (Consumer<Boolean> listener : themeListeners) {
            try {
                listener.accept(dark);
            } catch (Exception ignored) {
            }
        }
    }

    public static void toggleTheme(Scene scene) {
        setDarkMode(scene, !darkMode);
    }

    public static void addThemeChangeListener(Consumer<Boolean> listener) {
        if (listener != null) {
            themeListeners.add(listener);
        }
    }

    public static void removeThemeChangeListener(Consumer<Boolean> listener) {
        if (listener != null) {
            themeListeners.remove(listener);
        }
    }

    public static void applyTheme(Scene scene) {
        if (scene == null || scene.getRoot() == null) return;
        applyThemeToNode(scene.getRoot());
    }

    public static void applyThemeToNode(Node root) {
        if (root == null) return;
        if (darkMode) {
            if (!root.getStyleClass().contains("theme-dark")) {
                root.getStyleClass().add("theme-dark");
            }
        } else {
            root.getStyleClass().remove("theme-dark");
        }
    }

    /**
     * Creates an accessible, reactive Light/Dark Mode toggle button that updates seamlessly
     * and synchronizes across all application views.
     */
    public static Button createThemeToggleButton(Supplier<Scene> sceneSupplier) {
        Button btn = new Button();
        btn.getStyleClass().add("theme-toggle-btn");

        Runnable updateState = () -> {
            if (darkMode) {
                btn.setText("☀️ Light Mode");
                if (!btn.getStyleClass().contains("theme-toggle-dark")) {
                    btn.getStyleClass().add("theme-toggle-dark");
                }
            } else {
                btn.setText("🌙 Dark Mode");
                btn.getStyleClass().remove("theme-toggle-dark");
            }
        };

        updateState.run();

        btn.setOnAction(e -> {
            Scene sc = null;
            if (sceneSupplier != null) {
                sc = sceneSupplier.get();
            }
            if (sc == null) {
                sc = btn.getScene();
            }
            toggleTheme(sc);
        });

        // Register listener to keep button in sync when theme changes elsewhere
        Consumer<Boolean> listener = isDark -> updateState.run();
        addThemeChangeListener(listener);

        return btn;
    }

    public static Image getBrandLogoImage() {
        if (cachedLogo == null) {
            try (InputStream in = FixFlowThemeFx.class.getResourceAsStream("/com/fixflow/ui/gui/logo.png")) {
                if (in != null) {
                    cachedLogo = new Image(in);
                }
            } catch (Exception ignored) {
            }
        }
        return cachedLogo;
    }

    public static ImageView createBrandLogoView(double fitWidth, double fitHeight) {
        Image img = getBrandLogoImage();
        if (img != null && !img.isError()) {
            ImageView view = new ImageView(img);
            view.setPreserveRatio(true);
            view.setSmooth(true);
            if (fitWidth > 0) view.setFitWidth(fitWidth);
            if (fitHeight > 0) view.setFitHeight(fitHeight);
            return view;
        }
        return null;
    }

    public static Label createStatusBadge(TicketStatus status) {
        if (status == null) {
            Label label = new Label("UNKNOWN");
            label.getStyleClass().addAll("badge", "badge-closed");
            return label;
        }
        Label badge = new Label(status.name());
        badge.getStyleClass().add("badge");
        switch (status) {
            case OPEN -> badge.getStyleClass().add("badge-open");
            case ASSIGNED -> badge.getStyleClass().add("badge-medium");
            case IN_PROGRESS -> badge.getStyleClass().add("badge-in-progress");
            case RESOLVED -> badge.getStyleClass().add("badge-resolved");
            case CLOSED, CANCELLED -> badge.getStyleClass().add("badge-closed");
        }
        return badge;
    }

    public static Label createPriorityBadge(Priority priority) {
        if (priority == null) {
            Label label = new Label("NONE");
            label.getStyleClass().addAll("badge", "badge-low");
            return label;
        }
        Label badge = new Label(priority == Priority.CRITICAL ? "CRITICAL !" : priority.name());
        badge.getStyleClass().add("badge");
        switch (priority) {
            case CRITICAL -> badge.getStyleClass().add("badge-critical");
            case HIGH -> badge.getStyleClass().add("badge-high");
            case MEDIUM -> badge.getStyleClass().add("badge-medium");
            case LOW -> badge.getStyleClass().add("badge-low");
        }
        return badge;
    }

    public static Label createSlaBadge(SlaStatus status) {
        if (status == null) {
            Label label = new Label("UNKNOWN");
            label.getStyleClass().addAll("badge", "badge-closed");
            return label;
        }
        Label badge = new Label(status.name());
        badge.getStyleClass().add("badge");
        switch (status) {
            case MET -> badge.getStyleClass().add("badge-sla-met");
            case VIOLATED -> badge.getStyleClass().add("badge-sla-violated");
            case PENDING -> badge.getStyleClass().add("badge-sla-pending");
        }
        return badge;
    }

    public static VBox createStatCard(String labelText, String valueText, String icon) {
        return createStatCard(labelText, valueText, icon, null);
    }

    public static VBox createStatCard(String labelText, String valueText, String icon, String note) {
        VBox card = new VBox(5);
        card.getStyleClass().add("card-stat");
        card.setAlignment(Pos.CENTER_LEFT);

        Label iconAndLabel = new Label((icon != null ? icon + " " : "") + labelText);
        iconAndLabel.getStyleClass().add("stat-label");
        iconAndLabel.setWrapText(true);

        Label val = new Label(valueText);
        val.getStyleClass().add("stat-value");

        card.getChildren().addAll(iconAndLabel, val);

        if (note != null && !note.trim().isEmpty()) {
            Label noteLabel = new Label(note);
            noteLabel.setStyle("-fx-font-size: 10px; -fx-text-fill: #64748b; -fx-font-style: italic;");
            noteLabel.setWrapText(true);
            javafx.scene.control.Tooltip.install(card, new javafx.scene.control.Tooltip(note));
            card.getChildren().add(noteLabel);
        }

        return card;
    }
}
