// Shared state persisted in localStorage across pages
const state = {
  data: null,
  studentNumber: localStorage.getItem("studentNumber") || "",
  selectedInterests: JSON.parse(localStorage.getItem("selectedInterests") || "[]"),
  selectedReasons: JSON.parse(localStorage.getItem("selectedReasons") || "[]"),
  interestedEventIds: JSON.parse(localStorage.getItem("interestedEventIds") || "[]"),
  customEvents: JSON.parse(localStorage.getItem("customEvents") || "[]"),
  timetableImported: localStorage.getItem("timetableImported") === "true"
};

function saveState() {
  localStorage.setItem("studentNumber", state.studentNumber);
  localStorage.setItem("selectedInterests", JSON.stringify(state.selectedInterests));
  localStorage.setItem("selectedReasons", JSON.stringify(state.selectedReasons));
  localStorage.setItem("interestedEventIds", JSON.stringify(state.interestedEventIds));
  localStorage.setItem("customEvents", JSON.stringify(state.customEvents));
  localStorage.setItem("timetableImported", state.timetableImported ? "true" : "false");
}

// Load filler content from local JSON
fetch("data/mockData.json")
  .then((response) => response.json())
  .then((data) => {
    state.data = data;
    initPage();
  })
  .catch((err) => {
    console.error("Could not load mockData.json:", err);
  });

function applyFontScale() {
  const frame = document.querySelector(".phone-frame");
  if (!frame) return;
  const scale = localStorage.getItem("fontScale") || "default";
  frame.classList.remove("font-small", "font-large");
  if (scale === "small") frame.classList.add("font-small");
  if (scale === "large") frame.classList.add("font-large");
}

function initPage() {
  applyFontScale();
  const frame = document.querySelector(".phone-frame");
  if (frame && !frame.querySelector(".ios-status-bar")) {
    const statusBar = document.createElement("div");
    const useBlueStatus = document.querySelector(".top-bar") || document.body.dataset.page === "onboarding";
    statusBar.className = "ios-status-bar" + (useBlueStatus ? " status-blue" : "");
    statusBar.innerHTML = `
      <span>9:41</span>
      <div class="ios-status-icons">
        <svg viewBox="0 0 16 12" width="15" height="11" fill="currentColor">
          <rect x="0" y="8" width="3" height="4" rx="0.5"/>
          <rect x="4.5" y="5" width="3" height="7" rx="0.5"/>
          <rect x="9" y="2.5" width="3" height="9.5" rx="0.5"/>
          <rect x="13.5" y="0" width="2.5" height="12" rx="0.5"/>
        </svg>
        <svg viewBox="0 0 16 12" width="15" height="11" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round">
          <path d="M1.5 4.2a9.5 9.5 0 0 1 13 0"/>
          <path d="M4.2 7a5.8 5.8 0 0 1 7.6 0"/>
          <circle cx="8" cy="10.2" r="1" fill="currentColor" stroke="none"/>
        </svg>
        <svg viewBox="0 0 24 12" width="22" height="11" fill="none" stroke="currentColor" stroke-width="1.5">
          <rect x="1" y="1.5" width="18" height="9" rx="2.2"/>
          <rect x="3" y="3.5" width="14" height="5" rx="1" fill="currentColor" stroke="none"/>
          <line x1="21" y1="4" x2="21" y2="8" stroke-width="2" stroke-linecap="round"/>
        </svg>
      </div>
    `;
    frame.prepend(statusBar);
  }

  state.data.events = [...state.customEvents, ...state.data.events];
  const page = document.body.dataset.page;

  // Fill student name wherever it appears
  document.querySelectorAll(".student-name-text").forEach((el) => {
    el.textContent = state.data.student.name;
  });

  if (page === "onboarding") initOnboarding();
  if (page === "home") renderHome();
  if (page === "feed") initFeed();
  if (page === "add-event") initAddEvent();
  if (page === "remove-event") initRemoveEvent();
  if (page === "event-detail") initEventDetail();
  if (page === "profile") initProfile();
  if (page === "settings") initSettings();
  if (page === "timetable-prompt") initTimetablePrompt();
  if (page === "timetable") renderTimetable();
}

/* --- ONBOARDING (index.html) --- */
function showOnboardingStep(screenId) {
  document.querySelectorAll(".screen").forEach((s) => s.classList.remove("active"));
  document.getElementById(screenId).classList.add("active");
}

