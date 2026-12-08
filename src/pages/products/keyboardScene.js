import { Box3, Color, DirectionalLight, HemisphereLight, MathUtils, PerspectiveCamera, Raycaster, Scene, Vector2, Vector3, WebGLRenderer, ACESFilmicToneMapping } from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { AdditiveBlending, CanvasTexture, CylinderGeometry, DataTexture, DoubleSide, InstancedMesh, LinearFilter, Matrix4, Mesh, MeshBasicMaterial, MeshStandardMaterial, PlaneGeometry, RGBAFormat, SRGBColorSpace } from "three";
import { rebuildJoroKeys } from "./joroLayout.js";

const angles = {
    hero: [.20, .66, .81],
    top: [0, 1, .012],
    left: [-1, .34, .20],
    right: [1, .34, .20],
};
const profiles = {
    tactile: { depth: .0027, frequency: 166, duration: .065 },
    clicky: { depth: .0029, frequency: 950, duration: .085 },
    linear: { depth: .0020, frequency: 95, duration: .045 },
};
const codeLabels = {
    Escape: "Esc", PrintScreen: "PrtSc", ScrollLock: "ScrLk", Pause: "Pause",
    Backquote: "`", Minus: "-", Equal: "=", BracketLeft: "[", BracketRight: "]", Backslash: "\\",
    Semicolon: ";", Quote: "'", Comma: ",", Period: ".", Slash: "/",
    CapsLock: "Caps", ShiftLeft: "Shift", ShiftRight: "Shift", ControlLeft: "Ctrl", ControlRight: "Ctrl",
    AltLeft: "Alt", AltRight: "Alt", MetaLeft: "Win", MetaRight: "Win", ContextMenu: "Menu",
    Insert: "Ins", Delete: "Del", PageUp: "PgUp", PageDown: "PgDn",
    ArrowUp: "↑", ArrowDown: "↓", ArrowLeft: "←", ArrowRight: "→",
    NumLock: "Numpad Num", NumpadDivide: "Numpad /", NumpadMultiply: "Numpad *",
    NumpadSubtract: "Numpad -", NumpadAdd: "Numpad +", NumpadDecimal: "Numpad .", NumpadEnter: "Numpad Enter",
};

function refineHuntsman(model, modelId, resources) {
    const signature = modelId === 1021;
    const fullSize = modelId === 1025 || modelId === 1053;
    const lowProfile = modelId === 1011;
    const hasDial = signature || fullSize || lowProfile || [1027, 1010, 1055].includes(modelId);
    const housing = model.getObjectByName("Housing");
    if (!housing) return;
    const enclosure = new Box3().setFromObject(housing);
    const mediaKeys = [];
    const replace = new Set();
    const photoCaps = [];
    model.traverse(object => {
        if (object.userData.part !== "keycap") return;
        if (object.userData.photo_source_rect) photoCaps.push(object);
        if (!hasDial || fullSize) return;
        if (["PrtSc", "ScrLk", "Pause"].includes(object.userData.key_label)) {
            mediaKeys.push(object.getWorldPosition(new Vector3()).x);
            replace.add(object.userData.key_slot);
        }
    });
    if (hasDial) {
        const replacedParts = [];
        model.traverse(object => {
            const diffuserSlot = object.userData.part === "rgb_diffuser" && /^RGB[ _]+(\d+)$/.exec(object.name)?.[1];
            if (replace.has(object.userData.key_slot) || (diffuserSlot && replace.has(diffuserSlot))) replacedParts.push(object);
        });
        replacedParts.forEach(object => object.removeFromParent());

        const base = new MeshStandardMaterial({ color: "#1d2025", metalness: .48, roughness: .4 });
        const machined = new MeshStandardMaterial({
            color: signature ? "#bdc3cb" : "#41464d",
            metalness: .68,
            roughness: signature ? .24 : .35,
        });
        resources.add(base);
        resources.add(machined);
        const positions = fullSize
            ? [.061, .045, .029, .013].map(offset => enclosure.max.x - offset)
            : mediaKeys.sort((a, b) => a - b);
        const z = enclosure.min.z + .014;
        const control = (x, radius, height, y, material) => {
            const geometry = new CylinderGeometry(radius * .94, radius, height, 40);
            const mesh = new Mesh(geometry, material);
            mesh.position.set(x, y, z);
            resources.add(geometry);
            model.add(mesh);
        };
        positions.forEach((x, index) => {
            const dial = index === positions.length - 1;
            const radius = dial ? .0096 : .0049;
            const height = dial ? (lowProfile ? .004 : .009) : .003;
            control(x, radius + .00065, .002, enclosure.max.y + .001, base);
            control(x, radius, height, enclosure.max.y + .002 + height / 2, dial || signature ? machined : base);
        });
    }

    // Some extracted legends include reflected RGB and neighboring keycaps.
    // Keep the molded cap geometry and redraw those legends from their key metadata.
    const legends = new Map();
    for (const cap of photoCaps) {
        if (!cap.parent) continue;
        const surfaces = [];
        cap.traverse(mesh => { if (mesh.isMesh) surfaces.push(mesh); });
        const body = surfaces.find(mesh => mesh.material.name.startsWith("Keycaps"));
        const print = surfaces.find(mesh => mesh.material.name.startsWith("Photo | Product-specific key prints"));
        if (!body || !print) continue;
        print.material = body.material;
        const label = cap.userData.key_label;
        let material = legends.get(label);
        if (!material) {
            const canvas = document.createElement("canvas");
            canvas.width = canvas.height = 128;
            const context = canvas.getContext("2d");
            if (!context) continue;
            context.fillStyle = "#e8e8e8";
            context.font = "500 42px Arial";
            context.textBaseline = "top";
            context.fillText(label, 12, 9, 105);
            const texture = new CanvasTexture(canvas);
            texture.colorSpace = SRGBColorSpace;
            material = new MeshBasicMaterial({ map: texture, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1 });
            legends.set(label, material);
            resources.add(texture);
            resources.add(material);
        }
        body.geometry.computeBoundingBox();
        const top = body.geometry.boundingBox.max.y;
        const geometry = new PlaneGeometry(.0115, .0115).rotateX(-Math.PI / 2);
        const legend = new Mesh(geometry, material);
        legend.position.y = top + .00016;
        cap.add(legend);
        resources.add(geometry);
    }

    if (signature) {
        model.traverse(object => {
            if (object.userData.key_label !== "Esc" || object.userData.part !== "keycap" || !object.isMesh) return;
            const material = object.material.clone();
            material.color.set("#25282d");
            object.material = material;
            resources.add(material);
        });
    }
}

