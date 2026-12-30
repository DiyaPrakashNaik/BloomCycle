# BloomCycle

## AI, activity and sharing

The AI assistant is available from the navigation and the persistent footer button. It ranks a curated educational corpus using TF-IDF and cosine similarity. The Insights page explains the separate regularized cycle forecast. Neither feature is a clinical diagnosis or a generative language model.

The Admin demo shows created profiles and recent workspace action labels. It omits journal contents, blood pressure values, locations and assistant questions. Existing records may have no creation date or historical activity.

Use **Share app link** to share a hosted address and **Install app** for browser installation guidance. The static mobile preview can be uploaded to Netlify Drop. Search-engine discovery requires a public site and indexing. The preview uses browser-local fictional data and does not provide authenticated accounts.

## Admin dashboard

Choose **Admin** on the welcome screen or in the dashboard selector. The demo dashboard shows aggregate profile, journal, visit and family counts, plus a life-stage distribution. Use **Refresh summary** to update the figures. It does not display individual patient records.

The Admin option is a demonstration view. It is not an authenticated administrator account.

## Interface motion

The interface includes expandable workspace search, a loading skeleton handoff, sliding navigation selection, animated consent toggles, an anchored quick menu, magnetic hover effects, submission progress, pointer-velocity tilt, hold-to-confirm journal deletion and a liquid-heart dashboard favorite. Reduced-motion preferences are respected. Deletion also offers a click confirmation.

Choose **Light**, **Dark** or **Use device setting** in **Profile & settings → Appearance**. The theme preference is saved in the current browser.

## Local profiles and assistant

Choose **Demo** on the welcome screen, then **Create local demo profile** to generate a unique BloomCycle ID. No Aadhaar number is collected. Save the ID to reopen the local profile. Add family names and relationships during creation or in **Profile & settings**, where profile and family photos can also be uploaded. The AI assistant button stays at the bottom of the dashboard pages.

Local profile IDs are demonstration selectors and do not authenticate users. Do not use this feature for real patient information.

## Welcome screen and nearby hospitals

The welcome screen includes email/password account sign-in and account creation, as well as a separate **Demo** workspace for classroom demonstrations. Demo profiles are not authenticated accounts.

Email/password accounts are stored by the local Node server. Passwords are salted and hashed, and sign-in sessions use HTTP-only cookies. This prototype has not been hardened or audited for production use; do not use real patient information. The static mobile preview does not support account authentication and should be used through its Demo tab.

Select **Hospitals** in the top bar, then **Use live location**. With browser permission and internet access, the finder queries OpenStreetMap through Overpass using approximate coordinates. It updates straight-line distances as the device moves and refreshes the search after significant movement. Use **Directions** to open a route in Maps. Select **Stop location** or leave the page to stop tracking.

Hospital artwork is illustrative. Names and locations come from mapped OpenStreetMap facilities, whose coverage may be incomplete. Confirm emergency services and availability directly with the facility. Browser location requires localhost or HTTPS.

## Mobile installation and new dashboards

Run the app with `node src/server.js` or press F5 in VS Code. Use the dashboard selector at the top to switch between Woman, Doctor, ASHA worker and Trusted family. In the woman's Care circle, enable sharing to populate the corresponding dashboard. Family receives only name and life stage. These are demonstration views of one local workspace.

For a phone, host the Node application at an HTTPS address reachable by the phone. Open that address in Chrome on Android and choose **Install app** or **Add to Home screen**. On iPhone, open it in Safari, tap **Share**, then **Add to Home Screen**. The app is an installable web app. A phone cannot reach the computer's 127.0.0.1 address. No hosting service has been deployed as part of this project.

### Publish for friends on Render

The root `render.yaml` configures a Node web service, secure session cookies, required account sign-in, and a persistent disk mounted at `/var/data` for SQLite. Demo profiles and the aggregate Admin endpoint are disabled on the hosted service. Render's service and persistent-disk charges apply; review the current pricing before creating it. This prototype is not production-hardened; do not use real patient information.

1. Put the project in a GitHub repository. The local `data/` folder and database are excluded by `.gitignore`; the hosted service starts with its own database.
2. In Render, create a **Blueprint** and connect that repository. Review the service plan and persistent-disk charges before applying `render.yaml`.
3. After deployment, share the assigned HTTPS `*.onrender.com` URL. Friends can open it in Chrome/Edge and choose **Install app** or **Add to Home screen**. On iPhone, open it in Safari, tap **Share**, then **Add to Home Screen**.

The static Netlify preview is separate and supports Demo mode only; it does not run the account server or persist server-side SQLite data.

