# Clear Air Window

**Smart Cricket Practice Planner for Winter Smog**

Clear Air Window helps campus cricket captains compare practice grounds and historical air-quality observations around Siliguri, West Bengal.

The project was built for WeMakeDevs Winter Hacks using AWS services and OpenAQ data.

## Live Application

[Open Clear Air Window](https://clear-air-window-8cb8w5.amplify.app/)

## Problem Statement

Winter smog makes outdoor cricket practice difficult to plan.

A monitoring station may be close to one ground and far from another. Some stations may report recent measurements while others have older readings.

Captains need a way to understand these differences when planning practice.

## Our Solution

Clear Air Window combines air-quality observations, station distances and reading freshness in a web dashboard.

The application helps captains:

- Explore six cricket grounds around Siliguri.
- Compare available monitoring stations.
- See PM2.5 readings and source report timestamps.
- Understand how distance and reading age affect station coverage.
- Compare historical morning, afternoon and evening observations.
- Find grounds using Google Maps directions.
- Calculate straight-line distances from their current location.

## Key Features

### 1. Cricket Practice Planner

Captains can select a practice window.

- Morning: 6 AM to 9 AM
- Afternoon: 3 PM to 5 PM
- Evening: 6 PM to 8 PM

The dashboard displays historical observations for the selected window.

### 2. Historical Time Comparison

The application groups saved PM2.5 observations by practice window.

It calculates the average of available distinct station reports and identifies the window with the lowest observed average.

These historical results provide context for planning. They do not predict future air quality.

### 3. Monitoring Station Comparison

For each cricket ground, the dashboard displays available station references with:

- Station name
- Distance from the ground
- PM2.5 concentration
- Measurement unit
- Source report time
- Reading age
- Freshness classification

The backend selects a qualifying station reference using distance and freshness.

### 4. Freshness Classification

Reading age is calculated from the station's measurement timestamp.

| Status | Reading age |
|---|---|
| Fresh | Up to 60 minutes |
| Aging | Over 60 to 180 minutes |
| Stale | Over 180 minutes |

These thresholds are project rules for describing data age.

### 5. Ground Coverage

The current comparison uses two limits.

- Maximum station distance: 10 km
- Maximum reading age: 180 minutes

Among qualifying stations, the application prefers Fresh readings and then shorter distances.

When no station qualifies, the dashboard displays an insufficient-data message.

### 6. Location and Directions

Captains can optionally share their browser location to calculate straight-line distances to the grounds.

Google Maps links provide access to each ground's location or directions.

## Cricket Grounds

The application includes

1. Ila Pal Choudhury Playground
2. Siliguri College Ground
3. NBU Cricket Ground
4. Siliguri Cricket Stadium Ground
5. Dagapur Ground
6. SIT Ground

## AWS Architecture

```mermaid
flowchart TD
    A[Amazon EventBridge Scheduler] --> B[Ingestion Lambda]
    C[OpenAQ API] --> B
    B --> D[Amazon DynamoDB]

    D --> E[Latest Reading Lambda]
    D --> F[History Reading Lambda]

    C --> G[Station Comparison Logic in Lambda]

    H[Amplify Hosted Dashboard] --> E
    H --> F
    H --> G

    I[Cricket Captain] --> H
```

## AWS Services

| Service | Purpose |
|---|---|
| Amazon EventBridge | Schedules periodic data collection |
| AWS Lambda | Retrieves readings, serves saved data and compares station coverage |
| Amazon DynamoDB | Stores latest readings and historical observations |
| AWS Amplify | Hosts the web dashboard |

## Data Flow

1. EventBridge triggers the ingestion Lambda on a schedule.
2. The ingestion Lambda retrieves available observations from OpenAQ.
3. DynamoDB stores the latest reading and historical snapshots.
4. Reading Lambdas return saved observations to the dashboard.
5. The comparison logic retrieves station observations and calculates distances and reading ages.
6. Amplify serves the dashboard used by cricket captains.

## Technical Approach

### Distance Calculation

The application uses the Haversine formula to calculate straight-line distance between geographic coordinates.

This is used for station-to-ground distances and optional captain-to-ground distances.

### Station Selection

For each ground:

1. Calculate distance to available monitoring stations.
2. Calculate reading age from the source timestamp.
3. Exclude stations outside the configured distance or age limits.
4. Prefer Fresh readings among qualifying stations.
5. Use distance to choose between stations with the same freshness category.
6. Display insufficient coverage when no station qualifies.

### Historical Comparison

The application groups distinct saved PM2.5 reports into morning, afternoon and evening windows.

Repeated snapshots of the same source report are counted once.

## Data Source

Air-quality observations are provided by [OpenAQ](https://openaq.org/).

Example monitoring locations

- [Ward-32 Bapupara, Siliguri](https://explore.openaq.org/locations/5648)
- [Dakua, Darjeeling](https://explore.openaq.org/locations/6552084)

Station availability and report times depend on the data provider.

## Technologies Used

- HTML
- CSS
- JavaScript
- AWS Lambda
- Amazon DynamoDB
- Amazon EventBridge
- AWS Amplify
- OpenAQ API
- Git and GitHub

## Project Files

| File | Purpose |
|---|---|
| `index.html` | Dashboard structure |
| `app.js` | Data loading, comparison display and planner logic |
| `styles.css` | Responsive dashboard design |
| `sample.html` | Sample prototype dashboard |
| `sample-app.js` | Sample dashboard behavior |
| `sample-styles.css` | Sample dashboard styling |
| `data.js` | Sample data |
| `logic.js` | Prototype scoring logic |
| `build.cjs` | Static site build |
| `package.json` | Build commands |

## Run Locally

Clone the repository

```powershell
git clone https://github.com/anirban-sarkar-cse/clear-air-window.git
cd clear-air-window
```

Install and build

```powershell
npm install
npm run build
```

Open `dist/index.html` or serve the generated directory locally.

```powershell
python -m http.server 8000 --directory dist
```

Visit

```text
http://localhost:8000
```

## Amplify Build Settings

| Setting | Value |
|---|---|
| Install command | `npm install` |
| Build command | `npm run build` |
| Output directory | `dist` |

## Limitations

- Monitoring stations may be far from some cricket grounds.
- Station readings describe conditions at the monitoring location.
- A nearby station provides a reference for a ground without an on-site sensor.
- Historical averages are not forecasts.
- PM2.5 concentration is not the overall Indian AQI.
- Freshness and distance limits are configurable project assumptions.

## Future Improvements

- Add more verified local monitoring stations.
- Improve historical coverage across practice windows.
- Add validated forecasts when suitable data becomes available.
- Improve comparison explanations for grounds with limited coverage.

## AI Assistance

Claude and Codex assisted with development, debugging and documentation.

## Author

**Anirban Sarkar**

Computer Science and Engineering  
Siliguri Institute of Technology

[GitHub](https://github.com/anirban-sarkar-cse)