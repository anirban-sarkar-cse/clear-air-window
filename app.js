const READINGS_URL =
  "https://k7vpundukjaqotvs65t7zaudfi0ahici.lambda-url.ap-south-1.on.aws/";

const ORDER = ["PM2.5", "PM10", "NO2", "OZONE", "SO2", "NH3", "CO"];

const STATION = {
  latitude: 26.6879226,
  longitude: 88.4152495
};

const GROUNDS = [
  {
    name: "Ila Pal Choudhury Playground",
    latitude: 26.7842775,
    longitude: 88.3687496,
    mapUrl: "https://maps.app.goo.gl/rJ5GaW4Yp5j8TKYq6"
  },
  {
    name: "Siliguri College Ground",
    latitude: 26.7111771,
    longitude: 88.4318242,
    mapUrl: "https://maps.app.goo.gl/eHDKgGRkKYMir4m47"
  },
  {
    name: "NBU Cricket Ground, managed by C.A.B.",
    latitude: 26.7126829,
    longitude: 88.3508099,
    mapUrl: "https://maps.app.goo.gl/DCm6mXDDykWfpQqt8"
  },
  {
    name: "Siliguri Cricket Stadium Ground",
    latitude: 26.7298469,
    longitude: 88.4012081,
    mapUrl: "https://maps.app.goo.gl/MGFdXbgWWF3q1BNh6"
  },
  {
    name: "Dagapur Ground",
    latitude: 26.7416198,
    longitude: 88.4029682,
    mapUrl: "https://maps.app.goo.gl/xMwDjo1P7aiCy54WA"
  },
  {
    name: "SIT Ground",
    latitude: 26.7677011,
    longitude: 88.3766611,
    mapUrl: "https://maps.app.goo.gl/mdnaajrbxX4rUzzcA"
  }
];

const $ = (id) => document.getElementById(id);
let distanceOrigin = STATION;
let distanceLabel = "monitoring station";

function valueText(value) {
  return Number.isFinite(value) ? String(value) : "—";
}

function distanceKm(from, to) {
  const toRadians = (degrees) => degrees * Math.PI / 180;
  const earthRadiusKm = 6371;
  const lat1 = toRadians(from.latitude);
  const lat2 = toRadians(to.latitude);
  const latDifference = toRadians(to.latitude - from.latitude);
  const lonDifference = toRadians(to.longitude - from.longitude);

  const a =
    Math.sin(latDifference / 2) ** 2 +
    Math.cos(lat1) * Math.cos(lat2) *
    Math.sin(lonDifference / 2) ** 2;

  return earthRadiusKm * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function renderGrounds() {
  const container = $("grounds");
  if (!container) return;

  const cards = GROUNDS.map((ground) => {
    const card = document.createElement("article");
    card.className = "ground-card";

    const heading = document.createElement("h3");
    heading.textContent = ground.name;

    const distanceText = document.createElement("p");
    distanceText.className = "ground-distance";
    distanceText.textContent =
      `${distanceKm(distanceOrigin, ground).toFixed(1)} km from ${distanceLabel}`;

    const coverage = document.createElement("p");
    coverage.className = "ground-coverage";
    coverage.textContent =
      "Air reading comes from the Ward-32 station; there is no sensor at this ground.";

    const mapLink = document.createElement("a");
    mapLink.href = ground.mapUrl;
    mapLink.target = "_blank";
    mapLink.rel = "noopener noreferrer";
    mapLink.textContent = "Open in Google Maps";

    card.append(heading, distanceText, coverage, mapLink);
    return card;
  });

  container.replaceChildren(...cards);
}

function useMyLocation() {
  const status = $("locationStatus");
  const button = $("locate");

  if (!navigator.geolocation) {
    status.textContent = "This browser does not provide location access.";
    return;
  }

  button.disabled = true;
  status.textContent = "Requesting your location permission…";

  navigator.geolocation.getCurrentPosition(
    (position) => {
      distanceOrigin = {
        latitude: position.coords.latitude,
        longitude: position.coords.longitude
      };
      distanceLabel = "your location";
      $("groundsNote").textContent =
        "Distances are estimates from your device location. The air reading still comes from the Ward-32 Bapupara station, Siliguri.";
      renderGrounds();

      const accuracy = Math.round(position.coords.accuracy);
      status.textContent =
        `Distances are straight-line estimates from your location (GPS accuracy about ${accuracy} m). Your location stays in this browser.`;
      button.disabled = false;
    },
    (error) => {
      const messages = {
        1: "Location permission was denied. Allow location access in your browser and try again.",
        2: "Your location could not be determined. Check your device’s location setting and try again.",
        3: "Location lookup timed out. Try again."
      };

      status.textContent =
        messages[error.code] || "Could not get your location. Try again.";
      button.disabled = false;
    },
    {
      enableHighAccuracy: true,
      timeout: 15000,
      maximumAge: 60000
    }
  );
}

function makePollutantCard(record) {
  const card = document.createElement("article");
  card.className = "card";

  const heading = document.createElement("h3");
  heading.textContent = record.pollutant || "Unknown pollutant";

  const average = document.createElement("p");
  average.className = "average";
  average.textContent = valueText(record.average);

  const caption = document.createElement("p");
  caption.className = "caption";
  caption.textContent = "Reported average · unit not supplied in response";

  const range = document.createElement("dl");
  range.innerHTML =
    `<dt>Minimum</dt><dd>${valueText(record.min)}</dd>` +
    `<dt>Maximum</dt><dd>${valueText(record.max)}</dd>`;

  card.append(heading, average, caption, range);
  return card;
}

let reportTime = null;

// Station times look like "19-12-2026 14:00:00" and are India Standard Time.
function parseStationTime(value) {
  if (!value) return null;
  const match = value.match(
    /^(\d{2})-(\d{2})-(\d{4}) (\d{2}):(\d{2}):(\d{2})$/
  );
  if (!match) return null;

  const [, day, month, year, hour, minute, second] = match;
  const date = new Date(
    `${year}-${month}-${day}T${hour}:${minute}:${second}+05:30`
  );
  return Number.isNaN(date.getTime()) ? null : date;
}

function formatTimestamp(value) {
  if (!value) return "Time not supplied";

  const date = parseStationTime(value);
  if (!date) return `${value} (IST)`;

  return new Intl.DateTimeFormat("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Kolkata"
  }).format(date) + " IST";
}

