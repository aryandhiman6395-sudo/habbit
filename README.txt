HABITLY — DEVICE-LOCAL HABIT TRACKER

FILES
- index.html
- style.css
- app.js

RUN LOCALLY
Because app.js uses JavaScript modules, run the folder through a local web server (not file://).
- VS Code: install Live Server, right-click index.html > Open with Live Server.
- Or run: python -m http.server 5500
- Open http://localhost:5500

DATA STORAGE & PRIVACY
- No account, sign-up, sign-in, Firebase, or cloud database is required.
- Habits, schedules, completion history, streaks, daily goal and theme are saved automatically in browser LocalStorage.
- Each device/browser profile keeps its own separate data. A phone and a laptop do not automatically share or sync data.
- Data stays in that browser on that device. Clearing browser site data, using private/incognito mode, or changing browser/profile can make the saved data unavailable.
- Use Settings > Export JSON to create a backup. Keep the backup somewhere safe.

MOVE DATA TO ANOTHER DEVICE
1. On the original device, open Settings and choose Export JSON.
2. Transfer the JSON backup securely to the other device.
3. Import is not currently built into this version; keep the backup as a safety copy.

THEMES
Dark and Light appearance settings are saved locally and apply to the mobile and desktop layouts.
