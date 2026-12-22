// Clear Air Window
const READINGS_URL = "https://k7vpundukjaqotvs65t7zaudfi0ahici.lambda-url.ap-south-1.on.aws/";
const HISTORY_URL = "https://ajflcrnmsx4fl3geqyj7cro5mq0yunfw.lambda-url.ap-south-1.on.aws/";
const $ = (id) => document.getElementById(id);
const SLOTS = ["Morning", "Afternoon", "Evening"];
const GROUNDS = [
  { name: "Ila Pal Choudhury Playground", latitude: 26.7842775, longitude: 88.3687496, mapUrl: "https://maps.app.goo.gl/rJ5GaW4Yp5j8TKYq6" },
  { name: "Siliguri College Ground", latitude: 26.7111771, longitude: 88.4318242, mapUrl: "https://maps.app.goo.gl/eHDKgGRkKYMir4m47" },
  { name: "NBU Cricket Ground", latitude: 26.7126829, longitude: 88.3508099, mapUrl: "https://maps.app.goo.gl/DCm6mXDDykWfpQqt8" },
  { name: "Siliguri Cricket Stadium Ground", latitude: 26.7298469, longitude: 88.4012081, mapUrl: "https://maps.app.goo.gl/MGFdXbgWWF3q1BNh6" },
  { name: "Dagapur Ground", latitude: 26.7416198, longitude: 88.4029682, mapUrl: "https://maps.app.goo.gl/xMwDjo1P7aiCy54WA" },
  { name: "SIT Ground", latitude: 26.7677011, longitude: 88.3766611, mapUrl: "https://maps.app.goo.gl/mdnaajrbxX4rUzzcA" }
];

let captainLocation = null;
let comparisons = [];
let comparisonState = "loading";
let grouped = { Morning: [], Afternoon: [], Evening: [] };
let historyLoaded = false;


let mainStationReportedAt = null;

function updateMainFreshness() {
  const badge = $("mainFreshness");
  if (!badge) return;

  const age = currentFreshness({
    reportedAt: mainStationReportedAt
  });

  badge.className = `reference-badge ${age.label.toLowerCase()}`;

  badge.textContent = age.minutes === null
    ? "Freshness unknown"
    : `${age.label} · ${age.minutes} min old`;
}

function el(tag, text, className = "") {
  const node = document.createElement(tag);
  node.textContent = text;
  if (className) node.className = className;
  return node;
}

function formatTime(value) {
  if (!value) return "Time unavailable";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Time unavailable";
  return new Intl.DateTimeFormat("en-IN", {
    timeZone: "Asia/Kolkata", dateStyle: "medium", timeStyle: "short"
  }).format(date) + " IST";
}

function parseStationTime(value) {
  const match = String(value || "").match(/^(\d{2})-(\d{2})-(\d{4}) (\d{2}):(\d{2}):(\d{2})$/);
  if (!match) return null;
  const [, day, month, year, hour, minute, second] = match;
  return `${year}-${month}-${day}T${hour}:${minute}:${second}+05:30`;
}

function distanceKm(a, b) {
  const rad = n => n * Math.PI / 180;
  const h = Math.sin(rad(b.latitude - a.latitude) / 2) ** 2 +
    Math.cos(rad(a.latitude)) * Math.cos(rad(b.latitude)) *
    Math.sin(rad(b.longitude - a.longitude) / 2) ** 2;
  return 6371 * 2 * Math.atan2(Math.sqrt(h), Math.sqrt(Math.max(0, 1 - h)));
}

function getIndiaHour(date) {
  const parts = new Intl.DateTimeFormat("en-IN", {
    timeZone: "Asia/Kolkata", hour: "2-digit", hourCycle: "h23"
  }).formatToParts(date);
  return Number(parts.find(p => p.type === "hour")?.value);
}

function getTimeSlot(hour) {
  if (hour >= 6 && hour < 9) return "Morning";
  if (hour >= 15 && hour < 17) return "Afternoon";
  if (hour >= 18 && hour < 20) return "Evening";
  return null;
}

function averageFor(slot) {
  const reports = grouped[slot] || [];
  return reports.length ? reports.reduce((sum, r) => sum + r, 0) / reports.length : null;
}

// Recalculate age from the source timestamp whenever the cards are drawn.
function currentFreshness(station) {
  const time = Date.parse(station.reportedAt);
  if (!Number.isFinite(time) || time > Date.now()) return { label: "Unknown", minutes: null };
  const minutes = Math.floor((Date.now() - time) / 60000);
  return { label: minutes <= 60 ? "Fresh" : minutes <= 180 ? "Aging" : "Stale", minutes };
}

