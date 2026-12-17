import * as THREE from "three";
import { createArchGeometry, flutedGeometry } from "./craft.js";
import { box, geo, group, paintColor } from "./kit.js";

function leaves(parent, radius, y, count, height, tone) {
  for (let index = 0; index < count; index += 1) {
    const angle = (index / count) * Math.PI * 2;
    geo(
      parent,
      new THREE.ConeGeometry(radius * 0.22, height, 5),
      [Math.cos(angle) * radius * 0.92, y, Math.sin(angle) * radius * 0.92],
      [0.35, -angle, 0.7],
      null,
      tone,
      "ornament",
    );
  }
}

export function column(parent, order, height, tone, radius) {
  const root = group(parent);
  if (order === "gothic") {
    const shaft = radius ?? height * 0.045;
    [-0.11, 0, 0.11].forEach((x, index) => {
      geo(root, flutedGeometry(shaft * 0.85, shaft * 0.72, height * 0.78, 10, 6), [x, height * 0.46, index === 1 ? 0 : 0.03], null, null, tone, "smooth");
    });
    [0.22, 0.48, 0.74].forEach((y) => geo(root, new THREE.TorusGeometry(shaft * 2.3, shaft * 0.16, 6, 16), [0, height * y, 0], [Math.PI / 2, 0, 0], null, tone, "smooth"));
    leaves(root, shaft * 2.1, height * 0.86, 8, height * 0.1, tone);
    box(root, [shaft * 4.4, height * 0.06, shaft * 4.4], [0, height * 0.94, 0], tone, "smooth");
    return root;
  }
  const shaftRadius = radius ?? (order === "doric" ? height * 0.078 : order === "ionic" ? height * 0.06 : height * 0.054);
  const baseH = order === "doric" ? height * 0.04 : height * 0.08;
  const capH = order === "corinthian" ? height * 0.16 : order === "ionic" ? height * 0.12 : height * 0.09;
  const shaftH = height - baseH - capH;
  if (order !== "doric") {
    geo(root, new THREE.CylinderGeometry(shaftRadius * 1.45, shaftRadius * 1.62, baseH * 0.42, 20), [0, baseH * 0.22, 0], null, null, tone, "smooth");
    geo(root, new THREE.TorusGeometry(shaftRadius * 1.22, shaftRadius * 0.12, 6, 18), [0, baseH * 0.55, 0], [Math.PI / 2, 0, 0], null, tone, "smooth");
    geo(root, new THREE.CylinderGeometry(shaftRadius * 1.08, shaftRadius * 1.16, baseH * 0.22, 20), [0, baseH * 0.78, 0], null, null, tone, "smooth");
  } else {
    geo(root, new THREE.CylinderGeometry(shaftRadius * 1.08, shaftRadius * 1.16, baseH, 20), [0, baseH * 0.5, 0], null, null, tone, "smooth");
  }
  const flutes = order === "doric" ? 20 : 24;
  geo(root, flutedGeometry(shaftRadius, shaftRadius * 0.86, shaftH, flutes, 8), [0, baseH + shaftH / 2, 0], null, null, tone, "smooth");
  const cap = group(root, [0, baseH + shaftH, 0]);
  if (order === "doric") {
    geo(cap, new THREE.CylinderGeometry(shaftRadius * 1.35, shaftRadius * 0.95, capH * 0.62, 24), [0, capH * 0.32, 0], null, null, tone, "smooth");
    box(cap, [shaftRadius * 2.2, capH * 0.28, shaftRadius * 2.2], [0, capH * 0.78, 0], tone, "smooth");
  } else if (order === "ionic") {
    geo(cap, new THREE.CylinderGeometry(shaftRadius * 1.15, shaftRadius * 0.92, capH * 0.28, 20), [0, capH * 0.16, 0], null, null, tone, "smooth");
    [-1, 1].forEach((side) => {
      geo(cap, new THREE.TorusGeometry(shaftRadius * 0.46, shaftRadius * 0.15, 8, 16), [side * shaftRadius * 0.92, capH * 0.42, 0], [0, Math.PI / 2, 0], null, tone, "smooth");
    });
    box(cap, [shaftRadius * 2.55, capH * 0.22, shaftRadius * 1.55], [0, capH * 0.78, 0], tone, "smooth");
  } else {
    geo(cap, new THREE.CylinderGeometry(shaftRadius * 1.15, shaftRadius * 0.9, capH * 0.55, 18), [0, capH * 0.28, 0], null, null, tone, "smooth");
    leaves(cap, shaftRadius * 1.15, capH * 0.34, 8, capH * 0.42, tone);
    leaves(cap, shaftRadius * 1.28, capH * 0.55, 8, capH * 0.34, tone);
    for (let index = 0; index < 4; index += 1) {
      const angle = (index / 4) * Math.PI * 2 + Math.PI / 4;
      geo(cap, new THREE.TorusGeometry(shaftRadius * 0.28, shaftRadius * 0.07, 6, 10), [Math.cos(angle) * shaftRadius * 1.05, capH * 0.62, Math.sin(angle) * shaftRadius * 1.05], [Math.PI / 2, 0, angle], null, tone, "ornament");
    }
    box(cap, [shaftRadius * 2.35, capH * 0.14, shaftRadius * 2.35], [0, capH * 0.88, 0], tone, "smooth");
  }
  return root;
}

