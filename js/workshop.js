import * as THREE from "three";
import { box, geo, group, part, paintGroup } from "./kit.js";
import { arch, column, dome, gable, pediment, spire, windowUnit } from "./shapes.js";
import { buildFreeform, catalog, extractPart } from "./freeform.js";
import { clone, loadDesign, saveDesign } from "./storage.js";

export const PRESETS = [
  ["Ivory", "#E8E3D9"],
  ["Red", "#FF595E"],
  ["Orange", "#FF9636"],
  ["Yellow", "#FFD83D"],
  ["Green", "#52CE79"],
  ["Blue", "#4295FF"],
  ["Purple", "#A875EF"],
  ["White", "#FFFFFF"],
];

const ROOFS = [
  ["roman-dome", "Roman dome", "Ancient Roman"],
  ["renaissance-dome", "Renaissance dome", "Renaissance"],
  ["gothic-spire", "Gothic spire", "Gothic"],
  ["gabled", "Gabled roof", "Romanesque"],
  ["baroque-roof", "Baroque roof", "Baroque"],
];
const COLUMNS = [
  ["doric", "Doric", "Classical"],
  ["ionic", "Ionic", "Classical"],
  ["corinthian", "Corinthian", "Classical"],
  ["gothic", "Gothic clustered", "Gothic"],
];
const ARCHES = [
  ["round", "Roman rounded arch", "Ancient Roman"],
  ["pointed", "Gothic pointed arch", "Gothic"],
  ["romanesque", "Romanesque arch", "Romanesque"],
  ["renaissance", "Renaissance arch", "Renaissance"],
];
const WINDOWS = [
  ["rounded", "Rounded window", "Romanesque"],
  ["gothic", "Gothic tracery", "Gothic"],
  ["rose", "Rose window", "Gothic"],
  ["rectangular", "Rectangular window", "Renaissance"],
  ["baroque", "Baroque window", "Baroque"],
];
const FACADES = [
  ["classical", "Classical facade", "Classical"],
  ["romanesque", "Romanesque wall", "Romanesque"],
  ["gothic", "Gothic facade", "Gothic"],
  ["renaissance", "Renaissance facade", "Renaissance"],
  ["baroque", "Baroque facade", "Baroque"],
];
const DECORATIONS = [
  ["pediment", "Classical pediment", "Classical"],
  ["pinnacles", "Gothic pinnacles", "Gothic"],
  ["balustrade", "Balustrade", "Renaissance"],
  ["cornice", "Decorative cornice", "Classical"],
  ["sculpture", "Sculptural ornament", "Baroque"],
];

export const library = [
  { id: "roof", label: "Roofs", options: ROOFS },
  { id: "columns", label: "Columns", options: COLUMNS },
  { id: "arches", label: "Arches", options: ARCHES },
  { id: "windows", label: "Windows", options: WINDOWS },
  { id: "facade", label: "Walls and facades", options: FACADES },
  { id: "decoration", label: "Decorations", options: DECORATIONS },
  { id: "podium", label: "Foundation", options: [["podium", "Podium", "Base"]] },
];

export const workshopCamera = { position: [9.2, 5.4, 12.4], target: [0, 1.6, 0.2], fov: 32, min: 6, max: 24 };

export function defaultDesign() {
  return {
    version: 2,
    name: "Untitled study",
    finished: false,
    mode: "customize",
    freeform: [],
    roof: "gabled",
    facade: "classical",
    arch: "round",
    window: "rectangular",
    decoration: "pediment",
    decorationOn: true,
    podiumColor: "#E8E3D9",
    roofColor: "#E8E3D9",
    facadeColor: "#E8E3D9",
    decorationColor: "#E8E3D9",
    columns: Array.from({ length: 6 }, () => ({ style: "doric", color: "#E8E3D9", on: true })),
    windows: Array.from({ length: 4 }, () => ({ color: "#E8E3D9", on: true })),
    arches: Array.from({ length: 3 }, () => ({ color: "#E8E3D9", on: true })),
  };
}

function option(list, id) {
  return list.find((item) => item[0] === id) || list[0];
}

function archKind(id) {
  if (id === "pointed" || id === "gothic") return "pointed";
  if (id === "renaissance") return "classical";
  return "round";
}

function windowKind(id) {
  if (id === "rounded") return "romanesque";
  if (id === "rectangular") return "renaissance";
  return id;
}

