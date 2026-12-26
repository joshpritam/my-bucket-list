/* ==========================================================================
   Horizon — Personal Bucket List & Goal Tracker
   All data is saved locally in your browser's localStorage.
   ========================================================================== */

const STORAGE_KEY = "horizon_bucket_goals_v1";

/* Default categories — you can edit these names before first launch */
const DEFAULT_CATEGORIES = [
  "Travel",
  "Health",
  "Career",
  "Learning",
  "Relationships"
];

/* Soft pastel badge pairs (background + high-contrast dark text) */
const CATEGORY_COLORS = [
  { bg: "#e6def5", text: "#43316b", dot: "#7c65b3" }, // Lavender
  { bg: "#d9f2e6", text: "#1e5643", dot: "#3d8f72" }, // Mint
  { bg: "#fce3ea", text: "#73283d", dot: "#c45b78" }, // Blush Rose
  { bg: "#ddeef9", text: "#1f4e6d", dot: "#4a89b3" }, // Sky
  { bg: "#fdf0d5", text: "#6b4c14", dot: "#c4912d" }, // Buttercream
  { bg: "#e8f0d8", text: "#3b4f1b", dot: "#73943c" }  // Sage
];

/* Starter sample items shown only on a brand-new empty browser */
function createSampleItems() {
  return [
    {
      id: generateId(),
      title: "Watch the sunrise at Tiger Hill, Darjeeling",
      type: "bucket",
      category: "Travel",
      notes: "Book a homestay in advance and carry a warm jacket.",
      targetDate: "",
      progress: 0,
      completed: false,
      completedDate: ""
    },
    {
      id: generateId(),
      title: "Run a 5K without stopping",
      type: "goal",
      category: "Health",
      notes: "Follow a 3-days-a-week walk/jog routine.",
      targetDate: "",
      progress: 40,
      completed: false,
      completedDate: ""
    },
    {
      id: generateId(),
      title: "Read 12 non-fiction books this year",
      type: "goal",
      category: "Learning",
      notes: "One book a month, mixing history, design, and science.",
      targetDate: "",
      progress: 25,
      completed: false,
      completedDate: ""
    }
  ];
}

/* Application State */
let state = {
  categories: [...DEFAULT_CATEGORIES],
  items: []
};

let ui = {
  selectedCategory: "All",
  selectedType: "all",
  selectedStatus: "all",
  searchQuery: "",
  viewMode: "grid" // "grid" | "board"
};

/* DOM References */
const els = {
  statTotal: document.getElementById("stat-total"),
  statProgress: document.getElementById("stat-progress"),
  statCompleted: document.getElementById("stat-completed"),
  statPercent: document.getElementById("stat-percent"),
  overallTrack: document.getElementById("overall-progress-track"),
  overallFill: document.getElementById("overall-progress-fill"),
  categoryChips: document.getElementById("category-chips"),
  categorySummary: document.getElementById("category-summary"),
  itemsContainer: document.getElementById("items-container"),
  emptyState: document.getElementById("empty-state"),
  inputSearch: document.getElementById("input-search"),
  selectType: document.getElementById("select-type"),
  selectStatus: document.getElementById("select-status"),
  btnViewGrid: document.getElementById("view-grid"),
  btnViewBoard: document.getElementById("view-board"),
  btnNewItem: document.getElementById("btn-new-item"),
  btnEmptyAdd: document.getElementById("btn-empty-add"),
  btnExport: document.getElementById("btn-export"),
  inputImport: document.getElementById("input-import"),
  btnManageCats: document.getElementById("btn-manage-cats"),
  itemModal: document.getElementById("item-modal"),
  itemForm: document.getElementById("item-form"),
  modalTitle: document.getElementById("modal-title"),
  itemId: document.getElementById("item-id"),
  itemTitle: document.getElementById("item-title"),
  itemType: document.getElementById("item-type"),
  itemCategory: document.getElementById("item-category"),
  itemNotes: document.getElementById("item-notes"),
  itemTargetDate: document.getElementById("item-target-date"),
  itemProgress: document.getElementById("item-progress"),
  itemProgressLabel: document.getElementById("item-progress-label"),
  groupProgress: document.getElementById("group-progress"),
  itemCompleted: document.getElementById("item-completed"),
  itemCompletedDate: document.getElementById("item-completed-date"),
  btnCloseItemModal: document.getElementById("btn-close-item-modal"),
  btnCancelItem: document.getElementById("btn-cancel-item"),
  catModal: document.getElementById("cat-modal"),
  catForm: document.getElementById("cat-form"),
  catName: document.getElementById("cat-name"),
  catList: document.getElementById("cat-list"),
  btnCloseCatModal: document.getElementById("btn-close-cat-modal"),
  btnDoneCats: document.getElementById("btn-done-cats"),
  toast: document.getElementById("toast"),
  confettiCanvas: document.getElementById("confetti-canvas")
};