function addLightSpill(scene, sources, resources, aroundKeys = false, contour = false) {
    if (!sources.length) return null;
    const resolution = 64;
    const pixels = new Uint8Array(resolution * resolution * 4);
    for (let y = 0; y < resolution; y++) {
        for (let x = 0; x < resolution; x++) {
            const radius = Math.hypot(2 * x / (resolution - 1) - 1, 2 * y / (resolution - 1) - 1);
            const edgeFade = aroundKeys ? MathUtils.smoothstep(radius, .18, .48) : 1;
            const u = Math.abs(2 * x / (resolution - 1) - 1);
            const v = Math.abs(2 * y / (resolution - 1) - 1);
            const outline = Math.max(u, v) + .5 * Math.hypot(Math.max(0, u - .69), Math.max(0, v - .69));
            const fade = contour ? 1 - MathUtils.smoothstep(Math.abs(outline - .84), .02, .16)
                : MathUtils.smoothstep(1 - radius, 0, 1) * edgeFade;
            const index = (y * resolution + x) * 4;
            pixels.set([0, Math.round(255 * fade), 0, 255], index);
        }
    }
    const mask = new DataTexture(pixels, resolution, resolution, RGBAFormat);
    mask.minFilter = mask.magFilter = LinearFilter;
    mask.needsUpdate = true;
    const material = new MeshBasicMaterial({
        alphaMap: mask, opacity: aroundKeys ? .52 : .38, transparent: true, depthWrite: false,
        blending: AdditiveBlending, side: DoubleSide, forceSinglePass: true, toneMapped: false,
    });
    const plane = new PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
    const spill = new InstancedMesh(plane, material, sources.length);
    const matrix = new Matrix4();
    sources.forEach(({ center, width, depth, color }, index) => {
        matrix.makeScale(width, 1, depth).setPosition(center);
        spill.setMatrixAt(index, matrix);
        spill.setColorAt(index, color);
    });
    spill.computeBoundingSphere();
    spill.renderOrder = 2;
    scene.add(spill);
    [spill, plane, material, mask].forEach(resource => resources.add(resource));
    return spill;
}

