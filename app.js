const READINGS_URL =
  "https://k7vpundukjaqotvs65t7zaudfi0ahici.lambda-url.ap-south-1.on.aws/";

const HISTORY_URL =
  "https://ajflcrnmsx4fl3geqyj7cro5mq0yunfw.lambda-url.ap-south-1.on.aws/";

const $ = (id) => document.getElementById(id);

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

const SLOTS = ["Morning", "Afternoon", "Evening"];

let captainLocation = null;
let grouped = {
  Morning: [],
  Afternoon: [],
  Evening: []
};

let historyLoaded = false;

function distanceKm(from, to) {
  const rad = (degrees) => degrees * Math.PI / 180;
  const lat1 = rad(from.latitude);
  const lat2 = rad(to.latitude);
  const dLat = rad(to.latitude - from.latitude);
  const dLon = rad(to.longitude - from.longitude);

  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1) * Math.cos(lat2) *
    Math.sin(dLon / 2) ** 2;

  return 6371 * 2 *
    Math.atan2(Math.sqrt(a), Math.sqrt(Math.max(0, 1 - a)));
}

function makeElement(tag, text, className = "") {
  const element = document.createElement(tag);
  element.textContent = text;
  if (className) element.className = className;
  return element;
}

function formatTime(value) {
  if (!value) return "Time unavailable";

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Time unavailable";

  return new Intl.DateTimeFormat("en-IN", {
    timeZone: "Asia/Kolkata",
    dateStyle: "medium",
    timeStyle: "short"
  }).format(date) + " IST";
}

function parseStationTime(value) {
  if (!value) return null;

  const match = String(value).match(
    /^(\d{2})-(\d{2})-(\d{4}) (\d{2}):(\d{2}):(\d{2})$/
  );

  if (!match) return null;

  const [, day, month, year, hour, minute, second] = match;

  return `${year}-${month}-${day}T${hour}:${minute}:${second}+05:30`;
}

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

function averageFor(slot) {
  const reports = grouped[slot] || [];
  if (!reports.length) return null;

  return reports.reduce((sum, report) => sum + report.value, 0)
    / reports.length;
}

function closestStationGround() {
  return [...GROUNDS].sort(
    (a, b) => distanceKm(STATION, a) - distanceKm(STATION, b)
  )[0];
}

function renderGrounds() {
  const container = $("grounds");
  if (!container) return;

  const ordered = [...GROUNDS].sort((a, b) => {
    const origin = captainLocation || STATION;
    return distanceKm(origin, a) - distanceKm(origin, b);
  });

  const cards = ordered.map((ground) => {
    const card = document.createElement("article");
    card.className = "ground-card";

    card.append(
      makeElement("h3", ground.name),
      makeElement(
        "p",
        `${distanceKm(STATION, ground).toFixed(1)} km from station`,
        "ground-distance"
      )
    );

    if (captainLocation) {
      card.append(
        makeElement(
          "p",
          `${distanceKm(captainLocation, ground).toFixed(1)} km from you`,
          "ground-distance"
        )
      );
    }

    card.append(
      makeElement(
        "p",
        "Station reference only. No sensor at this ground.",
        "ground-coverage"
      )
    );

    const link = makeElement("a", "Open in Google Maps");
    link.href = ground.mapUrl;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    card.append(link);

    return card;
  });

  container.replaceChildren(...cards);
}

function renderHistory() {
  const selected = $("practiceTime").value;

  const cards = SLOTS.map((slot) => {
    const card = document.createElement("article");
    card.className = "history-card";

    if (slot === selected) card.classList.add("selected-slot");

    const average = averageFor(slot);

    card.append(makeElement("h3", slot));

    if (average === null) {
      card.append(
        makeElement("p", "No saved readings", "history-average")
      );
    } else {
      card.append(
        makeElement(
          "p",
          `${average.toFixed(1)} µg/m³`,
          "history-average"
        ),
        makeElement(
          "p",
          `${grouped[slot].length} distinct station reports`,
          "history-detail"
        )
      );
    }

    return card;
  });

  $("historyResults").replaceChildren(...cards);
}

function renderBestTime() {
  const container = $("bestTimeContent");

  const ranked = SLOTS
    .map((slot) => ({
      slot,
      average: averageFor(slot),
      count: grouped[slot].length
    }))
    .filter((item) => item.average !== null)
    .sort((a, b) => a.average - b.average);

  if (!ranked.length) {
    container.textContent =
      "No historical reports are available to compare yet.";
    return;
  }

  const best = ranked[0];
  const ties = ranked.filter(
    (item) => Math.abs(item.average - best.average) < 0.000001
  );

  const heading = makeElement(
    "h3",
    ties.length > 1
      ? `Joint lowest observed: ${ties.map((item) => item.slot).join(", ")}`
      : `${best.slot} — lowest observed PM2.5`
  );

  const detail = makeElement(
    "p",
    `Average ${best.average.toFixed(1)} µg/m³ across ` +
    `${best.count} distinct station reports.`
  );

  const note = makeElement(
    "p",
    ranked.length < 3
      ? "Some time windows have no reports. The comparison is incomplete."
      : "Based on available historical reports. Check the latest conditions before practice.",
    "recommendation-note"
  );

  container.replaceChildren(heading, detail, note);
}

