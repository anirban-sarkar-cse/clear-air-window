const READINGS_URL = "https://k7vpundukjaqotvs65t7zaudfi0ahici.lambda-url.ap-south-1.on.aws/";
const ORDER = ["PM2.5", "PM10", "NO2", "OZONE", "SO2", "NH3", "CO"];
const $ = (id) => document.getElementById(id);

function valueText(value) {
  return Number.isFinite(value) ? String(value) : "—";
}

function formatIstTimestamp(value) {
  const source = String(value || "").trim();
  const match = /^(\d{2})-(\d{2})-(\d{4}) (\d{2}):(\d{2}):(\d{2})$/.exec(source);
  const date = match
    ? new Date(`${match[3]}-${match[2]}-${match[1]}T${match[4]}:${match[5]}:${match[6]}+05:30`)
    : new Date(source);

  if (!Number.isFinite(date.getTime())) return "Time unavailable";

  const formatted = new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
    timeZone: "Asia/Kolkata",
  }).format(date);

  return `${formatted} IST`;
}

function makeCard(record) {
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
  range.innerHTML = `<dt>Minimum</dt><dd>${valueText(record.min)}</dd><dt>Maximum</dt><dd>${valueText(record.max)}</dd>`;
  card.append(heading, average, caption, range);
  return card;
}

async function loadReadings() {
  const status = $("status");
  const button = $("refresh");
  status.textContent = "Fetching the latest available report…";
  button.disabled = true;
  try {
    const response = await fetch(READINGS_URL, { cache: "no-store" });
    if (!response.ok) throw new Error(`Endpoint returned HTTP ${response.status}`);
    const data = await response.json();
    if (!Array.isArray(data.records) || data.records.length === 0) {
      throw new Error("No station readings were returned");
    }

    $("stationName").textContent = data.records[0].station || "Siliguri monitoring station";
    $("updatedAt").textContent = formatIstTimestamp(data.updatedAt || data.records[0].updatedAt);
    $("savedAt").textContent = formatIstTimestamp(data.savedAt);
    $("sourceLine").textContent = `${data.source || "CPCB via data.gov.in"} · ${data.city || "Siliguri"}, West Bengal`;

    const records = [...data.records].sort((a, b) => ORDER.indexOf(a.pollutant) - ORDER.indexOf(b.pollutant));
    const grid = $("readings");
    grid.replaceChildren(...records.map(makeCard));
    status.textContent = `Showing ${records.length} pollutant readings from the latest report.`;
  } catch (error) {
    status.textContent = `Could not load live readings (${error.message}). Use the sample dashboard link below while the feed is unavailable.`;
  } finally {
    button.disabled = false;
  }
}

$("refresh").addEventListener("click", loadReadings);
loadReadings();