/* ==========================================================================
   HELPERS
   ========================================================================== */
function generateId() {
  return "id_" + Date.now().toString(36) + "_" + Math.random().toString(36).slice(2, 7);
}

function todayISO() {
  return new Date().toISOString().slice(0, 10);
}

function formatDate(iso) {
  if (!iso) return "";
  const [y, m, d] = iso.split("-");
  if (!y || !m || !d) return iso;
  return new Date(Number(y), Number(m) - 1, Number(d)).toLocaleDateString(undefined, {
    day: "numeric",
    month: "short",
    year: "numeric"
  });
}

function getCategoryColor(category) {
  const idx = Math.max(0, state.categories.indexOf(category));
  return CATEGORY_COLORS[idx % CATEGORY_COLORS.length];
}

function escapeHTML(str) {
  return String(str)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

let toastTimer;
function showToast(message) {
  els.toast.textContent = message;
  els.toast.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    els.toast.hidden = true;
  }, 2600);
}

/* ==========================================================================
   STORAGE (localStorage)
   ========================================================================== */
function loadData() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      state.categories = [...DEFAULT_CATEGORIES];
      state.items = createSampleItems();
      saveData();
      return;
    }
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed.categories) && parsed.categories.length > 0) {
      state.categories = parsed.categories;
    }
    if (Array.isArray(parsed.items)) {
      state.items = parsed.items;
    }
  } catch (err) {
    console.warn("Could not read saved data:", err);
  }
}

function saveData() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (err) {
    showToast("Could not save to browser storage.");
  }
}

/* ==========================================================================
   RENDERING
   ========================================================================== */
function render() {
  renderStats();
  renderCategoryChips();
  renderCategorySummary();
  renderItems();
}

function renderStats() {
  const total = state.items.length;
  const completed = state.items.filter(i => i.completed).length;
  const inProgress = total - completed;
  const percent = total === 0 ? 0 : Math.round((completed / total) * 100);

  els.statTotal.textContent = total;
  els.statProgress.textContent = inProgress;
  els.statCompleted.textContent = completed;
  els.statPercent.textContent = `${percent}%`;
  els.overallFill.style.width = `${percent}%`;
  els.overallTrack.setAttribute("aria-valuenow", percent);
}

function renderCategoryChips() {
  const allCats = ["All", ...state.categories];
  els.categoryChips.innerHTML = allCats
    .map(cat => {
      const active = ui.selectedCategory === cat ? "is-active" : "";
      return `<button type="button" class="chip ${active}" role="tab" aria-selected="${ui.selectedCategory === cat}" data-cat="${escapeHTML(cat)}">${escapeHTML(cat)}</button>`;
    })
    .join("");
}

function renderCategorySummary() {
  els.categorySummary.innerHTML = state.categories
    .map(cat => {
      const color = getCategoryColor(cat);
      const list = state.items.filter(i => i.category === cat);
      const done = list.filter(i => i.completed).length;
      return `
        <div class="cat-pill">
          <span class="cat-dot" style="background:${color.dot}"></span>
          <span>${escapeHTML(cat)}:</span>
          <strong>${done}/${list.length}</strong>
        </div>
      `;
    })
    .join("");
}

