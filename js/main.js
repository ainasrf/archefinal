import { buildings, getBuilding, pad, styleFilters } from "./buildings.js";
import { mountExplorer } from "./explorer.js?v=2";
import { plate } from "./plates.js";
import { escapeHtml, loadDesign, saveDesign } from "./storage.js";
import { Viewer } from "./viewer.js";
import { buildFreeform } from "./freeform.js";
import { architecturalDna, buildDesign, colourPalette, defaultDesign, mountWorkshop, pieces, workshopCamera } from "./workshop.js";

const pages = [...document.querySelectorAll("[data-page]")];
const navLinks = [...document.querySelectorAll("[data-nav]")];
const stage = document.querySelector("#stage");
const viewer = new Viewer(stage);
const explorer = mountExplorer(viewer, () => {});
const workshop = mountWorkshop(viewer, () => {});
let archiveFilter = "all";
let homePlayed = false;
const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

function route() {
  const raw = location.hash.replace(/^#\/?/, "");
  const [name, id] = raw.split("/");
  if (!name || name === "home") return { name: "home" };
  if ((name === "explore" || name === "study") && id) return { name: "explore", id };
  if (name === "explore") return { name: "explore", id: "pantheon" };
  if (name === "workshop") return { name: "workshop", id: id === "customize" || id === "freeform" ? id : null };
  if (["archive", "creation"].includes(name)) return { name };
  return { name: "home" };
}

function showPage(name, id) {
  pages.forEach((page) => {
    page.hidden = page.dataset.page !== name;
  });
  navLinks.forEach((link) => {
    const active = link.dataset.nav === name || (name === "explore" && link.dataset.nav === "archive") || (name === "workshop" && link.dataset.nav === id);
    link.dataset.active = active ? "true" : "false";
  });
  document.querySelector("#menu")?.setAttribute("hidden", "");
  window.scrollTo(0, 0);
}

function mountStage(slot) {
  const host = document.querySelector(slot);
  if (host && stage.parentElement !== host) host.appendChild(stage);
}

function renderArchive() {
  const list = buildings.filter((building) => archiveFilter === "all" || building.styles.includes(archiveFilter));
  document.querySelectorAll("[data-filter]").forEach((button) => {
    button.dataset.active = button.dataset.filter === archiveFilter ? "true" : "false";
  });
  const grid = document.querySelector("#archive-grid");
  grid.innerHTML = list
    .map(
      (building) => `<a class="card" href="#explore/${building.id}">
        <div class="plate">${plate(building.id)}</div>
        <div class="card-body">
          <div class="meta-row"><span>${pad(building.index)} / 06</span><span>${escapeHtml(building.dateLabel)}</span></div>
          <h2>${escapeHtml(building.name)}</h2>
          <p class="muted">${escapeHtml(building.location)} · ${escapeHtml(building.styleLabel)}</p>
          <p class="hook">${escapeHtml(building.prompt)}</p>
        </div>
      </a>`,
    )
    .join("");
}

function creationThumb(design, item) {
  if (item.category === "columns") {
    const style = design.columns[Number(item.id.split("-")[1])]?.style || "doric";
    return `./assets/thumbs/styles/columns-${style}.png`;
  }
  const styleId = {
    podium: "podium",
    facade: design.facade,
    roof: design.roof,
    arches: design.arch,
    windows: design.window,
    decoration: design.decoration,
  }[item.category];
  return styleId ? `./assets/thumbs/styles/${item.category}-${styleId}.png` : "";
}

function renderCreation() {
  const design = loadDesign(defaultDesign());
  if (!Array.isArray(design.freeform)) design.freeform = [];
  const freeform = design.mode === "freeform";
  const title = document.querySelector("#creation-title");
  if (title.getAttribute("contenteditable") !== "true") title.textContent = design.name || "Untitled study";
  document.querySelector("#edit-creation").href = `#workshop/${freeform ? "freeform" : "customize"}`;
  const dna = architecturalDna(design)
    .map((row) => `<div class="dna-row"><span>${escapeHtml(row.label)}</span><span class="track"><span style="width:${row.percent}%"></span></span><span>${row.percent}%</span></div>`)
    .join("");
  const componentRows = freeform
    ? (design.freeform || []).map((item) => ({
      name: item.name,
      detail: item.buildingName,
      color: item.color,
      thumb: `./assets/thumbs/parts/${item.building}-${item.part}.png`,
    }))
    : pieces(design).filter((item) => item.on).map((item) => ({
      name: item.name,
      detail: item.detail || item.style,
      color: item.color,
      thumb: creationThumb(design, item),
    }));
  const components = componentRows.length
    ? componentRows.map((item) => `<li><img src="${escapeHtml(item.thumb)}" alt="" width="480" height="360"><span>${escapeHtml(item.name)}</span><small>${escapeHtml(item.detail || "")}</small><i class="piece-swatch" style="background:${escapeHtml(item.color)}"></i></li>`).join("")
    : `<li class="creation-empty"><span>No pieces yet</span></li>`;
  const palette = colourPalette(design)
    .map(
      (item) => `<li><button type="button" class="swatch-btn" style="background:${escapeHtml(item.hex)}" data-copy="${escapeHtml(item.hex)}" aria-label="Copy ${escapeHtml(item.hex)}. ${escapeHtml(item.names.join(", "))}"></button><code>${escapeHtml(item.hex)}</code></li>`,
    )
    .join("");
  document.querySelector("#creation-copy").innerHTML = `<h2>Palette</h2><ul class="palette-grid">${palette || `<li><span>No colours yet</span></li>`}</ul><h2>Components</h2><ul class="creation-pieces">${components}</ul><h2>Architectural DNA</h2>${dna || `<p class="note">No pieces yet.</p>`}`;
  mountStage("#creation-slot");
  viewer.show(
    { id: "creation", build: (target) => (freeform ? buildFreeform(target, design.freeform || []) : buildDesign(target, design)), camera: workshopCamera },
    { markers: false, zoom: true, pan: true, autoRotate: !reduced, plinth: freeform ? 8 : 6.4 },
  );
  viewer.resume();
}

async function render() {
  const current = route();
  showPage(current.name === "explore" ? "explore" : current.name, current.id);
  if (current.name === "home") {
    mountStage("#hero-slot");
    const pantheon = getBuilding("pantheon");
    await viewer.show(pantheon, {
      markers: false,
      assemble: !homePlayed && !reduced,
      autoRotate: !reduced,
      zoom: true,
      pan: false,
      plinth: 5.6,
      camera: { position: [9.2, 4.5, 11.8], target: [0.1, 1.65, 0.35], fov: 28, min: 6, max: 20 },
    });
    homePlayed = true;
    viewer.resume();
  } else if (current.name === "archive") {
    renderArchive();
    viewer.pause();
  } else if (current.name === "explore") {
    mountStage("#explore-slot");
    viewer.resume();
    await explorer.enter(current.id);
  } else if (current.name === "workshop") {
    mountStage("#workshop-slot");
    viewer.resume();
    workshop.enter(current.id);
  } else if (current.name === "creation") {
    viewer.resume();
    renderCreation();
  } else {
    viewer.pause();
  }
}

document.querySelector("#filters").innerHTML = styleFilters.map((item) => `<button type="button" data-filter="${item.id}">${item.label}</button>`).join("");

document.body.addEventListener("click", (event) => {
  const filter = event.target.closest("[data-filter]");
  if (filter) {
    archiveFilter = filter.dataset.filter;
    renderArchive();
  }
  if (event.target.closest("#menu-button")) {
    const menu = document.querySelector("#menu");
    if (menu.hasAttribute("hidden")) menu.removeAttribute("hidden");
    else menu.setAttribute("hidden", "");
  }
  const copy = event.target.closest("[data-copy]");
  if (copy) {
    const hex = copy.dataset.copy;
    navigator.clipboard?.writeText(hex).then(
      () => {
        copy.setAttribute("aria-label", `Copied ${hex}`);
      },
      () => {},
    );
  }
  if (event.target.closest("#save-image")) {
    const design = loadDesign(defaultDesign());
    const link = document.createElement("a");
    link.href = viewer.snapshot();
    link.download = `${(design.name || "arche").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "arche"}.png`;
    link.click();
  }
  if (event.target.closest("#start-new")) {
    document.querySelector("#confirm-text").textContent = "Start a new building? The one saved in this browser will be replaced.";
    document.querySelector("#confirm").dataset.action = "start-new";
    document.querySelector("#confirm").showModal();
  }
  if (event.target.closest("#confirm-yes")) {
    const action = document.querySelector("#confirm").dataset.action;
    document.querySelector("#confirm").close();
    if (action === "reset-workshop") workshop.resetAll();
    if (action === "start-new") {
      saveDesign(defaultDesign());
      location.hash = "#workshop";
    }
  }
  if (event.target.closest("#confirm-no")) document.querySelector("#confirm").close();
});

const creationTitle = document.querySelector("#creation-title");

function beginTitleEdit() {
  if (creationTitle.getAttribute("contenteditable") === "true") return;
  creationTitle.contentEditable = "true";
  creationTitle.focus();
  const range = document.createRange();
  range.selectNodeContents(creationTitle);
  const selection = window.getSelection();
  selection.removeAllRanges();
  selection.addRange(range);
}

creationTitle.addEventListener("click", beginTitleEdit);
creationTitle.addEventListener("keydown", (event) => {
  const editing = creationTitle.getAttribute("contenteditable") === "true";
  if (!editing && (event.key === "Enter" || event.key === " ")) {
    event.preventDefault();
    beginTitleEdit();
    return;
  }
  if (editing && event.key === "Enter") {
    event.preventDefault();
    creationTitle.blur();
  }
});
creationTitle.addEventListener("paste", (event) => {
  event.preventDefault();
  const text = (event.clipboardData?.getData("text/plain") || "").replace(/\s+/g, " ");
  const selection = window.getSelection();
  if (selection?.rangeCount) selection.deleteFromDocument();
  creationTitle.textContent = `${creationTitle.textContent || ""}${text}`.replace(/\s+/g, " ").trim().slice(0, 60);
});
creationTitle.addEventListener("input", () => {
  if ((creationTitle.textContent || "").length <= 60) return;
  creationTitle.textContent = creationTitle.textContent.slice(0, 60);
});
creationTitle.addEventListener("blur", () => {
  if (creationTitle.getAttribute("contenteditable") !== "true") return;
  creationTitle.contentEditable = "false";
  const name = (creationTitle.textContent || "").replace(/\s+/g, " ").trim().slice(0, 60) || "Untitled study";
  creationTitle.textContent = name;
  const design = loadDesign(defaultDesign());
  design.name = name;
  saveDesign(design);
});

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape") document.querySelector("#menu")?.setAttribute("hidden", "");
});

window.addEventListener("hashchange", () => {
  render();
});

render();