function initOnboarding() {
  // Reset user data on index.html for fresh testing as a new student
  localStorage.clear();
  state.studentNumber = "";
  state.selectedInterests = [];
  state.selectedReasons = [];
  state.interestedEventIds = [];
  state.customEvents = [];
  state.timetableImported = false;

  renderPills("interests-list", state.data.interests, state.selectedInterests);
  renderPills("reasons-list", state.data.reasons, state.selectedReasons);

  document.getElementById("login-form").addEventListener("submit", (e) => {
    e.preventDefault();
    const inputNum = document.getElementById("student-number-input").value.trim();
    if (inputNum) {
      state.studentNumber = inputNum;
      saveState();
    }
    showOnboardingStep("screen-interests");
  });

  document.getElementById("btn-interests-next").addEventListener("click", () => {
    saveState();
    showOnboardingStep("screen-reasons");
  });

  document.getElementById("btn-reasons-next").addEventListener("click", () => {
    saveState();
    window.location.href = "feed.html";
  });
}

function renderPills(containerId, items, targetArray) {
  const container = document.getElementById(containerId);
  container.innerHTML = "";

  items.forEach((item) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "pill";
    if (targetArray.includes(item)) btn.classList.add("selected");
    btn.textContent = item;

    btn.addEventListener("click", () => {
      const index = targetArray.indexOf(item);
      if (index === -1) {
        targetArray.push(item);
        btn.classList.add("selected");
      } else {
        targetArray.splice(index, 1);
        btn.classList.remove("selected");
      }
    });

    container.appendChild(btn);
  });
}

function renderRecommendations() {
  const container = document.getElementById("recommended-list");
  container.innerHTML = "";

  const matches = state.data.events.filter((ev) =>
    state.selectedInterests.includes(ev.category)
  );
  const toShow = (matches.length >= 3 ? matches : state.data.events).slice(0, 3);

  toShow.forEach((ev) => {
    const card = document.createElement("div");
    card.className = "mini-card";
    card.innerHTML = `
      <div class="wireframe-box mini"></div>
      <p class="bold-text">${ev.title}</p>
    `;
    container.appendChild(card);
  });
}

/* --- SHARED EVENT CARD --- */
function createEventCard(ev, showLearnMore) {
  const card = document.createElement("div");
  card.className = "event-card";
  const thumbHtml = ev.thumbnail
    ? `<img src="${ev.thumbnail}" alt="${ev.title}" style="width: 100%; height: 130px; object-fit: cover;">`
    : `<div class="wireframe-box" style="height: 130px;"></div>`;

  const campusText = ev.campus || "Humber";
  const dateText = ev.dateLabel || ev.dateTime;
  const timeText = ev.timeLabel || "";

  const avatarHtml = ev.postedByAvatar
    ? `<img src="${ev.postedByAvatar}" alt="${ev.postedByName}" class="avatar-circle small" style="object-fit: cover;">`
    : `<div class="avatar-circle small"></div>`;

  card.innerHTML = `
    ${thumbHtml}
    <div class="event-card-schedule">
      <span>${dateText}</span>
      ${timeText ? `<span>${timeText}</span>` : ""}
    </div>
    <p class="event-card-title">${ev.title}</p>
    <p class="event-card-location">${campusText} &bull; ${ev.location}</p>
    <div class="event-card-footer">
      <div class="poster-row">
        ${avatarHtml}
        <span class="small-label">${ev.postedByName}</span>
      </div>
      ${showLearnMore
        ? `<a href="event-detail.html?id=${ev.id}" class="btn-secondary" style="text-decoration: none;">Learn More</a>`
        : `<button type="button" class="btn-secondary btn-remove-event">Remove</button>`}
    </div>
  `;

  if (!showLearnMore) {
    card.querySelector(".btn-remove-event").addEventListener("click", (e) => {
      e.stopPropagation();
      pendingRemoveEventId = ev.id;
      document.getElementById("modal-confirm-remove").classList.remove("hidden");
    });
  }

  card.addEventListener("click", () => {
    const suffix = showLearnMore ? "" : "&from=home";
    window.location.href = `event-detail.html?id=${ev.id}${suffix}`;
  });

  return card;
}

/* --- HOME (home.html) --- */
let pendingRemoveEventId = null;