export function buildDesign(parent, design) {
  const podium = part(parent, [0, 0, 0], [0, 0, 0], null, "podium", "Podium");
  box(podium, [8.2, 0.16, 5.4], [0, 0.08, 0], null, "stone");
  box(podium, [7.4, 0.14, 4.6], [0, 0.22, 0], null, "stone");
  paintGroup(podium, design.podiumColor);

  const facade = part(parent, [0, 0.36, 0], [0, 0, 0], null, "facade", "Facade");
  box(facade, [6.4, 2.35, 2.4], [0, 1.18, -0.35], {});
  if (design.facade === "classical") {
    [-2.4, 2.4].forEach((x) => box(facade, [0.28, 2.2, 0.28], [x, 1.15, 0.9], {}));
  } else if (design.facade === "romanesque") {
    [-1.6, 0, 1.6].forEach((x) => arch(group(facade, [x, 0, 0.9]), { span: 0.7, pier: 0.7, depth: 0.16, thickness: 0.1, kind: "round" }, {}));
  } else if (design.facade === "gothic") {
    box(facade, [6.5, 0.08, 2.5], [0, 2.35, -0.35], {});
    ;[-2.2, 2.2].forEach((x) => box(facade, [0.16, 0.7, 0.16], [x, 2.7, 0.2], {}));
  } else if (design.facade === "renaissance") {
    [0.7, 1.35, 2].forEach((y) => box(facade, [6.5, 0.06, 2.5], [0, y, -0.35], {}));
  } else {
    geo(facade, new THREE.TorusGeometry(0.45, 0.08, 6, 10, Math.PI), [-2.5, 1.7, 0.95], [0, 0, Math.PI / 2], null, {});
    geo(facade, new THREE.TorusGeometry(0.45, 0.08, 6, 10, Math.PI), [2.5, 1.7, 0.95], [0, 0, -Math.PI / 2], null, {});
  }
  paintGroup(facade, design.facadeColor);

  design.arches.forEach((item, index) => {
    if (!item.on) return;
    const piece = part(parent, [-1.5 + index * 1.5, 0.36, 1.15], [0, 0, 0], null, `arch-${index}`, "Arch");
    const kind = archKind(design.arch);
    arch(piece, { span: design.arch === "romanesque" ? 0.85 : 0.72, pier: 0.85, depth: 0.2, thickness: design.arch === "romanesque" ? 0.12 : 0.07, kind }, {});
    paintGroup(piece, item.color);
  });

  design.windows.forEach((item, index) => {
    if (!item.on) return;
    const piece = part(parent, [-1.8 + index * 1.2, 1.7, 0.95], [0, 0, 0], null, `window-${index}`, "Window");
    windowUnit(piece, windowKind(design.window), {}, 0.85);
    paintGroup(piece, item.color);
  });

  const xs = [-2.5, -1.5, -0.5, 0.5, 1.5, 2.5];
  design.columns.forEach((item, index) => {
    if (!item.on) return;
    const piece = part(parent, [xs[index], 0.36, 1.85], [0, 0, 0], null, `column-${index}`, "Column");
    column(piece, item.style, 2.15, {}, item.style === "gothic" ? 0.08 : undefined);
    paintGroup(piece, item.color);
  });

  const roof = part(parent, [0, 2.75, -0.2], [0, 0, 0], null, "roof", "Roof");
  if (design.roof === "roman-dome") dome(roof, 1.15, {}, { withDrum: false, withLantern: false, variant: "renaissance" });
  else if (design.roof === "renaissance-dome") dome(roof, 1.2, {}, { variant: "renaissance" });
  else if (design.roof === "gothic-spire") spire(group(roof, [0, 0, -0.2]), 2.8, 0.42, {});
  else if (design.roof === "baroque-roof") {
    box(roof, [6.6, 0.45, 2.6], [0, 0.2, -0.2], {});
    dome(group(roof, [0, 0.45, -0.2]), 0.7, {}, { variant: "baroque" });
  } else gable(roof, 2.5, 6.6, 0.7, {});
  paintGroup(roof, design.roofColor);

  if (design.decorationOn) {
    const ornament = part(parent, [0, 2.55, 1.25], [0, 0, 0], null, "decoration", "Decoration");
    const width = 2.4;
    if (design.decoration === "pediment") pediment(ornament, width, 0.5, 0.12, {});
    else if (design.decoration === "pinnacles") [-0.9, -0.3, 0.3, 0.9].forEach((x) => spire(group(ornament, [x, 0, 0]), 0.7, 0.08, {}));
    else if (design.decoration === "balustrade") {
      box(ornament, [width, 0.05, 0.1], [0, 0.28, 0], {});
      for (let index = 0; index < 9; index += 1) geo(ornament, new THREE.CylinderGeometry(0.03, 0.04, 0.24, 6), [-1 + index * 0.25, 0.14, 0], null, null, {});
    } else if (design.decoration === "cornice") {
      box(ornament, [width + 0.4, 0.1, 0.22], [0, 0.2, 0], {});
      box(ornament, [width + 0.1, 0.06, 0.14], [0, 0.32, 0], {});
    } else {
      geo(ornament, new THREE.SphereGeometry(0.18, 16, 12), [0, 0.2, 0], null, null, {});
      geo(ornament, new THREE.TorusGeometry(0.28, 0.04, 8, 18), [0, 0.2, 0], null, null, {});
    }
    paintGroup(ornament, design.decorationColor);
  }
  return parent;
}

