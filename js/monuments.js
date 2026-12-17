import * as THREE from "three";
import { batch, createAnnulusGeometry, createArcWallGeometry, flutedGeometry, flyerCurve, halfSphereGeometry, polar } from "./craft.js";
import { group, marker, part, shell } from "./kit.js";
import { column, pediment } from "./shapes.js";

function finish(node, markers, position, label, id, interior = false) {
  if (markers) marker(node, position, label, id, interior);
  return node;
}

function rose(b, radius, x, y, z, yaw = 0) {
  const nx = Math.sin(yaw);
  const nz = Math.cos(yaw);
  const back = [x - nx * 0.04, y, z - nz * 0.04];
  const front = [x + nx * 0.08, y, z + nz * 0.08];
  b.cyl(radius * 0.9, radius * 0.9, 0.02, back, [Math.PI / 2, yaw, 0], 40, "recess");
  [1, 0.7, 0.38, 0.14].forEach((scale) => {
    b.torus(radius * scale, radius * 0.04, front, [0, yaw, 0], "smooth", 8, 40);
  });
  const petals = radius > 0.4 ? 12 : 8;
  for (let index = 0; index < petals; index += 1) {
    const angle = (index / petals) * Math.PI;
    const spoke = new THREE.BoxGeometry(radius * 0.92, Math.max(0.02, radius * 0.045), Math.max(0.02, radius * 0.05));
    spoke.translate(radius * 0.4, 0, 0);
    spoke.rotateZ(angle);
    spoke.rotateY(yaw);
    b.add(spoke, front, null, "smooth");
    const petal = (index / petals) * Math.PI * 2 + Math.PI / petals;
    const lx = Math.cos(petal) * radius * 0.54;
    const ly = Math.sin(petal) * radius * 0.54;
    b.torus(radius * 0.15, radius * 0.018, [front[0] + lx * Math.cos(yaw), front[1] + ly, front[2] + lx * Math.sin(yaw)], [0, yaw, 0], "smooth", 6, 16);
  }
}

function lancet(b, x, y, z, scale = 1, yaw = 0) {
  const span = 0.2 * scale;
  const shaft = 0.48 * scale;
  b.box(span * 0.62, shaft, 0.045, [x, y + shaft * 0.48, z], [0, yaw, 0], "recess");
  b.box(0.028 * scale, shaft * 0.82, 0.05, [x, y + shaft * 0.45, z], [0, yaw, 0], "smooth");
  b.arch({ span, band: 0.032 * scale, depth: 0.055, kind: "pointed", paint: "smooth", steps: 6 }, [x, y + shaft * 0.72, z], [0, yaw, 0]);
  b.arch({ span: span * 1.28, band: 0.028 * scale, depth: 0.04, kind: "pointed", paint: "smooth", steps: 6 }, [x, y + shaft * 0.7, z], [0, yaw, 0]);
  b.box(span * 1.45, 0.03 * scale, 0.06, [x, y, z], [0, yaw, 0], "smooth");
}

function portal(b, x, z, span, pier) {
  b.box(span * 0.72, pier * 0.9, 0.1, [x, pier * 0.46, z - 0.02], null, "recess");
  [-0.18, 0.18].forEach((side) => {
    b.box(span * 0.3, pier * 0.78, 0.045, [x + side * span * 0.2, pier * 0.4, z + 0.03], null, "stone");
    for (let row = 0; row < 3; row += 1) b.box(span * 0.2, pier * 0.16, 0.02, [x + side * span * 0.2, pier * (0.22 + row * 0.22), z + 0.06], null, "recess");
  });
  b.cyl(span * 0.035, span * 0.045, pier * 0.96, [x, pier * 0.48, z + 0.08], null, 10, "smooth");
  for (let ring = 0; ring < 4; ring += 1) {
    b.arch({ span: span * 0.92 + ring * 0.1, band: 0.055, depth: 0.07, kind: "pointed", paint: "smooth", steps: 8 }, [x, pier * 0.92, z + 0.08 + ring * 0.045]);
  }
  const hood = new THREE.Shape();
  hood.moveTo(-span * 0.7, 0);
  hood.lineTo(0, span * 0.62);
  hood.lineTo(span * 0.7, 0);
  hood.closePath();
  const hoodGeo = new THREE.ExtrudeGeometry(hood, { depth: 0.07, bevelEnabled: false });
  hoodGeo.translate(0, 0, -0.035);
  b.add(hoodGeo, [x, pier + span * 0.15, z + 0.2], null, "smooth");
  b.box(span * 0.48, span * 0.22, 0.03, [x, pier + span * 0.32, z + 0.12], null, "recess");
}

function kings(b, x0, x1, y, z, count) {
  const step = (x1 - x0) / count;
  for (let index = 0; index < count; index += 1) {
    const x = x0 + step * (index + 0.5);
    b.box(step * 0.62, 0.32, 0.05, [x, y + 0.16, z], null, "recess");
    b.arch({ span: step * 0.68, band: 0.02, depth: 0.035, kind: "pointed", paint: "smooth", steps: 5 }, [x, y + 0.05, z + 0.02]);
    b.box(step * 0.24, 0.2, 0.045, [x, y + 0.12, z + 0.04], null, "smooth");
    b.sphere(step * 0.075, [x, y + 0.26, z + 0.045], null, "smooth", 8, 6);
  }
}

function gothicTower(b, x, z) {
  const width = 1.16;
  const depth = 1.26;
  const height = 3.62;
  b.box(width, height, depth, [x, height / 2, z], null, "plaster");
  [[-1, -1], [-1, 1], [1, -1], [1, 1]].forEach(([sx, sz]) => {
    b.box(0.14, height + 0.12, 0.14, [x + sx * width * 0.52, height / 2, z + sz * depth * 0.52], null, "plaster");
    b.cone(0.08, 0.26, [x + sx * width * 0.52, height + 0.2, z + sz * depth * 0.52], null, 5, "smooth");
  });
  [1.2, 2.25, 3.22].forEach((y) => b.box(width + 0.1, 0.055, depth + 0.1, [x, y, z], null, "smooth"));
  [1.45, 2.5].forEach((y) => {
    [-0.22, 0.22].forEach((dx) => lancet(b, x + dx, y, z + depth / 2 + 0.01, 1.25));
    b.add(flutedGeometry(0.03, 0.026, 0.62, 8, 4), [x, y + 0.34, z + depth / 2 + 0.04], null, "smooth");
  });
  const outward = Math.sign(x) || 1;
  [1.45, 2.5].forEach((y) => lancet(b, x + outward * (width / 2 + 0.01), y, z, 1.05, outward > 0 ? Math.PI / 2 : -Math.PI / 2));
  b.box(width + 0.16, 0.05, depth + 0.16, [x, height + 0.03, z], null, "smooth");
  for (let index = 0; index < 8; index += 1) {
    b.box(0.035, 0.14, 0.04, [x - width / 2 + (index * width) / 7, height + 0.12, z + depth / 2 + 0.02], null, "smooth");
  }
}

