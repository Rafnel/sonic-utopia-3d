import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

// ============================================================================
// SONIC ADVENTURE 2–STYLE 3D CHAO GARDEN
// Authentic 3D Chao GLB models (per-variant/Hero/Dark tinting & hats),
// whimsical SA2 Black Market Cottage Pavilion, feathered fruit palm trees,
// sparkling turquoise pond, rocky waterfall, & autonomous 3D Chao AI!
// ============================================================================

export const GARDEN_RADIUS = 116;

export function getChaoGardenHeight(x, z) {
    // Grand sunken turquoise swimming lagoon extending right under the waterfall at (0, -24)!
    const pondDist = Math.hypot(x, z + 24);
    let h = 1.6;
    if (pondDist < 22.5) {
        const t = Math.max(0, 1 - pondDist / 22.5);
        h = 1.6 - t * t * 2.9;
    } else {
        // Gentle sunlit sanctuary rolling hills & meadows around the 3x garden
        const meadowBlend = Math.min(1, (pondDist - 22.5) / 14);
        const hills =
            Math.sin(x * 0.048) * Math.cos(z * 0.044) * 2.6 +
            Math.sin((x - z) * 0.032) * 1.4;
        h = 1.6 + hills * meadowBlend;
    }

    // Raised scenic rim cliffs enclosing the spacious sanctuary (r = 98 -> 116)
    const r = Math.hypot(x, z);
    if (r > GARDEN_RADIUS - 18) {
        const t = Math.min(1, (r - (GARDEN_RADIUS - 18)) / 20);
        h += t * t * 22;
    }
    return h;
}

export function getChaoGardenNormal(x, z, out = new THREE.Vector3()) {
    const eps = 0.5;
    const hL = getChaoGardenHeight(x - eps, z);
    const hR = getChaoGardenHeight(x + eps, z);
    const hD = getChaoGardenHeight(x, z - eps);
    const hU = getChaoGardenHeight(x, z + eps);
    out.set(hL - hR, 2 * eps, hD - hU).normalize();
    return out;
}

const VARIANT_PALETTES = {
    normal: { body: 0xFFFFFF, tip: 0x38BDF8, belly: 0xFFFBEB, wing: 0xFDA4AF, ball: 0xFACC15, eggA: '#F8FAFC', eggB: '#38BDF8' },
    sky:    { body: 0xBAE6FD, tip: 0x0284C7, belly: 0xFFFFFF, wing: 0x7DD3FC, ball: 0x38BDF8, eggA: '#E0F2FE', eggB: '#0284C7' },
    ruby:   { body: 0xFFD1DC, tip: 0xF43F5E, belly: 0xFFF5F7, wing: 0xFB7185, ball: 0xFB7185, eggA: '#FFE4E6', eggB: '#E11D48' },
    gold:   { body: 0xFEF08A, tip: 0xF59E0B, belly: 0xFFFBEB, wing: 0xFDE047, ball: 0xFACC15, eggA: '#FEF9C3', eggB: '#D97706' }
};

function makeEggTexture(colorA, colorB) {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 256;
    const ctx = canvas.getContext('2d');
    const g = ctx.createLinearGradient(0, 0, 0, 256);
    g.addColorStop(0, colorA);
    g.addColorStop(0.62, colorA);
    g.addColorStop(1, colorB);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 256, 256);
    ctx.fillStyle = colorB;
    for (let i = 0; i < 12; i++) {
        const x = (i * 53 + 22) % 240;
        const y = 32 + (i % 4) * 46;
        ctx.beginPath();
        ctx.ellipse(x, y, 16, 12, (i % 3) * 0.4, 0, Math.PI * 2);
        ctx.fill();
    }
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
}

function makeBlackMarketSignTexture() {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 160;
    const ctx = canvas.getContext('2d');

    // Warm dark cedar wood sign background with gold frame
    const bg = ctx.createLinearGradient(0, 0, 0, 160);
    bg.addColorStop(0, '#1E293B');
    bg.addColorStop(1, '#0F172A');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 512, 160);

    ctx.strokeStyle = '#FACC15';
    ctx.lineWidth = 10;
    ctx.strokeRect(10, 10, 492, 140);

    // Golden Ring emblem on left
    ctx.strokeStyle = '#FACC15';
    ctx.lineWidth = 9;
    ctx.beginPath();
    ctx.arc(54, 80, 24, 0, Math.PI * 2);
    ctx.stroke();

    // Crisp SA2 Black Market title
    ctx.fillStyle = '#FEF08A';
    ctx.font = 'bold 42px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('BLACK MARKET', 298, 64);

    ctx.fillStyle = '#7DD3FC';
    ctx.font = 'bold 22px system-ui, -apple-system, sans-serif';
    ctx.fillText('CHAO EGGS • FRUITS • HATS', 298, 114);

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
}

function createChaoHatMesh(hatId) {
    const g = new THREE.Group();
    if (hatId === 'hat_shell') {
        const shell = new THREE.Mesh(
            new THREE.SphereGeometry(0.46, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.52),
            new THREE.MeshStandardMaterial({ color: 0xF8FAFC, roughness: 0.4 })
        );
        g.add(shell);
    } else if (hatId === 'hat_cap') {
        const dome = new THREE.Mesh(
            new THREE.SphereGeometry(0.44, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.5),
            new THREE.MeshStandardMaterial({ color: 0xEF4444, roughness: 0.38 })
        );
        const visor = new THREE.Mesh(
            new THREE.BoxGeometry(0.68, 0.08, 0.45),
            new THREE.MeshStandardMaterial({ color: 0xDC2626 })
        );
        visor.position.set(0, 0.04, 0.4);
        g.add(dome, visor);
    } else if (hatId === 'hat_halo') {
        const halo = new THREE.Mesh(
            new THREE.TorusGeometry(0.38, 0.055, 8, 22),
            new THREE.MeshStandardMaterial({ color: 0xFDE047, emissive: 0xCA8A04, roughness: 0.2 })
        );
        halo.rotation.x = Math.PI / 2;
        halo.position.y = 0.48;
        g.add(halo);
    } else if (hatId === 'hat_crown') {
        const band = new THREE.Mesh(
            new THREE.CylinderGeometry(0.32, 0.26, 0.32, 6),
            new THREE.MeshStandardMaterial({ color: 0xF59E0B, metalness: 0.65, roughness: 0.22 })
        );
        band.position.y = 0.22;
        g.add(band);
    }
    return g;
}

function buildBlackMarketCottage(textures) {
    const shopGroup = new THREE.Group();

    const stoneMat = new THREE.MeshStandardMaterial({ color: 0xCBD5E1, roughness: 0.88 });
    const stoneTrimMat = new THREE.MeshStandardMaterial({ color: 0x94A3B8, roughness: 0.85 });
    const stuccoMat = new THREE.MeshStandardMaterial({ color: 0xFFF9EC, roughness: 0.72 });
    const timberMat = new THREE.MeshStandardMaterial({ map: textures.palmBark, color: 0x7C4A22, roughness: 0.78 });
    const roofMat = new THREE.MeshStandardMaterial({ color: 0x0EA5E9, roughness: 0.44, metalness: 0.08 });
    const roofTrimMat = new THREE.MeshStandardMaterial({ color: 0xFACC15, metalness: 0.55, roughness: 0.28 });
    const windowGlowMat = new THREE.MeshStandardMaterial({ color: 0xFEF08A, emissive: 0xF59E0B, emissiveIntensity: 0.7, roughness: 0.2 });

    // 1. Raised Cobblestone Terrace & Front Entry Steps
    const terrace = new THREE.Mesh(new THREE.BoxGeometry(10.6, 0.85, 8.6), stoneMat);
    terrace.position.set(0, 0.42, 0.4);
    terrace.receiveShadow = true;
    terrace.castShadow = true;
    shopGroup.add(terrace);

    const step1 = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.42, 1.4), stoneTrimMat);
    step1.position.set(0, 0.21, 5.1);
    step1.receiveShadow = true;
    shopGroup.add(step1);

    // 2. Main Cream Stucco Cottage Walls + Half-Timber Framing
    const wallW = 8.4, wallH = 5.2, wallD = 6.2;
    const body = new THREE.Mesh(new THREE.BoxGeometry(wallW, wallH, wallD), stuccoMat);
    body.position.set(0, 0.85 + wallH * 0.5, -0.3);
    body.castShadow = true;
    body.receiveShadow = true;
    shopGroup.add(body);

    // Dark timber corner pillars & horizontal cross-beams
    [-wallW * 0.5, wallW * 0.5].forEach((px) => {
        [-wallD * 0.5 - 0.3, wallD * 0.5 - 0.3].forEach((pz) => {
            const post = new THREE.Mesh(new THREE.BoxGeometry(0.42, wallH + 0.1, 0.42), timberMat);
            post.position.set(px, 0.85 + wallH * 0.5, pz);
            post.castShadow = true;
            shopGroup.add(post);
        });
    });
    const frontBeam = new THREE.Mesh(new THREE.BoxGeometry(wallW + 0.4, 0.36, 0.36), timberMat);
    frontBeam.position.set(0, 0.85 + wallH, wallD * 0.5 - 0.28);
    shopGroup.add(frontBeam);

    // 3. Whimsical Sculpted Overhanging SA2 Gable Roof (two pitched slopes + gable triangles + gold finial!)
    const roofGroup = new THREE.Group();
    roofGroup.position.set(0, 0.85 + wallH, -0.3);

    const slopeW = 5.6;
    const slopeD = wallD + 2.2;
    const slopeL = new THREE.Mesh(new THREE.BoxGeometry(slopeW, 0.38, slopeD), roofMat);
    slopeL.position.set(-2.3, 1.55, 0);
    slopeL.rotation.z = 0.56;
    slopeL.castShadow = true;
    const slopeR = new THREE.Mesh(new THREE.BoxGeometry(slopeW, 0.38, slopeD), roofMat);
    slopeR.position.set(2.3, 1.55, 0);
    slopeR.rotation.z = -0.56;
    slopeR.castShadow = true;

    const ridgeBeam = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, slopeD + 0.4, 10), roofTrimMat);
    ridgeBeam.rotation.x = Math.PI / 2;
    ridgeBeam.position.set(0, 3.05, 0);

    // Front & back cream stucco gable pediments
    const gableShape = new THREE.Shape();
    gableShape.moveTo(-wallW * 0.5, 0);
    gableShape.lineTo(wallW * 0.5, 0);
    gableShape.lineTo(0, 2.95);
    gableShape.closePath();
    const gableGeo = new THREE.ExtrudeGeometry(gableShape, { depth: wallD - 0.05, bevelEnabled: false });
    gableGeo.translate(0, 0, -(wallD - 0.05) * 0.5);
    const gableMesh = new THREE.Mesh(gableGeo, stuccoMat);
    gableMesh.castShadow = true;

    // Decorative golden star / Chao orb finial on front roof peak!
    const finial = new THREE.Mesh(new THREE.OctahedronGeometry(0.62, 0), roofTrimMat);
    finial.position.set(0, 3.65, slopeD * 0.5 - 0.15);
    roofGroup.add(slopeL, slopeR, ridgeBeam, gableMesh, finial);
    shopGroup.add(roofGroup);

    // 4. Arched Wooden Boutique Doorway + Glowing Mullioned Windows & Flower Boxes
    const doorFrame = new THREE.Mesh(new THREE.BoxGeometry(2.3, 3.1, 0.35), timberMat);
    doorFrame.position.set(0, 2.4, wallD * 0.5 - 0.25);
    const doorArch = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.15, 0.35, 16, 1, false, 0, Math.PI), timberMat);
    doorArch.rotation.z = Math.PI / 2;
    doorArch.rotation.y = Math.PI / 2;
    doorArch.position.set(0, 3.95, wallD * 0.5 - 0.25);
    const doorInner = new THREE.Mesh(new THREE.BoxGeometry(1.85, 2.85, 0.38), windowGlowMat);
    doorInner.position.set(0, 2.35, wallD * 0.5 - 0.24);
    shopGroup.add(doorFrame, doorArch, doorInner);

    // Flanking warm glowing windows + flower boxes!
    const flowerColors = [0xFB7185, 0xFACC15, 0x38BDF8];
    [-2.75, 2.75].forEach((wx) => {
        const winFrame = new THREE.Mesh(new THREE.BoxGeometry(1.75, 1.75, 0.28), timberMat);
        winFrame.position.set(wx, 3.4, wallD * 0.5 - 0.26);
        const winPane = new THREE.Mesh(new THREE.BoxGeometry(1.42, 1.42, 0.32), windowGlowMat);
        winPane.position.set(wx, 3.4, wallD * 0.5 - 0.25);
        const box = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.42, 0.55), timberMat);
        box.position.set(wx, 2.35, wallD * 0.5 - 0.05);
        shopGroup.add(winFrame, winPane, box);
        for (let b = 0; b < 3; b++) {
            const fl = new THREE.Mesh(
                new THREE.DodecahedronGeometry(0.24, 0),
                new THREE.MeshStandardMaterial({ color: flowerColors[b], roughness: 0.45 })
            );
            fl.position.set(wx - 0.5 + b * 0.5, 2.68, wallD * 0.5 + 0.05);
            shopGroup.add(fl);
        }
    });

    // 5. Scalloped Boutique Market Awning & Carved Display Counter with Glossy Chao Eggs!
    for (let i = 0; i < 7; i++) {
        const stripe = new THREE.Mesh(
            new THREE.BoxGeometry(1.18, 0.16, 2.35),
            new THREE.MeshStandardMaterial({ color: i % 2 === 0 ? 0x0284C7 : 0xFFFFFF, roughness: 0.42 })
        );
        stripe.position.set(-3.54 + i * 1.18, 4.75, wallD * 0.5 + 0.85);
        stripe.rotation.x = 0.26;
        stripe.castShadow = true;
        shopGroup.add(stripe);
    }

    // Carved wooden display counter on right front porch
    const counter = new THREE.Mesh(new THREE.BoxGeometry(3.6, 1.25, 1.25), timberMat);
    counter.position.set(2.5, 1.48, 3.6);
    counter.castShadow = true;
    shopGroup.add(counter);

    // Glossy display Chao Eggs on counter!
    [
        { a: '#E0F2FE', b: '#0284C7' },
        { a: '#FFE4E6', b: '#E11D48' },
        { a: '#FEF9C3', b: '#D97706' }
    ].forEach((ec, idx) => {
        const egg = new THREE.Mesh(
            new THREE.SphereGeometry(0.32, 12, 10),
            new THREE.MeshStandardMaterial({ map: makeEggTexture(ec.a, ec.b), roughness: 0.22 })
        );
        egg.scale.set(0.85, 1.25, 0.85);
        egg.position.set(1.35 + idx * 1.15, 2.48, 3.6);
        shopGroup.add(egg);
    });

    // 6. Crisp Hand-Painted "BLACK MARKET" Signboard mounted on the Gable!
    const signTex = makeBlackMarketSignTexture();
    const signBoard = new THREE.Mesh(
        new THREE.BoxGeometry(5.6, 1.65, 0.24),
        [
            timberMat, timberMat, timberMat, timberMat,
            new THREE.MeshBasicMaterial({ map: signTex }),
            timberMat
        ]
    );
    signBoard.position.set(0, 6.25, wallD * 0.5 + 0.1);
    shopGroup.add(signBoard);

    // Flanking warm glowing lanterns!
    [-1.65, 1.65].forEach((lx) => {
        const lantern = new THREE.Mesh(
            new THREE.SphereGeometry(0.26, 10, 8),
            new THREE.MeshStandardMaterial({ color: 0xFEF08A, emissive: 0xF59E0B, emissiveIntensity: 1.0 })
        );
        lantern.position.set(lx, 4.1, wallD * 0.5 + 0.15);
        shopGroup.add(lantern);
    });

    return shopGroup;
}

