import { dossierFor } from "./dossiers.js?v=2";
import { getBuilding, neighbors, pad } from "./buildings.js";
import { escapeHtml } from "./storage.js";

export function mountExplorer(viewer, status) {
  const panel = document.querySelector("#explore-panel");
  const dock = document.querySelector("#slider-dock");
  const sectionRange = document.querySelector("#section-range");
  const explodeRange = document.querySelector("#explode-range");
  const sectionLabel = document.querySelector("#section-label");
  const explodeLabel = document.querySelector("#explode-label");
  let building = null;
  let mode = "explore";
  let selected = null;

  function component(id) {
    return building?.components.find((item) => item.id === id) || null;
  }

  function setStatus(text) {
    status(text);
  }

  function toolState() {
    document.querySelectorAll("[data-tool]").forEach((button) => {
      button.dataset.active = button.dataset.tool === mode ? "true" : "false";
    });
    const sectionOn = mode === "section";
    const explodeOn = mode === "exploded";
    dock.hidden = !(sectionOn || explodeOn);
    document.querySelector("#section-controls").hidden = !sectionOn;
    document.querySelector("#explode-controls").hidden = !explodeOn;
  }

  function figure(shot) {
    if (!shot) return "";
    const credit = shot.credit && shot.source
      ? ` · <a href="${escapeHtml(shot.source)}" target="_blank" rel="noopener noreferrer">${escapeHtml(shot.credit)}${shot.license ? `, ${escapeHtml(shot.license)}` : ""}</a>`
      : "";
    const caption = shot.caption ? `<figcaption>${escapeHtml(shot.caption)}${credit}</figcaption>` : "";
    return `<figure class="ref-photo"><img src="${escapeHtml(shot.src)}" alt="${escapeHtml(shot.alt)}" width="${shot.w}" height="${shot.h}">${caption}</figure>`;
  }

  function sources(list) {
    if (!list?.length) return "";
    return `<h3>Sources</h3><ul class="sources">${list.map((item) => `<li><a href="${escapeHtml(item.url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(item.label)}</a></li>`).join("")}</ul>`;
  }

  function buildingPanel(record) {
    const facts = (record.facts || []).map((item) => `<li>${escapeHtml(item)}</li>`).join("");
    const prose = (paragraphs) => (paragraphs || []).map((item) => `<p>${escapeHtml(item)}</p>`).join("");
    return `<div class="panel-bar"><strong>${escapeHtml(building.name)}</strong></div><div class="panel-scroll dossier">${figure(record.exterior)}
      <p class="kicker">${escapeHtml(building.styleLabel)}</p>
      <h2>${escapeHtml(building.name)}</h2>
      <dl class="meta-dl">
        <div><dt>Location</dt><dd>${escapeHtml(building.location)}</dd></div>
        <div><dt>Construction</dt><dd>${escapeHtml(building.dateLabel)}</dd></div>
        <div><dt>Style</dt><dd>${escapeHtml(building.styleLabel)}</dd></div>
        <div><dt>Architects</dt><dd>${escapeHtml(record.architects)}</dd></div>
      </dl>
      <h3>Historical background</h3>${prose(record.background)}
      <h3>Purpose</h3><p>${escapeHtml(record.purpose)}</p>
      <h3>Architectural character</h3>${prose(record.character)}
      ${figure(record.interior)}
      <h3>Significance</h3><p>${escapeHtml(record.significance)}</p>
      <h3>In the building</h3><ul class="fact-list">${facts}</ul>
      <p class="note">The model is an ivory study for exploration, not a measured survey.</p>
      ${sources(record.sources)}</div>`;
  }

  function partPanel(item, record) {
    const part = record?.parts?.[item.id];
    if (!part) {
      return `<div class="panel-bar"><strong>${escapeHtml(item.name)}</strong><button type="button" class="text-button" id="show-building">Building</button></div><div class="panel-scroll dossier"><p class="kicker">${escapeHtml(building.name)}</p><h2>${escapeHtml(item.name)}</h2><p>This piece belongs to ${escapeHtml(building.name)}. The building record has the historical account.</p></div>`;
    }
    return `<div class="panel-bar"><strong>${escapeHtml(item.name)}</strong><button type="button" class="text-button" id="show-building">Building</button></div><div class="panel-scroll dossier">${figure(part.photo)}
      <p class="kicker">${escapeHtml(building.name)} · ${escapeHtml(item.style)}</p>
      <h2>${escapeHtml(item.name)}</h2>
      <h3>Description</h3><p>${escapeHtml(part.description)}</p>
      <h3>Function</h3><p>${escapeHtml(part.role)}</p>
      <h3>Materials and construction</h3><p>${escapeHtml(part.materials)}</p>
      <h3>Significance</h3><p>${escapeHtml(part.significance)}</p>
      <h3>In the building</h3><p>${escapeHtml(part.relation)}</p>
      ${sources(record.sources)}</div>`;
  }

  function renderPanel() {
    const record = dossierFor(building?.id);
    panel.hidden = false;
    panel.dataset.open = "true";
    if (mode === "layers") {
      const rows = viewer
        .getLayers()
        .map(
          (layer) =>
            `<li><label><input type="checkbox" data-layer="${layer.id}" ${layer.visible ? "checked" : ""}> ${escapeHtml(layer.label)}</label></li>`,
        )
        .join("");
      panel.innerHTML = `<div class="panel-bar"><strong>Layers</strong><button type="button" class="text-button" id="close-panel">Close</button></div><div class="panel-scroll"><p>Hide a layer to see what it was carrying.</p><ul class="layer-list">${rows}</ul><button type="button" id="restore-layers">Restore all layers</button></div>`;
      return;
    }
    const item = selected ? component(selected) : null;
    panel.innerHTML = item && record ? partPanel(item, record) : buildingPanel(record);
  }

  async function enter(id) {
    building = getBuilding(id) || getBuilding("pantheon");
    mode = "explore";
    selected = null;
    const { previous, next } = neighbors(building.id);
    document.querySelector("#explore-index").textContent = `${pad(building.index)} / 06`;
    document.querySelector("#explore-prev").href = `#explore/${previous.id}`;
    document.querySelector("#explore-next").href = `#explore/${next.id}`;
    document.querySelector("#explore-prev").setAttribute("aria-label", `Previous, ${previous.name}`);
    document.querySelector("#explore-next").setAttribute("aria-label", `Next, ${next.name}`);
    sectionRange.value = "0";
    explodeRange.value = "0";
    sectionLabel.textContent = "0";
    explodeLabel.textContent = "0";
    bindPointer();
    const loaded = await viewer.show(building, { markers: true, zoom: true, pan: true, autoRotate: false, assemble: false, plinth: 6.2 });
    toolState();
    renderPanel();
    setStatus(`${loaded.detail} Drag to rotate, scroll to zoom, right-drag to pan.`);
  }

  document.querySelector(".toolrail").addEventListener("click", (event) => {
    const button = event.target.closest("[data-tool]");
    if (!button || !building) return;
    const tool = button.dataset.tool;
    if (tool === "reset") {
      mode = "explore";
      selected = null;
      viewer.resetInteraction();
      sectionRange.value = "0";
      explodeRange.value = "0";
      toolState();
      renderPanel();
      setStatus("Building restored");
      return;
    }
    if (tool === "section") {
      mode = "section";
      viewer.clearIsolate();
      viewer.setExplode(0);
      explodeRange.value = "0";
      toolState();
      renderPanel();
      setStatus("Drag the slider, or open the building");
      return;
    }
    if (tool === "exploded") {
      mode = "exploded";
      viewer.clearIsolate();
      viewer.setSection(0);
      sectionRange.value = "0";
      if (Number(explodeRange.value) === 0) {
        explodeRange.value = "100";
        viewer.setExplode(1);
        viewer.frame(1.28);
      }
      toolState();
      renderPanel();
      setStatus("Drag the slider to separate the parts");
      return;
    }
    if (tool === "layers") {
      mode = "layers";
      toolState();
      renderPanel();
      setStatus("Toggle a layer to hide it");
      return;
    }
    mode = "explore";
    viewer.clearIsolate();
    viewer.setSection(0);
    viewer.setExplode(0);
    sectionRange.value = "0";
    explodeRange.value = "0";
    toolState();
    renderPanel();
    setStatus("Drag to rotate. Select a component to inspect it.");
  });

  sectionRange.addEventListener("input", () => {
    const amount = Number(sectionRange.value) / 100;
    sectionLabel.textContent = sectionRange.value;
    viewer.setSection(amount);
    setStatus(amount === 0 ? "Exterior closed" : "Interior opening");
  });
  explodeRange.addEventListener("input", () => {
    explodeLabel.textContent = explodeRange.value;
    viewer.setExplode(Number(explodeRange.value) / 100);
    setStatus("Parts separated");
  });
  document.querySelector("#open-building").addEventListener("click", () => {
    sectionRange.value = "100";
    sectionLabel.textContent = "100";
    viewer.setSection(1, true);
    if (building?.sectionCamera) viewer.moveCamera(building.sectionCamera);
    setStatus("Interior open. Markers inside the building are now available.");
  });

  panel.addEventListener("click", (event) => {
    if (event.target.closest("#close-panel") || event.target.closest("#show-building")) {
      selected = null;
      if (mode === "layers") mode = "explore";
      viewer.select(null);
      toolState();
      renderPanel();
      return;
    }
    if (event.target.closest("#restore-layers")) {
      viewer.restoreLayers();
      renderPanel();
      setStatus("All layers restored");
    }
  });
  panel.addEventListener("change", (event) => {
    const input = event.target.closest("[data-layer]");
    if (!input) return;
    viewer.setLayer(input.dataset.layer, input.checked);
    setStatus(input.checked ? "Layer restored" : "Layer hidden");
  });

  function bindPointer() {
    viewer.onSelect = (id) => {
      selected = id;
      viewer.select(id);
      if (mode !== "layers") viewer.focus(id);
      if (mode === "layers") mode = "explore";
      renderPanel();
      const item = component(id);
      setStatus(item ? `${item.name} selected` : "Component selected");
    };
    viewer.labelFor = (id) => component(id)?.name || "";
    viewer.canDrag = null;
    viewer.onMove = null;
  }
  bindPointer();
  viewer.onAmounts = (section) => {
    const value = String(Math.round(section * 100));
    if (sectionRange.value !== value) {
      sectionRange.value = value;
      sectionLabel.textContent = value;
    }
  };

  return { enter };
}
