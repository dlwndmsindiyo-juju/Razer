import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";

const mouseColors = { black: 0x24262b, white: 0xe4e4e1, quartz: 0xeaa6b8 };
const padSizes = { M: [360, 275], L: [450, 400], XXL: [940, 410] };

function roundedOutline(width, length, radius) {
    const x = width / 2;
    const z = length / 2;
    const outline = new THREE.Shape();
    outline.moveTo(-x + radius, -z);
    outline.lineTo(x - radius, -z);
    outline.quadraticCurveTo(x, -z, x, -z + radius);
    outline.lineTo(x, z - radius);
    outline.quadraticCurveTo(x, z, x - radius, z);
    outline.lineTo(-x + radius, z);
    outline.quadraticCurveTo(-x, z, -x, z - radius);
    outline.lineTo(-x, -z + radius);
    outline.quadraticCurveTo(-x, -z, -x + radius, -z);
    return outline;
}

function padModel(size, material) {
    const [width, length] = padSizes[size] ?? padSizes.M;
    const outline = roundedOutline(width, length, 8);
    const rubber = new THREE.MeshStandardMaterial({ color: 0x252821, roughness: 0.95 });
    const base = new THREE.ExtrudeGeometry(outline, { depth: 3, bevelEnabled: false });
    base.rotateX(-Math.PI / 2);
    const top = new THREE.ShapeGeometry(outline);
    const uv = top.attributes.uv;
    for (let index = 0; index < uv.count; index += 1) {
        uv.setXY(index, uv.getX(index) / width + 0.5, uv.getY(index) / length + 0.5);
    }
    top.rotateX(-Math.PI / 2);
    const surface = new THREE.Mesh(top, material);
    // 윗면을 고무 바닥 윗면에서 조금 띄움 (멀리서 보면 깊이 정밀도가 모자라 바닥이 비쳐 보이던 문제)
    surface.position.y = 3.3;
    const model = new THREE.Group();
    model.add(new THREE.Mesh(base, rubber), surface);
    return model;
}

// Profiles are [length position, left half width, right half width, shell edge, crown] in mm.
const orochiProfile = [
    [-53.8, 1, 1, 14, 21], [-52, 16, 17, 13, 23], [-47, 24, 25, 12, 25],
    [-37, 27, 28, 11.5, 27], [-22, 27, 29, 11, 31], [-7, 28, 30, 11, 36],
    [10, 30, 30, 11, 38], [26, 28, 28, 11, 35], [39, 23, 23, 10, 28],
    [48, 15, 15, 9, 19], [52.5, 7, 7, 8, 11], [53.8, 0.2, 0.2, 7, 7],
];

function orochiSection(z) {
    const index = orochiProfile.findIndex((point) => point[0] >= z);
    if (index <= 0) return orochiProfile[index === 0 ? 0 : orochiProfile.length - 1];
    const a = orochiProfile[index - 1];
    const b = orochiProfile[index];
    const previous = orochiProfile[index - 2] ?? a;
    const next = orochiProfile[index + 1] ?? b;
    const span = b[0] - a[0];
    const t = (z - a[0]) / span;
    const smooth = t * t * (3 - 2 * t);
    return a.map((value, i) => {
        const entering = (b[i] - previous[i]) / (b[0] - previous[0]);
        const leaving = (next[i] - a[i]) / (next[0] - a[0]);
        return THREE.MathUtils.lerp(value, b[i], smooth) + span * t * (1 - t) * ((1 - t) * entering - t * leaving);
    });
}

function orochiHeight(section, x) {
    const [, left, right, edge, crown] = section;
    const ratio = x / (x < 0 ? left : right);
    return edge + (crown - edge) * Math.max(0, 1 - ratio * ratio) ** 0.62;
}

function orochiSurface(sample, columns, rows) {
    const geometry = new THREE.PlaneGeometry(1, 1, columns, rows);
    const points = geometry.attributes.position;
    for (let row = 0; row <= rows; row += 1) {
        for (let col = 0; col <= columns; col += 1) {
            points.setXYZ(row * (columns + 1) + col, ...sample(col / columns, row / rows));
        }
    }
    geometry.computeVertexNormals();
    return geometry;
}