function renderRecommendation() {
  const container = $("recommendationContent");
  const selected = $("practiceTime").value;
  const ground = closestStationGround();
  const average = averageFor(selected);

  const heading = makeElement(
    "h3",
    `${selected} · ${ground.name}`
  );

  const coverage = makeElement(
    "p",
    `${distanceKm(STATION, ground).toFixed(1)} km from the monitoring station.`
  );

  let detailText = "History is loading…";

  if (historyLoaded) {
    detailText = average === null
      ? `No saved PM2.5 reports for ${selected}.`
      : `${selected} historical average: ${average.toFixed(1)} µg/m³ ` +
        `from ${grouped[selected].length} distinct reports.`;
  }

  const detail = makeElement("p", detailText);

  const note = makeElement(
    "p",
    "This ground has the closest station coverage among the listed grounds. " +
    "Ground-level air quality has not been measured here.",
    "recommendation-note"
  );

  container.replaceChildren(heading, coverage, detail, note);
}

function updatePracticeTime() {
  const selected = $("practiceTime").value;

  $("practiceTimeNote").textContent =
    `${selected} selected. Showing historical station readings for this window.`;

  renderHistory();
  renderRecommendation();
}

async function loadHistory() {
  $("historyStatus").textContent = "Loading saved station history…";

  try {
    const response = await fetch(`${HISTORY_URL}?limit=500`, {
      cache: "no-store"
    });

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }

    const data = await response.json();
    const snapshots = Array.isArray(data.snapshots) ? data.snapshots : [];
    const unique = new Map();

    for (const snapshot of snapshots) {
      const timestamp = snapshot.sourceReportedAtIso;
      if (!timestamp || !Array.isArray(snapshot.records)) continue;

      const date = new Date(timestamp);
      if (Number.isNaN(date.getTime())) continue;

      const slot = getTimeSlot(getIndiaHour(date));
      if (!slot) continue;

      const record = snapshot.records.find(
        (item) => item.pollutant === "PM2.5"
      );

      if (!record || record.average == null || record.average === "") continue;

      const value = Number(record.average);
      if (!Number.isFinite(value) || value < 0) continue;

      unique.set(date.toISOString(), { slot, value });
    }

    grouped = {
      Morning: [],
      Afternoon: [],
      Evening: []
    };

    for (const report of unique.values()) {
      grouped[report.slot].push(report);
    }

    historyLoaded = true;

    const count = unique.size;

    $("historyStatus").textContent = count
      ? `Comparing ${count} distinct reports in the selected time windows.`
      : "No matching historical reports are available yet.";

    renderHistory();
    renderBestTime();
    renderRecommendation();

  } catch (error) {
    $("historyStatus").textContent =
      `Could not load history (${error.message}).`;

    $("bestTimeContent").textContent =
      "Historical comparison is temporarily unavailable.";
  }
}

async function loadReadings() {
  $("refresh").disabled = true;
  $("status").textContent = "Fetching latest saved reading…";

  try {
    const response = await fetch(READINGS_URL, {
      cache: "no-store"
    });

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }

    const data = await response.json();

    if (!Array.isArray(data.records) || !data.records.length) {
      throw new Error("No station readings found");
    }

    $("stationName").textContent =
      data.station || data.records[0].station || "Siliguri station";

    $("sourceLine").textContent =
      data.source || "OpenAQ · Siliguri";

    const reportIso =
      data.updatedAtIso || data.sourceReportedAtIso ||
      parseStationTime(data.updatedAt || data.records[0].updatedAt);

    $("updatedAt").textContent =
      reportIso ? formatTime(reportIso) : (data.updatedAt || "Time unavailable");

    $("savedAt").textContent = formatTime(data.savedAt);

    const cards = data.records.map((record) => {
      const card = document.createElement("article");
      card.className = "card";

      card.append(
        makeElement("h3", record.pollutant || "Pollutant"),
        makeElement(
          "p",
          record.average == null ? "—" : String(record.average),
          "average"
        ),
        makeElement(
          "p",
          `Reported average · ${record.unit || "unit unavailable"}`,
          "caption"
        )
      );

      return card;
    });

    $("readings").replaceChildren(...cards);
    $("status").textContent = "Latest saved station report loaded.";

  } catch (error) {
    $("status").textContent =
      `Could not load the latest reading (${error.message}).`;
  } finally {
    $("refresh").disabled = false;
  }
}

function useMyLocation() {
  if (!navigator.geolocation) {
    $("locationStatus").textContent =
      "Location is unavailable in this browser.";
    return;
  }

  $("locate").disabled = true;
  $("locationStatus").textContent = "Requesting location permission…";

  navigator.geolocation.getCurrentPosition(
    (position) => {
      captainLocation = {
        latitude: position.coords.latitude,
        longitude: position.coords.longitude
      };

      $("locationStatus").textContent =
        "Grounds sorted by straight-line distance from your location.";

      $("groundsNote").textContent =
        "Distances are measured from your location and the monitoring station.";

      renderGrounds();
      $("locate").disabled = false;
    },
    () => {
      $("locationStatus").textContent =
        "Location unavailable. Check browser permission and try again.";
      $("locate").disabled = false;
    },
    {
      timeout: 15000,
      maximumAge: 60000
    }
  );
}

$("practiceTime").addEventListener("change", updatePracticeTime);
$("locate").addEventListener("click", useMyLocation);

$("refresh").addEventListener("click", () => {
  loadReadings();
  loadHistory();
});

renderGrounds();
updatePracticeTime();
loadReadings();
loadHistory();