function usableStation(station) {
  const age = currentFreshness(station);
  return Number.isFinite(station.distanceKm) && station.distanceKm <= 10 &&
    (age.label === "Fresh" || age.label === "Aging") &&
    Number.isFinite(station.pm25) && station.pm25 >= 0;
}

function selectStation(comparison) {
  return (comparison?.stationsCompared || []).filter(usableStation).sort((a, b) => {
    const priority = s => currentFreshness(s).label === "Fresh" ? 0 : 1;
    return priority(a) - priority(b) || a.distanceKm - b.distanceKm;
  })[0] || null;
}

function renderGrounds() {
  const container = $("grounds");
  if (!container) return;

  const grounds = [...GROUNDS].sort((a, b) =>
    captainLocation
      ? distanceKm(captainLocation, a) - distanceKm(captainLocation, b)
      : 0
  );

  container.replaceChildren(...grounds.map(ground => {
    const card = el("article", "", "ground-card");

    card.append(el("h3", ground.name));

    if (captainLocation) {
      card.append(
        el("p",
          `${distanceKm(captainLocation, ground).toFixed(1)} km from you`,
          "ground-distance"
        )
      );
    }

    const comparison = comparisons.find(c =>
      c.ground === ground.name ||
      (ground.name.startsWith("NBU Cricket Ground") &&
        c.ground === "NBU Cricket Ground")
    );

    if (comparisonState !== "ready") {
      card.append(
        el("p",
          comparisonState === "loading"
            ? "Loading station comparisons…"
            : "Station comparisons unavailable. Try refreshing.",
          "ground-coverage"
        )
      );
    } else if (!comparison) {
      card.append(el("p", "No comparison returned.", "ground-coverage"));
    } else {
      const selected = selectStation(comparison);

      card.append(
        el("p",
          selected ? "Station reference available" : "Insufficient recent nearby data",
          "ground-distance"
        )
      );

      for (const station of comparison.stationsCompared || []) {
        const age = currentFreshness(station);
        const block = el("div", "", "station-comparison");

        block.append(el("h4", station.stationName));

        block.append(
          el("p", `${station.distanceKm.toFixed(1)} km from ground`)
        );

        block.append(
          el("p", `PM2.5: ${station.pm25} ${station.unit || "(unit unavailable)"}`)
        );

        block.append(
          el("p", `Reported ${formatTime(station.reportedAt)}`)
        );

        // Colour depends on freshness status
        block.append(
          el("p",
            age.minutes === null
              ? "Freshness unknown"
              : `${age.label} · ${age.minutes} min old`,
            `freshness-badge ${age.label.toLowerCase()}`
          )
        );

        block.append(
          el("p",
            selected?.stationId === station.stationId
              ? "Selected reference"
              : !usableStation(station)
                ? "Outside distance or freshness limits"
                : "Alternative reference",
            "ground-coverage"
          )
        );

        card.append(block);
      }
    }

    const link = el("a", "Open in Google Maps");
    link.href =
      `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(ground.name)}`;
    link.target = "_blank";
    link.rel = "noopener noreferrer";

    card.append(link);
    return card;
  }));
}

function renderRecommendation() {
  const container = $("recommendationContent");
  if (!container) return;

  const selected = $("practiceTime")?.value || "Morning";
  const average = averageFor(selected);

  const heading = el("h3", `${selected} practice window`);

  const history = el(
    "p",
    average === null
      ? "No historical average available for this time."
      : `Historical PM2.5 average: ${average.toFixed(1)} µg/m³`
  );

  if (comparisonState === "loading") {
    container.replaceChildren(
      heading,
      history,
      el("p", "Loading station comparisons…")
    );
    return;
  }

  if (comparisonState === "error") {
    container.replaceChildren(
      heading,
      history,
      el("p", "Station comparison is unavailable. Please refresh.")
    );
    return;
  }

  const candidates = comparisons
    .map(c => ({
      ground: c.ground,
      station: selectStation(c)
    }))
    .filter(c => c.station)
    .sort((a, b) => {
      const priority = s =>
        currentFreshness(s).label === "Fresh" ? 0 : 1;

      return priority(a.station) - priority(b.station) ||
        a.station.distanceKm - b.station.distanceKm;
    });

  if (!candidates.length) {
    container.replaceChildren(
      heading,
      history,
      el("h3", "Ground coverage unavailable"),
      el(
        "p",
        "No station currently meets the 10 km distance and 180-minute freshness limits."
      ),
      el(
        "p",
        "You can still explore historical practice times and view station timestamps in the ground cards below.",
        "recommendation-note"
      )
    );
    return;
  }

  const best = candidates[0];
  const age = currentFreshness(best.station);

  container.replaceChildren(
    heading,
    history,
    el("h3", best.ground),
    el(
      "p",
      `${best.station.stationName} · ${best.station.distanceKm.toFixed(1)} km`
    ),
    el(
      "p",
      `PM2.5: ${best.station.pm25} ${best.station.unit} · ${age.label}`
    ),
    el(
      "p",
      `Reported ${formatTime(best.station.reportedAt)}`
    ),
    el(
      "p",
      "This ground has the best qualifying station coverage. Historical readings cannot predict future practice conditions.",
      "recommendation-note"
    )
  );
}

