import { Box3, CanvasTexture, Mesh, MeshStandardMaterial, PlaneGeometry, SRGBColorSpace } from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";

const rows = [
    [["Esc", "esc"], ["F1", "↑1", "F1"], ["F2", "↑2", "F2"], ["F3", "↑3", "F3"],
        ["F4", "▣", "F4"], ["F5", "◀◀", "F5"], ["F6", "▶Ⅱ", "F6"], ["F7", "▶▶", "F7"],
        ["F8", "☼", "F8"], ["F9", "☼", "F9"], ["F10", "≋", "F10"], ["F11", "≋", "F11"],
        ["F12", "prt sc", "F12"], ["Ins", "ins"], ["Del", "del"], ["Lock", "▣"]],
    [["`", "~", "`"], ["1", "1", "!"], ["2", "2", "@"], ["3", "3", "#"], ["4", "4", "$"],
        ["5", "5", "%"], ["6", "6", "^"], ["7", "7", "&"], ["8", "8", "*"], ["9", "9", "("],
        ["0", "0", ")"], ["-", "-", "_"], ["=", "=", "+"], ["Backspace", "←", "", 1.5], ["PgUp", "pg up", "◀◀"]],
    [["Tab", "tab", "", 1.5], ...[..."QWERTYUIOP"].map(key => [key, key]),
        ["[", "[", "{"], ["]", "]", "}"], ["\\", "\\", "|", 1.5], ["PgDn", "pg dn", "▶Ⅱ"]],
    [["Caps", "caps", "", 1.75], ...[..."ASDFGHJKL"].map(key => [key, key]),
        [";", ";", ":"], ["'", "'", "\""], ["Enter", "enter", "", 2.25], ["Home", "home", "▶▶"]],
    [["Shift", "shift", "", 2.25], ...[..."ZXCVBNM"].map(key => [key, key]),
        [",", ",", "<"], [".", ".", ">"], ["/", "/", "?"], ["Shift", "shift", "", 1.75], ["↑", "↑"], ["End", "end", "⌫"]],
    [["Ctrl", "ctrl"], ["Fn", "fn", "◎"], ["Win", "⊞", "option"], ["Alt", "alt", "cmd"], ["Space", "", "", 4.5],
        ["Alt", "alt", "cmd"], ["Win", "⊞", "option"], ["Fn", "fn", "◎"], ["Ctrl", "ctrl"], ["←", "←"], ["↓", "↓"], ["→", "→"]],
];

export function rebuildJoroKeys(model, color, resources) {
    const housing = model.getObjectByName("Housing");
    if (!housing) return;
    const bounds = new Box3().setFromObject(housing);
    const obsolete = [];
    model.traverse(node => {
        if (["keycap", "rgb_diffuser"].includes(node.userData.part) || node.name === "Switch plate") {
            obsolete.push(node);
        }
        if (node.name.startsWith("Refined | ")) {
            node.position.x += housing.position.x;
            node.position.z = node.position.z * housing.scale.z + housing.position.z;
            node.scale.z *= housing.scale.z;
        }
    });
    obsolete.forEach(node => node.removeFromParent());

    const capMaterial = new MeshStandardMaterial({ color: "#202329", roughness: .71 });
    resources.add(capMaterial);
    const dimensions = {
        left: bounds.min.x + .0045,
        top: bounds.min.z + .004,
        width: bounds.max.x - bounds.min.x - .009,
        depth: bounds.max.z - bounds.min.z - .008,
    };
    const heights = [.55, 1, 1, 1, 1, 1];
    const totalHeight = heights.reduce((sum, height) => sum + height, 0);
    let z = dimensions.top;
    let slot = 0;
    rows.forEach((row, index) => {
        const rowDepth = dimensions.depth * heights[index] / totalHeight;
        const units = row.reduce((sum, [, , , width = 1]) => sum + width, 0);
        let x = dimensions.left;
        for (const [label, primary, secondary, unitsWide = 1] of row) {
            const pitch = unitsWide / units * dimensions.width;
            const width = pitch - .0018;
            const depth = rowDepth - .0018;
            const height = .0023;
            const cap = new Mesh(new RoundedBoxGeometry(width, height, depth, 2, .001), capMaterial);
            cap.name = "Joro key " + label;
            cap.position.set(x + pitch / 2, bounds.max.y + height / 2 + .00065, z + rowDepth / 2);
            cap.userData = { part: "keycap", key_slot: String(slot++), key_label: label };
            model.add(cap);
            if (primary) {
                const printWidth = Math.min(width * .92, depth * 1.65);
                const printDepth = depth * .83;
                const canvas = document.createElement("canvas");
                canvas.height = 128;
                canvas.width = Math.round(canvas.height * printWidth / printDepth);
                const ctx = canvas.getContext("2d");
                const center = canvas.width / 2;
                ctx.textAlign = "center";
                ctx.textBaseline = "middle";
                ctx.fillStyle = "#fff";
                ctx.font = "600 43px Arial, sans-serif";
                ctx.fillText(primary, center, secondary ? 41 : 64, canvas.width * .87);
                if (secondary) {
                    ctx.fillStyle = "#888";
                    ctx.font = "500 29px Arial, sans-serif";
                    ctx.fillText(secondary, center, 95, canvas.width * .84);
                }
                const map = new CanvasTexture(canvas);
                map.colorSpace = SRGBColorSpace;
                const ink = new MeshStandardMaterial({
                    name: "Legend | Joro", map, emissiveMap: map, emissive: color,
                    color: "#a8adb1", transparent: true, depthWrite: false, roughness: 1,
                });
                const geometry = new PlaneGeometry(printWidth, printDepth);
                const legend = new Mesh(geometry, ink);
                legend.rotation.x = -Math.PI / 2;
                legend.position.y = height / 2 + .00015;
                cap.add(legend);
                [map, ink, geometry].forEach(resource => resources.add(resource));
            }
            resources.add(cap.geometry);
            x += pitch;
        }
        z += rowDepth;
    });
}
