import * as THREE from 'three';

function makeCanvasTexture(size, drawFn, repeatX = 1, repeatY = 1) {
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    drawFn(ctx, size);
    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 8;
    return tex;
}

// Deterministic pseudo-random helper so procedural textures look organic & seamless
function hash2(i, salt = 0) {
    const x = Math.sin(i * 127.1 + salt * 311.7) * 43758.5453;
    return x - Math.floor(x);
}

export function createTextures() {
    // 1. Sculpted Green Hill Checkerboard Terracotta Stone (512x512, chiseled bevels & stone grain)
    const checkerSoil = makeCanvasTexture(512, (ctx, s) => {
        const tiles = 4;
        const step = s / tiles;
        for (let y = 0; y < tiles; y++) {
            for (let x = 0; x < tiles; x++) {
                const light = (x + y) % 2 === 0;
                const ox = x * step;
                const oy = y * step;
                // Subtle warm gradient inside each stone block
                const g = ctx.createLinearGradient(ox, oy, ox + step, oy + step);
                if (light) {
                    g.addColorStop(0, '#E38A35');
                    g.addColorStop(1, '#C4641B');
                } else {
                    g.addColorStop(0, '#994718');
                    g.addColorStop(1, '#752F0C');
                }
                ctx.fillStyle = g;
                ctx.fillRect(ox, oy, step, step);

                // Subtle organic stone speckle grain
                for (let p = 0; p < 55; p++) {
                    const idx = (y * tiles + x) * 60 + p;
                    const px = ox + 8 + hash2(idx, 1) * (step - 16);
                    const py = oy + 8 + hash2(idx, 2) * (step - 16);
                    const r = 1.5 + hash2(idx, 3) * 3.5;
                    ctx.fillStyle = p % 2 === 0 ? 'rgba(255, 224, 178, 0.11)' : 'rgba(58, 22, 6, 0.14)';
                    ctx.fillRect(px, py, r, r);
                }

                // Crisp sunlit top-left bevel
                ctx.fillStyle = light ? '#F6B15C' : '#B85D26';
                ctx.fillRect(ox + 2, oy + 2, step - 4, 7);
                ctx.fillRect(ox + 2, oy + 2, 7, step - 4);

                // Deep shadow bottom-right bevel + dark mortar groove
                ctx.fillStyle = light ? '#9E4B12' : '#521E07';
                ctx.fillRect(ox + 2, oy + step - 9, step - 4, 7);
                ctx.fillRect(ox + step - 9, oy + 2, 7, step - 4);

                ctx.strokeStyle = 'rgba(42, 16, 4, 0.55)';
                ctx.lineWidth = 3;
                ctx.strokeRect(ox + 1.5, oy + 1.5, step - 3, step - 3);
            }
        }
    }, 1, 1);

    // 2. Lush Painterly Sonic Frontiers / Utopia Meadow Grass (512x512, seamless, NO harsh dash grid!)
    const greenGrass = makeCanvasTexture(512, (ctx, s) => {
        ctx.fillStyle = '#2FB83D';
        ctx.fillRect(0, 0, s, s);

        // Soft seamless multi-tone sunlit meadow patches (wrapped at edges for zero seams)
        for (let i = 0; i < 65; i++) {
            const cx = hash2(i, 11) * s;
            const cy = hash2(i, 12) * s;
            const rad = 36 + hash2(i, 13) * 68;
            const bright = i % 2 === 0;
            const col0 = bright ? 'rgba(128, 238, 86, 0.22)' : 'rgba(22, 136, 42, 0.20)';
            const col1 = bright ? 'rgba(128, 238, 86, 0.0)' : 'rgba(22, 136, 42, 0.0)';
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

        // Delicate, soft organic grass wisps & subtle clover clusters
        for (let i = 0; i < 900; i++) {
            const x = hash2(i, 21) * s;
            const y = hash2(i, 22) * s;
            const len = 5 + hash2(i, 23) * 8;
            const lean = (hash2(i, 24) - 0.5) * 4;
            ctx.strokeStyle =
                i % 3 === 0 ? 'rgba(164, 248, 110, 0.26)' :
                i % 3 === 1 ? 'rgba(18, 122, 36, 0.24)' :
                              'rgba(78, 210, 74, 0.25)';
            ctx.lineWidth = 1.6;
            ctx.beginPath();
            ctx.moveTo(x, y);
            ctx.lineTo(x + lean, y - len);
            ctx.stroke();
        }
    }, 1, 1);

    // 3. Chao Garden Soft Sunlit Meadow Grass (512x512)
    const chaoGrass = makeCanvasTexture(512, (ctx, s) => {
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
        for (let i = 0; i < 420; i++) {
            const x = hash2(i, 35) * s;
            const y = hash2(i, 36) * s;
            ctx.fillStyle = i % 4 === 0 ? 'rgba(255, 250, 190, 0.32)' : 'rgba(42, 152, 52, 0.22)';
            ctx.fillRect(x, y, 3, 5);
        }
    }, 10, 10);

    // 4. Glowing Speed Dash Panel (red/yellow/white high-contrast chevrons)
    const dashPanel = makeCanvasTexture(256, (ctx, s) => {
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
    }, 1, 1);

    // 5. Shimmering Tropical Turquoise Ocean Caustics (512x512)
    const water = makeCanvasTexture(512, (ctx, s) => {
        const g = ctx.createLinearGradient(0, 0, s, s);
        g.addColorStop(0, '#0BA5D0');
        g.addColorStop(0.5, '#19BCE0');
        g.addColorStop(1, '#0BA5D0');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, s, s);

        // Soft glowing sunlit caustic cells
        for (let i = 0; i < 42; i++) {
            const cx = hash2(i, 41) * s;
            const cy = hash2(i, 42) * s;
            const rx = 28 + hash2(i, 43) * 44;
            const ry = 12 + hash2(i, 44) * 20;
            const rot = hash2(i, 45) * Math.PI;
            ctx.strokeStyle = i % 3 === 0 ? 'rgba(235, 254, 255, 0.36)' : 'rgba(155, 242, 255, 0.24)';
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.ellipse(cx, cy, rx, ry, rot, 0, Math.PI * 2);
            ctx.stroke();
        }
    }, 22, 22);

    // 6. Layered Tropical Palm Bark (256x256, warm sunlit bark rings)
    const palmBark = makeCanvasTexture(256, (ctx, s) => {
        ctx.fillStyle = '#8F4D1E';
        ctx.fillRect(0, 0, s, s);
        for (let y = 0; y < s; y += 24) {
            const g = ctx.createLinearGradient(0, y, 0, y + 24);
            g.addColorStop(0, '#C77E3F');
            g.addColorStop(0.35, '#9A5422');
            g.addColorStop(0.85, '#6C3510');
            g.addColorStop(1, '#542609');
            ctx.fillStyle = g;
            ctx.fillRect(0, y, s, 24);
        }
        // Subtle vertical bark fibers
        for (let i = 0; i < 90; i++) {
            const x = hash2(i, 51) * s;
            const y = hash2(i, 52) * s;
            ctx.fillStyle = i % 2 === 0 ? 'rgba(245, 195, 130, 0.14)' : 'rgba(48, 20, 4, 0.18)';
            ctx.fillRect(x, y, 2, 16);
        }
    }, 1, 4);

    return { checkerSoil, greenGrass, chaoGrass, dashPanel, water, palmBark };
}
