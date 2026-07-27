// ---- Configuration ----
// Paste the Web App URL from your Apps Script deployment here (see SETUP.md).
const APPS_SCRIPT_URL = "https://script.google.com/macros/s/AKfycbwmHTe35k6W9U9r9TSJNECDEeVGBY1E7dhqrm4lsD-zUXoH-9dRzuihOQhYh2UBcvlMJw/exec";

const ALLOWED_EMAIL_DOMAINS = ["comfortdelgro.com", "cdgtaxi.com.sg"];

// Singapore bounding box (generous margin)
const SG_BOUNDS = { minLat: 1.13, maxLat: 1.48, minLng: 103.59, maxLng: 104.05 };

const ONEMAP_SEARCH_URL = "https://www.onemap.gov.sg/api/common/elastic/search";
const ONEMAP_TILE_URL = "https://www.onemap.gov.sg/maps/tiles/Default/{z}/{x}/{y}.png";

// ---- State ----
let map, originalMarker, correctedMarker;
let correctedLatLng = null;
let lastSearchLabel = "";

// ---- DOM refs ----
const searchForm = document.getElementById("searchForm");
const searchInput = document.getElementById("searchInput");
const searchStatus = document.getElementById("searchStatus");
const instructions = document.getElementById("instructions");
const confirmBar = document.getElementById("confirmBar");
const confirmBtn = document.getElementById("confirmBtn");
const modalBackdrop = document.getElementById("modalBackdrop");
const modalLatLng = document.getElementById("modalLatLng");
const emailInput = document.getElementById("emailInput");
const emailError = document.getElementById("emailError");
const remarksInput = document.getElementById("remarksInput");
const cancelBtn = document.getElementById("cancelBtn");
const confirmSubmitBtn = document.getElementById("confirmSubmitBtn");
const snackbar = document.getElementById("snackbar");

// ---- Map init ----
function initMap() {
  map = L.map("map", { zoomControl: true }).setView([1.3521, 103.8198], 12);

  L.tileLayer(ONEMAP_TILE_URL, {
    detectRetina: true,
    maxZoom: 21,
    maxNativeZoom: 19,
    minZoom: 11,
    attribution:
      '<img src="https://www.onemap.gov.sg/web-assets/images/logo/om_logo.png" style="height:20px;vertical-align:middle;" alt="OneMap"> ' +
      '<a href="https://www.onemap.gov.sg/" target="_blank" rel="noopener">OneMap</a> &copy; contributors | ' +
      '<a href="https://www.sla.gov.sg/" target="_blank" rel="noopener">Singapore Land Authority</a>',
  }).addTo(map);

  map.on("click", onMapClick);
}

// ---- Helpers ----
function isWithinSingapore(lat, lng) {
  return (
    lat >= SG_BOUNDS.minLat &&
    lat <= SG_BOUNDS.maxLat &&
    lng >= SG_BOUNDS.minLng &&
    lng <= SG_BOUNDS.maxLng
  );
}

function parseLatLng(text) {
  const match = text.trim().match(/^(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)$/);
  if (!match) return null;
  const lat = parseFloat(match[1]);
  const lng = parseFloat(match[2]);
  if (Number.isNaN(lat) || Number.isNaN(lng)) return null;
  return { lat, lng };
}

function setStatus(message, type) {
  searchStatus.textContent = message;
  searchStatus.className = "status-line" + (type ? " " + type : "");
}

function resetCorrection() {
  correctedLatLng = null;
  if (correctedMarker) {
    map.removeLayer(correctedMarker);
    correctedMarker = null;
  }
  confirmBar.hidden = true;
}

function clearOriginal() {
  if (originalMarker) {
    map.removeLayer(originalMarker);
    originalMarker = null;
  }
}

// ---- Search flow ----
searchForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  const raw = searchInput.value.trim();
  if (!raw) return;

  setStatus("Searching…", "");
  clearOriginal();
  resetCorrection();
  instructions.hidden = true;

  const directLatLng = parseLatLng(raw);

  try {
    let lat, lng, label;

    if (directLatLng) {
      if (!isWithinSingapore(directLatLng.lat, directLatLng.lng)) {
        setStatus("That location is outside Singapore. Please enter a Singapore location.", "error");
        return;
      }
      lat = directLatLng.lat;
      lng = directLatLng.lng;
      label = `${lat}, ${lng}`;
    } else {
      const result = await searchOneMap(raw);
      if (!result) {
        setStatus("No matching location found in Singapore. Try a different search.", "error");
        return;
      }
      lat = result.lat;
      lng = result.lng;
      label = result.label;
    }

    lastSearchLabel = label;
    placeOriginalMarker(lat, lng, label);
    setStatus(`Found: ${label}`, "ok");
    instructions.hidden = false;
  } catch (err) {
    console.error(err);
    setStatus("Something went wrong while searching. Please try again.", "error");
  }
});

