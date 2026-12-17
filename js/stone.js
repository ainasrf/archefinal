import * as THREE from "three";

const SIZE = 512;
let maxAniso = 8;
let library = null;

export function configureTextures(renderer) {
  maxAniso = Math.max(1, renderer?.capabilities?.getMaxAnisotropy?.() || 8);
  if (!library) return;
  Object.values(library).forEach((texture) => {
    if (texture) {
      texture.anisotropy = maxAniso;
      texture.needsUpdate = true;
    }
  });
}

function hash(x, y) {
  let n = (x * 374761393 + y * 668265263) | 0;
  n = (n ^ (n >> 13)) * 1274126177;
  return ((n ^ (n >> 16)) >>> 0) / 4294967295;
}

function heightToNormal(height, strength) {
  const data = new Uint8Array(SIZE * SIZE * 4);
  for (let y = 0; y < SIZE; y++) {
    for (let x = 0; x < SIZE; x++) {
      const left = height[y * SIZE + ((x + SIZE - 1) % SIZE)];
      const right = height[y * SIZE + ((x + 1) % SIZE)];
      const down = height[((y + SIZE - 1) % SIZE) * SIZE + x];
      const up = height[((y + 1) % SIZE) * SIZE + x];
      const dx = (left - right) * strength;
      const dy = (down - up) * strength;
      const dz = 1;
      const length = Math.hypot(dx, dy, dz) || 1;
      const index = (y * SIZE + x) * 4;
      data[index] = (dx / length * 0.5 + 0.5) * 255;
      data[index + 1] = (dy / length * 0.5 + 0.5) * 255;
      data[index + 2] = (dz / length * 0.5 + 0.5) * 255;
      data[index + 3] = 255;
    }
  }
  const texture = new THREE.DataTexture(data, SIZE, SIZE);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.colorSpace = THREE.NoColorSpace;
  texture.anisotropy = maxAniso;
  texture.needsUpdate = true;
  return texture;
}

function colorTexture(paint, height) {
  const canvas = document.createElement("canvas");
  canvas.width = SIZE;
  canvas.height = SIZE;
  const context = canvas.getContext("2d", { willReadFrequently: true });
  const image = context.createImageData(SIZE, SIZE);
  for (let y = 0; y < SIZE; y++) {
    for (let x = 0; x < SIZE; x++) {
      const index = y * SIZE + x;
      const grain = hash(x, y);
      const patch = hash(x >> 4, y >> 4);
      const vein = hash(x >> 2, (y >> 5) + 3);
      let value = 232 + (grain - 0.5) * 18 + (patch - 0.5) * 14 + (vein - 0.5) * 8;
      if (paint === "masonry") value -= (1 - height[index]) * 78;
      if (paint === "tile") value -= (1 - height[index]) * 46;
      if (paint === "smooth") value += (grain - 0.5) * 8;
      const pixel = index * 4;
      const tone = Math.max(0, Math.min(255, value));
      image.data[pixel] = tone;
      image.data[pixel + 1] = tone - 1;
      image.data[pixel + 2] = tone - 3;
      image.data[pixel + 3] = 255;
    }
  }
  context.putImageData(image, 0, 0);
  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = maxAniso;
  texture.needsUpdate = true;
  return texture;
}

function roughnessTexture(height, floor, span) {
  const data = new Uint8Array(SIZE * SIZE * 4);
  for (let y = 0; y < SIZE; y++) {
    for (let x = 0; x < SIZE; x++) {
      const grain = hash(x + 19, y + 7);
      const value = Math.max(0, Math.min(255, (floor + height[y * SIZE + x] * span + (grain - 0.5) * 0.08) * 255));
      const pixel = (y * SIZE + x) * 4;
      data[pixel] = data[pixel + 1] = data[pixel + 2] = value;
      data[pixel + 3] = 255;
    }
  }
  const texture = new THREE.DataTexture(data, SIZE, SIZE);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.colorSpace = THREE.NoColorSpace;
  texture.anisotropy = maxAniso;
  texture.needsUpdate = true;
  return texture;
}

function masonryHeight() {
  const height = new Float32Array(SIZE * SIZE);
  const course = 64;
  const block = 118;
  for (let y = 0; y < SIZE; y += 1) {
    const row = Math.floor(y / course);
    const stagger = (row % 2) * Math.floor(block / 2);
    const ly = y % course;
    for (let x = 0; x < SIZE; x += 1) {
      const lx = (x + stagger) % block;
      const joint = lx < 3 || lx > block - 4 || ly < 3 || ly > course - 4;
      const chip = hash(x >> 1, y >> 1) > 0.985 ? 0.25 : 0;
      const grain = (hash(x, y) - 0.5) * 0.08;
      height[y * SIZE + x] = (joint ? 0.18 : 0.86 - chip) + grain;
    }
  }
  return height;
}

function smoothHeight() {
  const height = new Float32Array(SIZE * SIZE);
  for (let y = 0; y < SIZE; y += 1) {
    for (let x = 0; x < SIZE; x += 1) {
      const fine = (hash(x, y) - 0.5) * 0.35;
      const soft = (hash(x >> 3, y >> 3) - 0.5) * 0.5;
      height[y * SIZE + x] = 0.62 + fine * 0.18 + soft * 0.12;
    }
  }
  return height;
}