export function buildPantheon(root, { markers }) {
  const found = part(root, [0, 0, 0], [0, -0.5, 0.08], null, "foundation", "Foundation");
  const steps = batch(found);
  [[7.6, 0.12, 6.4, 0.06, 1.2], [6.6, 0.11, 5.4, 0.17, 1.05], [5.7, 0.1, 4.6, 0.27, 0.95]].forEach(([w, h, d, y, z]) => steps.box(w, h, d, [0, y, z], null, "stone"));
  for (let index = -8; index <= 8; index += 1) steps.box(0.08, 0.1, 1.3, [index * 0.34, 0.32, 2.15], null, "smooth");
  steps.flush();

  const rotunda = part(root, [0, 0, 0], [0, 0.15, 0], null, "rotunda", "Rotunda");
  [-1, 1].forEach((side) => {
    const half = shell(rotunda, [side * 1.18, 0, 0]);
    const b = batch(half);
    const theta = side > 0 ? 0 : Math.PI;
    b.add(createArcWallGeometry(2.12, 1.78, 2.28, theta, Math.PI, 28), [0, 0.4, 0], null, "plaster");
    b.add(createAnnulusGeometry(2.24, 1.7, theta, Math.PI, 0.09, 22), [0, 2.68, 0], null, "smooth");
    b.add(createAnnulusGeometry(2.26, 1.95, theta, Math.PI, 0.08, 22), [0, 1.62, 0], null, "smooth");
    for (let index = 0; index < 7; index += 1) {
      const angle = theta + ((index + 0.5) / 7) * Math.PI;
      if (Math.cos(angle) > 0.62) continue;
      const [x, , z] = polar(angle, 2.16);
      b.box(0.11, 2.05, 0.18, [x, 1.5, z], [0, angle, 0], "smooth");
      b.box(0.26, 0.46, 0.05, [x, 2.15, z], [0, angle, 0], "recess");
      b.box(0.34, 0.05, 0.08, [x, 2.42, z], [0, angle, 0], "smooth");
    }
    b.box(0.16, 2.2, 0.18, [side * 0.08, 1.52, 1.98], null, "cut");
    b.box(0.16, 2.2, 0.18, [side * 0.08, 1.52, -1.98], null, "cut");
    b.flush();
  });
  finish(rotunda, markers, [2.2, 1.7, 0.4], "Rotunda", "rotunda");

  const dome = part(root, [0, 2.7, 0], [0, 1.2, 0], null, "dome", "Dome");
  [-1, 1].forEach((side) => {
    const half = shell(dome, [side * 1.12, 0, 0]);
    const b = batch(half);
    const theta = side > 0 ? 0 : Math.PI;
    b.add(halfSphereGeometry(2.02, side, 0.22, Math.PI / 2 - 0.22, 36, 16), null, null, "tile", { side: 2 });
    [0.28, 0.62, 0.98, 1.32].forEach((y) => {
      const radial = Math.sqrt(Math.max(0.25, 2.02 ** 2 - y ** 2));
      b.add(createAnnulusGeometry(radial + 0.01, radial - 0.14, theta, Math.PI, 0.08, 16), [0, y, 0], null, "smooth");
    });
    b.flush();
  });
  finish(dome, markers, [0.15, 1.15, 1.7], "Dome", "dome");

  const eye = part(root, [0, 4.62, 0], [0, 1.65, 0], null, "oculus", "Oculus");
  const eyeBatch = batch(eye);
  eyeBatch.torus(0.48, 0.07, [0, 0, 0], [Math.PI / 2, 0, 0], "smooth", 8, 32);
  eyeBatch.torus(0.34, 0.04, [0, -0.03, 0], [Math.PI / 2, 0, 0], "smooth", 6, 28);
  eyeBatch.cyl(0.28, 0.28, 0.05, [0, 0.02, 0], null, 28, "fixed");
  eyeBatch.flush();
  finish(eye, markers, [0.72, 0.05, 0.15], "Oculus", "oculus");

  const columns = part(root, [0, 0.38, 2.35], [0, 0.05, 1.4], null, "columns", "Corinthian columns");
  [-1.82, -1.3, -0.78, -0.26, 0.26, 0.78, 1.3, 1.82].forEach((x) => column(group(columns, [x, 0, 0.95]), "corinthian", 2.02, {}, 0.105));
  [-1.3, -0.78, -0.26, 0.26, 0.78, 1.3].forEach((x) => column(group(columns, [x, 0, -0.15]), "corinthian", 2.02, {}, 0.095));
  finish(columns, markers, [2.15, 1.15, 1.05], "Columns", "columns");

  const porch = part(root, [0, 2.42, 2.7], [0, 0.35, 1.05], null, "portico", "Portico");
  const entablature = batch(porch);
  entablature.box(4.85, 0.1, 1.85, [0, 0, 0.15], null, "plaster");
  entablature.box(5.05, 0.08, 2.0, [0, 0.1, 0.15], null, "smooth");
  entablature.box(4.7, 0.08, 1.7, [0, -0.1, 0.15], null, "smooth");
  for (let index = -18; index <= 18; index += 1) entablature.box(0.05, 0.07, 0.08, [index * 0.125, 0.18, 1.02], null, "ornament");
  entablature.flush();
  finish(porch, markers, [-2.15, 0.15, 0.85], "Portico", "portico");

  const gable = part(root, [0, 2.62, 3.55], [0, 0.85, 1.35], null, "pediment", "Pediment");
  pediment(gable, 4.7, 0.82, 0.16, {});
  finish(gable, markers, [0.1, 0.7, 0.2], "Pediment", "pediment");

  const inside = part(root, [0, 0, 0], [0, 0.2, 0], null, "floor", "Floor");
  const floor = batch(inside);
  floor.cyl(1.7, 1.7, 0.06, [0, 0.4, 0], null, 48, "stone");
  [0.45, 0.9, 1.35].forEach((radius) => floor.torus(radius, 0.025, [0, 0.44, 0], [Math.PI / 2, 0, 0], "smooth", 6, 40));
  for (let index = 0; index < 16; index += 1) {
    const [x, , z] = polar((index / 16) * Math.PI * 2, 0.15);
    floor.box(1.55, 0.02, 0.035, [x, 0.45, z], [0, index / 16 * Math.PI, 0], "smooth");
  }
  floor.flush();
  finish(inside, markers, [0.15, 0.55, 1.05], "Floor", "floor", true);

  const niches = part(root, [0, 0, 0], [0, 0.15, 0], null, "niches", "Wall niches");
  const nicheBatch = batch(niches);
  for (let index = 0; index < 7; index += 1) {
    const angle = Math.PI * 0.18 + (index / 6) * Math.PI * 1.2;
    const [x, , z] = polar(angle, 1.62, 1.25);
    const pedimented = index % 2 === 0;
    nicheBatch.box(0.42, 0.72, 0.22, [x, 1.2, z], [0, angle, 0], "recess");
    nicheBatch.box(0.08, 0.7, 0.08, [x + Math.cos(angle) * 0.16, 1.15, z - Math.sin(angle) * 0.16], [0, angle, 0], "smooth");
    if (pedimented) nicheBatch.cone(0.2, 0.16, [x, 1.7, z], [0, angle, 0], 3, "smooth");
    else nicheBatch.torus(0.16, 0.025, [x, 1.62, z], [Math.PI / 2, 0, angle], "smooth", 5, 10, Math.PI);
  }
  nicheBatch.flush();
  finish(niches, markers, [-1.2, 1.45, 1.15], "Niches", "niches", true);

  const innerCols = part(root, [0, 0.4, 0], [0, 0.12, 0], null, "interior-columns", "Interior columns");
  for (let index = 0; index < 8; index += 1) {
    const angle = (index / 8) * Math.PI * 2 + 0.2;
    const [x, , z] = polar(angle, 1.28);
    column(group(innerCols, [x, 0, z], [0, -angle, 0]), "corinthian", 1.28, {}, 0.055);
  }
  finish(innerCols, markers, [1.05, 0.7, 0.35], "Interior columns", "interior-columns", true);

  const coffers = part(root, [0, 2.7, 0], [0, 0.85, 0], null, "coffers", "Coffered ceiling");
  const cofferBatch = batch(coffers);
  cofferBatch.add(halfSphereGeometry(1.72, 1, 0.28, Math.PI / 2 - 0.28, 28, 14), null, null, "plaster", { side: 2 });
  cofferBatch.add(halfSphereGeometry(1.72, -1, 0.28, Math.PI / 2 - 0.28, 28, 14), null, null, "plaster", { side: 2 });
  for (let ring = 0; ring < 5; ring += 1) {
    const phi = 0.42 + ring * 0.2;
    const count = 12 + ring * 4;
    for (let index = 0; index < count; index += 1) {
      const theta = (index / count) * Math.PI * 2;
      const radius = 1.66;
      const point = new THREE.Vector3(
        Math.sin(phi) * Math.cos(theta) * radius,
        Math.cos(phi) * radius,
        Math.sin(phi) * Math.sin(theta) * radius,
      );
      const cell = new THREE.BoxGeometry(0.18, 0.05, 0.12);
      const frame = new THREE.BoxGeometry(0.22, 0.02, 0.15);
      const quaternion = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), point.clone().normalize());
      cell.applyQuaternion(quaternion);
      frame.applyQuaternion(quaternion);
      cofferBatch.add(frame, point.toArray(), null, "smooth");
      cofferBatch.add(cell, point.clone().multiplyScalar(0.97).toArray(), null, "recess");
    }
  }
  cofferBatch.flush();
  finish(coffers, markers, [0.2, 1.05, 0.9], "Coffers", "coffers", true);
}

