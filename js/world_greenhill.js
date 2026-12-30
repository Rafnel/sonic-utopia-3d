import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';
import { createWeatherSystem } from './weather.js';

// ============================================================================
// SONIC ADVENTURE WEB — 4-BIOME SEAMLESS OPEN WORLD (5,200 x 5,200)
// Center/West: Green Hill Grass · East: Volcanic Lava & Lavafalls
// North: Alpine Snow & Dynamic Snowfall · South: Rainforest Jungle & Rain
// ============================================================================

export const WORLD_RADIUS = 2600;

export function getBiomeWeights(x, z) {
    const r = Math.hypot(x, z);
    // Large central Green Hill heartland (r < 480) seamlessly transitioning into giant outer biomes (480 -> 880)
    const outer = Math.max(0, Math.min(1, (r - 480) / 400));
    const outerSmooth = outer * outer * (3 - 2 * outer);

    const nx = x / Math.max(1, r);
    const nz = z / Math.max(1, r);
    const eastAmt  = Math.max(0, Math.min(1, (nx - 0.16) / 0.56));
    const northAmt = Math.max(0, Math.min(1, (-nz - 0.16) / 0.56));
    const southAmt = Math.max(0, Math.min(1, (nz - 0.16) / 0.56));

    let lava   = outerSmooth * eastAmt * eastAmt * (3 - 2 * eastAmt);
    let snow   = outerSmooth * northAmt * northAmt * (3 - 2 * northAmt);
    let jungle = outerSmooth * southAmt * southAmt * (3 - 2 * southAmt);

    const sum = lava + snow + jungle;
    if (sum > 1) {
        lava /= sum;
        snow /= sum;
        jungle /= sum;
    }
    const grass = Math.max(0, 1 - (lava + snow + jungle));
    return { grass, lava, snow, jungle };
}

export function getBiomeName(x, z) {
    const w = getBiomeWeights(x, z);
    if (w.lava > 0.48) return 'MAGMA VOLCANO';
    if (w.snow > 0.48) return 'FROST SUMMIT';
    if (w.jungle > 0.48) return 'EMERALD JUNGLE';
    return 'GREEN HILL';
}

export const WORLD_POIS = [
    { id: 'spawn',   name: 'Green Hill Plaza',       biome: 'grass',  x: 0,     z: 12,    icon: '🌿' },
    { id: 'portal',  name: 'Chao Garden Portal',     biome: 'grass',  x: 18,    z: 10,    icon: '🥚' },
    { id: 'volcano', name: 'Mount Magma & Lavafalls',biome: 'lava',   x: 1580,  z: -80,   icon: '🌋' },
    { id: 'crater',  name: 'Magma Speed Crater',     biome: 'lava',   x: 1560,  z: 480,   icon: '🔥' },
    { id: 'cinder',  name: 'Cinder Cone Ridge',      biome: 'lava',   x: 1960,  z: -260,  icon: '☄️' },
    { id: 'halfpipe',name: 'Obsidian Half-Pipe',     biome: 'lava',   x: 740,   z: -220,  icon: '⚡' },
    { id: 'summit',  name: 'Frost Summit Peak',      biome: 'snow',   x: 0,     z: -1820, icon: '❄️' },
    { id: 'glacier', name: 'Glacier Crystal Valley', biome: 'snow',   x: -460,  z: -1180, icon: '💎' },
    { id: 'alpine',  name: 'Snowpine Ridge',         biome: 'snow',   x: 0,     z: -980,  icon: '🏔️' },
    { id: 'jungle',  name: 'Rainforest Temple Arch', biome: 'jungle', x: 0,     z: 1060,  icon: '🌴' },
    { id: 'dunes',   name: 'Emerald Jungle Summit',  biome: 'jungle', x: 0,     z: 1780,  icon: '🌧️' },
    { id: 'mesa',    name: 'West Grand Plateau',     biome: 'grass',  x: -1520, z: -340,  icon: '🗿' },
    { id: 'out_gh',  name: 'Green Hill Outpost',     biome: 'grass',  x: 140,   z: -180,  icon: '🛡️' },
    { id: 'out_lava',name: 'Magma Crater Outpost',   biome: 'lava',   x: 1260,  z: 260,   icon: '🛡️' },
    { id: 'out_snow',name: 'Glacier Valley Outpost', biome: 'snow',   x: -380,  z: -1240, icon: '🛡️' },
    { id: 'out_jng', name: 'Jungle Temple Outpost',  biome: 'jungle', x: 140,   z: 1260,  icon: '🛡️' }
];

export const TIME_TRIAL_COURSES = [
    {
        id: 'gh_speedway',
        name: 'Green Hill Speedway',
        biome: 'grass',
        icon: '🌿',
        sMs: 14000, aMs: 20000, bMs: 28000,
        start: [0, -24],
        checkpoints: [[0, -160], [0, -320], [0, -490]],
        finish: [0, -680]
    },
    {
        id: 'lava_magma_run',
        name: 'Magma Rim Run',
        biome: 'lava',
        icon: '🌋',
        sMs: 18000, aMs: 25000, bMs: 34000,
        start: [1220, -80],
        checkpoints: [[1340, -340], [1580, -430], [1820, -330]],
        finish: [1930, -80]
    },
    {
        id: 'snow_slalom',
        name: 'Frost Summit Slalom',
        biome: 'snow',
        icon: '❄️',
        sMs: 17000, aMs: 24000, bMs: 33000,
        start: [0, -1760],
        checkpoints: [[-140, -1560], [140, -1360], [-110, -1160]],
        finish: [0, -980]
    },
    {
        id: 'jungle_dash',
        name: 'Emerald Jungle Dash',
        biome: 'jungle',
        icon: '🌴',
        sMs: 16000, aMs: 22000, bMs: 30000,
        start: [0, 1020],
        checkpoints: [[0, 1210], [0, 1400], [0, 1590]],
        finish: [0, 1780]
    }
];

// Smooth analytical heightfield across a MASSIVE 5,200 x 5,200 4-Biome Island (ZERO inland water!)
export function getGreenHillHeight(x, z) {
    // 1. Flat welcoming spawn plaza around (0, 8)
    const distSpawn = Math.hypot(x, z - 8);
    const spawnBlend = Math.min(1, Math.max(0, (distSpawn - 28) / 34));

    // 2. Sweeping Sonic Utopia rolling hills across the entire 5,200 x 5,200 island
    let h =
        Math.sin(x * 0.0085) * Math.cos(z * 0.0080) * 18 +
        Math.sin((x + z) * 0.0048) * 14 +
        Math.cos(x * 0.022 - z * 0.018) * 5.2 +
        17.5;

    // 3. Grand North-South & East-West High-Speed Corridors (carved for 100+ MPH cross-continent runs!)
    const nsDist = Math.abs(x);
    if (z < 2050 && z > -2100 && nsDist < 48) {
        const cFactor = Math.max(0, 1 - nsDist / 48);
        const target = 7.5 + Math.sin(z * 0.008) * 5.0;
        h = h * (1 - cFactor * 0.85) + target * (cFactor * 0.85);
    }
    const ewDist = Math.abs(z - 10);
    if (Math.abs(x) < 2100 && Math.abs(x) > 40 && ewDist < 44) {
        const cFactor = Math.max(0, 1 - ewDist / 44);
        const target = 8.0 + Math.sin(x * 0.0085) * 4.8;
        h = h * (1 - cFactor * 0.82) + target * (cFactor * 0.82);
    }

    // 4. Inner East Speed Bowl around (180, -90)
    {
        const bx = (x - 180) / 72;
        const bz = (z + 90) / 84;
        const bDist = Math.hypot(bx, bz);
        if (bDist < 1.35) {
            const bowlProfile = bDist < 0.72
                ? 2.8 + 14 * (bDist / 0.72) ** 2
                : Math.sin(((bDist - 0.72) / 0.63) * Math.PI) * 26 + 16;
            const blend = Math.max(0, 1 - Math.max(0, bDist - 0.9) / 0.45);
            h = h * (1 - blend) + bowlProfile * blend;
        }
    }

    // 5. East Obsidian Half-Pipe Skatepark Canyon around (740, -220)
    {
        const hx = (x - 740) / 135;
        const hz = (z + 220) / 210;
        const hDist = Math.hypot(hx, hz);
        if (hDist < 1.25) {
            const wall = Math.pow(Math.min(1, Math.abs(hx)), 2.2) * 48;
            const pipeProfile = 4.5 + wall;
            const blend = Math.max(0, 1 - Math.max(0, hDist - 0.75) / 0.5);
            h = h * (1 - blend) + pipeProfile * blend;
        }
    }

    // 5B. Mount Magma Volcano Caldera Peak at (1580, -80) — colossal Skyrim-style East horizon volcano!
    {
        const vDist = Math.hypot((x - 1580) / 310, (z + 80) / 310);
        if (vDist < 1.25) {
            let cone = 124 * Math.pow(Math.max(0, 1 - vDist / 1.25), 1.15);
            if (vDist < 0.24) {
                cone -= (1 - vDist / 0.24) * 20; // Sunken molten caldera bowl at summit
            }
            h = Math.max(h, 14 + cone);
        }
    }

    // 6. West Checkerboard Mesa Chain: Inner (-220, -110), Towering (-680, -210), & Far West Grand Plateau (-1520, -340)!
    {
        const m1 = Math.hypot((x + 220) / 80, (z + 110) / 80);
        if (m1 < 1.2) {
            const p1 = m1 < 0.55 ? 36 : 36 * (1 - (m1 - 0.55) / 0.65);
            h = Math.max(h, p1);
        }
        const m2 = Math.hypot((x + 680) / 130, (z + 210) / 130);
        if (m2 < 1.2) {
            const p2 = m2 < 0.52 ? 58 : 58 * (1 - (m2 - 0.52) / 0.68);
            h = Math.max(h, p2);
        }
        const m3 = Math.hypot((x + 1520) / 220, (z + 340) / 200);
        if (m3 < 1.2) {
            const p3 = m3 < 0.54 ? 76 : 76 * (1 - (m3 - 0.54) / 0.66);
            h = Math.max(h, p3);
        }
    }

    // 7. North Snowpine Ridge (0, -980) & Frost Summit Alpine Mega-Peak (0, -1820)!
    {
        const nDist = Math.hypot(x / 210, (z + 980) / 170);
        if (nDist < 1.18) {
            h += 68 * Math.pow(Math.max(0, 1 - nDist / 1.18), 1.3);
        }
        const nFar = Math.hypot(x / 320, (z + 1820) / 270);
        if (nFar < 1.22) {
            h += 116 * Math.pow(Math.max(0, 1 - nFar / 1.22), 1.25);
        }
    }

    // 8. South Jungle Foothills (±460, +520) & Far South Emerald Jungle Peaks (±1050, +1320) & (0, +1780)!
    {
        const seDist = Math.hypot((x - 460) / 170, (z - 520) / 170);
        if (seDist < 1.2) h += 44 * Math.pow(Math.max(0, 1 - seDist / 1.2), 1.4);
        const swDist = Math.hypot((x + 480) / 170, (z - 500) / 170);
        if (swDist < 1.2) h += 42 * Math.pow(Math.max(0, 1 - swDist / 1.2), 1.4);
        const sFarE = Math.hypot((x - 1050) / 240, (z - 1320) / 240);
        if (sFarE < 1.2) h += 64 * Math.pow(Math.max(0, 1 - sFarE / 1.2), 1.35);
        const sFarW = Math.hypot((x + 1050) / 240, (z - 1320) / 240);
        if (sFarW < 1.2) h += 64 * Math.pow(Math.max(0, 1 - sFarW / 1.2), 1.35);
        const sPeak = Math.hypot(x / 270, (z - 1780) / 230);
        if (sPeak < 1.2) h += 78 * Math.pow(Math.max(0, 1 - sPeak / 1.2), 1.3);
    }

    // 9. Far East Super-Speed Magma Crater Bowl (1560, 480) & Outer NE/NW Highland Peaks (±1280, -1180)!
    {
        const eb = Math.hypot((x - 1560) / 250, (z - 480) / 250);
        if (eb < 1.25) {
            const prof = eb < 0.72
                ? 4.0 + 22 * (eb / 0.72) ** 2
                : Math.sin(((eb - 0.72) / 0.53) * Math.PI) * 44 + 26;
            const blend = Math.max(0, 1 - Math.max(0, eb - 0.85) / 0.4);
            h = h * (1 - blend) + prof * blend;
        }
        const neDist = Math.hypot((x - 560) / 160, (z + 620) / 160);
        if (neDist < 1.15) h += 48 * Math.pow(Math.max(0, 1 - neDist / 1.15), 1.35);
        const nwDist = Math.hypot((x + 560) / 160, (z + 620) / 160);
        if (nwDist < 1.15) h += 50 * Math.pow(Math.max(0, 1 - nwDist / 1.15), 1.35);
        const neFar = Math.hypot((x - 1280) / 260, (z + 1180) / 260);
        if (neFar < 1.2) h += 74 * Math.pow(Math.max(0, 1 - neFar / 1.2), 1.35);
        const nwFar = Math.hypot((x + 1280) / 260, (z + 1180) / 260);
        if (nwFar < 1.2) h += 76 * Math.pow(Math.max(0, 1 - nwFar / 1.2), 1.35);
    }

    // 9B. Extra Volcanic Cinder Cones & Rolling Lava Hills (East Lava) + Alpine Snow Peaks & Glacier Ridges (North Snow)!
    {
        // East Lava rolling hills & cinder cones for big jumps and high-speed carving
        const lavaHills = [
            [1060, -380, 165, 52],
            [1140,  260, 175, 48],
            [1960, -260, 190, 62],
            [1940,  340, 185, 56],
            [1340, -680, 170, 54],
            [1320,  860, 175, 48],
            [2160,   40, 180, 58]
        ];
        for (const [lx, lz, lr, lh] of lavaHills) {
            const d = Math.hypot((x - lx) / lr, (z - lz) / lr);
            if (d < 1.2) h += lh * Math.pow(Math.max(0, 1 - d / 1.2), 1.35);
        }

        // North Snow alpine peaks, ski hills & twin glacier ridges
        const snowHills = [
            [-460, -1180, 195, 62],
            [ 460, -1180, 195, 62],
            [-580, -1720, 220, 78],
            [ 580, -1720, 220, 78],
            [-260, -1420, 150, 44],
            [ 260, -1420, 150, 44],
            [-920, -1480, 210, 68],
            [ 920, -1480, 210, 68]
        ];
        for (const [sx, sz, sr, sh] of snowHills) {
            const d = Math.hypot((x - sx) / sr, (z - sz) / sr);
            if (d < 1.2) h += sh * Math.pow(Math.max(0, 1 - d / 1.2), 1.35);
        }
    }

    // Guarantee ZERO inland water anywhere inside the island!
    h = Math.max(1.2, h);

    // 10. Clean coastal beach drop-off ONLY at the outer island rim (r = 2480 -> 2600)
    const rimDist = Math.hypot(x, z);
    if (rimDist > WORLD_RADIUS - 120) {
        const t = Math.min(1, (rimDist - (WORLD_RADIUS - 120)) / 124);
        h = h * (1 - t) + (-14) * t;
    }

    // Blend spawn plaza cleanly to y = 2.0
    return 2.0 * (1 - spawnBlend) + h * spawnBlend;
}

export function getGreenHillNormal(x, z, out = new THREE.Vector3()) {
    const eps = 0.65;
    const hL = getGreenHillHeight(x - eps, z);
    const hR = getGreenHillHeight(x + eps, z);
    const hD = getGreenHillHeight(x, z - eps);
    const hU = getGreenHillHeight(x, z + eps);
    out.set(hL - hR, 2 * eps, hD - hU).normalize();
    return out;
}

function createPalmTree(textures, scale = 1) {
    const g = new THREE.Group();
    const trunkMat = new THREE.MeshStandardMaterial({
        map: textures.palmBark,
        bumpMap: textures.palmBark,
        bumpScale: 0.18,
        roughness: 0.86
    });
    const segs = 8;
    let curY = 0;
    let curX = 0;
    for (let i = 0; i < segs; i++) {
        const rBot = (0.72 - i * 0.052) * scale;
        const rTop = (0.64 - i * 0.052) * scale;
        const segH = 1.9 * scale;
        const mesh = new THREE.Mesh(new THREE.CylinderGeometry(rTop, rBot, segH, 9), trunkMat);
        mesh.position.set(curX, curY + segH * 0.5, 0);
        mesh.rotation.z = -0.052 * i;
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        g.add(mesh);
        curY += segH * 0.94;
        curX += 0.13 * i * scale;
    }

    // Realistic alpha-masked feathered tropical palm fronds (individual serrated leaflets!)
    const frondMat = new THREE.MeshStandardMaterial({
        map: textures.palmFrond,
        alphaTest: 0.42,
        roughness: 0.54,
        metalness: 0.02,
        side: THREE.DoubleSide
    });
    const frondGeo = new THREE.PlaneGeometry(3.5 * scale, 8.2 * scale, 2, 8);
    const fPos = frondGeo.attributes.position;
    for (let i = 0; i < fPos.count; i++) {
        const x = fPos.getX(i);
        const y = fPos.getY(i);
        const t = (y + 4.1 * scale) / (8.2 * scale); // 0 at base -> 1 at tip
        // Rise gracefully at base then arch & droop smoothly downward toward the tip!
        const archZ = -Math.sin(t * Math.PI * 0.70) * 1.35 * scale + t * t * 3.15 * scale;
        const vFold = Math.abs(x) * 0.18;
        fPos.setXYZ(i, x, t * 8.2 * scale, archZ + vFold);
    }
    frondGeo.computeVertexNormals();

    const crown = new THREE.Group();
    crown.position.set(curX, curY, 0);
    // 12 lush layered feathered fronds (upper sunlit crown + lower drooping tier)
    for (let i = 0; i < 12; i++) {
        const ang = (i / 12) * Math.PI * 2 + (i % 2) * 0.16;
        const frond = new THREE.Mesh(frondGeo, frondMat);
        frond.rotation.order = 'YXZ';
        frond.rotation.y = ang;
        frond.rotation.x = Math.PI * (i % 2 === 0 ? 0.34 : 0.50);
        frond.castShadow = true;
        crown.add(frond);
    }
    const cocoMat = new THREE.MeshStandardMaterial({ color: 0x6E3712, roughness: 0.72 });
    for (let i = 0; i < 4; i++) {
        const a = (i / 4) * Math.PI * 2;
        const c = new THREE.Mesh(new THREE.SphereGeometry(0.42 * scale, 8, 8), cocoMat);
        c.position.set(Math.cos(a) * 0.62 * scale, -0.42 * scale, Math.sin(a) * 0.62 * scale);
        crown.add(c);
    }
    g.add(crown);
    return g;
}