function renderHome() {
  const modal = document.getElementById("modal-confirm-remove");
  const yesBtn = document.getElementById("btn-remove-yes");
  const cancelBtn = document.getElementById("btn-remove-cancel");

  if (yesBtn && !yesBtn.dataset.bound) {
    yesBtn.dataset.bound = "true";
    yesBtn.addEventListener("click", () => {
      if (pendingRemoveEventId !== null) {
        state.interestedEventIds = state.interestedEventIds.filter((id) => id !== pendingRemoveEventId);
        saveState();
        pendingRemoveEventId = null;
      }
      modal.classList.add("hidden");
      renderHome();
    });

    cancelBtn.addEventListener("click", () => {
      pendingRemoveEventId = null;
      modal.classList.add("hidden");
    });
  }

  const container = document.getElementById("home-interested-list");
  container.innerHTML = "";

  const interested = state.data.events.filter((ev) =>
    state.interestedEventIds.includes(ev.id)
  );

  if (interested.length === 0) {
    container.innerHTML = `
      <div class="event-card" style="text-align: center; padding: 20px;">
        <p class="bold-text">No scheduled events yet</p>
        <p class="muted-text">Check out the Feed to discover upcoming campus events.</p>
        <div><a href="feed.html" class="btn-primary" style="display: inline-block; text-decoration: none; margin-top: 6px;">Browse Feed</a></div>
      </div>
    `;
    return;
  }

  interested.forEach((ev) => {
    container.appendChild(createEventCard(ev, false));
  });
}

/* --- FEED (feed.html) --- */
let currentFeedFilter = "all";

function initFeed() {
  renderFilterBar();
  renderFeed();
  document.getElementById("feed-search").addEventListener("input", renderFeed);

  document.getElementById("btn-filter-toggle").addEventListener("click", () => {
    const bar = document.getElementById("filter-bar");
    bar.style.display = bar.style.display === "none" ? "flex" : "none";
  });
}

function renderFilterBar() {
  const bar = document.getElementById("filter-bar");
  bar.innerHTML = "";

  const options = ["All", ...state.data.interests];
  options.forEach((opt) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "pill" + (opt === "All" ? " selected" : "");
    btn.textContent = opt;
    btn.addEventListener("click", () => {
      bar.querySelectorAll(".pill").forEach((b) => b.classList.remove("selected"));
      btn.classList.add("selected");
      currentFeedFilter = opt === "All" ? "all" : opt;
      renderFeed();
    });
    bar.appendChild(btn);
  });
}

function appendFeedSection(container, title, events) {
  if (events.length === 0) return;

  const heading = document.createElement("h4");
  heading.className = "section-heading";
  heading.textContent = title;
  container.appendChild(heading);

  events.forEach((ev) => {
    container.appendChild(createEventCard(ev, true));
  });
}

function renderFeed() {
  const container = document.getElementById("feed-list");
  const query = document.getElementById("feed-search").value.toLowerCase().trim();
  container.innerHTML = "";

  const filtered = state.data.events.filter((ev) => {
    const matchesSearch =
      ev.title.toLowerCase().includes(query) ||
      ev.location.toLowerCase().includes(query) ||
      ev.category.toLowerCase().includes(query);
    const matchesTag =
      currentFeedFilter === "all" || ev.category === currentFeedFilter;
    return matchesSearch && matchesTag;
  });

  const interestEvents = filtered.filter((ev) =>
    state.selectedInterests.includes(ev.category)
  );
  const officialEvents = filtered.filter((ev) => ev.type === "official");
  const clubEvents = filtered.filter((ev) => ev.type === "club");

  appendFeedSection(
    container,
    "Events based on your interests",
    interestEvents
  );
  appendFeedSection(container, "Official school events", officialEvents);
  appendFeedSection(container, "Club meetings", clubEvents);
}