export function buildNotreDame(root, { markers }) {
  const aisle = part(root, [0, 0, 0.05], [0, -0.4, 0], null, "foundation", "Foundation");
  const base = batch(aisle);
  base.box(5.3, 0.14, 7.1, [0, 0.07, 0.15], null, "stone");
  base.box(4.7, 0.08, 6.5, [0, 0.16, 0.15], null, "stone");
  for (let index = -12; index <= 12; index += 1) base.box(0.12, 0.06, 0.22, [index * 0.18, 0.2, 3.55], null, "smooth");
  base.flush();

  const nave = part(root, [0, 0, 0.1], [0, 0.45, 0], null, "nave", "Nave");
  [-1, 1].forEach((side) => {
    const half = shell(nave, [side * 1.7, 0, 0]);
    const b = batch(half);
    const s = side;
    const length = 5.15;
    const zc = -0.15;
    b.box(0.16, 1.28, length, [1.7 * s, 0.74, zc], null, "plaster");
    b.box(0.18, 2.55, length, [1.02 * s, 1.35, zc], null, "plaster");
    b.box(0.32, 0.07, length + 0.1, [1.02 * s + s * 0.08, 2.58, zc], null, "smooth");
    b.box(0.28, 0.06, length, [1.7 * s + s * 0.08, 1.32, zc], null, "smooth");
    for (let z = -2.15; z <= 2.05; z += 0.78) {
      lancet(b, 1.02 * s + s * 0.12, 1.72, z, 1.15, s > 0 ? Math.PI / 2 : -Math.PI / 2);
      lancet(b, 1.7 * s + s * 0.1, 0.28, z, 0.9, s > 0 ? Math.PI / 2 : -Math.PI / 2);
    }
    const run = 1.12;
    const rise = 0.78;
    const angle = Math.atan2(rise, run);
    b.box(Math.hypot(run, rise), 0.055, length, [s * 0.52, 2.58 + rise * 0.42, zc], [0, 0, s * -angle], "tile");
    if (s > 0) {
      b.box(0.07, 0.08, length, [0, 3.38, zc], null, "smooth");
      for (let z = -1.8; z <= 1.6; z += 0.7) b.cone(0.05, 0.22, [0, 3.5, z], null, 5, "ornament");
    }
    b.box(0.95, 2.15, 0.85, [1.55 * s, 1.15, -0.85], null, "plaster");
    rose(b, 0.42, 2.08 * s, 1.65, -0.85, s > 0 ? Math.PI / 2 : -Math.PI / 2);
    for (let index = 0; index < 3; index += 1) {
      const theta = Math.PI - 0.7 + index * 0.45 + (s < 0 ? 0.15 : 0);
      const x = Math.sin(theta) * 1.45;
      if (s > 0 ? x < -0.05 : x > 0.05) continue;
      const z = Math.cos(theta) * 1.15 - 2.55;
      b.cyl(0.32, 0.38, 1.2, [x, 0.68, z], null, 12, "plaster");
      b.sphere(0.34, [x, 1.25, z], null, "tile", 12, 8);
      lancet(b, x + Math.sin(theta) * 0.34, 0.35, z + Math.cos(theta) * 0.34, 0.75, theta);
    }
    b.flush();
  });
  finish(nave, markers, [1.2, 2.35, 1.5], "Nave", "nave");

  const inside = part(root, [0, 0, 0.1], [0, 0.12, 0], null, "interior", "Interior");
  const hall = batch(inside);
  hall.box(1.85, 0.08, 5.3, [0, 0.16, -0.15], null, "stone");
  for (let index = -7; index <= 7; index += 1) hall.box(1.6, 0.015, 0.04, [0, 0.21, index * 0.34], null, "smooth");
  for (let z = -2.05; z <= 2.15; z += 0.8) {
    [-0.62, 0.62].forEach((x) => {
      hall.add(flutedGeometry(0.075, 0.06, 1.25, 12, 5), [x, 0.78, z], null, "smooth");
      hall.add(flutedGeometry(0.04, 0.032, 1.15, 8, 4), [x + Math.sign(x) * 0.12, 0.72, z], null, "smooth");
      hall.torus(0.12, 0.02, [x, 1.42, z], [Math.PI / 2, 0, 0], "smooth", 5, 12);
    });
    hall.arch({ span: 0.72, band: 0.045, depth: 0.07, kind: "pointed", paint: "smooth", steps: 6 }, [0.62, 0.95, z + 0.4], [0, Math.PI / 2, 0]);
    hall.arch({ span: 0.72, band: 0.045, depth: 0.07, kind: "pointed", paint: "smooth", steps: 6 }, [-0.62, 0.95, z + 0.4], [0, Math.PI / 2, 0]);
    hall.arch({ span: 1.25, band: 0.05, depth: 0.06, kind: "pointed", paint: "smooth", steps: 7 }, [0, 1.4, z]);
    hall.groin(1.2, 0.75, 0.62, [0, 1.45, z], null, "plaster");
    hall.tube(flyerCurve(-0.55, 1.48, 0.55, 1.48, z, 0.55), 0.02, 7, 4, "smooth");
  }
  hall.flush();
  finish(inside, markers, [0.15, 1.35, 1.2], "Nave interior", "interior", true);

  const towers = part(root, [0, 0, 3.35], [0, 1.15, 0.55], null, "towers", "Towers");
  const towerBatch = batch(towers);
  [-1.18, 1.18].forEach((x) => gothicTower(towerBatch, x, 0));
  towerBatch.box(1.15, 2.4, 0.9, [0, 1.25, 0.05], null, "plaster");
  towerBatch.flush();
  finish(towers, markers, [0, 3.85, 0.55], "Towers", "towers");

  const rosePart = part(root, [0, 2.35, 4.08], [0, 0.55, 1.15], null, "rose", "Rose window");
  const roseBatch = batch(rosePart);
  rose(roseBatch, 0.58, 0, 0, 0.02);
  roseBatch.box(1.35, 0.08, 0.08, [0, -0.72, 0.04], null, "smooth");
  roseBatch.box(1.35, 0.08, 0.08, [0, 0.72, 0.04], null, "smooth");
  roseBatch.flush();
  finish(rosePart, markers, [0.85, 0.05, 0.1], "Rose", "rose");

  const portals = part(root, [0, 0, 4.05], [0, 0.12, 1.45], null, "portals", "Portals");
  const doorBatch = batch(portals);
  portal(doorBatch, -1.18, 0.05, 0.72, 0.85);
  portal(doorBatch, 0, 0.08, 0.95, 1.05);
  portal(doorBatch, 1.18, 0.05, 0.72, 0.85);
  kings(doorBatch, -1.55, 1.55, 1.42, 0.12, 14);
  doorBatch.box(3.5, 0.08, 0.16, [0, 1.28, 0.08], null, "smooth");
  doorBatch.flush();
  finish(portals, markers, [1.7, 0.9, 0.2], "Portals", "portals");

  const flyers = part(root, [0, 0, 0.1], [0, 0.55, 0], null, "buttresses", "Flying buttresses");
  [-1, 1].forEach((side) => {
    const half = shell(flyers, [side * 1.7, 0, 0]);
    const b = batch(half);
    const s = side;
    for (let z = -2.1; z <= 2.05; z += 0.82) {
      const pier = 2.22 * s;
      b.box(0.24, 1.2, 0.22, [pier, 0.65, z], null, "plaster");
      b.box(0.16, 0.72, 0.16, [pier, 1.4, z], null, "plaster");
      b.box(0.2, 0.08, 0.2, [pier, 1.05, z], null, "smooth");
      b.cone(0.09, 0.4, [pier, 1.95, z], null, 6, "smooth");
      b.tube(flyerCurve(1.12 * s, 2.2, pier, 1.25, z, 0.32), 0.038, 8, 5, "smooth");
      b.tube(flyerCurve(1.12 * s, 1.6, pier, 0.72, z, 0.18), 0.028, 7, 4, "smooth");
    }
    b.flush();
  });
  finish(flyers, markers, [2.45, 1.55, 1.1], "Buttresses", "buttresses");

  const needle = part(root, [0, 3.15, -0.8], [0, 1.85, 0], null, "spire", "Spire");
  const needleBatch = batch(needle);
  for (let index = 0; index < 8; index += 1) {
    const angle = (index / 8) * Math.PI * 2;
    needleBatch.add(flutedGeometry(0.035, 0.028, 0.48, 6, 3), [Math.sin(angle) * 0.26, 0.28, Math.cos(angle) * 0.26], null, "smooth");
    needleBatch.arch({ span: 0.2, band: 0.02, depth: 0.03, kind: "pointed", paint: "smooth", steps: 4 }, [Math.sin(angle) * 0.2, 0.15, Math.cos(angle) * 0.2], [0, -angle, 0]);
  }
  needleBatch.cone(0.3, 2.05, [0, 1.45, 0], null, 8, "tile");
  for (let level = 0; level < 5; level += 1) {
    const y = 0.75 + level * 0.28;
    const spread = 0.24 - level * 0.035;
    for (let index = 0; index < 4; index += 1) {
      const angle = (index / 4) * Math.PI * 2 + Math.PI / 4;
      needleBatch.cone(0.035, 0.12, [Math.sin(angle) * spread, y, Math.cos(angle) * spread], null, 4, "ornament");
    }
  }
  needleBatch.sphere(0.045, [0, 2.52, 0], null, "smooth", 8, 6);
  needleBatch.flush();
  finish(needle, markers, [0.35, 2.15, 0.1], "Spire", "spire");
}