function mouseModel(bodyColor, shell, shellOnly, redraw) {
    const model = new THREE.Group();
    const polymer = (color, roughness = 0.7) => new THREE.MeshStandardMaterial({ color, roughness, side: THREE.DoubleSide });
    const dark = polymer(0x141519, 0.67);
    const trim = polymer(0x27292c, 0.53);
    const rubber = polymer(0x111214, 0.92);
    const body = polymer(bodyColor);

    const add = (geometry, material, x = 0, y = 0, z = 0) => {
        const mesh = new THREE.Mesh(geometry, material);
        mesh.position.set(x, y, z);
        model.add(mesh);
        return mesh;
    };

    const hinge = 1;
    const surfaceColumns = 38;
    const setShellUv = (geometry) => {
        const uv = geometry.attributes.uv;
        const points = geometry.attributes.position;
        for (let i = 0; i < uv.count; i += 1) uv.setXY(i, points.getX(i) / 60 + 0.5, 0.5 - points.getZ(i) / 108);
        return geometry;
    };

    for (const side of [-1, 1]) {
        const shellPoint = (u, v) => {
            const z = THREE.MathUtils.lerp(-53.8, hinge, v);
            const section = orochiSection(z);
            const width = section[side === -1 ? 1 : 2];
            const opening = z < -16 ? 4.6 : 4.6 * (1 - THREE.MathUtils.smoothstep(z, -16, -8));
            const seam = z < 1 ? 0.25 * (1 - THREE.MathUtils.smoothstep(z, -5, 1)) : 0;
            const gap = Math.min(width, Math.max(opening, seam));
            const x = side * THREE.MathUtils.lerp(gap, width, u);
            return [x, orochiHeight(section, x), z];
        };
        const surface = orochiSurface((u, v) => shellPoint(side === -1 ? 1 - u : u, v), surfaceColumns, 64);
        const innerEdge = orochiSurface((u, v) => {
            const [x, y, z] = shellPoint(0, v);
            return [x, y - u * 0.85 * (1 - v), z];
        }, 1, 64);
        const button = add(setShellUv(surface), shell);
        button.name = side === -1 ? "left-click" : "right-click";
        const points = surface.attributes.position;
        const rest = points.clone();
        const columns = surfaceColumns + 1;
        const rows = points.count / columns;
        button.userData.setPress = (depth) => {
            for (let row = 1; row < rows - 1; row += 1) {
                const lengthWeight = Math.sin(Math.PI * row / (rows - 1)) ** 2;
                for (let col = 1; col < columns - 1; col += 1) {
                    const index = row * columns + col;
                    const widthWeight = Math.sin(Math.PI * col / (columns - 1)) ** 2;
                    points.setY(index, rest.getY(index) - depth * lengthWeight * widthWeight);
                }
            }
            points.needsUpdate = true;
            surface.computeVertexNormals();
        };
        add(setShellUv(innerEdge), shell);
    }

    const grip = orochiSurface((u, v) => {
        const z = THREE.MathUtils.lerp(hinge, 53.8, v);
        const section = orochiSection(z);
        const offset = 2 * u - 1;
        const x = offset * section[offset < 0 ? 1 : 2];
        return [x, orochiHeight(section, x), z];
    }, surfaceColumns * 2, 64);
    add(setShellUv(grip), shell);

    if (!shellOnly) {
        for (const side of [-1, 1]) {
            add(orochiSurface((u, v) => {
                const z = THREE.MathUtils.lerp(-53.8, 53.8, v);
                const section = orochiSection(z);
                const width = section[side === -1 ? 1 : 2];
                return [side * width * (0.92 + 0.08 * Math.sin(u * Math.PI / 2)), THREE.MathUtils.lerp(2, section[3] - 0.4, u), z];
            }, 12, 128), body);
        }
        add(orochiSurface((u, v) => {
            const z = THREE.MathUtils.lerp(-53.8, 53.8, v);
            const [, left, right] = orochiSection(z);
            return [THREE.MathUtils.lerp(-left, right, u) * 0.92, 2, z];
        }, 1, 128), dark);

        // Recessed center controls sit below the upper shell.
        add(orochiSurface((u, v) => {
            const z = THREE.MathUtils.lerp(-53.8, -8.5, v);
            const section = orochiSection(z);
            const halfWidth = Math.min(section[1], 4.7 * (1 - THREE.MathUtils.smoothstep(z, -16, -8)));
            return [THREE.MathUtils.lerp(-halfWidth, halfWidth, u), section[4] - 2.1, z];
        }, 12, 54), dark);
        const wheelAssembly = new THREE.Group();
        wheelAssembly.name = "wheel";
        wheelAssembly.position.set(0, 22.2, -35.7);
        model.add(wheelAssembly);
        const wheel = new THREE.Mesh(new THREE.CylinderGeometry(6.35, 6.35, 6, 48), rubber);
        wheelAssembly.add(wheel);
        wheel.rotation.z = Math.PI / 2;
        for (let index = 0; index < 32; index += 1) {
            const angle = index * Math.PI * 2 / 32;
            const tread = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.47, 0.72), trim);
            tread.position.set(0, 6.36 * Math.cos(angle), 6.36 * Math.sin(angle));
            tread.rotation.x = angle;
            wheelAssembly.add(tread);
        }
        const dpiButton = add(new THREE.CapsuleGeometry(2.1, 2.4, 6, 16), trim, 0, orochiSection(-22)[4] - 2.1, -22);
        dpiButton.rotation.x = Math.PI / 2 - 0.27;
        dpiButton.scale.z = 0.35;
        add(new THREE.BoxGeometry(1.1, 0.5, 1), polymer(0x4d8860), 0, orochiSection(-17)[4] - 1.8, -17);
        for (const [index, z] of [-15, -4].entries()) {
            const section = orochiSection(z);
            const button = add(new THREE.CapsuleGeometry(1.35, 6.4, 6, 12), trim, -section[1] + 0.18, 10.7, z);
            button.rotation.x = Math.PI / 2;
            button.name = index === 0 ? "back" : "forward";
        }
    }

    const mark = new THREE.TextureLoader().load("/icons/logo.svg", (map) => {
        const canvas = document.createElement("canvas");
        canvas.width = 160;
        canvas.height = 160;
        const context = canvas.getContext("2d");
        if (!context || !map.image) return;
        context.drawImage(map.image, 0, 0, 160, 160);
        context.globalCompositeOperation = "source-in";
        context.fillStyle = bodyColor === mouseColors.black ? "#53565a" : "#858287";
        context.fillRect(0, 0, 160, 160);
        map.image = canvas;
        map.needsUpdate = true;
        redraw();
    });
    mark.colorSpace = THREE.SRGBColorSpace;
    const emblem = new THREE.MeshStandardMaterial({ map: mark, transparent: true, alphaTest: 0.12, roughness: 0.8 });
    add(orochiSurface((u, v) => {
        const x = (u - 0.5) * 15;
        const z = 21 + 15 * v;
        return [x, orochiHeight(orochiSection(z), x) + 0.13, z];
    }, 12, 12), emblem);
    return model;
}

