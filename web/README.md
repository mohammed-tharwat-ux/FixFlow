# FixFlow Web Edition (Cloudflare Pages & Workers Ready)

A lightweight, zero-dependency static HTML/CSS/JS version of the FixFlow Smart Maintenance & Incident Management System. It mirrors the JavaFX desktop application's workflows, role-based access control, SLA engine, priority classifier, analytics charts, and `DemoDataLoader` seed data—persisted locally in the browser via `localStorage`.

## Demo Credentials

All seeded demo accounts use password `Password123!`:

- **Admin**: `admin` (`Sarah Admin`)
- **Technician**: `tech_bob` (`Bob Technician`)
- **Technician**: `tech_alice` (`Alice Technician`)
- **User**: `john_user` (`John User`)
- **User**: `emily_w` (`Emily Watson`)

## Run & Verify Locally

From `FixFlow-main/`:

1. **Using Python (built-in HTTP server):**
   ```bash
   python -m http.server 8787 --directory web
   ```
   Open `http://localhost:8787` in your browser.

2. **Using Node.js (`serve`) or Cloudflare Wrangler:**
   ```bash
   npx wrangler dev
   ```
   Open the local URL printed by Wrangler (typically `http://localhost:8787`).

## Deploy to Cloudflare

### Option A: Cloudflare Pages (Dashboard / Git)
1. Connect your repository in **Cloudflare Dashboard -> Workers & Pages -> Create -> Pages**.
2. Set **Framework preset** to `None`.
3. Leave **Build command** empty.
4. Set **Build output directory** to `web` (or `FixFlow-main/web` if the repository root is one level up).
5. Deploy.

### Option B: Cloudflare Pages (CLI)
From `FixFlow-main/`:
```bash
npx wrangler pages deploy web --project-name=fixflow-web
```

### Option C: Cloudflare Workers Static Assets (CLI)
From `FixFlow-main/` (uses `wrangler.toml`):
```bash
npx wrangler deploy
```

## Desktop JavaFX Version

All original Java/JavaFX sources and launch scripts (`run-gui.bat`, `pom.xml`, `src/`) remain unchanged. Run `run-gui.bat` or `mvn javafx:run` from `FixFlow-main/` to start the desktop application.