export function arch(parent, { span, pier, depth, thickness = 0.08, kind }, tone) {
  const root = group(parent);
  const pointed = kind === "pointed";
  const round = kind !== "pointed";
  const rise = pointed ? span * 0.52 : span * 0.5;
  const band = thickness;
  const geometry = createArchGeometry({ span, rise, band, depth, kind: pointed ? "pointed" : "round", steps: pointed ? 8 : 10 });
  geo(root, geometry, [0, pier, 0], null, null, tone, "smooth");
  const pierX = span / 2 - band * 0.35;
  [-pierX, pierX].forEach((x) => box(root, [band * 1.15, pier, depth * 1.02], [x, pier / 2, 0], tone, "smooth"));
  box(root, [span + band * 2.2, band * 0.55, depth * 1.15], [0, pier + rise + band * 0.15, 0], tone, "smooth");
  if (kind === "classical" || kind === "renaissance") {
    box(root, [band * 1.5, band * 1.5, depth * 1.08], [0, pier + rise * 0.15, 0], tone, "smooth");
    [-1, 1].forEach((side) => box(root, [band * 1.8, band * 0.7, depth * 1.08], [side * pierX, pier + 0.02, 0], tone, "smooth"));
  }
  if (round && kind !== "classical") {
    box(root, [band * 1.7, band * 0.45, depth * 1.05], [0, pier * 0.15, 0], tone, "ornament");
  }
  return root;
}

function opening(parent, width, height, paint = "recess") {
  box(parent, [width, height, 0.05], [0, height / 2, -0.02], null, paint);
}

function frame(parent, width, height, depth, bar, tone) {
  box(parent, [bar, height, depth], [-width / 2, height / 2, 0], tone, "smooth");
  box(parent, [bar, height, depth], [width / 2, height / 2, 0], tone, "smooth");
  box(parent, [width, bar, depth], [0, height, 0], tone, "smooth");
  box(parent, [width + bar, bar * 0.7, depth * 1.15], [0, 0.02, 0.01], tone, "smooth");
}

