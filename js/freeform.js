import * as THREE from "three";
import { paintGroup } from "./kit.js";
import { buildFlorence, buildNeuschwanstein, buildNotreDame, buildPantheon, buildPisa, buildVersailles } from "./monuments.js";

const builders = {
  pantheon: buildPantheon,
  "notre-dame": buildNotreDame,
  "florence-cathedral": buildFlorence,
  versailles: buildVersailles,
  neuschwanstein: buildNeuschwanstein,
  "pisa-cathedral": buildPisa,
};

export const catalog = [
  { id: "pantheon", name: "Pantheon", parts: [["rotunda", "Rotunda"], ["dome", "Dome"], ["oculus", "Oculus"], ["columns", "Columns"], ["portico", "Portico"], ["pediment", "Pediment"]] },
  { id: "notre-dame", name: "Notre-Dame", parts: [["nave", "Nave"], ["towers", "Towers"], ["rose", "Rose window"], ["portals", "Portals"], ["buttresses", "Buttresses"], ["spire", "Spire"]] },
  { id: "florence-cathedral", name: "Florence Cathedral", parts: [["nave", "Nave"], ["drum", "Drum"], ["dome", "Dome"], ["lantern", "Lantern"], ["campanile", "Campanile"]] },
  { id: "versailles", name: "Versailles", parts: [["center", "Pavilion"], ["wings", "Wings"], ["roof", "Roof"]] },
  { id: "neuschwanstein", name: "Neuschwanstein", parts: [["plinth", "Plinth"], ["palas", "Palas"], ["great-tower", "Great tower"], ["round-tower", "Round tower"]] },
  { id: "pisa-cathedral", name: "Pisa Cathedral", parts: [["nave", "Nave"], ["facade", "Facade"], ["transept", "Transept"], ["dome", "Dome"], ["campanile", "Campanile"]] },
];

const cache = new Map();

function sourceRoot(buildingId) {
  if (!cache.has(buildingId)) {
    const root = new THREE.Group();
    builders[buildingId]?.(root, { markers: false });
    cache.set(buildingId, root);
  }
  return cache.get(buildingId);
}

export function extractPart(buildingId, partId) {
  const source = sourceRoot(buildingId);
  let found = null;
  source?.traverse((node) => {
    if (node.userData?.part && node.userData.id === partId) found = node;
  });
  if (!found) return null;
  const inner = found.clone(true);
  inner.traverse((node) => {
    if (node.userData) {
      node.userData.part = false;
      delete node.userData.id;
      delete node.userData.marker;
    }
    if (!node.isMesh || !node.material) return;
    const list = Array.isArray(node.material) ? node.material : [node.material];
    const cloned = list.map((material) => material.clone());
    node.material = Array.isArray(node.material) ? cloned : cloned[0];
    node.userData.ownMaterial = true;
    node.userData.keepGeometry = true;
  });
  const holder = new THREE.Group();
  holder.add(inner);
  holder.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(holder);
  const center = box.getCenter(new THREE.Vector3());
  inner.position.x -= center.x;
  inner.position.z -= center.z;
  inner.position.y -= box.min.y;
  const size = box.getSize(new THREE.Vector3());
  const span = Math.max(size.x, size.z, 0.2);
  return { object: holder, fit: Math.min(1, 3.2 / span) };
}

export function buildFreeform(parent, items = []) {
  items.forEach((item) => {
    const extracted = extractPart(item.building, item.part);
    if (!extracted) return;
    const wrapper = extracted.object;
    const scale = item.scale == null ? extracted.fit : item.scale;
    const placed = item.position || [0, 0, 0];
    wrapper.position.set(placed[0] ?? 0, placed[1] ?? 0, placed[2] ?? 0);
    wrapper.rotation.y = item.rotationY || 0;
    wrapper.scale.setScalar(scale);
    wrapper.userData.part = true;
    wrapper.userData.id = item.uid;
    wrapper.userData.layer = item.uid;
    wrapper.userData.label = item.name;
    wrapper.userData.base = wrapper.position.clone();
    wrapper.userData.shift = new THREE.Vector3();
    wrapper.traverse((node) => {
      if (node.isMesh) node.userData.partId = item.uid;
    });
    parent.add(wrapper);
    paintGroup(wrapper, item.color || "#E8E3D9");
  });
  return parent;
}
