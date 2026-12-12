# CivicPulse — Live Incident & Campus/City Issue Reporter

A live, interactive, case-based web application for reporting, mapping, triaging, and resolving campus or municipal infrastructure incidents in real time.

---

## Real-World Case Scenario

**Problem:**
Universities, residential campuses, and city wards often rely on fragmented emails, phone calls, or paper forms to report broken streetlights, water leaks, potholes, or network outages. As a result:
- Citizens/students do not know if an issue has already been reported.
- Maintenance teams struggle to prioritize urgent safety hazards over minor requests.
- Reporters have zero visibility into whether an issue is **Reported**, **In Progress**, or **Resolved**.

**Solution (CivicPulse):**
CivicPulse provides a unified live incident feed paired with an interactive map:
1. **Citizens / Students** can drop a pin on the map (or use GPS), attach a photo, set severity, and upvote existing reports so urgent problems surface automatically.
2. **Responders / Admins** can switch to **Responder / Admin** mode to update incident statuses (`Reported` -> `In Progress` -> `Resolved`), remove invalid reports, and export filtered incident logs to CSV.

---

## Key Features

- **Interactive Live Map (Leaflet.js + OpenStreetMap):**
  - Color-coded markers by status (`Red` = Reported, `Amber` = In Progress, `Green` = Resolved).
  - Bidirectional sync: clicking a card pans/zooms the map and opens its popup; clicking a map marker highlights and scrolls to the card.
- **Pin-Drop & GPS Location Picker:**
  - Dedicated mini-map inside the **Report Issue** modal—click anywhere or drag the pin, or click **Use My GPS Location**.
- **Photo Attachment & Preview:**
  - Upload an image (up to 2 MB) with instant preview before submitting.
- **Priority & Upvote Triage:**
  - Default sorting ranks unresolved issues first, then by severity (`Critical` > `High` > `Medium` > `Low`), then by community upvotes.
- **Role-Based View Toggle:**
  - **Citizen View:** Report incidents, filter/search, and upvote.
  - **Responder / Admin View:** Inline status dropdown (`Reported`, `In Progress`, `Resolved`) and delete controls.
- **Live KPI Summary Bar:**
  - Real-time counts for Total, Reported, In Progress, and Resolved incidents.
- **Search, Multi-Filter & CSV Export:**
  - Filter by keyword, category, severity, and status; export the currently filtered view to `.csv`.
- **Persistent State (`localStorage`):**
  - All new reports, votes, and status changes persist across page reloads. Includes a **Reset Demo** button to restore the initial sample dataset.

---

## Tech Stack

| Layer | Technology |
| :--- | :--- |
| Structure | Semantic HTML5 |
| Styling | CSS3 (Custom Properties, CSS Grid, Flexbox, Responsive Media Queries) |
| Logic & State | Vanilla JavaScript (ES6+, `localStorage`, `FileReader`, Geolocation API) |
| Mapping | [Leaflet.js v1.9.4](https://leafletjs.com/) + OpenStreetMap tiles (no API key required) |

---

## Project Structure

```text
civic-issue-reporter/
├── index.html    # App shell, KPI cards, feed/map layout, and report modal
├── style.css     # Dark slate dashboard theme, status badges, and responsive rules
├── app.js        # State management, Leaflet maps, filtering, CSV export, and CRUD
└── README.md     # Project documentation
```

---

## How to Run Locally

No build tools, package managers, or API keys are required.

### Option 1: Direct Browser Launch
1. Open the `civic-issue-reporter` folder.
2. Double-click `index.html` to open it in any modern browser (Chrome, Edge, Firefox, Safari).

### Option 2: Local Development Server (Recommended for Geolocation)
Some browsers restrict the Geolocation API on `file://` URLs. Running a local HTTP server enables full GPS support:

```powershell
# Using Python (from inside civic-issue-reporter/)
python -m http.server 8080
```

Then open: `http://localhost:8080`

> **Note:** An active internet connection is needed to load OpenStreetMap tiles, Leaflet CDN assets, and Google Fonts.

---

## Walkthrough: Testing Every Working Feature

1. **Explore Existing Incidents:**
   - Click any card in the **Live Incident Feed** to pan the map to that pin and open its details popup.
2. **Upvote an Issue:**
   - Click **Upvote** on any card; the vote count updates immediately and re-sorts priority.
3. **Report a New Incident:**
   - Click **+ Report Issue**.
   - Fill in Title, Category, Severity, Location Name, and Description.
   - Click on the mini-map (or **Use My GPS Location**) to place the pin, optionally attach a photo, and click **Submit Incident**.
   - The new incident appears at the top of the feed, updates the KPI counters, and drops a live red marker on the map.
4. **Triage as a Responder:**
   - Click **Responder / Admin** in the top bar.
   - Change an incident's status from `Reported` to `In Progress` or `Resolved`—both the badge and map marker color update live.
5. **Filter & Export:**
   - Use the search bar and dropdowns to filter incidents, then click **Export CSV** to download a spreadsheet of the filtered results.

---

## Future Production Upgrade Path

To scale this frontend prototype into a multi-user production deployment:
- **Backend & Database:** Connect `app.js` to a REST/GraphQL API (Node.js/Express + PostgreSQL/PostGIS or Supabase) instead of `localStorage`.
- **Real-Time Sync:** Add WebSockets or Supabase Realtime subscriptions so newly reported incidents appear on all connected dashboards without refreshing.
- **Authentication:** Gate the **Responder / Admin** controls behind JWT or OAuth role-based access control.
