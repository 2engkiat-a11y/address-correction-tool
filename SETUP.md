# Setup

## 1. Create the backend (Google Sheet + Apps Script)

1. Go to [sheets.google.com](https://sheets.google.com) and create a new blank sheet. Name it something like "Address Corrections".
2. In the sheet, go to **Extensions → Apps Script**.
3. Delete any starter code, then open `apps-script.gs.txt` from this folder and paste its full contents into the script editor.
4. Click **Deploy → New deployment**.
   - Select type (gear icon): **Web app**
   - Execute as: **Me**
   - Who has access: **Anyone**
5. Click **Deploy**, then **Authorize access** and approve the permissions prompt (you'll see an "unverified app" warning since this is your own script — click **Advanced → Go to project (unsafe)** to proceed; this is normal for personal Apps Script projects).
6. Copy the **Web app URL** shown after deployment (looks like `https://script.google.com/macros/s/XXXXX/exec`).

## 2. Connect the frontend to the backend

1. Open `app.js` in this folder.
2. Replace the placeholder value of `APPS_SCRIPT_URL` at the top of the file with the Web app URL you copied.

## 3. Run the page

- Open `index.html` directly in a browser, or host the whole folder on any static file host (GitHub Pages, Netlify, an internal web server, etc.) — no build step is required.
- Test on a phone by opening the same URL there, since the layout is designed mobile-first.

## 4. Downloading submissions as Excel

Whenever you want the collected data as an Excel file:

- Open the Google Sheet and use **File → Download → Microsoft Excel (.xlsx)**, or
- Use the direct export link (replace `{SHEET_ID}` with the ID from the sheet's URL):
  `https://docs.google.com/spreadsheets/d/{SHEET_ID}/export?format=xlsx`

This link isn't shown anywhere in the public-facing page — only share it with people who should have access to the raw submissions.

## Notes / known limitations

- The tool only geocodes and validates points within Singapore's bounding box; OneMap's search naturally only returns Singapore results.
- Reverse geocoding (turning a tapped map point back into a readable address) isn't used, since OneMap requires an account/auth token for that endpoint. The dialog and stored record show corrected latitude/longitude only.
- There's no CAPTCHA or rate limiting — the company email requirement is the only submission gate, by design for simplicity.