function tileHeight() {
  const height = new Float32Array(SIZE * SIZE);
  const seam = 28;
  const lap = 46;
  for (let y = 0; y < SIZE; y += 1) {
    const row = Math.floor(y / lap);
    const stagger = (row % 2) * (seam / 2);
    const ly = y % lap;
    for (let x = 0; x < SIZE; x += 1) {
      const lx = (x + stagger) % seam;
      const joint = lx < 2 || ly < 2 || ly > lap - 3;
      height[y * SIZE + x] = joint ? 0.22 : 0.8 + (hash(x, y) - 0.5) * 0.06;
    }
  }
  return height;
}

function buildLibrary() {
  const masonry = masonryHeight();
  const smooth = smoothHeight();
  const tile = tileHeight();
  return {
    masonryColor: colorTexture("masonry", masonry),
    masonryNormal: heightToNormal(masonry, 2.4),
    masonryRough: roughnessTexture(masonry, 0.62, 0.28),
    smoothColor: colorTexture("smooth", smooth),
    smoothNormal: heightToNormal(smooth, 1.1),
    smoothRough: roughnessTexture(smooth, 0.55, 0.22),
    tileColor: colorTexture("tile", tile),
    tileNormal: heightToNormal(tile, 1.8),
    tileRough: roughnessTexture(tile, 0.58, 0.3),
  };
}

function maps() {
  if (!library) library = buildLibrary();
  return library;
}

export function stoneMaterial(paint = "plaster") {
  const set = maps();
  if (paint === "recess" || paint === "fixed") {
    return new THREE.MeshStandardMaterial({
      color: paint === "fixed" ? 0x3c3834 : 0x5e584f,
      roughness: 1,
      metalness: 0,
      envMapIntensity: 0.12,
    });
  }
  const roof = paint === "tile";
  const smooth = paint === "smooth" || paint === "ornament" || paint === "cut";
  const material = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: roof ? set.tileColor : smooth ? set.smoothColor : set.masonryColor,
    normalMap: roof ? set.tileNormal : smooth ? set.smoothNormal : set.masonryNormal,
    roughnessMap: roof ? set.tileRough : smooth ? set.smoothRough : set.masonryRough,
    roughness: 1,
    metalness: 0,
    envMapIntensity: smooth ? 0.34 : 0.28,
    normalScale: new THREE.Vector2(roof ? 0.55 : smooth ? 0.42 : 0.72, roof ? 0.55 : smooth ? 0.42 : 0.72),
  });
  material.userData.shared = false;
  return material;
}

const PIGMENT = `
#ifdef USE_MAP
  vec4 sampledDiffuseColor = texture2D( map, vMapUv );
  float pigmentLuma = dot( sampledDiffuseColor.rgb, vec3( 0.299, 0.587, 0.114 ) );
  float pigmentShade = mix( 0.42, 0.72, smoothstep( 0.35, 0.92, pigmentLuma ) );
  diffuseColor.rgb *= pigmentShade;
#endif
`;

const VIVID_TONE = `
#if defined( TONE_MAPPING )
  vec3 pigmentHue = diffuseColor.rgb / max( max( diffuseColor.r, max( diffuseColor.g, diffuseColor.b ) ), 1e-4 );
  vec3 mapped = toneMapping( gl_FragColor.rgb );
  float mappedLuma = dot( mapped, vec3( 0.2126, 0.7152, 0.0722 ) );
  gl_FragColor.rgb = mix( mapped, pigmentHue * mappedLuma, 0.9 );
#endif
`;

export function applyPigment(material, hex) {
  if (!material) return;
  const color = new THREE.Color(hex);
  material.color.copy(color);
  if (material.userData.baseEnv == null) material.userData.baseEnv = material.envMapIntensity;
  const hsl = { h: 0, s: 0, l: 0 };
  color.getHSL(hsl);
  const vivid = hsl.s > 0.22 && hsl.l > 0.16 && hsl.l < 0.94;
  if (material.userData.vivid === vivid && typeof material.onBeforeCompile === "function") return;
  material.userData.vivid = vivid;
  material.envMapIntensity = vivid ? 0.1 : material.userData.baseEnv;
  material.onBeforeCompile = vivid
    ? (shader) => {
      if (shader.fragmentShader.includes("#include <map_fragment>")) shader.fragmentShader = shader.fragmentShader.replace("#include <map_fragment>", PIGMENT);
      else shader.fragmentShader = shader.fragmentShader.replace("diffuseColor *= sampledDiffuseColor;", "float pigmentLuma = dot( sampledDiffuseColor.rgb, vec3( 0.299, 0.587, 0.114 ) );\n\tdiffuseColor.rgb *= mix( 0.42, 0.72, smoothstep( 0.35, 0.92, pigmentLuma ) );");
      shader.fragmentShader = shader.fragmentShader.replace("#include <tonemapping_fragment>", VIVID_TONE);
    }
    : () => {};
  material.customProgramCacheKey = () => (vivid ? "arche-pigment" : "arche-plain");
  material.needsUpdate = true;
}