function compositeArtwork(image, baseColor, finish, sticker, stickerImage, lettering) {
    const canvas = document.createElement("canvas");
    const scale = image ? Math.min(1, 2048 / Math.max(image.width, image.height)) : 1;
    canvas.width = image ? Math.round(image.width * scale) : 512;
    canvas.height = image ? Math.round(image.height * scale) : 1024;
    const context = canvas.getContext("2d");
    if (!context) return image;
    const [start, end] = finish ?? [];
    let fill = start ?? "#" + baseColor.toString(16).padStart(6, "0");
    if (end) {
        const gradient = context.createLinearGradient(0, 0, 0, canvas.height);
        gradient.addColorStop(0, start);
        gradient.addColorStop(1, end);
        fill = gradient;
    }
    context.fillStyle = fill;
    context.fillRect(0, 0, canvas.width, canvas.height);
    if (image) {
        context.globalCompositeOperation = finish ? "multiply" : "source-over";
        context.drawImage(image, 0, 0, canvas.width, canvas.height);
        context.globalCompositeOperation = "source-over";
    }
    if (sticker && stickerImage) {
        const width = canvas.width * sticker.scale;
        const height = width * stickerImage.height / stickerImage.width;
        context.save();
        context.translate(canvas.width * sticker.x, canvas.height * sticker.y);
        context.rotate(sticker.rotation * Math.PI / 180);
        context.drawImage(stickerImage, -width / 2, -height / 2, width, height);
        context.restore();
    }
    if (lettering?.text.trim()) {
        context.save();
        context.translate(canvas.width * lettering.x, canvas.height * lettering.y);
        context.rotate(lettering.rotation * Math.PI / 180);
        const fontSize = Math.round(canvas.width * lettering.scale * 0.34);
        context.font = `700 ${fontSize}px sans-serif`;
        context.textAlign = "center";
        context.textBaseline = "middle";
        context.fillStyle = lettering.color;
        if (lettering.outline) {
            context.strokeStyle = lettering.outline;
            context.lineWidth = Math.max(2, fontSize * 0.12);
            context.lineJoin = "round";
            context.strokeText(lettering.text.trim(), 0, 0, canvas.width * 0.84);
        }
        context.fillText(lettering.text.trim(), 0, 0, canvas.width * 0.84);
        context.restore();
    }
    return canvas;
}