export function buildFlorence(root, { markers }) {
  const base = part(root, [0, 0, 0.2], [0, -0.4, 0], null, "foundation", "Foundation");
  const plinth = batch(base);
  plinth.box(5.4, 0.16, 6.6, [0, 0.08, 0], null, "stone");
  plinth.box(4.9, 0.08, 6.0, [0, 0.18, 0], null, "smooth");
  plinth.flush();

  const nave = part(root, [0, 0, 0.35], [0, 0.2, 0.35], null, "nave", "Nave");
  [-1, 1].forEach((side) => {
    const half = shell(nave, [side * 1.25, 0, 0]);
    const b = batch(half);
    const s = side;
    b.box(0.16, 1.15, 4.4, [1.45 * s, 0.68, 0.55], null, "plaster");
    b.box(0.18, 2.05, 4.2, [0.95 * s, 1.12, 0.6], null, "plaster");
    b.box(0.95, 2.05, 0.16, [s * 0.48, 1.08, 2.72], null, "plaster");
    for (let z = -1.2; z <= 2.2; z += 0.7) {
      lancet(b, 0.95 * s + s * 0.12, 1.25, z, 0.95, s > 0 ? Math.PI / 2 : -Math.PI / 2);
      b.arch({ span: 0.42, band: 0.05, depth: 0.08, kind: "pointed", paint: "smooth", steps: 6 }, [1.45 * s + s * 0.1, 0.15, z], [0, s > 0 ? Math.PI / 2 : -Math.PI / 2, 0]);
    }
    const angle = Math.atan2(0.55, 1.05);
    b.box(Math.hypot(1.05, 0.55), 0.05, 4.3, [s * 0.48, 2.15, 0.55], [0, 0, s * -angle], "tile");
    b.flush();
  });
  finish(nave, markers, [1.15, 1.8, 1.8], "Nave", "nave");

  const inside = part(root, [0, 0, 0.35], [0, 0.1, 0], null, "interior", "Interior");
  const hall = batch(inside);
  hall.box(1.6, 0.07, 4.2, [0, 0.16, 0.55], null, "stone");
  for (let z = -1.1; z <= 2.2; z += 0.8) {
    [-0.55, 0.55].forEach((x) => hall.add(flutedGeometry(0.07, 0.055, 1.35, 12, 5), [x, 0.82, z], null, "smooth"));
    hall.arch({ span: 1.15, band: 0.05, depth: 0.06, kind: "pointed", paint: "smooth" }, [0, 1.35, z]);
    hall.groin(1.1, 0.72, 0.5, [0, 1.4, z], null, "plaster");
  }
  hall.add(halfSphereGeometry(1.15, 1, 0.15, Math.PI / 2 - 0.15, 24, 12), [0, 1.7, -1.15], null, "plaster", { side: 2 });
  hall.add(halfSphereGeometry(1.15, -1, 0.15, Math.PI / 2 - 0.15, 24, 12), [0, 1.7, -1.15], null, "plaster", { side: 2 });
  hall.flush();
  finish(inside, markers, [0, 1.2, 1.4], "Crossing", "interior", true);

  const drum = part(root, [0, 2.15, -1.15], [0, 0.65, 0], null, "drum", "Drum");
  const drumBatch = batch(drum);
  drumBatch.cyl(1.38, 1.5, 0.92, [0, 0.15, 0], null, 8, "plaster");
  drumBatch.cyl(1.55, 1.55, 0.08, [0, 0.62, 0], null, 8, "smooth");
  for (let index = 0; index < 8; index += 1) {
    const angle = (index / 8) * Math.PI * 2 + Math.PI / 8;
    const [x, , z] = polar(angle, 1.48, 0.2);
    drumBatch.cyl(0.16, 0.16, 0.05, [x, 0.2, z], [Math.PI / 2, angle, 0], 16, "recess");
    drumBatch.torus(0.2, 0.03, [x, 0.2, z], [Math.PI / 2, 0, angle], "smooth", 6, 16);
  }
  drumBatch.flush();
  finish(drum, markers, [1.45, 0.35, 0.2], "Drum", "drum");

  const dome = part(root, [0, 2.95, -1.15], [0, 1.25, 0], null, "dome", "Dome");
  [-1, 1].forEach((side) => {
    const half = shell(dome, [side * 0.85, 0, 0]);
    const b = batch(half);
    const cap = halfSphereGeometry(1.32, side, 0.18, Math.PI / 2 - 0.18, 32, 16);
    cap.scale(1, 1.18, 1);
    b.add(cap, null, null, "tile", { side: 2 });
    for (let index = 0; index < 4; index += 1) {
      const angle = (side > 0 ? 0 : Math.PI) + (index + 0.5) * (Math.PI / 4);
      b.torus(1.28, 0.035, [0, 0.15, 0], [0, angle, 0], "smooth", 5, 18, Math.PI / 2);
    }
    b.flush();
  });
  finish(dome, markers, [0.25, 1.15, 1.05], "Dome", "dome");

  const lantern = part(root, [0, 4.45, -1.15], [0, 1.7, 0], null, "lantern", "Lantern");
  const lamp = batch(lantern);
  lamp.cyl(0.28, 0.34, 0.08, [0, 0, 0], null, 8, "smooth");
  for (let index = 0; index < 8; index += 1) {
    const angle = (index / 8) * Math.PI * 2;
    lamp.add(flutedGeometry(0.035, 0.028, 0.32, 8, 3), [Math.cos(angle) * 0.22, 0.2, Math.sin(angle) * 0.22], null, "smooth");
  }
  lamp.cone(0.3, 0.28, [0, 0.48, 0], null, 8, "tile");
  lamp.sphere(0.05, [0, 0.66, 0], null, "smooth", 8, 6);
  lamp.flush();
  finish(lantern, markers, [0.42, 0.4, 0], "Lantern", "lantern");

  const campanile = part(root, [2.55, 0, 1.55], [1.35, 0.45, 0.15], null, "campanile", "Campanile");
  const tower = batch(campanile);
  tower.box(0.78, 3.35, 0.78, [0, 1.7, 0], null, "plaster");
  [0.7, 1.35, 2.05, 2.7].forEach((y, level) => {
    tower.box(0.9, 0.06, 0.9, [0, y, 0], null, "smooth");
    const bays = level < 2 ? 1 : 2;
    for (let face = 0; face < 4; face += 1) {
      const yaw = (face * Math.PI) / 2;
      for (let bay = 0; bay < bays; bay += 1) {
        const offset = bays === 1 ? 0 : bay === 0 ? -0.16 : 0.16;
        const x = Math.sin(yaw) * 0.42 + Math.cos(yaw) * offset;
        const z = Math.cos(yaw) * 0.42 - Math.sin(yaw) * offset;
        tower.arch({ span: bays === 1 ? 0.28 : 0.16, band: 0.03, depth: 0.05, kind: "pointed", paint: "smooth", steps: 5 }, [x, y + 0.08, z], [0, yaw, 0]);
        tower.box(bays === 1 ? 0.16 : 0.1, 0.28, 0.04, [x, y + 0.2, z], [0, yaw, 0], "recess");
      }
    }
  });
  tower.cone(0.48, 0.7, [0, 3.7, 0], null, 4, "tile");
  tower.flush();
  finish(campanile, markers, [0.55, 2.7, 0.2], "Campanile", "campanile");
}

