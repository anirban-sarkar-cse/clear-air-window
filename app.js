const READINGS_URL =
  "https://k7vpundukjaqotvs65t7zaudfi0ahici.lambda-url.ap-south-1.on.aws/";

const ORDER = ["PM2.5", "PM10", "NO2", "OZONE", "SO2", "NH3", "CO"];

// Approximate coordinates for the Ward-32 Bapupara monitoring station.
const STATION = {
  latitude: 26.6879226,
  longitude: 88.4152495
};

// Ground coordinates came from the Google Maps links.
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

function valueText(value) {
  return Number.isFinite(value) ? String(value) : "—";
}

function distanceKm(from, to) {
  const toRadians = (degrees) => degrees * Math.PI / 180;
  const earthRadiusKm = 6371;

  const lat1 = toRadians(from.latitude);
  const lat2 = toRadians(to.latitude);
  const latitudeDifference = toRadians(to.latitude - from.latitude);
  const longitudeDifference = toRadians(to.longitude - from.longitude);

  const a =
    Math.sin(latitudeDifference / 2) ** 2 +
    Math.cos(lat1) * Math.cos(lat2) *
    Math.sin(longitudeDifference / 2) ** 2;

  return earthRadiusKm * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function renderGrounds() {
  const container = $("grounds");

  const cards = GROUNDS.map((ground) => {
    const distance = distanceKm(STATION, ground).toFixed(1);
    const card = document.createElement("article");
    card.className = "ground-card";

    const heading = document.createElement("h3");
    heading.textContent = ground.name;

    const distanceText = document.createElement("p");
    distanceText.className = "ground-distance";
    distanceText.textContent = `${distance} km from monitoring station`;

    const coverage = document.createElement("p");
    coverage.className = "ground-coverage";
    coverage.textContent = "Uses the same station reading shown below; no sensor at this ground.";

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

function formatTimestamp(value) {
  if (!value) return "Time not supplied";

  // Source time is in the form DD-MM-YYYY HH:mm:ss and is reported in IST.
  const match = value.match(
    /^(\d{2})-(\d{2})-(\d{4}) (\d{2}):(\d{2}):(\d{2})$/
  );

  if (!match) return `${value} (IST)`;

  const [, day, month, year, hour, minute] = match;
  const date = new Date(
    Number(year),
    Number(month) - 1,
    Number(day),
    Number(hour),
    Number(minute)
  );

  return new Intl.DateTimeFormat("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Kolkata"
  }).format(date) + " IST";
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
    $("savedAt").textContent = formatCheckedAt(data.savedAt);
    $("sourceLine").textContent =
      `${data.source || "CPCB via data.gov.in"} · ${data.city || "Siliguri"}, West Bengal`;

    const records = [...data.records].sort((a, b) => {
      const indexA = ORDER.indexOf(a.pollutant);
      const indexB = ORDER.indexOf(b.pollutant);
      return (indexA === -1 ? ORDER.length : indexA) -
             (indexB === -1 ? ORDER.length : indexB);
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
$("refresh").addEventListener("click", loadReadings);
loadReadings();