/* --- EVENT DETAIL (event-detail.html) --- */
function initEventDetail() {
  const params = new URLSearchParams(window.location.search);
  const eventId = Number(params.get("id")) || state.data.events[0].id;
  const from = params.get("from");
  const ev = state.data.events.find((item) => item.id === eventId);
  if (!ev) return;

  const isCustomEvent = state.customEvents.some((item) => item.id === ev.id);
  const interestedBtn = document.getElementById("btn-interested");

  if (from === "home") {
    document.getElementById("btn-detail-back").href = "home.html";
    interestedBtn.style.display = "none";
  } else if (isCustomEvent) {
    interestedBtn.textContent = "Remove Event";
    interestedBtn.className = "btn-secondary";
    interestedBtn.addEventListener("click", () => {
      window.location.href = `remove-event.html?id=${ev.id}`;
    });
  } else {
    interestedBtn.addEventListener("click", () => {
      document.getElementById("modal-confirm-interest").classList.remove("hidden");
    });

    document.getElementById("btn-confirm-yes").addEventListener("click", () => {
      document.getElementById("modal-confirm-interest").classList.add("hidden");
      if (!state.interestedEventIds.includes(ev.id)) {
        state.interestedEventIds.push(ev.id);
        saveState();
      }
      document.getElementById("modal-confirmed").classList.remove("hidden");
    });

    document.getElementById("btn-confirm-cancel").addEventListener("click", () => {
      document.getElementById("modal-confirm-interest").classList.add("hidden");
    });
  }

  document.getElementById("detail-title").textContent = ev.title;
  document.getElementById("detail-poster-name").textContent = ev.postedByName;
  document.getElementById("detail-poster-id").textContent = ev.postedByRole || ev.postedByStudentNumber;
  if (ev.postedByAvatar) {
    const avatar = document.querySelector(".poster-row .avatar-circle.small");
    if (avatar) {
      avatar.outerHTML = `<img src="${ev.postedByAvatar}" alt="${ev.postedByName}" class="avatar-circle small" style="object-fit: cover;">`;
    }
  }
  document.getElementById("detail-description").textContent = ev.description;
  const reqItems = Array.isArray(ev.requirements)
    ? ev.requirements
    : ev.requirements.split(/,\s*|\.\s+|\s+and\s+/).map((s) => s.replace(/\.$/, "").trim()).filter(Boolean);
  document.getElementById("detail-requirements").innerHTML = reqItems
    .map((item) => `<li>${item}</li>`)
    .join("");
  document.getElementById("detail-datetime").textContent = ev.dateTime;
  document.getElementById("detail-location").textContent = ev.location;

  const typeLabel = ev.type === "official" ? "Official" : "Club";
  document.getElementById("detail-tags").innerHTML = `
    <span class="tag">${ev.category}</span>
    <span class="tag">${typeLabel}</span>
  `;

  if (ev.day && ev.hour !== undefined) {
    const conflict = state.data.timetable.find(
      (cls) =>
        cls.day === ev.day &&
        ev.hour >= cls.startHour &&
        ev.hour < cls.startHour + cls.durationHours
    );
    if (conflict) {
      const box = document.getElementById("detail-conflict");
      box.style.display = "block";
      box.innerHTML = `<strong>Schedule Conflict:</strong> Overlaps with your class <strong>${conflict.courseCode}</strong> (${conflict.room}).`;
    }
  }

  if (ev.thumbnail) {
    const box = document.querySelector(".wireframe-box.large");
    if (box) {
      box.outerHTML = `<img src="${ev.thumbnail}" alt="${ev.title}" style="width: 100%; height: 150px; object-fit: cover; border-radius: 10px;">`;
    }
  }
}

/* --- ADD EVENT (add-event.html) --- */
function initAddEvent() {
  document.getElementById("add-event-form").addEventListener("submit", (e) => {
    e.preventDefault();

    const fileInput = document.getElementById("event-thumbnail");
    const file = fileInput.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      const name = document.getElementById("event-name").value.trim();
      const date = document.getElementById("event-date").value;
      const time = document.getElementById("event-time").value;
      const requirements = document.getElementById("event-requirements").value.trim() || "None";
      const description = document.getElementById("event-description").value.trim();

      const newEvent = {
        id: Date.now(),
        title: name,
        category: state.selectedInterests[0] || "Club",
        type: "club",
        location: "On Campus",
        dateTime: `${date} • ${time}`,
        postedByName: state.data.student.name,
        postedByStudentNumber: state.studentNumber || state.data.student.studentNumber,
        description,
        requirements,
        thumbnail: reader.result
      };

      state.customEvents.unshift(newEvent);
      saveState();
      window.location.href = "feed.html";
    };
    reader.readAsDataURL(file);
  });
}