function palaceWindow(b, x, y, z, arched) {
  b.box(0.18, arched ? 0.32 : 0.24, 0.04, [x, y - 0.02, z], null, "recess");
  b.box(0.28, 0.04, 0.06, [x, y + (arched ? 0.16 : 0.12), z + 0.03], null, "smooth");
  b.box(0.3, 0.035, 0.07, [x, y - (arched ? 0.2 : 0.16), z + 0.03], null, "smooth");
  if (arched) b.arch({ span: 0.24, band: 0.035, depth: 0.06, kind: "round", paint: "smooth", steps: 7 }, [x, y + 0.12, z + 0.035]);
}

export function buildVersailles(root, { markers }) {
  const court = part(root, [0, 0, 0], [0, -0.35, 0.2], null, "court", "Court");
  const ground = batch(court);
  ground.box(13.8, 0.1, 6.6, [0, 0.05, 0], null, "stone");
  ground.box(13.2, 0.06, 3.4, [0, 0.12, 0.4], null, "smooth");
  ground.flush();

  const center = part(root, [0, 0, 0.15], [0, 0.4, 0.25], null, "center", "Central pavilion");
  const front = shell(center, [0, 0, 1.25]);
  const frontBatch = batch(front);
  frontBatch.box(2.5, 2.2, 0.22, [0, 1.15, 0.85], null, "plaster");
  [-0.7, 0.7].forEach((x) => frontBatch.add(flutedGeometry(0.09, 0.075, 1.55, 16, 6), [x, 0.95, 1.02], null, "smooth"));
  palaceWindow(frontBatch, 0, 1.25, 1.0, true);
  [-0.85, 0.85].forEach((x) => palaceWindow(frontBatch, x, 1.2, 0.98, true));
  frontBatch.box(2.7, 0.08, 0.28, [0, 2.05, 0.9], null, "smooth");
  frontBatch.flush();
  pediment(group(front, [0, 2.15, 1.05]), 2.15, 0.48, 0.12, {});
  const back = shell(center, [0, 0, -0.35]);
  const backBatch = batch(back);
  backBatch.box(2.5, 2.05, 1.3, [0, 1.1, -0.15], null, "plaster");
  backBatch.flush();
  finish(center, markers, [0, 2.55, 1.25], "Pavilion", "center");

  const inside = part(root, [0, 0, 0], [0, 0.1, 0], null, "gallery", "Hall of Mirrors");
  const hall = batch(inside);
  hall.box(6.4, 0.06, 1.15, [0, 0.18, -0.15], null, "stone");
  for (let index = -6; index <= 6; index += 1) {
    hall.add(flutedGeometry(0.05, 0.04, 0.95, 10, 4), [index * 0.48, 0.68, -0.55], null, "smooth");
    hall.box(0.28, 0.55, 0.04, [index * 0.48, 0.85, -0.15], null, "recess");
    hall.arch({ span: 0.36, band: 0.03, depth: 0.05, kind: "round", paint: "smooth", steps: 5 }, [index * 0.48, 0.2, -0.45]);
    hall.box(0.22, 0.4, 0.03, [index * 0.48, 0.7, 0.35], null, "recess");
  }
  const vault = createArcWallGeometry(0.55, 0.5, 6.2, 0, Math.PI, 12);
  vault.rotateZ(Math.PI / 2);
  vault.translate(0, 1.15, -0.2);
  hall.add(vault, null, null, "plaster", { side: 2 });
  hall.flush();
  finish(inside, markers, [0.2, 0.85, 0.2], "Gallery", "gallery", true);

  const wings = part(root, [0, 0, 0], [0, 0.2, 0], null, "wings", "Wings");
  const wingBatch = batch(wings);
  [-1, 1].forEach((side) => {
    wingBatch.box(4.6, 0.55, 1.45, [side * 4.15, 0.4, 0.05], null, "stone");
    wingBatch.box(4.6, 1.15, 1.35, [side * 4.15, 1.15, 0.05], null, "plaster");
    for (let course = 0; course < 4; course += 1) wingBatch.box(4.55, 0.025, 1.5, [side * 4.15, 0.18 + course * 0.12, 0.08], null, "smooth");
    for (let step = 0; step < 9; step += 1) {
      const x = side * (1.85 + step * 0.48);
      palaceWindow(wingBatch, x, 1.2, 0.75, true);
      palaceWindow(wingBatch, x, 0.48, 0.78, false);
    }
  });
  wingBatch.flush();
  finish(wings, markers, [5.9, 1.35, 0.55], "Wings", "wings");

  const roof = part(root, [0, 1.85, 0.05], [0, 0.65, 0], null, "roof", "Roof");
  const roofBatch = batch(roof);
  roofBatch.box(12.8, 0.28, 1.85, [0, 0.16, 0], null, "tile");
  roofBatch.box(12.2, 0.22, 1.15, [0, 0.38, 0], null, "tile");
  roofBatch.box(2.3, 0.2, 1.7, [0, 0.55, 0.15], null, "tile");
  [-5.2, -3.4, -2.4, 2.4, 3.4, 5.2].forEach((x) => {
    roofBatch.box(0.16, 0.28, 0.16, [x, 0.48, 0.45], null, "plaster");
    roofBatch.box(0.22, 0.16, 0.22, [x, 0.32, 0.55], null, "smooth");
  });
  [-4.4, -2.8, 2.8, 4.4].forEach((x) => roofBatch.box(0.18, 0.22, 0.12, [x, 0.42, 0.72], null, "plaster"));
  roofBatch.flush();
  finish(roof, markers, [2.6, 0.7, 0.7], "Roof", "roof");
}