async function searchOneMap(query) {
  const url = `${ONEMAP_SEARCH_URL}?searchVal=${encodeURIComponent(query)}&returnGeom=Y&getAddrDetails=Y&pageNum=1`;
  const res = await fetch(url);
  if (!res.ok) throw new Error("OneMap search request failed");
  const data = await res.json();
  if (!data.results || data.results.length === 0) return null;

  const top = data.results[0];
  const lat = parseFloat(top.LATITUDE);
  const lng = parseFloat(top.LONGITUDE);
  if (Number.isNaN(lat) || Number.isNaN(lng)) return null;
  if (!isWithinSingapore(lat, lng)) return null;

  const label = top.ADDRESS || top.SEARCHVAL || query;
  return { lat, lng, label };
}

function placeOriginalMarker(lat, lng, label) {
  map.setView([lat, lng], 18);
  originalMarker = L.marker([lat, lng], {
    icon: L.icon({
      iconUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png",
      iconRetinaUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png",
      shadowUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
      iconSize: [25, 41],
      iconAnchor: [12, 41],
      popupAnchor: [0, -41],
      className: "original-marker",
    }),
  })
    .addTo(map)
    .bindPopup(`Current location — as recorded<br>${label}`)
    .openPopup();
}

// ---- Map click => corrected marker ----
function onMapClick(e) {
  if (!originalMarker) {
    setStatus("Please search for a location first.", "error");
    return;
  }

  correctedLatLng = e.latlng;
  originalMarker.closePopup();

  if (correctedMarker) {
    correctedMarker.setLatLng(correctedLatLng);
  } else {
    correctedMarker = L.marker(correctedLatLng, {
      icon: L.icon({
        iconUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png",
        iconRetinaUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png",
        shadowUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
        iconSize: [25, 41],
        iconAnchor: [12, 41],
        popupAnchor: [0, -41],
        className: "corrected-marker",
      }),
    }).addTo(map);
  }
  correctedMarker.bindPopup("Corrected location").openPopup();
  confirmBar.hidden = false;
}

// ---- Confirm bar => open modal ----
confirmBtn.addEventListener("click", () => {
  if (!correctedLatLng) return;
  modalLatLng.textContent = `${correctedLatLng.lat.toFixed(6)}, ${correctedLatLng.lng.toFixed(6)}`;

  const savedEmail = localStorage.getItem("addressToolEmail");
  emailInput.value = savedEmail || "";
  remarksInput.value = "";
  emailError.hidden = true;

  modalBackdrop.hidden = false;
});

cancelBtn.addEventListener("click", () => {
  modalBackdrop.hidden = true;
});

modalBackdrop.addEventListener("click", (e) => {
  if (e.target === modalBackdrop) modalBackdrop.hidden = true;
});

// ---- Email validation ----
function isAllowedEmail(email) {
  const match = email.trim().match(/^[^\s@]+@([^\s@]+)$/);
  if (!match) return false;
  const domain = match[1].toLowerCase();
  return ALLOWED_EMAIL_DOMAINS.includes(domain);
}

// ---- Submit ----
confirmSubmitBtn.addEventListener("click", async () => {
  const email = emailInput.value.trim();

  if (!isAllowedEmail(email)) {
    emailError.textContent = `Please enter a valid company email (${ALLOWED_EMAIL_DOMAINS.map((d) => "@" + d).join(" or ")}).`;
    emailError.hidden = false;
    return;
  }
  emailError.hidden = true;

  confirmSubmitBtn.disabled = true;
  confirmSubmitBtn.textContent = "Sending…";

  const payload = {
    timestamp: new Date().toISOString(),
    email,
    searchInput: lastSearchLabel,
    originalLat: originalMarker ? originalMarker.getLatLng().lat : null,
    originalLng: originalMarker ? originalMarker.getLatLng().lng : null,
    correctedLat: correctedLatLng.lat,
    correctedLng: correctedLatLng.lng,
    remarks: remarksInput.value.trim(),
  };

  try {
    await fetch(APPS_SCRIPT_URL, {
      method: "POST",
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify(payload),
    });

    localStorage.setItem("addressToolEmail", email);
    modalBackdrop.hidden = true;
    showSnackbar("Updated Location Sent");
    resetCorrection();
  } catch (err) {
    console.error(err);
    emailError.textContent = "Could not send the update. Please check your connection and try again.";
    emailError.hidden = false;
  } finally {
    confirmSubmitBtn.disabled = false;
    confirmSubmitBtn.textContent = "Confirm Submission";
  }
});

// ---- Snackbar ----
let snackbarTimer = null;
function showSnackbar(message) {
  snackbar.textContent = message;
  snackbar.classList.add("show");
  clearTimeout(snackbarTimer);
  snackbarTimer = setTimeout(() => {
    snackbar.classList.remove("show");
  }, 3000);
}

// ---- Init ----
initMap();