function getFilteredItems() {
  const q = ui.searchQuery.trim().toLowerCase();
  return state.items.filter(item => {
    if (ui.selectedCategory !== "All" && item.category !== ui.selectedCategory) return false;
    if (ui.selectedType !== "all" && item.type !== ui.selectedType) return false;
    if (ui.selectedStatus === "active" && item.completed) return false;
    if (ui.selectedStatus === "completed" && !item.completed) return false;
    if (q) {
      const hay = `${item.title} ${item.notes} ${item.category}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });
}

function buildItemCardHTML(item) {
  const color = getCategoryColor(item.category);
  const typeLabel = item.type === "goal" ? "Goal" : "Bucket list";
  const pct = item.completed ? 100 : (Number(item.progress) || 0);

  return `
    <article class="item-card ${item.completed ? "is-completed" : ""}" data-id="${escapeHTML(item.id)}">
      <div class="card-top">
        <div class="badge-group">
          <span class="badge" style="background:${color.bg}; color:${color.text};">${escapeHTML(item.category)}</span>
          <span class="badge badge-type">${typeLabel}</span>
          ${item.completed ? `<span class="badge badge-done">✓ Done</span>` : ""}
        </div>
      </div>

      <h3 class="item-title">${escapeHTML(item.title)}</h3>
      ${item.notes ? `<p class="item-notes">${escapeHTML(item.notes)}</p>` : ""}

      <div class="item-meta">
        ${item.targetDate ? `<span>Target: ${formatDate(item.targetDate)}</span>` : ""}
        ${item.completed && item.completedDate ? `<span>Completed: ${formatDate(item.completedDate)}</span>` : ""}
      </div>

      ${
        item.type === "goal"
          ? `
        <div class="goal-progress">
          <div class="goal-progress-header">
            <span>Progress</span>
            <span>${pct}%</span>
          </div>
          <div class="progress-track">
            <div class="progress-fill" style="width:${pct}%"></div>
          </div>
          ${
            !item.completed
              ? `<input type="range" class="inline-slider" min="0" max="100" step="5" value="${pct}" data-action="progress" data-id="${escapeHTML(item.id)}" aria-label="Update progress for ${escapeHTML(item.title)}" />`
              : ""
          }
        </div>
      `
          : ""
      }

      <div class="card-actions">
        <button type="button" class="btn ${item.completed ? "btn-secondary" : "btn-primary"}" data-action="toggle" data-id="${escapeHTML(item.id)}">
          ${item.completed ? "Mark active" : "Complete"}
        </button>
        <div class="card-actions-right">
          <button type="button" class="btn btn-ghost" data-action="edit" data-id="${escapeHTML(item.id)}">Edit</button>
          <button type="button" class="btn btn-danger" data-action="delete" data-id="${escapeHTML(item.id)}">Delete</button>
        </div>
      </div>
    </article>
  `;
}

function renderItems() {
  const filtered = getFilteredItems();

  if (filtered.length === 0) {
    els.itemsContainer.innerHTML = "";
    els.emptyState.hidden = false;
    return;
  }

  els.emptyState.hidden = true;

  if (ui.viewMode === "grid") {
    els.itemsContainer.className = "items-grid";
    els.itemsContainer.innerHTML = filtered.map(buildItemCardHTML).join("");
  } else {
    els.itemsContainer.className = "items-board";
    const catsToShow = ui.selectedCategory === "All" ? state.categories : [ui.selectedCategory];
    els.itemsContainer.innerHTML = catsToShow
      .map(cat => {
        const list = filtered.filter(i => i.category === cat);
        if (list.length === 0) return "";
        const color = getCategoryColor(cat);
        return `
          <div class="board-column">
            <div class="board-column-header">
              <h3>
                <span class="cat-dot" style="background:${color.dot}"></span>
                ${escapeHTML(cat)}
              </h3>
              <span class="board-count">${list.length}</span>
            </div>
            ${list.map(buildItemCardHTML).join("")}
          </div>
        `;
      })
      .join("");
  }
}

/* ==========================================================================
   MODAL: ADD / EDIT ITEM
   ========================================================================== */
function populateCategorySelect(selected) {
  els.itemCategory.innerHTML = state.categories
    .map(cat => `<option value="${escapeHTML(cat)}" ${cat === selected ? "selected" : ""}>${escapeHTML(cat)}</option>`)
    .join("");
}

function syncItemFormVisibility() {
  const isGoal = els.itemType.value === "goal";
  els.groupProgress.hidden = !isGoal;
  els.itemCompletedDate.hidden = !els.itemCompleted.checked;
  els.itemProgressLabel.textContent = `${els.itemProgress.value}%`;
}

function openItemModal(item = null) {
  if (item) {
    els.modalTitle.textContent = "Edit item";
    els.itemId.value = item.id;
    els.itemTitle.value = item.title;
    els.itemType.value = item.type;
    populateCategorySelect(item.category);
    els.itemNotes.value = item.notes || "";
    els.itemTargetDate.value = item.targetDate || "";
    els.itemProgress.value = item.progress || 0;
    els.itemCompleted.checked = Boolean(item.completed);
    els.itemCompletedDate.value = item.completedDate || todayISO();
  } else {
    els.modalTitle.textContent = "New item";
    els.itemForm.reset();
    els.itemId.value = "";
    const defaultCat = ui.selectedCategory !== "All" ? ui.selectedCategory : state.categories[0];
    populateCategorySelect(defaultCat);
    els.itemProgress.value = 0;
    els.itemCompletedDate.value = todayISO();
  }
  syncItemFormVisibility();
  els.itemModal.showModal();
  els.itemTitle.focus();
}

function saveItemFromModal(event) {
  event.preventDefault();
  const id = els.itemId.value;
  const completed = els.itemCompleted.checked;
  const type = els.itemType.value;

  const payload = {
    id: id || generateId(),
    title: els.itemTitle.value.trim(),
    type,
    category: els.itemCategory.value,
    notes: els.itemNotes.value.trim(),
    targetDate: els.itemTargetDate.value,
    progress: type === "goal" ? (completed ? 100 : Number(els.itemProgress.value)) : 0,
    completed,
    completedDate: completed ? (els.itemCompletedDate.value || todayISO()) : ""
  };

  if (!payload.title) return;

  if (id) {
    const idx = state.items.findIndex(i => i.id === id);
    if (idx !== -1) {
      const wasCompleted = state.items[idx].completed;
      state.items[idx] = payload;
      if (!wasCompleted && payload.completed) launchConfetti();
    }
    showToast("Item updated.");
  } else {
    state.items.unshift(payload);
    if (payload.completed) launchConfetti();
    showToast("Item added.");
  }

  saveData();
  render();
  els.itemModal.close();
}

/* ==========================================================================
   MODAL: MANAGE CATEGORIES
   ========================================================================== */
function renderCategoryManager() {
  els.catList.innerHTML = state.categories
    .map(cat => {
      const color = getCategoryColor(cat);
      const count = state.items.filter(i => i.category === cat).length;
      return `
        <li class="cat-list-item">
          <span class="cat-list-name">
            <span class="cat-dot" style="background:${color.dot}"></span>
            ${escapeHTML(cat)} <small style="color:var(--text-muted);font-weight:400;">(${count})</small>
          </span>
          <button type="button" class="btn btn-danger" data-del-cat="${escapeHTML(cat)}" ${state.categories.length <= 1 ? "disabled" : ""}>
            Remove
          </button>
        </li>
      `;
    })
    .join("");
}

function addCategory(event) {
  event.preventDefault();
  const name = els.catName.value.trim();
  if (!name) return;
  if (state.categories.some(c => c.toLowerCase() === name.toLowerCase())) {
    showToast("That category already exists.");
    return;
  }
  state.categories.push(name);
  els.catName.value = "";
  saveData();
  renderCategoryManager();
  render();
  showToast(`Added "${name}".`);
}

function removeCategory(name) {
  if (state.categories.length <= 1) return;
  const fallback = state.categories.find(c => c !== name);
  const count = state.items.filter(i => i.category === name).length;
  if (count > 0) {
    const ok = confirm(`Move ${count} item(s) from "${name}" to "${fallback}" and remove "${name}"?`);
    if (!ok) return;
    state.items.forEach(i => {
      if (i.category === name) i.category = fallback;
    });
  }
  state.categories = state.categories.filter(c => c !== name);
  if (ui.selectedCategory === name) ui.selectedCategory = "All";
  saveData();
  renderCategoryManager();
  render();
  showToast(`Removed "${name}".`);
}

/* ==========================================================================
   EXPORT & IMPORT JSON
   ========================================================================== */
function exportJSON() {
  const blob = new Blob([JSON.stringify(state, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `horizon-backup-${todayISO()}.json`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
  showToast("Backup downloaded.");
}

function importJSON(event) {
  const file = event.target.files?.[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    try {
      const parsed = JSON.parse(String(reader.result));
      if (!Array.isArray(parsed.items) || !Array.isArray(parsed.categories)) {
        throw new Error("Invalid format");
      }
      state = {
        categories: parsed.categories.length > 0 ? parsed.categories : [...DEFAULT_CATEGORIES],
        items: parsed.items
      };
      ui.selectedCategory = "All";
      saveData();
      render();
      showToast("Backup imported successfully.");
    } catch {
      showToast("Invalid JSON backup file.");
    } finally {
      event.target.value = "";
    }
  };
  reader.readAsText(file);
}

/* ==========================================================================
   SUBTLE CONFETTI EFFECT ON COMPLETION
   ========================================================================== */
function launchConfetti() {
  const canvas = els.confettiCanvas;
  const ctx = canvas.getContext("2d");
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;

  const colors = ["#9b82d4", "#70c1a3", "#f093a8", "#7db9e8", "#f3cf7a"];
  const pieces = Array.from({ length: 48 }, () => ({
    x: canvas.width * 0.5 + (Math.random() - 0.5) * 260,
    y: canvas.height * 0.35,
    r: 4 + Math.random() * 5,
    vx: (Math.random() - 0.5) * 9,
    vy: -6 - Math.random() * 6,
    color: colors[Math.floor(Math.random() * colors.length)],
    alpha: 1
  }));

  let frame = 0;
  function tick() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    pieces.forEach(p => {
      p.x += p.vx;
      p.y += p.vy;
      p.vy += 0.28;
      p.alpha -= 0.016;
      ctx.globalAlpha = Math.max(0, p.alpha);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.globalAlpha = 1;
    frame++;
    if (frame < 75) requestAnimationFrame(tick);
    else ctx.clearRect(0, 0, canvas.width, canvas.height);
  }
  tick();
}

/* ==========================================================================
   EVENT LISTENERS
   ========================================================================== */
function bindEvents() {
  els.btnNewItem.addEventListener("click", () => openItemModal());
  els.btnEmptyAdd.addEventListener("click", () => openItemModal());
  els.btnCloseItemModal.addEventListener("click", () => els.itemModal.close());
  els.btnCancelItem.addEventListener("click", () => els.itemModal.close());
  els.itemForm.addEventListener("submit", saveItemFromModal);

  els.itemType.addEventListener("change", syncItemFormVisibility);
  els.itemCompleted.addEventListener("change", syncItemFormVisibility);
  els.itemProgress.addEventListener("input", () => {
    els.itemProgressLabel.textContent = `${els.itemProgress.value}%`;
  });

  els.btnManageCats.addEventListener("click", () => {
    renderCategoryManager();
    els.catModal.showModal();
  });
  els.btnCloseCatModal.addEventListener("click", () => els.catModal.close());
  els.btnDoneCats.addEventListener("click", () => els.catModal.close());
  els.catForm.addEventListener("submit", addCategory);
  els.catList.addEventListener("click", e => {
    const btn = e.target.closest("[data-del-cat]");
    if (btn) removeCategory(btn.dataset.delCat);
  });

  els.categoryChips.addEventListener("click", e => {
    const chip = e.target.closest(".chip");
    if (!chip) return;
    ui.selectedCategory = chip.dataset.cat;
    render();
  });

  els.inputSearch.addEventListener("input", () => {
    ui.searchQuery = els.inputSearch.value;
    renderItems();
  });

  els.selectType.addEventListener("change", () => {
    ui.selectedType = els.selectType.value;
    renderItems();
  });

  els.selectStatus.addEventListener("change", () => {
    ui.selectedStatus = els.selectStatus.value;
    renderItems();
  });

  els.btnViewGrid.addEventListener("click", () => {
    ui.viewMode = "grid";
    els.btnViewGrid.classList.add("is-active");
    els.btnViewBoard.classList.remove("is-active");
    els.btnViewGrid.setAttribute("aria-pressed", "true");
    els.btnViewBoard.setAttribute("aria-pressed", "false");
    renderItems();
  });

  els.btnViewBoard.addEventListener("click", () => {
    ui.viewMode = "board";
    els.btnViewBoard.classList.add("is-active");
    els.btnViewGrid.classList.remove("is-active");
    els.btnViewBoard.setAttribute("aria-pressed", "true");
    els.btnViewGrid.setAttribute("aria-pressed", "false");
    renderItems();
  });

  /* Delegated actions on item cards */
  els.itemsContainer.addEventListener("click", e => {
    const btn = e.target.closest("[data-action]");
    if (!btn) return;
    const id = btn.dataset.id;
    const action = btn.dataset.action;
    const item = state.items.find(i => i.id === id);
    if (!item) return;

    if (action === "toggle") {
      item.completed = !item.completed;
      item.completedDate = item.completed ? todayISO() : "";
      if (item.type === "goal" && item.completed) item.progress = 100;
      if (item.completed) launchConfetti();
      saveData();
      render();
      showToast(item.completed ? "Completed!" : "Moved back to active.");
    } else if (action === "edit") {
      openItemModal(item);
    } else if (action === "delete") {
      state.items = state.items.filter(i => i.id !== id);
      saveData();
      render();
      showToast("Item deleted.");
    }
  });

  /* Live inline progress slider */
  els.itemsContainer.addEventListener("input", e => {
    const slider = e.target.closest("[data-action='progress']");
    if (!slider) return;
    const item = state.items.find(i => i.id === slider.dataset.id);
    if (!item) return;
    item.progress = Number(slider.value);
    const card = slider.closest(".item-card");
    if (card) {
      const label = card.querySelector(".goal-progress-header span:last-child");
      const fill = card.querySelector(".progress-fill");
      if (label) label.textContent = `${item.progress}%`;
      if (fill) fill.style.width = `${item.progress}%`;
    }
  });

  els.itemsContainer.addEventListener("change", e => {
    const slider = e.target.closest("[data-action='progress']");
    if (!slider) return;
    const item = state.items.find(i => i.id === slider.dataset.id);
    if (!item) return;
    item.progress = Number(slider.value);
    if (item.progress === 100 && !item.completed) {
      item.completed = true;
      item.completedDate = todayISO();
      launchConfetti();
      showToast("Goal reached!");
    }
    saveData();
    render();
  });

  els.btnExport.addEventListener("click", exportJSON);
  els.inputImport.addEventListener("change", importJSON);
}

/* Boot */
loadData();
bindEvents();
render();
