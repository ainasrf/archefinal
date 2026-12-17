import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { assignUV, tag } from "./kit.js";
import { stoneMaterial } from "./stone.js";

const _matrix = new THREE.Matrix4();
const _position = new THREE.Vector3();
const _quaternion = new THREE.Quaternion();
const _scale = new THREE.Vector3(1, 1, 1);
const _euler = new THREE.Euler();

function slim(geometry) {
  ["uv2", "tangent", "color"].forEach((name) => {
    if (geometry.getAttribute(name)) geometry.deleteAttribute(name);
  });
  return geometry;
}

function pointedPoints(halfSpan, rise, steps = 8) {
  const cx = (rise * rise - halfSpan * halfSpan) / (2 * halfSpan);
  const radius = Math.hypot(cx, rise);
  const a0 = Math.atan2(0, -halfSpan - cx);
  const a1 = Math.atan2(rise, 0 - cx);
  const points = [];
  for (let index = 0; index <= steps; index += 1) {
    const angle = a0 + ((a1 - a0) * index) / steps;
    points.push(new THREE.Vector2(cx + Math.cos(angle) * radius, Math.sin(angle) * radius));
  }
  for (let index = steps - 1; index >= 0; index -= 1) points.push(new THREE.Vector2(-points[index].x, points[index].y));
  return points;
}

function roundPoints(halfSpan, steps = 10) {
  const points = [];
  for (let index = 0; index <= steps; index += 1) {
    const angle = Math.PI - (index / steps) * Math.PI;
    points.push(new THREE.Vector2(Math.cos(angle) * halfSpan, Math.sin(angle) * halfSpan));
  }
  return points;
}

function ringShape(outerPoints, innerPoints) {
  const shape = new THREE.Shape();
  shape.moveTo(outerPoints[0].x, -0.001);
  outerPoints.forEach((point) => shape.lineTo(point.x, point.y));
  shape.lineTo(outerPoints[outerPoints.length - 1].x, -0.001);
  shape.closePath();
  const hole = new THREE.Path();
  hole.moveTo(innerPoints[0].x, -0.001);
  innerPoints.forEach((point) => hole.lineTo(point.x, point.y));
  hole.lineTo(innerPoints[innerPoints.length - 1].x, -0.001);
  hole.closePath();
  shape.holes.push(hole);
  return shape;
}

export function createArchGeometry({ span, rise, band = 0.06, depth = 0.08, kind = "pointed", steps = 7 }) {
  const half = Math.max(0.05, span / 2);
  const safeBand = Math.min(band, half * 0.45);
  const outerRise = rise ?? (kind === "pointed" ? half * 1.02 : half);
  const outer = kind === "round" ? roundPoints(half, steps) : pointedPoints(half, outerRise, steps);
  const innerRise = Math.max(0.04, outerRise - safeBand * (kind === "pointed" ? 1.2 : 1));
  const inner = kind === "round" ? roundPoints(half - safeBand, steps) : pointedPoints(Math.max(0.03, half - safeBand), innerRise, steps);
  const geometry = new THREE.ExtrudeGeometry(ringShape(outer, inner), { depth, bevelEnabled: false, curveSegments: 1, steps: 1 });
  geometry.translate(0, 0, -depth / 2);
  return geometry;
}

export function createAnnulusGeometry(outer, inner, thetaStart, thetaLength, depth = 0.08, steps = 18) {
  const shape = new THREE.Shape();
  for (let index = 0; index <= steps; index += 1) {
    const angle = thetaStart + (thetaLength * index) / steps;
    const x = Math.sin(angle) * outer;
    const y = Math.cos(angle) * outer;
    if (index === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  for (let index = steps; index >= 0; index -= 1) {
    const angle = thetaStart + (thetaLength * index) / steps;
    shape.lineTo(Math.sin(angle) * inner, Math.cos(angle) * inner);
  }
  shape.closePath();
  const geometry = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments: 1 });
  geometry.rotateX(-Math.PI / 2);
  return geometry;
}