function renderHistory() {
  const container = $("historyResults");
  if (!container) return;
  const selected = $("practiceTime")?.value;
  container.replaceChildren(...SLOTS.map(slot => {
    const card = el("article", "", "history-card");
    if (slot === selected) card.classList.add("selected-slot");
    const avg = averageFor(slot);
    card.append(el("h3", slot), el("p", avg === null ? "No saved readings" : `${avg.toFixed(1)} µg/m³`, "history-average"));
    if (avg !== null) card.append(el("p", `${grouped[slot].length} distinct reports`, "history-detail"));
    return card;
  }));
}

function renderBestTime() {
  const container = $("bestTimeContent");
  if (!container) return;
  const ranked = SLOTS.map(slot => ({ slot, avg: averageFor(slot) }))
    .filter(x => x.avg !== null).sort((a, b) => a.avg - b.avg);
  if (!ranked.length) { container.textContent = "No historical reports available to compare."; return; }
  const best = ranked[0];
  const ties = ranked.filter(x => Math.abs(x.avg - best.avg) < 0.000001);
  container.replaceChildren(
    el("h3", `${ties.map(x => x.slot).join(", ")} — lowest observed PM2.5`),
    el("p", `${best.avg.toFixed(1)} µg/m³ for ${best.slot} across ${grouped[best.slot].length} reports.`),
    el("p", ranked.length < 3 ? "Some windows lack reports. Comparison is incomplete." : "Historical observations only. Check current conditions before practice.", "recommendation-note")
  );
}

function updatePracticeTime() {
  const selected = $("practiceTime")?.value;
  if ($("practiceTimeNote")) $("practiceTimeNote").textContent = `${selected} selected. Historical readings describe past conditions.`;
  renderHistory();
  renderRecommendation();
}

async function loadHistory() {
  if (!$("historyStatus")) return;
  $("historyStatus").textContent = "Loading saved station history…";
  try {
    const response = await fetch(`${HISTORY_URL}?limit=500`, { cache: "no-store" });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const data = await response.json();
    const unique = new Map();
    for (const snapshot of data.snapshots || []) {
      if (!snapshot.sourceReportedAtIso || !Array.isArray(snapshot.records)) continue;
      const date = new Date(snapshot.sourceReportedAtIso);
      if (Number.isNaN(date.getTime())) continue;
      const slot = getTimeSlot(getIndiaHour(date));
      const record = snapshot.records.find(r => r.pollutant === "PM2.5");
      if (!slot || record?.average == null || record.average === "") continue;
      const value = Number(record.average);
      if (Number.isFinite(value) && value >= 0 && (!record.unit || ["µg/m³", "μg/m³", "ug/m3"].includes(record.unit))) {
        unique.set(date.toISOString(), { slot, value });
      }
    }
    grouped = { Morning: [], Afternoon: [], Evening: [] };
    for (const report of unique.values()) grouped[report.slot].push(report.value);
    historyLoaded = true;
    $("historyStatus").textContent = unique.size ? `Comparing ${unique.size} distinct reports.` : "No matching historical reports available yet.";
    renderHistory(); renderBestTime(); renderRecommendation();
  } catch (error) {
    historyLoaded = false;
    $("historyStatus").textContent = `Could not load history (${error.message}).`;
    if ($("bestTimeContent")) $("bestTimeContent").textContent = "Historical comparison unavailable.";
  }
}

function syncPrimaryStation() {
  const station = comparisons
    .flatMap(c => c.stationsCompared || [])
    .find(s => Number(s.stationId) === 5648);

  if (!station?.reportedAt) return;

  mainStationReportedAt = station.reportedAt;
  $("stationName").textContent = station.stationName;
  $("mainPm25").textContent =
  station.pm25 == null
    ? "PM2.5: Unavailable"
    : `PM2.5: ${station.pm25} ${station.unit || "µg/m³"}`;
  $("updatedAt").textContent = formatTime(station.reportedAt);
  updateMainFreshness();
}