function createIslandTree(textures, scale = 1) {
    const g = new THREE.Group();
    const barkMat = new THREE.MeshStandardMaterial({
        map: textures.palmBark,
        color: 0x8F6542,
        roughness: 0.9
    });
    // Tapered main trunk + 3 natural forked boughs
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.55 * scale, 0.95 * scale, 5.4 * scale, 8), barkMat);
    trunk.position.y = 2.7 * scale;
    trunk.castShadow = true;
    trunk.receiveShadow = true;
    g.add(trunk);

    const leafMatTop = new THREE.MeshStandardMaterial({
        map: textures.leafCluster,
        alphaTest: 0.42,
        color: 0xB8F596,
        roughness: 0.62,
        side: THREE.DoubleSide
    });
    const leafMatMid = new THREE.MeshStandardMaterial({
        map: textures.leafCluster,
        alphaTest: 0.42,
        color: 0x7AE068,
        roughness: 0.66,
        side: THREE.DoubleSide
    });

    const cardGeo = new THREE.PlaneGeometry(5.6 * scale, 5.6 * scale);
    const canopyOffsets = [
        [0, 6.8, 0, 1.15, true],
        [2.2, 5.8, 1.4, 0.95, true],
        [-2.3, 5.7, 1.1, 0.95, true],
        [1.1, 5.9, -2.2, 0.95, false],
        [-1.6, 5.6, -1.9, 0.9, false],
        [0, 5.0, 2.4, 0.88, false],
        [2.6, 4.9, -0.8, 0.85, false],
        [-2.5, 4.9, -0.4, 0.85, false]
    ];
    for (let i = 0; i < canopyOffsets.length; i++) {
        const [cx, cy, cz, cs, top] = canopyOffsets[i];
        const mat = top ? leafMatTop : leafMatMid;
        // Crossed foliage cards so canopy looks full and lush from every 3D angle!
        for (let k = 0; k < 2; k++) {
            const card = new THREE.Mesh(cardGeo, mat);
            card.position.set(cx * scale, cy * scale, cz * scale);
            card.rotation.y = (i * 0.7) + k * (Math.PI * 0.5);
            card.rotation.x = (k === 0 ? 0.22 : -0.18);
            card.scale.setScalar(cs);
            card.castShadow = true;
            g.add(card);
        }
    }
    return g;
}

// Custom lush 5-blade curved grass clump geometry (stores height in UV.y for sunlit Breath-of-the-Wild shader!)
function createGrassClumpGeometry() {
    const positions = [];
    const uvs = [];
    const blades = 5;
    for (let b = 0; b < blades; b++) {
        const ang = (b / blades) * Math.PI * 2 + (b % 2) * 0.25;
        const cosA = Math.cos(ang);
        const sinA = Math.sin(ang);
        const perpX = -sinA;
        const perpZ = cosA;
        // Slight offset from clump center so the 5 blades form a rich, wide tuft!
        const ox = cosA * (0.16 + (b % 2) * 0.14);
        const oz = sinA * (0.16 + (b % 2) * 0.14);

        const w0 = 0.15;
        const w1 = 0.09;
        const h1 = 0.56 + (b % 3) * 0.10;
        const h2 = 1.15 + (b % 3) * 0.22;
        const bend1 = 0.16;
        const bend2 = 0.46;

        const p0L = [ox + perpX * w0, 0, oz + perpZ * w0];
        const p0R = [ox - perpX * w0, 0, oz - perpZ * w0];
        const p1L = [ox + cosA * bend1 + perpX * w1, h1, oz + sinA * bend1 + perpZ * w1];
        const p1R = [ox + cosA * bend1 - perpX * w1, h1, oz + sinA * bend1 - perpZ * w1];
        const p2T = [ox + cosA * bend2, h2, oz + sinA * bend2];

        const pushTri = (a, bPt, c, va, vb, vc) => {
            positions.push(...a, ...bPt, ...c);
            uvs.push(0.5, va, 0.5, vb, 0.5, vc);
        };
        pushTri(p0L, p0R, p1R, 0.0, 0.0, 0.5);
        pushTri(p0L, p1R, p1L, 0.0, 0.5, 0.5);
        pushTri(p1L, p1R, p2T, 0.5, 0.5, 1.0);
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    return geo;
}

// Mid-distance 3-blade tapered grass clump (fast vertex count, seamless match with 5-blade near clumps!)
function createMidGrassClumpGeometry() {
    const positions = [];
    const uvs = [];
    const blades = 3;
    for (let b = 0; b < blades; b++) {
        const ang = (b / blades) * Math.PI * 2 + 0.3;
        const cosA = Math.cos(ang), sinA = Math.sin(ang);
        const px = -sinA, pz = cosA;
        const ox = cosA * 0.24, oz = sinA * 0.24;
        const lean = 0.38;
        const h = 1.28 + (b % 2) * 0.22;
        const w0 = 0.24;
        const x0L = ox - px * w0, z0L = oz - pz * w0;
        const x0R = ox + px * w0, z0R = oz + pz * w0;
        const x2 = ox + cosA * lean, z2 = oz + sinA * lean;
        positions.push(x0L, 0, z0L,  x0R, 0, z0R,  x2, h, z2);
        uvs.push(0, 0,  1, 0,  0.5, 1);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    return geo;
}

// Far-horizon 2-triangle crossed grass tuft (ultra-fast GPU horizon carpet out to 555u!)
function createFarGrassClumpGeometry() {
    const w = 0.56;
    const h = 1.48;
    const positions = [
        -w, 0, 0,   w, 0, 0,   0, h, 0,
         0, 0, -w,  0, 0, w,   0, h, 0
    ];
    const uvs = [
        0, 0,  1, 0,  0.5, 1,
        0, 0,  1, 0,  0.5, 1
    ];
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    return geo;
}

function createSunflower(scale = 1) {
    const g = new THREE.Group();
    const stem = new THREE.Mesh(
        new THREE.CylinderGeometry(0.16 * scale, 0.2 * scale, 3.4 * scale, 6),
        new THREE.MeshStandardMaterial({ color: 0x16A34A, roughness: 0.7 })
    );
    stem.position.y = 1.7 * scale;
    g.add(stem);

    const head = new THREE.Group();
    head.position.y = 3.5 * scale;
    const center = new THREE.Mesh(
        new THREE.CylinderGeometry(0.75 * scale, 0.75 * scale, 0.32 * scale, 12),
        new THREE.MeshStandardMaterial({ color: 0x78350F, roughness: 0.75 })
    );
    center.rotation.x = Math.PI / 2;
    head.add(center);

    const petalMat = new THREE.MeshStandardMaterial({ color: 0xFACC15, emissive: 0x422006, roughness: 0.5 });
    for (let i = 0; i < 10; i++) {
        const a = (i / 10) * Math.PI * 2;
        const p = new THREE.Mesh(new THREE.SphereGeometry(0.4 * scale, 6, 6), petalMat);
        p.scale.set(1, 1, 0.35);
        p.position.set(Math.cos(a) * 0.98 * scale, Math.sin(a) * 0.98 * scale, 0);
        head.add(p);
    }
    g.add(head);
    return g;
}

function createMotobug() {
    const g = new THREE.Group();
    const shell = new THREE.Mesh(
        new THREE.SphereGeometry(1.4, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.62),
        new THREE.MeshStandardMaterial({ color: 0xDC2626, roughness: 0.38, metalness: 0.22 })
    );
    shell.position.y = 0.6;
    shell.scale.set(1, 0.95, 1.35);
    g.add(shell);

    const stripe = new THREE.Mesh(
        new THREE.BoxGeometry(0.35, 0.9, 3.0),
        new THREE.MeshStandardMaterial({ color: 0x1E293B })
    );
    stripe.position.set(0, 1.05, 0);
    g.add(stripe);

    const wheel = new THREE.Mesh(
        new THREE.CylinderGeometry(0.85, 0.85, 0.9, 12),
        new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.8 })
    );
    wheel.rotation.z = Math.PI / 2;
    wheel.position.set(0, 0.85, 0.2);
    g.add(wheel);

    const eyeMat = new THREE.MeshStandardMaterial({ color: 0xFACC15, emissive: 0xCA8A04 });
    [-0.5, 0.5].forEach((ex) => {
        const eye = new THREE.Mesh(new THREE.SphereGeometry(0.26, 8, 8), eyeMat);
        eye.position.set(ex, 1.15, 1.65);
        g.add(eye);
    });
    return g;
}

function createBuzzer() {
    const g = new THREE.Group();
    const body = new THREE.Mesh(
        new THREE.SphereGeometry(1.05, 14, 10),
        new THREE.MeshStandardMaterial({ color: 0x2563EB, metalness: 0.35, roughness: 0.32 })
    );
    body.scale.set(0.9, 0.85, 1.4);
    g.add(body);

    const abdo = new THREE.Mesh(
        new THREE.ConeGeometry(0.75, 1.9, 10),
        new THREE.MeshStandardMaterial({ color: 0xFACC15, roughness: 0.38 })
    );
    abdo.rotation.x = -Math.PI * 0.58;
    abdo.position.set(0, -0.3, -1.35);
    g.add(abdo);

    const wingMat = new THREE.MeshStandardMaterial({ color: 0xE0F2FE, transparent: true, opacity: 0.72, side: THREE.DoubleSide });
    const leftW = new THREE.Mesh(new THREE.PlaneGeometry(2.1, 0.9), wingMat);
    leftW.position.set(-1.3, 0.85, 0);
    leftW.rotation.x = -Math.PI * 0.4;
    const rightW = leftW.clone();
    rightW.position.x = 1.3;
    g.add(leftW, rightW);
    g.userData.wings = [leftW, rightW];
    return g;
}

