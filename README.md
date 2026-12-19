# Clear Air Window

A student project for showing air-quality observations near the Siliguri Institute of Technology.

## Live page

`index.html` calls the public, read-only Lambda Function URL configured for the Siliguri CPCB/data.gov.in feed. The data.gov.in API key must stay in the Lambda environment variable `DATAGOV_API_KEY`; never put it in browser code or commit it to this repository.

The response provides individual pollutant values and a source timestamp. The current UI shows the values as returned, without adding units or calculating an overall AQI. The Ward-32 Bapupara station is approximately 10 km from the SIT campus, so its readings are a city-area reference rather than on-campus measurements. The page does not make health recommendations or forecasts.

### What the live page shows

- **Freshness badge:** Fresh (60 minutes or less), Aging (over 60 up to 180) or Stale (over 180), based on the station report time. Station times are parsed as India Standard Time.
- **Which ground?** card: with a single station every ground shares the same reading, so grounds are ranked by travel distance (from the SIT campus by default, or from the visitor's location if they share it). A "reading support" label (High / Medium / Low) combines report age and the distance between the station and each ground. It does not describe how clean the air is, and the page does not suggest a time of day because it has no reading history.
- **Pollutant cards:** values exactly as returned by the feed.

## Sample dashboard

Open `sample.html` for the original sample-data prototype and scoring demonstration. Its time multipliers and reliability penalties are illustrative assumptions only.

## Build for Amplify

Run:

```powershell
npm install
npm run build
```

The build copies the live page and the sample page into `dist/`. Amplify should use `npm install`, `npm run build`, and `dist` as its install command, build command, and output directory.

## Logic checks

Run:

```powershell
node --test logic_test.cjs
```

The checks cover the shared freshness, reliability and ranking logic in `logic.js`. The live page reuses `freshness()`, `ageText()` and `evaluate()` from that file.
