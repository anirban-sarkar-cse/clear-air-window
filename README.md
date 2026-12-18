# Clear Air Window

A small, framework-free dashboard prototype for comparing campus practice grounds using illustrative AQI readings, station distance, and data age.

## Run the dashboard

Open `index.html` in a browser. All readings are sample data; the page makes no live measurements or health recommendations.

## Build for hosting

Run `npm install`, then `npm run build`. The build copies the five website files into `dist/`, which is the folder Amplify should publish.

## Run the logic checks

Install Node.js if needed, open PowerShell in this folder, and run:

```powershell
node --test logic.test.cjs
```

## Files

- `index.html` — page structure and sample data disclaimer
- `styles.css` — responsive layout and accessible focus styles
- `data.js` — mock campuses, grounds, stations, and readings
- `logic.js` — freshness, reliability, AQI band, and ranking calculations
- `app.js` — connects controls to the page and renders comparisons
- `logic.test.cjs` — checks key ranking behaviors with Node's built-in test runner
- `build.cjs` — copies only the website files into `dist/` for hosting

## Current assumptions

The readings, time multipliers, freshness and distance penalties, and reliability-weighted ranking score are demonstration assumptions. They are not validated forecasts or medical advice. Keep the sample-data label until a real source is connected and its usage terms are checked.