Record a confirmed pregnancy or birth from the woman dashboard to switch stages automatically. Log BP readings, add care reminders, or generate suggested future ANC review dates in pregnancy mode. The suggested dates use example windows from the [NHM CEmONC curriculum](https://nhm.gov.in/images/pdf/programmes/maternal-health/guidelines/Revised_CEmONC_curriculum_2024-Part_2.pdf). A clinician should confirm the schedule. Enter Td, IFA and scan reminders on dates agreed with the care provider.

SOS requests GPS permission, creates a live link valid for up to 15 minutes and opens the device share sheet where available. The link includes the latest BP, blood group and estimated pregnancy week. Select the intended doctor or family recipient in the share sheet. Keep the SOS panel open for location updates. Closing it stops the session. Browser background restrictions can interrupt GPS updates. Anyone with the link can view the shared summary until the session ends.

The assistant provides conversational retrieval from a small educational library, with partial Hindi and Kannada responses. It does not generate medical diagnoses.

### Deployment limitations

This remains a single-user classroom prototype. Do not enter real patient information or publish the demo as a clinical service. Separate accounts, verified care relationships, production privacy controls, clinical review and a suitable deployment are needed before real multi-user or patient use. Live sessions are held in server memory and end if the server restarts. Mobile GPS and installation require a secure browser context, normally HTTPS.

A full-stack final-year project prototype for menstrual, pregnancy and postpartum health awareness, designed around the supplied synopsis and Phase 1 slides.

## Run in VS Code

Install Node.js 22.13 or newer. Node 24 is recommended. Open this folder in VS Code, press **F5**, and select **Run BloomCycle** if prompted. The browser opens when the server is ready.

Alternatively, open a terminal in this folder and run:

```sh
node src/server.js
```

Visit http://127.0.0.1:3000. No package installation or API key is required. If the port is occupied, set the `PORT` environment variable before starting. On PowerShell use `$env:PORT=3001; node src/server.js`.

Run tests with `node --test test/insights.test.js test/api.test.js`.

## Features

- Responsive dashboard and menstrual, pregnancy and postpartum modes.
- Health journal with persistent local SQLite storage, visit scheduling, and a delivery checklist.
- Personalized cycle forecast using a regularized, recency-weighted linear trend when enough intervals are available, with a weighted-average fallback.
- Educational warning-sign checker and a curated, retrieval-based health information assistant.
- English, Hindi and Kannada navigation and core dashboard labels, with browser speech playback and recognition where supported.
- Consent preference toggles and doctor, ASHA and family role previews.
- SOS summary with optional browser location and device sharing or clipboard copy.
- Printable health report, including browser Save as PDF, care search links and National Health Mission information.

## Architecture

The browser uses HTML, CSS and JavaScript. A Node.js HTTP server exposes JSON endpoints and serves the frontend. The built-in SQLite module stores the local demo state in `data/bloomcycle.sqlite`, created on first run. The seeded profile is fictional. Stop the server and remove the data folder to reset the demo.

`src/insights.js` contains the forecast, warning-sign rules and educational retrieval logic. `src/server.js` implements the API and persistence. `public/` contains the interface. `test/` contains automated unit tests.

## Demonstration

1. View the dashboard and its cycle forecast.
2. Log a period or check-in and inspect the journal and updated estimate.
3. Change the life stage in Profile & settings to see stage-specific guidance.
4. Review health checks and ask the educational assistant about a topic.
5. Add a visit, enable a care sharing preference and preview that role.
6. Open SOS to request location and choose how to share a summary.
7. Use Wellness hub to complete the checklist or print a PDF report.

## Limitations

This is a single-user classroom prototype. Role previews and consent preferences illustrate workflows and do not provide separate authenticated accounts. Do not enter real patient data. The interface has partial localization and browser speech support varies by device and may use an online speech service.

The forecast is an experimental statistical estimate, not a fertility or diagnostic tool. The warning-sign checker is a limited rules-based educational aid, not a validated clinical ML model. The assistant retrieves prewritten information and does not provide individualized medical advice. SOS does not dispatch emergency services or continuously track location. Clinical deployment would require qualified review, validation and a suitable production platform.

## Educational references

- CDC urgent maternal warning signs: https://www.cdc.gov/hearher/maternal-warning-signs/index.html
- NHS heavy periods: https://www.nhs.uk/conditions/heavy-periods/
- NHS due date calculator: https://www.nhs.uk/pregnancy/finding-out/due-date-calculator/
- National Health Mission maternal health programmes: https://www.nhm.gov.in/index1.php?level=2&lid=218&long=1&sublinkid=822
# Publishing updates to the mobile preview

Run `npm.cmd run build` in the project folder to generate `dist`.
The generated site is a browser-local demonstration using fictional data.

For automatic publication, connect this project to a Git repository and connect that repository to the existing Netlify project. The included `netlify.toml` sets the build command to `npm run build` and the publish folder to `dist`. Commit and push your VS Code changes to the connected production branch to trigger a new deployment.

Saving a file in VS Code alone does not publish it. Phones load the latest deployment when they reopen or refresh the web app. An open app may need to be refreshed.

The preview does not provide authenticated accounts or shared patient records. Do not use real patient information.
