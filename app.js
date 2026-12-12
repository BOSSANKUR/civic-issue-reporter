(() => {
  const STORAGE_KEY = "civicpulse_incidents_v1";
  const VOTES_KEY = "civicpulse_votes_v1";
  const DEFAULT_CENTER = [28.6139, 77.209];

  const SEVERITY_WEIGHT = {
    Critical: 4,
    High: 3,
    Medium: 2,
    Low: 1,
  };

  const STATUS_COLOR = {
    Reported: "#ef4444",
    "In Progress": "#f59e0b",
    Resolved: "#10b981",
  };

  const SEED_INCIDENTS = [
    {
      id: "INC-1041",
      title: "Burst water main flooding walkway",
      category: "Utilities",
      severity: "Critical",
      status: "In Progress",
      locationName: "Science Block East Entrance",
      description:
        "Pressurized pipe leak creating ankle-deep water near electrical junction box. Maintenance crew notified.",
      lat: 28.6152,
      lng: 77.2115,
      votes: 24,
      createdAt: Date.now() - 1000 * 60 * 55,
      photo: null,
    },
    {
      id: "INC-1040",
      title: "Three streetlights out along North Gate road",
      category: "Safety",
      severity: "High",
      status: "Reported",
      locationName: "North Gate Pedestrian Path",
      description:
        "Pitch-dark stretch after 7 PM near the bus bay. Needs urgent bulb/breaker inspection.",
      lat: 28.6174,
      lng: 77.2072,
      votes: 18,
      createdAt: Date.now() - 1000 * 60 * 140,
      photo: null,
    },
    {
      id: "INC-1039",
      title: "Campus Wi-Fi access point offline on 2nd floor",
      category: "IT & Network",
      severity: "Medium",
      status: "Reported",
      locationName: "Central Library - Reading Hall B",
      description:
        "SSID disconnects every 2 minutes; affecting ~40 students preparing for exams.",
      lat: 28.6126,
      lng: 77.2065,
      votes: 11,
      createdAt: Date.now() - 1000 * 60 * 260,
      photo: null,
    },
    {
      id: "INC-1038",
      title: "Deep pothole at delivery lane turn",
      category: "Infrastructure",
      severity: "High",
      status: "Reported",
      locationName: "Hostel Sector C Turnaround",
      description:
        "Hazard for cyclists and two-wheelers, especially during evening rush.",
      lat: 28.6108,
      lng: 77.2128,
      votes: 9,
      createdAt: Date.now() - 1000 * 60 * 480,
      photo: null,
    },
    {
      id: "INC-1037",
      title: "Overflowing recycling bins cleared & sanitized",
      category: "Sanitation",
      severity: "Low",
      status: "Resolved",
      locationName: "Student Cafeteria Plaza",
      description:
        "Bins emptied and extra weekend pickup schedule added by sanitation team.",
      lat: 28.6135,
      lng: 77.2094,
      votes: 6,
      createdAt: Date.now() - 1000 * 60 * 900,
      photo: null,
    },
  ];

  // State
  let incidents = loadIncidents();
  let votedIds = loadVotes();
  let isAdminMode = false;
  let selectedId = null;
  let pendingPhotoDataUrl = null;
  let pickedCoords = { lat: DEFAULT_CENTER[0], lng: DEFAULT_CENTER[1] };

  // Maps
  let mainMap = null;
  let markersLayer = null;
  const markerById = new Map();
  let pickerMap = null;
  let pickerMarker = null;

  // DOM Elements
  const citizenModeBtn = document.getElementById("citizenModeBtn");
  const adminModeBtn = document.getElementById("adminModeBtn");
  const openReportModalBtn = document.getElementById("openReportModalBtn");
  const reportModal = document.getElementById("reportModal");
  const closeModalBtn = document.getElementById("closeModalBtn");
  const cancelModalBtn = document.getElementById("cancelModalBtn");
  const reportForm = document.getElementById("reportForm");

  const searchInput = document.getElementById("searchInput");
  const categoryFilter = document.getElementById("categoryFilter");
  const severityFilter = document.getElementById("severityFilter");
  const statusFilter = document.getElementById("statusFilter");
  const sortFilter = document.getElementById("sortFilter");

  const incidentList = document.getElementById("incidentList");
  const feedCountText = document.getElementById("feedCountText");
  const exportCsvBtn = document.getElementById("exportCsvBtn");
  const resetDemoBtn = document.getElementById("resetDemoBtn");

  const kpiTotal = document.getElementById("kpiTotal");
  const kpiReported = document.getElementById("kpiReported");
  const kpiProgress = document.getElementById("kpiProgress");
  const kpiResolved = document.getElementById("kpiResolved");

  const issuePhoto = document.getElementById("issuePhoto");
  const photoPreviewWrap = document.getElementById("photoPreviewWrap");
  const photoPreviewImg = document.getElementById("photoPreviewImg");
  const removePhotoBtn = document.getElementById("removePhotoBtn");
  const useMyLocationBtn = document.getElementById("useMyLocationBtn");
  const coordsReadout = document.getElementById("coordsReadout");
  const toastEl = document.getElementById("toast");

  function loadIncidents() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(SEED_INCIDENTS));
        return structuredClone(SEED_INCIDENTS);
      }
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : structuredClone(SEED_INCIDENTS);
    } catch {
      return structuredClone(SEED_INCIDENTS);
    }
  }

  function saveIncidents() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(incidents));
  }

  function loadVotes() {
    try {
      const raw = localStorage.getItem(VOTES_KEY);
      return new Set(raw ? JSON.parse(raw) : []);
    } catch {
      return new Set();
    }
  }

  function saveVotes() {
    localStorage.setItem(VOTES_KEY, JSON.stringify([...votedIds]));
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function formatRelativeTime(timestamp) {
    const diffSec = Math.max(1, Math.floor((Date.now() - timestamp) / 1000));
    if (diffSec < 60) return "Just now";
    const diffMin = Math.floor(diffSec / 60);
    if (diffMin < 60) return `${diffMin}m ago`;
    const diffHr = Math.floor(diffMin / 60);
    if (diffHr < 24) return `${diffHr}h ago`;
    return `${Math.floor(diffHr / 24)}d ago`;
  }

  let toastTimer = null;
  function showToast(message) {
    toastEl.textContent = message;
    toastEl.classList.remove("hidden");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toastEl.classList.add("hidden");
    }, 3000);
  }

  function initMainMap() {
    if (typeof L === "undefined") {
      document.getElementById("map").innerHTML =
        '<div class="empty-state">Map library could not load. Check internet connection for Leaflet tiles.</div>';
      return;
    }

    mainMap = L.map("map", { zoomControl: true }).setView(DEFAULT_CENTER, 15);
    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: "&copy; OpenStreetMap contributors",
      maxZoom: 19,
    }).addTo(mainMap);

    markersLayer = L.layerGroup().addTo(mainMap);
  }

  function initPickerMap() {
    if (typeof L === "undefined" || pickerMap) return;

    pickerMap = L.map("pickerMap").setView(
      [pickedCoords.lat, pickedCoords.lng],
      15
    );
    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: "&copy; OpenStreetMap",
      maxZoom: 19,
    }).addTo(pickerMap);

    pickerMarker = L.marker([pickedCoords.lat, pickedCoords.lng], {
      draggable: true,
    }).addTo(pickerMap);

    pickerMarker.on("dragend", (e) => {
      const pos = e.target.getLatLng();
      updatePickedCoords(pos.lat, pos.lng);
    });

    pickerMap.on("click", (e) => {
      updatePickedCoords(e.latlng.lat, e.latlng.lng);
    });
  }

  function updatePickedCoords(lat, lng) {
    pickedCoords = { lat, lng };
    if (pickerMarker) {
      pickerMarker.setLatLng([lat, lng]);
    }
    coordsReadout.textContent = `Selected: ${lat.toFixed(5)}, ${lng.toFixed(5)}`;
  }

  function getFilteredIncidents() {
    const query = searchInput.value.trim().toLowerCase();
    const cat = categoryFilter.value;
    const sev = severityFilter.value;
    const stat = statusFilter.value;
    const sortBy = sortFilter.value;

    const filtered = incidents.filter((item) => {
      const matchesQuery =
        !query ||
        item.title.toLowerCase().includes(query) ||
        item.locationName.toLowerCase().includes(query) ||
        item.description.toLowerCase().includes(query) ||
        item.id.toLowerCase().includes(query);
      const matchesCat = cat === "All" || item.category === cat;
      const matchesSev = sev === "All" || item.severity === sev;
      const matchesStat = stat === "All" || item.status === stat;
      return matchesQuery && matchesCat && matchesSev && matchesStat;
    });

    filtered.sort((a, b) => {
      if (sortBy === "newest") return b.createdAt - a.createdAt;
      if (sortBy === "oldest") return a.createdAt - b.createdAt;
      // Priority & Votes: unresolved first, then severity weight, then votes
      const aResolved = a.status === "Resolved" ? 1 : 0;
      const bResolved = b.status === "Resolved" ? 1 : 0;
      if (aResolved !== bResolved) return aResolved - bResolved;
      const sevDiff = SEVERITY_WEIGHT[b.severity] - SEVERITY_WEIGHT[a.severity];
      if (sevDiff !== 0) return sevDiff;
      return b.votes - a.votes;
    });

    return filtered;
  }

  function renderKPIs() {
    kpiTotal.textContent = incidents.length;
    kpiReported.textContent = incidents.filter((i) => i.status === "Reported").length;
    kpiProgress.textContent = incidents.filter((i) => i.status === "In Progress").length;
    kpiResolved.textContent = incidents.filter((i) => i.status === "Resolved").length;
  }

  function statusBadgeClass(status) {
    if (status === "In Progress") return "badge-progress";
    if (status === "Resolved") return "badge-resolved";
    return "badge-reported";
  }

  function severityBadgeClass(severity) {
    return `badge-${severity.toLowerCase()}`;
  }

  function renderFeed(filtered) {
    feedCountText.textContent = `Showing ${filtered.length} of ${incidents.length} incidents`;

    if (filtered.length === 0) {
      incidentList.innerHTML =
        '<div class="empty-state">No incidents match your current filters.</div>';
      return;
    }

    incidentList.innerHTML = filtered
      .map((item) => {
        const voted = votedIds.has(item.id);
        const selectedClass = item.id === selectedId ? "selected" : "";
        return `
          <article class="incident-card ${selectedClass}" data-id="${escapeHtml(item.id)}" role="listitem">
            <div class="card-top">
              <h3 class="card-title">${escapeHtml(item.title)}</h3>
              <span class="badge ${statusBadgeClass(item.status)}">${escapeHtml(item.status)}</span>
            </div>

            <div class="badges">
              <span class="badge ${severityBadgeClass(item.severity)}">${escapeHtml(item.severity)}</span>
              <span class="badge badge-cat">${escapeHtml(item.category)}</span>
              <span class="badge badge-cat">${escapeHtml(item.id)}</span>
            </div>

            <p class="card-desc">${escapeHtml(item.description)}</p>

            ${
              item.photo
                ? `<img class="card-thumb" src="${item.photo}" alt="Attached incident photo" />`
                : ""
            }

            <div class="card-meta">
              <span>${escapeHtml(item.locationName)}</span>
              <span>${formatRelativeTime(item.createdAt)}</span>
            </div>

            <div class="card-actions">
              <button
                class="upvote-btn ${voted ? "voted" : ""}"
                type="button"
                data-action="vote"
                data-id="${escapeHtml(item.id)}"
              >
                &#9650; ${voted ? "Upvoted" : "Upvote"} (${item.votes})
              </button>

              ${
                isAdminMode
                  ? `
                    <div class="admin-controls">
                      <select
                        class="status-select"
                        aria-label="Update status for ${escapeHtml(item.id)}"
                        data-action="status"
                        data-id="${escapeHtml(item.id)}"
                      >
                        <option value="Reported" ${item.status === "Reported" ? "selected" : ""}>Reported</option>
                        <option value="In Progress" ${item.status === "In Progress" ? "selected" : ""}>In Progress</option>
                        <option value="Resolved" ${item.status === "Resolved" ? "selected" : ""}>Resolved</option>
                      </select>
                      <button
                        class="delete-btn"
                        type="button"
                        data-action="delete"
                        data-id="${escapeHtml(item.id)}"
                      >
                        Delete
                      </button>
                    </div>
                  `
                  : ""
              }
            </div>
          </article>
        `;
      })
      .join("");
  }

  function renderMapMarkers(filtered) {
    if (!mainMap || !markersLayer) return;

    markersLayer.clearLayers();
    markerById.clear();

    filtered.forEach((item) => {
      const color = STATUS_COLOR[item.status] || "#3b82f6";
      const marker = L.circleMarker([item.lat, item.lng], {
        radius: item.id === selectedId ? 11 : 8,
        color: "#0f172a",
        weight: 2,
        fillColor: color,
        fillOpacity: 0.92,
      });

      marker.bindPopup(`
        <div style="min-width:190px;font-family:Inter,sans-serif;">
          <strong>${escapeHtml(item.title)}</strong><br/>
          <small>${escapeHtml(item.locationName)}</small><br/>
          <span style="display:inline-block;margin-top:4px;font-size:12px;">
            Status: <b>${escapeHtml(item.status)}</b> &bull; ${escapeHtml(item.severity)}
          </span><br/>
          <span style="font-size:12px;">Votes: ${item.votes}</span>
        </div>
      `);

      marker.on("click", () => {
        selectedId = item.id;
        renderAll(false);
        const card = incidentList.querySelector(`[data-id="${CSS.escape(item.id)}"]`);
        if (card) card.scrollIntoView({ behavior: "smooth", block: "nearest" });
      });

      marker.addTo(markersLayer);
      markerById.set(item.id, marker);
    });
  }

  function renderAll(refitMarkers = false) {
    const filtered = getFilteredIncidents();
    renderKPIs();
    renderFeed(filtered);
    renderMapMarkers(filtered);

    if (refitMarkers && mainMap && filtered.length > 0) {
      const bounds = L.latLngBounds(filtered.map((i) => [i.lat, i.lng]));
      mainMap.fitBounds(bounds.pad(0.2), { maxZoom: 16 });
    }
  }

  function focusIncidentOnMap(id) {
    selectedId = id;
    renderAll(false);
    const item = incidents.find((i) => i.id === id);
    const marker = markerById.get(id);
    if (item && mainMap) {
      mainMap.setView([item.lat, item.lng], 16, { animate: true });
      if (marker) marker.openPopup();
    }
  }

  // Modal helpers
  function openReportModal() {
    reportModal.classList.remove("hidden");
    initPickerMap();
    setTimeout(() => {
      if (pickerMap) pickerMap.invalidateSize();
    }, 60);
  }

  function closeReportModal() {
    reportModal.classList.add("hidden");
    reportForm.reset();
    pendingPhotoDataUrl = null;
    photoPreviewWrap.classList.add("hidden");
    photoPreviewImg.removeAttribute("src");
  }

  // Event Listeners
  citizenModeBtn.addEventListener("click", () => {
    isAdminMode = false;
    citizenModeBtn.classList.add("active");
    adminModeBtn.classList.remove("active");
    renderAll(false);
    showToast("Switched to Citizen View");
  });

  adminModeBtn.addEventListener("click", () => {
    isAdminMode = true;
    adminModeBtn.classList.add("active");
    citizenModeBtn.classList.remove("active");
    renderAll(false);
    showToast("Responder / Admin controls enabled");
  });

  openReportModalBtn.addEventListener("click", openReportModal);
  closeModalBtn.addEventListener("click", closeReportModal);
  cancelModalBtn.addEventListener("click", closeReportModal);

  reportModal.addEventListener("click", (e) => {
    if (e.target === reportModal) closeReportModal();
  });

  useMyLocationBtn.addEventListener("click", () => {
    if (!navigator.geolocation) {
      showToast("Geolocation is not supported by your browser.");
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const { latitude, longitude } = pos.coords;
        updatePickedCoords(latitude, longitude);
        if (pickerMap) pickerMap.setView([latitude, longitude], 16);
        showToast("Pinned your current GPS location");
      },
      () => {
        showToast("Could not access GPS location. Click on the map instead.");
      }
    );
  });

  issuePhoto.addEventListener("change", (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      showToast("Image must be under 2 MB.");
      issuePhoto.value = "";
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      pendingPhotoDataUrl = reader.result;
      photoPreviewImg.src = pendingPhotoDataUrl;
      photoPreviewWrap.classList.remove("hidden");
    };
    reader.readAsDataURL(file);
  });

  removePhotoBtn.addEventListener("click", () => {
    pendingPhotoDataUrl = null;
    issuePhoto.value = "";
    photoPreviewWrap.classList.add("hidden");
  });

  reportForm.addEventListener("submit", (e) => {
    e.preventDefault();

    const newIncident = {
      id: `INC-${Math.floor(1050 + Math.random() * 8900)}`,
      title: document.getElementById("issueTitle").value.trim(),
      category: document.getElementById("issueCategory").value,
      severity: document.getElementById("issueSeverity").value,
      status: "Reported",
      locationName: document.getElementById("issueLocationName").value.trim(),
      description: document.getElementById("issueDescription").value.trim(),
      lat: pickedCoords.lat,
      lng: pickedCoords.lng,
      votes: 1,
      createdAt: Date.now(),
      photo: pendingPhotoDataUrl,
    };

    incidents.unshift(newIncident);
    votedIds.add(newIncident.id);
    selectedId = newIncident.id;
    saveIncidents();
    saveVotes();

    closeReportModal();
    renderAll(false);
    focusIncidentOnMap(newIncident.id);
    showToast(`Incident ${newIncident.id} reported live!`);
  });

  // Delegated Feed Actions
  incidentList.addEventListener("click", (e) => {
    const actionEl = e.target.closest("[data-action]");
    if (actionEl) {
      e.stopPropagation();
      const action = actionEl.dataset.action;
      const id = actionEl.dataset.id;

      if (action === "vote") {
        const item = incidents.find((i) => i.id === id);
        if (!item) return;
        if (votedIds.has(id)) {
          votedIds.delete(id);
          item.votes = Math.max(0, item.votes - 1);
        } else {
          votedIds.add(id);
          item.votes += 1;
        }
        saveIncidents();
        saveVotes();
        renderAll(false);
      } else if (action === "delete") {
        incidents = incidents.filter((i) => i.id !== id);
        if (selectedId === id) selectedId = null;
        saveIncidents();
        renderAll(false);
        showToast(`Deleted ${id}`);
      }
      return;
    }

    const card = e.target.closest(".incident-card");
    if (card) {
      focusIncidentOnMap(card.dataset.id);
    }
  });

  incidentList.addEventListener("change", (e) => {
    const select = e.target.closest('[data-action="status"]');
    if (!select) return;
    const id = select.dataset.id;
    const item = incidents.find((i) => i.id === id);
    if (!item) return;
    item.status = select.value;
    saveIncidents();
    renderAll(false);
    showToast(`${id} marked as ${item.status}`);
  });

  // Filters
  [searchInput, categoryFilter, severityFilter, statusFilter, sortFilter].forEach(
    (el) => {
      el.addEventListener("input", () => renderAll(false));
      el.addEventListener("change", () => renderAll(false));
    }
  );

  // CSV Export
  exportCsvBtn.addEventListener("click", () => {
    const rows = getFilteredIncidents();
    const headers = [
      "ID",
      "Title",
      "Category",
      "Severity",
      "Status",
      "Location",
      "Latitude",
      "Longitude",
      "Votes",
      "CreatedAt",
    ];
    const csvLines = [
      headers.join(","),
      ...rows.map((r) =>
        [
          r.id,
          `"${r.title.replace(/"/g, '""')}"`,
          r.category,
          r.severity,
          r.status,
          `"${r.locationName.replace(/"/g, '""')}"`,
          r.lat.toFixed(5),
          r.lng.toFixed(5),
          r.votes,
          new Date(r.createdAt).toISOString(),
        ].join(",")
      ),
    ];

    const blob = new Blob([csvLines.join("\n")], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `civicpulse-incidents-${Date.now()}.csv`;
    link.click();
    URL.revokeObjectURL(url);
    showToast(`Exported ${rows.length} incidents to CSV`);
  });

  // Reset Demo Data
  resetDemoBtn.addEventListener("click", () => {
    incidents = structuredClone(SEED_INCIDENTS);
    votedIds = new Set();
    selectedId = null;
    saveIncidents();
    saveVotes();
    renderAll(true);
    showToast("Demo incidents restored");
  });

  // Boot
  initMainMap();
  renderAll(true);
})();