function renderFreshness() {
  const badge = $("freshness");
  const age = $("reportAge");
  if (!badge || !age) return;

  if (!reportTime) {
    badge.hidden = true;
    age.textContent = "Report age unknown";
    return;
  }

  const minutes = Math.max(
    0,
    Math.round((Date.now() - reportTime.getTime()) / 60000)
  );
  const f = freshness(minutes);
  badge.hidden = false;
  badge.className = `tag ${f.css}`;
  badge.textContent = f.label;
  age.textContent = minutes === 0 ? "Reported just now" : `Reported ${ageText(minutes)}`;
  if (f.label === "Stale") age.textContent += " · old reading, treat with caution";
}

function formatCheckedAt(value) {
  if (!value) return "Not supplied";

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Time not supplied";

  return new Intl.DateTimeFormat("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Kolkata"
  }).format(date) + " IST";
}

async function loadReadings() {
  const status = $("status");
  const button = $("refresh");

  status.textContent = "Fetching the latest available report…";
  button.disabled = true;

  try {
    const response = await fetch(READINGS_URL, { cache: "no-store" });
    if (!response.ok) {
      throw new Error(`Endpoint returned HTTP ${response.status}`);
    }

    const data = await response.json();
    if (!Array.isArray(data.records) || data.records.length === 0) {
      throw new Error("No station readings were returned");
    }

    $("stationName").textContent =
      data.station || data.records[0].station || "Siliguri monitoring station";
    $("updatedAt").textContent = formatTimestamp(
      data.updatedAt || data.records[0].updatedAt
    );
    reportTime = parseStationTime(data.updatedAt || data.records[0].updatedAt);
    renderFreshness();
    $("savedAt").textContent = formatCheckedAt(data.savedAt);
    $("sourceLine").textContent =
      `${data.source || "CPCB via data.gov.in"} · ${data.city || "Siliguri"}, West Bengal`;

    const records = [...data.records].sort((a, b) => {
      const indexA = ORDER.indexOf(a.pollutant);
      const indexB = ORDER.indexOf(b.pollutant);
      return (indexA < 0 ? ORDER.length : indexA) -
             (indexB < 0 ? ORDER.length : indexB);
    });

    $("readings").replaceChildren(...records.map(makePollutantCard));
    status.textContent =
      `Showing ${records.length} pollutant readings from the latest saved station report.`;
  } catch (error) {
    status.textContent =
      `Could not load live readings (${error.message}). The ground locations are still shown; use the sample dashboard link below for sample readings.`;
  } finally {
    button.disabled = false;
  }
}

renderGrounds();

if ($("locate")) {
  $("locate").addEventListener("click", useMyLocation);
}

$("refresh").addEventListener("click", loadReadings);
loadReadings();
const practiceTime = document.getElementById("practiceTime");
const practiceTimeNote = document.getElementById("practiceTimeNote");

function updatePracticeTime() {
  practiceTimeNote.textContent =
    `Planned time: ${practiceTime.value}. The station reading shown is the latest available report, not an air-quality forecast for this time.`;
}

practiceTime.addEventListener("change", updatePracticeTime);
updatePracticeTime();
setInterval(renderFreshness, 60000);