export function buildNeuschwanstein(root, { markers }) {
  const plinth = part(root, [0, 0, 0], [0, -0.45, 0.15], null, "plinth", "Plinth");
  const rock = batch(plinth);
  rock.box(6.4, 0.28, 5.4, [0.1, 0.1, 0.15], null, "stone");
  rock.box(5.2, 0.22, 4.2, [-0.1, 0.28, 0], null, "stone");
  rock.box(2.2, 0.35, 1.6, [-1.8, 0.22, 1.4], null, "stone");
  rock.box(1.8, 0.4, 1.4, [1.7, 0.18, -1.2], null, "stone");
  rock.flush();

  const palas = part(root, [0.1, 0.35, 0], [0, 0.4, 0], null, "palas", "Palas");
  [-1, 1].forEach((side) => {
    const half = shell(palas, [side * 1.05, 0, 0]);
    const b = batch(half);
    const s = side;
    b.box(0.85, 2.15, 1.85, [s * 0.48, 1.15, 0.05], null, "plaster");
    b.box(0.95, 0.08, 1.95, [s * 0.48, 2.22, 0.05], null, "smooth");
    for (let row = 0; row < 4; row += 1) {
      for (let bay = 0; bay < 3; bay += 1) {
        const z = -0.55 + bay * 0.5;
        b.box(0.16, 0.28, 0.04, [s * 0.95, 0.45 + row * 0.48, z], null, "recess");
        b.box(0.22, 0.04, 0.08, [s * 0.98, 0.62 + row * 0.48, z], null, "smooth");
      }
    }
    b.box(0.9, 0.045, 0.22, [s * 0.72, 1.32, 0.95], null, "smooth");
    for (let bay = 0; bay < 4; bay += 1) b.box(0.035, 0.12, 0.035, [s * 0.72, 1.4, 0.78 + bay * 0.12], null, "smooth");
    const angle = Math.atan2(0.7, 0.85);
    b.box(Math.hypot(0.85, 0.7), 0.05, 1.9, [s * 0.38, 2.45, 0.05], [0, 0, s * -angle], "tile");
    b.flush();
  });
  finish(palas, markers, [0.1, 2.35, 1.05], "Palas", "palas");

  const inside = part(root, [0.1, 0.4, 0], [0, 0.1, 0], null, "interior", "Great hall");
  const hall = batch(inside);
  hall.box(1.35, 0.06, 1.45, [0, 0.16, 0], null, "stone");
  hall.box(1.2, 0.05, 1.2, [0, 1.15, 0], null, "smooth");
  [-0.4, 0, 0.4].forEach((x) => {
    hall.add(flutedGeometry(0.05, 0.04, 0.9, 10, 4), [x, 0.6, -0.4], null, "smooth");
    hall.arch({ span: 0.32, band: 0.03, depth: 0.05, kind: "round", paint: "smooth", steps: 5 }, [x, 0.15, 0.35]);
  });
  hall.box(0.7, 0.4, 0.04, [0, 0.7, 0.55], null, "recess");
  hall.box(1.15, 0.04, 0.9, [0, 1.05, 0], null, "tile");
  hall.flush();
  finish(inside, markers, [0, 0.85, 0.2], "Hall", "interior", true);

  const tower = part(root, [-1.45, 0.35, 0.2], [-1.15, 0.7, 0.1], null, "great-tower", "Great tower");
  const keep = batch(tower);
  keep.box(0.95, 2.7, 0.95, [0, 1.4, 0], null, "plaster");
  [[-1, -1], [-1, 1], [1, -1], [1, 1]].forEach(([sx, sz]) => {
    keep.cyl(0.12, 0.14, 2.9, [sx * 0.48, 1.5, sz * 0.48], null, 10, "plaster");
    keep.cone(0.16, 0.45, [sx * 0.48, 3.1, sz * 0.48], null, 10, "tile");
  });
  [0.8, 1.45, 2.15].forEach((y) => {
    keep.box(1.05, 0.05, 1.05, [0, y, 0], null, "smooth");
    [-0.22, 0.22].forEach((x) => keep.arch({ span: 0.2, band: 0.025, depth: 0.05, kind: "round", paint: "smooth", steps: 5 }, [x, y, 0.5]));
  });
  keep.cone(0.72, 1.25, [0, 3.35, 0], null, 4, "tile");
  keep.flush();
  finish(tower, markers, [0.7, 2.5, 0.35], "Tower", "great-tower");

  const round = part(root, [1.35, 0.35, -0.35], [1.05, 0.35, -0.25], null, "round-tower", "Round tower");
  const turret = batch(round);
  turret.cyl(0.48, 0.54, 2.15, [0, 1.1, 0], null, 16, "plaster");
  turret.cyl(0.58, 0.58, 0.1, [0, 2.15, 0], null, 16, "smooth");
  for (let index = 0; index < 10; index += 1) {
    const angle = (index / 10) * Math.PI * 2;
    const [x, , z] = polar(angle, 0.5, 1.35);
    turret.box(0.08, 0.28, 0.05, [x, 1.35, z], [0, angle, 0], "recess");
  }
  turret.cone(0.62, 0.85, [0, 2.6, 0], null, 16, "tile");
  turret.flush();
  finish(round, markers, [0.6, 1.9, 0.2], "Round tower", "round-tower");
}