export function windowUnit(parent, kind, tone, scale = 1) {
  const root = group(parent);
  root.scale.setScalar(scale);
  if (kind === "romanesque" || kind === "rounded") {
    opening(root, 0.32, 0.55);
    arch(root, { span: 0.48, pier: 0.48, depth: 0.1, thickness: 0.07, kind: "round" }, tone);
    [-0.2, 0.2].forEach((x) => geo(root, flutedGeometry(0.035, 0.03, 0.46, 8, 3), [x, 0.24, 0.05], null, null, tone, "smooth"));
  } else if (kind === "gothic") {
    [-0.11, 0.11].forEach((x) => box(root, [0.13, 0.62, 0.04], [x, 0.36, -0.02], null, "recess"));
    box(root, [0.035, 0.78, 0.06], [0, 0.42, 0.03], tone, "smooth");
    [-0.11, 0.11].forEach((x) => arch(root, { span: 0.2, pier: 0.62, depth: 0.07, thickness: 0.035, kind: "pointed" }, tone));
    arch(root, { span: 0.46, pier: 0.78, depth: 0.08, thickness: 0.04, kind: "pointed" }, tone);
    geo(root, new THREE.TorusGeometry(0.07, 0.016, 6, 14), [0, 0.98, 0.03], null, null, tone, "smooth");
  } else if (kind === "baroque") {
    opening(root, 0.36, 0.78);
    frame(root, 0.5, 0.9, 0.08, 0.055, tone);
    geo(root, new THREE.TorusGeometry(0.22, 0.03, 6, 16, Math.PI), [0, 0.98, 0.02], [0, 0, Math.PI], null, tone, "smooth");
    box(root, [0.18, 0.06, 0.08], [-0.16, 1.12, 0.02], tone, "ornament");
    box(root, [0.18, 0.06, 0.08], [0.16, 1.12, 0.02], tone, "ornament");
    box(root, [0.22, 0.05, 0.1], [0, 0.08, 0.04], tone, "smooth");
  } else if (kind === "rose") {
    opening(root, 0.22, 0.22);
    geo(root, new THREE.CircleGeometry(0.2, 24), [0, 0.46, -0.02], null, null, {}, "recess");
    [0.3, 0.2, 0.1].forEach((radius, index) => {
      geo(root, new THREE.TorusGeometry(radius, index === 2 ? 0.02 : 0.018, 6, 24), [0, 0.46, 0.03], null, null, tone, "smooth");
    });
    for (let index = 0; index < 12; index += 1) {
      geo(root, new THREE.BoxGeometry(0.18, 0.018, 0.03), [0, 0.46, 0.035], [0, 0, (index / 12) * Math.PI], null, tone, "ornament");
    }
  } else {
    opening(root, 0.34, 0.62);
    frame(root, 0.48, 0.74, 0.07, 0.05, tone);
    box(root, [0.5, 0.04, 0.09], [0, 0.86, 0.02], tone, "smooth");
    geo(root, new THREE.ConeGeometry(0.26, 0.14, 3), [0, 0.96, 0.02], null, null, tone, "smooth");
    box(root, [0.16, 0.62, 0.03], [0, 0.36, 0.04], tone, "ornament");
  }
  return root;
}

function extrude(shape, depth) {
  return new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: true, bevelThickness: 0.012, bevelSize: 0.012, bevelSegments: 1 });
}

export function pediment(parent, width, rise, depth, tone) {
  const shape = new THREE.Shape();
  shape.moveTo(-width / 2, 0);
  shape.lineTo(0, rise);
  shape.lineTo(width / 2, 0);
  shape.closePath();
  const inner = new THREE.Path();
  const inset = Math.min(width * 0.08, rise * 0.28);
  inner.moveTo(-width / 2 + inset * 1.4, inset * 0.35);
  inner.lineTo(0, rise - inset);
  inner.lineTo(width / 2 - inset * 1.4, inset * 0.35);
  inner.closePath();
  shape.holes.push(inner);
  const root = group(parent);
  geo(root, extrude(shape, depth), [0, 0, -depth / 2], null, null, tone, "smooth");
  return root;
}

export function gable(parent, length, width, rise, tone) {
  const root = group(parent);
  const angle = Math.atan2(rise, width / 2);
  const slope = Math.hypot(width / 2, rise);
  [-1, 1].forEach((side) => {
    box(root, [slope, 0.06, length], [side * width * 0.25, rise * 0.5, 0], tone, "tile");
    root.children[root.children.length - 1].rotation.z = side * -angle;
  });
  box(root, [0.08, 0.08, length], [0, rise + 0.02, 0], tone, "smooth");
  const end = new THREE.Shape();
  end.moveTo(-width / 2, 0);
  end.lineTo(0, rise);
  end.lineTo(width / 2, 0);
  end.closePath();
  [-1, 1].forEach((side) => geo(root, extrude(end, 0.06), [0, 0, side * length / 2], null, null, tone, "plaster"));
  return root;
}

