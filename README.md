# Google Ananta · Daily warewashing operations

Client dashboard for the Google Ananta warewashing operation (Bengaluru), run by InfinityBox with Compass.

- `index.html` + `app.js` are the page. They read everything day-specific from `data.json` each time the page opens.
- `data.json` holds one entry per day under `days` (loads, QC videos, process photos, notes, escalations). Add a new day by appending to `days`.
- `m/` holds the photos, challans and QC videos. Each file has a full-size version and a `_t.jpg` thumbnail.
- A day can be linked directly: `https://google-ananta.getinfinitybox.com/#2026-11-27`.

Live page: https://google-ananta.getinfinitybox.com/