const artworkImages = new Map();

function loadArtwork(url) {
    const cached = artworkImages.get(url);
    artworkImages.delete(url);
    const request = cached ?? new Promise((resolve, reject) => {
        const image = new Image();
        image.crossOrigin = "anonymous";
        image.fetchPriority = "high";
        const timeout = window.setTimeout(() => {
            image.removeAttribute("src");
            reject(new Error("Artwork request timed out"));
        }, 15000);
        image.onload = () => {
            window.clearTimeout(timeout);
            resolve(image);
        };
        image.onerror = () => {
            window.clearTimeout(timeout);
            reject(new Error("Artwork could not be loaded"));
        };
        image.src = url;
    }).catch((error) => {
        if (artworkImages.get(url) === request) artworkImages.delete(url);
        throw error;
    });
    artworkImages.set(url, request);
    if (artworkImages.size > 8) artworkImages.delete(artworkImages.keys().next().value);
    return request;
}

export function mountCustomStudio(host, options) {
    const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    const canvas = renderer.domElement;
    canvas.setAttribute("aria-hidden", "true");
    host.appendChild(canvas);
    const scene = new THREE.Scene();
    // near 0.01 → 0.05: 멀리서 볼 때 깊이 정밀도 확보 (패드 윗면 · 바닥이 겹쳐 깨지던 문제)
    const camera = new THREE.PerspectiveCamera(38, 1, 0.05, 50);
    const orbit = new OrbitControls(camera, canvas);
    orbit.enablePan = false;
    orbit.minDistance = 0.65;
    orbit.maxDistance = 12;
    scene.add(new THREE.HemisphereLight(0xffffff, 0x85819a, 1.6));
    for (const [x, y, z, intensity] of [[-3, 6, 3, 2.3], [4, 3, -3, 1.1]]) {
        const light = new THREE.DirectionalLight(0xffffff, intensity);
        light.position.set(x, y, z);
        scene.add(light);
    }
    const isMouse = options.kind === "mouse";
    const surface = new THREE.MeshStandardMaterial({
        color: isMouse ? mouseColors[options.color] : 0x242527,
        roughness: isMouse ? 0.68 : 0.92,
        side: isMouse ? THREE.DoubleSide : THREE.FrontSide,
        // 패드 윗면이 항상 고무 바닥보다 앞에 그려지게
        polygonOffset: !isMouse,
        polygonOffsetFactor: -2,
        polygonOffsetUnits: -2,
    });
    const model = isMouse
        ? mouseModel(mouseColors[options.color], surface, options.shellOnly, () => draw())
        : padModel(options.size, surface);
    const bounds = new THREE.Box3().setFromObject(model);
    const extent = bounds.getSize(new THREE.Vector3());
    model.position.sub(bounds.getCenter(new THREE.Vector3()));
    const pivot = new THREE.Group();
    pivot.add(model);
    pivot.scale.setScalar(2 / Math.max(extent.x, extent.z));
    scene.add(pivot);
    let view = 0;
    let disposed = false;
    let textureRequest = 0;
    const draw = () => { if (!disposed) renderer.render(scene, camera); };
    const setTexture = async (url, design, notify, finish, sticker, lettering) => {
        const current = ++textureRequest;
        const base = isMouse ? mouseColors[design] ?? mouseColors.black : 0x242527;
        if (!url && !finish && !sticker && !lettering?.text.trim()) {
            surface.map?.dispose();
            surface.map = null;
            surface.color.setHex(base);
            surface.needsUpdate = true;
            draw();
            return;
        }
        try {
            const [artworkResult, stickerResult] = await Promise.allSettled([
                url ? loadArtwork(url) : undefined,
                sticker ? loadArtwork(sticker.src) : undefined,
            ]);
            if (disposed || current !== textureRequest) return;
            const image = artworkResult.status === "fulfilled" ? artworkResult.value : undefined;
            const stickerImage = stickerResult.status === "fulfilled" ? stickerResult.value : undefined;
            const texture = new THREE.CanvasTexture(compositeArtwork(image, base, finish, sticker, stickerImage, lettering));
            texture.colorSpace = THREE.SRGBColorSpace;
            texture.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
            surface.map?.dispose();
            surface.map = texture;
            surface.color.setHex(0xffffff);
            surface.needsUpdate = true;
            draw();
            notify(artworkResult.status === "rejected" || stickerResult.status === "rejected" ? "error" : "ready");
        } catch {
            if (!disposed && current === textureRequest) notify("error");
        }
    };
    const setView = (index) => {
        view = index;
        const initialDirection = options.kind === "mouse" ? [-0.23, 0.9, -0.68] : [0.5, 0.82, 0.84];
        const direction = [initialDirection, [0, 1, 0.001], [-1, 0.32, 0.22]][view];
        if (!direction) return;
        const distance = 4.2 / Math.min(1, camera.aspect);
        camera.position.set(...direction).normalize().multiplyScalar(distance);
        orbit.update();
        draw();
    };
    const resize = () => {
        const width = Math.max(host.clientWidth, 1);
        const height = Math.max(host.clientHeight, 1);
        camera.aspect = width / height;
        camera.updateProjectionMatrix();
        renderer.setSize(width, height, false);
        setView(view);
    };
    const observer = new ResizeObserver(resize);
    const clickTimers = new Map();
    const testMouseInput = (part, scroll = 0) => {
        const control = model.getObjectByName(part);
        if (!control) return;
        if (scroll) {
            control.rotation.x += scroll * Math.PI / 11;
            draw();
            return;
        }
        const previous = clickTimers.get(control);
        const rest = previous?.rest ?? control.position.y;
        clearTimeout(previous?.timer);
        const setPress = control.userData.setPress;
        if (setPress) setPress(2);
        else control.position.y = rest - 0.65;
        draw();
        const timer = window.setTimeout(() => {
            if (setPress) setPress(0);
            else control.position.y = rest;
            clickTimers.delete(control);
            draw();
        }, setPress ? 200 : 110);
        clickTimers.set(control, { timer, rest });
    };
    orbit.addEventListener("change", draw);
    observer.observe(host);
    resize();
    return {
        setView,
        setTexture,
        testMouseInput,
        dispose() {
            disposed = true;
            for (const { timer } of clickTimers.values()) clearTimeout(timer);
            observer.disconnect();
            orbit.dispose();
            model.traverse((object) => {
                object.geometry?.dispose();
                for (const material of [object.material].flat()) {
                    material?.map?.dispose();
                    material?.dispose();
                }
            });
            renderer.dispose();
            canvas.remove();
        },
    };
}