export function createArcWallGeometry(radius, inner, height, thetaStart, thetaLength, steps = 20) {
  const shape = new THREE.Shape();
  for (let index = 0; index <= steps; index += 1) {
    const angle = thetaStart + (thetaLength * index) / steps;
    const x = Math.sin(angle) * radius;
    const y = Math.cos(angle) * radius;
    if (index === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  for (let index = steps; index >= 0; index -= 1) {
    const angle = thetaStart + (thetaLength * index) / steps;
    shape.lineTo(Math.sin(angle) * inner, Math.cos(angle) * inner);
  }
  shape.closePath();
  const geometry = new THREE.ExtrudeGeometry(shape, { depth: height, bevelEnabled: false, curveSegments: 1 });
  geometry.rotateX(-Math.PI / 2);
  return geometry;
}

export function createGroinGeometry(width, depth, rise, segments = 7) {
  const positions = [];
  const indices = [];
  const stride = segments + 1;
  const arch = (t) => {
    const u = Math.min(1, Math.abs(t));
    return Math.sqrt(Math.max(0, 1 - u * u)) * (1.08 - 0.08 * u);
  };
  for (let iz = 0; iz <= segments; iz += 1) {
    for (let ix = 0; ix <= segments; ix += 1) {
      const x = -width / 2 + (ix / segments) * width;
      const z = -depth / 2 + (iz / segments) * depth;
      const y = rise * Math.min(arch(x / (width / 2)), arch(z / (depth / 2)));
      positions.push(x, y, z);
    }
  }
  for (let iz = 0; iz < segments; iz += 1) {
    for (let ix = 0; ix < segments; ix += 1) {
      const a = iz * stride + ix;
      indices.push(a, a + stride, a + 1, a + 1, a + stride, a + stride + 1);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

export function flutedGeometry(radiusBottom, radiusTop, height, flutes = 20, rows = 8) {
  const geometry = new THREE.CylinderGeometry(radiusTop, radiusBottom, height, flutes * 3, rows, false);
  const position = geometry.attributes.position;
  for (let index = 0; index < position.count; index += 1) {
    const x = position.getX(index);
    const y = position.getY(index);
    const z = position.getZ(index);
    const along = y / height + 0.5;
    const entasis = 1 + 0.028 * Math.sin(Math.min(1, Math.max(0, along)) * Math.PI);
    const angle = Math.atan2(z, x);
    const groove = (0.5 + 0.5 * Math.cos(angle * flutes)) ** 1.2;
    const radial = Math.hypot(x, z) * entasis * (1 - 0.055 * groove);
    position.setXYZ(index, Math.cos(angle) * radial, y, Math.sin(angle) * radial);
  }
  geometry.computeVertexNormals();
  return geometry;
}

export function halfSphereGeometry(radius, side, thetaStart = 0.02, thetaLength = Math.PI / 2 - 0.02, width = 36, height = 16) {
  const phiStart = side >= 0 ? Math.PI / 2 : -Math.PI / 2;
  return new THREE.SphereGeometry(radius, width, height, phiStart, Math.PI, thetaStart, thetaLength);
}

export function batch(parent) {
  const bins = {};
  function add(geometry, position, rotation, paint = "plaster", options = {}) {
    if (!geometry) return;
    if (position || rotation) {
      _position.set(position?.[0] || 0, position?.[1] || 0, position?.[2] || 0);
      _euler.set(rotation?.[0] || 0, rotation?.[1] || 0, rotation?.[2] || 0);
      _quaternion.setFromEuler(_euler);
      _scale.set(1, 1, 1);
      _matrix.compose(_position, _quaternion, _scale);
      geometry.applyMatrix4(_matrix);
    }
    assignUV(slim(geometry));
    const key = `${paint}:${options.side || 0}`;
    if (!bins[key]) bins[key] = [];
    bins[key].push(geometry);
  }
  const api = {
    add,
    box(width, height, depth, position, rotation, paint = "plaster") {
      add(new THREE.BoxGeometry(width, height, depth), position, rotation, paint);
    },
    cyl(radiusTop, radiusBottom, height, position, rotation, segments = 16, paint = "smooth", open = false) {
      add(new THREE.CylinderGeometry(radiusTop, radiusBottom, height, segments, 1, open), position, rotation, paint);
    },
    sphere(radius, position, rotation, paint = "smooth", width = 18, height = 12) {
      add(new THREE.SphereGeometry(radius, width, height), position, rotation, paint);
    },
    cone(radius, height, position, rotation, segments = 8, paint = "smooth") {
      add(new THREE.ConeGeometry(radius, height, segments), position, rotation, paint);
    },
    torus(radius, tube, position, rotation, paint = "smooth", radial = 8, tubular = 20, arc = Math.PI * 2) {
      add(new THREE.TorusGeometry(radius, tube, radial, tubular, arc), position, rotation, paint);
    },
    tube(curve, radius, tubular = 10, radial = 5, paint = "smooth") {
      add(new THREE.TubeGeometry(curve, tubular, radius, radial, false), null, null, paint);
    },
    arch(options, position, rotation) {
      const geometry = createArchGeometry(options);
      add(geometry, [position?.[0] || 0, (position?.[1] || 0) + (options.spring || 0), position?.[2] || 0], rotation, options.paint || "smooth");
    },
    groin(width, depth, rise, position, rotation, paint = "plaster") {
      add(createGroinGeometry(width, depth, rise), position, rotation, paint);
    },
    lathe(points, segments, position, rotation, paint = "smooth") {
      add(new THREE.LatheGeometry(points, segments), position, rotation, paint);
    },
    flush() {
      Object.entries(bins).forEach(([key, list]) => {
        if (!list.length) return;
        const [paint, side] = key.split(":");
        list.forEach((geometry) => {
          if (!geometry.getAttribute("normal")) geometry.computeVertexNormals();
          if (!geometry.getAttribute("uv")) assignUV(geometry);
          if (!geometry.index) {
            const count = geometry.getAttribute("position").count;
            const array = new Uint32Array(count);
            for (let index = 0; index < count; index += 1) array[index] = index;
            geometry.setIndex(new THREE.BufferAttribute(array, 1));
          }
          geometry.clearGroups();
        });
        let merged = null;
        try {
          merged = mergeGeometries(list, false);
        } catch (error) {
          merged = null;
        }
        const pieces = merged ? [merged] : list;
        if (merged) list.forEach((geometry) => geometry.dispose());
        pieces.forEach((geometry) => {
          const material = stoneMaterial(paint);
          if (paint === "tile") material.color.setHex(0xe4dcd0);
          else if (paint === "stone") material.color.setHex(0xddd4c8);
          else if (paint !== "recess" && paint !== "fixed") material.color.setHex(0xf4f0e8);
          if (Number(side) === 2) material.side = THREE.DoubleSide;
          const mesh = new THREE.Mesh(geometry, material);
          mesh.castShadow = paint !== "recess" && paint !== "fixed" && paint !== "ornament";
          mesh.receiveShadow = true;
          tag(mesh, parent, paint);
          parent.add(mesh);
        });
        bins[key] = [];
      });
    },
  };
  return api;
}

export function polar(theta, radius, y = 0) {
  return [Math.sin(theta) * radius, y, Math.cos(theta) * radius];
}

export function flyerCurve(x0, y0, x1, y1, z, lift = 0.18) {
  return new THREE.QuadraticBezierCurve3(
    new THREE.Vector3(x0, y0, z),
    new THREE.Vector3((x0 + x1) / 2, Math.min(y0, y1) + lift, z),
    new THREE.Vector3(x1, y1, z),
  );
}
