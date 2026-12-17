import * as THREE from "three";
import { applyPigment, stoneMaterial } from "./stone.js";

export const PLASTER = 0xe8e3d9;
export const SELECTED = 0xc9d2bc;
export const DIMMED = 0xddd6cc;
export const STONE = 0xd4cdc0;
export const RECESS = 0x5e584f;

export function material(color, roughness = 0.86, paint = "plaster") {
  const surface = stoneMaterial(paint);
  if (color != null) surface.color.setHex(color);
  if (paint === "recess" || paint === "fixed") surface.roughness = 1;
  else if (roughness != null) surface.roughness = roughness;
  return surface;
}

export function paintColor(tone, fallback = PLASTER) {
  if (!tone) return fallback;
  if (tone.color) return tone.color;
  if (tone.selected) return SELECTED;
  if (tone.dimmed) return DIMMED;
  return fallback;
}

export function group(parent, position, rotation) {
  const node = new THREE.Group();
  if (position) node.position.set(position[0], position[1], position[2]);
  if (rotation) node.rotation.set(rotation[0], rotation[1], rotation[2]);
  parent.add(node);
  return node;
}

export function part(parent, position, offset = [0, 0, 0], rotation, id, label) {
  const node = group(parent, position, rotation);
  node.userData.part = true;
  node.userData.id = id || "";
  node.userData.layer = id || "";
  node.userData.label = label || id || "";
  node.userData.base = new THREE.Vector3(position[0], position[1], position[2]);
  node.userData.shift = new THREE.Vector3(offset[0], offset[1], offset[2]);
  return node;
}

export function shell(parent, offset) {
  const node = new THREE.Group();
  node.userData.sectionOffset = new THREE.Vector3(offset[0], offset[1], offset[2]);
  node.userData.baseLocal = new THREE.Vector3();
  parent.add(node);
  return node;
}

const UV_SCALE = 2.55;

export function assignUV(geometry) {
  const position = geometry.attributes.position;
  const normal = geometry.attributes.normal;
  if (!position || !normal) return geometry;
  const uv = new THREE.BufferAttribute(new Float32Array(position.count * 2), 2);
  for (let index = 0; index < position.count; index += 1) {
    const x = position.getX(index);
    const y = position.getY(index);
    const z = position.getZ(index);
    const nx = Math.abs(normal.getX(index));
    const ny = Math.abs(normal.getY(index));
    const nz = Math.abs(normal.getZ(index));
    let u;
    let v;
    if (nx + nz > ny * 1.35 && ny < 0.72) {
      u = (Math.atan2(x, z) / (Math.PI * 2)) * 9.5;
      v = y * UV_SCALE;
    } else if (ny >= nx && ny >= nz) {
      u = x * UV_SCALE;
      v = z * UV_SCALE;
    } else if (nx >= nz) {
      u = z * UV_SCALE;
      v = y * UV_SCALE;
    } else {
      u = x * UV_SCALE;
      v = y * UV_SCALE;
    }
    uv.setXY(index, u, v);
  }
  geometry.setAttribute("uv", uv);
  return geometry;
}

export function tag(mesh, parent, paint = "plaster") {
  mesh.userData.paint = paint;
  let node = parent;
  while (node && !node.userData.part) node = node.parent;
  mesh.userData.partId = node?.userData.id || "";
  return mesh;
}

export function box(parent, size, position, tone, paint = "plaster") {
  const color = paint === "stone" || paint === "tile" ? STONE : paint === "recess" ? RECESS : paintColor(tone);
  const geometry = assignUV(new THREE.BoxGeometry(size[0], size[1], size[2]));
  const mesh = new THREE.Mesh(geometry, material(color, paint === "recess" ? 1 : 0.86, paint));
  if (position) mesh.position.set(position[0], position[1], position[2]);
  mesh.castShadow = paint !== "fixed" && paint !== "ornament" && paint !== "recess";
  mesh.receiveShadow = true;
  tag(mesh, parent, paint);
  parent.add(mesh);
  return mesh;
}

export function geo(parent, geometry, position, rotation, scale, tone, paint = "plaster", color, side) {
  const fallback = paint === "stone" || paint === "tile" ? STONE : paint === "recess" ? RECESS : paintColor(tone);
  assignUV(geometry);
  const mesh = new THREE.Mesh(geometry, material(color ?? fallback, paint === "recess" ? 1 : 0.86, paint));
  if (side) mesh.material.side = side;
  if (position) mesh.position.set(position[0], position[1], position[2]);
  if (rotation) mesh.rotation.set(rotation[0], rotation[1], rotation[2]);
  if (scale) mesh.scale.set(scale[0], scale[1], scale[2]);
  mesh.castShadow = paint !== "fixed" && paint !== "ornament" && paint !== "recess";
  mesh.receiveShadow = true;
  tag(mesh, parent, paint);
  parent.add(mesh);
  return mesh;
}

export function marker(parent, position, label, id, interior = false) {
  const anchor = new THREE.Object3D();
  anchor.position.set(position[0], position[1], position[2]);
  anchor.userData.marker = { label, id, interior: !!interior };
  parent.add(anchor);
  return anchor;
}

export function paintGroup(root, color) {
  const hex = new THREE.Color(color).getHex();
  root.traverse((node) => {
    if (!node.isMesh || node.userData.paint === "fixed" || node.userData.paint === "recess") return;
    const previous = node.material;
    node.material = previous.clone();
    previous.dispose();
    node.userData.ownMaterial = true;
    applyPigment(node.material, hex);
    node.userData.baseColor = hex;
  });
}

export function disposeTree(root) {
  if (!root) return;
  root.traverse((node) => {
    if (!node.isMesh) return;
    if (!node.userData.keepGeometry) node.geometry?.dispose();
    if (node.userData.ownMaterial && node.material) node.material.dispose();
    else if (node.material && !node.material.userData?.shared) node.material.dispose?.();
  });
}
