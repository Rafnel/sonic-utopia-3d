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
    tex.anisotropy = 4;
    return tex;
}

export function createTextures() {
    // 1. Iconic Sonic Utopia Green Hill Checkerboard Soil Texture
    const checkerSoil = makeCanvasTexture(256, (ctx, s) => {
        const step = s / 4;
        for (let y = 0; y < 4; y++) {
            for (let x = 0; x < 4; x++) {
                const light = (x + y) % 2 === 0;
                ctx.fillStyle = light ? '#D97B29' : '#8C3F14';
                ctx.fillRect(x * step, y * step, step, step);
                // Crisp sunlit top-left bevel + shadow bottom-right edge (classic Sonic Utopia look!)
                ctx.fillStyle = light ? '#F09B43' : '#A6521E';
                ctx.fillRect(x * step, y * step, step, 5);
                ctx.fillRect(x * step, y * step, 5, step);
                ctx.fillStyle = light ? '#B55B18' : '#63280A';
                ctx.fillRect(x * step, (y + 1) * step - 5, step, 5);
                ctx.fillRect((x + 1) * step - 5, y * step, 5, step);
            }
        }
    }, 1, 1);

    // 2. Lush Sunlit Emerald Grass Texture (subtle classic Green Hill stripes)
    const greenGrass = makeCanvasTexture(256, (ctx, s) => {
        ctx.fillStyle = '#2EC438';
        ctx.fillRect(0, 0, s, s);
        for (let i = 0; i < 8; i++) {
            ctx.fillStyle = i % 2 === 0 ? 'rgba(92, 235, 80, 0.28)' : 'rgba(20, 145, 42, 0.22)';
            ctx.fillRect(0, i * (s / 8), s, s / 8);
        }
        // Subtle diamond weave accent
        ctx.fillStyle = 'rgba(255, 255, 180, 0.08)';
        for (let y = 0; y < 8; y++) {
            for (let x = 0; x < 8; x++) {
                if ((x + y) % 2 === 0) ctx.fillRect(x * 32, y * 32, 32, 32);
            }
        }
    }, 28, 28);

    // 3. Chao Garden Soft Sunlit Meadow Grass
    const chaoGrass = makeCanvasTexture(256, (ctx, s) => {
        ctx.fillStyle = '#5BD458';
        ctx.fillRect(0, 0, s, s);
        for (let i = 0; i < 160; i++) {
            const x = (i * 53) % s;
            const y = (i * 97) % s;
            ctx.fillStyle = i % 3 === 0 ? '#7EE870' : '#43B844';
            ctx.fillRect(x, y, 10, 6);
        }
    }, 10, 10);

    // 4. Glowing Speed Dash Panel (red/yellow/white chevrons)
    const dashPanel = makeCanvasTexture(256, (ctx, s) => {
        ctx.fillStyle = '#1E293B';
        ctx.fillRect(0, 0, s, s);
        ctx.fillStyle = '#FACC15';
        ctx.fillRect(0, 0, 18, s);
        ctx.fillRect(s - 18, 0, 18, s);
        // 3 bright forward chevrons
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

    // 5. Shimmering Turquoise Water Caustics
    const water = makeCanvasTexture(256, (ctx, s) => {
        ctx.fillStyle = '#14B8D4';
        ctx.fillRect(0, 0, s, s);
        ctx.strokeStyle = 'rgba(224, 252, 255, 0.42)';
        ctx.lineWidth = 4;
        for (let i = 0; i < 16; i++) {
            const cx = ((i * 73) % s);
            const cy = ((i * 119) % s);
            ctx.beginPath();
            ctx.ellipse(cx, cy, 34, 14, 0.3, 0, Math.PI * 2);
            ctx.stroke();
        }
    }, 24, 24);

    // 6. Palm Tree Bark (warm classic stacked diamond rings)
    const palmBark = makeCanvasTexture(128, (ctx, s) => {
        ctx.fillStyle = '#9A5422';
        ctx.fillRect(0, 0, s, s);
        for (let y = 0; y < s; y += 16) {
            ctx.fillStyle = '#C4773B';
            ctx.fillRect(0, y, s, 6);
            ctx.fillStyle = '#6B3410';
            ctx.fillRect(0, y + 12, s, 4);
        }
    }, 1, 4);

    return { checkerSoil, greenGrass, chaoGrass, dashPanel, water, palmBark };
}