function addKeyLightLeak(scene, sources, resources, solidColor) {
    if (!sources.length) return null;
    const resolution = 64;
    const pixels = new Uint8Array(resolution * resolution * 4);
    for (let y = 0; y < resolution; y++) {
        const height = Math.abs(2 * y / (resolution - 1) - 1);
        const falloff = 1 - MathUtils.smoothstep(height, .08, 1);
        const core = 1 - MathUtils.smoothstep(height, .05, .28);
        for (let x = 0; x < resolution; x++) {
            const endFade = MathUtils.smoothstep(1 - Math.abs(2 * x / (resolution - 1) - 1), 0, .28);
            const alpha = endFade * (.50 * falloff + .50 * core);
            pixels.set([255, Math.round(alpha * 255), 255, 255], (y * resolution + x) * 4);
        }
    }
    const mask = new DataTexture(pixels, resolution, resolution, RGBAFormat);
    mask.minFilter = mask.magFilter = LinearFilter;
    mask.needsUpdate = true;
    const material = new MeshBasicMaterial({
        alphaMap: mask, opacity: solidColor ? .45 : .83, transparent: true, depthWrite: false,
        blending: AdditiveBlending, side: DoubleSide, forceSinglePass: true, toneMapped: false,
    });
    const geometry = new PlaneGeometry();
    const leak = new InstancedMesh(geometry, material, sources.length * 4);
    const matrix = new Matrix4();
    const offset = .00115;
    sources.forEach(({ cap, color }, index) => {
        const { center, size, bottom } = cap;
        const coreColor = solidColor ? color : color.clone().lerp(new Color(1, 1, 1), .24);
        for (let side = 0; side < 4; side++) {
            const end = side % 2 ? -1 : 1;
            const across = side < 2;
            matrix.makeRotationY(across ? 0 : Math.PI / 2);
            matrix.scale(new Vector3((across ? size.x : size.z) + .003, .012, 1));
            matrix.setPosition(
                center.x + (across ? 0 : end * (size.x / 2 + offset)),
                bottom - .00045,
                center.z + (across ? end * (size.z / 2 + offset) : 0),
            );
            leak.setMatrixAt(index * 4 + side, matrix);
            leak.setColorAt(index * 4 + side, coreColor);
        }
    });
    leak.computeBoundingSphere();
    leak.renderOrder = 3;
    scene.add(leak);
    [leak, geometry, material, mask].forEach(resource => resources.add(resource));
    return leak;
}