function gallery(b, y, width, bays, shaft, z, pointed = false) {
  const span = width / bays;
  const kind = pointed ? "pointed" : "round";
  for (let index = 0; index <= bays; index += 1) {
    const x = -width / 2 + span * index;
    b.add(flutedGeometry(0.032, 0.026, shaft, 8, 3), [x, y + shaft / 2, z], null, "smooth");
  }
  for (let index = 0; index < bays; index += 1) {
    const x = -width / 2 + span * (index + 0.5);
    b.arch({ span: span * 0.78, band: 0.03, depth: 0.07, kind, paint: "smooth", rise: span * (pointed ? 0.42 : 0.36), steps: 6 }, [x, y + shaft, z]);
    b.box(span * 0.45, shaft * 0.75, 0.04, [x, y + shaft * 0.45, z - 0.02], null, "recess");
  }
  const rise = span * 0.4;
  b.box(width + 0.08, 0.055, 0.16, [0, y + shaft + rise + 0.03, z], null, "smooth");
}

export function buildPisa(root, { markers }) {
  const nave = part(root, [0, 0, 0.05], [0, 0.15, 0.15], null, "nave", "Nave");
  [-1, 1].forEach((side) => {
    const half = shell(nave, [side * 1.35, 0, 0]);
    const b = batch(half);
    const s = side;
    b.box(0.16, 1.55, 4.3, [1.15 * s, 0.85, -0.15], null, "plaster");
    for (let z = -1.7; z <= 1.5; z += 0.62) {
      b.arch({ span: 0.4, band: 0.045, depth: 0.08, kind: "round", paint: "smooth", steps: 6 }, [1.15 * s + s * 0.1, 0.15, z], [0, s > 0 ? Math.PI / 2 : -Math.PI / 2, 0]);
      b.add(flutedGeometry(0.035, 0.03, 0.55, 8, 3), [1.15 * s + s * 0.12, 0.4, z - 0.2], null, "smooth");
    }
    b.box(1.5, 0.08, 4.4, [s * 0.7, 1.62, -0.1], null, "tile");
    b.flush();
  });
  finish(nave, markers, [1.35, 1.35, 0.8], "Nave", "nave");

  const front = part(root, [0, 0, 2.45], [0, 0.3, 1.15], null, "facade", "Facade");
  const face = batch(front);
  face.box(3.55, 2.55, 0.22, [0, 1.3, -0.08], null, "plaster");
  gallery(face, 0.12, 3.15, 7, 0.72, 0.08, false);
  gallery(face, 1.15, 3.05, 9, 0.38, 0.1, false);
  gallery(face, 1.72, 2.7, 9, 0.32, 0.1, false);
  gallery(face, 2.18, 2.15, 7, 0.26, 0.1, false);
  const pedimentShape = new THREE.Shape();
  pedimentShape.moveTo(-1.15, 0);
  pedimentShape.lineTo(0, 0.62);
  pedimentShape.lineTo(1.15, 0);
  pedimentShape.closePath();
  const pedimentGeo = new THREE.ExtrudeGeometry(pedimentShape, { depth: 0.16, bevelEnabled: false });
  face.add(pedimentGeo, [0, 2.62, 0.02], null, "plaster");
  face.flush();
  finish(front, markers, [1.6, 1.9, 0.25], "Facade", "facade");

  const inside = part(root, [0, 0, 0.1], [0, 0.08, 0], null, "interior", "Interior");
  const hall = batch(inside);
  hall.box(1.7, 0.06, 3.6, [0, 0.14, -0.1], null, "stone");
  for (let index = 0; index < 8; index += 1) hall.torus(0.15 + index * 0.08, 0.012, [0, 0.18, 0.2], [Math.PI / 2, 0, 0], "smooth", 4, 20);
  for (let z = -1.4; z <= 1.3; z += 0.62) {
    [-0.55, 0.55].forEach((x) => hall.add(flutedGeometry(0.05, 0.045, 0.85, 12, 4), [x, 0.55, z], null, "smooth"));
    hall.arch({ span: 0.55, band: 0.04, depth: 0.06, kind: "round", paint: "smooth" }, [0.55, 0.55, z], [0, Math.PI / 2, 0]);
    hall.arch({ span: 0.55, band: 0.04, depth: 0.06, kind: "round", paint: "smooth" }, [-0.55, 0.55, z], [0, Math.PI / 2, 0]);
    hall.box(1.2, 0.05, 0.06, [0, 1.15, z], null, "tile");
  }
  hall.flush();
  finish(inside, markers, [0, 0.85, 0.7], "Nave", "interior", true);

  const transept = part(root, [0, 0, -1.2], [0, 0.18, -0.7], null, "transept", "Transept");
  [-1, 1].forEach((side) => {
    const half = shell(transept, [side * 1.15, 0, 0]);
    const b = batch(half);
    b.box(1.15, 1.25, 1.35, [side * 0.85, 0.7, 0], null, "plaster");
    for (let x = 0.3; x <= 1.5; x += 0.45) {
      b.arch({ span: 0.32, band: 0.035, depth: 0.06, kind: "round", paint: "smooth", steps: 5 }, [side * x, 0.15, 0.7]);
    }
    b.flush();
  });
  finish(transept, markers, [2.05, 1.05, 0.15], "Transept", "transept");

  const dome = part(root, [0, 1.5, -0.85], [0, 1.05, 0], null, "dome", "Dome");
  const cupola = batch(dome);
  cupola.add(ovalDome(0.78), null, null, "tile", { side: 2 });
  cupola.cyl(0.7, 0.82, 0.18, [0, 0.02, 0], null, 20, "plaster");
  cupola.torus(0.2, 0.04, [0, 0.72, 0], [Math.PI / 2, 0, 0], "smooth", 6, 16);
  cupola.flush();
  finish(dome, markers, [0.65, 0.5, 0.25], "Dome", "dome");

  const bell = part(root, [3.15, 0, 0.35], [1.45, 0.35, 0], [0, 0, -0.075], "campanile", "Campanile");
  const campanile = batch(bell);
  campanile.cyl(0.62, 0.7, 0.35, [0, 0.2, 0], null, 20, "stone");
  for (let level = 0; level < 6; level += 1) {
    const y = 0.4 + level * 0.48;
    campanile.cyl(0.64, 0.66, 0.08, [0, y, 0], null, 20, "smooth");
    const count = level === 0 ? 8 : 12;
    for (let index = 0; index < count; index += 1) {
      const angle = (index / count) * Math.PI * 2;
      const [x, , z] = polar(angle, 0.58);
      campanile.add(flutedGeometry(0.03, 0.025, 0.32, 6, 3), [x, y + 0.22, z], null, "smooth");
      campanile.arch({ span: 0.16, band: 0.02, depth: 0.04, kind: "round", paint: "smooth", steps: 4 }, [x, y + 0.18, z], [0, -angle + Math.PI / 2, 0]);
    }
  }
  campanile.cone(0.5, 0.55, [0, 3.45, 0], null, 16, "tile");
  campanile.flush();
  finish(bell, markers, [0.85, 2.4, 0.1], "Campanile", "campanile");
}

function ovalDome(radius) {
  const geometry = new THREE.SphereGeometry(radius, 28, 16, 0, Math.PI * 2, 0, Math.PI / 2);
  geometry.scale(1, 0.78, 1.18);
  geometry.computeVertexNormals();
  return geometry;
}