export function pieces(design) {
  const rows = [
    { id: "podium", name: "Podium", style: "Base", color: design.podiumColor, on: true, removable: false, category: "podium" },
    { id: "facade", name: option(FACADES, design.facade)[1], style: option(FACADES, design.facade)[2], color: design.facadeColor, on: true, removable: false, category: "facade" },
    { id: "roof", name: option(ROOFS, design.roof)[1], style: option(ROOFS, design.roof)[2], color: design.roofColor, on: true, removable: false, category: "roof" },
  ];
  design.columns.forEach((item, index) => rows.push({ id: `column-${index}`, name: `Column ${index + 1}`, style: option(COLUMNS, item.style)[2], detail: option(COLUMNS, item.style)[1], color: item.color, on: item.on, removable: true, category: "columns" }));
  design.arches.forEach((item, index) => rows.push({ id: `arch-${index}`, name: `Arch ${index + 1}`, style: option(ARCHES, design.arch)[2], detail: option(ARCHES, design.arch)[1], color: item.color, on: item.on, removable: true, category: "arches" }));
  design.windows.forEach((item, index) => rows.push({ id: `window-${index}`, name: `Window ${index + 1}`, style: option(WINDOWS, design.window)[2], detail: option(WINDOWS, design.window)[1], color: item.color, on: item.on, removable: true, category: "windows" }));
  rows.push({ id: "decoration", name: option(DECORATIONS, design.decoration)[1], style: option(DECORATIONS, design.decoration)[2], color: design.decorationColor, on: design.decorationOn, removable: true, category: "decoration" });
  return rows;
}

function creationRows(design) {
  if (design?.mode === "freeform") {
    return (design.freeform || []).map((item) => ({ name: `${item.buildingName} ${item.name}`, style: item.buildingName, detail: item.buildingName, color: item.color, on: true, category: item.building }));
  }
  return pieces(design);
}

export function architecturalDna(design) {
  const counts = new Map();
  creationRows(design)
    .filter((item) => item.on && item.category !== "podium")
    .forEach((item) => counts.set(item.style, (counts.get(item.style) || 0) + 1));
  const total = [...counts.values()].reduce((sum, value) => sum + value, 0) || 1;
  const rows = [...counts.entries()].map(([label, count]) => {
    const exact = (count / total) * 100;
    return { label, count, percent: Math.floor(exact), fraction: exact % 1 };
  });
  let remainder = 100 - rows.reduce((sum, row) => sum + row.percent, 0);
  [...rows].sort((a, b) => b.fraction - a.fraction).forEach((row) => {
    if (remainder <= 0) return;
    row.percent += 1;
    remainder -= 1;
  });
  return rows.sort((a, b) => b.percent - a.percent || a.label.localeCompare(b.label));
}

export function colourPalette(design) {
  const map = new Map();
  creationRows(design)
    .filter((item) => item.on)
    .forEach((item) => {
      const hex = item.color.toUpperCase();
      if (!map.has(hex)) map.set(hex, []);
      map.get(hex).push(item.name);
    });
  return [...map.entries()].map(([hex, names]) => ({ hex, names }));
}

