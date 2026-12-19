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
let captainLocation = null;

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

  const cards = GROUNDS.map((ground) => {
    const card = document.createElement("article");
    card.className = "ground-card";

    const heading = document.createElement("h3");
    heading.textContent = ground.name;

    const captainDistance = document.createElement("p");
    captainDistance.className = "ground-distance";
    captainDistance.textContent = captainLocation
      ? `${distanceKm(captainLocation, ground).toFixed(1)} km from your location`
      : "Allow location to see your distance";

    const stationDistance = document.createElement("p");
    stationDistance.className = "ground-distance";
    stationDistance.textContent =
      `${distanceKm(STATION, ground).toFixed(1)} km from Ward-32 station`;

    const coverage = document.createElement("p");
    coverage.className = "ground-coverage";
    coverage.textContent =
      "Uses the station reading shown above; no sensor at this ground.";

    const mapLink = document.createElement("a");
    mapLink.href = ground.mapUrl;
    mapLink.target = "_blank";
    mapLink.rel = "noopener noreferrer";
    mapLink.textContent = "Open in Google Maps";

    card.append(
      heading,
      captainDistance,
      stationDistance,
      coverage,
      mapLink
    );
    return card;
  });

  container.replaceChildren(...cards);
}

function renderRecommendation(grouped, selectedSlot) {
  const container = $("recommendationContent");
  if (!container) return;

  const closestGround = GROUNDS.reduce((closest, ground) =>
    distanceKm(STATION, ground) < distanceKm(STATION, closest)
      ? ground
      : closest
  );

  const stationDistance = distanceKm(STATION, closestGround).toFixed(1);
  const reports = grouped[selectedSlot] || [];
  const selectedTime = historyTimeSelect?.value || selectedSlot;

  const heading = document.createElement("h3");
  heading.textContent =
    `${closestGround.name} · ${stationDistance} km from Ward-32 station`;

  const details = document.createElement("p");

  if (reports.length > 0) {
    const average = Math.round(
      reports.reduce((sum, report) => sum + report.value, 0) / reports.length
    );
    const unit = reports.find((report) => report.unit)?.unit || "µg/m³";

    details.textContent =
      `${selectedTime}: historical PM2.5 average ${average} ${unit} ` +
      `from ${reports.length} distinct station reports.`;
  } else {
    details.textContent =
      `No saved PM2.5 reports are available for ${selectedTime} yet.`;
  }

  const note = document.createElement("p");
  note.className = "recommendation-note";
  note.textContent =
    "This identifies the closest monitoring coverage, not the cleanest ground. " +
    "All grounds use the same station data; historical readings are not a forecast.";

  container.replaceChildren(heading, details, note);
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
      captainLocation = {
      latitude: position.coords.latitude,
      longitude: position.coords.longitude
      };
      $("groundsNote").textContent =
      "Each card shows straight-line distance from your location and from the Ward-32 station. The station reading is shared across grounds; it is not measured at each ground.";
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
  caption.textContent = record.unit
  ? `Hourly average · ${record.unit}`
  : "Reported average · unit not supplied in response";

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

const HISTORY_URL =
  "https://ajflcrnmsx4fl3geqyj7cro5mq0yunfw.lambda-url.ap-south-1.on.aws/";
const historyTimeSelect = document.getElementById("practiceTime");
const historyStatus = document.getElementById("historyStatus");
const historyResults = document.getElementById("historyResults");

function getIndiaHour(date) {
  const parts = new Intl.DateTimeFormat("en-IN", {
    timeZone: "Asia/Kolkata",
    hour: "2-digit",
    hourCycle: "h23"
  }).formatToParts(date);

  return Number(parts.find((part) => part.type === "hour")?.value);
}

function getTimeSlot(hour) {
  if (hour >= 6 && hour < 9) return "Morning";
  if (hour >= 15 && hour < 17) return "Afternoon";
  if (hour >= 18 && hour < 20) return "Evening";
  return null;
}

function makeHistoryCard(slot, readings, selectedSlot) {
  const card = document.createElement("article");
  card.className = "history-card";

  if (slot === selectedSlot) {
    card.classList.add("selected-slot");
  }

  const heading = document.createElement("h3");
  heading.textContent = slot;

  const average = document.createElement("p");
  average.className = "history-average";

  const count = document.createElement("p");
  count.className = "history-detail";

  if (readings.length === 0) {
    average.textContent = "No saved readings";
    count.textContent = "No matching station reports in the history yet.";
  } else {
    const mean = Math.round(
      readings.reduce((total, reading) => total + reading.value, 0) /
      readings.length
    );

    const unit = readings[0].unit;
    average.textContent = `Average PM2.5: ${mean}${unit ? ` ${unit}` : ""}`;
    count.textContent =
  `${readings.length} distinct station report${readings.length === 1 ? "" : "s"}`;
  }

  card.append(heading, average, count);
  return card;
}

async function loadHistory() {
  historyStatus.textContent = "Loading saved station history…";
  historyResults.replaceChildren();
  const selectedSlot = selectedLabel.split(" ")[0];
  renderRecommendation(grouped, selectedSlot);

  try {
    const response = await fetch(`${HISTORY_URL}?limit=500`, {
      cache: "no-store"
    });

    if (!response.ok) {
      throw new Error(`History endpoint returned HTTP ${response.status}`);
    }

    const data = await response.json();
    const snapshots = Array.isArray(data.snapshots) ? data.snapshots : [];

    // Count each station report timestamp once. Hourly fetches can save the
    // same report more than once when the station has not published an update.
    const uniqueReports = new Map();

    for (const snapshot of snapshots) {
      const timestamp = snapshot.sourceReportedAtIso;
      if (!timestamp || !Array.isArray(snapshot.records)) continue;

      const reportDate = new Date(timestamp);
      if (Number.isNaN(reportDate.getTime())) continue;

      const hour = getIndiaHour(reportDate);
      const slot = getTimeSlot(hour);
      if (!slot) continue;

      const pm25 = snapshot.records.find(
        (record) => record.pollutant === "PM2.5"
      );

      const value = Number(pm25?.average);
      if (!Number.isFinite(value)) continue;

      uniqueReports.set(timestamp, {
        slot,
        value,
        unit: pm25.unit || "",
        reportDate
      });
    }

    const grouped = {
      Morning: [],
      Afternoon: [],
      Evening: []
    };

    for (const report of uniqueReports.values()) {
      grouped[report.slot].push(report);
    }

    const selectedLabel =
      historyTimeSelect?.selectedOptions[0]?.textContent || "";
    const selectedSlot = selectedLabel.split(" ")[0];

    const slots = ["Morning", "Afternoon", "Evening"];
    historyResults.replaceChildren(
      ...slots.map((slot) =>
        makeHistoryCard(slot, grouped[slot], selectedSlot)
      )
    );

    const total = uniqueReports.size;
    historyStatus.textContent = total
      ? `Comparing ${total} distinct station report${total === 1 ? "" : "s"} by report time in India Standard Time. These are historical readings, not a forecast.`
      : "No usable historical readings yet. The history table will fill when the source provides readings and the scheduled Lambda saves them.";
  } catch (error) {
    historyStatus.textContent =
      `Could not load reading history (${error.message}).`;
  }
}

historyTimeSelect?.addEventListener("change", loadHistory);
loadHistory();