export async function mountKeyboardScene(stage, modelUrl, options) {
    const { signal } = options;
    if (signal.aborted) return;
    let renderer, controls, observer, voice;
    const resources = new Set();
    const bitmaps = new Set();
    const scene = new Scene();

    function dispose() {
        observer?.disconnect();
        controls?.dispose();
        renderer?.setAnimationLoop(null);
        renderer?.dispose();
        renderer?.domElement.remove();
        if (voice && voice.state !== "closed") void voice.close().catch(() => {});
        resources.forEach(resource => resource.dispose());
        resources.clear();
        bitmaps.forEach(bitmap => bitmap.close());
        bitmaps.clear();
    }
    signal.addEventListener("abort", dispose, { once: true });

    try {
        renderer = new WebGLRenderer({ antialias: true, alpha: true });
        renderer.toneMapping = ACESFilmicToneMapping;
        renderer.toneMappingExposure = .95;
        renderer.domElement.setAttribute("aria-hidden", "true");
        renderer.domElement.addEventListener("webglcontextlost", event => {
            event.preventDefault();
            options.onError("그래픽 연결이 끊겼어요. 새로고침해서 다시 시도해 주세요.");
            dispose();
        }, { signal, once: true });
        stage.append(renderer.domElement);

        const response = await fetch(modelUrl, { signal });
        if (!response.ok) throw new Error("GLB HTTP " + response.status);
        const buffer = await response.arrayBuffer();
        if (signal.aborted) return;
        const { scene: model } = await new GLTFLoader().parseAsync(buffer, new URL(".", response.url).href);
        const anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
        const studioSurfaces = [];

        model.traverse(obj => {
            if (/^studio[ _]+(?:floor|surface|backdrop)(?:[_.]\d+)?$/i.test(obj.name)) {
                studioSurfaces.push(obj);
            }
            if (!obj.isMesh) return;
            resources.add(obj.geometry);
            for (const material of [obj.material].flat()) {
                if (material.userData.preservePhotoColor === true) material.toneMapped = false;
                resources.add(material);
                for (const value of Object.values(material)) {
                    if (!value?.isTexture) continue;
                    if (value === material.map || value === material.emissiveMap) value.anisotropy = anisotropy;
                    resources.add(value);
                    if (typeof ImageBitmap !== "undefined" && value.image instanceof ImageBitmap) bitmaps.add(value.image);
                }
            }
        });
        if (signal.aborted) {
            dispose();
            return;
        }

        // Imported studio props should not render or influence camera framing.
        for (const surface of studioSurfaces) surface.removeFromParent();
        scene.add(model);
        if (options.modelId) refineHuntsman(model, options.modelId, resources);
        const lightColor = options.lightColor ? new Color(options.lightColor) : null;
        if (lightColor) rebuildJoroKeys(model, lightColor, resources);
        const bounds = new Box3();
        if (options.builder) {
            model.traverse(object => {
                if (object.isMesh && !/braided[ _]+cable/i.test(object.name)) bounds.expandByObject(object);
            });
        } else bounds.setFromObject(model);
        const center = bounds.getCenter(new Vector3());
        const size = bounds.getSize(new Vector3());
        const span = Math.max(size.x, size.z, .1);
        scene.add(new HemisphereLight("#edf0f6", "#3d3944", 1.55));
        for (const [color, intensity, x, y, z] of [["#f7f5f2", 2.45, -1, 2, 1], ["#a0b9ff", 1.25, 2, 1, -1]]) {
            const light = new DirectionalLight(color, intensity);
            light.position.set(x, y, z);
            scene.add(light);
        }

        const camera = new PerspectiveCamera(37, 1, .001, span * 30);
        controls = new OrbitControls(camera, renderer.domElement);
        let needsRender = true;
        controls.addEventListener("change", () => { needsRender = true; });
        controls.enableDamping = true;
        controls.enablePan = false;
        controls.minDistance = span * .46;
        controls.maxDistance = span * 4;
        controls.maxPolarAngle = Math.PI * .51;
        const corners = [bounds.min.x, bounds.max.x].flatMap(x =>
            [bounds.min.y, bounds.max.y].flatMap(y =>
                [bounds.min.z, bounds.max.z].map(z => new Vector3(x, y, z).sub(center))));
        let currentView = "hero";
        function setView(view) {
            currentView = view;
            controls.target.copy(center);
            const angle = options.builder && view === "hero" ? [.02, .94, .34] : angles[view];
            const direction = new Vector3(...angle).normalize();
            const right = new Vector3().crossVectors(camera.up, direction).normalize();
            const up = new Vector3().crossVectors(direction, right);
            const vertical = Math.tan(MathUtils.degToRad(camera.fov / 2));
            const horizontal = vertical * camera.aspect;
            const distance = Math.max(...corners.map(corner => corner.dot(direction) + Math.max(
                Math.abs(corner.dot(right)) / (horizontal * (options.builder ? .61 : .72)),
                Math.abs(corner.dot(up)) / (vertical * .76),
            )));
            camera.position.copy(center).addScaledVector(direction, distance);
            controls.update();
            needsRender = true;
        }
        function resize() {
            const width = stage.clientWidth;
            const height = stage.clientHeight;
            if (!width || !height) return;
            const previousAspect = camera.aspect;
            camera.aspect = width / height;
            camera.updateProjectionMatrix();
            // Keep small legends crisp while limiting the drawing buffer on large displays.
            const pixelRatio = Math.min(Math.max(devicePixelRatio, 1.35), 2, Math.sqrt(3_200_000 / (width * height)));
            if (renderer.getPixelRatio() !== pixelRatio) renderer.setPixelRatio(pixelRatio);
            renderer.setSize(width, height, false);
            needsRender = true;
            if (Math.abs(previousAspect - camera.aspect) > .01) setView(currentView);
        }
        observer = new ResizeObserver(resize);
        observer.observe(stage);
        resize();
        setView("hero");

        const keys = new Map();
        const caps = [];
        const glowing = new Map();
        const emitters = [];
        const scale = new Vector3();
        model.traverse(obj => {
            const { part, key_slot: slot, key_label: label } = obj.userData;
            if (obj.isMesh) {
                const isLight = /^(?:rgb(?:[ _]|$)|diffuser[ _]|switch[ _]light|media[ _]control[ _]rgb)|underglow|rgb[ _].*edge/i.test(obj.name)
                    || /^(?:rgb_diffuser|key_rgb|housing_rgb)$/.test(part ?? "");
                for (const material of [obj.material].flat()) {
                    if (lightColor && material.name === "Legend | Joro") glowing.set(material, 1);
                    if (!isLight || !material.emissive?.getHex() || material.emissiveIntensity <= 0) continue;
                    glowing.set(material, material.emissiveIntensity);
                    if (lightColor) material.emissive.copy(lightColor);
                    emitters.push({ obj, color: material.emissive });
                }
            }
            if (!slot || !label || !["keycap", "legend", "key_legend"].includes(part)) return;
            if (obj.parent?.userData.key_slot === slot && obj.parent.userData.part === part) return;
            if (!keys.has(slot)) keys.set(slot, { label, pieces: [], held: false, tapUntil: 0, amount: 0 });
            const key = keys.get(slot);
            key.pieces.push({ obj, y: obj.position.y, scale: obj.parent.getWorldScale(scale).y || 1 });
            if (part !== "keycap") return;
            key.cap = obj;
            if (obj.isMesh && !Array.isArray(obj.material) && !obj.material.map) {
                key.feedbackMaterial = obj.material = obj.material.clone();
                resources.add(obj.material);
            }
            obj.traverse(mesh => {
                if (!mesh.isMesh) return;
                mesh.userData.previewKey = key;
                caps.push(mesh);
            });
        });

        const box = new Box3();
        const capBounds = [...keys.values()].filter(key => key.cap).map(key => {
            box.setFromObject(key.cap);
            return { center: box.getCenter(new Vector3()), size: box.getSize(new Vector3()), bottom: box.min.y };
        });
        const pitch = .01905;
        const edgeSources = [];
        const litCaps = new Map();
        const sources = (lightColor ? [] : emitters).flatMap(({ obj, color }) => {
            box.setFromObject(obj);
            const position = box.getCenter(new Vector3());
            const dimensions = box.getSize(new Vector3());
            const edge = Math.max(dimensions.x, dimensions.z) > pitch * 3.6
                && /edge|strip|rim|under/i.test(obj.name);
            const cap = edge ? undefined : capBounds.find(({ center }) =>
                Math.abs(center.x - position.x) < .005 && Math.abs(center.z - position.z) < .007);
            if (cap) litCaps.set(cap, color);
            position.y = edge ? box.max.y + .0003 : Math.max(box.max.y + .00035, cap ? cap.bottom + .001 : -Infinity);
            const source = {
                center: position,
                width: Math.max(dimensions.x + pitch * 1.1, pitch * 1.6),
                depth: Math.max(dimensions.z + pitch * 1.1, pitch * 1.6),
                color,
            };
            if (!edge) return [source];
            edgeSources.push(source);
            return [];
        });
        if (lightColor) {
            for (const cap of capBounds) {
                litCaps.set(cap, lightColor);
                sources.push({
                    center: new Vector3(cap.center.x, cap.bottom + .0008, cap.center.z),
                    width: cap.size.x + .0025, depth: cap.size.z + .0025, color: lightColor,
                });
            }
        } else if (!litCaps.size && options.lightingFallback) {
            const modelLights = [...sources];
            capBounds.forEach(cap => {
                const { center, size: dimensions, bottom } = cap;
                const position = center.clone();
                position.y = bottom + .001;
                const hue = MathUtils.clamp((position.x - bounds.min.x) / size.x, 0, 1) * .82;
                const nearestLight = modelLights.reduce((nearest, source) =>
                    !nearest || Math.abs(source.center.x - center.x) < Math.abs(nearest.center.x - center.x)
                        ? source : nearest, null);
                const fallbackColor = options.lightingFallback === "lavender"
                    ? new Color("#dd96f3") : new Color().setHSL(hue, 1, .53);
                const color = nearestLight?.color ?? fallbackColor;
                litCaps.set(cap, color);
                sources.push({
                    center: position, width: dimensions.x + pitch * 1.1, depth: dimensions.z + pitch * 1.1,
                    color,
                });
            });
        }
        if (options.edgeLighting && !edgeSources.length && sources.length) {
            const rest = new Box3();
            model.traverse(obj => {
                if (/^(?:palmrest|wrist[ _]rest)[ _|]/i.test(obj.name)) rest.expandByObject(obj);
            });
            if (!rest.isEmpty()) {
                const count = 14;
                const width = (rest.max.x - rest.min.x) / count;
                const floor = bounds.min.y - .0006;
                for (let i = 0; i < count; i++) {
                    edgeSources.push({
                        center: new Vector3(rest.min.x + width * (i + .5), floor, rest.max.z + .004),
                        width: width * 2.8, depth: .075, color: new Color().setHSL(i / (count - 1) * .82, 1, .54),
                    });
                }
                for (const x of [rest.min.x, rest.max.x]) {
                    edgeSources.push({
                        center: new Vector3(x, floor, (rest.min.z + rest.max.z) / 2),
                        width: .08, depth: (rest.max.z - rest.min.z) * 1.35, color: new Color("#e747ed"),
                    });
                }
            }
        }
        const lightSpill = addLightSpill(scene, sources, resources, true, Boolean(lightColor));
        const edgeSpill = addLightSpill(scene, edgeSources, resources);
        const keyLightLeak = addKeyLightLeak(scene, [...litCaps].map(([cap, color]) => ({ cap, color })), resources, Boolean(lightColor));
        if (options.builder) {
            if (lightSpill) lightSpill.material.opacity *= .6;
            if (keyLightLeak) keyLightLeak.material.opacity *= .36;
        }
        for (const [material, intensity] of glowing) material.emissiveIntensity = Math.max(intensity, .85);

        const byLabel = new Map();
        for (const key of keys.values()) {
            if (!key.cap) continue;
            if (!byLabel.has(key.label)) byLabel.set(key.label, []);
            byLabel.get(key.label).push(key);
        }
        for (const group of byLabel.values()) group.sort((a, b) => a.cap.position.x - b.cap.position.x);

        const soundBuffers = new Map();
        async function enableSound() {
            if (signal.aborted || !window.AudioContext || (!options.getSoundSrc?.() && !options.getFeel())) return;
            voice ??= new AudioContext();
            if (voice.state === "suspended") await voice.resume();
        }
        async function playSwitch() {
            if (signal.aborted || voice?.state !== "running") return;
            const soundSrc = options.getSoundSrc?.();
            if (soundSrc) {
                if (!soundBuffers.has(soundSrc)) {
                    const loading = fetch(soundSrc, { signal }).then(response => {
                        if (!response.ok) throw new Error("Keyboard sound is unavailable");
                        return response.arrayBuffer();
                    }).then(bytes => voice.decodeAudioData(bytes)).catch(error => {
                        soundBuffers.delete(soundSrc);
                        throw error;
                    });
                    soundBuffers.set(soundSrc, loading);
                }
                const buffer = await soundBuffers.get(soundSrc);
                if (signal.aborted || voice.state !== "running") return;
                const source = voice.createBufferSource();
                source.buffer = buffer;
                source.connect(voice.destination);
                source.onended = () => source.disconnect();
                source.start();
                return;
            }
            const profile = profiles[options.getFeel()];
            if (voice?.state !== "running" || !profile) return;
            const { frequency, duration } = profile;
            const now = voice.currentTime;
            const gain = voice.createGain();
            const tick = voice.createOscillator();
            tick.type = "triangle";
            tick.frequency.setValueAtTime(frequency, now);
            tick.frequency.exponentialRampToValueAtTime(Math.max(34, frequency * .26), now + duration);
            gain.gain.setValueAtTime(.065, now);
            gain.gain.exponentialRampToValueAtTime(.001, now + duration);
            tick.connect(gain).connect(voice.destination);
            tick.start(now);
            tick.stop(now + duration);
            tick.onended = () => { tick.disconnect(); gain.disconnect(); };
        }

        const held = new Map();
        let capture = false;
        function setCapture(enabled) {
            capture = enabled && caps.length > 0;
            for (const key of held.values()) key.held = false;
            held.clear();
            options.onCapture(capture);
            if (capture) {
                stage.focus({ preventScroll: true });
                void enableSound().then(() => options.builder && playSwitch()).catch(() => {});
            }
        }
        stage.addEventListener("focusout", event => {
            if (capture && !stage.contains(event.relatedTarget)) setCapture(false);
        }, { signal });
        window.addEventListener("blur", () => { if (capture) setCapture(false); }, { signal });
        stage.addEventListener("keydown", event => {
            if (!capture || event.isComposing) return;
            if (event.code === "Escape") {
                event.preventDefault();
                setCapture(false);
                return;
            }
            if (event.metaKey || (event.ctrlKey && !event.code.startsWith("Control"))) return;
            const label = codeLabels[event.code] ?? event.code
                .replace(/^Key([A-Z])$/, "$1").replace(/^Digit([0-9])$/, "$1").replace(/^Numpad([0-9])$/, "Numpad $1");
            const matches = byLabel.get(label);
            const key = /^(Shift|Control|Alt|Meta)Right$/.test(event.code) ? matches?.at(-1) : matches?.[0];
            if (!key) return;
            event.preventDefault();
            if (event.repeat || held.has(event.code)) return;
            held.set(event.code, key);
            key.held = true;
            void enableSound().then(playSwitch).catch(() => {});
            options.onKey(key.label);
        }, { signal });
        window.addEventListener("keyup", event => {
            const key = held.get(event.code);
            if (key) key.held = false;
            held.delete(event.code);
        }, { signal });

        const ray = new Raycaster();
        const pointer = new Vector2();
        let pointerDown;
        renderer.domElement.addEventListener("pointerdown", event => {
            if (event.isPrimary && event.button === 0) pointerDown = [event.clientX, event.clientY];
        }, { signal });
        renderer.domElement.addEventListener("pointercancel", () => { pointerDown = undefined; }, { signal });
        renderer.domElement.addEventListener("pointerup", event => {
            if (!event.isPrimary) return;
            const origin = pointerDown;
            pointerDown = undefined;
            if (!origin || Math.hypot(event.clientX - origin[0], event.clientY - origin[1]) > 6) return;
            const box = renderer.domElement.getBoundingClientRect();
            pointer.set(2 * (event.clientX - box.left) / box.width - 1, 1 - 2 * (event.clientY - box.top) / box.height);
            ray.setFromCamera(pointer, camera);
            const key = ray.intersectObjects(caps, false)[0]?.object.userData.previewKey;
            if (!key) return;
            void enableSound().then(playSwitch).catch(() => {});
            key.tapUntil = performance.now() + 145;
            options.onKey(key.label);
        }, { signal });

        const finishes = new Map();
        const profilesByKey = new Map([...keys.values()].filter(key => key.cap).map(({ cap }) => [cap, cap.scale.y]));
        const originalTilt = model.rotation.x;
        model.traverse(node => {
            const part = node.userData.part;
            if (part !== "housing" && part !== "keycap") return;
            node.traverse(mesh => {
                if (!mesh.isMesh || finishes.has(mesh)) return;
                finishes.set(mesh, { part, original: mesh.material, tinted: null });
            });
        });
        const esc = [...keys.values()].find(key => /^(esc|escape)$/i.test(key.label))?.cap;
        let engraving;
        let artRevision = 0;

        function setAppearance(appearance) {
            for (const [mesh, finish] of finishes) {
                const tint = finish.part === "housing" ? appearance.body : appearance.keys;
                if (!tint) {
                    mesh.material = finish.original;
                    continue;
                }
                if (!finish.tinted) {
                    const copies = [finish.original].flat().map(material => {
                        const copy = material.clone();
                        resources.add(copy);
                        return copy;
                    });
                    finish.tinted = Array.isArray(finish.original) ? copies : copies[0];
                }
                mesh.material = finish.tinted;
                for (const material of [finish.tinted].flat()) material.color?.set(tint);
            }
            for (const [cap, scale] of profilesByKey) cap.scale.y = scale * appearance.profile;
            const tilt = -MathUtils.degToRad(appearance.tilt);
            model.rotation.x = originalTilt + tilt;
            for (const mesh of lightMeshes) mesh.rotation.x = tilt;
            needsRender = true;
            if (!esc?.geometry) return;
            const revision = ++artRevision;
            if (!appearance.text && !appearance.artwork) {
                if (engraving) engraving.mesh.visible = false;
                return;
            }
            if (!engraving) {
                esc.geometry.computeBoundingBox();
                const area = esc.geometry.boundingBox;
                const dimensions = area.getSize(new Vector3());
                const center = area.getCenter(new Vector3());
                const canvas = document.createElement("canvas");
                canvas.width = canvas.height = 256;
                const texture = new CanvasTexture(canvas);
                texture.colorSpace = SRGBColorSpace;
                const geometry = new PlaneGeometry(dimensions.x * .74, dimensions.z * .68).rotateX(-Math.PI / 2);
                const material = new MeshBasicMaterial({ map: texture, transparent: true, depthWrite: false });
                const mesh = new Mesh(geometry, material);
                mesh.position.set(center.x, area.max.y + .0004, center.z);
                esc.add(mesh);
                [texture, material, geometry].forEach(resource => resources.add(resource));
                engraving = { mesh, texture, canvas };
            }
            const draw = image => {
                if (signal.aborted || revision !== artRevision) return;
                const { mesh, texture, canvas } = engraving;
                const context = canvas.getContext("2d");
                context.fillStyle = appearance.keys ?? "#222";
                context.fillRect(0, 0, 256, 256);
                if (image) {
                    context.save();
                    context.translate(128, 128);
                    context.rotate(MathUtils.degToRad(appearance.artworkAngle ?? 0));
                    const edge = appearance.artworkCrop ? Math.min(image.width, image.height) : Math.max(image.width, image.height);
                    const scale = 256 * (appearance.artworkZoom ?? 1) / edge;
                    const width = image.width * scale, height = image.height * scale;
                    context.drawImage(image, -width / 2, -height / 2, width, height);
                    context.restore();
                }
                if (appearance.text) {
                    context.fillStyle = appearance.ink;
                    context.font = "bold 52px sans-serif";
                    context.textAlign = "center";
                    context.textBaseline = "middle";
                    context.fillText(appearance.text, 128, 128, 230);
                }
                texture.needsUpdate = true;
                mesh.visible = true;
                needsRender = true;
            };
            if (appearance.artwork) {
                const image = new Image();
                image.onload = () => draw(image);
                image.onerror = () => draw();
                image.src = appearance.artwork;
            } else draw();
        }

        const lightMeshes = [lightSpill, edgeSpill, keyLightLeak].filter(Boolean);
        const defaultLightColors = new Map(lightMeshes.map(mesh => [mesh, mesh.instanceColor?.array.slice()]));
        const emissiveColors = new Map([...glowing.keys()].map(material => [material, material.emissive?.clone()]));
        const effectColor = new Color();
        let lightingOptions;
        let lastLightFrame = 0;
        const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

        function paintLighting(now) {
            if (!lightingOptions) return;
            const { color, effect, brightness, speed, direction } = lightingOptions;
            const clock = reduceMotion.matches ? 0 : now * speed / 25000;
            const active = effect === "Reactive" && [...keys.values()].some(key => key.held || now < key.tapUntil);
            const level = brightness / 100 * (effect === "Breathing" ? .52 + .48 * Math.sin(clock)
                : effect === "Reactive" ? (active ? 1 : .18) : 1);
            effectColor.set(color);
            for (const [material, intensity] of glowing) {
                material.emissive?.copy(effectColor);
                material.emissiveIntensity = effect === "Off" ? 0 : Math.max(intensity, .85) * level;
            }
            const tint = new Color();
            const position = new Vector3();
            const matrix = new Matrix4();
            for (const mesh of lightMeshes) {
                mesh.visible = effect !== "Off" && level > 0;
                if (!mesh.visible) continue;
                for (let index = 0; index < mesh.count; index++) {
                    mesh.getMatrixAt(index, matrix);
                    position.setFromMatrixPosition(matrix).sub(center);
                    const offset = direction === 0 ? position.z : position.x * direction;
                    tint.copy(effectColor);
                    if (effect === "Gradient" || effect === "Wave") {
                        tint.offsetHSL(offset / span * .72 + (effect === "Wave" ? clock * .12 : 0), 0, 0);
                    }
                    mesh.setColorAt(index, tint.multiplyScalar(level));
                }
                mesh.instanceColor.needsUpdate = true;
            }
            needsRender = true;
        }

        function setLightingOptions(next) {
            lightingOptions = next;
            if (next) {
                paintLighting(performance.now());
                return;
            }
            for (const [mesh, colors] of defaultLightColors) {
                if (!colors) continue;
                mesh.instanceColor.array.set(colors);
                mesh.instanceColor.needsUpdate = true;
                mesh.visible = true;
            }
            for (const [material, intensity] of glowing) {
                if (emissiveColors.get(material)) material.emissive.copy(emissiveColors.get(material));
                material.emissiveIntensity = Math.max(intensity, .85);
            }
            needsRender = true;
        }

        const accent = new Color("#baff8a");
        let last = performance.now();
        renderer.setAnimationLoop(now => {
            const delta = Math.min((now - last) / 1000, .08);
            last = now;
            const depth = profiles[options.getFeel()]?.depth ?? .0027;
            for (const key of keys.values()) {
                if (!key.cap) continue;
                const down = key.held || now < key.tapUntil;
                if (Math.abs(key.amount - Number(down)) < .001) continue;
                key.amount = MathUtils.damp(key.amount, Number(down), down ? 38 : 21, delta);
                for (const { obj, y, scale } of key.pieces) obj.position.y = y - key.amount * depth / scale;
                if (key.feedbackMaterial) {
                    key.feedbackMaterial.emissive?.copy(accent);
                    key.feedbackMaterial.emissiveIntensity = key.amount * .7;
                }
                needsRender = true;
            }
            if (lightingOptions && ["Wave", "Breathing", "Reactive"].includes(lightingOptions.effect) && now - lastLightFrame >= 42) {
                lastLightFrame = now;
                paintLighting(now);
            }
            controls.update();
            if (needsRender) {
                renderer.render(scene, camera);
                needsRender = false;
            }
        });
        options.onReady({
            canType: caps.length > 0,
            canLight: lightSpill !== null || edgeSpill !== null,
            setView,
            setCapture,
            setAppearance,
            setLightingOptions,
            previewSound: () => { void enableSound().then(playSwitch).catch(() => {}); },
        });
    } catch (error) {
        dispose();
        if (signal.aborted) return;
        console.error("Keyboard 3D preview:", error);
        options.onError(renderer
            ? "3D 모델을 불러오지 못했어요. 미리보기 사진을 표시합니다."
            : "이 브라우저에서 WebGL 3D 화면을 시작하지 못했어요. 미리보기 사진을 표시합니다.");
    }
}