export function buildChaoGardenWorld(scene, textures) {
    const root = new THREE.Group();
    scene.add(root);

    // PS4+ Sanctuary Atmospheric Sky Dome (linear-calibrated Rayleigh + Mie scattering + soft sun disc)
    const sunDir = new THREE.Vector3(65, 110, 52).normalize();
    const skyMat = new THREE.ShaderMaterial({
        uniforms: { uSunDir: { value: sunDir.clone() } },
        vertexShader: `
            varying vec3 vWorldDir;
            void main() {
                vWorldDir = normalize(position);
                gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
            }
        `,
        fragmentShader: `
            uniform vec3 uSunDir;
            varying vec3 vWorldDir;
            void main() {
                vec3 dir = normalize(vWorldDir);
                float h = clamp(dir.y, 0.0, 1.0);
                vec3 zenith  = vec3(0.08, 0.36, 0.86);
                vec3 midSky  = vec3(0.24, 0.68, 0.98);
                vec3 horizon = vec3(0.68, 0.92, 1.00);
                vec3 srgbSky = mix(horizon, midSky, pow(h, 0.45));
                srgbSky = mix(srgbSky, zenith, smoothstep(0.22, 0.85, h));
                vec3 col = pow(max(srgbSky, 0.0), vec3(2.2));
                float sunDot = max(dot(dir, normalize(uSunDir)), 0.0);
                float mieGlow = pow(sunDot, 14.0) * 0.22 + pow(sunDot, 120.0) * 0.48;
                float sunDisc = smoothstep(0.9982, 0.9993, sunDot);
                col += vec3(1.0, 0.90, 0.66) * mieGlow + vec3(2.1, 1.95, 1.50) * sunDisc;
                gl_FragColor = vec4(col, 1.0);
            }
        `,
        side: THREE.BackSide,
        depthWrite: false,
        fog: false
    });
    root.add(new THREE.Mesh(new THREE.SphereGeometry(900, 28, 18), skyMat));

    // Warm Dreamy PS4+ SA2 Chao Garden Lighting with Dynamic Soft Shadows
    const hemi = new THREE.HemisphereLight(0xDCF6FF, 0x1E6228, 0.98);
    root.add(hemi);

    const sun = new THREE.DirectionalLight(0xFFF6DC, 1.65);
    sun.position.set(65, 110, 52);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    sun.shadow.bias = -0.00035;
    sun.shadow.normalBias = 0.04;
    sun.shadow.camera.near = 15;
    sun.shadow.camera.far = 320;
    const d = 78;
    sun.shadow.camera.left = -d;
    sun.shadow.camera.right = d;
    sun.shadow.camera.top = d;
    sun.shadow.camera.bottom = -d;
    root.add(sun);
    root.add(sun.target);

    const fillLight = new THREE.DirectionalLight(0xA6DCFF, 0.48);
    fillLight.position.set(-70, 65, -80);
    root.add(fillLight);

    // 1. Lush 3x SA2 Sanctuary Terrain Bowl with Drifting Real-Time Cloud Shadows!
    const size = GARDEN_RADIUS * 2.15;
    const geo = new THREE.PlaneGeometry(size, size, 150, 150);
    geo.rotateX(-Math.PI / 2);
    const pos = geo.attributes.position;
    const colors = new Float32Array(pos.count * 3);
    const grass = new THREE.Color(0x2EA63A);
    const grassHi = new THREE.Color(0x4CC84A);
    const sand = new THREE.Color(0xF6DC84);
    const rock = new THREE.Color(0x9C7250);
    const tmp = new THREE.Color();

    for (let i = 0; i < pos.count; i++) {
        const vx = pos.getX(i);
        const vz = pos.getZ(i);
        const vy = getChaoGardenHeight(vx, vz);
        pos.setY(i, vy);
        const r = Math.hypot(vx, vz);
        if (vy < 0.78) tmp.copy(sand);
        else if (r > GARDEN_RADIUS - 16) tmp.copy(rock);
        else {
            const blend = 0.5 + 0.5 * Math.sin(vx * 0.08) * Math.cos(vz * 0.08);
            tmp.copy(grass).lerp(grassHi, blend);
        }
        colors[i * 3] = tmp.r;
        colors[i * 3 + 1] = tmp.g;
        colors[i * 3 + 2] = tmp.b;
    }
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geo.computeVertexNormals();

    const terrainUniforms = { uTime: { value: 0 } };
    const terrainMat = new THREE.MeshStandardMaterial({
        map: textures.chaoGrass,
        bumpMap: textures.grassBump,
        bumpScale: 0.28,
        vertexColors: true,
        roughness: 0.84,
        metalness: 0.02
    });
    terrainMat.onBeforeCompile = (shader) => {
        shader.uniforms.uTime = terrainUniforms.uTime;
        shader.vertexShader = shader.vertexShader
            .replace('#include <common>', `#include <common>\nvarying vec3 vWPos;`)
            .replace('#include <worldpos_vertex>', `#include <worldpos_vertex>\nvWPos = (modelMatrix * vec4(transformed, 1.0)).xyz;`);
        shader.fragmentShader = shader.fragmentShader
            .replace('#include <common>', `#include <common>\nuniform float uTime;\nvarying vec3 vWPos;`)
            .replace(
                '#include <color_fragment>',
                `#include <color_fragment>
                vec2 cPos = vWPos.xz * 0.014 + vec2(uTime * 0.030, uTime * 0.016);
                float cWave = sin(cPos.x) * cos(cPos.y) + 0.5 * sin(cPos.x * 2.1 - cPos.y * 1.7 + 1.3);
                float cloudShadow = mix(0.68, 1.06, smoothstep(-0.30, 0.60, cWave));
                diffuseColor.rgb *= cloudShadow;`
            );
    };
    const terrain = new THREE.Mesh(geo, terrainMat);
    terrain.receiveShadow = true;
    root.add(terrain);

    // 1B. Lush Swaying 3D Carpet Grass across the ENTIRE 3x Chao Garden!
    function createChaoGrassClumpGeo() {
        const positions = [];
        const uvs = [];
        const blades = 5;
        for (let b = 0; b < blades; b++) {
            const ang = (b / blades) * Math.PI * 2 + (b % 2) * 0.25;
            const cosA = Math.cos(ang);
            const sinA = Math.sin(ang);
            const px = -sinA;
            const pz = cosA;
            const ox = cosA * 0.20;
            const oz = sinA * 0.20;
            const lean = 0.28 + (b % 3) * 0.14;
            const h = 1.05 + (b % 3) * 0.24;
            const w0 = 0.15;
            const w1 = 0.085;
            const x0L = ox - px * w0, z0L = oz - pz * w0;
            const x0R = ox + px * w0, z0R = oz + pz * w0;
            const x1L = ox + cosA * lean * 0.45 - px * w1, z1L = oz + sinA * lean * 0.45 - pz * w1;
            const x1R = ox + cosA * lean * 0.45 + px * w1, z1R = oz + sinA * lean * 0.45 + pz * w1;
            const x2 = ox + cosA * lean, z2 = oz + sinA * lean;
            positions.push(
                x0L, 0, z0L,   x0R, 0, z0R,   x1R, h * 0.56, z1R,
                x0L, 0, z0L,   x1R, h * 0.56, z1R,   x1L, h * 0.56, z1L,
                x1L, h * 0.56, z1L,   x1R, h * 0.56, z1R,   x2, h, z2
            );
            uvs.push(
                0, 0,  1, 0,  1, 0.56,
                0, 0,  1, 0.56,  0, 0.56,
                0, 0.56,  1, 0.56,  0.5, 1
            );
        }
        const g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
        g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
        return g;
    }

    const grassUniforms = {
        uWindTime: { value: 0 },
        uPlayerPos: { value: new THREE.Vector3(0, 2, 12) },
        uSunDir: { value: sunDir.clone() }
    };
    const chaoGrassMat = new THREE.ShaderMaterial({
        uniforms: grassUniforms,
        vertexShader: `
            uniform float uWindTime;
            uniform vec3 uPlayerPos;
            varying float vHeight;
            varying float vShade;
            varying vec3 vWorldPos;
            void main() {
                vHeight = uv.y;
                vec4 worldBase = instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);
                vec3 pos = position;
                float swayX = sin(uWindTime * 2.1 + worldBase.x * 0.12 + worldBase.z * 0.09) * 0.26 * vHeight * vHeight;
                float swayZ = cos(uWindTime * 1.6 + worldBase.x * 0.08 - worldBase.z * 0.11) * 0.15 * vHeight * vHeight;
                pos.x += swayX;
                pos.z += swayZ;

                vec2 toGrass = worldBase.xz - uPlayerPos.xz;
                float dPlayer = length(toGrass);
                if (dPlayer < 3.4 && dPlayer > 0.01 && abs(worldBase.y - uPlayerPos.y) < 3.2) {
                    float push = (1.0 - dPlayer / 3.4) * 0.80 * vHeight;
                    vec2 dir = toGrass / dPlayer;
                    pos.x += dir.x * push;
                    pos.z += dir.y * push;
                    pos.y -= push * 0.32;
                }
                vShade = 0.86 + 0.24 * fract(sin(dot(worldBase.xz, vec2(12.9898, 78.233))) * 43758.5453);
                vec4 worldPos = modelMatrix * instanceMatrix * vec4(pos, 1.0);
                vWorldPos = worldPos.xyz;
                gl_Position = projectionMatrix * viewMatrix * worldPos;
            }
        `,
        fragmentShader: `
            uniform float uWindTime;
            uniform vec3 uSunDir;
            varying float vHeight;
            varying float vShade;
            varying vec3 vWorldPos;
            void main() {
                vec3 rootCol = vec3(0.09, 0.42, 0.13);
                vec3 midCol  = vec3(0.20, 0.68, 0.20);
                vec3 tipCol  = vec3(0.50, 0.88, 0.26);
                vec3 srgbCol = vHeight < 0.5
                    ? mix(rootCol, midCol, vHeight * 2.0)
                    : mix(midCol, tipCol, (vHeight - 0.5) * 2.0);

                float rootAO = mix(0.62, 1.0, smoothstep(0.0, 0.50, vHeight));

                vec2 cPos = vWorldPos.xz * 0.014 + vec2(uWindTime * 0.030, uWindTime * 0.016);
                float cWave = sin(cPos.x) * cos(cPos.y) + 0.5 * sin(cPos.x * 2.1 - cPos.y * 1.7 + 1.3);
                float cloudShadow = mix(0.68, 1.06, smoothstep(-0.30, 0.60, cWave));

                vec3 viewDir = normalize(cameraPosition - vWorldPos);
                float sss = pow(clamp(dot(-viewDir, uSunDir), 0.0, 1.0), 3.0) * vHeight * 0.36;
                srgbCol = srgbCol * vShade * rootAO * cloudShadow + vec3(0.48, 0.84, 0.20) * sss * cloudShadow;

                float camDist = length(cameraPosition - vWorldPos);
                float fogFactor = 1.0 - exp(-pow(camDist * 0.0011, 2.0));
                srgbCol = mix(srgbCol, vec3(0.588, 0.886, 1.0), clamp(fogFactor, 0.0, 1.0));

                vec3 linCol = pow(max(srgbCol, 0.0), vec3(2.2));
                gl_FragColor = vec4(linCol, 1.0);
            }
        `,
        side: THREE.DoubleSide
    });

    const chaoGrassGeo = createChaoGrassClumpGeo();
    const gDummy = new THREE.Object3D();
    const gChunkSize = 52;
    const gTuftsPerChunk = 800;
    for (let cx = -2; cx < 2; cx++) {
        for (let cz = -2; cz < 2; cz++) {
            const ox = cx * gChunkSize;
            const oz = cz * gChunkSize;
            const im = new THREE.InstancedMesh(chaoGrassGeo, chaoGrassMat, gTuftsPerChunk);
            let cnt = 0;
            let sumY = 0;
            const seed = (cx * 73856093) ^ (cz * 19349663);
            for (let i = 0; i < gTuftsPerChunk; i++) {
                const h1 = Math.abs(Math.sin((seed + i * 12.9898) * 1.13) * 43758.5453) % 1;
                const h2 = Math.abs(Math.sin((seed + i * 78.233 + 19.7) * 1.37) * 24634.6345) % 1;
                const h3 = Math.abs(Math.sin((seed + i * 45.164 + 7.3) * 1.71) * 18421.9123) % 1;
                const gx = ox + h1 * gChunkSize;
                const gz = oz + h2 * gChunkSize;
                if (gx * gx + gz * gz > (GARDEN_RADIUS - 18) * (GARDEN_RADIUS - 18)) continue;
                if (Math.hypot(gx, gz + 24) < 23.2) continue;
                if (Math.hypot(gx - 38, gz - 22) < 9.5) continue;
                const gy = getChaoGardenHeight(gx, gz);
                if (gy < 0.85) continue;
                gDummy.position.set(gx, gy - 0.12, gz);
                gDummy.rotation.set(0, h3 * Math.PI * 2, 0);
                const s = 0.82 + h3 * 0.50;
                gDummy.scale.set(s * 1.12, s, s * 1.12);
                gDummy.updateMatrix();
                im.setMatrixAt(cnt, gDummy.matrix);
                sumY += gy;
                cnt++;
            }
            im.count = cnt;
            im.instanceMatrix.needsUpdate = true;
            im.frustumCulled = true;
            im.boundingSphere = new THREE.Sphere(
                new THREE.Vector3(ox + gChunkSize * 0.5, cnt > 0 ? sumY / cnt : 2, oz + gChunkSize * 0.5),
                gChunkSize * 0.95 + 14
            );
            root.add(im);
        }
    }

    // 2. Crystal-Clear Procedural GLSL SA2 Chao Swimming Lagoon (ripples, caustics, Fresnel sky, sun glints & foam!)
    const pondGeo = new THREE.CircleGeometry(23.5, 64);
    const pondUniforms = {
        uTime: { value: 0 },
        uSunDir: { value: sunDir.clone() }
    };
    const pondMat = new THREE.ShaderMaterial({
        uniforms: pondUniforms,
        vertexShader: `
            uniform float uTime;
            varying vec3 vWPos;
            varying vec2 vLocal;
            void main() {
                vLocal = position.xy;
                vec4 wp = modelMatrix * vec4(position, 1.0);
                // Gentle physical water surface ripples
                float rWf = length(wp.xz - vec2(0.0, -36.5));
                float wave = sin(wp.x * 0.78 + uTime * 2.2) * 0.04
                           + cos(wp.z * 0.88 - uTime * 1.9) * 0.04
                           + sin(rWf * 2.2 - uTime * 6.0) * 0.05 * exp(-rWf * 0.13);
                wp.y += wave;
                vWPos = wp.xyz;
                gl_Position = projectionMatrix * viewMatrix * wp;
            }
        `,
        fragmentShader: `
            uniform float uTime;
            uniform vec3 uSunDir;
            varying vec3 vWPos;
            varying vec2 vLocal;

            // Smooth procedural value noise & caustic lattice (ZERO fake hand-drawn ovals!)
            float hash(vec2 p) {
                return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
            }
            float noise(vec2 p) {
                vec2 i = floor(p);
                vec2 f = fract(p);
                vec2 u = f * f * (3.0 - 2.0 * f);
                return mix(
                    mix(hash(i + vec2(0.0, 0.0)), hash(i + vec2(1.0, 0.0)), u.x),
                    mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
                    u.y
                );
            }
            float causticLayer(vec2 uv, float t) {
                float n1 = noise(uv * 1.4 + vec2(t * 0.45, -t * 0.35));
                float n2 = noise(uv * 2.1 - vec2(t * 0.38, t * 0.48) + n1 * 1.2);
                float ridge = 1.0 - abs(n2 * 2.0 - 1.0);
                return pow(ridge, 3.5);
            }

            void main() {
                float distCenter = length(vLocal);
                float edgeT = smoothstep(13.0, 23.0, distCenter);

                // Analytical multi-wave normal for crisp sunlight & sky reflections
                vec2 p = vWPos.xz;
                float rWf = length(p - vec2(0.0, -36.5));
                float nx = cos(p.x * 0.9 + uTime * 2.3) * 0.09
                         + sin((p.x + p.y) * 1.5 - uTime * 2.8) * 0.06
                         + (p.x / max(0.2, rWf)) * cos(rWf * 2.4 - uTime * 6.0) * 0.14 * exp(-rWf * 0.12);
                float nz = -sin(p.y * 0.95 - uTime * 2.0) * 0.09
                         + cos((p.x - p.y) * 1.4 + uTime * 2.5) * 0.06
                         + ((p.y + 36.5) / max(0.2, rWf)) * cos(rWf * 2.4 - uTime * 6.0) * 0.14 * exp(-rWf * 0.12);
                vec3 N = normalize(vec3(nx, 1.0, nz));
                vec3 V = normalize(cameraPosition - vWPos);
                float fresnel = pow(1.0 - max(dot(N, V), 0.0), 2.8);

                // Crystal-clear shallow aquamarine -> rich deep tropical turquoise
                vec3 shallowCol = vec3(0.24, 0.88, 0.94);
                vec3 deepCol    = vec3(0.03, 0.46, 0.78);
                vec3 skyRefl    = vec3(0.72, 0.94, 1.0);
                vec3 col = mix(deepCol, shallowCol, edgeT * 0.85);

                // Shimmering organic caustic light web
                float c = causticLayer(p * 0.32, uTime) + causticLayer(p * 0.52 + 4.1, -uTime * 0.8) * 0.65;
                col += vec3(0.32, 0.88, 0.96) * clamp(c * 0.55, 0.0, 0.75);

                // Fresnel sky reflection
                col = mix(col, skyRefl, fresnel * 0.58);

                // Animated gentle white shoreline lapping foam + waterfall impact splash foam
                float shoreWave = sin(distCenter * 2.4 - uTime * 2.6 + noise(p * 0.45) * 2.5) * 0.5 + 0.5;
                float shoreFoam = smoothstep(19.6, 22.8, distCenter) * smoothstep(0.35, 0.85, shoreWave);
                float wfSplash = exp(-rWf * 0.24) * (0.65 + 0.35 * sin(rWf * 2.8 - uTime * 7.5 + noise(p * 0.8) * 3.0));
                float wfRings = exp(-rWf * 0.11) * pow(0.5 + 0.5 * sin(rWf * 2.0 - uTime * 5.8), 6.0) * 0.55;
                float foam = clamp(shoreFoam * 0.72 + wfSplash * 0.95 + wfRings, 0.0, 1.0);
                col = mix(col, vec3(0.95, 0.99, 1.0), foam);

                // Translucent crystal water that feathers softly right at the sandy edge
                float alpha = mix(0.86, 0.48, edgeT) + foam * 0.25;
                alpha *= 1.0 - smoothstep(22.2, 23.4, distCenter);
                vec3 linCol = pow(max(col, 0.0), vec3(2.2));
                // Crisp HDR sun specular sparkles on ripples
                vec3 H = normalize(uSunDir + V);
                float spec = pow(max(dot(N, H), 0.0), 110.0);
                linCol += vec3(1.55, 1.48, 1.20) * spec;
                gl_FragColor = vec4(linCol, clamp(alpha, 0.0, 0.96));
            }
        `,
        transparent: true,
        depthWrite: false
    });
    const pondWater = new THREE.Mesh(pondGeo, pondMat);
    pondWater.rotation.x = -Math.PI / 2;
    pondWater.position.set(0, 0.78, -24);
    root.add(pondWater);

    // 3. Sculpted Rocky Cliff Cove + Curved 3D GLSL Cascading Waterfall & Rising Mist!
    const cliffMat = new THREE.MeshStandardMaterial({
        color: 0x9B785A,
        bumpMap: textures.grassBump,
        bumpScale: 0.45,
        roughness: 0.92
    });
    const rockCluster = new THREE.Group();
    const mainCliff = new THREE.Mesh(new THREE.DodecahedronGeometry(11.5, 2), cliffMat);
    mainCliff.scale.set(1.35, 1.38, 0.68);
    mainCliff.position.set(0, 7.2, -45.5);
    mainCliff.castShadow = true;
    mainCliff.receiveShadow = true;
    const sideRockL = new THREE.Mesh(new THREE.DodecahedronGeometry(6.8, 2), cliffMat);
    sideRockL.position.set(-9.2, 4.4, -42.5);
    sideRockL.castShadow = true;
    const sideRockR = new THREE.Mesh(new THREE.DodecahedronGeometry(6.8, 2), cliffMat);
    sideRockR.position.set(9.2, 4.4, -42.5);
    sideRockR.castShadow = true;
    const mossCap = new THREE.Mesh(
        new THREE.SphereGeometry(10.5, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.45),
        new THREE.MeshStandardMaterial({ map: textures.chaoGrass, color: 0x2FB83E, roughness: 0.78 })
    );
    mossCap.scale.set(1.35, 0.55, 0.72);
    mossCap.position.set(0, 14.5, -45.2);
    rockCluster.add(mainCliff, sideRockL, sideRockR, mossCap);
    root.add(rockCluster);

    // Curved 3D parabolic waterfall arch pouring over the cliff lip into the pond!
    const wfGeo = new THREE.PlaneGeometry(6.4, 13.2, 16, 28);
    const wfPos = wfGeo.attributes.position;
    for (let i = 0; i < wfPos.count; i++) {
        const x = wfPos.getX(i);
        const y = wfPos.getY(i);
        const t = 1.0 - (y + 6.6) / 13.2; // 0 at top crest -> 1 at pond surface
        // Parabolic water trajectory curving smoothly forward over the lip
        const archZ = Math.pow(t, 0.62) * 3.1;
        // Slight organic bow across width
        const bowZ = (1.0 - Math.pow(x / 3.2, 2.0)) * 0.45;
        wfPos.setXYZ(i, x * (0.86 + t * 0.22), y, archZ + bowZ);
    }
    wfGeo.computeVertexNormals();

    const wfUniforms = { uTime: { value: 0 } };
    const wfMat = new THREE.ShaderMaterial({
        uniforms: wfUniforms,
        vertexShader: `
            varying vec2 vUv;
            varying vec3 vNormal;
            varying vec3 vViewPos;
            void main() {
                vUv = uv;
                vNormal = normalize(normalMatrix * normal);
                vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
                vViewPos = -mvPos.xyz;
                gl_Position = projectionMatrix * mvPos;
            }
        `,
        fragmentShader: `
            uniform float uTime;
            varying vec2 vUv;
            varying vec3 vNormal;
            varying vec3 vViewPos;

            float hash(vec2 p) {
                return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
            }
            float noise(vec2 p) {
                vec2 i = floor(p);
                vec2 f = fract(p);
                vec2 u = f * f * (3.0 - 2.0 * f);
                return mix(
                    mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
                    mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
                    u.y
                );
            }

            void main() {
                // Rapidly rushing vertical water & aerated white foam ribbons!
                vec2 uvFast = vec2(vUv.x * 7.5, vUv.y * 3.2 + uTime * 2.8);
                vec2 uvSlow = vec2(vUv.x * 13.0, vUv.y * 5.0 + uTime * 4.1);
                float streak1 = noise(uvFast);
                float streak2 = noise(uvSlow + streak1 * 0.8);
                float rush = smoothstep(0.28, 0.82, streak1 * 0.6 + streak2 * 0.55);

                // Heavy frothy white foam at top lip and churning base
                float topFoam = smoothstep(0.80, 0.98, vUv.y);
                float baseFoam = 1.0 - smoothstep(0.0, 0.24, vUv.y);
                float foam = clamp(rush * 0.68 + topFoam * 0.85 + baseFoam * 0.95, 0.0, 1.0);

                // Luminous cyan-turquoise rushing water + sunlit Fresnel rim
                vec3 N = normalize(vNormal);
                vec3 V = normalize(vViewPos);
                float fresnel = pow(1.0 - abs(dot(N, V)), 2.2);
                vec3 waterCol = mix(vec3(0.08, 0.64, 0.90), vec3(0.38, 0.88, 0.98), streak1);
                vec3 col = mix(waterCol, vec3(0.95, 0.99, 1.0), foam);
                col += vec3(0.55, 0.92, 1.0) * fresnel * 0.35;

                // Feathered organic left/right edges so there is ZERO hard rectangular border!
                float edgeNoise = (streak2 - 0.5) * 0.14;
                float edgeX = smoothstep(0.0, 0.18, vUv.x + edgeNoise) * smoothstep(1.0, 0.82, vUv.x + edgeNoise);
                float edgeTop = 1.0 - smoothstep(0.94, 1.0, vUv.y);
                float alpha = edgeX * edgeTop * (0.72 + foam * 0.26);

                vec3 linCol = pow(max(col, 0.0), vec3(2.2));
                gl_FragColor = vec4(linCol, clamp(alpha, 0.0, 0.95));
            }
        `,
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide
    });
    const waterfall = new THREE.Mesh(wfGeo, wfMat);
    waterfall.scale.set(1.22, 1.16, 1.12);
    waterfall.position.set(0, 7.6, -40.2);
    root.add(waterfall);

    // Soft rising 3D waterfall mist spray puffs at the pond impact!
    const mistCanvas = document.createElement('canvas');
    mistCanvas.width = 64;
    mistCanvas.height = 64;
    const mctx = mistCanvas.getContext('2d');
    const mg = mctx.createRadialGradient(32, 32, 2, 32, 32, 32);
    mg.addColorStop(0, 'rgba(240, 252, 255, 0.72)');
    mg.addColorStop(0.5, 'rgba(185, 240, 255, 0.28)');
    mg.addColorStop(1, 'rgba(185, 240, 255, 0.0)');
    mctx.fillStyle = mg;
    mctx.fillRect(0, 0, 64, 64);
    const mistTex = new THREE.CanvasTexture(mistCanvas);

    const mistPuffs = [];
    for (let i = 0; i < 10; i++) {
        const sp = new THREE.Sprite(new THREE.SpriteMaterial({
            map: mistTex,
            transparent: true,
            depthWrite: false,
            opacity: 0.65
        }));
        const baseX = (i - 4.5) * 0.95;
        sp.position.set(baseX, 1.2, -36.5 + (i % 2) * 0.8);
        sp.scale.set(3.8, 3.0, 1);
        root.add(sp);
        mistPuffs.push({ sp, baseX, phase: i * 0.75 });
    }

    // 4. Authentic CC0 3D GLB Sanctuary Nature (GPU-Instanced Trees, Palms, Berry Bushes, Ferns, Rocks & Flowers!)
    const natureLoader = new GLTFLoader();
    const nDummy = new THREE.Object3D();
    function spawnChaoNature(url, targetHeight, placements, castShadow = true) {
        if (!placements.length) return;
        natureLoader.load(url, (gltf) => {
            gltf.scene.updateMatrixWorld(true);
            const box = new THREE.Box3().setFromObject(gltf.scene);
            const sz = new THREE.Vector3();
            const ctr = new THREE.Vector3();
            box.getSize(sz);
            box.getCenter(ctr);
            const s = targetHeight / Math.max(0.0001, sz.y);
            const normMat = new THREE.Matrix4()
                .makeScale(s, s, s)
                .multiply(new THREE.Matrix4().makeTranslation(-ctr.x, -box.min.y, -ctr.z));

            gltf.scene.traverse((child) => {
                if (!child.isMesh || !child.geometry) return;
                const g = child.geometry.clone();
                g.applyMatrix4(new THREE.Matrix4().multiplyMatrices(normMat, child.matrixWorld));
                g.computeVertexNormals();
                const srcMat = Array.isArray(child.material) ? child.material[0] : child.material;
                const mat = srcMat ? srcMat.clone() : new THREE.MeshStandardMaterial({ color: 0x30C842 });
                const mName = (mat.name || '').toLowerCase();
                mat.roughness = mName.includes('rock') ? 0.88 : 0.72;
                mat.metalness = 0.02;
                if (mName.includes('green') && !mName.includes('dark')) mat.color.setHex(0x34CE48);
                else if (mName.includes('darkgreen')) mat.color.setHex(0x1B9232);
                else if (mName.includes('wood')) mat.color.setHex(0x8E5830);
                else if (mName.includes('berry')) mat.color.setHex(0xFB7185);
                else if (mName.includes('rock')) mat.color.setHex(0x8E8478);

                const inst = new THREE.InstancedMesh(g, mat, placements.length);
                inst.castShadow = castShadow;
                inst.receiveShadow = true;
                for (let i = 0; i < placements.length; i++) {
                    const p = placements[i];
                    nDummy.position.set(p.x, p.y, p.z);
                    nDummy.rotation.set(p.rx || 0, p.ry || 0, p.rz || 0);
                    nDummy.scale.setScalar(p.s);
                    nDummy.updateMatrix();
                    inst.setMatrixAt(i, nDummy.matrix);
                }
                inst.instanceMatrix.needsUpdate = true;
                root.add(inst);
            });
        });
    }

    // 4A. 6 Interactive Fruit-Bearing 3D Chao Palms with REAL Shake Animation & Falling Fruits!
    const fruitTrees = [
        { x: -28, z: -6,  hasFruit: true, cooldown: 0, shakeTime: 0, shakeAmp: 0 },
        { x: 28,  z: -14, hasFruit: true, cooldown: 0, shakeTime: 0, shakeAmp: 0 },
        { x: -24, z: 26,  hasFruit: true, cooldown: 0, shakeTime: 0, shakeAmp: 0 },
        { x: -58, z: -24, hasFruit: true, cooldown: 0, shakeTime: 0, shakeAmp: 0 },
        { x: 56,  z: -26, hasFruit: true, cooldown: 0, shakeTime: 0, shakeAmp: 0 },
        { x: 24,  z: 56,  hasFruit: true, cooldown: 0, shakeTime: 0, shakeAmp: 0 }
    ];
    const droppedFruits = [];
    const leafPuffs = [];
    const fMat = new THREE.MeshStandardMaterial({ color: 0xFB7185, emissive: 0x9F1239, emissiveIntensity: 0.42, roughness: 0.22 });
    const fLeafMat = new THREE.MeshStandardMaterial({ color: 0x22C55E, roughness: 0.55 });
    const fGlowGeo = new THREE.RingGeometry(0.62, 0.88, 18);
    const fGlowMat = new THREE.MeshBasicMaterial({ color: 0xFDE047, transparent: true, opacity: 0.65, side: THREE.DoubleSide, depthWrite: false });
    const leafPuffGeo = new THREE.DodecahedronGeometry(0.28, 0);

    function createFruitMesh(scale = 1.0) {
        const fg = new THREE.Group();
        const body = new THREE.Mesh(new THREE.SphereGeometry(0.48, 14, 12), fMat);
        body.scale.set(1.0, 1.08, 1.0);
        body.castShadow = true;
        const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.07, 0.24, 6), new THREE.MeshStandardMaterial({ color: 0x713F12, roughness: 0.9 }));
        stem.position.y = 0.52;
        const leaf = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.42, 5), fLeafMat);
        leaf.position.set(0.16, 0.58, 0);
        leaf.rotation.z = -0.9;
        fg.add(body, stem, leaf);
        fg.scale.setScalar(scale);
        return fg;
    }

    for (let i = 0; i < fruitTrees.length; i++) {
        const ft = fruitTrees[i];
        const ty = getChaoGardenHeight(ft.x, ft.z);
        ft.y = ty;
        const pivot = new THREE.Group();
        pivot.position.set(ft.x, ty - 0.35, ft.z);
        pivot.rotation.y = i * 1.15;
        ft.pivot = pivot;
        root.add(pivot);

        const fruitGroup = new THREE.Group();
        const slots = [];
        for (let k = 0; k < 3; k++) {
            const a = (k / 3) * Math.PI * 2;
            const fm = createFruitMesh(1.1);
            fm.position.set(Math.cos(a) * 1.75, 9.2, Math.sin(a) * 1.75);
            fruitGroup.add(fm);
            slots.push(fm);
        }
        ft.fruitGroup = fruitGroup;
        ft.fruitSlots = slots;
        pivot.add(fruitGroup);
    }

    // Load PalmTree_1.glb once and clone into each interactive shaking fruit tree pivot!
    natureLoader.load('./assets/nature/PalmTree_1.glb', (gltf) => {
        gltf.scene.updateMatrixWorld(true);
        const box = new THREE.Box3().setFromObject(gltf.scene);
        const sz = new THREE.Vector3();
        const ctr = new THREE.Vector3();
        box.getSize(sz);
        box.getCenter(ctr);
        const s = 13.5 / Math.max(0.0001, sz.y);

        const template = gltf.scene.clone(true);
        template.traverse((child) => {
            if (!child.isMesh) return;
            child.castShadow = true;
            child.receiveShadow = true;
            const srcMat = Array.isArray(child.material) ? child.material[0] : child.material;
            const mat = srcMat ? srcMat.clone() : new THREE.MeshStandardMaterial({ color: 0x30C842 });
            const mName = (mat.name || '').toLowerCase();
            mat.roughness = 0.72;
            mat.metalness = 0.02;
            if (mName.includes('green') && !mName.includes('dark')) mat.color.setHex(0x34CE48);
            else if (mName.includes('darkgreen')) mat.color.setHex(0x1B9232);
            else if (mName.includes('wood')) mat.color.setHex(0x8E5830);
            child.material = mat;
        });
        template.scale.setScalar(s);
        template.position.set(-ctr.x * s, -box.min.y * s, -ctr.z * s);

        for (const ft of fruitTrees) {
            ft.pivot.add(template.clone(true));
        }
    });

    function shakeFruitTree(ft) {
        if (!ft || !ft.hasFruit) return false;
        ft.hasFruit = false;
        ft.cooldown = 16;
        ft.shakeTime = 1.15;
        ft.shakeAmp = 0.16;
        ft.fruitGroup.visible = false;

        // Burst of fluttering green leaf puffs from canopy!
        for (let k = 0; k < 10; k++) {
            const lf = new THREE.Mesh(leafPuffGeo, fLeafMat);
            const a = (k / 10) * Math.PI * 2 + Math.random() * 0.4;
            lf.position.set(ft.x + Math.cos(a) * 1.5, ft.y + 9.2 + Math.random() * 1.5, ft.z + Math.sin(a) * 1.5);
            root.add(lf);
            leafPuffs.push({
                mesh: lf,
                vx: Math.cos(a) * (2.5 + Math.random() * 2.5),
                vy: 1.5 + Math.random() * 2.0,
                vz: Math.sin(a) * (2.5 + Math.random() * 2.5),
                life: 1.2 + Math.random() * 0.5
            });
        }

        // Literally drop all 3 juicy fruits from the palm canopy with gravity & bounce!
        for (let k = 0; k < 3; k++) {
            const worldA = ft.pivot.rotation.y + (k / 3) * Math.PI * 2 + (Math.random() - 0.5) * 0.35;
            const sx = ft.x + Math.cos(worldA) * 1.9;
            const sz = ft.z + Math.sin(worldA) * 1.9;
            const sy = ft.y + 9.0;
            const fMesh = createFruitMesh(1.0);
            fMesh.position.set(sx, sy, sz);
            root.add(fMesh);

            const glow = new THREE.Mesh(fGlowGeo, fGlowMat.clone());
            glow.rotation.x = -Math.PI / 2;
            glow.position.set(sx, getChaoGardenHeight(sx, sz) + 0.08, sz);
            glow.visible = false;
            root.add(glow);

            droppedFruits.push({
                id: 'df_' + Date.now() + '_' + k + '_' + Math.floor(Math.random() * 999),
                mesh: fMesh,
                glow,
                x: sx,
                y: sy,
                z: sz,
                vx: Math.cos(worldA) * (2.8 + Math.random() * 2.2),
                vy: 2.2 + Math.random() * 1.8,
                vz: Math.sin(worldA) * (2.8 + Math.random() * 2.2),
                grounded: false,
                claimedBy: null,
                age: 0,
                kind: 'fruit_garden'
            });
        }
        return true;
    }

    function dropFruitAt(x, z, kind = 'fruit_garden') {
        const sy = getChaoGardenHeight(x, z) + 2.0;
        const fMesh = createFruitMesh(1.0);
        fMesh.position.set(x, sy, z);
        root.add(fMesh);
        const glow = new THREE.Mesh(fGlowGeo, fGlowMat.clone());
        glow.rotation.x = -Math.PI / 2;
        glow.position.set(x, getChaoGardenHeight(x, z) + 0.08, z);
        root.add(glow);
        const df = {
            id: 'df_' + Date.now() + '_' + Math.floor(Math.random() * 9999),
            mesh: fMesh,
            glow,
            x, y: sy, z,
            vx: 0, vy: 1.5, vz: 0,
            grounded: false,
            claimedBy: null,
            age: 0,
            kind
        };
        droppedFruits.push(df);
        return df;
    }

    function removeDroppedFruit(df) {
        const idx = droppedFruits.indexOf(df);
        if (idx >= 0) droppedFruits.splice(idx, 1);
        if (df.mesh && df.mesh.parent) df.mesh.parent.remove(df.mesh);
        if (df.glow && df.glow.parent) df.glow.parent.remove(df.glow);
    }

    // 4B. Lush Groves of 3D Broadleaf Shade Trees, Palms, Berry Bushes, Ferns, Sculpted Rocks & Wildflowers!
    const cTree1 = [], cTree2 = [], cPalm1 = [], cPalm2 = [];
    const cBush1 = [], cBushB = [], cFern = [], cRock1 = [], cRock2 = [], cFlower = [];
    for (let i = 0; i < 420; i++) {
        const ang = i * 2.39996;
        const rad = 24 + Math.pow(i / 420, 0.58) * (GARDEN_RADIUS - 42);
        const gx = Math.cos(ang) * rad;
        const gz = Math.sin(ang) * rad;
        // Keep lagoon, Black Market cottage, spawn plaza, and return portal clear!
        if (Math.hypot(gx, gz + 24) < 27) continue;
        if (Math.hypot(gx - 38, gz - 22) < 14) continue;
        if (Math.hypot(gx, gz - 12) < 11) continue;
        if (Math.hypot(gx, gz - 42) < 10) continue;
        const gy = getChaoGardenHeight(gx, gz);
        if (gy < 0.9) continue;

        if (i % 13 === 0 && cTree1.length + cTree2.length < 28) {
            const entry = { x: gx, y: gy - 0.4, z: gz, ry: i * 1.4, s: 0.85 + (i % 4) * 0.14 };
            if (i % 2 === 0) cTree1.push(entry); else cTree2.push(entry);
        } else if (i % 17 === 3 && cPalm1.length + cPalm2.length < 22) {
            const entry = { x: gx, y: gy - 0.4, z: gz, ry: i * 1.1, s: 0.85 + (i % 3) * 0.16 };
            if (i % 2 === 0) cPalm1.push(entry); else cPalm2.push(entry);
        } else if (i % 6 === 1 && cBush1.length + cBushB.length < 68) {
            const entry = { x: gx, y: gy - 0.16, z: gz, ry: i * 1.2, s: 0.78 + (i % 4) * 0.16 };
            if (i % 2 === 0) cBush1.push(entry); else cBushB.push(entry);
        } else if (i % 7 === 2 && cFern.length < 58) {
            cFern.push({ x: gx, y: gy - 0.1, z: gz, ry: i * 1.6, s: 0.85 + (i % 3) * 0.18 });
        } else if (i % 9 === 5 && cRock1.length + cRock2.length < 46) {
            const entry = { x: gx, y: gy - 0.25, z: gz, rx: (i % 3) * 0.06, ry: i * 1.3, s: 0.8 + (i % 4) * 0.22 };
            if (i % 2 === 0) cRock1.push(entry); else cRock2.push(entry);
        } else if (cFlower.length < 160) {
            cFlower.push({ x: gx, y: gy - 0.06, z: gz, ry: i * 0.9, s: 0.85 + (i % 4) * 0.16 });
        }
    }
    spawnChaoNature('./assets/nature/CommonTree_1.glb', 15.0, cTree1, true);
    spawnChaoNature('./assets/nature/CommonTree_2.glb', 14.5, cTree2, true);
    spawnChaoNature('./assets/nature/PalmTree_1.glb', 17.0, cPalm1, true);
    spawnChaoNature('./assets/nature/PalmTree_2.glb', 16.0, cPalm2, true);
    spawnChaoNature('./assets/nature/Bush_1.glb', 2.6, cBush1, true);
    spawnChaoNature('./assets/nature/BushBerries_1.glb', 2.7, cBushB, true);
    spawnChaoNature('./assets/nature/Plant_3.glb', 1.9, cFern, false);
    spawnChaoNature('./assets/nature/Rock_1.glb', 2.4, cRock1, true);
    spawnChaoNature('./assets/nature/Rock_2.glb', 2.5, cRock2, true);
    spawnChaoNature('./assets/nature/Flowers.glb', 1.1, cFlower, false);

    // 5. Whimsical SA2 Black Market Cottage Pavilion!
    const shopPos = new THREE.Vector3(38, getChaoGardenHeight(38, 22), 22);
    const shopGroup = buildBlackMarketCottage(textures);
    shopGroup.position.copy(shopPos);
    shopGroup.rotation.y = -Math.PI * 0.34;
    root.add(shopGroup);

    // 6. Glowing Green Hill Return Warp Portal at (0, y, 42)
    const portalPos = new THREE.Vector3(0, getChaoGardenHeight(0, 42), 42);
    const portalGroup = new THREE.Group();
    portalGroup.position.copy(portalPos);
    const pRing = new THREE.Mesh(
        new THREE.TorusGeometry(2.8, 0.3, 12, 24),
        new THREE.MeshStandardMaterial({ color: 0x22C55E, emissive: 0x15803D, roughness: 0.25 })
    );
    pRing.position.y = 3.4;
    const pDisc = new THREE.Mesh(
        new THREE.CircleGeometry(2.55, 22),
        new THREE.MeshBasicMaterial({ color: 0x86EFAC, transparent: true, opacity: 0.55, side: THREE.DoubleSide })
    );
    pDisc.position.y = 3.4;
    portalGroup.add(pRing, pDisc);
    root.add(portalGroup);

    // 7. Authentic 3D Chao GLB Loader + Live Autonomous Chao Entity Manager!
    let chaoGlbTemplate = null;
    let lastSyncedList = [];
    const chaoEntities = [];
    const chaoContainer = new THREE.Group();
    root.add(chaoContainer);

    const gltfLoader = new GLTFLoader();
    gltfLoader.load('./assets/chao.glb', (gltf) => {
        const model = gltf.scene;
        // Hide the baked 'ground' plane inside chao.glb so Chao stand cleanly on the garden grass!
        model.traverse((obj) => {
            if (obj.isMesh) {
                const matName = obj.material && obj.material.name ? obj.material.name.toLowerCase() : '';
                if (matName.includes('ground')) {
                    obj.visible = false;
                } else {
                    obj.castShadow = true;
                    obj.receiveShadow = true;
                }
            }
        });
        model.updateMatrixWorld(true);
        // Measure only visible Chao body meshes
        const box = new THREE.Box3();
        model.traverse((obj) => {
            if (obj.isMesh && obj.visible) box.expandByObject(obj);
        });
        const size = new THREE.Vector3();
        box.getSize(size);
        const targetH = 1.95;
        const scale = size.y > 0.001 ? targetH / size.y : 1.0;
        model.scale.setScalar(scale);
        model.updateMatrixWorld(true);
        const sb = new THREE.Box3();
        model.traverse((obj) => {
            if (obj.isMesh && obj.visible) sb.expandByObject(obj);
        });
        const center = new THREE.Vector3();
        sb.getCenter(center);
        model.position.set(-center.x, -sb.min.y, -center.z);
        chaoGlbTemplate = model;
        if (lastSyncedList.length > 0) syncChaoList(lastSyncedList);
    });

    function createArticulatedWingPair(wingTint, isDark) {
        const wingPair = new THREE.Group();
        const wingMat = new THREE.MeshStandardMaterial({
            color: wingTint,
            emissive: wingTint,
            emissiveIntensity: isDark ? 0.25 : 0.18,
            roughness: 0.32,
            metalness: 0.08,
            side: THREE.DoubleSide
        });

        const shape = new THREE.Shape();
        if (isDark) {
            // Swept SA2 Dark Chao bat/dragon wing!
            shape.moveTo(0, 0);
            shape.quadraticCurveTo(0.45, 0.55, 1.05, 0.62);
            shape.quadraticCurveTo(0.75, 0.18, 0.92, -0.18);
            shape.quadraticCurveTo(0.52, -0.04, 0.35, -0.32);
            shape.quadraticCurveTo(0.18, -0.12, 0, 0);
        } else {
            // Graceful SA2 Hero/Normal feathered wing!
            shape.moveTo(0, 0);
            shape.quadraticCurveTo(0.32, 0.62, 0.95, 0.54);
            shape.quadraticCurveTo(1.12, 0.22, 0.80, 0.04);
            shape.quadraticCurveTo(0.92, -0.18, 0.52, -0.26);
            shape.quadraticCurveTo(0.24, -0.22, 0, 0);
        }
        const wingGeo = new THREE.ExtrudeGeometry(shape, { depth: 0.06, bevelEnabled: true, bevelSize: 0.02, bevelThickness: 0.02, bevelSegments: 2 });
        wingGeo.translate(0, 0, -0.03);

        const leftPivot = new THREE.Group();
        leftPivot.position.set(0.28, 0.86, -0.34);
        const leftMesh = new THREE.Mesh(wingGeo, wingMat);
        leftMesh.castShadow = true;
        leftPivot.add(leftMesh);

        const rightPivot = new THREE.Group();
        rightPivot.position.set(-0.28, 0.86, -0.34);
        const rightMesh = new THREE.Mesh(wingGeo, wingMat);
        rightMesh.scale.x = -1;
        rightMesh.castShadow = true;
        rightPivot.add(rightMesh);

        wingPair.add(leftPivot, rightPivot);
        wingPair.userData.leftPivot = leftPivot;
        wingPair.userData.rightPivot = rightPivot;
        return wingPair;
    }

    function buildChaoInstance(data) {
        const g = new THREE.Group();
        const pal = VARIANT_PALETTES[data.variant] || VARIANT_PALETTES.normal;

        // Glossy two-tone SA2 Chao Egg
        if (data.stage === 'egg') {
            const egg = new THREE.Mesh(
                new THREE.SphereGeometry(0.76, 18, 16),
                new THREE.MeshStandardMaterial({
                    map: makeEggTexture(pal.eggA, pal.eggB),
                    roughness: 0.24,
                    metalness: 0.05
                })
            );
            egg.scale.set(0.92, 1.28, 0.92);
            egg.position.y = 0.96;
            egg.castShadow = true;
            g.add(egg);
            g.userData.isEgg = true;
            return g;
        }

        const isHero = (data.alignment || 0) >= 25;
        const isDark = (data.alignment || 0) <= -25;
        const isAdult = data.stage === 'adult';
        const hasWings = (data.fly || 1) >= 5;
        const bodyTint = isHero ? 0xFFFDF5 : isDark ? 0x3B4258 : pal.body;
        const tipTint = isHero ? 0x38BDF8 : isDark ? 0xF43F5E : pal.tip;
        const wingTint = isHero ? 0xE0F2FE : isDark ? 0x9333EA : pal.wing;
        const ballTint = isHero ? 0x38BDF8 : isDark ? 0xF43F5E : pal.ball;

        const bodyWrap = new THREE.Group();
        g.add(bodyWrap);
        g.userData.bodyWrap = bodyWrap;

        // Ground contact shadow disc (always stays on terrain below Chao, shrinks as it flies!)
        const shadowDisc = new THREE.Mesh(
            new THREE.CircleGeometry(0.78, 18),
            new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.22, depthWrite: false })
        );
        shadowDisc.rotation.x = -Math.PI / 2;
        g.add(shadowDisc);
        g.userData.shadowDisc = shadowDisc;

        // Fruit held right in front of the Chao during the dedicated 'omnomnom' eating animation!
        const heldFruit = createFruitMesh(0.72);
        heldFruit.position.set(0, 0.72, 0.76);
        heldFruit.visible = false;
        bodyWrap.add(heldFruit);
        g.userData.heldFruit = heldFruit;

        if (chaoGlbTemplate) {
            const clone = chaoGlbTemplate.clone(true);
            let emotionDot = null;
            clone.traverse((obj) => {
                if (!obj.isMesh || !obj.visible) return;
                const origMat = obj.material;
                if (!origMat) return;
                const m = origMat.clone();
                const name = (m.name || '').toLowerCase();
                // Preserve crisp SA2 Chao eyes untouched; tint body, belly, limbs, wings & emotion dot!
                if (name.includes('head') || name.includes('belly')) {
                    m.color.setHex(bodyTint);
                } else if (name.includes('feet') || name.includes('arm') || name.includes('tail')) {
                    m.color.setHex(tipTint);
                } else if (name.includes('wing')) {
                    // Replace static tiny GLB wings with larger articulated flapping wings at FLY >= 5!
                    if (hasWings) obj.visible = false;
                    else m.color.setHex(wingTint);
                } else if (name.includes('dot')) {
                    m.color.setHex(ballTint);
                    if (m.emissive) {
                        m.emissive.setHex(ballTint);
                        m.emissiveIntensity = 0.55;
                    }
                    emotionDot = obj;
                }
                if (typeof m.metalness === 'number' && m.metalness > 0.2) m.metalness = 0.1;
                if (typeof m.roughness === 'number' && m.roughness < 0.3) m.roughness = 0.38;
                m.needsUpdate = true;
                obj.material = m;
            });

            bodyWrap.add(clone);
            if (isAdult) bodyWrap.scale.setScalar(1.18);
            if (emotionDot) g.userData.emotionDot = emotionDot;

            // Articulated flapping wings grown at FLY >= 5!
            if (hasWings) {
                const wings = createArticulatedWingPair(wingTint, isDark);
                bodyWrap.add(wings);
                g.userData.wings = wings;
            }

            // Hero Halo or Dark Spike accent above head!
            if (isHero) {
                const halo = new THREE.Mesh(
                    new THREE.TorusGeometry(0.42, 0.05, 8, 22),
                    new THREE.MeshStandardMaterial({ color: 0xFEF08A, emissive: 0xFACC15, emissiveIntensity: 0.7 })
                );
                halo.rotation.x = Math.PI / 2;
                halo.position.y = isAdult ? 2.55 : 2.18;
                bodyWrap.add(halo);
                g.userData.accent = halo;
            } else if (isDark) {
                const spike = new THREE.Mesh(
                    new THREE.OctahedronGeometry(0.24, 0),
                    new THREE.MeshStandardMaterial({ color: 0xF43F5E, emissive: 0xE11D48, emissiveIntensity: 0.7 })
                );
                spike.position.y = isAdult ? 2.6 : 2.22;
                bodyWrap.add(spike);
                g.userData.accent = spike;
            }

            if (data.hat) {
                const hat = createChaoHatMesh(data.hat);
                hat.position.set(0, isAdult ? 1.88 : 1.56, 0);
                bodyWrap.add(hat);
            }
        }
        return g;
    }

    // Real sculpted 3D heart mesh for petting & omnomnom joy FX!
    const heartShape = new THREE.Shape();
    heartShape.moveTo(0, -0.22);
    heartShape.bezierCurveTo(0.26, -0.02, 0.34, 0.24, 0.16, 0.30);
    heartShape.bezierCurveTo(0.06, 0.34, 0, 0.24, 0, 0.18);
    heartShape.bezierCurveTo(0, 0.24, -0.06, 0.34, -0.16, 0.30);
    heartShape.bezierCurveTo(-0.34, 0.24, -0.26, -0.02, 0, -0.22);
    const heartGeo = new THREE.ExtrudeGeometry(heartShape, { depth: 0.08, bevelEnabled: true, bevelSize: 0.025, bevelThickness: 0.02, bevelSegments: 2 });
    heartGeo.center();

    const hearts = [];
    const crumbs = [];
    const heartMat = new THREE.MeshBasicMaterial({ color: 0xFB7185 });
    const crumbGeo = new THREE.SphereGeometry(0.085, 6, 6);
    const crumbMat = new THREE.MeshBasicMaterial({ color: 0xFDA4AF });
    const sparkMat = new THREE.MeshBasicMaterial({ color: 0xFDE047 });

    function spawnHeart(x, y, z) {
        const h = new THREE.Mesh(heartGeo, heartMat);
        h.position.set(x + (Math.random() - 0.5) * 1.1, y + 2.25, z + (Math.random() - 0.5) * 1.1);
        root.add(h);
        hearts.push({ mesh: h, life: 1.25, driftX: (Math.random() - 0.5) * 0.9, driftZ: (Math.random() - 0.5) * 0.9 });
    }

    function spawnCrumb(x, y, z, gold = false) {
        const m = new THREE.Mesh(crumbGeo, gold ? sparkMat : crumbMat);
        m.position.set(x, y, z);
        root.add(m);
        const a = Math.random() * Math.PI * 2;
        crumbs.push({
            mesh: m,
            vx: Math.cos(a) * (1.2 + Math.random() * 1.6),
            vy: 2.0 + Math.random() * 2.2,
            vz: Math.sin(a) * (1.2 + Math.random() * 1.6),
            life: 0.55 + Math.random() * 0.25
        });
    }

    function chaoVisualKey(d) {
        const tier = (d.alignment || 0) >= 25 ? 'H' : (d.alignment || 0) <= -25 ? 'D' : 'N';
        const wings = (d.fly || 1) >= 5 ? 'W' : 'n';
        return `${d.stage}|${d.variant}|${d.hat || ''}|${tier}|${wings}|${chaoGlbTemplate ? '1' : '0'}`;
    }

    function syncChaoList(chaoList) {
        lastSyncedList = chaoList || [];
        const existingById = new Map(chaoEntities.map((c) => [c.data.id, c]));
        const nextIds = new Set(lastSyncedList.map((d) => d.id));

        // Remove Chao no longer in list
        for (let i = chaoEntities.length - 1; i >= 0; i--) {
            if (!nextIds.has(chaoEntities[i].data.id)) {
                chaoContainer.remove(chaoEntities[i].mesh);
                chaoEntities.splice(i, 1);
            }
        }

        for (let i = 0; i < lastSyncedList.length; i++) {
            const data = lastSyncedList[i];
            const prev = existingById.get(data.id);
            const vKey = chaoVisualKey(data);

            // Fast path: if visual appearance hasn't changed, update data in-place with ZERO hitch!
            if (prev && prev.visualKey === vKey) {
                prev.data = data;
                continue;
            }

            if (prev) {
                chaoContainer.remove(prev.mesh);
                const idx = chaoEntities.indexOf(prev);
                if (idx >= 0) chaoEntities.splice(idx, 1);
            }

            const sx = prev ? prev.x : (Number.isFinite(data.pos_x) ? data.pos_x : (i - 1) * 5);
            const sz = prev ? prev.z : (Number.isFinite(data.pos_z) ? data.pos_z : 6 + (i % 3) * 3);
            const mesh = buildChaoInstance(data);
            const sy = getChaoGardenHeight(sx, sz);
            mesh.position.set(sx, sy, sz);
            chaoContainer.add(mesh);

            chaoEntities.push({
                data,
                visualKey: vKey,
                mesh,
                x: sx,
                y: sy,
                z: sz,
                yaw: prev ? prev.yaw : Math.random() * Math.PI * 2,
                targetX: sx,
                targetZ: sz,
                state: prev ? prev.state : 'idle',
                stateTimer: 1 + Math.random() * 2.5,
                moving: false,
                flying: false,
                flyHeight: 0,
                flyTimer: 6 + Math.random() * 6,
                excitedTimer: prev ? prev.excitedTimer : 0,
                petTimer: prev ? prev.petTimer : 0,
                eatTimer: prev ? prev.eatTimer : 0,
                eatBiteStage: 0,
                eatKind: 'fruit_garden',
                targetFruit: null,
                carried: prev ? prev.carried : false
            });
        }
    }

    function celebrateChao(chaoId) {
        const c = chaoEntities.find((x) => x.data.id === chaoId);
        if (!c) return;
        c.excitedTimer = 1.6;
        c.petTimer = 2.0;
        for (let i = 0; i < 4; i++) {
            spawnHeart(c.x, c.y, c.z);
        }
    }

    function startChaoEating(chaoId, kind = 'fruit_garden') {
        const c = chaoEntities.find((x) => x.data.id === chaoId);
        if (!c || c.mesh.userData.isEgg) return false;
        c.state = 'eating';
        c.eatTimer = 3.2;
        c.eatBiteStage = 0;
        c.eatKind = kind;
        c.moving = false;
        c.flying = false;
        c.targetFruit = null;
        if (c.mesh.userData.heldFruit) {
            c.mesh.userData.heldFruit.visible = true;
            c.mesh.userData.heldFruit.scale.setScalar(0.85);
        }
        return true;
    }

    let onChaoAteFruit = null;
    function setOnChaoAteFruit(fn) {
        onChaoAteFruit = fn;
    }

    return {
        root,
        pondWater,
        waterfall,
        fruitTrees,
        droppedFruits,
        shakeFruitTree,
        dropFruitAt,
        removeDroppedFruit,
        shopPos,
        portalPos,
        chaoEntities,
        syncChaoList,
        spawnHeart,
        spawnCrumb,
        celebrateChao,
        startChaoEating,
        setOnChaoAteFruit,
        getHeight: getChaoGardenHeight,
        getNormal: getChaoGardenNormal,
        update(dt, time, playerPos, carryInfo = null) {
            if (playerPos) {
                sun.target.position.set(playerPos.x, playerPos.y, playerPos.z);
                sun.position.set(playerPos.x + 65, playerPos.y + 110, playerPos.z + 52);
                grassUniforms.uPlayerPos.value.copy(playerPos);
            }
            grassUniforms.uWindTime.value = time;
            terrainUniforms.uTime.value = time;
            pondUniforms.uTime.value = time;
            wfUniforms.uTime.value = time;
            for (const m of mistPuffs) {
                const cycle = (time * 0.9 + m.phase) % 1.0;
                m.sp.position.y = 0.9 + cycle * 2.6;
                m.sp.position.x = m.baseX + Math.sin(time * 2.0 + m.phase) * 0.45;
                const sc = 2.6 + cycle * 2.4;
                m.sp.scale.set(sc, sc * 0.8, 1);
                m.sp.material.opacity = Math.sin(cycle * Math.PI) * 0.65;
            }
            pRing.rotation.z = time * 1.3;
            pDisc.material.opacity = 0.45 + Math.sin(time * 3.5) * 0.16;

            // Animate fruit palm shaking + regrowth!
            for (const ft of fruitTrees) {
                if (ft.shakeTime > 0) {
                    ft.shakeTime = Math.max(0, ft.shakeTime - dt);
                    const decay = ft.shakeTime / 1.15;
                    ft.pivot.rotation.z = Math.sin(time * 38) * ft.shakeAmp * decay;
                    ft.pivot.rotation.x = Math.cos(time * 29) * ft.shakeAmp * 0.6 * decay;
                } else {
                    ft.pivot.rotation.z = THREE.MathUtils.lerp(ft.pivot.rotation.z, 0, Math.min(1, dt * 8));
                    ft.pivot.rotation.x = THREE.MathUtils.lerp(ft.pivot.rotation.x, 0, Math.min(1, dt * 8));
                }
                if (!ft.hasFruit) {
                    ft.cooldown -= dt;
                    if (ft.cooldown <= 0) {
                        ft.hasFruit = true;
                        ft.fruitGroup.visible = true;
                    }
                }
            }

            // Update falling & resting dropped fruits on the ground!
            for (const df of droppedFruits) {
                df.age += dt;
                const gy = getChaoGardenHeight(df.x, df.z) + 0.45;
                if (!df.grounded) {
                    df.vy -= 22.0 * dt;
                    df.x += df.vx * dt;
                    df.y += df.vy * dt;
                    df.z += df.vz * dt;
                    df.mesh.rotation.x += dt * 4.5;
                    df.mesh.rotation.z += dt * 3.5;
                    if (df.y <= gy) {
                        df.y = gy;
                        if (Math.abs(df.vy) > 4.2) {
                            df.vy = -df.vy * 0.42;
                            df.vx *= 0.58;
                            df.vz *= 0.58;
                        } else {
                            df.vy = 0;
                            df.vx = 0;
                            df.vz = 0;
                            df.grounded = true;
                            df.mesh.rotation.set(0, 0, 0);
                            df.glow.visible = true;
                        }
                    }
                } else {
                    // Gentle enticing bob & shimmer ring so player & Chao notice the fruit!
                    df.y = gy + Math.sin(time * 3.0 + df.x) * 0.08;
                    df.mesh.rotation.y += dt * 1.1;
                    df.glow.position.set(df.x, gy - 0.36, df.z);
                    df.glow.scale.setScalar(0.95 + Math.sin(time * 4.2 + df.z) * 0.12);
                    df.glow.material.opacity = 0.42 + Math.sin(time * 4.2 + df.z) * 0.22;
                }
                df.mesh.position.set(df.x, df.y, df.z);
            }

            // Fluttering leaf puffs from shaken trees
            for (let i = leafPuffs.length - 1; i >= 0; i--) {
                const lf = leafPuffs[i];
                lf.life -= dt;
                lf.vy -= 4.5 * dt;
                lf.mesh.position.x += (lf.vx + Math.sin(time * 6 + i) * 1.1) * dt;
                lf.mesh.position.y += lf.vy * dt;
                lf.mesh.position.z += lf.vz * dt;
                lf.mesh.rotation.x += dt * 4;
                lf.mesh.rotation.y += dt * 3;
                lf.mesh.scale.setScalar(Math.max(0.01, lf.life));
                if (lf.life <= 0) {
                    root.remove(lf.mesh);
                    leafPuffs.splice(i, 1);
                }
            }

            // Autonomous adorable 3D Chao AI with CRAWL / WALK / FLY / CARRIED / PET / OMNOMNOM EAT states!
            for (const c of chaoEntities) {
                if (c.excitedTimer > 0) c.excitedTimer -= dt;
                if (c.petTimer > 0) c.petTimer -= dt;
                const bodyWrap = c.mesh.userData.bodyWrap;
                const wings = c.mesh.userData.wings;
                const shadowDisc = c.mesh.userData.shadowDisc;
                const heldFruit = c.mesh.userData.heldFruit;
                const baseScale = c.data.stage === 'adult' ? 1.18 : 1.0;

                if (c.mesh.userData.isEgg) {
                    c.mesh.rotation.z = Math.sin(time * 3.2 + c.x) * 0.08;
                    continue;
                }

                // --- STATE: CARRIED BY SONIC (just like SA2!) ---
                if (carryInfo && carryInfo.chaoId === c.data.id) {
                    c.state = 'carried';
                    c.carried = true;
                    c.flying = false;
                    c.flyHeight = 0;
                    c.moving = false;
                    c.x = carryInfo.x;
                    c.y = carryInfo.y;
                    c.z = carryInfo.z;
                    c.yaw = carryInfo.yaw;
                    c.mesh.position.set(c.x, c.y, c.z);
                    c.mesh.rotation.y = c.yaw;
                    if (bodyWrap) {
                        bodyWrap.position.y = 0;
                        bodyWrap.rotation.x = Math.sin(time * 8) * 0.08;
                        bodyWrap.rotation.z = Math.sin(time * 10) * 0.14;
                        bodyWrap.scale.setScalar(baseScale);
                    }
                    if (wings) {
                        const flap = Math.sin(time * 14) * 0.35;
                        wings.userData.leftPivot.rotation.y = -0.35 + flap;
                        wings.userData.rightPivot.rotation.y = 0.35 - flap;
                    }
                    if (shadowDisc) shadowDisc.visible = false;
                    if (heldFruit) heldFruit.visible = false;
                    continue;
                }
                c.carried = false;

                // --- STATE: DEDICATED EATING ("OMNOMNOM") ANIMATION! ---
                if (c.eatTimer > 0) {
                    c.state = 'eating';
                    c.eatTimer -= dt;
                    const groundH = getChaoGardenHeight(c.x, c.z);
                    c.flyHeight = THREE.MathUtils.lerp(c.flyHeight, 0, Math.min(1, dt * 8));
                    c.y = groundH + c.flyHeight;
                    c.mesh.position.set(c.x, c.y, c.z);
                    c.mesh.rotation.y = c.yaw;

                    // Rapid adorable chomping motion: sit low, nod head repeatedly, cheeks squash & stretch!
                    const chomp = Math.abs(Math.sin(time * 14));
                    const progress = 1.0 - c.eatTimer / 3.2;
                    if (bodyWrap) {
                        bodyWrap.position.y = -0.18;
                        bodyWrap.rotation.x = 0.24 + chomp * 0.22;
                        bodyWrap.rotation.z = Math.sin(time * 7) * 0.08;
                        const sx = baseScale * (1.0 + chomp * 0.10);
                        const sy = baseScale * (0.94 - chomp * 0.08);
                        bodyWrap.scale.set(sx, sy, sx);
                    }
                    if (heldFruit) {
                        heldFruit.visible = c.eatTimer > 0.35;
                        const biteScale = Math.max(0.18, (1.0 - progress * 0.85) * 0.85);
                        heldFruit.scale.setScalar(biteScale);
                        heldFruit.position.set(0, 0.72 + chomp * 0.08, 0.72 - chomp * 0.10);
                        heldFruit.rotation.z = Math.sin(time * 14) * 0.15;
                    }
                    if (wings) {
                        const flap = Math.sin(time * 10) * 0.22;
                        wings.userData.leftPivot.rotation.y = -0.3 + flap;
                        wings.userData.rightPivot.rotation.y = 0.3 - flap;
                    }
                    // Bite crumb bursts every 25% progress!
                    const stage = Math.min(4, Math.floor(progress * 4));
                    if (stage > c.eatBiteStage) {
                        c.eatBiteStage = stage;
                        for (let b = 0; b < 4; b++) spawnCrumb(c.x, c.y + 0.95, c.z, b === 0);
                    }
                    if (shadowDisc) {
                        shadowDisc.visible = true;
                        shadowDisc.position.set(0, 0.08, 0);
                        shadowDisc.scale.setScalar(1.0);
                    }
                    // Finished eating -> joyful jump + hearts + stat gain!
                    if (c.eatTimer <= 0) {
                        c.state = 'idle';
                        c.excitedTimer = 1.6;
                        if (heldFruit) heldFruit.visible = false;
                        if (bodyWrap) bodyWrap.scale.setScalar(baseScale);
                        for (let h = 0; h < 5; h++) spawnHeart(c.x, c.y, c.z);
                        if (onChaoAteFruit) onChaoAteFruit(c.data, c.eatKind);
                    }
                    continue;
                }

                // --- STATE: PETTED HAPPY REACTION ---
                if (c.petTimer > 0) {
                    c.state = 'petted';
                    const groundH = getChaoGardenHeight(c.x, c.z);
                    const hop = Math.abs(Math.sin(time * 15)) * 0.72;
                    c.flyHeight = THREE.MathUtils.lerp(c.flyHeight, 0, Math.min(1, dt * 8));
                    c.y = groundH + hop + c.flyHeight;
                    c.mesh.position.set(c.x, c.y, c.z);
                    c.mesh.rotation.y = c.yaw;
                    if (bodyWrap) {
                        bodyWrap.position.y = 0;
                        bodyWrap.rotation.x = -0.10 + Math.sin(time * 12) * 0.08;
                        bodyWrap.rotation.z = Math.sin(time * 13) * 0.18;
                        const sq = 1.0 + Math.sin(time * 15) * 0.09;
                        bodyWrap.scale.set(baseScale * (2 - sq), baseScale * sq, baseScale * (2 - sq));
                    }
                    if (wings) {
                        const flap = Math.sin(time * 22) * 0.55;
                        wings.userData.leftPivot.rotation.y = -0.35 + flap;
                        wings.userData.rightPivot.rotation.y = 0.35 - flap;
                    }
                    if (shadowDisc) {
                        shadowDisc.visible = true;
                        shadowDisc.position.set(0, -hop + 0.08, 0);
                        shadowDisc.scale.setScalar(Math.max(0.45, 1.0 - hop * 0.3));
                    }
                    continue;
                }

                const canWalk = (c.data.run || 1) >= 5;
                const canFly = (c.data.fly || 1) >= 5;

                // Autonomous Fruit Seeking: if a grounded fruit sits nearby, head straight to it and eat!
                if (!c.targetFruit || !droppedFruits.includes(c.targetFruit) || !c.targetFruit.grounded || (c.targetFruit.claimedBy && c.targetFruit.claimedBy !== c.data.id)) {
                    c.targetFruit = null;
                    let bestDf = null;
                    let bestDist = 26;
                    for (const df of droppedFruits) {
                        if (!df.grounded) continue;
                        if (df.claimedBy && df.claimedBy !== c.data.id) continue;
                        const d = Math.hypot(df.x - c.x, df.z - c.z);
                        if (d < bestDist) { bestDist = d; bestDf = df; }
                    }
                    if (bestDf) {
                        c.targetFruit = bestDf;
                        bestDf.claimedBy = c.data.id;
                        c.moving = true;
                    }
                }

                if (c.targetFruit) {
                    c.targetX = c.targetFruit.x;
                    c.targetZ = c.targetFruit.z;
                    c.moving = true;
                    c.state = 'seek_fruit';
                    const d = Math.hypot(c.targetX - c.x, c.targetZ - c.z);
                    if (d < 1.55) {
                        const kind = c.targetFruit.kind || 'fruit_garden';
                        removeDroppedFruit(c.targetFruit);
                        startChaoEating(c.data.id, kind);
                        continue;
                    }
                } else {
                    // Decide whether to fly (if FLY >= 5), crawl/walk, or rest!
                    c.flyTimer -= dt;
                    if (canFly && !c.flying && c.flyTimer <= 0) {
                        c.flying = true;
                        c.moving = true;
                        c.stateTimer = 4.5 + Math.random() * 4.0;
                        c.flyTimer = 9 + Math.random() * 8;
                        const ang = Math.random() * Math.PI * 2;
                        const rad = 10 + Math.random() * 52;
                        c.targetX = Math.cos(ang) * rad;
                        c.targetZ = Math.sin(ang) * rad;
                    }

                    c.stateTimer -= dt;
                    if (c.stateTimer <= 0) {
                        if (c.flying) {
                            c.flying = false;
                            c.moving = false;
                            c.stateTimer = 2.0 + Math.random() * 2.5;
                        } else {
                            c.moving = !c.moving;
                            c.stateTimer = c.moving ? (3.2 + Math.random() * 4.5) : (1.5 + Math.random() * 2.8);
                            if (c.moving) {
                                const ang = Math.random() * Math.PI * 2;
                                const rad = 8 + Math.random() * 56;
                                c.targetX = Math.cos(ang) * rad;
                                c.targetZ = Math.sin(ang) * rad;
                            }
                        }
                    }
                }

                if (c.moving) {
                    const dx = c.targetX - c.x;
                    const dz = c.targetZ - c.z;
                    const dist = Math.hypot(dx, dz);
                    if (dist < 1.2 && !c.targetFruit) {
                        c.moving = false;
                        c.flying = false;
                    } else if (dist > 0.01) {
                        const baseSpd = c.flying ? 6.2 : (canWalk ? 3.2 : 1.7);
                        const spd = baseSpd + Math.min(2.6, (c.data.run || 1) * 0.08);
                        c.x += (dx / dist) * spd * dt;
                        c.z += (dz / dist) * spd * dt;
                        c.yaw = Math.atan2(dx, dz);
                    }
                }

                // Update state label & locomotion animation!
                if (c.flying) c.state = 'fly';
                else if (c.moving) c.state = canWalk ? 'walk' : 'crawl';
                else c.state = 'idle';

                const groundH = getChaoGardenHeight(c.x, c.z);
                const inPond = groundH < 0.5 && !c.flying;
                const targetFlyH = c.flying ? (4.4 + Math.sin(time * 2.2 + c.x) * 1.1) : 0;
                c.flyHeight = THREE.MathUtils.lerp(c.flyHeight, targetFlyH, Math.min(1, dt * 3.5));

                const hop = c.excitedTimer > 0 ? Math.abs(Math.sin(time * 16)) * 0.8 : 0;
                let animBob = 0;
                if (c.flying) {
                    animBob = Math.sin(time * 5.0 + c.x) * 0.28;
                } else if (c.moving && canWalk) {
                    // Confident upright SA2 walking bounce!
                    animBob = Math.abs(Math.sin(time * 11 + c.x)) * 0.22;
                } else if (c.moving && !canWalk) {
                    // Cute low inchworm crawling scoot!
                    animBob = Math.abs(Math.sin(time * 7.5 + c.x)) * 0.08;
                } else {
                    animBob = Math.sin(time * 3.0 + c.x) * 0.04;
                }

                c.y = (inPond ? 0.32 + Math.sin(time * 4 + c.x) * 0.12 : groundH) + c.flyHeight + hop + animBob;
                c.mesh.position.set(c.x, c.y, c.z);
                c.mesh.rotation.y = c.yaw;

                if (bodyWrap) {
                    if (c.flying) {
                        bodyWrap.position.y = 0;
                        bodyWrap.rotation.x = 0.36;
                        bodyWrap.rotation.z = Math.sin(time * 4.5 + c.x) * 0.14;
                        bodyWrap.scale.setScalar(baseScale);
                    } else if (c.moving && !canWalk) {
                        // Crawling pose: pitched forward close to grass, inchworm stretch & side-to-side wiggle!
                        const inch = Math.sin(time * 7.5 + c.x);
                        bodyWrap.position.y = -0.22;
                        bodyWrap.rotation.x = 0.54 + inch * 0.10;
                        bodyWrap.rotation.z = Math.sin(time * 7.5 + c.x) * 0.16;
                        bodyWrap.scale.set(baseScale * (1.0 + inch * 0.06), baseScale * (0.92 - inch * 0.05), baseScale * (1.04 + inch * 0.08));
                    } else if (c.moving && canWalk) {
                        // Upright brisk waddle-walk!
                        bodyWrap.position.y = 0;
                        bodyWrap.rotation.x = 0.08;
                        bodyWrap.rotation.z = Math.sin(time * 11 + c.x) * 0.15;
                        bodyWrap.scale.setScalar(baseScale);
                    } else {
                        bodyWrap.position.y = 0;
                        bodyWrap.rotation.x = THREE.MathUtils.lerp(bodyWrap.rotation.x, 0, Math.min(1, dt * 8));
                        bodyWrap.rotation.z = THREE.MathUtils.lerp(bodyWrap.rotation.z, 0, Math.min(1, dt * 8));
                        bodyWrap.scale.setScalar(baseScale);
                    }
                }

                // Articulated flapping wings!
                if (wings) {
                    const flapSpeed = c.flying ? 22 : 4.2;
                    const flapAmp = c.flying ? 0.72 : 0.16;
                    const flap = Math.sin(time * flapSpeed + c.x) * flapAmp;
                    wings.userData.leftPivot.rotation.y = -0.28 + flap;
                    wings.userData.rightPivot.rotation.y = 0.28 - flap;
                }

                // Keep soft contact shadow right on the terrain below the Chao!
                if (shadowDisc) {
                    shadowDisc.visible = !inPond;
                    const airOffset = c.y - groundH;
                    shadowDisc.position.set(0, -airOffset + 0.08, 0);
                    shadowDisc.scale.setScalar(Math.max(0.32, 1.0 - airOffset * 0.09));
                }

                if (c.mesh.userData.accent) {
                    c.mesh.userData.accent.rotation.y = time * 2.2;
                }
            }

            // Floating 3D Hearts when petting or finishing food!
            for (let i = hearts.length - 1; i >= 0; i--) {
                const h = hearts[i];
                h.life -= dt;
                h.mesh.position.x += h.driftX * dt;
                h.mesh.position.z += h.driftZ * dt;
                h.mesh.position.y += dt * 2.2;
                h.mesh.rotation.y += dt * 3.8;
                const sc = Math.max(0.01, Math.min(1.0, h.life * 1.4));
                h.mesh.scale.setScalar(sc);
                if (h.life <= 0) {
                    root.remove(h.mesh);
                    hearts.splice(i, 1);
                }
            }

            // Rosy/gold food crumb bursts during 'omnomnom'!
            for (let i = crumbs.length - 1; i >= 0; i--) {
                const cr = crumbs[i];
                cr.life -= dt;
                cr.vy -= 14.0 * dt;
                cr.mesh.position.x += cr.vx * dt;
                cr.mesh.position.y += cr.vy * dt;
                cr.mesh.position.z += cr.vz * dt;
                cr.mesh.scale.setScalar(Math.max(0.01, cr.life * 1.6));
                if (cr.life <= 0) {
                    root.remove(cr.mesh);
                    crumbs.splice(i, 1);
                }
            }
        }
    };
}
