import * as THREE from 'three';

function makeCanvasTexture(sizeW, sizeH, drawFn, repeatX = 1, repeatY = 1, isColor = true) {
    const canvas = document.createElement('canvas');
    canvas.width = sizeW;
    canvas.height = sizeH;
    const ctx = canvas.getContext('2d');
    drawFn(ctx, sizeW, sizeH);
    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
    if (isColor) tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 8;
    return tex;
}

function hash2(i, salt = 0) {
    const x = Math.sin(i * 127.1 + salt * 311.7) * 43758.5453;
    return x - Math.floor(x);
}

export function createTextures() {
    // 1. Sculpted Green Hill Checkerboard Terracotta Stone (512x512)
    const checkerSoil = makeCanvasTexture(512, 512, (ctx, s) => {
        const tiles = 4;
        const step = s / tiles;
        for (let y = 0; y < tiles; y++) {
            for (let x = 0; x < tiles; x++) {
                const light = (x + y) % 2 === 0;
                const ox = x * step;
                const oy = y * step;
                const g = ctx.createLinearGradient(ox, oy, ox + step, oy + step);
                if (light) {
                    g.addColorStop(0, '#E38A35');
                    g.addColorStop(1, '#BE5E18');
                } else {
                    g.addColorStop(0, '#964416');
                    g.addColorStop(1, '#6F2B0A');
                }
                ctx.fillStyle = g;
                ctx.fillRect(ox, oy, step, step);

                for (let p = 0; p < 70; p++) {
                    const idx = (y * tiles + x) * 75 + p;
                    const px = ox + 8 + hash2(idx, 1) * (step - 16);
                    const py = oy + 8 + hash2(idx, 2) * (step - 16);
                    const r = 1.5 + hash2(idx, 3) * 3.8;
                    ctx.fillStyle = p % 2 === 0 ? 'rgba(255, 224, 178, 0.13)' : 'rgba(48, 18, 4, 0.16)';
                    ctx.fillRect(px, py, r, r);
                }

                // Chiseled sunlit top-left bevel
                ctx.fillStyle = light ? '#F8BA68' : '#BC6028';
                ctx.fillRect(ox + 2, oy + 2, step - 4, 8);
                ctx.fillRect(ox + 2, oy + 2, 8, step - 4);

                // Deep shadow bottom-right bevel + mortar groove
                ctx.fillStyle = light ? '#964510' : '#4C1B06';
                ctx.fillRect(ox + 2, oy + step - 10, step - 4, 8);
                ctx.fillRect(ox + step - 10, oy + 2, 8, step - 4);

                ctx.strokeStyle = 'rgba(36, 12, 3, 0.62)';
                ctx.lineWidth = 3.5;
                ctx.strokeRect(ox + 1.5, oy + 1.5, step - 3, step - 3);
            }
        }
    }, 1, 1, true);

    // 1B. Matching Stone & Grass Bump Relief Map for tactile 3D surface shading
    const grassBump = makeCanvasTexture(256, 256, (ctx, s) => {
        ctx.fillStyle = '#808080';
        ctx.fillRect(0, 0, s, s);
        for (let i = 0; i < 650; i++) {
            const x = hash2(i, 61) * s;
            const y = hash2(i, 62) * s;
            const r = 2 + hash2(i, 63) * 8;
            const v = 90 + Math.floor(hash2(i, 64) * 85);
            ctx.fillStyle = `rgba(${v},${v},${v},0.32)`;
            ctx.beginPath();
            ctx.arc(x, y, r, 0, Math.PI * 2);
            ctx.fill();
        }
    }, 14, 14, false);

    // 2. Lush Painterly Sonic Frontiers / Breath of the Wild Meadow Grass (512x512)
    const greenGrass = makeCanvasTexture(512, 512, (ctx, s) => {
        ctx.fillStyle = '#2CAD39';
        ctx.fillRect(0, 0, s, s);

        for (let i = 0; i < 75; i++) {
            const cx = hash2(i, 11) * s;
            const cy = hash2(i, 12) * s;
            const rad = 34 + hash2(i, 13) * 68;
            const bright = i % 2 === 0;
            const col0 = bright ? 'rgba(126, 232, 82, 0.24)' : 'rgba(18, 124, 38, 0.24)';
            const col1 = bright ? 'rgba(126, 232, 82, 0.0)' : 'rgba(18, 124, 38, 0.0)';
            for (const dx of [-s, 0, s]) {
                for (const dy of [-s, 0, s]) {
                    const grad = ctx.createRadialGradient(cx + dx, cy + dy, 2, cx + dx, cy + dy, rad);
                    grad.addColorStop(0, col0);
                    grad.addColorStop(1, col1);
                    ctx.fillStyle = grad;
                    ctx.beginPath();
                    ctx.arc(cx + dx, cy + dy, rad, 0, Math.PI * 2);
                    ctx.fill();
                }
            }
        }

        // Delicate organic sunlit blades & tiny meadow clover detail
        for (let i = 0; i < 1100; i++) {
            const x = hash2(i, 21) * s;
            const y = hash2(i, 22) * s;
            const len = 5 + hash2(i, 23) * 8;
            const lean = (hash2(i, 24) - 0.5) * 4;
            ctx.strokeStyle =
                i % 3 === 0 ? 'rgba(164, 248, 108, 0.28)' :
                i % 3 === 1 ? 'rgba(16, 110, 32, 0.28)' :
                              'rgba(74, 204, 70, 0.26)';
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.moveTo(x, y);
            ctx.lineTo(x + lean, y - len);
            ctx.stroke();
        }
    }, 1, 1, true);

    // 3. Chao Garden Soft Sunlit Meadow Grass (512x512)
    const chaoGrass = makeCanvasTexture(512, 512, (ctx, s) => {
        ctx.fillStyle = '#5AD45A';
        ctx.fillRect(0, 0, s, s);
        for (let i = 0; i < 48; i++) {
            const cx = hash2(i, 31) * s;
            const cy = hash2(i, 32) * s;
            const rad = 32 + hash2(i, 33) * 58;
            const col0 = i % 2 === 0 ? 'rgba(154, 246, 126, 0.24)' : 'rgba(56, 174, 62, 0.18)';
            const grad = ctx.createRadialGradient(cx, cy, 2, cx, cy, rad);
            grad.addColorStop(0, col0);
            grad.addColorStop(1, 'rgba(90, 212, 90, 0)');
            ctx.fillStyle = grad;
            ctx.beginPath();
            ctx.arc(cx, cy, rad, 0, Math.PI * 2);
            ctx.fill();
        }
    }, 10, 10, true);

    // 4. Glowing Speed Dash Panel
    const dashPanel = makeCanvasTexture(256, 256, (ctx, s) => {
        ctx.fillStyle = '#182234';
        ctx.fillRect(0, 0, s, s);
        ctx.fillStyle = '#FACC15';
        ctx.fillRect(0, 0, 20, s);
        ctx.fillRect(s - 20, 0, 20, s);
        for (let i = 0; i < 3; i++) {
            const y = 26 + i * 76;
            ctx.fillStyle = i === 1 ? '#FEF08A' : '#EF4444';
            ctx.beginPath();
            ctx.moveTo(32, y + 48);
            ctx.lineTo(s / 2, y);
            ctx.lineTo(s - 32, y + 48);
            ctx.lineTo(s - 32, y + 66);
            ctx.lineTo(s / 2, y + 20);
            ctx.lineTo(32, y + 66);
            ctx.closePath();
            ctx.fill();
        }
    }, 1, 1, true);

    // 5. Shimmering Tropical Turquoise Ocean Caustics (512x512)
    const water = makeCanvasTexture(512, 512, (ctx, s) => {
        const g = ctx.createLinearGradient(0, 0, s, s);
        g.addColorStop(0, '#099AC8');
        g.addColorStop(0.5, '#18BAE0');
        g.addColorStop(1, '#099AC8');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, s, s);
        for (let i = 0; i < 48; i++) {
            const cx = hash2(i, 41) * s;
            const cy = hash2(i, 42) * s;
            const rx = 26 + hash2(i, 43) * 44;
            const ry = 10 + hash2(i, 44) * 18;
            const rot = hash2(i, 45) * Math.PI;
            ctx.strokeStyle = i % 3 === 0 ? 'rgba(235, 254, 255, 0.36)' : 'rgba(155, 242, 255, 0.22)';
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.ellipse(cx, cy, rx, ry, rot, 0, Math.PI * 2);
            ctx.stroke();
        }
    }, 22, 22, true);

    // 6. Layered Tropical Palm Bark (256x256)
    const palmBark = makeCanvasTexture(256, 256, (ctx, s) => {
        ctx.fillStyle = '#8A481B';
        ctx.fillRect(0, 0, s, s);
        for (let y = 0; y < s; y += 20) {
            const g = ctx.createLinearGradient(0, y, 0, y + 20);
            g.addColorStop(0, '#C87F40');
            g.addColorStop(0.35, '#965020');
            g.addColorStop(0.82, '#642F0D');
            g.addColorStop(1, '#4B2007');
            ctx.fillStyle = g;
            ctx.fillRect(0, y, s, 20);
        }
        for (let i = 0; i < 120; i++) {
            const x = hash2(i, 51) * s;
            const y = hash2(i, 52) * s;
            ctx.fillStyle = i % 2 === 0 ? 'rgba(245, 195, 130, 0.16)' : 'rgba(42, 16, 4, 0.22)';
            ctx.fillRect(x, y, 2, 14);
        }
    }, 1, 5, true);

    // 7. REALISTIC ALPHA-MASKED FEATHERED PALM FROND TEXTURE (256x512, individual serrated leaflets!)
    const palmFrond = makeCanvasTexture(256, 512, (ctx, w, h) => {
        ctx.clearRect(0, 0, w, h);
        const cx = w * 0.5;

        // Draw 28 pairs of individual slender arching tropical palm leaflets along the central stem
        const pairs = 28;
        for (let i = 0; i < pairs; i++) {
            const t = i / (pairs - 1); // 0 = base (bottom), 1 = tip (top)
            const y = h - 18 - t * (h - 36);
            const env = Math.sin(Math.pow(t, 0.62) * Math.PI);
            const leafLen = (24 + env * 100);
            const leafW = 7 + env * 5;
            const tipDroop = 16 + t * 24;

            for (const side of [-1, 1]) {
                const grad = ctx.createLinearGradient(cx, y, cx + side * leafLen, y - tipDroop);
                grad.addColorStop(0, '#146E24');
                grad.addColorStop(0.45, '#25A83A');
                grad.addColorStop(0.85, '#58D646');
                grad.addColorStop(1, '#92EC5A');
                ctx.fillStyle = grad;
                ctx.beginPath();
                ctx.moveTo(cx, y + leafW * 0.35);
                ctx.quadraticCurveTo(
                    cx + side * leafLen * 0.52, y - tipDroop * 0.45 - leafW * 0.6,
                    cx + side * leafLen, y - tipDroop
                );
                ctx.quadraticCurveTo(
                    cx + side * leafLen * 0.52, y - tipDroop * 0.25 + leafW * 0.45,
                    cx, y - leafW * 0.25
                );
                ctx.closePath();
                ctx.fill();
            }
        }

        // Central woody sunlit midrib stem
        const ribGrad = ctx.createLinearGradient(0, h, 0, 0);
        ribGrad.addColorStop(0, '#785A1E');
        ribGrad.addColorStop(0.3, '#589C2A');
        ribGrad.addColorStop(1, '#84D844');
        ctx.strokeStyle = ribGrad;
        ctx.lineWidth = 7;
        ctx.beginPath();
        ctx.moveTo(cx, h);
        ctx.lineTo(cx, 14);
        ctx.stroke();
    }, 1, 1, true);
    palmFrond.wrapS = THREE.ClampToEdgeWrapping;
    palmFrond.wrapT = THREE.ClampToEdgeWrapping;

    // 8. REALISTIC ALPHA-MASKED LEAFY CANOPY CLUSTER TEXTURE (256x256 for lush island broadleaf trees!)
    const leafCluster = makeCanvasTexture(256, 256, (ctx, s) => {
        ctx.clearRect(0, 0, s, s);
        for (let i = 0; i < 62; i++) {
            const ang = hash2(i, 71) * Math.PI * 2;
            const dist = Math.sqrt(hash2(i, 72)) * (s * 0.34);
            const lx = s * 0.5 + Math.cos(ang) * dist;
            const ly = s * 0.5 + Math.sin(ang) * dist;
            const rx = 14 + hash2(i, 73) * 16;
            const ry = 9 + hash2(i, 74) * 10;
            const rot = hash2(i, 75) * Math.PI;
            const shade = hash2(i, 76);
            ctx.fillStyle =
                shade > 0.66 ? '#54CF48' :
                shade > 0.33 ? '#29A438' : '#167527';
            ctx.beginPath();
            ctx.ellipse(lx, ly, rx, ry, rot, 0, Math.PI * 2);
            ctx.fill();
        }
    }, 1, 1, true);
    leafCluster.wrapS = THREE.ClampToEdgeWrapping;
    leafCluster.wrapT = THREE.ClampToEdgeWrapping;

    return {
        checkerSoil,
        grassBump,
        greenGrass,
        chaoGrass,
        dashPanel,
        water,
        palmBark,
        palmFrond,
        leafCluster
    };
}