export function dome(parent, radius, tone, options = {}) {
  const variant = options.variant || "renaissance";
  const withDrum = options.withDrum !== false;
  const withLantern = options.withLantern !== false;
  const stretch = variant === "baroque" ? 1.18 : variant === "florence" ? 1.12 : 1;
  const ribs = variant === "baroque" ? 16 : 8;
  const lift = withDrum ? radius * 0.55 : 0;
  const root = group(parent);
  if (withDrum) {
    const sides = variant === "florence" ? 8 : variant === "baroque" ? 24 : 28;
    geo(root, new THREE.CylinderGeometry(radius * 1.02, radius * 1.12, radius * 0.55, sides), [0, radius * 0.28, 0], null, null, tone, "plaster");
    const windows = variant === "florence" ? 8 : 6;
    for (let index = 0; index < windows; index += 1) {
      const angle = (index / windows) * Math.PI * 2;
      const x = Math.cos(angle) * radius * 1.08;
      const z = Math.sin(angle) * radius * 1.08;
      geo(root, new THREE.CylinderGeometry(radius * 0.1, radius * 0.1, 0.05, 16), [x, radius * 0.3, z], [Math.PI / 2, 0, angle], null, {}, "recess");
      geo(root, new THREE.TorusGeometry(radius * 0.12, radius * 0.02, 6, 14), [x, radius * 0.3, z], [0, angle, Math.PI / 2], null, tone, "smooth");
    }
  }
  geo(root, new THREE.CylinderGeometry(radius * 1.08, radius * 1.08, 0.07, 32), [0, lift + 0.04, 0], null, null, tone, "smooth");
  geo(root, new THREE.SphereGeometry(radius, 40, 22, 0, Math.PI * 2, 0.12, Math.PI / 2 - 0.12), [0, lift, 0], null, [1, stretch, 1], tone, "tile");
  for (let index = 0; index < ribs; index += 1) {
    geo(
      root,
      new THREE.TorusGeometry(radius * 1.005, radius * 0.02, 5, 18, Math.PI / 2),
      [0, lift, 0],
      [0, (index / ribs) * Math.PI * 2, 0],
      [1, stretch, 1],
      tone,
      "smooth",
    );
  }
  if (variant === "roman" || variant === "renaissance") {
    for (let ring = 0; ring < 3; ring += 1) {
      const phi = 0.45 + ring * 0.28;
      const count = 10 + ring * 2;
      for (let index = 0; index < count; index += 1) {
        const theta = (index / count) * Math.PI * 2;
        const x = Math.sin(phi) * Math.cos(theta) * radius * 0.96;
        const y = lift + Math.cos(phi) * radius * stretch * 0.96;
        const z = Math.sin(phi) * Math.sin(theta) * radius * 0.96;
        const cell = geo(root, new THREE.BoxGeometry(radius * 0.12, radius * 0.035, radius * 0.08), [x, y, z], null, null, {}, "recess");
        cell.lookAt(0, lift, 0);
      }
    }
  }
  if (withLantern) {
    const lamp = group(root, [0, lift + radius * stretch * 0.98, 0]);
    geo(lamp, new THREE.CylinderGeometry(radius * 0.2, radius * 0.24, 0.05, 12), [0, 0, 0], null, null, tone, "smooth");
    for (let index = 0; index < 8; index += 1) {
      const angle = (index / 8) * Math.PI * 2;
      geo(lamp, flutedGeometry(radius * 0.025, radius * 0.02, radius * 0.22, 8, 3), [Math.cos(angle) * radius * 0.16, radius * 0.14, Math.sin(angle) * radius * 0.16], null, null, tone, "smooth");
    }
    geo(lamp, new THREE.ConeGeometry(radius * 0.18, radius * 0.16, 12), [0, radius * 0.32, 0], null, null, tone, "smooth");
    geo(lamp, new THREE.SphereGeometry(radius * 0.035, 10, 8), [0, radius * 0.42, 0], null, null, tone, "smooth");
  }
  return root;
}

export function spire(parent, height, radius, tone) {
  const root = group(parent);
  geo(root, new THREE.CylinderGeometry(radius * 1.05, radius * 1.2, height * 0.08, 8), [0, height * 0.04, 0], null, null, tone, "smooth");
  for (let index = 0; index < 8; index += 1) {
    const angle = (index / 8) * Math.PI * 2;
    geo(root, flutedGeometry(radius * 0.08, radius * 0.06, height * 0.16, 6, 3), [Math.cos(angle) * radius * 0.78, height * 0.12, Math.sin(angle) * radius * 0.78], null, null, tone, "smooth");
  }
  geo(root, new THREE.CylinderGeometry(0.015, radius * 0.85, height * 0.72, 8), [0, height * 0.22 + height * 0.36, 0], null, null, tone, "tile");
  for (let level = 0; level < 4; level += 1) {
    const y = height * (0.28 + level * 0.14);
    const spread = radius * (0.7 - level * 0.14);
    for (let index = 0; index < 4; index += 1) {
      const angle = (index / 4) * Math.PI * 2 + Math.PI / 4;
      geo(root, new THREE.ConeGeometry(radius * 0.08, height * 0.08, 4), [Math.cos(angle) * spread, y, Math.sin(angle) * spread], null, null, tone, "ornament");
    }
  }
  geo(root, new THREE.SphereGeometry(radius * 0.08, 8, 8), [0, height * 0.96, 0], null, null, tone, "smooth");
  return root;
}

export function plasterHex(tone) {
  return paintColor(tone);
}