export function buildGreenHillWorld(scene, textures) {
    const root = new THREE.Group();
    scene.add(root);

    // 1. Linear-Calibrated Rayleigh + Mie Atmospheric Scattering Sky & Crisp Horizon Fog
    scene.background = new THREE.Color(0x1E86F8);
    scene.fog = new THREE.FogExp2(0x8CD8FF, 0.00038);

    const sunDir = new THREE.Vector3(85, 130, 65).normalize();
    const skyUniforms = {
        uSunDir:  { value: sunDir.clone() },
        uZenith:  { value: new THREE.Vector3(0.04, 0.28, 0.78) },
        uMidSky:  { value: new THREE.Vector3(0.14, 0.56, 0.96) },
        uHorizon: { value: new THREE.Vector3(0.58, 0.86, 1.00) }
    };
    const skyMat = new THREE.ShaderMaterial({
        uniforms: skyUniforms,
        vertexShader: `
            varying vec3 vWorldDir;
            void main() {
                vWorldDir = normalize(position);
                gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
            }
        `,
        fragmentShader: `
            uniform vec3 uSunDir;
            uniform vec3 uZenith;
            uniform vec3 uMidSky;
            uniform vec3 uHorizon;
            varying vec3 vWorldDir;
            void main() {
                vec3 dir = normalize(vWorldDir);
                float h = clamp(dir.y, 0.0, 1.0);
                vec3 srgbSky = mix(uHorizon, uMidSky, pow(h, 0.45));
                srgbSky = mix(srgbSky, uZenith, smoothstep(0.22, 0.85, h));

                vec3 col = pow(max(srgbSky, 0.0), vec3(2.2));

                float sunDot = max(dot(dir, normalize(uSunDir)), 0.0);
                float mieGlow = pow(sunDot, 16.0) * 0.24 + pow(sunDot, 140.0) * 0.55;
                float sunDisc = smoothstep(0.9982, 0.9993, sunDot);
                col += vec3(1.0, 0.88, 0.62) * mieGlow + vec3(2.2, 2.0, 1.55) * sunDisc;

                gl_FragColor = vec4(col, 1.0);
            }
        `,
        side: THREE.BackSide,
        depthWrite: false,
        fog: false
    });
    const skyDome = new THREE.Mesh(new THREE.SphereGeometry(9200, 32, 20), skyMat);
    root.add(skyDome);

    const hemi = new THREE.HemisphereLight(0xB8E6FF, 0x1E6228, 0.95);
    root.add(hemi);

    const sun = new THREE.DirectionalLight(0xFFF6DC, 1.65);
    sun.position.set(120, 180, 90);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    sun.shadow.bias = -0.00035;
    sun.shadow.normalBias = 0.04;
    sun.shadow.camera.near = 20;
    sun.shadow.camera.far = 480;
    const d = 115;
    sun.shadow.camera.left = -d;
    sun.shadow.camera.right = d;
    sun.shadow.camera.top = d;
    sun.shadow.camera.bottom = -d;
    root.add(sun);
    root.add(sun.target);

    const fillLight = new THREE.DirectionalLight(0x9CD6FF, 0.48);
    fillLight.position.set(-100, 85, -110);
    root.add(fillLight);

    // 2. Seamless 4-Biome Open-World Terrain Shader (Grass, Cracked Volcanic Basalt + Magma Fissures, Alpine Snow, Wet Jungle!)
    const segs = 300;
    const size = WORLD_RADIUS * 2;
    const geo = new THREE.PlaneGeometry(size, size, segs, segs);
    geo.rotateX(-Math.PI / 2);

    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
        const vx = pos.getX(i);
        const vz = pos.getZ(i);
        pos.setY(i, getGreenHillHeight(vx, vz));
    }
    geo.computeVertexNormals();

    const terrainUniforms = { uTime: { value: 0 } };
    const terrainMat = new THREE.MeshStandardMaterial({
        color: 0xFFFFFF,
        bumpMap: textures.grassBump,
        bumpScale: 0.34,
        roughness: 0.84,
        metalness: 0.02
    });
    terrainMat.onBeforeCompile = (shader) => {
        shader.uniforms.uGrassMap = { value: textures.greenGrass };
        shader.uniforms.uCliffMap = { value: textures.checkerSoil };
        shader.uniforms.uTime = terrainUniforms.uTime;
        shader.vertexShader = shader.vertexShader
            .replace('#include <common>', `#include <common>\nvarying vec3 vWPos;\nvarying vec3 vWNorm;`)
            .replace('#include <worldpos_vertex>', `#include <worldpos_vertex>\nvWPos = (modelMatrix * vec4(transformed, 1.0)).xyz;\nvWNorm = normalize(mat3(modelMatrix) * objectNormal);`);

        shader.fragmentShader = shader.fragmentShader
            .replace(
                '#include <common>',
                `#include <common>
                uniform sampler2D uGrassMap;
                uniform sampler2D uCliffMap;
                uniform float uTime;
                varying vec3 vWPos;
                varying vec3 vWNorm;
                float ghHash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
                float ghNoise(vec2 p) {
                    vec2 i = floor(p), f = fract(p), u = f * f * (3.0 - 2.0 * f);
                    return mix(mix(ghHash(i), ghHash(i + vec2(1.0, 0.0)), u.x),
                               mix(ghHash(i + vec2(0.0, 1.0)), ghHash(i + vec2(1.0, 1.0)), u.x), u.y);
                }`
            )
            .replace(
                '#include <color_fragment>',
                `#include <color_fragment>
                vec3 nAbs = abs(normalize(vWNorm));
                float slope = 1.0 - clamp(vWNorm.y, 0.0, 1.0);

                // Exact 4-Biome seamless weights matching JS getBiomeWeights(x, z)!
                float br = length(vWPos.xz);
                float bOuter = smoothstep(480.0, 880.0, br);
                vec2 bDir = vWPos.xz / max(1.0, br);
                float wLava   = bOuter * smoothstep(0.16, 0.72, bDir.x);
                float wSnow   = bOuter * smoothstep(0.16, 0.72, -bDir.y);
                float wJungle = bOuter * smoothstep(0.16, 0.72, bDir.y);
                float bSum = wLava + wSnow + wJungle;
                if (bSum > 1.0) { wLava /= bSum; wSnow /= bSum; wJungle /= bSum; }
                float wGrass = max(0.0, 1.0 - (wLava + wSnow + wJungle));

                // Drifting real-time cloud shadow projection sweeping across the island!
                vec2 cPos = vWPos.xz * 0.011 + vec2(uTime * 0.032, uTime * 0.018);
                float cWave = sin(cPos.x) * cos(cPos.y) + 0.5 * sin(cPos.x * 2.1 - cPos.y * 1.7 + 1.3);
                float cloudShadow = mix(0.64, 1.06, smoothstep(-0.30, 0.60, cWave));

                // 1) Classic Green Hill Grass + Checkerboard Cliffs
                vec2 gUV1 = vWPos.xz * 0.068;
                vec2 gUV2 = vec2(vWPos.x * 0.023 + vWPos.z * 0.017, -vWPos.x * 0.017 + vWPos.z * 0.023);
                vec3 grassCol = mix(texture2D(uGrassMap, gUV1).rgb, texture2D(uGrassMap, gUV2).rgb, 0.38);
                float hillSun = smoothstep(-2.0, 34.0, vWPos.y);
                grassCol *= mix(vec3(0.58, 0.80, 0.62), vec3(0.92, 0.94, 0.68), hillSun);

                vec3 cliffX = texture2D(uCliffMap, vWPos.zy * 0.11).rgb;
                vec3 cliffZ = texture2D(uCliffMap, vWPos.xy * 0.11).rgb;
                vec3 cliffCol = (cliffX * nAbs.x + cliffZ * nAbs.z) / max(0.001, nAbs.x + nAbs.z);

                float cliffMix = smoothstep(0.11, 0.18, slope);
                float rimBand = smoothstep(0.08, 0.12, slope) * (1.0 - smoothstep(0.14, 0.20, slope));
                vec3 grassBiome = mix(grassCol, cliffCol, cliffMix);
                grassBiome = mix(grassBiome, vec3(0.04, 0.40, 0.10), rimBand * 0.68);

                // 2) East Volcanic Lava Biome: Gritty scorched ash soil, jagged dark basalt rock & sharp ridged magma fissures!
                float ashTex = dot(grassCol, vec3(0.3, 0.5, 0.2));
                float rockGrain = ghNoise(vWPos.xz * 0.14) * 0.65 + ghNoise(vWPos.xz * 0.42) * 0.35;
                vec3 scorchedSoil = mix(vec3(0.07, 0.055, 0.05), vec3(0.19, 0.13, 0.095), ashTex * 0.75 + rockGrain * 0.45);
                vec3 darkBasalt = mix(vec3(0.05, 0.045, 0.05), vec3(0.15, 0.11, 0.10), rockGrain);

                // Organic sharp ridged volcanic magma fissures (thin glowing cracks, never blurry ovals!)
                vec2 fP = vWPos.xz * 0.022;
                float warp = ghNoise(fP * 1.9 + vec2(uTime * 0.04, -uTime * 0.03));
                float ridge1 = 1.0 - abs(ghNoise(fP * 2.2 + warp * 1.35) * 2.0 - 1.0);
                float ridge2 = 1.0 - abs(ghNoise(fP * 4.5 - warp * 1.1 + vec2(3.7, 1.9)) * 2.0 - 1.0);
                float crackRaw = pow(max(ridge1, ridge2 * 0.88), 9.0);
                // Keep fissures stronger near Mount Magma & rocky basins, sparser on burnt-grass plains
                float fissureMask = smoothstep(0.28, 0.76, ghNoise(vWPos.xz * 0.008));
                float magmaCrack = smoothstep(0.22, 0.85, crackRaw * (0.45 + 0.85 * fissureMask));
                float charEdge = smoothstep(0.06, 0.28, crackRaw * (0.45 + 0.85 * fissureMask));

                vec3 basaltCol = mix(scorchedSoil, darkBasalt, cliffMix);
                basaltCol = mix(basaltCol, vec3(0.03, 0.02, 0.02), charEdge * 0.7);
                vec3 lavaBiome = mix(basaltCol, vec3(1.0, 0.34, 0.03), magmaCrack);

                // 3) North Alpine Snow Biome: Crisp sunlit snow + icy blue-slate glacial cliffs!
                float snowSparkle = 0.94 + 0.06 * ghNoise(vWPos.xz * 0.55);
                vec3 snowSurface = vec3(0.90, 0.95, 1.00) * snowSparkle;
                vec3 iceCliff = vec3(0.32, 0.45, 0.62) * (0.82 + 0.32 * rockGrain);
                vec3 snowBiome = mix(snowSurface, iceCliff, smoothstep(0.16, 0.30, slope));

                // 4) South Tropical Rainforest Jungle Biome: Deep mossy emerald + dark rain-slicked rock!
                vec3 jungleTurf = grassCol * vec3(0.46, 0.76, 0.54);
                vec3 jungleRock = vec3(0.16, 0.21, 0.16) * (0.78 + 0.40 * rockGrain);
                vec3 jungleBiome = mix(jungleTurf, jungleRock, cliffMix);

                vec3 biomeCol = grassBiome * wGrass + lavaBiome * wLava + snowBiome * wSnow + jungleBiome * wJungle;

                // Outer coastal beach sand only near shoreline
                vec3 drySand = vec3(0.92, 0.82, 0.54);
                vec3 wetSand = vec3(0.60, 0.48, 0.28);
                vec3 sandCol = mix(wetSand, drySand, smoothstep(-5.8, -3.8, vWPos.y));
                float sandMix = 1.0 - smoothstep(-5.4, -3.7, vWPos.y);

                diffuseColor.rgb *= mix(biomeCol, sandCol, sandMix) * cloudShadow;`
            )
            .replace(
                '#include <emissivemap_fragment>',
                `#include <emissivemap_fragment>
                // Incandescent HDR molten magma cracks glowing sharply in the East Lava Biome!
                if (wLava > 0.02) {
                    float pulse = 0.84 + 0.16 * sin(uTime * 2.8 + vWPos.x * 0.06 + vWPos.z * 0.05);
                    totalEmissiveRadiance += vec3(1.85, 0.46, 0.04) * magmaCrack * wLava * pulse;
                }`
            );
    };
    const terrainMesh = new THREE.Mesh(geo, terrainMat);
    terrainMesh.receiveShadow = true;
    root.add(terrainMesh);

    // 2B. ZERO-STUTTER GPU TOROIDAL CLIPMAP GRASS (3 Draw Calls Total · 0ms CPU/frame · 0 Pop-in · 555u Horizon!)
    // Bake the exact terrain height, slope normal.y, & biome weights ONCE into a 512x512 RGBA32F GPU DataTexture
    // so the vertex shader anchors every blade directly on the exact terrain triangle surface with ZERO CPU work!
    const hfRes = 512;
    const hfData = new Float32Array(hfRes * hfRes * 4);
    const tPosArr = geo.attributes.position.array;
    const tNormArr = geo.attributes.normal.array;
    const rowStride = segs + 1;
    for (let iz = 0; iz < hfRes; iz++) {
        const vz = iz / (hfRes - 1);
        const fz = vz * segs;
        const z0 = Math.min(segs - 1, Math.floor(fz));
        const tz = fz - z0;
        const wz = -WORLD_RADIUS + vz * size;
        for (let ix = 0; ix < hfRes; ix++) {
            const vx = ix / (hfRes - 1);
            const fx = vx * segs;
            const x0 = Math.min(segs - 1, Math.floor(fx));
            const tx = fx - x0;
            const wx = -WORLD_RADIUS + vx * size;

            // Bilinearly interpolate exact height & normal.y from the rendered terrain mesh!
            const i00 = (z0 * rowStride + x0) * 3;
            const i10 = (z0 * rowStride + x0 + 1) * 3;
            const i01 = ((z0 + 1) * rowStride + x0) * 3;
            const i11 = ((z0 + 1) * rowStride + x0 + 1) * 3;

            const h0 = tPosArr[i00 + 1] * (1 - tx) + tPosArr[i10 + 1] * tx;
            const h1 = tPosArr[i01 + 1] * (1 - tx) + tPosArr[i11 + 1] * tx;
            const height = h0 * (1 - tz) + h1 * tz;

            const n0 = tNormArr[i00 + 1] * (1 - tx) + tNormArr[i10 + 1] * tx;
            const n1 = tNormArr[i01 + 1] * (1 - tx) + tNormArr[i11 + 1] * tx;
            const normY = n0 * (1 - tz) + n1 * tz;

            const bw = getBiomeWeights(wx, wz);
            const off = (iz * hfRes + ix) * 4;
            hfData[off]     = height;
            hfData[off + 1] = normY;
            hfData[off + 2] = bw.lava;
            hfData[off + 3] = bw.snow;
        }
    }
    const heightFieldTex = new THREE.DataTexture(hfData, hfRes, hfRes, THREE.RGBAFormat, THREE.FloatType);
    heightFieldTex.minFilter = THREE.NearestFilter;
    heightFieldTex.magFilter = THREE.NearestFilter;
    heightFieldTex.wrapS = THREE.ClampToEdgeWrapping;
    heightFieldTex.wrapT = THREE.ClampToEdgeWrapping;
    heightFieldTex.needsUpdate = true;

    const grassUniforms = {
        uWindTime: { value: 0 },
        uPlayerPos: { value: new THREE.Vector3(0, 2, 12) },
        uSunDir: { value: sunDir.clone() },
        uFogColor: { value: new THREE.Color(0x7EC8FA) },
        uFogDensity: { value: 0.00028 },
        uHeightTex: { value: heightFieldTex },
        uHfRes: { value: hfRes },
        uWorldRadius: { value: WORLD_RADIUS }
    };

    const grassClumpGeo    = createGrassClumpGeometry();
    const midGrassClumpGeo = createMidGrassClumpGeometry();
    const farGrassClumpGeo = createFarGrassClumpGeometry();

    function makeToroidalGrassMaterial(span, scaleMult, fadeInStart, fadeInEnd, fadeOutStart, fadeOutEnd, interactive) {
        const halfSpan = span * 0.5;
        return new THREE.ShaderMaterial({
            uniforms: {
                ...grassUniforms,
                uSpan: { value: span },
                uHalfSpan: { value: halfSpan },
                uScaleMult: { value: scaleMult }
            },
            vertexShader: `
                uniform float uWindTime;
                uniform vec3 uPlayerPos;
                uniform sampler2D uHeightTex;
                uniform float uHfRes;
                uniform float uWorldRadius;
                uniform float uSpan;
                uniform float uHalfSpan;
                uniform float uScaleMult;

                attribute vec2 aBaseXZ;

                varying float vHeight;
                varying float vShade;
                varying float vDistFade;
                varying float vLava;
                varying vec3 vWorldPos;

                float hash21(vec2 p) {
                    return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453);
                }

                // Core WebGL2 manual bilinear sampling of RGBA32F heightfield (100% universal across all desktop & mobile GPUs!)
                vec4 sampleHeightField(vec2 worldXZ) {
                    vec2 uv = (worldXZ + uWorldRadius) / (uWorldRadius * 2.0);
                    vec2 fc = clamp(uv, 0.0, 1.0) * (uHfRes - 1.0);
                    vec2 f0 = floor(fc);
                    vec2 fr = fc - f0;
                    vec2 uv00 = (f0 + 0.5) / uHfRes;
                    vec2 uv10 = (vec2(min(f0.x + 1.0, uHfRes - 1.0), f0.y) + 0.5) / uHfRes;
                    vec2 uv01 = (vec2(f0.x, min(f0.y + 1.0, uHfRes - 1.0)) + 0.5) / uHfRes;
                    vec2 uv11 = (vec2(min(f0.x + 1.0, uHfRes - 1.0), min(f0.y + 1.0, uHfRes - 1.0)) + 0.5) / uHfRes;
                    vec4 c0 = mix(texture2D(uHeightTex, uv00), texture2D(uHeightTex, uv10), fr.x);
                    vec4 c1 = mix(texture2D(uHeightTex, uv01), texture2D(uHeightTex, uv11), fr.x);
                    return mix(c0, c1, fr.y);
                }

                void main() {
                    vHeight = uv.y;

                    // World-locked toroidal wrap: blades stay anchored to exact world spots & recycle silently past the horizon fade!
                    vec2 cell = floor((aBaseXZ - uPlayerPos.xz + uHalfSpan) / uSpan);
                    vec2 worldXZ = aBaseXZ - cell * uSpan;

                    // Deterministic per-world-spot random jitter, rotation & scale (zero swimming when wrapping!)
                    float r1 = hash21(worldXZ);
                    float r2 = hash21(worldXZ + 31.7);
                    float r3 = hash21(worldXZ * 1.13 + 7.4);
                    worldXZ += (vec2(r1, r2) - 0.5) * 1.85;

                    float distToEdge = length(worldXZ);
                    vec2 toPlayer = worldXZ - uPlayerPos.xz;
                    float dPlayer = length(toPlayer);

                    // Sample exact terrain height, slope & biome weights straight from GPU memory
                    vec4 hf = sampleHeightField(worldXZ);
                    float gy = hf.r;
                    float normY = hf.g;
                    float wLava = hf.b;
                    float wSnow = hf.a;

                    // Cull cleanly on ocean, snow, steep cliffs, island rim, and active volcano caldera!
                    float calderaDist = length(worldXZ - vec2(1580.0, -80.0));
                    float mask = 1.0;
                    if (distToEdge > uWorldRadius - 95.0 || gy < 0.8 || normY < 0.86 || wSnow > 0.44) mask = 0.0;
                    if (wLava > 0.35 && calderaDist < 255.0) mask = 0.0;
                    if (wLava > 0.55 && r3 < 0.28) mask = 0.0;

                    float dJitter = dPlayer + (r3 - 0.5) * 28.0;
                    float dIn = ${fadeInEnd > 0 ? `smoothstep(${fadeInStart.toFixed(1)}, ${fadeInEnd.toFixed(1)}, dJitter)` : '1.0'};
                    float dOut = 1.0 - smoothstep(${fadeOutStart.toFixed(1)}, ${fadeOutEnd.toFixed(1)}, dJitter);
                    float dFade = dIn * dOut * mask;
                    vDistFade = dFade;

                    // Skip rasterizing completely for invisible/culled tufts!
                    if (dFade < 0.015) {
                        gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
                        return;
                    }

                    // Apply random yaw & lush per-clump scale
                    float ang = r3 * 6.2831853;
                    float cs = cos(ang), sn = sin(ang);
                    float wJungle = smoothstep(480.0, 880.0, distToEdge) * smoothstep(0.16, 0.72, worldXZ.y / max(1.0, distToEdge));
                    float s = (0.85 + r3 * 0.55) * uScaleMult * (1.0 - wLava * 0.16 + wJungle * 0.18) * dFade;

                    vec3 pos = position;
                    pos.xz *= s * 1.15;
                    pos.y  *= s;
                    pos = vec3(pos.x * cs - pos.z * sn, pos.y, pos.x * sn + pos.z * cs);

                    // Smooth rolling coastal/thermal wind waves
                    float swayX = sin(uWindTime * 2.3 + worldXZ.x * 0.11 + worldXZ.y * 0.08) * 0.28 * vHeight * vHeight * dFade;
                    float swayZ = cos(uWindTime * 1.7 + worldXZ.x * 0.07 - worldXZ.y * 0.10) * 0.16 * vHeight * vHeight * dFade;
                    pos.x += swayX;
                    pos.z += swayZ;

                    ${interactive ? `
                    // Interactive grass parting right around Sonic's feet!
                    if (dPlayer < 3.6 && dPlayer > 0.01 && abs(gy - uPlayerPos.y) < 3.5) {
                        float push = (1.0 - dPlayer / 3.6) * 0.85 * vHeight;
                        vec2 dir = toPlayer / dPlayer;
                        pos.x += dir.x * push;
                        pos.z += dir.y * push;
                        pos.y -= push * 0.35;
                    }` : ''}

                    vec3 worldPos = vec3(worldXZ.x + pos.x, gy - 0.14 + pos.y, worldXZ.y + pos.z);
                    vWorldPos = worldPos;
                    vShade = 0.86 + 0.24 * r3;
                    vLava = wLava;
                    gl_Position = projectionMatrix * viewMatrix * vec4(worldPos, 1.0);
                }
            `,
            fragmentShader: `
                uniform float uWindTime;
                uniform vec3 uSunDir;
                uniform vec3 uFogColor;
                uniform float uFogDensity;
                varying float vHeight;
                varying float vShade;
                varying float vDistFade;
                varying float vLava;
                varying vec3 vWorldPos;
                void main() {
                    if (vDistFade < 0.02) discard;

                    float br = length(vWorldPos.xz);
                    float bOuter = smoothstep(480.0, 880.0, br);
                    vec2 bDir = vWorldPos.xz / max(1.0, br);
                    float wLava   = clamp(vLava, 0.0, 1.0);
                    float wJungle = bOuter * smoothstep(0.16, 0.72, bDir.y);

                    // Green Hill vibrant emerald grass
                    vec3 ghRoot = vec3(0.09, 0.40, 0.12);
                    vec3 ghMid  = vec3(0.18, 0.64, 0.18);
                    vec3 ghTip  = vec3(0.46, 0.84, 0.24);
                    vec3 ghCol  = vHeight < 0.5 ? mix(ghRoot, ghMid, vHeight * 2.0) : mix(ghMid, ghTip, (vHeight - 0.5) * 2.0);

                    // Deep Rainforest Jungle mossy grass
                    vec3 jgCol = ghCol * vec3(0.55, 0.86, 0.62);

                    // Volcanic SCORCHED BURNT GRASS (charred charcoal roots -> ashy umber stalks -> singed amber-orange tips!)
                    vec3 btRoot = vec3(0.06, 0.045, 0.04);
                    vec3 btMid  = vec3(0.20, 0.13, 0.085);
                    vec3 btTip  = vec3(0.46, 0.23, 0.08);
                    vec3 btCol  = vHeight < 0.5 ? mix(btRoot, btMid, vHeight * 2.0) : mix(btMid, btTip, (vHeight - 0.5) * 2.0);

                    vec3 srgbCol = mix(ghCol, jgCol, clamp(wJungle, 0.0, 1.0));
                    srgbCol = mix(srgbCol, btCol, wLava);

                    float rootAO = mix(0.58, 1.0, smoothstep(0.0, 0.50, vHeight));

                    // Synchronized drifting real-time cloud shadows matching terrain!
                    vec2 cPos = vWorldPos.xz * 0.011 + vec2(uWindTime * 0.032, uWindTime * 0.018);
                    float cWave = sin(cPos.x) * cos(cPos.y) + 0.5 * sin(cPos.x * 2.1 - cPos.y * 1.7 + 1.3);
                    float cloudShadow = mix(0.64, 1.06, smoothstep(-0.30, 0.60, cWave));

                    vec3 viewDir = normalize(cameraPosition - vWorldPos);
                    float sss = pow(clamp(dot(-viewDir, uSunDir), 0.0, 1.0), 3.0) * vHeight * 0.34;
                    vec3 sssTint = mix(vec3(0.46, 0.80, 0.18), vec3(0.95, 0.36, 0.06), wLava);
                    srgbCol = srgbCol * vShade * rootAO * cloudShadow + sssTint * sss * cloudShadow;

                    float camDist = length(cameraPosition - vWorldPos);
                    float fogFactor = 1.0 - exp(-pow(camDist * uFogDensity, 2.0));
                    srgbCol = mix(srgbCol, uFogColor, clamp(fogFactor, 0.0, 1.0));

                    vec3 linCol = pow(max(srgbCol, 0.0), vec3(2.2));
                    gl_FragColor = vec4(linCol, 1.0);
                }
            `,
            side: THREE.DoubleSide
        });
    }

    function createToroidalGrassRing(baseGeo, gridN, span, scaleMult, fadeInStart, fadeInEnd, fadeOutStart, fadeOutEnd, interactive) {
        const count = gridN * gridN;
        const g = baseGeo.clone();
        const baseXZ = new Float32Array(count * 2);
        const step = span / gridN;
        const half = span * 0.5;
        let idx = 0;
        for (let z = 0; z < gridN; z++) {
            for (let x = 0; x < gridN; x++) {
                baseXZ[idx++] = -half + (x + 0.5) * step;
                baseXZ[idx++] = -half + (z + 0.5) * step;
            }
        }
        g.setAttribute('aBaseXZ', new THREE.InstancedBufferAttribute(baseXZ, 2));
        const mat = makeToroidalGrassMaterial(span, scaleMult, fadeInStart, fadeInEnd, fadeOutStart, fadeOutEnd, interactive);
        const mesh = new THREE.InstancedMesh(g, mat, count);
        mesh.frustumCulled = false; // GPU wraps infinitely around uPlayerPos — 1 static draw call forever!
        mesh.matrixAutoUpdate = false;
        mesh.updateMatrix();
        root.add(mesh);
        return mesh;
    }

    // 3 Static GPU-Driven Toroidal Rings = 3 Draw Calls Total (down from 164!) & 0.00ms CPU cost while sprinting!
    // Near: full 5-blade curved clumps (0..125u) | Mid: 3-blade tapered (88..260u) | Far: 2-tri crossed horizon carpet (200..555u!)
    createToroidalGrassRing(grassClumpGeo,    136, 250,  1.02,   0,   0,  95, 125, true);
    createToroidalGrassRing(midGrassClumpGeo, 132, 520,  1.32,  88, 120, 210, 260, false);
    createToroidalGrassRing(farGrassClumpGeo, 132, 1120, 1.92, 200, 255, 460, 555, false);

    // No-op: GPU handles 100% of toroidal wrapping via grassUniforms.uPlayerPos!
    function updateGrassChunks() {}

    // 2C. Authentic CC0 3D GLB Nature Props (GPU-Instanced: Bushes, Berry Bushes, Ferns, Sculpted Rocks, Volcanic Basalt Boulders & 3D Flowers!)
    const natureLoader = new GLTFLoader();
    const nDummy = new THREE.Object3D();
    function spawnInstancedNature(url, targetHeight, placements, castShadow = true, rockTintHex = null) {
        if (!placements.length) return;
        natureLoader.load(url, (gltf) => {
            gltf.scene.updateMatrixWorld(true);
            const box = new THREE.Box3().setFromObject(gltf.scene);
            const size = new THREE.Vector3();
            const center = new THREE.Vector3();
            box.getSize(size);
            box.getCenter(center);
            const s = targetHeight / Math.max(0.0001, size.y);
            const normMat = new THREE.Matrix4()
                .makeScale(s, s, s)
                .multiply(new THREE.Matrix4().makeTranslation(-center.x, -box.min.y, -center.z));

            gltf.scene.traverse((child) => {
                if (!child.isMesh || !child.geometry) return;
                const geo = child.geometry.clone();
                const bakeMat = new THREE.Matrix4().multiplyMatrices(normMat, child.matrixWorld);
                geo.applyMatrix4(bakeMat);
                geo.computeVertexNormals();

                const srcMat = Array.isArray(child.material) ? child.material[0] : child.material;
                const mat = srcMat ? srcMat.clone() : new THREE.MeshStandardMaterial({ color: 0x30C842 });
                const mName = (mat.name || '').toLowerCase();
                mat.roughness = mName.includes('rock') ? 0.88 : 0.72;
                mat.metalness = 0.02;
                if (rockTintHex !== null) {
                    mat.color.setHex(rockTintHex);
                    mat.roughness = 0.92;
                } else if (mName.includes('snow')) {
                    mat.color.setHex(0xF0F7FF);
                    mat.roughness = 0.65;
                } else if (mName.includes('green') && !mName.includes('dark')) {
                    mat.color.setHex(0x32C844);
                } else if (mName.includes('darkgreen')) {
                    mat.color.setHex(0x1A8C30);
                } else if (mName.includes('wood')) {
                    mat.color.setHex(0x8E5830);
                } else if (mName.includes('berry')) {
                    mat.color.setHex(0xF43F5E);
                } else if (mName.includes('rock')) {
                    mat.color.setHex(0x8C8276);
                }

                const inst = new THREE.InstancedMesh(geo, mat, placements.length);
                inst.castShadow = castShadow;
                inst.receiveShadow = true;
                for (let i = 0; i < placements.length; i++) {
                    const p = placements[i];
                    nDummy.position.set(p.x, p.y, p.z);
                    nDummy.rotation.set(p.rx || 0, p.ry || 0, p.rz || 0);
                    nDummy.scale.set(p.sx ?? p.s, p.sy ?? p.s, p.sz ?? p.s);
                    nDummy.updateMatrix();
                    inst.setMatrixAt(i, nDummy.matrix);
                }
                inst.instanceMatrix.needsUpdate = true;
                root.add(inst);
            });
        });
    }

    const bush1List = [], bushBerryList = [], fernList = [], rock1List = [], rock2List = [], lavaRock1List = [], lavaRock2List = [], flowerList = [];
    for (let i = 0; i < 11000; i++) {
        const ang = i * 2.39996;
        const rad = 20 + Math.pow(i / 11000, 0.56) * (WORLD_RADIUS - 160);
        const gx = Math.cos(ang) * rad;
        const gz = Math.sin(ang) * rad;
        if (Math.abs(gx) < 20 && gz < 2050 && gz > -2100) continue;
        if (Math.abs(gz - 10) < 20 && Math.abs(gx) < 2100) continue;
        const gy = getGreenHillHeight(gx, gz);
        if (gy < 0.8) continue;
        const n = getGreenHillNormal(gx, gz);
        if (n.y < 0.86) continue;
        const bw = getBiomeWeights(gx, gz);

        if (bw.lava > 0.36) {
            // Dense dark volcanic basalt boulders & jagged rocks across the East Lava badlands!
            if (i % 5 === 0 && lavaRock1List.length + lavaRock2List.length < 780) {
                const s = 0.95 + (i % 6) * 0.34;
                const entry = { x: gx, y: gy - 0.35, z: gz, rx: (i % 3) * 0.12, ry: i * 1.3, rz: (i % 4) * 0.09, s };
                if (i % 2 === 0) lavaRock1List.push(entry); else lavaRock2List.push(entry);
            }
            continue;
        }

        if (i % 9 === 0 && bw.snow < 0.45 && bush1List.length + bushBerryList.length < 980) {
            const s = (0.85 + (i % 5) * 0.16) * (1 + bw.jungle * 0.40);
            const entry = { x: gx, y: gy - 0.18, z: gz, ry: i * 1.1, s };
            if (i % 2 === 0) bush1List.push(entry);
            else bushBerryList.push(entry);
        } else if (i % 10 === 4 && bw.snow < 0.30 && fernList.length < 760) {
            const s = (0.90 + (i % 4) * 0.18) * (1 + bw.jungle * 0.60);
            fernList.push({ x: gx, y: gy - 0.12, z: gz, ry: i * 1.7, s });
        } else if (i % 12 === 2 && rock1List.length + rock2List.length < 520) {
            const s = 0.80 + (i % 5) * 0.25;
            const entry = { x: gx, y: gy - 0.28, z: gz, rx: (i % 3) * 0.08, ry: i * 1.3, rz: (i % 4) * 0.06, s };
            if (i % 2 === 0) rock1List.push(entry);
            else rock2List.push(entry);
        } else if (i % 6 === 1 && bw.snow < 0.30 && flowerList.length < 1050) {
            const s = 0.85 + (i % 4) * 0.18;
            flowerList.push({ x: gx, y: gy - 0.08, z: gz, ry: i * 0.8, s });
        }
    }
    spawnInstancedNature('./assets/nature/Bush_1.glb', 2.9, bush1List, false);
    spawnInstancedNature('./assets/nature/BushBerries_1.glb', 3.0, bushBerryList, false);
    spawnInstancedNature('./assets/nature/Plant_3.glb', 2.2, fernList, false);
    spawnInstancedNature('./assets/nature/Rock_1.glb', 2.6, rock1List, false);
    spawnInstancedNature('./assets/nature/Rock_2.glb', 2.8, rock2List, false);
    spawnInstancedNature('./assets/nature/Rock_1.glb', 3.6, lavaRock1List, false, 0x261E1D);
    spawnInstancedNature('./assets/nature/Rock_2.glb', 4.1, lavaRock2List, false, 0x1D1616);
    spawnInstancedNature('./assets/nature/Flowers.glb', 1.2, flowerList, false);

    // 2D. EAST LAVA BIOME: Colossal Mount Magma Glowing Caldera Lake & 4 Cascading 3D GLSL Lavafalls!
    const lavaUniforms = { uTime: { value: 0 } };
    const lavaShaderMat = new THREE.ShaderMaterial({
        uniforms: lavaUniforms,
        vertexShader: `
            varying vec2 vUv;
            varying vec3 vWPos;
            void main() {
                vUv = uv;
                vec4 wp = modelMatrix * vec4(position, 1.0);
                vWPos = wp.xyz;
                gl_Position = projectionMatrix * viewMatrix * wp;
            }
        `,
        fragmentShader: `
            uniform float uTime;
            varying vec2 vUv;
            varying vec3 vWPos;
            float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
            float noise(vec2 p) {
                vec2 i = floor(p), f = fract(p), u = f * f * (3.0 - 2.0 * f);
                return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
                           mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);
            }
            void main() {
                vec2 uv = vec2(vUv.x * 3.5, vUv.y * 5.0 + uTime * 0.72);
                float n1 = noise(uv);
                float n2 = noise(uv * 2.3 - vec2(uTime * 0.25, -uTime * 0.95) + n1 * 1.4);
                float heat = smoothstep(0.18, 0.85, n1 * 0.55 + n2 * 0.45);
                vec3 crust = vec3(0.16, 0.04, 0.02);
                vec3 magma = vec3(1.55, 0.32, 0.02);
                vec3 core  = vec3(2.40, 1.45, 0.28);
                vec3 col = mix(crust, magma, smoothstep(0.12, 0.58, heat));
                col = mix(col, core, smoothstep(0.62, 0.94, heat));
                gl_FragColor = vec4(col, 1.0);
            }
        `,
        side: THREE.DoubleSide
    });

    // Glowing molten caldera lake inside Mount Magma's summit bowl (1580, -80)
    const calderaLake = new THREE.Mesh(new THREE.CircleGeometry(72, 36), lavaShaderMat);
    calderaLake.rotation.x = -Math.PI / 2;
    calderaLake.position.set(1580, 113.5, -80);
    root.add(calderaLake);

    // 4 Giant Cascading 3D Lavafalls pouring down Mount Magma's W, N, S, E slopes!
    const lavafallAngles = [Math.PI, -Math.PI * 0.5, Math.PI * 0.5, 0];
    for (const ang of lavafallAngles) {
        const lfGeo = new THREE.PlaneGeometry(28, 260, 8, 36);
        const lfPos = lfGeo.attributes.position;
        for (let i = 0; i < lfPos.count; i++) {
            const localX = lfPos.getX(i);
            const localY = lfPos.getY(i);
            const t = 1.0 - (localY + 130) / 260;
            const distFromPeak = 56 + t * 265;
            const wx = 1580 + Math.cos(ang) * distFromPeak - Math.sin(ang) * localX;
            const wz = -80 + Math.sin(ang) * distFromPeak + Math.cos(ang) * localX;
            const wy = getGreenHillHeight(wx, wz) + 1.85;
            lfPos.setXYZ(i, wx, wy, wz);
        }
        lfGeo.computeVertexNormals();
        root.add(new THREE.Mesh(lfGeo, lavaShaderMat));

        // Glowing molten pool at the base of each lavafall!
        const poolX = 1580 + Math.cos(ang) * 324;
        const poolZ = -80 + Math.sin(ang) * 324;
        const pool = new THREE.Mesh(new THREE.CircleGeometry(34, 24), lavaShaderMat);
        pool.rotation.x = -Math.PI / 2;
        pool.position.set(poolX, getGreenHillHeight(poolX, poolZ) + 0.75, poolZ);
        root.add(pool);
    }

    // Extra glowing magma pools dotted across the East Volcanic Badlands!
    const extraLavaPools = [
        [980, -340, 22], [1120, 210, 26], [1260, -490, 24], [1560, 480, 32],
        [1880, 260, 22], [1920, -420, 25], [1040, 560, 20], [1340, 120, 24]
    ];
    for (const [lx, lz, lr] of extraLavaPools) {
        const p = new THREE.Mesh(new THREE.CircleGeometry(lr, 20), lavaShaderMat);
        p.rotation.x = -Math.PI / 2;
        p.position.set(lx, getGreenHillHeight(lx, lz) + 0.55, lz);
        root.add(p);
    }

    // 110 Jagged Obsidian Basalt Spires towering across the East Volcanic Biome!
    const spireGeo = new THREE.ConeGeometry(4.8, 24, 6);
    spireGeo.translate(0, 11.2, 0);
    const spireMat = new THREE.MeshStandardMaterial({ color: 0x1E1818, roughness: 0.92, metalness: 0.1 });
    const spireCoords = [];
    for (let i = 0; i < 150; i++) {
        const sx = 680 + ((i * 257) % 1620);
        const sz = -1080 + ((i * 389) % 2160);
        if (Math.hypot(sx, sz) > WORLD_RADIUS - 180) continue;
        if (Math.hypot(sx - 1580, sz + 80) < 320) continue;
        const bw = getBiomeWeights(sx, sz);
        if (bw.lava < 0.42) continue;
        spireCoords.push({ x: sx, y: getGreenHillHeight(sx, sz) - 0.8, z: sz, ry: i * 0.9, s: 0.75 + (i % 5) * 0.34 });
    }
    if (spireCoords.length > 0) {
        const spireInst = new THREE.InstancedMesh(spireGeo, spireMat, spireCoords.length);
        spireInst.castShadow = true;
        spireInst.receiveShadow = true;
        for (let i = 0; i < spireCoords.length; i++) {
            const p = spireCoords[i];
            nDummy.position.set(p.x, p.y, p.z);
            nDummy.rotation.set(0, p.ry, 0);
            nDummy.scale.set(p.s, p.s * 1.25, p.s);
            nDummy.updateMatrix();
            spireInst.setMatrixAt(i, nDummy.matrix);
        }
        spireInst.instanceMatrix.needsUpdate = true;
        root.add(spireInst);
    }

    // 3. 100% Procedural Multi-Octave GLSL Tropical Ocean (swells, caustics, Fresnel sky, sun glints & surf foam!)
    const oceanUniforms = {
        uTime: { value: 0 },
        uSunDir: { value: sunDir.clone() }
    };
    const oceanMat = new THREE.ShaderMaterial({
        uniforms: oceanUniforms,
        vertexShader: `
            varying vec3 vWPos;
            void main() {
                vec4 wp = modelMatrix * vec4(position, 1.0);
                vWPos = wp.xyz;
                gl_Position = projectionMatrix * viewMatrix * wp;
            }
        `,
        fragmentShader: `
            uniform float uTime;
            uniform vec3 uSunDir;
            varying vec3 vWPos;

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
            float caustic(vec2 p, float t) {
                float n1 = noise(p * 0.16 + vec2(t * 0.35, -t * 0.28));
                float n2 = noise(p * 0.28 - vec2(t * 0.30, t * 0.38) + n1 * 1.1);
                return pow(1.0 - abs(n2 * 2.0 - 1.0), 3.4);
            }

            void main() {
                vec2 p = vWPos.xz;
                float w1 = sin(p.x * 0.11 + p.y * 0.06 + uTime * 1.8);
                float w2 = cos(p.x * 0.08 - p.y * 0.13 - uTime * 1.5);
                float w3 = sin(p.x * 0.24 - p.y * 0.19 + uTime * 2.4) * 0.5;
                float w4 = cos(p.x * 0.31 + p.y * 0.27 - uTime * 2.9) * 0.35;
                vec3 N = normalize(vec3((w1 + w3) * 0.11, 1.0, (w2 + w4) * 0.11));
                vec3 V = normalize(cameraPosition - vWPos);
                float fresnel = pow(1.0 - max(dot(N, V), 0.0), 3.2);

                // Turquoise coastal shallows -> rich sapphire deep ocean surrounding the 5,200 x 5,200 island!
                float dist = length(p);
                float deepT = smoothstep(2450.0, 4400.0, dist);
                vec3 shallowCol = vec3(0.05, 0.74, 0.88);
                vec3 deepCol    = vec3(0.02, 0.26, 0.62);
                vec3 skyRefl    = vec3(0.62, 0.89, 1.0);

                vec3 col = mix(shallowCol, deepCol, deepT);
                float c = caustic(p, uTime) * (1.0 - deepT * 0.65);
                col += vec3(0.24, 0.72, 0.82) * c * 0.45;
                col = mix(col, skyRefl, fresnel * 0.58);

                // Animated white coastal surf foam ONLY around the outer island coastline (r ≈ 2520)
                float surfLine = smoothstep(2620.0, 2515.0, dist) * smoothstep(2415.0, 2515.0, dist);
                float surfWave = sin(dist * 0.42 - uTime * 2.4 + noise(p * 0.05) * 3.5) * 0.5 + 0.5;
                float foam = surfLine * smoothstep(0.48, 0.88, surfWave) * 0.75;
                col = mix(col, vec3(0.95, 0.99, 1.0), foam);

                float camDist = length(cameraPosition - vWPos);
                float fogFactor = 1.0 - exp(-pow(camDist * 0.00024, 2.0));
                col = mix(col, vec3(0.494, 0.784, 0.980), clamp(fogFactor, 0.0, 1.0));

                vec3 linCol = pow(max(col, 0.0), vec3(2.2));
                vec3 H = normalize(uSunDir + V);
                float spec = pow(max(dot(N, H), 0.0), 120.0);
                float broadSpec = pow(max(dot(N, H), 0.0), 18.0);
                linCol += vec3(1.65, 1.55, 1.25) * spec + vec3(0.18, 0.55, 0.90) * broadSpec * 0.14;

                gl_FragColor = vec4(linCol, 1.0);
            }
        `
    });
    const ocean = new THREE.Mesh(new THREE.PlaneGeometry(18000, 18000), oceanMat);
    ocean.rotation.x = -Math.PI / 2;
    ocean.position.y = -6.2;
    root.add(ocean);

    // 3B. 24 Distant Iconic Checkerboard Sea Peaks surrounding the massive 5,200 x 5,200 Island Horizon!
    const peakRockMat = new THREE.MeshStandardMaterial({ map: textures.checkerSoil, roughness: 0.82 });
    const peakCapMat = new THREE.MeshStandardMaterial({ color: 0x26B840, roughness: 0.78 });
    for (let i = 0; i < 24; i++) {
        const ang = (i / 24) * Math.PI * 2 + 0.18;
        const dist = 2900 + (i % 3) * 160;
        const h = 145 + (i % 4) * 48;
        const r = 75 + (i % 3) * 26;
        const peak = new THREE.Group();
        peak.position.set(Math.cos(ang) * dist, -10, Math.sin(ang) * dist);
        const body = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.55, r, h, 7), peakRockMat);
        body.position.y = h * 0.5;
        const cap = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.58, r * 0.62, 12, 7), peakCapMat);
        cap.position.y = h + 5.5;
        peak.add(body, cap);
        root.add(peak);
    }

    // 4. Shaded Volumetric Multi-Puff Sky Clouds across the huge 5,200 x 5,200 island sky
    const cloudMat = new THREE.MeshStandardMaterial({
        color: 0xFFFFFF,
        emissive: 0xD8F0FF,
        emissiveIntensity: 0.32,
        roughness: 0.92
    });
    for (let i = 0; i < 64; i++) {
        const cg = new THREE.Group();
        const ang = (i / 64) * Math.PI * 2;
        const rad = 380 + (i % 6) * 380;
        cg.position.set(Math.cos(ang) * rad, 170 + (i % 4) * 36, Math.sin(ang) * rad);
        cg.rotation.y = -ang + Math.PI * 0.5;
        const puffs = [
            [-32, -2, 0, 22],
            [-12, 7, 2, 29],
            [12, 9, -1, 30],
            [32, 0, 1, 23],
            [0, -5, 8, 22]
        ];
        for (const [px, py, pz, pr] of puffs) {
            const puff = new THREE.Mesh(new THREE.SphereGeometry(pr, 12, 10), cloudMat);
            puff.position.set(px, py, pz);
            puff.scale.set(1.25, 0.72, 0.95);
            cg.add(puff);
        }
        root.add(cg);
    }

    // 5. 28 Biome-Themed Scenic Arches framing inner & outer speed routes across all 4 biomes!
    const archSpecs = [
        // Inner Green Hill ring
        { x: 215,   z: -85,   rotY: 0.4,  r: 18 },
        { x: -225,  z: -95,   rotY: -0.3, r: 19 },
        { x: 160,   z: 165,   rotY: 0.75, r: 17 },
        { x: -175,  z: 165,   rotY: -0.7, r: 17 },
        { x: 185,   z: -245,  rotY: 0.65, r: 18 },
        { x: -195,  z: -245,  rotY: -0.6, r: 18 },
        // Mid highways
        { x: 0,     z: -620,  rotY: 0.0,  r: 24 },
        { x: 0,     z: 520,   rotY: 0.0,  r: 22 },
        { x: 540,   z: 10,    rotY: 1.57, r: 22 },
        { x: -520,  z: 10,    rotY: 1.57, r: 22 },
        { x: 460,   z: -410,  rotY: 0.78, r: 21 },
        { x: -460,  z: -410,  rotY: -0.78,r: 21 },
        { x: 420,   z: 440,   rotY: -0.75,r: 21 },
        { x: -420,  z: 440,   rotY: 0.75, r: 21 },
        // East Lava Biome Obsidian Arches (Volcano Approach, Half-Pipe, Crater & Badlands!)
        { x: 740,   z: -220,  rotY: 0.0,  r: 26 },
        { x: 960,   z: 10,    rotY: 1.57, r: 25 },
        { x: 1240,  z: -60,   rotY: 1.57, r: 28 },
        { x: 1560,  z: 240,   rotY: 0.0,  r: 26 },
        { x: 1920,  z: 40,    rotY: 1.57, r: 25 },
        { x: 1120,  z: -420,  rotY: 0.65, r: 24 },
        // North Snow Biome Glacial Ice Arches (Snowpine Ridge, Glacier Valley & Frost Summit!)
        { x: 0,     z: -980,  rotY: 0.0,  r: 26 },
        { x: 0,     z: -1420, rotY: 0.0,  r: 28 },
        { x: 0,     z: -1780, rotY: 0.0,  r: 26 },
        { x: -460,  z: -1180, rotY: -0.45,r: 24 },
        { x: 460,   z: -1180, rotY: 0.45, r: 24 },
        // South Jungle & Far West Arches
        { x: 0,     z: 1060,  rotY: 0.0,  r: 26 },
        { x: 0,     z: 1560,  rotY: 0.0,  r: 26 },
        { x: -1180, z: 10,    rotY: 1.57, r: 25 }
    ];
    const lavaArchMat = new THREE.MeshStandardMaterial({ color: 0x221B1B, roughness: 0.90 });
    const lavaTrimMat = new THREE.MeshStandardMaterial({ color: 0xFF5511, emissive: 0xCC2200, emissiveIntensity: 0.9, roughness: 0.35 });
    const snowArchMat = new THREE.MeshStandardMaterial({ color: 0x5A7B9C, roughness: 0.68 });
    const snowCapMat  = new THREE.MeshStandardMaterial({ color: 0xEEF6FF, roughness: 0.55 });
    const jungleArchMat = new THREE.MeshStandardMaterial({ color: 0x3A4738, roughness: 0.85 });
    const jungleCapMat  = new THREE.MeshStandardMaterial({ color: 0x1E7E36, roughness: 0.72 });

    for (const a of archSpecs) {
        const ay = getGreenHillHeight(a.x, a.z);
        const bw = getBiomeWeights(a.x, a.z);
        const bodyMat = bw.lava > 0.42 ? lavaArchMat : bw.snow > 0.42 ? snowArchMat : bw.jungle > 0.42 ? jungleArchMat : peakRockMat;
        const capMat  = bw.lava > 0.42 ? lavaTrimMat : bw.snow > 0.42 ? snowCapMat  : bw.jungle > 0.42 ? jungleCapMat  : peakCapMat;
        const ag = new THREE.Group();
        ag.position.set(a.x, ay - 2, a.z);
        ag.rotation.y = a.rotY;
        const archMesh = new THREE.Mesh(new THREE.TorusGeometry(a.r, 3.8, 10, 22, Math.PI), bodyMat);
        archMesh.castShadow = true;
        archMesh.receiveShadow = true;
        const archCap = new THREE.Mesh(new THREE.TorusGeometry(a.r + 3.4, 1.5, 8, 22, Math.PI), capMat);
        ag.add(archMesh, archCap);
        root.add(ag);
    }

    // 5B. NORTH SNOW BIOME LANDMARKS: 85 Luminous Glacial Ice Crystal Spires scattered across the alpine tundra!
    const iceCrystalGeo = new THREE.ConeGeometry(2.8, 16, 5);
    iceCrystalGeo.translate(0, 7.2, 0);
    const iceCrystalMat = new THREE.MeshStandardMaterial({
        color: 0xBAE6FD,
        emissive: 0x0EA5E9,
        emissiveIntensity: 0.42,
        roughness: 0.16,
        metalness: 0.15
    });
    const iceCoords = [];
    for (let i = 0; i < 110; i++) {
        const ix = -1250 + ((i * 317) % 2500);
        const iz = -680 - ((i * 229) % 1620);
        if (Math.hypot(ix, iz) > WORLD_RADIUS - 180) continue;
        if (Math.abs(ix) < 38) continue;
        const bw = getBiomeWeights(ix, iz);
        if (bw.snow < 0.45) continue;
        iceCoords.push({ x: ix, y: getGreenHillHeight(ix, iz) - 0.8, z: iz, ry: i * 1.1, rx: ((i % 3) - 1) * 0.14, s: 0.75 + (i % 5) * 0.34 });
    }
    if (iceCoords.length > 0) {
        const iceInst = new THREE.InstancedMesh(iceCrystalGeo, iceCrystalMat, iceCoords.length);
        iceInst.castShadow = true;
        iceInst.receiveShadow = true;
        for (let i = 0; i < iceCoords.length; i++) {
            const p = iceCoords[i];
            nDummy.position.set(p.x, p.y, p.z);
            nDummy.rotation.set(p.rx, p.ry, 0);
            nDummy.scale.set(p.s, p.s * 1.2, p.s);
            nDummy.updateMatrix();
            iceInst.setMatrixAt(i, nDummy.matrix);
        }
        iceInst.instanceMatrix.needsUpdate = true;
        root.add(iceInst);
    }

    // 6. 44 Floating Biome-Themed Sky Platforms across Green Hill, Lava, Snow, and Jungle!
    const platforms = [
        // Inner West & East Green Hill
        { x: -135,  y: 38,  z: -75,   w: 24, d: 24 },
        { x: -82,   y: 28,  z: -102,  w: 18, d: 18 },
        { x: 115,   y: 26,  z: -135,  w: 22, d: 18 },
        { x: 54,    y: 20,  z: -48,   w: 16, d: 16 },
        // Outer West Mesas & Far West Plateau
        { x: -245,  y: 40,  z: -95,   w: 20, d: 20 },
        { x: -320,  y: 54,  z: -115,  w: 28, d: 28 },
        { x: -380,  y: 44,  z: -165,  w: 20, d: 20 },
        { x: -660,  y: 66,  z: -155,  w: 26, d: 26 },
        { x: -750,  y: 74,  z: -210,  w: 30, d: 30 },
        { x: -1520, y: 88,  z: -340,  w: 34, d: 34 },
        // East Lava Sky Decks (Half-Pipe, Volcanic Foothills, Mount Magma Rim & Magma Crater!)
        { x: 310,   y: 38,  z: -110,  w: 24, d: 24 },
        { x: 365,   y: 30,  z: -45,   w: 20, d: 20 },
        { x: 740,   y: 56,  z: -220,  w: 30, d: 30 },
        { x: 1060,  y: 84,  z: -380,  w: 30, d: 30 },
        { x: 1140,  y: 78,  z: 260,   w: 28, d: 28 },
        { x: 1260,  y: 74,  z: -80,   w: 28, d: 28 },
        { x: 1560,  y: 68,  z: 480,   w: 34, d: 34 },
        { x: 1680,  y: 82,  z: 360,   w: 24, d: 24 },
        { x: 1960,  y: 92,  z: -260,  w: 30, d: 30 },
        { x: 1940,  y: 84,  z: 340,   w: 28, d: 28 },
        { x: 1340,  y: 82,  z: -680,  w: 28, d: 28 },
        // North Snow Alpine Sky Decks (Snowpine Ridge, Twin Peaks & Frost Summit!)
        { x: 0,     y: 66,  z: -455,  w: 26, d: 26 },
        { x: -55,   y: 40,  z: -380,  w: 18, d: 18 },
        { x: 58,    y: 40,  z: -380,  w: 18, d: 18 },
        { x: 0,     y: 94,  z: -980,  w: 32, d: 32 },
        { x: -120,  y: 68,  z: -880,  w: 24, d: 24 },
        { x: 120,   y: 68,  z: -880,  w: 24, d: 24 },
        { x: -460,  y: 92,  z: -1180, w: 30, d: 30 },
        { x: 460,   y: 92,  z: -1180, w: 30, d: 30 },
        { x: 0,     y: 76,  z: -1420, w: 30, d: 30 },
        { x: -580,  y: 108, z: -1720, w: 32, d: 32 },
        { x: 580,   y: 108, z: -1720, w: 32, d: 32 },
        { x: 0,     y: 142, z: -1820, w: 36, d: 36 },
        { x: -150,  y: 105, z: -1680, w: 24, d: 24 },
        { x: 150,   y: 105, z: -1680, w: 24, d: 24 },
        // South Jungle Sky Platforms
        { x: 240,   y: 46,  z: 255,   w: 22, d: 22 },
        { x: -250,  y: 44,  z: 245,   w: 22, d: 22 },
        { x: 0,     y: 68,  z: 780,   w: 28, d: 28 },
        { x: 540,   y: 62,  z: 620,   w: 26, d: 26 },
        { x: -540,  y: 62,  z: 620,   w: 26, d: 26 },
        { x: 0,     y: 96,  z: 1780,  w: 34, d: 34 },
        { x: 1050,  y: 88,  z: 1320,  w: 30, d: 30 },
        // Far NE & NW Highlands
        { x: 640,   y: 72,  z: -580,  w: 28, d: 28 },
        { x: -640,  y: 72,  z: -580,  w: 28, d: 28 }
    ];
    const platSoilMat = new THREE.MeshStandardMaterial({ map: textures.checkerSoil, roughness: 0.8 });
    const platCapMat = new THREE.MeshStandardMaterial({ color: 0x2DD43B, roughness: 0.7 });
    for (const p of platforms) {
        const bw = getBiomeWeights(p.x, p.z);
        const bMat = bw.lava > 0.42 ? lavaArchMat : bw.snow > 0.42 ? snowArchMat : bw.jungle > 0.42 ? jungleArchMat : platSoilMat;
        const cMat = bw.lava > 0.42 ? lavaTrimMat : bw.snow > 0.42 ? snowCapMat  : bw.jungle > 0.42 ? jungleCapMat  : platCapMat;
        const block = new THREE.Mesh(new THREE.BoxGeometry(p.w, 4.2, p.d), bMat);
        block.position.set(p.x, p.y - 2.1, p.z);
        block.castShadow = true;
        block.receiveShadow = true;
        root.add(block);

        const cap = new THREE.Mesh(new THREE.BoxGeometry(p.w + 0.7, 0.95, p.d + 0.7), cMat);
        cap.position.set(p.x, p.y + 0.2, p.z);
        cap.receiveShadow = true;
        root.add(cap);
    }

    // 7. 58 Speed Dash Panels blasting Sonic across every highway, lava canyon, snow glacier & summit!
    const dashPads = [
        // North Grand Speedway -> Snowpine Ridge -> Frost Summit Peak (-1820)
        { x: 0,     z: -32,   dirX: 0,     dirZ: -1,    power: 58 },
        { x: -6,    z: -62,   dirX: 0,     dirZ: -1,    power: 64 },
        { x: 0,     z: -195,  dirX: 0,     dirZ: -1,    power: 64 },
        { x: -7,    z: -286,  dirX: 0,     dirZ: -1,    power: 68 },
        { x: 0,     z: -385,  dirX: 0,     dirZ: -1,    power: 68 },
        { x: 0,     z: -560,  dirX: 0,     dirZ: -1,    power: 72 },
        { x: 0,     z: -760,  dirX: 0,     dirZ: -1,    power: 76 },
        { x: 0,     z: -1080, dirX: 0,     dirZ: -1,    power: 78 },
        { x: 0,     z: -1360, dirX: 0,     dirZ: -1,    power: 80 },
        { x: 0,     z: -1620, dirX: 0,     dirZ: -1,    power: 82 },
        { x: 24,    z: -1780, dirX: 0,     dirZ: 1,     power: 86 }, // Mega alpine downhill launch back south!
        { x: -420,  z: -1120, dirX: 0.6,   dirZ: -0.8,  power: 76 },
        { x: 420,   z: -1120, dirX: -0.6,  dirZ: -0.8,  power: 76 },
        { x: -540,  z: -1580, dirX: 0.75,  dirZ: -0.66, power: 78 },
        { x: 540,   z: -1580, dirX: -0.75, dirZ: -0.66, power: 78 },
        // South Jungle Grand Speedway
        { x: 0,     z: 68,    dirX: 0,     dirZ: 1,     power: 58 },
        { x: -6,    z: 198,   dirX: 0,     dirZ: 1,     power: 64 },
        { x: 0,     z: 340,   dirX: 0,     dirZ: 1,     power: 68 },
        { x: 0,     z: 520,   dirX: 0,     dirZ: 1,     power: 72 },
        { x: 0,     z: 780,   dirX: 0,     dirZ: 1,     power: 76 },
        { x: 0,     z: 1120,  dirX: 0,     dirZ: 1,     power: 78 },
        { x: 0,     z: 1480,  dirX: 0,     dirZ: 1,     power: 80 },
        // East Lava Speedway, Obsidian Half-Pipe, Mount Magma Approach & Magma Crater!
        { x: 42,    z: -22,   dirX: 0.85,  dirZ: -0.52, power: 58 },
        { x: 180,   z: -90,   dirX: 0.96,  dirZ: -0.25, power: 66 },
        { x: 440,   z: 10,    dirX: 1,     dirZ: 0,     power: 72 },
        { x: 640,   z: 10,    dirX: 1,     dirZ: 0,     power: 74 },
        { x: 740,   z: -120,  dirX: 0,     dirZ: -1,    power: 76 },
        { x: 740,   z: -320,  dirX: 0.65,  dirZ: 0.76,  power: 76 },
        { x: 880,   z: 10,    dirX: 1,     dirZ: 0,     power: 78 },
        { x: 1120,  z: -30,   dirX: 1,     dirZ: -0.1,  power: 80 },
        { x: 1280,  z: -80,   dirX: 0.95,  dirZ: 0.30,  power: 80 },
        { x: 1180,  z: 280,   dirX: 0.86,  dirZ: 0.50,  power: 78 },
        { x: 1420,  z: 420,   dirX: 0.78,  dirZ: 0.62,  power: 80 },
        { x: 1560,  z: 360,   dirX: 0,     dirZ: 1,     power: 82 },
        { x: 1680,  z: 480,   dirX: -1,    dirZ: 0,     power: 80 },
        { x: 1880,  z: 160,   dirX: 0.25,  dirZ: -0.96, power: 80 },
        { x: 1920,  z: -180,  dirX: -0.7,  dirZ: -0.7,  power: 80 },
        { x: 1380,  z: -560,  dirX: 0.45,  dirZ: 0.89,  power: 78 },
        // West Mesas & Far West Plateau Highway
        { x: -48,   z: -24,   dirX: -0.85, dirZ: -0.52, power: 58 },
        { x: -195,  z: -85,   dirX: -0.95, dirZ: -0.30, power: 64 },
        { x: -420,  z: 10,    dirX: -1,    dirZ: 0,     power: 70 },
        { x: -720,  z: 10,    dirX: -1,    dirZ: 0,     power: 76 },
        { x: -1120, z: -60,   dirX: -0.92, dirZ: -0.38, power: 78 },
        { x: -1460, z: -260,  dirX: -0.7,  dirZ: -0.7,  power: 80 },
        // Diagonal Exploration Highways (Inner & Outer NE, NW, SE, SW)
        { x: 135,   z: -185,  dirX: 0.71,  dirZ: -0.71, power: 64 },
        { x: -145,  z: -185,  dirX: -0.71, dirZ: -0.71, power: 64 },
        { x: 130,   z: 135,   dirX: 0.71,  dirZ: 0.71,  power: 64 },
        { x: -135,  z: 135,   dirX: -0.71, dirZ: 0.71,  power: 64 },
        { x: 420,   z: -390,  dirX: 0.71,  dirZ: -0.71, power: 72 },
        { x: -420,  z: -390,  dirX: -0.71, dirZ: -0.71, power: 72 },
        { x: 390,   z: 420,   dirX: 0.71,  dirZ: 0.71,  power: 72 },
        { x: -390,  z: 420,   dirX: -0.71, dirZ: 0.71,  power: 72 },
        { x: 920,   z: -820,  dirX: 0.71,  dirZ: -0.71, power: 78 },
        { x: -920,  z: -820,  dirX: -0.71, dirZ: -0.71, power: 78 },
        { x: 880,   z: 880,   dirX: 0.71,  dirZ: 0.71,  power: 78 },
        { x: -880,  z: 880,   dirX: -0.71, dirZ: 0.71,  power: 78 }
    ];
    const dashMat = new THREE.MeshStandardMaterial({
        map: textures.dashPanel,
        emissive: 0x552200,
        roughness: 0.3
    });
    for (const dp of dashPads) {
        const y = getGreenHillHeight(dp.x, dp.z);
        const mesh = new THREE.Mesh(new THREE.BoxGeometry(5.8, 0.35, 7.8), dashMat);
        mesh.position.set(dp.x, y + 0.25, dp.z);
        const norm = getGreenHillNormal(dp.x, dp.z);
        const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), norm);
        const yaw = Math.atan2(dp.dirX, dp.dirZ);
        mesh.quaternion.copy(q).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), yaw + Math.PI));
        root.add(mesh);
        dp.y = y;
        dp.cooldown = 0;
    }

    // 8. 56 Red & Yellow 3D Springs launching onto lava cinder cones, volcano rims, snow peaks & sky platforms!
    const springs = [
        // Green Hill & West Mesas
        { x: -95,   z: -54,   power: 46 },
        { x: -112,  z: -96,   power: 46 },
        { x: -270,  z: -98,   power: 54 },
        { x: -348,  z: -135,  power: 52 },
        { x: -610,  z: -140,  power: 58 },
        { x: -720,  z: -245,  power: 60 },
        { x: -1440, z: -290,  power: 66 },
        { x: 58,    z: -36,   power: 40 },
        { x: 180,   z: -110,  power: 52 },
        // East Lava Springs (Obsidian Half-Pipe, Cinder Cones, Mount Magma Base & Magma Crater!)
        { x: 685,   z: -220,  power: 58 },
        { x: 795,   z: -220,  power: 58 },
        { x: 1010,  z: -340,  power: 64 },
        { x: 1090,  z: 220,   power: 62 },
        { x: 1220,  z: -80,   power: 66 },
        { x: 1320,  z: -80,   power: 70 },
        { x: 1580,  z: -380,  power: 68 },
        { x: 1580,  z: 220,   power: 68 },
        { x: 1460,  z: 480,   power: 64 },
        { x: 1660,  z: 480,   power: 64 },
        { x: 1560,  z: 590,   power: 64 },
        { x: 1890,  z: -220,  power: 68 },
        { x: 1880,  z: 300,   power: 64 },
        { x: 1300,  z: -620,  power: 64 },
        { x: 2080,  z: 40,    power: 66 },
        // North Snow Springs (Snowpine Ridge, Twin Alpine Peaks, Glacier Valley & Frost Summit!)
        { x: 22,    z: -168,  power: 50 },
        { x: -24,   z: -395,  power: 56 },
        { x: 28,    z: -430,  power: 58 },
        { x: -55,   z: -860,  power: 64 },
        { x: 55,    z: -860,  power: 64 },
        { x: 0,     z: -1060, power: 68 },
        { x: -410,  z: -1120, power: 66 },
        { x: 410,   z: -1120, power: 66 },
        { x: -210,  z: -1380, power: 62 },
        { x: 210,   z: -1380, power: 62 },
        { x: 0,     z: -1490, power: 66 },
        { x: -520,  z: -1650, power: 72 },
        { x: 520,   z: -1650, power: 72 },
        { x: -90,   z: -1720, power: 74 },
        { x: 90,    z: -1720, power: 74 },
        { x: 0,     z: -1940, power: 72 },
        { x: -860,  z: -1420, power: 68 },
        { x: 860,   z: -1420, power: 68 },
        // South Jungle & Outer Highland Springs
        { x: -26,   z: 28,    power: 38 },
        { x: 210,   z: 225,   power: 52 },
        { x: -220,  z: 215,   power: 52 },
        { x: 490,   z: 580,   power: 58 },
        { x: -490,  z: 580,   power: 58 },
        { x: 0,     z: 710,   power: 60 },
        { x: 0,     z: 1020,  power: 64 },
        { x: 0,     z: 1680,  power: 70 },
        { x: 980,   z: 1260,  power: 66 },
        { x: -980,  z: 1260,  power: 66 },
        { x: 265,   z: -285,  power: 52 },
        { x: -265,  z: -285,  power: 52 },
        { x: 585,   z: -535,  power: 60 },
        { x: -585,  z: -535,  power: 60 }
    ];
    const spBaseMat = new THREE.MeshStandardMaterial({ color: 0xFACC15, metalness: 0.3 });
    const spCoilMat = new THREE.MeshStandardMaterial({ color: 0xCBD5E1, metalness: 0.6 });
    const spPadMat = new THREE.MeshStandardMaterial({ color: 0xEF4444, roughness: 0.3 });
    for (const sp of springs) {
        sp.y = getGreenHillHeight(sp.x, sp.z);
        sp.cooldown = 0;
        const sg = new THREE.Group();
        sg.position.set(sp.x, sp.y, sp.z);
        const base = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.6, 0.5, 12), spBaseMat);
        base.position.y = 0.25;
        const coil = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.65, 1.0, 10), spCoilMat);
        coil.position.y = 0.9;
        const pad = new THREE.Mesh(new THREE.CylinderGeometry(1.75, 1.75, 0.55, 14), spPadMat);
        pad.position.y = 1.5;
        sg.add(base, coil, pad);
        sp.mesh = sg;
        root.add(sg);
    }

    // 9. 650+ Spinning 3D Golden Rings guiding high-speed runs across the entire 2x island!
    const rings = [];
    const ringGeo = new THREE.TorusGeometry(0.72, 0.18, 12, 22);
    const ringMat = new THREE.MeshStandardMaterial({
        color: 0xFFD700,
        emissive: 0x6E4200,
        metalness: 0.78,
        roughness: 0.16
    });

    function addRing(x, y, z) {
        rings.push({
            x, y, z,
            mesh: { position: new THREE.Vector3(x, y, z), visible: true },
            collected: false,
            respawnTimer: 0
        });
    }

    // Opening sweeping ring ribbon straight down the North Speedway!
    for (let i = 0; i < 24; i++) {
        const z = -12 - i * 5.4;
        addRing(0, getGreenHillHeight(0, z) + 1.8, z);
    }
    // Extended North Speedway ribbon all the way to Frost Summit (-1860)
    for (let i = 0; i < 95; i++) {
        const rz = -150 - i * 18.0;
        const rx = Math.sin(i * 0.25) * 16;
        addRing(rx, getGreenHillHeight(rx, rz) + 2.0, rz);
    }
    // Extended South Speedway ribbon all the way to Emerald Jungle Summit (+1800)
    for (let i = 0; i < 92; i++) {
        const rz = 42 + i * 19.0;
        const rx = Math.sin(i * 0.26) * 14;
        addRing(rx, getGreenHillHeight(rx, rz) + 2.0, rz);
    }
    // Grand East-West Highway ribbons (±2100)
    for (let i = 0; i < 95; i++) {
        const rx = 55 + i * 21.5;
        const rz = 10 + Math.sin(i * 0.28) * 16;
        addRing(rx, getGreenHillHeight(rx, rz) + 2.0, rz);
    }
    for (let i = 0; i < 95; i++) {
        const rx = -55 - i * 21.5;
        const rz = 10 + Math.cos(i * 0.28) * 16;
        addRing(rx, getGreenHillHeight(rx, rz) + 2.0, rz);
    }
    // Inner East Speed Bowl rim (180, -90) + Obsidian Half-Pipe (740, -220) + Magma Speed Crater rim (1560, 480)
    for (let i = 0; i < 24; i++) {
        const a = (i / 24) * Math.PI * 2;
        const rx = 180 + Math.cos(a) * 58;
        const rz = -90 + Math.sin(a) * 66;
        addRing(rx, getGreenHillHeight(rx, rz) + 2.0, rz);
    }
    for (let i = 0; i < 24; i++) {
        const rz = -320 + i * 9.0;
        addRing(740, getGreenHillHeight(740, rz) + 2.0, rz);
    }
    for (let i = 0; i < 36; i++) {
        const a = (i / 36) * Math.PI * 2;
        const rx = 1560 + Math.cos(a) * 180;
        const rz = 480 + Math.sin(a) * 180;
        addRing(rx, getGreenHillHeight(rx, rz) + 2.2, rz);
    }
    // LAVA BIOME: Mount Magma base ring (r=350), volcano approach ribbons, & cinder cone arcs!
    for (let i = 0; i < 42; i++) {
        const a = (i / 42) * Math.PI * 2;
        const rx = 1580 + Math.cos(a) * 350;
        const rz = -80 + Math.sin(a) * 350;
        addRing(rx, getGreenHillHeight(rx, rz) + 2.4, rz);
    }
    for (let dir = 0; dir < 4; dir++) {
        const ang = dir * Math.PI * 0.5 + 0.35;
        for (let k = 0; k < 14; k++) {
            const dist = 360 + k * 24;
            const rx = 1580 + Math.cos(ang) * dist;
            const rz = -80 + Math.sin(ang) * dist;
            const ry = getGreenHillHeight(rx, rz);
            if (ry > 1.0 && Math.hypot(rx, rz) < WORLD_RADIUS - 180) addRing(rx, ry + 2.2, rz);
        }
    }
    const lavaConeRings = [
        [1060, -380], [1140, 260], [1960, -260], [1940, 340],
        [1340, -680], [1320, 860], [2160, 40]
    ];
    for (const [cx, cz] of lavaConeRings) {
        for (let i = 0; i < 14; i++) {
            const a = (i / 14) * Math.PI * 2;
            const rx = cx + Math.cos(a) * 54;
            const rz = cz + Math.sin(a) * 54;
            addRing(rx, getGreenHillHeight(rx, rz) + 2.2, rz);
        }
    }
    // SNOW BIOME: Frost Summit halo (r=260), alpine peak crowns, & twin ski-slalom ribbons!
    for (let i = 0; i < 36; i++) {
        const a = (i / 36) * Math.PI * 2;
        const rx = Math.cos(a) * 260;
        const rz = -1820 + Math.sin(a) * 260;
        if (Math.hypot(rx, rz) < WORLD_RADIUS - 160) {
            addRing(rx, getGreenHillHeight(rx, rz) + 2.3, rz);
        }
    }
    for (const side of [-1, 1]) {
        for (let i = 0; i < 32; i++) {
            const rz = -1700 + i * 24;
            const rx = side * (160 + Math.sin(i * 0.42) * 85 + i * 3.2);
            const ry = getGreenHillHeight(rx, rz);
            if (ry > 1.0) addRing(rx, ry + 2.2, rz);
        }
    }
    const snowPeakRings = [
        [460, -1180], [-460, -1180], [580, -1720], [-580, -1720],
        [260, -1420], [-260, -1420], [920, -1480], [-920, -1480]
    ];
    for (const [cx, cz] of snowPeakRings) {
        for (let i = 0; i < 12; i++) {
            const a = (i / 12) * Math.PI * 2;
            const rx = cx + Math.cos(a) * 48;
            const rz = cz + Math.sin(a) * 48;
            addRing(rx, getGreenHillHeight(rx, rz) + 2.2, rz);
        }
    }
    // Sky platform bonus rings
    for (const p of platforms) {
        for (let i = 0; i < 5; i++) {
            const a = (i / 5) * Math.PI * 2;
            addRing(p.x + Math.cos(a) * 5.0, p.y + 2.2, p.z + Math.sin(a) * 5.0);
        }
    }
    // 32-compass-point outer scenic ring ribbons across the whole 5200x5200 continent!
    for (let c = 0; c < 32; c++) {
        const ang = (c / 32) * Math.PI * 2;
        const dist = 520 + (c % 4) * 380;
        const cx = Math.cos(ang) * dist;
        const cz = Math.sin(ang) * dist;
        for (let k = 0; k < 7; k++) {
            const rx = cx + Math.cos(ang + 1.35) * (k - 3.0) * 6.5;
            const rz = cz + Math.sin(ang + 1.35) * (k - 3.0) * 6.5;
            const ry = getGreenHillHeight(rx, rz);
            if (ry > 0.5) addRing(rx, ry + 2.0, rz);
        }
    }

    // Single GPU InstancedMesh for all 650+ Golden Rings (1 draw call instead of 650+!)
    const ringInst = new THREE.InstancedMesh(ringGeo, ringMat, rings.length);
    const ringDummy = new THREE.Object3D();
    for (let i = 0; i < rings.length; i++) {
        const r = rings[i];
        ringDummy.position.set(r.x, r.y, r.z);
        ringDummy.rotation.set(0, r.x * 0.1, 0);
        ringDummy.scale.setScalar(1);
        ringDummy.updateMatrix();
        ringInst.setMatrixAt(i, ringDummy.matrix);
    }
    ringInst.instanceMatrix.needsUpdate = true;
    ringInst.frustumCulled = false;
    root.add(ringInst);

    // 10. 56 Patrolling 3D Badniks using Authentic Game-Ripped GLB Models (Egg Keeper, Buzz Bomber, Spinner!)
    const badniks = [];
    const freedFlickies = [];
    const gltfLoader = new GLTFLoader();
    const glbTemplates = { egg_keeper: null, buzzbomber: null, spinner: null, flicky: null };

    function prepareGlbTemplate(gltf, targetHeight, centerVertically = false) {
        const model = gltf.scene;
        model.updateMatrixWorld(true);
        const box = new THREE.Box3().setFromObject(model);
        const size = new THREE.Vector3();
        box.getSize(size);
        const scale = size.y > 0.001 ? targetHeight / size.y : 1.0;
        model.scale.setScalar(scale);
        model.updateMatrixWorld(true);
        const sb = new THREE.Box3().setFromObject(model);
        const center = new THREE.Vector3();
        sb.getCenter(center);
        model.position.set(
            -center.x,
            centerVertically ? -center.y : -sb.min.y,
            -center.z
        );
        model.traverse((obj) => {
            if (obj.isMesh) {
                obj.castShadow = true;
                obj.receiveShadow = true;
                obj.frustumCulled = false;
                const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
                for (const m of mats) {
                    if (!m) continue;
                    if (typeof m.metalness === 'number' && m.metalness > 0.45) m.metalness = 0.25;
                    if (typeof m.roughness === 'number' && m.roughness < 0.25) m.roughness = 0.38;
                    m.needsUpdate = true;
                }
            }
        });
        return { scene: model, animations: gltf.animations || [] };
    }

    function attachGlbToBadnik(b, tpl, preferredAnim) {
        const clone = SkeletonUtils.clone(tpl.scene);
        while (b.mesh.children.length > 0) b.mesh.remove(b.mesh.children[0]);
        b.mesh.add(clone);
        if (tpl.animations.length > 0) {
            b.mixer = new THREE.AnimationMixer(clone);
            const clip = tpl.animations.find((a) => a.name.toLowerCase().includes(preferredAnim)) || tpl.animations[0];
            if (clip) {
                const act = b.mixer.clipAction(clip);
                act.setLoop(THREE.LoopRepeat);
                act.play();
            }
        }
    }

    const badnikSpecs = [
        // Central & Inner Valleys
        { type: 'motobug', x: 24,   z: -26,  range: 10, speed: 6 },
        { type: 'motobug', x: -24,  z: -42,  range: 10, speed: 6.5 },
        { type: 'buzzer',  x: 42,   z: -32,  yOff: 6,  range: 14, speed: 7 },
        { type: 'spinner', x: 58,   z: -42,  yOff: 9,  range: 14, speed: 7 },
        { type: 'buzzer',  x: 74,   z: -50,  yOff: 11, range: 14, speed: 7 },
        // Inner East Speed Bowl, Half-Pipe & Lava Frontier
        { type: 'motobug', x: 180,  z: -90,  range: 22, speed: 7 },
        { type: 'motobug', x: 285,  z: -95,  range: 26, speed: 8 },
        { type: 'buzzer',  x: 720,  z: -260, yOff: 10, range: 24, speed: 7.5 },
        { type: 'spinner', x: 760,  z: -180, yOff: 12, range: 24, speed: 7.5 },
        { type: 'motobug', x: 540,  z: 25,   range: 28, speed: 8 },
        { type: 'buzzer',  x: 680,  z: 180,  yOff: 9,  range: 24, speed: 7.5 },
        // LAVA BIOME: Mount Magma, Cinder Cones & Magma Crater! (25+ enemies)
        { type: 'motobug', x: 960,  z: -220, range: 28, speed: 8 },
        { type: 'buzzer',  x: 1040, z: -360, yOff: 10, range: 26, speed: 8 },
        { type: 'spinner', x: 1080, z: -400, yOff: 12, range: 24, speed: 8.5 },
        { type: 'motobug', x: 1120, z: 240,  range: 28, speed: 8 },
        { type: 'buzzer',  x: 1180, z: 300,  yOff: 11, range: 26, speed: 8 },
        { type: 'motobug', x: 1240, z: -80,  range: 30, speed: 8.5 },
        { type: 'spinner', x: 1260, z: -150, yOff: 12, range: 26, speed: 8.5 },
        { type: 'motobug', x: 1320, z: 860,  range: 28, speed: 8 },
        { type: 'buzzer',  x: 1340, z: -680, yOff: 10, range: 26, speed: 8 },
        { type: 'spinner', x: 1390, z: -640, yOff: 13, range: 24, speed: 8.5 },
        { type: 'motobug', x: 1460, z: -460, range: 30, speed: 8 },
        { type: 'buzzer',  x: 1520, z: 320,  yOff: 10, range: 28, speed: 8 },
        { type: 'motobug', x: 1560, z: 480,  range: 30, speed: 8.5 },
        { type: 'spinner', x: 1620, z: 540,  yOff: 12, range: 28, speed: 8.5 },
        { type: 'buzzer',  x: 1720, z: 410,  yOff: 11, range: 26, speed: 8 },
        { type: 'motobug', x: 1860, z: -80,  range: 30, speed: 8.5 },
        { type: 'spinner', x: 1920, z: -180, yOff: 12, range: 28, speed: 8.5 },
        { type: 'motobug', x: 1960, z: -260, range: 28, speed: 8 },
        { type: 'buzzer',  x: 2010, z: -310, yOff: 11, range: 26, speed: 8 },
        { type: 'motobug', x: 1940, z: 340,  range: 28, speed: 8 },
        { type: 'spinner', x: 1980, z: 290,  yOff: 12, range: 26, speed: 8.5 },
        { type: 'buzzer',  x: 2100, z: 80,   yOff: 10, range: 28, speed: 8 },
        { type: 'motobug', x: 2160, z: 40,   range: 28, speed: 8.5 },
        { type: 'motobug', x: 1580, z: 240,  range: 26, speed: 8 },
        { type: 'spinner', x: 1580, z: -410, yOff: 12, range: 26, speed: 8.5 },
        // West Mesas & Far West Plateau
        { type: 'motobug', x: -85,  z: -55,  range: 18, speed: 6.5 },
        { type: 'spinner', x: -115, z: -70,  yOff: 8,  range: 14, speed: 6.5 },
        { type: 'motobug', x: -240, z: -98,  range: 22, speed: 7 },
        { type: 'buzzer',  x: -290, z: -115, yOff: 12, range: 18, speed: 7 },
        { type: 'motobug', x: -345, z: -130, range: 22, speed: 7.5 },
        { type: 'motobug', x: -540, z: 20,   range: 28, speed: 8 },
        { type: 'buzzer',  x: -660, z: -140, yOff: 10, range: 24, speed: 7.5 },
        { type: 'spinner', x: -720, z: -180, yOff: 12, range: 26, speed: 8 },
        { type: 'motobug', x: -860, z: 120,  range: 28, speed: 8 },
        // North Speedway, Snowpine Ridge & SNOW BIOME: Frost Summit & Glacier Valley! (25+ enemies)
        { type: 'motobug', x: 0,    z: -215, range: 24, speed: 7.5 },
        { type: 'buzzer',  x: 16,   z: -245, yOff: 8,  range: 16, speed: 7 },
        { type: 'motobug', x: -18,  z: -395, range: 24, speed: 8 },
        { type: 'spinner', x: 0,    z: -430, yOff: 11, range: 20, speed: 7.5 },
        { type: 'motobug', x: 24,   z: -620, range: 28, speed: 8 },
        { type: 'buzzer',  x: -30,  z: -740, yOff: 10, range: 24, speed: 7.5 },
        { type: 'spinner', x: 0,    z: -840, yOff: 12, range: 26, speed: 8 },
        { type: 'motobug', x: 140,  z: -860, range: 26, speed: 8 },
        { type: 'motobug', x: -140, z: -860, range: 26, speed: 8 },
        { type: 'motobug', x: 0,    z: -980, range: 28, speed: 8 },
        { type: 'buzzer',  x: -220, z: -1020, yOff: 10, range: 26, speed: 8 },
        { type: 'buzzer',  x: 220,  z: -1020, yOff: 10, range: 26, speed: 8 },
        { type: 'motobug', x: -460, z: -1180, range: 30, speed: 8.5 },
        { type: 'spinner', x: -420, z: -1240, yOff: 12, range: 26, speed: 8.5 },
        { type: 'motobug', x: 460,  z: -1180, range: 30, speed: 8.5 },
        { type: 'spinner', x: 420,  z: -1240, yOff: 12, range: 26, speed: 8.5 },
        { type: 'buzzer',  x: -160, z: -1320, yOff: 11, range: 26, speed: 8 },
        { type: 'buzzer',  x: 160,  z: -1320, yOff: 11, range: 26, speed: 8 },
        { type: 'motobug', x: 0,    z: -1420, range: 30, speed: 8.5 },
        { type: 'spinner', x: -260, z: -1420, yOff: 12, range: 28, speed: 8.5 },
        { type: 'spinner', x: 260,  z: -1420, yOff: 12, range: 28, speed: 8.5 },
        { type: 'motobug', x: -920, z: -1480, range: 28, speed: 8 },
        { type: 'buzzer',  x: -860, z: -1520, yOff: 11, range: 26, speed: 8 },
        { type: 'motobug', x: 920,  z: -1480, range: 28, speed: 8 },
        { type: 'buzzer',  x: 860,  z: -1520, yOff: 11, range: 26, speed: 8 },
        { type: 'motobug', x: -580, z: -1720, range: 30, speed: 8.5 },
        { type: 'spinner', x: -520, z: -1680, yOff: 12, range: 26, speed: 8.5 },
        { type: 'motobug', x: 580,  z: -1720, range: 30, speed: 8.5 },
        { type: 'spinner', x: 520,  z: -1680, yOff: 12, range: 26, speed: 8.5 },
        { type: 'buzzer',  x: -180, z: -1800, yOff: 11, range: 26, speed: 8 },
        { type: 'buzzer',  x: 180,  z: -1800, yOff: 11, range: 26, speed: 8 },
        { type: 'motobug', x: 0,    z: -1860, range: 28, speed: 8.5 },
        { type: 'spinner', x: 0,    z: -1680, yOff: 13, range: 28, speed: 8.5 },
        // South Speedway & Far South Grand Dunes
        { type: 'motobug', x: -35,  z: 42,   range: 18, speed: 6 },
        { type: 'motobug', x: 45,   z: 36,   range: 18, speed: 6 },
        { type: 'motobug', x: 0,    z: 145,  range: 22, speed: 7 },
        { type: 'buzzer',  x: 24,   z: 185,  yOff: 8,  range: 16, speed: 7 },
        { type: 'motobug', x: 215,  z: 225,  range: 26, speed: 7.5 },
        { type: 'spinner', x: 245,  z: 265,  yOff: 10, range: 18, speed: 7 },
        { type: 'motobug', x: -225, z: 220,  range: 26, speed: 7.5 },
        { type: 'buzzer',  x: -255, z: 255,  yOff: 10, range: 18, speed: 7 },
        { type: 'motobug', x: 0,    z: 480,  range: 28, speed: 8 },
        { type: 'buzzer',  x: 35,   z: 640,  yOff: 10, range: 24, speed: 7.5 },
        { type: 'spinner', x: 0,    z: 760,  yOff: 12, range: 26, speed: 8 },
        { type: 'motobug', x: 520,  z: 580,  range: 28, speed: 8 },
        { type: 'buzzer',  x: 560,  z: 640,  yOff: 10, range: 22, speed: 7.5 },
        { type: 'motobug', x: -520, z: 580,  range: 28, speed: 8 },
        { type: 'spinner', x: -560, z: 640,  yOff: 10, range: 22, speed: 7.5 },
        // Inner & Outer NE/NW Highlands
        { type: 'motobug', x: 265,  z: -295, range: 24, speed: 7.5 },
        { type: 'motobug', x: -265, z: -295, range: 24, speed: 7.5 },
        { type: 'motobug', x: 580,  z: -520, range: 28, speed: 8 },
        { type: 'buzzer',  x: 640,  z: -580, yOff: 11, range: 24, speed: 7.5 },
        { type: 'spinner', x: 700,  z: -620, yOff: 12, range: 24, speed: 8 },
        { type: 'motobug', x: -580, z: -520, range: 28, speed: 8 },
        { type: 'buzzer',  x: -640, z: -580, yOff: 11, range: 24, speed: 7.5 },
        { type: 'spinner', x: -700, z: -620, yOff: 12, range: 24, speed: 8 },
        { type: 'motobug', x: 880,  z: -320, range: 28, speed: 8 }
    ];
    for (const s of badnikSpecs) {
        const mesh = new THREE.Group();
        const baseY = getGreenHillHeight(s.x, s.z) + (s.yOff || 0);
        mesh.position.set(s.x, baseY, s.z);
        root.add(mesh);
        badniks.push({
            ...s,
            baseX: s.x,
            baseZ: s.z,
            y: baseY,
            phase: Math.random() * Math.PI * 2,
            alive: true,
            respawnTimer: 0,
            mixer: null,
            mesh
        });
    }

    // Load authentic Sonic Adventure / Sonic Generations GLB models asynchronously
    gltfLoader.load('./assets/egg_keeper.glb', (gltf) => {
        glbTemplates.egg_keeper = prepareGlbTemplate(gltf, 3.6, false);
        for (const b of badniks) {
            if (b.type === 'motobug') attachGlbToBadnik(b, glbTemplates.egg_keeper, 'idle');
        }
    });
    gltfLoader.load('./assets/buzzbomber.glb', (gltf) => {
        glbTemplates.buzzbomber = prepareGlbTemplate(gltf, 3.3, true);
        for (const b of badniks) {
            if (b.type === 'buzzer') attachGlbToBadnik(b, glbTemplates.buzzbomber, 'fly');
        }
    });
    gltfLoader.load('./assets/spinner.glb', (gltf) => {
        glbTemplates.spinner = prepareGlbTemplate(gltf, 2.9, true);
        for (const b of badniks) {
            if (b.type === 'spinner') attachGlbToBadnik(b, glbTemplates.spinner, 'spin');
        }
    });
    gltfLoader.load('./assets/flicky.glb', (gltf) => {
        glbTemplates.flicky = prepareGlbTemplate(gltf, 1.45, true);
    });

    function spawnFreedFlicky(pos) {
        const fg = new THREE.Group();
        fg.position.copy(pos);
        let mixer = null;
        if (glbTemplates.flicky) {
            const clone = SkeletonUtils.clone(glbTemplates.flicky.scene);
            fg.add(clone);
            if (glbTemplates.flicky.animations.length > 0) {
                mixer = new THREE.AnimationMixer(clone);
                const flyClip = glbTemplates.flicky.animations.find((a) => a.name.toLowerCase().includes('fly')) || glbTemplates.flicky.animations[0];
                if (flyClip) mixer.clipAction(flyClip).setLoop(THREE.LoopRepeat).play();
            }
        } else {
            const fallback = new THREE.Mesh(
                new THREE.SphereGeometry(0.45, 10, 8),
                new THREE.MeshStandardMaterial({ color: 0x38BDF8, emissive: 0x0284C7 })
            );
            fg.add(fallback);
        }
        root.add(fg);
        freedFlickies.push({
            mesh: fg,
            mixer,
            angle: Math.random() * Math.PI * 2,
            life: 2.2,
            maxLife: 2.2
        });
    }

    // 11. Biome-Aware Authentic 3D GLB Forests across the 5,200 x 5,200 4-Biome Island!
    const palmCoords = [
        [-22, 16], [24, 14], [-30, -14], [30, -10], [-52, 8], [55, 16],
        [-24, -76], [28, -82], [68, -16], [155, -35], [162, -88], [62, -125],
        [-75, -18], [-155, -42], [-148, -108], [-48, -145], [48, -155]
    ];
    for (let i = 0; i < 680; i++) {
        const ang = i * 2.39996;
        const rad = 34 + Math.pow(i / 680, 0.56) * (WORLD_RADIUS - 180);
        const px = Math.cos(ang) * rad;
        const pz = Math.sin(ang) * rad;
        if (Math.abs(px) < 28 && pz < 2050 && pz > -2100) continue;
        if (Math.abs(pz - 10) < 26 && Math.abs(px) < 2100) continue;
        palmCoords.push([px, pz]);
    }
    const palm1List = [], palm2List = [], snowPine1 = [], snowPine2 = [];
    for (let i = 0; i < palmCoords.length; i++) {
        const [px, pz] = palmCoords[i];
        const py = getGreenHillHeight(px, pz);
        if (py < 0.8) continue;
        const n = getGreenHillNormal(px, pz);
        if (n.y < 0.85) continue;
        const bw = getBiomeWeights(px, pz);
        if (bw.lava > 0.35) continue;

        if (bw.snow > 0.42) {
            const s = 0.92 + (i % 4) * 0.18;
            const entry = { x: px, y: py - 0.45, z: pz, ry: i * 1.1, s };
            if (i % 2 === 0) snowPine1.push(entry); else snowPine2.push(entry);
            continue;
        }
        const s = (0.88 + (i % 4) * 0.14) * (1 + bw.jungle * 0.28);
        const entry = { x: px, y: py - 0.45, z: pz, ry: i * 1.1, s };
        if (i % 2 === 0) palm1List.push(entry); else palm2List.push(entry);

        if (i % 7 === 0 && bw.grass > 0.5) {
            const fl = createSunflower(0.95 + (i % 2) * 0.25);
            const fx = px + 5.5;
            const fz = pz + 3.2;
            fl.position.set(fx, getGreenHillHeight(fx, fz), fz);
            fl.rotation.y = i * 0.8;
            root.add(fl);
        }
    }
    spawnInstancedNature('./assets/nature/PalmTree_1.glb', 17.5, palm1List, true);
    spawnInstancedNature('./assets/nature/PalmTree_2.glb', 16.5, palm2List, true);

    // 11B. Broadleaf Island Groves, Extra-Dense South Rainforest Canopy, & North Alpine Snow Pine Forests!
    const tree1List = [], tree2List = [];
    for (let i = 0; i < 740; i++) {
        const ang = i * 2.39996 + 0.55;
        const rad = 28 + Math.pow(i / 740, 0.56) * (WORLD_RADIUS - 185);
        const tx = Math.cos(ang) * rad;
        const tz = Math.sin(ang) * rad;
        if (Math.abs(tx) < 28 && tz < 2050 && tz > -2100) continue;
        if (Math.abs(tz - 10) < 26 && Math.abs(tx) < 2100) continue;
        const ty = getGreenHillHeight(tx, tz);
        if (ty < 0.8) continue;
        const n = getGreenHillNormal(tx, tz);
        if (n.y < 0.86) continue;
        const bw = getBiomeWeights(tx, tz);
        if (bw.lava > 0.32) continue;

        if (bw.snow > 0.38) {
            const s = 0.90 + (i % 4) * 0.20;
            const entry = { x: tx, y: ty - 0.45, z: tz, ry: i * 1.4, s };
            if (i % 2 === 0) snowPine1.push(entry); else snowPine2.push(entry);
        } else {
            const s = (0.88 + (i % 4) * 0.16) * (1 + bw.jungle * 0.42);
            const entry = { x: tx, y: ty - 0.45, z: tz, ry: i * 1.4, s };
            if (i % 2 === 0) tree1List.push(entry); else tree2List.push(entry);
        }
    }
    spawnInstancedNature('./assets/nature/CommonTree_1.glb', 15.0, tree1List, true);
    spawnInstancedNature('./assets/nature/CommonTree_2.glb', 14.5, tree2List, true);
    spawnInstancedNature('./assets/nature/PineTree_Snow_1.glb', 17.0, snowPine1, true);
    spawnInstancedNature('./assets/nature/PineTree_Snow_2.glb', 16.0, snowPine2, true);

    // 12. Ornate SA2-Style CHAO GARDEN WARP ARCHWAY right beside spawn at (18, groundY, 10)
    const portalPos = new THREE.Vector3(18, getGreenHillHeight(18, 10), 10);
    const portalGroup = new THREE.Group();
    portalGroup.position.copy(portalPos);

    const archMat = new THREE.MeshStandardMaterial({ color: 0xF8FAFC, roughness: 0.52 });
    const goldTrimMat = new THREE.MeshStandardMaterial({ color: 0xFACC15, metalness: 0.65, roughness: 0.25 });
    const crystalMat = new THREE.MeshStandardMaterial({ color: 0x38BDF8, emissive: 0x0284C7, roughness: 0.15 });

    // Stepped marble platform base
    const baseStep = new THREE.Mesh(new THREE.BoxGeometry(9.6, 0.7, 3.6), archMat);
    baseStep.position.y = 0.35;
    baseStep.receiveShadow = true;
    portalGroup.add(baseStep);

    [-3.4, 3.4].forEach((px) => {
        const plinth = new THREE.Mesh(new THREE.BoxGeometry(2.2, 1.2, 2.2), archMat);
        plinth.position.set(px, 1.1, 0);
        const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.72, 0.88, 6.4, 12), archMat);
        pillar.position.set(px, 4.6, 0);
        pillar.castShadow = true;
        const cap = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 0.82, 0.65, 12), goldTrimMat);
        cap.position.set(px, 7.6, 0);
        portalGroup.add(plinth, pillar, cap);
    });
    const topArch = new THREE.Mesh(new THREE.TorusGeometry(3.4, 0.68, 12, 24, Math.PI), archMat);
    topArch.position.set(0, 7.6, 0);
    const goldArch = new THREE.Mesh(new THREE.TorusGeometry(3.4, 0.22, 10, 24, Math.PI), goldTrimMat);
    goldArch.position.set(0, 7.6, 0.55);
    const keystone = new THREE.Mesh(new THREE.OctahedronGeometry(0.95, 0), crystalMat);
    keystone.position.set(0, 11.4, 0);
    const portalRing = new THREE.Mesh(new THREE.TorusGeometry(2.75, 0.24, 12, 28), crystalMat);
    portalRing.position.set(0, 4.6, 0);
    const portalDisc = new THREE.Mesh(
        new THREE.CircleGeometry(2.55, 24),
        new THREE.MeshBasicMaterial({ color: 0x7DD3FC, transparent: true, opacity: 0.52, side: THREE.DoubleSide })
    );
    portalDisc.position.set(0, 4.6, 0);
    portalGroup.add(topArch, goldArch, keystone, portalRing, portalDisc);
    root.add(portalGroup);

    // 13. AAA GPU Dynamic Weather System (Snowfall in North, Rain + Splashes in South, Embers in East!)
    const weather = createWeatherSystem(root, getGreenHillHeight);
    const moodTmpColor = new THREE.Color();

    // 14. Combat Aggro Telegraph Rings & Enemy Plasma Projectiles (Badniks actively attack Sonic!)
    const enemyProjectiles = [];
    const projGeo = new THREE.SphereGeometry(0.68, 10, 8);
    const projMat = new THREE.MeshBasicMaterial({ color: 0xFF3B30 });
    const projHaloGeo = new THREE.RingGeometry(0.75, 1.05, 12);
    const projHaloMat = new THREE.MeshBasicMaterial({ color: 0xFACC15, transparent: true, opacity: 0.78, side: THREE.DoubleSide });
    const warnRingGeo = new THREE.RingGeometry(1.7, 2.25, 20);
    const warnRingMat = new THREE.MeshBasicMaterial({ color: 0xEF4444, transparent: true, opacity: 0.85, side: THREE.DoubleSide });

    function initBadnikCombat(b, isElite = false) {
        b.isElite = isElite;
        b.aggroState = 'patrol'; // 'patrol' | 'telegraph' | 'charge' | 'recover'
        b.aggroTimer = 0;
        b.attackCooldown = 1.2 + Math.random() * 1.4;
        b.chargeVX = 0;
        b.chargeVZ = 0;
        const wr = new THREE.Mesh(warnRingGeo, warnRingMat.clone());
        wr.rotation.x = -Math.PI / 2;
        wr.position.y = 0.25;
        wr.visible = false;
        b.mesh.add(wr);
        b.warnRing = wr;
        if (isElite) b.mesh.scale.setScalar(1.28);
    }
    for (const b of badniks) initBadnikCombat(b, false);

    function spawnEnemyProjectile(x, y, z, dirX, dirY, dirZ, speed = 42) {
        const g = new THREE.Group();
        const core = new THREE.Mesh(projGeo, projMat);
        const halo = new THREE.Mesh(projHaloGeo, projHaloMat);
        g.add(core, halo);
        g.position.set(x, y, z);
        root.add(g);
        enemyProjectiles.push({
            mesh: g,
            x, y, z,
            vx: dirX * speed,
            vy: dirY * speed,
            vz: dirZ * speed,
            life: 3.0
        });
    }

    // 15. 20 Vertical Exploration RED STAR RINGS (5 per biome, high on peaks, arches & sky platforms!)
    const redStarRings = [];
    const rsRingGeo = new THREE.TorusGeometry(1.75, 0.34, 12, 24);
    const rsRingMat = new THREE.MeshStandardMaterial({ color: 0xEF4444, emissive: 0xB91C1C, emissiveIntensity: 0.75, metalness: 0.6, roughness: 0.2 });
    const rsCoreGeo = new THREE.OctahedronGeometry(0.95, 0);
    const rsCoreMat = new THREE.MeshBasicMaterial({ color: 0xFEF08A });
    const rsBeamGeo = new THREE.CylinderGeometry(0.28, 0.65, 58, 10, 1, true);
    const rsBeamMat = new THREE.MeshBasicMaterial({ color: 0xEF4444, transparent: true, opacity: 0.22, side: THREE.DoubleSide, depthWrite: false });

    const redStarSpecs = [
        // Green Hill (5)
        { id: 'rs_gh_1', biome: 'grass',  x: 0,     z: -115,  yAdd: 12 },
        { id: 'rs_gh_2', biome: 'grass',  x: 180,   z: -90,   yAdd: 18 },
        { id: 'rs_gh_3', biome: 'grass',  x: -240,  z: -100,  yAdd: 16 },
        { id: 'rs_gh_4', biome: 'grass',  x: -660,  z: -140,  yAdd: 22 },
        { id: 'rs_gh_5', biome: 'grass',  x: -1520, z: -340,  yAdd: 26 },
        // Magma Volcano (5)
        { id: 'rs_lava_1', biome: 'lava', x: 740,   z: -220,  yAdd: 22 },
        { id: 'rs_lava_2', biome: 'lava', x: 1060,  z: -380,  yAdd: 20 },
        { id: 'rs_lava_3', biome: 'lava', x: 1560,  z: 480,   yAdd: 24 },
        { id: 'rs_lava_4', biome: 'lava', x: 1960,  z: -260,  yAdd: 20 },
        { id: 'rs_lava_5', biome: 'lava', x: 1580,  z: -80,   yAdd: 16 },
        // Frost Summit (5)
        { id: 'rs_snow_1', biome: 'snow', x: 0,     z: -980,  yAdd: 18 },
        { id: 'rs_snow_2', biome: 'snow', x: -460,  z: -1180, yAdd: 20 },
        { id: 'rs_snow_3', biome: 'snow', x: 460,   z: -1180, yAdd: 20 },
        { id: 'rs_snow_4', biome: 'snow', x: -580,  z: -1720, yAdd: 22 },
        { id: 'rs_snow_5', biome: 'snow', x: 0,     z: -1820, yAdd: 24 },
        // Emerald Jungle (5)
        { id: 'rs_jng_1', biome: 'jungle', x: 0,    z: 1060,  yAdd: 18 },
        { id: 'rs_jng_2', biome: 'jungle', x: 260,  z: 1220,  yAdd: 18 },
        { id: 'rs_jng_3', biome: 'jungle', x: -320, z: 1380,  yAdd: 20 },
        { id: 'rs_jng_4', biome: 'jungle', x: 520,  z: 1460,  yAdd: 22 },
        { id: 'rs_jng_5', biome: 'jungle', x: 0,    z: 1780,  yAdd: 24 }
    ];
    for (const spec of redStarSpecs) {
        const g = new THREE.Group();
        const y = getGreenHillHeight(spec.x, spec.z) + spec.yAdd;
        const ring = new THREE.Mesh(rsRingGeo, rsRingMat);
        const core = new THREE.Mesh(rsCoreGeo, rsCoreMat);
        const beam = new THREE.Mesh(rsBeamGeo, rsBeamMat);
        beam.position.y = 26;
        g.add(ring, core, beam);
        g.position.set(spec.x, y, spec.z);
        root.add(g);
        redStarRings.push({ ...spec, y, mesh: g, core, beam, collected: false });
    }

    // 16. 4 Guarded EGG CAPSULE OUTPOSTS (1 per biome, locked by elite attacking badniks!)
    const outposts = [];
    const capBaseMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.65, roughness: 0.35 });
    const capGlassMat = new THREE.MeshStandardMaterial({ color: 0x38BDF8, transparent: true, opacity: 0.45, emissive: 0x0284C7, emissiveIntensity: 0.35, roughness: 0.15 });
    const capTopMat = new THREE.MeshStandardMaterial({ color: 0xFACC15, metalness: 0.7, roughness: 0.25 });
    const capShieldGeo = new THREE.SphereGeometry(7.2, 20, 14);
    const outpostSpecs = [
        { id: 'out_gh',   name: 'Green Hill Outpost',     biome: 'grass',  x: 140,  z: -180,  guards: 4 },
        { id: 'out_lava', name: 'Magma Crater Outpost',   biome: 'lava',   x: 1260, z: 260,   guards: 5 },
        { id: 'out_snow', name: 'Glacier Valley Outpost', biome: 'snow',   x: -380, z: -1240, guards: 5 },
        { id: 'out_jng',  name: 'Jungle Temple Outpost',  biome: 'jungle', x: 140,  z: 1260,  guards: 5 }
    ];
    for (const os of outpostSpecs) {
        const g = new THREE.Group();
        const y = getGreenHillHeight(os.x, os.z);
        g.position.set(os.x, y, os.z);

        const base = new THREE.Mesh(new THREE.CylinderGeometry(4.2, 4.9, 2.2, 16), capBaseMat);
        base.position.y = 1.1;
        base.castShadow = true;
        const body = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 3.2, 5.2, 16), capGlassMat);
        body.position.y = 4.6;
        const innerCore = new THREE.Mesh(new THREE.OctahedronGeometry(1.4, 0), new THREE.MeshBasicMaterial({ color: 0xFEF08A }));
        innerCore.position.y = 4.6;
        const capTop = new THREE.Mesh(new THREE.CylinderGeometry(2.8, 3.6, 1.2, 16), capTopMat);
        capTop.position.y = 7.6;
        const btn = new THREE.Mesh(new THREE.CylinderGeometry(1.7, 1.7, 0.8, 12), new THREE.MeshStandardMaterial({ color: 0xEF4444, emissive: 0x991B1B, emissiveIntensity: 0.4 }));
        btn.position.y = 8.4;

        const shieldMat = new THREE.MeshBasicMaterial({ color: 0xEF4444, transparent: true, opacity: 0.28, wireframe: true });
        const shield = new THREE.Mesh(capShieldGeo, shieldMat);
        shield.position.y = 4.2;

        const beacon = new THREE.Mesh(
            new THREE.CylinderGeometry(0.45, 1.1, 80, 10, 1, true),
            new THREE.MeshBasicMaterial({ color: 0xF97316, transparent: true, opacity: 0.16, side: THREE.DoubleSide, depthWrite: false })
        );
        beacon.position.y = 40;

        g.add(base, body, innerCore, capTop, btn, shield, beacon);
        root.add(g);

        const guardList = [];
        for (let i = 0; i < os.guards; i++) {
            const ang = (i / os.guards) * Math.PI * 2;
            const gx = os.x + Math.cos(ang) * 20;
            const gz = os.z + Math.sin(ang) * 20;
            const type = i % 3 === 0 ? 'motobug' : (i % 3 === 1 ? 'buzzer' : 'spinner');
            const yOff = type === 'motobug' ? 0 : (type === 'buzzer' ? 8 : 10);
            const bm = new THREE.Group();
            const by = getGreenHillHeight(gx, gz) + yOff;
            bm.position.set(gx, by, gz);
            root.add(bm);
            const guardObj = {
                type,
                x: gx, z: gz, y: by,
                baseX: gx, baseZ: gz,
                yOff,
                range: 18,
                speed: 9.5,
                phase: ang,
                alive: true,
                respawnTimer: 0,
                mixer: null,
                mesh: bm,
                outpostId: os.id
            };
            initBadnikCombat(guardObj, true);
            badniks.push(guardObj);
            guardList.push(guardObj);
        }

        outposts.push({
            ...os,
            y,
            mesh: g,
            shield,
            beacon,
            innerCore,
            guards: guardList,
            cleared: false,
            shieldDown: false
        });
    }

    // 17. 4 Biome TIME TRIAL COURSES (Start Gate + Boost Checkpoint Rings + Finish Gate!)
    const timeTrials = [];
    const ttStartMat = new THREE.MeshStandardMaterial({ color: 0x22C55E, emissive: 0x15803D, emissiveIntensity: 0.75, roughness: 0.25 });
    const ttCpMat    = new THREE.MeshStandardMaterial({ color: 0x38BDF8, emissive: 0x0284C7, emissiveIntensity: 0.85, roughness: 0.2 });
    const ttFinMat   = new THREE.MeshStandardMaterial({ color: 0xFACC15, emissive: 0xCA8A04, emissiveIntensity: 0.9, roughness: 0.2 });
    const ttRingGeo  = new THREE.TorusGeometry(6.8, 0.72, 12, 28);
    const ttBeamGeo  = new THREE.CylinderGeometry(0.6, 1.4, 95, 10, 1, true);

    function makeTrialGate(x, z, mat, beamColor, faceX, faceZ) {
        const y = getGreenHillHeight(x, z);
        const g = new THREE.Group();
        const ring = new THREE.Mesh(ttRingGeo, mat);
        ring.position.y = 7.4;
        const beam = new THREE.Mesh(ttBeamGeo, new THREE.MeshBasicMaterial({ color: beamColor, transparent: true, opacity: 0.16, side: THREE.DoubleSide, depthWrite: false }));
        beam.position.y = 48;
        g.add(ring, beam);
        g.position.set(x, y, z);
        g.rotation.y = Math.atan2(faceX - x, faceZ - z);
        root.add(g);
        return { x, y, z, mesh: g, ring, beam };
    }

    for (const c of TIME_TRIAL_COURSES) {
        const firstCp = c.checkpoints[0];
        const lastCp = c.checkpoints[c.checkpoints.length - 1];
        const startGate = makeTrialGate(c.start[0], c.start[1], ttStartMat, 0x22C55E, firstCp[0], firstCp[1]);
        const cpGates = c.checkpoints.map((pt, idx) => {
            const nxt = idx + 1 < c.checkpoints.length ? c.checkpoints[idx + 1] : c.finish;
            const gt = makeTrialGate(pt[0], pt[1], ttCpMat, 0x38BDF8, nxt[0], nxt[1]);
            gt.beam.visible = false;
            return gt;
        });
        const finishGate = makeTrialGate(c.finish[0], c.finish[1], ttFinMat, 0xFACC15, lastCp[0], lastCp[1]);
        finishGate.beam.visible = false;
        timeTrials.push({ ...c, startGate, cpGates, finishGate });
    }

    return {
        root,
        ocean,
        platforms,
        dashPads,
        springs,
        rings,
        badniks,
        enemyProjectiles,
        redStarRings,
        outposts,
        timeTrials,
        portalPos,
        portalRing,
        portalDisc,
        spawnFreedFlicky,
        getHeight: getGreenHillHeight,
        getNormal: getGreenHillNormal,
        getBiomeWeights,
        getBiomeName,
        update(dt, time, playerPos) {
            if (playerPos) {
                sun.target.position.set(playerPos.x, playerPos.y, playerPos.z);
                sun.position.set(playerPos.x + 85, playerPos.y + 130, playerPos.z + 65);
                grassUniforms.uPlayerPos.value.copy(playerPos);
                updateGrassChunks(playerPos.x, playerPos.z);

                // Smooth AAA 4-biome atmosphere & dynamic weather blending!
                const w = getBiomeWeights(playerPos.x, playerPos.z);
                weather.update(dt, time, playerPos, w);

                // Blend Sky Zenith, Mid-Sky, and Horizon smoothly per biome
                skyUniforms.uZenith.value.set(
                    0.04 * w.grass + 0.16 * w.lava + 0.14 * w.snow + 0.08 * w.jungle,
                    0.28 * w.grass + 0.07 * w.lava + 0.34 * w.snow + 0.24 * w.jungle,
                    0.78 * w.grass + 0.08 * w.lava + 0.64 * w.snow + 0.38 * w.jungle
                );
                skyUniforms.uMidSky.value.set(
                    0.14 * w.grass + 0.42 * w.lava + 0.46 * w.snow + 0.24 * w.jungle,
                    0.56 * w.grass + 0.17 * w.lava + 0.64 * w.snow + 0.44 * w.jungle,
                    0.96 * w.grass + 0.12 * w.lava + 0.86 * w.snow + 0.52 * w.jungle
                );
                skyUniforms.uHorizon.value.set(
                    0.58 * w.grass + 0.78 * w.lava + 0.78 * w.snow + 0.44 * w.jungle,
                    0.86 * w.grass + 0.36 * w.lava + 0.88 * w.snow + 0.62 * w.jungle,
                    1.00 * w.grass + 0.20 * w.lava + 0.98 * w.snow + 0.64 * w.jungle
                );
                const fogR = 0.49 * w.grass + 0.62 * w.lava + 0.76 * w.snow + 0.42 * w.jungle;
                const fogG = 0.78 * w.grass + 0.28 * w.lava + 0.86 * w.snow + 0.58 * w.jungle;
                const fogB = 0.98 * w.grass + 0.18 * w.lava + 0.96 * w.snow + 0.60 * w.jungle;
                const fogDens = 0.00024 * w.grass + 0.00036 * w.lava + 0.00038 * w.snow + 0.00044 * w.jungle;
                if (scene.fog) {
                    moodTmpColor.setRGB(fogR, fogG, fogB);
                    scene.fog.color.copy(moodTmpColor);
                    scene.fog.density = fogDens;
                }
                grassUniforms.uFogColor.value.setRGB(fogR, fogG, fogB);
                grassUniforms.uFogDensity.value = fogDens;
                sun.intensity = 1.65 * w.grass + 1.50 * w.lava + 1.48 * w.snow + 1.25 * w.jungle;
                sun.color.setRGB(
                    1.00 * w.grass + 1.00 * w.lava + 0.94 * w.snow + 0.88 * w.jungle,
                    0.96 * w.grass + 0.72 * w.lava + 0.97 * w.snow + 0.95 * w.jungle,
                    0.86 * w.grass + 0.52 * w.lava + 1.00 * w.snow + 0.96 * w.jungle
                );
            }
            grassUniforms.uWindTime.value = time;
            terrainUniforms.uTime.value = time;
            lavaUniforms.uTime.value = time;
            oceanUniforms.uTime.value = time;
            portalRing.rotation.z = time * 1.4;
            portalDisc.material.opacity = 0.45 + Math.sin(time * 3.5) * 0.18;

            // Spin & hide/respawn all golden rings in a single GPU InstancedMesh!
            for (let i = 0; i < rings.length; i++) {
                const r = rings[i];
                if (r.collected) {
                    r.respawnTimer -= dt;
                    if (r.respawnTimer <= 0) {
                        r.collected = false;
                        r.mesh.visible = true;
                    }
                }
                ringDummy.position.set(r.x, r.y, r.z);
                ringDummy.rotation.set(0, time * 3.4 + r.x * 0.1, 0);
                ringDummy.scale.setScalar(r.collected ? 0.0001 : 1);
                ringDummy.updateMatrix();
                ringInst.setMatrixAt(i, ringDummy.matrix);
            }
            ringInst.instanceMatrix.needsUpdate = true;

            // Animate 20 Red Star Rings
            for (const rs of redStarRings) {
                if (rs.collected) continue;
                rs.mesh.rotation.y = time * 2.2 + rs.x * 0.01;
                rs.core.rotation.x = time * 3.0;
                rs.mesh.position.y = rs.y + Math.sin(time * 2.6 + rs.z * 0.05) * 0.9;
            }

            // Animate Guarded Outposts
            for (const op of outposts) {
                if (op.cleared) continue;
                op.innerCore.rotation.y = time * 2.8;
                op.innerCore.rotation.x = time * 1.4;
                if (!op.shieldDown) {
                    op.shield.rotation.y = time * 0.9;
                    const rem = op.guards.filter((g) => g.alive).length;
                    if (rem === 0) {
                        op.shieldDown = true;
                        op.shield.visible = false;
                    }
                }
            }

            // Animate dash pad cooldowns & springs
            for (const dp of dashPads) {
                if (dp.cooldown > 0) dp.cooldown -= dt;
            }
            for (const sp of springs) {
                if (sp.cooldown > 0) sp.cooldown -= dt;
                const bounce = sp.cooldown > 0 ? 1 + Math.sin(sp.cooldown * 35) * 0.25 : 1;
                sp.mesh.scale.set(1, bounce, 1);
            }

            // Aggressive Patrol + Attack AI for 3D GLB Badniks!
            for (const b of badniks) {
                if (!b.alive) {
                    // Outpost guards stay down once defeated until outpost cleared!
                    if (b.outpostId) continue;
                    b.respawnTimer -= dt;
                    if (b.respawnTimer <= 0) {
                        b.alive = true;
                        b.aggroState = 'patrol';
                        b.mesh.visible = true;
                        if (b.warnRing) b.warnRing.visible = false;
                    }
                    continue;
                }
                if (b.mixer) b.mixer.update(dt);
                if (b.attackCooldown > 0) b.attackCooldown -= dt;

                const distToPlayer = playerPos ? Math.hypot(playerPos.x - b.x, playerPos.z - b.z) : 9999;
                const aggroDist = b.isElite ? 68 : (b.type === 'motobug' ? 42 : 56);

                if (b.aggroState === 'telegraph') {
                    b.aggroTimer -= dt;
                    if (b.warnRing) {
                        b.warnRing.visible = true;
                        b.warnRing.scale.setScalar(1.0 + Math.sin(time * 28) * 0.28);
                    }
                    if (playerPos) {
                        b.mesh.rotation.y = Math.atan2(playerPos.x - b.x, playerPos.z - b.z);
                    }
                    if (b.aggroTimer <= 0 && playerPos) {
                        const dx = playerPos.x - b.x;
                        const dy = (playerPos.y + 1.2) - (b.y + 0.8);
                        const dz = playerPos.z - b.z;
                        const d = Math.max(0.01, Math.hypot(dx, dy, dz));
                        const hd = Math.max(0.01, Math.hypot(dx, dz));
                        if (b.type === 'buzzer') {
                            // Buzz Bomber fires plasma stinger toward Sonic!
                            spawnEnemyProjectile(b.x, b.y + 0.6, b.z, dx / d, dy / d, dz / d, b.isElite ? 52 : 40);
                            b.aggroState = 'patrol';
                            b.attackCooldown = b.isElite ? 2.1 : 3.2;
                            if (b.warnRing) b.warnRing.visible = false;
                        } else {
                            // Motobug / Spinner CHARGES straight at Sonic!
                            const chargeSpd = b.isElite ? 48 : 36;
                            b.chargeVX = (dx / hd) * chargeSpd;
                            b.chargeVZ = (dz / hd) * chargeSpd;
                            b.aggroState = 'charge';
                            b.aggroTimer = 0.85;
                        }
                    }
                } else if (b.aggroState === 'charge') {
                    b.aggroTimer -= dt;
                    b.x += b.chargeVX * dt;
                    b.z += b.chargeVZ * dt;
                    // Tether gently around home spot so badniks never drift off cliffs
                    if (Math.hypot(b.x - b.baseX, b.z - b.baseZ) > b.range * 2.4) {
                        b.aggroTimer = 0;
                    }
                    if (b.aggroTimer <= 0) {
                        b.aggroState = 'patrol';
                        b.attackCooldown = b.isElite ? 1.8 : 2.8;
                        if (b.warnRing) b.warnRing.visible = false;
                    }
                } else {
                    if (b.warnRing) b.warnRing.visible = false;
                    b.phase += dt * (b.speed * 0.12);
                    const nx = b.baseX + Math.sin(b.phase) * b.range;
                    const nz = b.baseZ + Math.cos(b.phase * 0.6) * (b.range * 0.35);
                    const dx = nx - b.x;
                    const dz = nz - b.z;
                    b.x += dx * Math.min(1, dt * 4.5);
                    b.z += dz * Math.min(1, dt * 4.5);
                    if (b.type === 'spinner') b.mesh.rotation.y += dt * 4.2;
                    else if (Math.hypot(dx, dz) > 0.001) b.mesh.rotation.y = Math.atan2(dx, dz);

                    // Trigger aggro telegraph when Sonic enters range!
                    if (distToPlayer < aggroDist && b.attackCooldown <= 0) {
                        b.aggroState = 'telegraph';
                        b.aggroTimer = b.isElite ? 0.50 : 0.70;
                    }
                }

                b.y = getGreenHillHeight(b.x, b.z) + (b.yOff ? b.yOff + Math.sin(time * 4 + b.phase) * 1.4 : 0);
                b.mesh.position.set(b.x, b.y, b.z);
                if (b.type === 'spinner' && b.aggroState !== 'telegraph') b.mesh.rotation.y += dt * 5.0;
            }

            // Update flying Enemy Plasma Projectiles!
            for (let i = enemyProjectiles.length - 1; i >= 0; i--) {
                const pr = enemyProjectiles[i];
                pr.life -= dt;
                pr.x += pr.vx * dt;
                pr.y += pr.vy * dt;
                pr.z += pr.vz * dt;
                pr.mesh.position.set(pr.x, pr.y, pr.z);
                pr.mesh.rotation.y += dt * 8;
                if (pr.life <= 0 || pr.y < getGreenHillHeight(pr.x, pr.z) - 0.5) {
                    root.remove(pr.mesh);
                    enemyProjectiles.splice(i, 1);
                }
            }

            // Animate freed 3D Flickies fluttering joyfully into the sky!
            for (let i = freedFlickies.length - 1; i >= 0; i--) {
                const f = freedFlickies[i];
                f.life -= dt;
                f.angle += dt * 5.2;
                f.mesh.position.x += Math.cos(f.angle) * 6.5 * dt;
                f.mesh.position.z += Math.sin(f.angle) * 6.5 * dt;
                f.mesh.position.y += 11.0 * dt;
                f.mesh.rotation.y = -f.angle;
                if (f.mixer) f.mixer.update(dt * 1.8);
                if (f.life < 0.45) {
                    f.mesh.scale.setScalar(Math.max(0.01, f.life / 0.45));
                }
                if (f.life <= 0) {
                    root.remove(f.mesh);
                    freedFlickies.splice(i, 1);
                }
            }
        }
    };
}