export function mountWorkshop(viewer, status) {
  let design = loadDesign(defaultDesign());
  let past = [];
  let future = [];
  let selected = null;
  let mode = null;
  let booted = false;
  let colorGesture = false;
  let spawn = null;

  const libraryEl = document.querySelector("#library");
  const panel = document.querySelector("#customize");

  function persist() {
    saveDesign(design);
  }

  function prepare(next) {
    const loaded = loadDesign(defaultDesign());
    if (!Array.isArray(loaded.freeform)) loaded.freeform = [];
    design = loaded;
    if (next) design.mode = next;
  }

  function current() {
    if (mode === "freeform") return (design.freeform || []).find((item) => item.uid === selected) || null;
    return pieces(design).find((item) => item.id === selected) || null;
  }

  function refreshHistory() {
    const undo = document.querySelector("#undo");
    const redo = document.querySelector("#redo");
    if (undo) undo.disabled = past.length === 0;
    if (redo) redo.disabled = future.length === 0;
  }

  function setModeActive(next) {
    document.querySelectorAll("[data-enter]").forEach((button) => {
      if (button.closest("#mode-switch")) button.dataset.active = button.dataset.enter === next ? "true" : "false";
    });
  }

  function showChooser() {
    mode = null;
    document.querySelector("#workshop-chooser").hidden = false;
    document.querySelector("#workshop-workspace").hidden = true;
    document.querySelector("#workshop-tools").hidden = true;
    document.querySelector("#mode-switch").hidden = false;
    document.querySelector("#workshop-title").textContent = "Choose a workshop";
    setModeActive(null);
    viewer.canDrag = null;
    viewer.onMove = null;
    viewer.onTransform = null;
    viewer.attachMover(null);
    viewer.pause();
  }

  function rebuildCustom() {
    const spec = { id: "workshop", build: (target) => buildDesign(target, design), camera: workshopCamera };
    const options = { markers: false, zoom: true, pan: false, autoRotate: false, plinth: 6.4 };
    if (!booted) {
      booted = true;
      viewer.show(spec, options).then(() => viewer.select(selected));
    } else {
      const root = new THREE.Group();
      buildDesign(root, design);
      viewer.replace(root, true);
      viewer.select(selected);
    }
  }

  function rebuildFree() {
    const spec = { id: "freeform", build: (target) => buildFreeform(target, design.freeform || []), camera: workshopCamera };
    const options = { markers: false, zoom: true, pan: false, autoRotate: false, plinth: 8 };
    if (!booted) {
      booted = true;
      viewer.show(spec, options).then(() => {
        if (mode !== "freeform") return;
        viewer.select(selected);
        syncMover();
      });
    } else {
      const root = new THREE.Group();
      buildFreeform(root, design.freeform || []);
      viewer.replace(root, true);
      viewer.select(selected);
      syncMover();
    }
  }

  function rebuild() {
    if (mode === "freeform") rebuildFree();
    else if (mode === "customize") rebuildCustom();
    render();
  }

  function mutate(change) {
    past.push(clone(design));
    if (past.length > 40) past.shift();
    future = [];
    change();
    persist();
    rebuild();
    refreshHistory();
  }

  function remember() {
    if (colorGesture) return;
    past.push(clone(design));
    if (past.length > 40) past.shift();
    future = [];
    colorGesture = true;
    refreshHistory();
  }

  function paint() {
    if (mode === "freeform") {
      (design.freeform || []).forEach((item) => viewer.paintPiece(item.uid, item.color));
    } else {
      pieces(design).forEach((item) => {
        if (item.on) viewer.paintPiece(item.id, item.color);
      });
    }
    persist();
    const hex = document.querySelector("#hex-input");
    const picker = document.querySelector("#color-picker");
    const item = current();
    if (!item) return;
    if (hex && document.activeElement !== hex) hex.value = item.color;
    if (picker && document.activeElement !== picker) picker.value = item.color.toLowerCase();
  }

  function mutateColor(change) {
    remember();
    change();
    paint();
    status("Colour updated");
  }

  function setPieceColor(id, color) {
    if (mode === "freeform") {
      const item = (design.freeform || []).find((piece) => piece.uid === id);
      if (item) item.color = color;
      return;
    }
    if (id === "podium") design.podiumColor = color;
    else if (id === "facade") design.facadeColor = color;
    else if (id === "roof") design.roofColor = color;
    else if (id === "decoration") design.decorationColor = color;
    else if (id?.startsWith("column-")) design.columns[Number(id.split("-")[1])].color = color;
    else if (id?.startsWith("window-")) design.windows[Number(id.split("-")[1])].color = color;
    else if (id?.startsWith("arch-")) design.arches[Number(id.split("-")[1])].color = color;
  }

  function swatches(color) {
    return PRESETS.map(([name, hex]) => `<button type="button" class="swatch-btn" data-swatch="${hex}" style="background:${hex}" aria-label="${name}" ${String(color).toUpperCase() === hex.toUpperCase() ? 'data-current="true"' : ""}></button>`).join("");
  }

  function randomButton() {
    return `<button type="button" id="random-color" class="shuffle"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h4l3 4M4 17h4l8-10h4M15 5l5 2-2 5M15 19l5-2-2-5" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg><span>Randomize colours</span></button>`;
  }

  function colourSet() {
    const colors = PRESETS.map(([, hex]) => hex);
    for (let index = colors.length - 1; index > 0; index -= 1) {
      const swap = Math.floor(Math.random() * (index + 1));
      [colors[index], colors[swap]] = [colors[swap], colors[index]];
    }
    return colors;
  }

  function randomizeColours() {
    const placed = mode === "freeform"
      ? (design.freeform || []).map((item) => item.color)
      : pieces(design).filter((item) => item.on).map((item) => item.color);
    if (!placed.length) return;
    let colors = colourSet();
    const same = placed.every((color, index) => color.toUpperCase() === colors[index % colors.length].toUpperCase());
    if (same) colors = [...colors.slice(1), colors[0]];
    let cursor = 0;
    const next = () => colors[cursor++ % colors.length];
    mutate(() => {
      if (mode === "freeform") {
        design.freeform.forEach((item) => { item.color = next(); });
        return;
      }
      if (pieces(design).some((item) => item.id === "podium" && item.on)) design.podiumColor = next();
      design.facadeColor = next();
      design.roofColor = next();
      design.columns.forEach((item) => { if (item.on) item.color = next(); });
      design.arches.forEach((item) => { if (item.on) item.color = next(); });
      design.windows.forEach((item) => { if (item.on) item.color = next(); });
      if (design.decorationOn) design.decorationColor = next();
    });
    status("Colours randomised");
  }

  function thumb(src) {
    return `<img src="${src}" alt="" draggable="false" width="480" height="360">`;
  }

  function renderLibrary() {
    if (mode === "freeform") {
      const placed = current();
      libraryEl.innerHTML = catalog.map((building) => {
        const buttons = building.parts.map(([partId, name]) => {
          const active = placed?.building === building.id && placed?.part === partId;
          return `<button type="button" class="piece-card" data-building="${building.id}" data-part="${partId}" data-name="${escape(name)}" data-source="${escape(building.name)}" data-active="${active ? "true" : "false"}">${thumb(`./assets/thumbs/parts/${building.id}-${partId}.png`)}<span>${escape(name)}</span></button>`;
        }).join("");
        return `<details open><summary><span class="kicker">${escape(building.name)}</span></summary><div class="piece-grid">${buttons}</div></details>`;
      }).join("");
      return;
    }
    const item = current();
    libraryEl.innerHTML = `${library.map((category) => {
      const buttons = category.options.map(([id, name]) => {
        const active = item?.category === category.id && (category.id === "podium" || isStyle(item, id));
        return `<button type="button" class="piece-card" data-style-card="true" data-cat="${category.id}" data-option="${id}" data-active="${active ? "true" : "false"}">${thumb(`./assets/thumbs/styles/${category.id}-${id}.png`)}<span>${escape(name)}</span></button>`;
      }).join("");
      return `<details open><summary><span class="kicker">${escape(category.label)}</span></summary><div class="piece-grid">${buttons}</div></details>`;
    }).join("")}<button type="button" id="reset-workshop">Reset building</button>`;
  }

  function isStyle(item, id) {
    if (item.category === "columns") return design.columns[Number(item.id.split("-")[1])]?.style === id;
    if (item.category === "roof") return design.roof === id;
    if (item.category === "facade") return design.facade === id;
    if (item.category === "arches") return design.arch === id;
    if (item.category === "windows") return design.window === id;
    if (item.category === "decoration") return design.decoration === id;
    return false;
  }

  function renderCustomPanel() {
    const item = current();
    if (!item) {
      panel.innerHTML = `<h2>Nothing selected</h2><h3>Colour</h3>${randomButton()}`;
      return;
    }
    const kin = pieces(design).filter((piece) => piece.category === item.category);
    const picks = kin.length > 1
      ? `<div class="choices piece-picks">${kin.map((piece) => `<button type="button" data-piece="${piece.id}" data-active="${piece.id === item.id ? "true" : "false"}"><span>${escape(piece.name)}</span></button>`).join("")}</div>`
      : "";
    const removed = pieces(design).filter((piece) => !piece.on && piece.category === item.category).map((piece) => `<li><span>${escape(piece.name)}</span><button type="button" data-restore="${piece.id}">Restore</button></li>`).join("");
    panel.innerHTML = `<p class="kicker">${escape(item.style)}</p><h2>${escape(item.name)}</h2>
      ${picks}
      <h3>Colour</h3>
      <div class="swatches">${swatches(item.color)}</div>
      ${randomButton()}
      <label class="hex-row">Picker <input id="color-picker" type="color" value="${item.color}"></label>
      <label class="hex-row">HEX <input id="hex-input" value="${item.color}" maxlength="7" spellcheck="false"></label>
      <div class="actions">
        <button type="button" id="reset-color">Reset colour</button>
        <button type="button" id="reset-piece">Reset piece</button>
        ${item.removable ? `<button type="button" id="remove-piece">${item.on ? "Remove" : "Restore"}</button>` : ""}
      </div>
      ${removed ? `<h3>Removed</h3><ul class="removed">${removed}</ul>` : ""}`;
  }

  function renderFreePanel() {
    const item = current();
    if (!item) {
      panel.innerHTML = design.freeform?.length
        ? `<h2>Nothing selected</h2><h3>Colour</h3>${randomButton()}<button type="button" id="reset-workshop">Clear stage</button>`
        : `<h2>Empty</h2>`;
      return;
    }
    const degrees = Math.round((item.rotationY || 0) * 180 / Math.PI);
    const size = Math.round((item.scale || 1) * 100);
    panel.innerHTML = `<p class="kicker">${escape(item.buildingName)}</p><h2>${escape(item.name)}</h2>
      <label class="range-row">Turn <input id="spin" type="range" min="-180" max="180" value="${degrees}"></label>
      <label class="range-row">Size <input id="size" type="range" min="30" max="220" value="${size}"></label>
      <h3>Colour</h3>
      <div class="swatches">${swatches(item.color)}</div>
      ${randomButton()}
      <label class="hex-row">Picker <input id="color-picker" type="color" value="${item.color}"></label>
      <label class="hex-row">HEX <input id="hex-input" value="${item.color}" maxlength="7" spellcheck="false"></label>
      <div class="actions">
        <button type="button" id="duplicate">Duplicate</button>
        <button type="button" id="delete-piece">Delete</button>
        <button type="button" id="reset-color">Reset colour</button>
      </div>`;
  }

  function render() {
    if (!mode) return;
    renderLibrary();
    if (mode === "freeform") renderFreePanel();
    else renderCustomPanel();
    refreshHistory();
  }

  function targetFor(category) {
    const item = current();
    if (item?.category === category) return item.id;
    const match = pieces(design).find((piece) => piece.category === category && piece.on) || pieces(design).find((piece) => piece.category === category);
    return match ? match.id : selected;
  }

  function applyStyleToSelected(id) {
    const item = current();
    if (!item) return;
    mutate(() => {
      if (item.category === "columns") design.columns[Number(item.id.split("-")[1])].style = id;
      else if (item.category === "roof") design.roof = id;
      else if (item.category === "facade") design.facade = id;
      else if (item.category === "arches") design.arch = id;
      else if (item.category === "windows") design.window = id;
      else if (item.category === "decoration") design.decoration = id;
      status("Style updated");
    });
  }

  function normalizeHex(value) {
    const raw = String(value).trim().replace(/^#/, "");
    if (!/^[0-9a-fA-F]{6}$/.test(raw)) return null;
    return `#${raw.toUpperCase()}`;
  }

  function nextUid() {
    const numbers = (design.freeform || []).map((item) => Number(String(item.uid).replace(/\D/g, "")) || 0);
    return `piece-${Math.max(0, ...numbers) + 1}`;
  }

  function addPiece(spec, point) {
    const extracted = extractPart(spec.building, spec.part);
    if (!extracted) {
      status("That piece could not be placed.");
      return;
    }
    const x = point ? THREE.MathUtils.clamp(point.x, -12, 12) : 0;
    const z = point ? THREE.MathUtils.clamp(point.z, -12, 12) : 0;
    const item = {
      uid: nextUid(),
      building: spec.building,
      part: spec.part,
      name: spec.name,
      buildingName: spec.buildingName,
      color: "#E8E3D9",
      position: [x, 0, z],
      rotationY: 0,
      scale: extracted.fit,
    };
    mutate(() => {
      design.freeform.push(item);
      selected = item.uid;
    });
    status(`${item.name} placed`);
  }

  function applyLive() {
    const item = current();
    const node = item ? viewer.findPart(item.uid) : null;
    if (!node) return;
    node.rotation.y = item.rotationY || 0;
    node.scale.setScalar(item.scale || 1);
  }

  function setOn(id, on) {
    if (id === "decoration") design.decorationOn = on;
    else if (id.startsWith("column-")) design.columns[Number(id.split("-")[1])].on = on;
    else if (id.startsWith("window-")) design.windows[Number(id.split("-")[1])].on = on;
    else if (id.startsWith("arch-")) design.arches[Number(id.split("-")[1])].on = on;
  }

  function resetPiece(id) {
    const fresh = defaultDesign();
    if (id === "podium") design.podiumColor = fresh.podiumColor;
    else if (id === "facade") {
      design.facade = fresh.facade;
      design.facadeColor = fresh.facadeColor;
    } else if (id === "roof") {
      design.roof = fresh.roof;
      design.roofColor = fresh.roofColor;
    } else if (id === "decoration") {
      design.decoration = fresh.decoration;
      design.decorationColor = fresh.decorationColor;
      design.decorationOn = true;
    } else if (id.startsWith("column-")) design.columns[Number(id.split("-")[1])] = { ...fresh.columns[0] };
    else if (id.startsWith("window-")) design.windows[Number(id.split("-")[1])] = { ...fresh.windows[0] };
    else if (id.startsWith("arch-")) design.arches[Number(id.split("-")[1])] = { ...fresh.arches[0] };
  }

  function commitMove(id, position) {
    if (mode !== "freeform") return;
    const item = (design.freeform || []).find((piece) => piece.uid === id);
    if (!item) return;
    const previous = item.position || [0, 0, 0];
    if (previous.every((value, index) => Math.abs(value - position[index]) < 0.001)) return;
    past.push(clone(design));
    if (past.length > 40) past.shift();
    future = [];
    item.position = [position[0], position[1], position[2]];
    const node = viewer.findPart(id);
    if (node?.userData.base) node.userData.base.copy(node.position);
    persist();
    refreshHistory();
    status("Piece moved");
  }

  function syncMover() {
    if (mode !== "freeform" || !selected) {
      viewer.attachMover(null);
      return;
    }
    viewer.attachMover(viewer.findPart(selected));
  }

  function bindPointer() {
    viewer.canDrag = null;
    viewer.onMove = null;
    viewer.onTransform = mode === "freeform" ? commitMove : null;
    viewer.onSelect = (id) => {
      if (mode === "freeform") {
        if (!(design.freeform || []).some((item) => item.uid === id)) return;
      } else if (!pieces(design).some((item) => item.id === id)) return;
      selected = id;
      viewer.select(id);
      render();
      syncMover();
      status(`${current()?.name || "Piece"} selected`);
    };
    viewer.labelFor = (id) => {
      if (mode === "freeform") return (design.freeform || []).find((item) => item.uid === id)?.name || "";
      return pieces(design).find((item) => item.id === id)?.name || "";
    };
  }

  function openMode(next) {
    prepare(next);
    mode = next;
    past = [];
    future = [];
    selected = null;
    booted = false;
    colorGesture = false;
    document.querySelector("#workshop-chooser").hidden = true;
    document.querySelector("#workshop-workspace").hidden = false;
    document.querySelector("#workshop-tools").hidden = false;
    document.querySelector("#mode-switch").hidden = false;
    document.querySelector("#workshop-title").textContent = next === "freeform" ? "Freeform" : "Customize";
    const hint = document.querySelector("#workshop-hint");
    if (hint) hint.textContent = next === "freeform" ? "Drag a piece onto the stage · Select it, then drag the arrows" : "Drag to rotate · Scroll to zoom · Click a piece";
    setModeActive(next);
    bindPointer();
    viewer.resume();
    rebuild();
    requestAnimationFrame(() => viewer.resize());
    status("");
  }

  window.addEventListener("pointerup", () => {
    colorGesture = false;
  });

  document.querySelector("#mode-switch").addEventListener("click", (event) => {
    const button = event.target.closest("[data-enter]");
    if (!button) return;
    const next = button.dataset.enter;
    if (location.hash === `#workshop/${next}`) openMode(next);
    else location.hash = `#workshop/${next}`;
  });
  document.querySelector("#workshop-chooser").addEventListener("click", (event) => {
    const button = event.target.closest("[data-enter]");
    if (!button) return;
    location.hash = `#workshop/${button.dataset.enter}`;
  });

  function chooseStyle(category, id) {
    selected = targetFor(category);
    const item = current();
    if (!item) return;
    if (category === "podium" || !id || isStyle(item, id)) {
      viewer.select(selected);
      render();
      status(`${item.name} selected`);
      return;
    }
    viewer.select(selected);
    applyStyleToSelected(id);
  }

  libraryEl.addEventListener("click", (event) => {
    const styleCard = event.target.closest("[data-style-card]");
    if (styleCard && mode === "customize") {
      chooseStyle(styleCard.dataset.cat, styleCard.dataset.option);
      return;
    }
    if (event.target.closest("#reset-workshop")) askReset();
  });

  libraryEl.addEventListener("pointerdown", (event) => {
    const button = event.target.closest("[data-part]");
    if (!button || mode !== "freeform") return;
    spawn = { building: button.dataset.building, part: button.dataset.part, name: button.dataset.name, buildingName: button.dataset.source, x: event.clientX, y: event.clientY };
    button.setPointerCapture?.(event.pointerId);
  });
  libraryEl.addEventListener("pointerup", (event) => {
    if (!spawn) return;
    const moved = Math.hypot(event.clientX - spawn.x, event.clientY - spawn.y);
    const canvas = viewer.renderer.domElement;
    const rect = canvas.getBoundingClientRect();
    const inside = event.clientX >= rect.left && event.clientX <= rect.right && event.clientY >= rect.top && event.clientY <= rect.bottom;
    const spec = spawn;
    spawn = null;
    if (inside && moved > 8) addPiece(spec, viewer.groundAt(event.clientX, event.clientY));
    else status("Drag the piece onto the stage.");
  });

  panel.addEventListener("click", (event) => {
    const piece = event.target.closest("[data-piece]");
    if (piece) {
      selected = piece.dataset.piece;
      viewer.select(selected);
      render();
      status(`${current()?.name || "Piece"} selected`);
      return;
    }
    const swatch = event.target.closest("[data-swatch]");
    if (swatch && current()) mutateColor(() => setPieceColor(mode === "freeform" ? current().uid : selected, swatch.dataset.swatch));
    const style = event.target.closest("[data-style]");
    if (style) applyStyleToSelected(style.dataset.style);
    const restore = event.target.closest("[data-restore]");
    if (restore) {
      mutate(() => setOn(restore.dataset.restore, true));
      status("Component restored");
    }
    if (event.target.closest("#random-color")) randomizeColours();
    if (event.target.closest("#reset-color") && current()) mutateColor(() => setPieceColor(mode === "freeform" ? current().uid : selected, "#E8E3D9"));
    if (event.target.closest("#reset-piece") && selected) {
      mutate(() => resetPiece(selected));
      status("Piece reset");
    }
    if (event.target.closest("#remove-piece")) {
      const item = current();
      if (!item) return;
      mutate(() => setOn(item.id, !item.on));
      status(item.on ? "Component removed" : "Component restored");
    }
    if (event.target.closest("#duplicate") && mode === "freeform" && current()) {
      const item = current();
      mutate(() => {
        const copy = clone(item);
        copy.uid = nextUid();
        copy.position = [item.position[0] + 0.8, item.position[1], item.position[2] + 0.4];
        design.freeform.push(copy);
        selected = copy.uid;
      });
      status("Piece duplicated");
    }
    if (event.target.closest("#delete-piece") && mode === "freeform") {
      mutate(() => {
        design.freeform = design.freeform.filter((item) => item.uid !== selected);
        selected = null;
      });
      status("Piece deleted");
    }
    if (event.target.closest("#reset-workshop")) askReset();
  });

  panel.addEventListener("input", (event) => {
    const item = current();
    if (!item) return;
    if (event.target.id === "color-picker") mutateColor(() => setPieceColor(mode === "freeform" ? item.uid : selected, event.target.value.toUpperCase()));
    if (event.target.id === "hex-input") {
      const hex = normalizeHex(event.target.value);
      if (hex) mutateColor(() => setPieceColor(mode === "freeform" ? item.uid : selected, hex));
    }
    if (event.target.id === "spin" && mode === "freeform") {
      remember();
      item.rotationY = Number(event.target.value) * Math.PI / 180;
      applyLive();
      persist();
    }
    if (event.target.id === "size" && mode === "freeform") {
      remember();
      item.scale = Number(event.target.value) / 100;
      applyLive();
      persist();
    }
  });

  function askReset() {
    document.querySelector("#confirm-text").textContent = mode === "freeform"
      ? "Clear the freeform stage? Customize keeps its building."
      : "Reset the study building to ivory? Freeform keeps its pieces.";
    document.querySelector("#confirm").showModal();
    document.querySelector("#confirm").dataset.action = "reset-workshop";
  }

  document.querySelector("#undo").addEventListener("click", () => {
    if (!past.length) return;
    future.push(clone(design));
    design = past.pop();
    if (!Array.isArray(design.freeform)) design.freeform = [];
    selected = null;
    persist();
    rebuild();
    status("Undone");
  });
  document.querySelector("#redo").addEventListener("click", () => {
    if (!future.length) return;
    past.push(clone(design));
    design = future.pop();
    if (!Array.isArray(design.freeform)) design.freeform = [];
    selected = null;
    persist();
    rebuild();
    status("Redone");
  });
  document.querySelector("#finish").addEventListener("click", () => {
    if (!mode) return;
    design.mode = mode;
    design.finished = true;
    persist();
    status("Saved in this browser");
    location.hash = "#creation";
  });

  bindPointer();

  return {
    enter(requested) {
      if (requested === "customize" || requested === "freeform") openMode(requested);
      else showChooser();
    },
    resetAll() {
      past.push(clone(design));
      future = [];
      if (mode === "freeform") {
        design.freeform = [];
        selected = null;
      } else {
        const kept = design.freeform || [];
        design = defaultDesign();
        design.freeform = kept;
        design.mode = "customize";
        selected = null;
      }
      persist();
      rebuild();
      status(mode === "freeform" ? "Stage cleared" : "Building reset");
    },
    design: () => design,
  };
}

function escape(value) {
  return String(value).replace(/[&<>"']/g, (character) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[character]));
}