async function loadReadings() {
  if (!$("refresh")) return;

  $("refresh").disabled = true;
  $("status").textContent = "Loading latest reading…";

  try {
    const response = await fetch(READINGS_URL, { cache: "no-store" });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);

    const data = await response.json();
    if (!Array.isArray(data.records) || !data.records.length) {
      throw new Error("No saved readings");
    }

    $("stationName").textContent =
      data.station || data.records[0].station || "Siliguri station";

    $("sourceLine").textContent = data.source || "OpenAQ · Siliguri";

    mainStationReportedAt =
      data.updatedAtIso ||
      data.sourceReportedAtIso ||
      parseStationTime(data.updatedAt || data.records[0].updatedAt);

    $("updatedAt").textContent = formatTime(mainStationReportedAt);
    $("savedAt").textContent = formatTime(data.savedAt);

    $("readings").replaceChildren(...data.records.map(record => {
      const card = el("article", "", "card");
      card.append(
        el("h3", record.pollutant || "Pollutant"),
        el("p", record.average == null ? "—" : String(record.average), "average"),
        el("p", `Reported average · ${record.unit || "unit unavailable"}`, "caption")
      );
      return card;
    }));

    // Use the comparison timestamp when available.
    if (comparisonState === "ready") syncPrimaryStation();
    else updateMainFreshness();

    $("status").textContent = "Latest saved station report loaded.";
  } catch (error) {
    $("status").textContent = `Could not load latest reading (${error.message}).`;
  } finally {
    $("refresh").disabled = false;
  }
}

function renderOtherStations(comparisons) {
  const container = $("otherStations");
  if (!container) return;

  const stations = new Map();

  for (const comparison of comparisons) {
    for (const station of comparison.stationsCompared || []) {
      // Ward-32 already appears in the main station card.
      if (station.stationId !== 5648) {
        stations.set(station.stationId, station);
      }
    }
  }

  if (!stations.size) {
    container.textContent = "No additional station readings available.";
    return;
  }

  const cards = [...stations.values()].map(station => {
    const card = el("article", "", "reference-card");
    const age = currentFreshness(station);

    card.append(
      el("h3", station.stationName),
      el("p", `PM2.5: ${station.pm25} ${station.unit || ""}`, "reference-value"),
      el("p", `Reported ${formatTime(station.reportedAt)}`),
      el("p", age.minutes === null
        ? "Report age unknown"
        : `${age.label} · ${age.minutes} min old`,
        `reference-badge ${age.label.toLowerCase()}`
      )
    );

    return card;
  });

  container.replaceChildren(...cards);
}

async function loadComparisons() {
  comparisonState = "loading";
  renderGrounds();
  renderRecommendation();

  try {
    const response = await fetch(`${READINGS_URL}?view=comparison`, {
      cache: "no-store"
    });

    if (!response.ok) throw new Error(`HTTP ${response.status}`);

    const data = await response.json();
    if (!Array.isArray(data.comparisons)) {
      throw new Error("Comparison data missing");
    }

    comparisons = data.comparisons;
    comparisonState = "ready";

    syncPrimaryStation();
    renderOtherStations(comparisons);
  } catch (error) {
    comparisons = [];
    comparisonState = "error";
  }

  renderGrounds();
  renderRecommendation();
}

function useMyLocation() {
  const status = $("locationStatus");
  const button = $("locate");
  if (!navigator.geolocation) { status.textContent = "Location unavailable."; return; }
  button.disabled = true;
  status.textContent = "Requesting location permission…";
  navigator.geolocation.getCurrentPosition(position => {
    captainLocation = { latitude: position.coords.latitude, longitude: position.coords.longitude };
    status.textContent = "Grounds sorted by straight-line distance from your location.";
    renderGrounds(); button.disabled = false;
  }, () => {
    status.textContent = "Location unavailable. Check browser permission and try again.";
    button.disabled = false;
  }, { timeout: 15000, maximumAge: 60000 });
}

$("practiceTime")?.addEventListener("change", updatePracticeTime);
$("locate")?.addEventListener("click", useMyLocation);
$("refresh")?.addEventListener("click", () => { loadReadings(); loadHistory(); loadComparisons(); });
updatePracticeTime();
loadReadings();
loadHistory();
loadComparisons();
// Update freshness badges every minute
setInterval(() => {
  updateMainFreshness();
  renderGrounds();
  renderRecommendation();

  if (comparisonState === "ready") {
    renderOtherStations(comparisons);
  }
}, 60000);

// Fetch updated station readings every 30 minutes
setInterval(() => {
  if (comparisonState !== "loading") {
    loadReadings();
    loadComparisons();
    loadHistory();
  }
}, 30 * 60 * 1000);
