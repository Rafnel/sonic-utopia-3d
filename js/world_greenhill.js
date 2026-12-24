import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';

// ============================================================================
// GREEN HILL ZONE 3D OPEN-WORLD SANDBOX (SONIC UTOPIA STYLE)
// Continuous analytical heightfield + sweeping valleys, speed bowl, mesas,
// giant traversable 3D Loop-de-Loop, dash panels, springs, rings, badniks,
// palm trees, waterfalls, ocean horizon, and Chao Garden Warp Portal!
// ============================================================================

export const WORLD_RADIUS = 620;

// Smooth analytical heightfield across a massive 1,240 x 1,240 Green Hill Island!
export function getGreenHillHeight(x, z) {
    // 1. Flat welcoming spawn plaza around (0, 8)
    const distSpawn = Math.hypot(x, z - 8);
    const spawnBlend = Math.min(1, Math.max(0, (distSpawn - 26) / 30));

    // 2. Sweeping Sonic Utopia rolling hills across the entire island
    let h =
        Math.sin(x * 0.015) * Math.cos(z * 0.014) * 14 +
        Math.sin((x + z) * 0.009) * 11 +
        Math.cos(x * 0.032 - z * 0.026) * 4.5 +
        4.2;

    // 3. North-South Grand Speed Corridor along x ≈ 0 (connects Spawn -> Loop #1 -> Far North Loop #2 & South Loop #3!)
    const corridorDist = Math.abs(x);
    if (z < 290 && z > -410 && corridorDist < 38) {
        const cFactor = Math.max(0, 1 - corridorDist / 38);
        const target = 3.2 + Math.sin(z * 0.014) * 3.5;
        h = h * (1 - cFactor * 0.88) + target * (cFactor * 0.88);
    }

    // 4. Inner East Speed Bowl around (115, -60)
    {
        const bx = (x - 115) / 58;
        const bz = (z + 60) / 68;
        const bDist = Math.hypot(bx, bz);
        if (bDist < 1.35) {
            const bowlProfile = bDist < 0.72
                ? -12 * (1 - (bDist / 0.72) ** 2) + 4
                : Math.sin(((bDist - 0.72) / 0.63) * Math.PI) * 24 + 4;
            const blend = Math.max(0, 1 - Math.max(0, bDist - 0.9) / 0.45);
            h = h * (1 - blend) + bowlProfile * blend;
        }
    }

    // 5. Outer East Mega Half-Pipe Skatepark Canyon around (310, -110) — carve banked walls & launch huge air!
    {
        const hx = (x - 310) / 92;
        const hz = (z + 110) / 145;
        const hDist = Math.hypot(hx, hz);
        if (hDist < 1.25) {
            const wall = Math.pow(Math.min(1, Math.abs(hx)), 2.2) * 38;
            const pipeProfile = -4 + wall;
            const blend = Math.max(0, 1 - Math.max(0, hDist - 0.75) / 0.5);
            h = h * (1 - blend) + pipeProfile * blend;
        }
    }

    // 6. West Checkerboard Mesa #1 (-135, -75) & Outer Towering Mesa #2 (-320, -115)
    {
        const m1 = Math.hypot((x + 135) / 58, (z + 75) / 58);
        if (m1 < 1.2) {
            const p1 = m1 < 0.55 ? 28 : 28 * (1 - (m1 - 0.55) / 0.65);
            h = Math.max(h, p1);
        }
        const m2 = Math.hypot((x + 320) / 76, (z + 115) / 76);
        if (m2 < 1.2) {
            const p2 = m2 < 0.52 ? 44 : 44 * (1 - (m2 - 0.52) / 0.68);
            h = Math.max(h, p2);
        }
    }

    // 7. Far North Summit Mountain around (0, -455) — epic high-altitude lookout & mega downhill launch!
    {
        const nDist = Math.hypot(x / 110, (z + 455) / 88);
        if (nDist < 1.18) {
            const peak = 52 * Math.pow(Math.max(0, 1 - nDist / 1.18), 1.3);
            h += peak;
        }
    }

    // 8. South Coastal Roller-Coaster Hills & Twin Launch Dunes (±240, +255)
    {
        const seDist = Math.hypot((x - 240) / 95, (z - 255) / 95);
        if (seDist < 1.2) {
            h += 32 * Math.pow(Math.max(0, 1 - seDist / 1.2), 1.4);
        }
        const swDist = Math.hypot((x + 250) / 95, (z - 245) / 95);
        if (swDist < 1.2) {
            h += 30 * Math.pow(Math.max(0, 1 - swDist / 1.2), 1.4);
        }
    }

    // 9. Northeast & Northwest Scenic Highland Peaks (±285, -310)
    {
        const neDist = Math.hypot((x - 285) / 90, (z + 310) / 90);
        if (neDist < 1.15) h += 36 * Math.pow(Math.max(0, 1 - neDist / 1.15), 1.35);
        const nwDist = Math.hypot((x + 285) / 90, (z + 310) / 90);
        if (nwDist < 1.15) h += 38 * Math.pow(Math.max(0, 1 - nwDist / 1.15), 1.35);
    }

    // 10. Gentle coastal beach drop-off near outer island rim (r = 560 -> 620)
    const rimDist = Math.hypot(x, z);
    if (rimDist > WORLD_RADIUS - 60) {
        const t = Math.min(1, (rimDist - (WORLD_RADIUS - 60)) / 65);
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
    const trunkMat = new THREE.MeshStandardMaterial({ map: textures.palmBark, roughness: 0.85 });
    const segs = 7;
    let curY = 0;
    let curX = 0;
    for (let i = 0; i < segs; i++) {
        const rBot = (0.7 - i * 0.055) * scale;
        const rTop = (0.62 - i * 0.055) * scale;
        const segH = 2.0 * scale;
        const mesh = new THREE.Mesh(new THREE.CylinderGeometry(rTop, rBot, segH, 8), trunkMat);
        mesh.position.set(curX, curY + segH * 0.5, 0);
        mesh.rotation.z = -0.055 * i;
        mesh.castShadow = true;
        g.add(mesh);
        curY += segH * 0.94;
        curX += 0.14 * i * scale;
    }

    // Lush drooping multi-segment tropical palm fronds (arch outward & gracefully droop downward!)
    const frondMat = new THREE.MeshStandardMaterial({
        color: 0x22C54E,
        roughness: 0.58,
        side: THREE.DoubleSide
    });
    const frondGeo = new THREE.PlaneGeometry(2.35 * scale, 7.2 * scale, 2, 8);
    const fPos = frondGeo.attributes.position;
    for (let i = 0; i < fPos.count; i++) {
        const x = fPos.getX(i);
        const y = fPos.getY(i);
        const t = (y + 3.6 * scale) / (7.2 * scale); // 0 at base -> 1 at tip
        // Full, lush tropical leaf silhouette tapering to a crisp tip
        const widthFactor = Math.sin(Math.pow(t, 0.65) * Math.PI);
        // After rotating +Math.PI*0.42 around X, -Z points UP and +Z points DOWN:
        // rise slightly at base then droop gracefully downward toward the tip!
        const archZ = -Math.sin(t * Math.PI * 0.72) * 1.15 * scale + t * t * 2.55 * scale;
        const vFold = Math.abs(x) * 0.22;
        fPos.setXYZ(i, x * widthFactor, t * 7.2 * scale, archZ + vFold);
    }
    frondGeo.computeVertexNormals();

    const crown = new THREE.Group();
    crown.position.set(curX, curY, 0);
    for (let i = 0; i < 10; i++) {
        const ang = (i / 10) * Math.PI * 2 + (i % 2) * 0.14;
        const frond = new THREE.Mesh(frondGeo, frondMat);
        frond.rotation.order = 'YXZ';
        frond.rotation.y = ang;
        frond.rotation.x = Math.PI * 0.40 + (i % 2) * 0.16;
        frond.castShadow = true;
        crown.add(frond);
    }
    const cocoMat = new THREE.MeshStandardMaterial({ color: 0x7C3F16, roughness: 0.72 });
    for (let i = 0; i < 3; i++) {
        const a = (i / 3) * Math.PI * 2;
        const c = new THREE.Mesh(new THREE.SphereGeometry(0.42 * scale, 8, 8), cocoMat);
        c.position.set(Math.cos(a) * 0.62 * scale, -0.42 * scale, Math.sin(a) * 0.62 * scale);
        crown.add(c);
    }
    g.add(crown);
    return g;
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

    // 1. Vibrant Dreamcast / Sonic Adventure Sunlit Sky Dome & Lighting
    scene.background = new THREE.Color(0x2898F8);
    scene.fog = new THREE.FogExp2(0x88DAFF, 0.00085);

    const skyCanvas = document.createElement('canvas');
    skyCanvas.width = 2;
    skyCanvas.height = 256;
    const sctx = skyCanvas.getContext('2d');
    const sgrad = sctx.createLinearGradient(0, 0, 0, 256);
    sgrad.addColorStop(0.0, '#0D5BD6'); // Deep Dreamcast royal azure zenith
    sgrad.addColorStop(0.42, '#2EA4FF'); // Bright sunny coastal blue
    sgrad.addColorStop(0.68, '#9CE4FF'); // Luminous sunlit horizon glow
    sgrad.addColorStop(1.0, '#E0F7FF');
    sctx.fillStyle = sgrad;
    sctx.fillRect(0, 0, 2, 256);
    const skyTex = new THREE.CanvasTexture(skyCanvas);
    skyTex.colorSpace = THREE.SRGBColorSpace;
    const skyDome = new THREE.Mesh(
        new THREE.SphereGeometry(1750, 24, 16),
        new THREE.MeshBasicMaterial({ map: skyTex, side: THREE.BackSide, fog: false })
    );
    root.add(skyDome);

    const hemi = new THREE.HemisphereLight(0xF0FAFF, 0x358C38, 1.15);
    root.add(hemi);

    const sun = new THREE.DirectionalLight(0xFFFBE6, 1.48);
    sun.position.set(120, 180, 90);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    sun.shadow.bias = -0.0004;
    sun.shadow.camera.near = 20;
    sun.shadow.camera.far = 420;
    const d = 82;
    sun.shadow.camera.left = -d;
    sun.shadow.camera.right = d;
    sun.shadow.camera.top = d;
    sun.shadow.camera.bottom = -d;
    root.add(sun);
    root.add(sun.target);

    const fillLight = new THREE.DirectionalLight(0xCBEBFF, 0.58);
    fillLight.position.set(-100, 85, -110);
    root.add(fillLight);

    // 2. High-Detail Dual-Scale Triplanar Terrain (Massive 1,240 x 1,240 Open World!)
    const segs = 210;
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

    const terrainMat = new THREE.MeshStandardMaterial({
        color: 0xFFFFFF,
        roughness: 0.86,
        metalness: 0.02
    });
    terrainMat.onBeforeCompile = (shader) => {
        shader.uniforms.uGrassMap = { value: textures.greenGrass };
        shader.uniforms.uCliffMap = { value: textures.checkerSoil };
        shader.vertexShader = shader.vertexShader
            .replace('#include <common>', `#include <common>\nvarying vec3 vWPos;\nvarying vec3 vWNorm;`)
            .replace('#include <worldpos_vertex>', `#include <worldpos_vertex>\nvWPos = (modelMatrix * vec4(transformed, 1.0)).xyz;\nvWNorm = normalize(mat3(modelMatrix) * objectNormal);`);

        shader.fragmentShader = shader.fragmentShader
            .replace('#include <common>', `#include <common>\nuniform sampler2D uGrassMap;\nuniform sampler2D uCliffMap;\nvarying vec3 vWPos;\nvarying vec3 vWNorm;`)
            .replace(
                '#include <color_fragment>',
                `#include <color_fragment>
                vec3 nAbs = abs(normalize(vWNorm));
                float slope = 1.0 - clamp(vWNorm.y, 0.0, 1.0);
                // Dual-scale rotated grass sampling eliminates all visual tiling!
                vec2 gUV1 = vWPos.xz * 0.068;
                vec2 gUV2 = vec2(vWPos.x * 0.023 + vWPos.z * 0.017, -vWPos.x * 0.017 + vWPos.z * 0.023);
                vec3 grassFine = texture2D(uGrassMap, gUV1).rgb;
                vec3 grassMacro = texture2D(uGrassMap, gUV2).rgb;
                vec3 grassCol = mix(grassFine, grassMacro, 0.36);
                // Sunlit warm-lime hilltops & rich cool-emerald valleys for painterly depth
                float hillSun = smoothstep(-2.0, 32.0, vWPos.y);
                grassCol *= mix(vec3(0.84, 0.96, 0.88), vec3(1.12, 1.08, 0.86), hillSun);

                // Razor-sharp triplanar checkerboard stone on steep cliff faces!
                vec3 cliffX = texture2D(uCliffMap, vWPos.zy * 0.11).rgb;
                vec3 cliffZ = texture2D(uCliffMap, vWPos.xy * 0.11).rgb;
                vec3 cliffCol = (cliffX * nAbs.x + cliffZ * nAbs.z) / max(0.001, nAbs.x + nAbs.z);

                // Warm golden beach sand with subtle wet shoreline darkening
                vec3 drySand = vec3(0.95, 0.86, 0.58);
                vec3 wetSand = vec3(0.74, 0.62, 0.38);
                vec3 sandCol = mix(wetSand, drySand, smoothstep(-5.8, -3.8, vWPos.y));

                // Crisp grass-to-cliff transition with classic emerald moss overhang lip
                float cliffMix = smoothstep(0.11, 0.18, slope);
                float rimBand = smoothstep(0.08, 0.12, slope) * (1.0 - smoothstep(0.14, 0.20, slope));
                vec3 baseCol = mix(grassCol, cliffCol, cliffMix);
                baseCol = mix(baseCol, vec3(0.06, 0.48, 0.14), rimBand * 0.62);

                float sandMix = 1.0 - smoothstep(-5.4, -3.7, vWPos.y);
                diffuseColor.rgb *= mix(baseCol, sandCol, sandMix);`
            );
    };
    const terrainMesh = new THREE.Mesh(geo, terrainMat);
    terrainMesh.receiveShadow = true;
    root.add(terrainMesh);

    // 2B. Instanced 3D Grass Tufts & Wildflowers across the massive island (still just 2 draw calls!)
    const tuftGeo = new THREE.ConeGeometry(0.32, 1.05, 4);
    tuftGeo.translate(0, 0.52, 0);
    const tuftMat = new THREE.MeshStandardMaterial({ color: 0x35D64B, roughness: 0.72 });
    const tuftCount = 1100;
    const grassInst = new THREE.InstancedMesh(tuftGeo, tuftMat, tuftCount);
    const flowerGeo = new THREE.DodecahedronGeometry(0.26, 0);
    flowerGeo.translate(0, 0.42, 0);
    const flowerMat = new THREE.MeshStandardMaterial({ color: 0xFFFFFF, roughness: 0.5 });
    const flowerCount = 380;
    const flowerInst = new THREE.InstancedMesh(flowerGeo, flowerMat, flowerCount);
    const dummy = new THREE.Object3D();
    const tmpCol = new THREE.Color();
    const flowerPalette = [0xFEF08A, 0xFFFFFF, 0x7DD3FC, 0xFDE047, 0xFDA4AF];
    let tIdx = 0;
    let fIdx = 0;
    for (let i = 0; i < 3200 && (tIdx < tuftCount || fIdx < flowerCount); i++) {
        const ang = i * 2.39996;
        const rad = 14 + Math.sqrt(i / 3200) * (WORLD_RADIUS - 72);
        const gx = Math.cos(ang) * rad;
        const gz = Math.sin(ang) * rad;
        if (Math.abs(gx) < 9 && gz < 280 && gz > -380) continue;
        const gy = getGreenHillHeight(gx, gz);
        if (gy < -1.2) continue;
        const n = getGreenHillNormal(gx, gz);
        if (n.y < 0.90) continue;

        if (tIdx < tuftCount && i % 2 === 0) {
            dummy.position.set(gx, gy - 0.08, gz);
            dummy.rotation.set(Math.sin(i) * 0.14, i * 1.1, Math.cos(i) * 0.14);
            const s = 0.8 + (i % 5) * 0.2;
            dummy.scale.set(s * 1.15, s, s * 1.15);
            dummy.updateMatrix();
            grassInst.setMatrixAt(tIdx, dummy.matrix);
            tmpCol.setHSL(0.32 + (i % 7) * 0.008, 0.74, 0.44 + (i % 4) * 0.04);
            grassInst.setColorAt(tIdx, tmpCol);
            tIdx++;
        } else if (fIdx < flowerCount && i % 5 === 1) {
            dummy.position.set(gx, gy - 0.04, gz);
            dummy.rotation.set(0, i * 0.8, 0);
            const s = 0.8 + (i % 4) * 0.18;
            dummy.scale.setScalar(s);
            dummy.updateMatrix();
            flowerInst.setMatrixAt(fIdx, dummy.matrix);
            tmpCol.setHex(flowerPalette[fIdx % flowerPalette.length]);
            flowerInst.setColorAt(fIdx, tmpCol);
            fIdx++;
        }
    }
    grassInst.count = tIdx;
    flowerInst.count = fIdx;
    grassInst.instanceMatrix.needsUpdate = true;
    if (grassInst.instanceColor) grassInst.instanceColor.needsUpdate = true;
    flowerInst.instanceMatrix.needsUpdate = true;
    if (flowerInst.instanceColor) flowerInst.instanceColor.needsUpdate = true;
    root.add(grassInst, flowerInst);

    // 3. Expansive Shimmering Turquoise Tropical Ocean
    const ocean = new THREE.Mesh(
        new THREE.PlaneGeometry(3600, 3600),
        new THREE.MeshStandardMaterial({
            map: textures.water,
            color: 0x38C6F8,
            roughness: 0.18,
            metalness: 0.18
        })
    );
    ocean.rotation.x = -Math.PI / 2;
    ocean.position.y = -6.2;
    root.add(ocean);

    // 3B. 14 Distant Iconic Green Hill Checkerboard Sea Peaks around the Horizon!
    const peakRockMat = new THREE.MeshStandardMaterial({ map: textures.checkerSoil, roughness: 0.82 });
    const peakCapMat = new THREE.MeshStandardMaterial({ color: 0x26B840, roughness: 0.78 });
    for (let i = 0; i < 14; i++) {
        const ang = (i / 14) * Math.PI * 2 + 0.22;
        const dist = 760 + (i % 3) * 70;
        const h = 68 + (i % 4) * 26;
        const r = 34 + (i % 3) * 14;
        const peak = new THREE.Group();
        peak.position.set(Math.cos(ang) * dist, -10, Math.sin(ang) * dist);
        const body = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.55, r, h, 7), peakRockMat);
        body.position.y = h * 0.5;
        const cap = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.58, r * 0.62, 8, 7), peakCapMat);
        cap.position.y = h + 3.5;
        peak.add(body, cap);
        root.add(peak);
    }

    // 4. Shaded Volumetric Multi-Puff Sky Clouds across the huge island sky
    const cloudMat = new THREE.MeshStandardMaterial({
        color: 0xFFFFFF,
        emissive: 0xD8F0FF,
        emissiveIntensity: 0.32,
        roughness: 0.92
    });
    for (let i = 0; i < 32; i++) {
        const cg = new THREE.Group();
        const ang = (i / 32) * Math.PI * 2;
        const rad = 260 + (i % 4) * 155;
        cg.position.set(Math.cos(ang) * rad, 110 + (i % 4) * 24, Math.sin(ang) * rad);
        cg.rotation.y = -ang + Math.PI * 0.5;
        const puffs = [
            [-22, -2, 0, 15],
            [-9, 5, 2, 20],
            [8, 7, -1, 21],
            [22, 0, 1, 16],
            [0, -4, 6, 15]
        ];
        for (const [px, py, pz, pr] of puffs) {
            const puff = new THREE.Mesh(new THREE.SphereGeometry(pr, 12, 10), cloudMat);
            puff.position.set(px, py, pz);
            puff.scale.set(1.25, 0.72, 0.95);
            cg.add(puff);
        }
        root.add(cg);
    }

    // 5. THREE GIANT TRAVERSABLE 3D GREEN HILL LOOP-DE-LOOPS (North, Far North Mega, South Coastal!)
    const loopSpecs = [
        { cx: 0, cz: -95,  r: 22, width: 11, lateralShift: 12, dirZ: -1 }, // Loop #1: Spawn Speedway North
        { cx: 0, cz: -325, r: 26, width: 12, lateralShift: 14, dirZ: -1 }, // Loop #2: Far North Mega Loop
        { cx: 0, cz: 235,  r: 23, width: 11, lateralShift: 12, dirZ: 1 }   // Loop #3: South Coastal Speedway Loop
    ];
    const loops = [];
    const loopTrackMat = new THREE.MeshStandardMaterial({
        map: textures.checkerSoil,
        roughness: 0.72,
        side: THREE.DoubleSide
    });
    const loopTrimMat = new THREE.MeshStandardMaterial({ color: 0x22C55E });
    textures.checkerSoil.repeat.set(1, 1);

    for (const spec of loopSpecs) {
        const baseY = getGreenHillHeight(spec.cx, spec.cz);
        const ld = { ...spec, cy: baseY + spec.r };
        loops.push(ld);

        const loopSegs = 40;
        for (let i = 0; i < loopSegs; i++) {
            const t0 = i / loopSegs;
            const t1 = (i + 1) / loopSegs;
            const a0 = -Math.PI * 0.5 + t0 * Math.PI * 2;
            const a1 = -Math.PI * 0.5 + t1 * Math.PI * 2;
            const midA = (a0 + a1) * 0.5;
            const segLen = (2 * Math.PI * ld.r) / loopSegs + 0.45;
            const slab = new THREE.Mesh(new THREE.BoxGeometry(ld.width, 1.4, segLen), loopTrackMat);
            const y = ld.cy + Math.sin(midA) * ld.r;
            const z = ld.cz + Math.cos(midA) * ld.r * ld.dirZ;
            const x = ld.cx + (t0 - 0.5) * ld.lateralShift;
            slab.position.set(x, y, z);
            slab.rotation.x = (midA + Math.PI * 0.5) * (-ld.dirZ);
            slab.castShadow = true;
            slab.receiveShadow = true;
            root.add(slab);

            const trim = new THREE.Mesh(new THREE.BoxGeometry(ld.width + 0.8, 0.55, segLen), loopTrimMat);
            trim.position.set(x, y - Math.sin(midA) * 0.7, z - Math.cos(midA) * 0.7 * ld.dirZ);
            trim.rotation.x = (midA + Math.PI * 0.5) * (-ld.dirZ);
            root.add(trim);
        }
    }
    const loopData = loops[0];

    // 5B. 6 Scenic Iconic Green Hill Checkerboard Stone Arches framing exploration routes!
    const archSpecs = [
        { x: 215,  z: -85,  rotY: 0.4,  r: 18 }, // Gateway to East Mega Half-Pipe
        { x: -225, z: -95,  rotY: -0.3, r: 19 }, // Gateway to West Towering Mesa
        { x: 160,  z: 165,  rotY: 0.75, r: 17 }, // Southeast Sunset Dunes Arch
        { x: -175, z: 165,  rotY: -0.7, r: 17 }, // Southwest Coastal Valley Arch
        { x: 185,  z: -245, rotY: 0.65, r: 18 }, // Northeast Highland Arch
        { x: -195, z: -245, rotY: -0.6, r: 18 }  // Northwest Highland Arch
    ];
    for (const a of archSpecs) {
        const ay = getGreenHillHeight(a.x, a.z);
        const ag = new THREE.Group();
        ag.position.set(a.x, ay - 2, a.z);
        ag.rotation.y = a.rotY;
        const archMesh = new THREE.Mesh(
            new THREE.TorusGeometry(a.r, 3.6, 10, 22, Math.PI),
            peakRockMat
        );
        archMesh.castShadow = true;
        archMesh.receiveShadow = true;
        const archGrass = new THREE.Mesh(
            new THREE.TorusGeometry(a.r + 3.2, 1.4, 8, 22, Math.PI),
            peakCapMat
        );
        ag.add(archMesh, archGrass);
        root.add(ag);
    }

    // 6. 14 Floating Checkerboard Sky Platforms across all regions!
    const platforms = [
        // Inner West & East
        { x: -135, y: 36, z: -75,  w: 24, d: 24 },
        { x: -82,  y: 25, z: -102, w: 18, d: 18 },
        { x: 115,  y: 20, z: -135, w: 22, d: 18 },
        { x: 54,   y: 16, z: -48,  w: 16, d: 16 },
        // Outer West Towering Mesa Parkour
        { x: -245, y: 38, z: -95,  w: 20, d: 20 },
        { x: -320, y: 52, z: -115, w: 28, d: 28 },
        { x: -380, y: 42, z: -165, w: 20, d: 20 },
        // Outer East Half-Pipe Sky Deck
        { x: 310,  y: 34, z: -110, w: 24, d: 24 },
        { x: 365,  y: 26, z: -45,  w: 20, d: 20 },
        // Far North Summit Platforms
        { x: 0,    y: 60, z: -455, w: 26, d: 26 },
        { x: -55,  y: 34, z: -380, w: 18, d: 18 },
        { x: 58,   y: 34, z: -380, w: 18, d: 18 },
        // South Coastal Sky Platforms
        { x: 240,  y: 42, z: 255,  w: 22, d: 22 },
        { x: -250, y: 40, z: 245,  w: 22, d: 22 }
    ];
    const platSoilMat = new THREE.MeshStandardMaterial({ map: textures.checkerSoil, roughness: 0.8 });
    const platCapMat = new THREE.MeshStandardMaterial({ color: 0x2DD43B, roughness: 0.7 });
    for (const p of platforms) {
        const block = new THREE.Mesh(new THREE.BoxGeometry(p.w, 4.2, p.d), platSoilMat);
        block.position.set(p.x, p.y - 2.1, p.z);
        block.castShadow = true;
        block.receiveShadow = true;
        root.add(block);

        const cap = new THREE.Mesh(new THREE.BoxGeometry(p.w + 0.7, 0.95, p.d + 0.7), platCapMat);
        cap.position.set(p.x, p.y + 0.2, p.z);
        cap.receiveShadow = true;
        root.add(cap);
    }

    // 7. 18 Speed Dash Panels pointing into every playground & loop!
    const dashPads = [
        // North Grand Speedway (Loop #1 -> Loop #2 -> Summit)
        { x: 0,    z: -32,  dirX: 0,     dirZ: -1,    power: 58 },
        { x: -6,   z: -62,  dirX: 0,     dirZ: -1,    power: 64 },
        { x: 0,    z: -195, dirX: 0,     dirZ: -1,    power: 62 },
        { x: -7,   z: -286, dirX: 0,     dirZ: -1,    power: 68 },
        { x: 0,    z: -385, dirX: 0,     dirZ: -1,    power: 64 },
        // South Coastal Speedway (Spawn South -> Loop #3 -> Dunes)
        { x: 0,    z: 68,   dirX: 0,     dirZ: 1,     power: 58 },
        { x: -6,   z: 198,  dirX: 0,     dirZ: 1,     power: 64 },
        { x: 0,    z: 305,  dirX: 0,     dirZ: 1,     power: 62 },
        // East Bowl & Mega Half-Pipe Canyon
        { x: 42,   z: -22,  dirX: 0.85,  dirZ: -0.52, power: 58 },
        { x: 115,  z: -60,  dirX: 0.96,  dirZ: -0.25, power: 66 },
        { x: 255,  z: -95,  dirX: 0.96,  dirZ: -0.25, power: 68 },
        { x: 310,  z: -40,  dirX: 0,     dirZ: -1,    power: 72 },
        // West Checkerboard Mesas
        { x: -48,  z: -24,  dirX: -0.85, dirZ: -0.52, power: 58 },
        { x: -195, z: -85,  dirX: -0.95, dirZ: -0.30, power: 64 },
        // Diagonal Exploration Highways (NE, NW, SE, SW)
        { x: 135,  z: -185, dirX: 0.71,  dirZ: -0.71, power: 62 },
        { x: -145, z: -185, dirX: -0.71, dirZ: -0.71, power: 62 },
        { x: 130,  z: 135,  dirX: 0.71,  dirZ: 0.71,  power: 62 },
        { x: -135, z: 135,  dirX: -0.71, dirZ: 0.71,  power: 62 }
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

    // 8. 16 Red & Yellow 3D Springs launching onto mesas, bowls, and sky platforms!
    const springs = [
        { x: -95,  z: -54,  power: 46 },
        { x: -112, z: -96,  power: 46 },
        { x: -270, z: -98,  power: 54 },
        { x: -348, z: -135, power: 52 },
        { x: 58,   z: -36,  power: 40 },
        { x: 115,  z: -110, power: 50 },
        { x: 265,  z: -115, power: 54 },
        { x: 355,  z: -115, power: 54 },
        { x: 22,   z: -168, power: 50 },
        { x: -24,  z: -395, power: 56 },
        { x: 28,   z: -430, power: 58 },
        { x: -26,  z: 28,   power: 38 },
        { x: 210,  z: 225,  power: 52 },
        { x: -220, z: 215,  power: 52 },
        { x: 265,  z: -285, power: 52 },
        { x: -265, z: -285, power: 52 }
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

    // 9. 320+ Spinning 3D Golden Rings guiding high-speed runs in every direction!
    const rings = [];
    const ringGeo = new THREE.TorusGeometry(0.72, 0.18, 12, 22);
    const ringMat = new THREE.MeshStandardMaterial({
        color: 0xFFD700,
        emissive: 0x6E4200,
        metalness: 0.78,
        roughness: 0.16
    });

    function addRing(x, y, z) {
        const mesh = new THREE.Mesh(ringGeo, ringMat);
        mesh.position.set(x, y, z);
        root.add(mesh);
        rings.push({ x, y, z, mesh, collected: false, respawnTimer: 0 });
    }

    // Opening line straight into Loop #1
    for (let i = 0; i < 14; i++) {
        const z = -12 - i * 4.5;
        addRing(0, getGreenHillHeight(0, z) + 1.8, z);
    }
    // 360° Ring trails inside all THREE Giant 3D Loops!
    for (const ld of loops) {
        for (let i = 0; i < 14; i++) {
            const t = i / 14;
            const a = -Math.PI * 0.5 + t * Math.PI * 2;
            const rx = ld.cx + (t - 0.5) * ld.lateralShift;
            const ry = ld.cy + Math.sin(a) * (ld.r - 2.3);
            const rz = ld.cz + Math.cos(a) * (ld.r - 2.3) * ld.dirZ;
            addRing(rx, ry, rz);
        }
    }
    // North Speedway ribbon (Loop #1 -> Loop #2 -> Far North Summit)
    for (let i = 0; i < 24; i++) {
        const rz = -140 - i * 6.5;
        const rx = Math.sin(i * 0.35) * 10;
        addRing(rx, getGreenHillHeight(rx, rz) + 2.0, rz);
    }
    // South Coastal Speedway ribbon (Spawn -> Loop #3 -> South Coast)
    for (let i = 0; i < 22; i++) {
        const rz = 42 + i * 7.2;
        const rx = Math.sin(i * 0.32) * 8;
        addRing(rx, getGreenHillHeight(rx, rz) + 2.0, rz);
    }
    // East Speed Bowl rim + Outer East Mega Half-Pipe Canyon rails
    for (let i = 0; i < 20; i++) {
        const a = (i / 20) * Math.PI * 2;
        const rx = 115 + Math.cos(a) * 46;
        const rz = -60 + Math.sin(a) * 54;
        addRing(rx, getGreenHillHeight(rx, rz) + 2.0, rz);
    }
    for (let i = 0; i < 20; i++) {
        const rz = -190 + i * 8.5;
        addRing(310, getGreenHillHeight(310, rz) + 2.0, rz);
    }
    // West Mesa Highway (Spawn -> Mesa #1 -> Towering Mesa #2)
    for (let i = 0; i < 24; i++) {
        const t = i / 23;
        const rx = -24 - t * 296;
        const rz = -14 - t * 102;
        addRing(rx, getGreenHillHeight(rx, rz) + 2.0, rz);
    }
    // Sky platform bonus rings
    for (const p of platforms) {
        for (let i = 0; i < 5; i++) {
            const a = (i / 5) * Math.PI * 2;
            addRing(p.x + Math.cos(a) * 5.0, p.y + 2.2, p.z + Math.sin(a) * 5.0);
        }
    }
    // Outer island 16-compass-point scenic ring ribbons
    for (let c = 0; c < 16; c++) {
        const ang = (c / 16) * Math.PI * 2;
        const dist = 260 + (c % 2) * 145;
        const cx = Math.cos(ang) * dist;
        const cz = Math.sin(ang) * dist;
        for (let k = 0; k < 5; k++) {
            const rx = cx + Math.cos(ang + 1.35) * (k - 2) * 5.5;
            const rz = cz + Math.sin(ang + 1.35) * (k - 2) * 5.5;
            const ry = getGreenHillHeight(rx, rz);
            if (ry > -2) addRing(rx, ry + 2.0, rz);
        }
    }

    // 10. 28 Patrolling 3D Badniks using Authentic Game-Ripped GLB Models (Egg Keeper, Buzz Bomber, Spinner!)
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
        // Central & Loop #1
        { type: 'motobug', x: 24,   z: -26,  range: 10, speed: 6 },
        { type: 'motobug', x: -24,  z: -42,  range: 10, speed: 6.5 },
        { type: 'buzzer',  x: 42,   z: -32,  yOff: 6,  range: 14, speed: 7 },
        { type: 'spinner', x: 58,   z: -42,  yOff: 9,  range: 14, speed: 7 },
        { type: 'buzzer',  x: 74,   z: -50,  yOff: 11, range: 14, speed: 7 },
        // East Bowl & Mega Half-Pipe
        { type: 'motobug', x: 112,  z: -44,  range: 20, speed: 7 },
        { type: 'motobug', x: 285,  z: -95,  range: 26, speed: 8 },
        { type: 'buzzer',  x: 310,  z: -130, yOff: 10, range: 20, speed: 7.5 },
        { type: 'spinner', x: 335,  z: -80,  yOff: 12, range: 20, speed: 7.5 },
        // West Mesas
        { type: 'motobug', x: -85,  z: -55,  range: 18, speed: 6.5 },
        { type: 'spinner', x: -115, z: -70,  yOff: 8,  range: 14, speed: 6.5 },
        { type: 'motobug', x: -240, z: -98,  range: 22, speed: 7 },
        { type: 'buzzer',  x: -290, z: -115, yOff: 12, range: 18, speed: 7 },
        { type: 'motobug', x: -345, z: -130, range: 22, speed: 7.5 },
        // Far North Speedway & Summit
        { type: 'motobug', x: 0,    z: -215, range: 24, speed: 7.5 },
        { type: 'buzzer',  x: 16,   z: -245, yOff: 8,  range: 16, speed: 7 },
        { type: 'motobug', x: -18,  z: -395, range: 24, speed: 8 },
        { type: 'spinner', x: 0,    z: -430, yOff: 11, range: 20, speed: 7.5 },
        // South Coastal Speedway & Dunes
        { type: 'motobug', x: -35,  z: 42,   range: 18, speed: 6 },
        { type: 'motobug', x: 45,   z: 36,   range: 18, speed: 6 },
        { type: 'motobug', x: 0,    z: 145,  range: 22, speed: 7 },
        { type: 'buzzer',  x: 24,   z: 185,  yOff: 8,  range: 16, speed: 7 },
        { type: 'motobug', x: 215,  z: 225,  range: 26, speed: 7.5 },
        { type: 'spinner', x: 245,  z: 265,  yOff: 10, range: 18, speed: 7 },
        { type: 'motobug', x: -225, z: 220,  range: 26, speed: 7.5 },
        { type: 'buzzer',  x: -255, z: 255,  yOff: 10, range: 18, speed: 7 },
        // NE & NW Highlands
        { type: 'motobug', x: 265,  z: -295, range: 24, speed: 7.5 },
        { type: 'motobug', x: -265, z: -295, range: 24, speed: 7.5 }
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

    // 11. 78 Iconic Drooping Green Hill Palm Trees & Sunflowers across the entire island!
    const palmCoords = [
        // Classic spawn & inner valley
        [-22, 16], [24, 14], [-30, -14], [30, -10], [-52, 8], [55, 16],
        [-24, -76], [28, -82], [68, -16], [155, -35], [162, -88], [62, -125],
        [-75, -18], [-155, -42], [-148, -108], [-48, -145], [48, -155]
    ];
    // Procedurally scatter 60+ more palms organically across outer hills, beaches & oases
    for (let i = 0; i < 64; i++) {
        const ang = i * 2.39996;
        const rad = 115 + Math.sqrt(i / 64) * (WORLD_RADIUS - 185);
        const px = Math.cos(ang) * rad;
        const pz = Math.sin(ang) * rad;
        if (Math.abs(px) < 26 && pz < 290 && pz > -385) continue; // Keep North-South speedway open
        palmCoords.push([px, pz]);
    }
    for (let i = 0; i < palmCoords.length; i++) {
        const [px, pz] = palmCoords[i];
        const py = getGreenHillHeight(px, pz);
        if (py < -2.2) continue;
        const n = getGreenHillNormal(px, pz);
        if (n.y < 0.85) continue;
        const palm = createPalmTree(textures, 1.15 + (i % 3) * 0.3);
        palm.position.set(px, py - 0.35, pz);
        palm.rotation.y = i * 1.1;
        root.add(palm);

        if (i % 2 === 0) {
            const fl = createSunflower(0.95 + (i % 2) * 0.25);
            const fx = px + 5.5;
            const fz = pz + 3.2;
            fl.position.set(fx, getGreenHillHeight(fx, fz), fz);
            fl.rotation.y = i * 0.8;
            root.add(fl);
        }
    }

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

    return {
        root,
        ocean,
        loopData,
        loops,
        platforms,
        dashPads,
        springs,
        rings,
        badniks,
        portalPos,
        portalRing,
        portalDisc,
        spawnFreedFlicky,
        getHeight: getGreenHillHeight,
        getNormal: getGreenHillNormal,
        update(dt, time, playerPos) {
            if (playerPos) {
                sun.target.position.set(playerPos.x, playerPos.y, playerPos.z);
                sun.position.set(playerPos.x + 85, playerPos.y + 130, playerPos.z + 65);
            }
            ocean.material.map.offset.x = time * 0.018;
            ocean.material.map.offset.y = time * 0.012;
            portalRing.rotation.z = time * 1.4;
            portalDisc.material.opacity = 0.45 + Math.sin(time * 3.5) * 0.18;

            // Spin all rings
            for (const r of rings) {
                if (!r.collected) {
                    r.mesh.rotation.y = time * 3.4 + r.x * 0.1;
                } else {
                    r.respawnTimer -= dt;
                    if (r.respawnTimer <= 0) {
                        r.collected = false;
                        r.mesh.visible = true;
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

            // Patrol & animate 3D GLB badniks
            for (const b of badniks) {
                if (!b.alive) {
                    b.respawnTimer -= dt;
                    if (b.respawnTimer <= 0) {
                        b.alive = true;
                        b.mesh.visible = true;
                    }
                    continue;
                }
                if (b.mixer) b.mixer.update(dt);
                b.phase += dt * (b.speed * 0.12);
                const nx = b.baseX + Math.sin(b.phase) * b.range;
                const nz = b.baseZ + Math.cos(b.phase * 0.6) * (b.range * 0.35);
                const dx = nx - b.x;
                const dz = nz - b.z;
                b.x = nx;
                b.z = nz;
                b.y = getGreenHillHeight(b.x, b.z) + (b.yOff ? b.yOff + Math.sin(time * 4 + b.phase) * 1.4 : 0);
                b.mesh.position.set(b.x, b.y, b.z);
                if (b.type === 'spinner') {
                    b.mesh.rotation.y += dt * 4.2;
                } else if (Math.hypot(dx, dz) > 0.001) {
                    b.mesh.rotation.y = Math.atan2(dx, dz);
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
