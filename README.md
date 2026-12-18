# Clear Air Window

A student project for showing air-quality observations near the Siliguri Institute of Technology.

## Live page

`index.html` calls the public, read-only Lambda Function URL configured for the Siliguri CPCB/data.gov.in feed. The data.gov.in API key must stay in the Lambda environment variable `DATAGOV_API_KEY`; never put it in browser code or commit it to this repository.

The response provides individual pollutant values and a source timestamp. The current UI shows the values as returned, without adding units or calculating an overall AQI. The Ward-32 Bapupara station is approximately 10 km from the SIT campus, so its readings are a city-area reference rather than on-campus measurements. The page does not make health recommendations or forecasts.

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
node --test logic.test.cjs
```

The checks cover the sample dashboard ranking logic.