/* --- REMOVE EVENT (remove-event.html) --- */
function initRemoveEvent() {
  const params = new URLSearchParams(window.location.search);
  const eventId = Number(params.get("id"));
  document.getElementById("btn-cancel-remove").href = `event-detail.html?id=${eventId}`;

  document.getElementById("btn-confirm-remove").addEventListener("click", () => {
    state.customEvents = state.customEvents.filter((ev) => ev.id !== eventId);
    state.interestedEventIds = state.interestedEventIds.filter((id) => id !== eventId);
    saveState();
    window.location.href = "feed.html";
  });
}

/* --- SETTINGS (settings.html) --- */
function initSettings() {
  const currentScale = localStorage.getItem("fontScale") || "default";
  const buttons = document.querySelectorAll("#font-size-options .pill");

  buttons.forEach((btn) => {
    btn.classList.toggle("selected", btn.dataset.scale === currentScale);
    btn.addEventListener("click", () => {
      buttons.forEach((b) => b.classList.remove("selected"));
      btn.classList.add("selected");
      localStorage.setItem("fontScale", btn.dataset.scale);
      applyFontScale();
    });
  });

  document.getElementById("btn-reset-data").addEventListener("click", () => {
    localStorage.clear();
    window.location.href = "index.html";
  });
}

/* --- PROFILE (profile.html) --- */
function initProfile() {
  const { name, studentNumber, program, semester } = state.data.student;
  document.getElementById("profile-name").textContent = name;
  document.getElementById("profile-number").textContent = state.studentNumber || studentNumber;
  document.getElementById("profile-program").textContent = program;
  document.getElementById("profile-semester").textContent = semester;

  document.getElementById("btn-see-timetable").addEventListener("click", () => {
    if (state.timetableImported) {
      window.location.href = "timetable.html";
    } else {
      window.location.href = "timetable-prompt.html";
    }
  });

  const calStatus = document.getElementById("calendar-status");
  let calConnected = localStorage.getItem("calendarConnected") === "true";
  calStatus.textContent = calConnected ? "Connected" : "Off";

  document.getElementById("btn-connect-calendar").addEventListener("click", () => {
    calConnected = !calConnected;
    localStorage.setItem("calendarConnected", calConnected ? "true" : "false");
    calStatus.textContent = calConnected ? "Connected" : "Off";
  });
}

/* --- TIMETABLE PROMPT (timetable-prompt.html) --- */
function initTimetablePrompt() {
  document.getElementById("btn-import-yes").addEventListener("click", () => {
    state.timetableImported = true;
    saveState();
    window.location.href = "timetable.html";
  });
}

/* --- TIMETABLE GRID (timetable.html) --- */
function renderTimetable() {
  const grid = document.getElementById("timetable-grid");
  grid.innerHTML = "";

  const days = ["Mon", "Tues", "Wed", "Thurs", "Fri"];
  const hours = [8, 9, 10, 11, 12, 13, 14, 15];

  grid.appendChild(document.createElement("div")).className = "tt-header";
  days.forEach((day) => {
    const header = document.createElement("div");
    header.className = "tt-header";
    header.textContent = day;
    grid.appendChild(header);
  });

  hours.forEach((hour) => {
    const timeCell = document.createElement("div");
    timeCell.className = "tt-time";
    const label = hour <= 12 ? `${hour}am` : `${hour - 12}pm`;
    timeCell.textContent = hour === 12 ? "12pm" : label;
    grid.appendChild(timeCell);

    days.forEach((day) => {
      const cell = document.createElement("div");
      cell.className = "tt-cell";

      const match = state.data.timetable.find(
        (item) => item.day === day && item.startHour === hour
      );

      if (match) {
        const block = document.createElement("div");
        block.className = "tt-block";
        block.style.height = `${match.durationHours * 44 - 4}px`;
        block.innerHTML = `<strong>${match.courseCode}</strong><br>${match.room}`;
        cell.appendChild(block);
      }

      const eventMatch = state.data.events.find(
        (ev) =>
          state.interestedEventIds.includes(ev.id) &&
          ev.day === day &&
          ev.hour === hour
      );

      if (eventMatch) {
        const evBlock = document.createElement("div");
        evBlock.className = "tt-block";
        evBlock.style.background = "#fff";
        evBlock.style.borderStyle = "dashed";
        evBlock.style.height = "40px";
        evBlock.innerHTML = `<strong>Event:</strong> ${eventMatch.title}`;
        cell.appendChild(evBlock);
      }

      grid.appendChild(cell);
    });
  });
}
