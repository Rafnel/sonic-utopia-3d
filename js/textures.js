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

    // 2. Lush Painted Dreamcast Emerald Meadow Grass (natural sunlit grass blades, NO flat chessboard!)
    const greenGrass = makeCanvasTexture(256, (ctx, s) => {
        ctx.fillStyle = '#2BB83A';
        ctx.fillRect(0, 0, s, s);
        // Subtle organic sunlit mowing bands
        const grad = ctx.createLinearGradient(0, 0, s, 0);
        grad.addColorStop(0, 'rgba(110, 240, 90, 0.16)');
        grad.addColorStop(0.5, 'rgba(18, 130, 38, 0.12)');
        grad.addColorStop(1, 'rgba(110, 240, 90, 0.16)');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, s, s);
        // Hundreds of crisp painted grass blade tufts for rich Dreamcast detail!
        for (let i = 0; i < 420; i++) {
            const x = ((i * 73 + (i % 7) * 19) % s);
            const y = ((i * 137 + (i % 11) * 13) % s);
            ctx.fillStyle = i % 3 === 0 ? 'rgba(145, 250, 105, 0.42)' : i % 3 === 1 ? 'rgba(18, 128, 36, 0.36)' : 'rgba(65, 210, 72, 0.38)';
            ctx.fillRect(x, y, 3, 9 + (i % 5));
            ctx.fillRect(x + 2, y + 2, 2, 7 + (i % 4));
        }
    }, 1, 1);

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
