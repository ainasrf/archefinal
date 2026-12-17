import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { TransformControls } from "three/addons/controls/TransformControls.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { disposeTree, PLASTER } from "./kit.js";
import { applyPigment, configureTextures } from "./stone.js";

const PLASTER_COLOR = new THREE.Color(PLASTER);
const STAGE = 0x25282d;

function stageBackdrop() {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 512;
  const context = canvas.getContext("2d");
  const glow = context.createRadialGradient(256, 214, 24, 256, 268, 340);
  glow.addColorStop(0, "#31373f");
  glow.addColorStop(0.42, "#25282D");
  glow.addColorStop(1, "#1c2026");
  context.fillStyle = glow;
  context.fillRect(0, 0, 512, 512);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

export class Viewer {
  constructor(host) {
    this.host = host;
    this.onSelect = () => {};
    this.onMove = null;
    this.canDrag = null;
    this.onTransform = null;
    this.onHover = () => {};
    this.onAmounts = () => {};
    this.labelFor = () => "";
    this.section = 0;
    this.explode = 0;
    this.assemble = 0;
    this.isolated = null;
    this.selected = null;
    this.hovered = null;
    this.hidden = new Set();
    this.reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, preserveDrawingBuffer: true });
    this.renderer.setClearColor(STAGE, 1);
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.04;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    configureTextures(this.renderer);
    this.renderer.localClippingEnabled = true;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.domElement.className = "stage-canvas";
    host.appendChild(this.renderer.domElement);
    this.scene = new THREE.Scene();
    this.backdrop = stageBackdrop();
    this.scene.background = this.backdrop;
    this.camera = new THREE.PerspectiveCamera(34, 1, 0.1, 80);
    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.08;
    this.controls.maxPolarAngle = Math.PI / 2.04;
    this.controls.minPolarAngle = 0.28;
    this.controls.addEventListener("start", () => {
      this.controls.autoRotate = false;
      this.userMoved = true;
      if (this.assemble > 0) this.assemble = 0;
    });
    this.pointer = new THREE.Vector2();
    this.raycaster = new THREE.Raycaster();
    this.loader = new GLTFLoader();
    this.model = null;
    this.comparison = null;
    this.home = null;
    this.pull = null;
    this.sectionTween = null;
    this.markers = [];
    this.markerLayer = document.createElement("div");
    this.markerLayer.className = "marker-layer";
    host.appendChild(this.markerLayer);
    this.hoverLabel = document.createElement("div");
    this.hoverLabel.className = "hover-label";
    this.hoverLabel.hidden = true;
    host.appendChild(this.hoverLabel);
    this.dragPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
    this.dragHit = new THREE.Vector3();
    this.dragOffset = new THREE.Vector3();
    this.dragCandidate = null;
    this.dragging = false;
    this.transform = new TransformControls(this.camera, this.renderer.domElement);
    this.transform.setMode("translate");
    this.transform.enabled = false;
    this.transform.minX = -16;
    this.transform.maxX = 16;
    this.transform.minY = -6;
    this.transform.maxY = 24;
    this.transform.minZ = -16;
    this.transform.maxZ = 16;
    this.transformHelper = this.transform.getHelper();
    const gizmo = this.transformHelper.children.find((child) => child.isTransformControlsGizmo);
    const updateGizmo = gizmo.updateMatrixWorld.bind(gizmo);
    gizmo.updateMatrixWorld = (force) => {
      updateGizmo(force);
      gizmo.traverse((node) => {
        if (node.name !== "XY" && node.name !== "YZ" && node.name !== "XZ" && node.name !== "XYZ") return;
        node.visible = false;
        node.traverse((child) => {
          child.visible = false;
        });
      });
    };
    this.transform.addEventListener("objectChange", () => {
      const node = this.transform.object;
      if (node?.userData.base) node.userData.base.copy(node.position);
    });
    this.transform.addEventListener("dragging-changed", (event) => {
      this.controls.enabled = !event.value;
      if (event.value) return;
      const node = this.transform.object;
      if (!node) return;
      if (node.userData.base) node.userData.base.copy(node.position);
      this.onTransform?.(node.userData.id, [node.position.x, node.position.y, node.position.z]);
    });
    this.renderer.domElement.addEventListener("pointerdown", (event) => {
      if (event.button === 0 && this.transform.axis) {
        this.controls.enabled = false;
        return;
      }
      this.down = { x: event.clientX, y: event.clientY };
      const id = this.pick(event);
      this.dragCandidate = id && this.canDrag?.(id) ? id : null;
      this.dragging = false;
      if (this.dragCandidate) this.controls.enabled = false;
    }, true);
    this.renderer.domElement.addEventListener("pointerup", () => {
      if (!this.transform.dragging) this.controls.enabled = true;
    }, true);
    this.renderer.domElement.addEventListener("pointerup", (event) => {
      if (!this.down) return;
      const moved = Math.hypot(event.clientX - this.down.x, event.clientY - this.down.y);
      const dragged = this.dragging;
      const dragId = this.dragCandidate;
      this.down = null;
      this.dragging = false;
      this.dragCandidate = null;
      this.controls.enabled = true;
      if (dragged && dragId) {
        const node = this.findPart(dragId);
        if (node) this.onMove?.(dragId, [node.position.x, node.position.y, node.position.z]);
        return;
      }
      if (moved > 6) return;
      const id = this.pick(event);
      if (id) this.onSelect(id);
    });
    this.renderer.domElement.addEventListener("pointercancel", () => {
      this.down = null;
      this.dragging = false;
      this.dragCandidate = null;
      this.controls.enabled = true;
    });
    this.renderer.domElement.addEventListener("pointermove", (event) => {
      if (this.dragCandidate && this.down) {
        const moved = Math.hypot(event.clientX - this.down.x, event.clientY - this.down.y);
        const node = this.findPart(this.dragCandidate);
        if (node && moved > 4) {
          if (!this.dragging) {
            this.dragging = true;
            const hit = this.groundAt(event.clientX, event.clientY);
            this.dragOffset.set(node.position.x - hit.x, 0, node.position.z - hit.z);
          }
          const hit = this.groundAt(event.clientX, event.clientY);
          node.position.x = THREE.MathUtils.clamp(hit.x + this.dragOffset.x, -14, 14);
          node.position.z = THREE.MathUtils.clamp(hit.z + this.dragOffset.z, -14, 14);
          if (node.userData.base) node.userData.base.copy(node.position);
        }
        return;
      }
      if (this.down) return;
      const id = this.pick(event);
      if (id !== this.hovered) {
        this.hovered = id;
        this.recolor();
        this.onHover(id);
      }
      const rect = this.renderer.domElement.getBoundingClientRect();
      const name = id ? this.labelFor(id) : "";
      this.hoverLabel.hidden = !name;
      this.hoverLabel.textContent = name || "";
      if (name) {
        this.hoverLabel.style.left = `${event.clientX - rect.left + 14}px`;
        this.hoverLabel.style.top = `${event.clientY - rect.top + 14}px`;
      }
    });
    this.resizeObserver = new ResizeObserver(() => this.resize());
    this.resizeObserver.observe(host);
    this._loop = (time) => this.loop(time);
    this.renderer.setAnimationLoop(this._loop);
    this.last = performance.now();
    this.resize();
  }

  resize() {
    const width = this.host.clientWidth || 1;
    const height = this.host.clientHeight || 1;
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.6));
    this.renderer.setSize(width, height, false);
    this.camera.aspect = width / Math.max(height, 1);
    this.camera.updateProjectionMatrix();
  }

  setStudio(radius = 6) {
    this.scene.clear();
    if (!this.envMap) {
      const pmrem = new THREE.PMREMGenerator(this.renderer);
      this.envMap = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
      pmrem.dispose();
    }
    this.scene.environment = this.envMap;
    this.scene.background = this.backdrop;
    const hemi = new THREE.HemisphereLight(0xf7f2e8, 0x32363c, 0.58);
    const key = new THREE.DirectionalLight(0xfff6ea, 1.62);
    key.position.set(6.5, 11.5, 7.5);
    key.castShadow = true;
    key.shadow.mapSize.set(2048, 2048);
    key.shadow.camera.near = 1;
    key.shadow.camera.far = 48;
    key.shadow.camera.left = -14;
    key.shadow.camera.right = 14;
    key.shadow.camera.top = 14;
    key.shadow.camera.bottom = -14;
    key.shadow.bias = -0.0002;
    key.shadow.normalBias = 0.03;
    const fill = new THREE.DirectionalLight(0xe7e0d4, 0.36);
    fill.position.set(-8, 6, -5);
    const rim = new THREE.DirectionalLight(0xf4eee4, 0.34);
    rim.position.set(-2, 8, -10);
    this.scene.add(hemi, key, fill, rim);
    const ground = new THREE.Mesh(
      new THREE.CircleGeometry(radius * 1.7, 64),
      new THREE.ShadowMaterial({ opacity: 0.5, color: 0x000000 }),
    );
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = -0.02;
    ground.receiveShadow = true;
    this.scene.add(ground);
    if (this.transformHelper && this.transformHelper.parent !== this.scene) this.scene.add(this.transformHelper);
  }

  async show(spec, options = {}) {
    this.spec = spec;
    this.options = options;
    const built = await this.resolve(spec, options.markers !== false);
    this.hidden = new Set();
    this.section = 0;
    this.explode = 0;
    this.isolated = null;
    this.selected = null;
    this.comparison = null;
    this.assemble = options.assemble && !this.reduced ? 1 : 0;
    this.mount(built.root, options, false);
    return built;
  }

  async resolve(spec, markers) {
    if (spec.model && spec.useModel) {
      try {
        const response = await fetch(spec.model);
        if (response.ok) {
          const gltf = await this.loader.loadAsync(spec.model);
          const root = gltf.scene;
          let named = 0;
          root.traverse((node) => {
            if (node.isMesh) {
              node.material = new THREE.MeshStandardMaterial({ color: PLASTER_COLOR, roughness: 0.92, metalness: 0.02 });
              node.castShadow = true;
              node.receiveShadow = true;
            }
            const id = spec.meshMap?.[node.name];
            if (!id) return;
            named += 1;
            node.userData.part = true;
            node.userData.id = id;
            node.userData.layer = id;
            node.userData.label = id;
            node.userData.base = node.position.clone();
            const shift = spec.explodedOffsets?.[id] || [0, 0.8, 0];
            node.userData.shift = new THREE.Vector3(...shift);
          });
          if (!named) {
            return { root, source: "glb", detail: "This file has no named groups yet, so section, explode, and layers cannot address its pieces." };
          }
          return { root, source: "glb", detail: `Loaded ${spec.model.split("/").pop()}. ${named} named groups can be separated.` };
        }
      } catch (error) {
        return { root: this.placeholder(spec, markers), source: "placeholder", detail: "The model file could not be read. Showing placeholder geometry." };
      }
    }
    return {
      root: this.placeholder(spec, markers),
      source: "placeholder",
      detail: "Ivory study model, with masonry relief, separable parts, and an interior.",
    };
  }

  placeholder(spec, markers) {
    const root = new THREE.Group();
    spec.build(root, { markers });
    return root;
  }

  mount(root, options, keepCamera) {
    this.attachMover(null);
    const position = keepCamera ? this.camera.position.clone() : null;
    const target = keepCamera ? this.controls.target.clone() : null;
    if (this.model) disposeTree(this.model);
    this.setStudio(options.plinth || 6.2);
    this.model = root;
    this.scene.add(root);
    this.collectMarkers();
    const camera = options.camera || this.spec.camera;
    this.home = camera;
    this.camera.fov = camera.fov;
    if (position) this.camera.position.copy(position);
    else this.camera.position.set(camera.position[0], camera.position[1], camera.position[2]);
    this.camera.updateProjectionMatrix();
    if (target) this.controls.target.copy(target);
    else this.controls.target.set(camera.target[0], camera.target[1], camera.target[2]);
    this.controls.minDistance = camera.min;
    this.controls.maxDistance = camera.max * 1.35;
    this.controls.autoRotate = !!(options.autoRotate && !this.reduced);
    this.controls.autoRotateSpeed = 0.45;
    this.controls.enableZoom = options.zoom !== false;
    this.controls.enablePan = !!options.pan;
    this.controls.update();
    this.applyTransforms();
    this.recolor();
    this.resize();
  }

  replace(root, keepCamera = true) {
    this.comparison = null;
    this.section = 0;
    this.explode = 0;
    this.assemble = 0;
    this.mount(root, { ...this.options, camera: this.home || this.spec?.camera, assemble: false }, keepCamera);
  }

  showComparison(root, camera) {
    if (this.model) this.scene.remove(this.model);
    if (this.comparison) disposeTree(this.comparison);
    this.comparison = root;
    this.scene.add(root);
    this.section = 0;
    this.explode = 0;
    this.collectMarkers();
    this.camera.position.set(camera.position[0], camera.position[1], camera.position[2]);
    this.controls.target.set(camera.target[0], camera.target[1], camera.target[2]);
    this.controls.update();
  }

  clearComparison() {
    if (this.comparison) {
      this.scene.remove(this.comparison);
      disposeTree(this.comparison);
      this.comparison = null;
    }
    if (this.model && this.model.parent !== this.scene) this.scene.add(this.model);
    this.collectMarkers();
    this.resetCamera();
  }

  collectMarkers() {
    this.markers = [];
    this.markerLayer.replaceChildren();
    const root = this.comparison || this.model;
    if (!root) return;
    root.traverse((node) => {
      if (!node.userData.marker) return;
      const info = node.userData.marker;
      const button = document.createElement("button");
      button.type = "button";
      button.className = "marker-btn";
      button.dataset.id = info.id;
      button.setAttribute("aria-label", info.label);
      button.innerHTML = `<span aria-hidden="true">+</span><span class="marker-label">${info.label}</span>`;
      button.addEventListener("pointerenter", () => {
        this.hovered = info.id;
        this.recolor();
      });
      button.addEventListener("click", (event) => {
        event.stopPropagation();
        this.onSelect(info.id);
      });
      this.markerLayer.appendChild(button);
      this.markers.push({ anchor: node, button, ...info });
    });
  }

  getLayers() {
    const map = new Map();
    if (!this.model) return [];
    this.model.traverse((node) => {
      if (!node.userData.part || !node.userData.layer) return;
      if (!map.has(node.userData.layer)) {
        map.set(node.userData.layer, {
          id: node.userData.layer,
          label: node.userData.label || node.userData.layer,
          visible: !this.hidden.has(node.userData.layer),
        });
      }
    });
    return [...map.values()];
  }

  setSection(amount, animate = false) {
    const next = THREE.MathUtils.clamp(amount, 0, 1);
    this.explode = 0;
    this.isolated = null;
    if (animate && !this.reduced) this.sectionTween = next;
    else {
      this.sectionTween = null;
      this.section = next;
      this.applyTransforms();
    }
  }

  setExplode(amount) {
    this.section = 0;
    this.sectionTween = null;
    this.isolated = null;
    this.explode = THREE.MathUtils.clamp(amount, 0, 1);
    this.assemble = 0;
    this.applyTransforms();
  }

  setLayer(id, visible) {
    if (visible) this.hidden.delete(id);
    else this.hidden.add(id);
    this.applyVisibility();
  }

  restoreLayers() {
    this.hidden.clear();
    this.applyVisibility();
  }

  isolate(id) {
    this.section = 0;
    this.sectionTween = null;
    this.explode = 0;
    this.assemble = 0;
    this.isolated = id;
    this.selected = id;
    this.applyTransforms();
    this.recolor();
    if (id) this.focus(id);
  }

  clearIsolate() {
    this.isolated = null;
    this.recolor();
  }

  attachMover(object) {
    if (!this.transform) return;
    if (this.transformHelper.parent !== this.scene) this.scene.add(this.transformHelper);
    if (!object) {
      this.transform.detach();
      this.transform.enabled = false;
      return;
    }
    this.transform.enabled = true;
    this.transform.setMode("translate");
    this.transform.attach(object);
  }

  select(id) {
    this.selected = id;
    this.recolor();
    this.markers.forEach((item) => {
      item.button.dataset.active = item.id === id ? "true" : "false";
    });
  }

  focus(id) {
    const node = this.findPart(id);
    if (!node) return;
    const box = new THREE.Box3().setFromObject(node);
    if (box.isEmpty()) return;
    const center = box.getCenter(new THREE.Vector3());
    const size = box.getSize(new THREE.Vector3()).length();
    const offset = this.camera.position.clone().sub(this.controls.target);
    offset.setLength(THREE.MathUtils.clamp(Math.max(size * 1.35, this.controls.minDistance), this.controls.minDistance, this.controls.maxDistance));
    this.pullTarget = center;
    this.pull = center.clone().add(offset);
  }

  frame(scale) {
    if (!this.home) return;
    const homeOffset = new THREE.Vector3(...this.home.position).sub(new THREE.Vector3(...this.home.target));
    const offset = this.camera.position.clone().sub(this.controls.target);
    offset.setLength(THREE.MathUtils.clamp(homeOffset.length() * scale, this.controls.minDistance, this.controls.maxDistance));
    this.pull = this.controls.target.clone().add(offset);
    if (scale > 1) this.pull.y += homeOffset.length() * 0.04;
    this.pullTarget = null;
  }

  moveCamera(camera) {
    this.pull = new THREE.Vector3(...camera.position);
    this.pullTarget = new THREE.Vector3(...camera.target);
  }

  resetCamera() {
    this.pull = null;
    this.pullTarget = null;
    if (!this.home) return;
    this.camera.position.set(this.home.position[0], this.home.position[1], this.home.position[2]);
    this.controls.target.set(this.home.target[0], this.home.target[1], this.home.target[2]);
    this.controls.update();
  }

  resetInteraction() {
    this.section = 0;
    this.sectionTween = null;
    this.explode = 0;
    this.assemble = 0;
    this.isolated = null;
    this.selected = null;
    this.hidden.clear();
    this.clearComparison();
    this.applyTransforms();
    this.recolor();
    this.resetCamera();
  }

  groundAt(clientX, clientY) {
    const rect = this.renderer.domElement.getBoundingClientRect();
    const width = rect.width || 1;
    const height = rect.height || 1;
    this.pointer.x = ((clientX - rect.left) / width) * 2 - 1;
    this.pointer.y = -((clientY - rect.top) / height) * 2 + 1;
    this.raycaster.setFromCamera(this.pointer, this.camera);
    const hit = this.raycaster.ray.intersectPlane(this.dragPlane, this.dragHit);
    return hit ? this.dragHit.clone() : new THREE.Vector3();
  }

  findPart(id) {
    let found = null;
    this.model?.traverse((node) => {
      if (node.userData.id === id) found = node;
    });
    return found;
  }

  paintPiece(id, color) {
    const node = this.findPart(id);
    if (!node) return;
    const hex = new THREE.Color(color).getHex();
    const clones = new Map();
    node.traverse((child) => {
      if (!child.isMesh || child.userData.paint === "fixed" || child.userData.paint === "recess" || !child.material) return;
      if (this.materialUsedOutside(child)) {
        let clone = clones.get(child.material.uuid);
        if (!clone) {
          clone = child.material.clone();
          clones.set(child.material.uuid, clone);
        }
        child.material = clone;
        child.userData.ownMaterial = true;
      }
      applyPigment(child.material, hex);
      child.userData.baseColor = hex;
    });
    this.recolor();
  }

  materialUsedOutside(mesh) {
    const partId = mesh.userData.partId || mesh.userData.id;
    const roots = [this.model, this.comparison];
    for (const root of roots) {
      if (!root) continue;
      let shared = false;
      root.traverse((node) => {
        if (!node.isMesh || node === mesh || node.material !== mesh.material) return;
        if ((node.userData.partId || node.userData.id) !== partId) shared = true;
      });
      if (shared) return true;
    }
    return false;
  }

  applyVisibility() {
    if (!this.model) return;
    this.model.traverse((node) => {
      if (!node.userData.part) return;
      node.visible = !this.hidden.has(node.userData.layer);
      if (this.isolated && node.userData.id === this.isolated) node.visible = true;
    });
  }

  applyTransforms() {
    const section = this.section;
    const explode = this.assemble > 0 ? this.assemble : this.explode;
    this.model?.traverse((node) => {
      if (node.userData.part && node.userData.base) {
        node.position.copy(node.userData.base);
        if (node.userData.shift) node.position.addScaledVector(node.userData.shift, explode);
      }
      if (node.userData.sectionOffset) {
        node.position.copy(node.userData.baseLocal || new THREE.Vector3());
        node.position.addScaledVector(node.userData.sectionOffset, section);
      }
    });
    this.applyVisibility();
  }

  recolor() {
    const root = this.comparison || this.model;
    if (!root) return;
    root.traverse((node) => {
      if (!node.isMesh || node.userData.paint === "fixed" || node.userData.paint === "recess") return;
      if (node.userData.baseColor == null) node.userData.baseColor = node.material.color.getHex();
      const id = node.userData.partId || node.userData.id;
      const selected = id && (id === this.selected || id === this.hovered);
      const dim = this.isolated && id !== this.isolated;
      node.material.color.setHex(dim ? 0xddd6cc : node.userData.baseColor);
      node.material.emissive.setHex(selected ? 0xb7c0b4 : 0x000000);
      node.material.emissiveIntensity = selected ? 0.22 : 0;
      node.material.transparent = !!dim;
      node.material.opacity = dim ? 0.28 : 1;
    });
  }

  pick(event) {
    if (!this.model && !this.comparison) return null;
    this.raycaster.far = Infinity;
    const rect = this.renderer.domElement.getBoundingClientRect();
    this.pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    this.pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
    this.raycaster.setFromCamera(this.pointer, this.camera);
    const hits = this.raycaster.intersectObject(this.comparison || this.model, true);
    for (const hit of hits) {
      let node = hit.object;
      while (node) {
        if (node.userData?.id) return node.userData.id;
        node = node.parent;
      }
    }
    return null;
  }

  loop(now) {
    const delta = Math.min((now - this.last) / 1000, 0.05);
    this.last = now;
    if (this.assemble > 0) {
      this.assemble = Math.max(0, this.assemble - delta / 1.15);
      this.applyTransforms();
    }
    if (this.sectionTween != null) {
      this.section += (this.sectionTween - this.section) * Math.min(1, delta * 3.2);
      if (Math.abs(this.section - this.sectionTween) < 0.01) {
        this.section = this.sectionTween;
        this.sectionTween = null;
      }
      this.applyTransforms();
      this.onAmounts(this.section, this.explode);
    }
    if (this.pull) {
      this.camera.position.lerp(this.pull, 1 - Math.pow(0.001, delta));
      if (this.pullTarget) this.controls.target.lerp(this.pullTarget, 1 - Math.pow(0.001, delta));
      if (this.camera.position.distanceTo(this.pull) < 0.04) {
        this.camera.position.copy(this.pull);
        if (this.pullTarget) this.controls.target.copy(this.pullTarget);
        this.pull = null;
        this.pullTarget = null;
      }
    }
    this.controls.update();
    this.renderer.render(this.scene, this.camera);
    this.placeMarkers();
  }

  placeMarkers() {
    const width = this.host.clientWidth;
    const height = this.host.clientHeight;
    const vector = new THREE.Vector3();
    const origin = new THREE.Vector3();
    this.markers.forEach((item) => {
      item.anchor.getWorldPosition(vector);
      const distance = vector.distanceTo(this.camera.position);
      origin.copy(this.camera.position);
      this.raycaster.set(origin, vector.clone().sub(origin).normalize());
      this.raycaster.far = distance;
      const hits = this.raycaster.intersectObject(this.comparison || this.model, true);
      const blocked = hits.some((hit) => hit.distance < distance - 0.2);
      const interiorHidden = item.interior && this.section < 0.28;
      const show = !blocked && !interiorHidden && vector.clone().project(this.camera).z < 1;
      const projected = vector.project(this.camera);
      item.button.hidden = !show;
      item.button.style.left = `${(projected.x * 0.5 + 0.5) * width}px`;
      item.button.style.top = `${(-projected.y * 0.5 + 0.5) * height}px`;
    });
  }

  snapshot() {
    this.renderer.render(this.scene, this.camera);
    return this.renderer.domElement.toDataURL("image/png");
  }

  pause() {
    this.renderer.setAnimationLoop(null);
  }

  resume() {
    this.last = performance.now();
    this.renderer.setAnimationLoop(this._loop);
  }
}
