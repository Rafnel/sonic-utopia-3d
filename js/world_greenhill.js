import * as THREE from 'three';

// ============================================================================
// GREEN HILL ZONE 3D OPEN-WORLD SANDBOX (SONIC UTOPIA STYLE)
// Continuous analytical heightfield + sweeping valleys, speed bowl, mesas,
// giant traversable 3D Loop-de-Loop, dash panels, springs, rings, badniks,
// palm trees, waterfalls, ocean horizon, and Chao Garden Warp Portal!
// ============================================================================

export const WORLD_RADIUS = 285;

// Smooth analytical heightfield so Sonic's 3D momentum & slope normals are buttery smooth!
export function getGreenHillHeight(x, z) {
    // 1. Flat welcoming spawn plaza around (0, 0) -> (0, -35)
    const distSpawn = Math.hypot(x, z - 8);
    const spawnBlend = Math.min(1, Math.max(0, (distSpawn - 24) / 28));

    // 2. Main sweeping Green Hill rolling waves (great for building huge downhill momentum!)
    let h =
        Math.sin(x * 0.022) * Math.cos(z * 0.02) * 11 +
        Math.sin((x + z) * 0.013) * 8 +
        Math.cos(x * 0.042 - z * 0.032) * 3.8;

    // 3. Natural Speed Corridor running north along x ≈ 0 toward the Giant 3D Loop (z = -95)
    // Kept cleanly above sea level (y >= +2.2) so the loop & exit stay lush dry emerald grass!
    const corridorDist = Math.abs(x);
    if (z < 18 && z > -165 && corridorDist < 34) {
        const cFactor = Math.max(0, 1 - corridorDist / 34);
        const target = 2.6 + Math.sin(Math.max(0, (-z - 10) / 140) * Math.PI) * 1.8;
        h = h * (1 - cFactor * 0.9) + target * (cFactor * 0.9);
    }

    // 4. Giant East Speed Bowl / Half-Pipe around (95, -55) — carve down & launch huge air!
    const bx = (x - 95) / 56;
    const bz = (z + 55) / 68;
    const bDist = Math.hypot(bx, bz);
    if (bDist < 1.35) {
        const bowlProfile = bDist < 0.72
            ? -16 * (1 - (bDist / 0.72) ** 2)
            : Math.sin(((bDist - 0.72) / 0.63) * Math.PI) * 20;
        const blend = Math.max(0, 1 - Math.max(0, bDist - 0.9) / 0.45);
        h = h * (1 - blend) + bowlProfile * blend;
    }

    // 5. West Scenic Checkerboard Mesa & Launch Hill around (-105, -65)
    const mx = (x + 105) / 52;
    const mz = (z + 65) / 52;
    const mDist = Math.hypot(mx, mz);
    if (mDist < 1.2) {
        const plateau = mDist < 0.55 ? 24 : 24 * (1 - (mDist - 0.55) / 0.65);
        h = Math.max(h, plateau);
    }

    // 6. North Towering Lookout Mountain / Mega Launch Slope around (0, -205)
    const nx = x / 78;
    const nz = (z + 205) / 62;
    const nDist = Math.hypot(nx, nz);
    if (nDist < 1.15) {
        const peak = 34 * Math.pow(Math.max(0, 1 - nDist / 1.15), 1.35);
        h += peak;
    }

    // 7. Gentle coastal drop-off near island rim so you see turquoise ocean all around
    const rimDist = Math.hypot(x, z);
    if (rimDist > WORLD_RADIUS - 38) {
        const t = Math.min(1, (rimDist - (WORLD_RADIUS - 38)) / 42);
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
    scene.fog = new THREE.FogExp2(0x88DAFF, 0.0016);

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
        new THREE.SphereGeometry(860, 24, 16),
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

    // 2. High-Detail Dual-Scale Triplanar Terrain (Lush Painterly Meadow + Chiseled Checkerboard Cliffs!)
    const segs = 160;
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
                float hillSun = smoothstep(-2.0, 26.0, vWPos.y);
                grassCol *= mix(vec3(0.84, 0.96, 0.88), vec3(1.12, 1.08, 0.86), hillSun);

                // Razor-sharp triplanar checkerboard stone on steep cliff faces!
                vec3 cliffX = texture2D(uCliffMap, vWPos.zy * 0.11).rgb;
                vec3 cliffZ = texture2D(uCliffMap, vWPos.xy * 0.11).rgb;
                vec3 cliffCol = (cliffX * nAbs.x + cliffZ * nAbs.z) / max(0.001, nAbs.x + nAbs.z);

                // Warm golden beach sand with subtle wet shoreline darkening
                vec3 drySand = vec3(0.95, 0.86, 0.58);
                vec3 wetSand = vec3(0.74, 0.62, 0.38);
                vec3 sandCol = mix(wetSand, drySand, smoothstep(-5.8, -3.6, vWPos.y));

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

    // 2B. Instanced 3D Grass Tufts & Wildflowers across the meadow (only 2 draw calls!)
    const tuftGeo = new THREE.ConeGeometry(0.32, 1.05, 4);
    tuftGeo.translate(0, 0.52, 0);
    const tuftMat = new THREE.MeshStandardMaterial({ color: 0x35D64B, roughness: 0.72 });
    const tuftCount = 520;
    const grassInst = new THREE.InstancedMesh(tuftGeo, tuftMat, tuftCount);
    const flowerGeo = new THREE.DodecahedronGeometry(0.24, 0);
    flowerGeo.translate(0, 0.42, 0);
    const flowerMat = new THREE.MeshStandardMaterial({ color: 0xFFFFFF, roughness: 0.5 });
    const flowerCount = 190;
    const flowerInst = new THREE.InstancedMesh(flowerGeo, flowerMat, flowerCount);
    const dummy = new THREE.Object3D();
    const tmpCol = new THREE.Color();
    const flowerPalette = [0xFEF08A, 0xFFFFFF, 0x7DD3FC, 0xFDE047, 0xFDA4AF];
    let tIdx = 0;
    let fIdx = 0;
    for (let i = 0; i < 1400 && (tIdx < tuftCount || fIdx < flowerCount); i++) {
        const ang = i * 2.39996;
        const rad = 14 + Math.sqrt(i / 1400) * (WORLD_RADIUS - 52);
        const gx = Math.cos(ang) * rad;
        const gz = Math.sin(ang) * rad;
        // Keep spawn ring corridor & loop runway clean
        if (Math.abs(gx) < 9 && gz < 18 && gz > -125) continue;
        const gy = getGreenHillHeight(gx, gz);
        if (gy < -1.5) continue;
        const n = getGreenHillNormal(gx, gz);
        if (n.y < 0.90) continue; // Only on grassy slopes, never on checkerboard cliffs

        if (tIdx < tuftCount && i % 2 === 0) {
            dummy.position.set(gx, gy - 0.08, gz);
            dummy.rotation.set((Math.sin(i) * 0.14), i * 1.1, (Math.cos(i) * 0.14));
            const s = 0.75 + (i % 5) * 0.18;
            dummy.scale.set(s * 1.15, s, s * 1.15);
            dummy.updateMatrix();
            grassInst.setMatrixAt(tIdx, dummy.matrix);
            tmpCol.setHSL(0.32 + (i % 7) * 0.008, 0.74, 0.44 + (i % 4) * 0.04);
            grassInst.setColorAt(tIdx, tmpCol);
            tIdx++;
        } else if (fIdx < flowerCount && i % 5 === 1) {
            dummy.position.set(gx, gy - 0.04, gz);
            dummy.rotation.set(0, i * 0.8, 0);
            const s = 0.75 + (i % 4) * 0.16;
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

    // 3. Surrounding Shimmering Turquoise Tropical Ocean
    const ocean = new THREE.Mesh(
        new THREE.PlaneGeometry(1800, 1800),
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

    // 3B. Distant Iconic Green Hill Checkerboard Sea Peaks on the Horizon!
    const peakRockMat = new THREE.MeshStandardMaterial({ map: textures.checkerSoil, roughness: 0.82 });
    const peakCapMat = new THREE.MeshStandardMaterial({ color: 0x26B840, roughness: 0.78 });
    for (let i = 0; i < 8; i++) {
        const ang = (i / 8) * Math.PI * 2 + 0.35;
        const dist = 355 + (i % 3) * 45;
        const h = 48 + (i % 4) * 18;
        const r = 24 + (i % 3) * 10;
        const peak = new THREE.Group();
        peak.position.set(Math.cos(ang) * dist, -8, Math.sin(ang) * dist);
        const body = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.55, r, h, 7), peakRockMat);
        body.position.y = h * 0.5;
        const cap = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.58, r * 0.62, 6, 7), peakCapMat);
        cap.position.y = h + 2.5;
        peak.add(body, cap);
        root.add(peak);
    }

    // 4. Shaded Volumetric Multi-Puff Sky Clouds
    const cloudMat = new THREE.MeshStandardMaterial({
        color: 0xFFFFFF,
        emissive: 0xD8F0FF,
        emissiveIntensity: 0.32,
        roughness: 0.92
    });
    for (let i = 0; i < 20; i++) {
        const cg = new THREE.Group();
        const ang = (i / 20) * Math.PI * 2;
        const rad = 185 + (i % 3) * 88;
        cg.position.set(Math.cos(ang) * rad, 84 + (i % 4) * 18, Math.sin(ang) * rad);
        cg.rotation.y = -ang + Math.PI * 0.5;
        const puffs = [
            [-18, -2, 0, 12],
            [-7, 4, 2, 16],
            [6, 6, -1, 17],
            [18, 0, 1, 13],
            [0, -3, 5, 12]
        ];
        for (const [px, py, pz, pr] of puffs) {
            const puff = new THREE.Mesh(new THREE.SphereGeometry(pr, 12, 10), cloudMat);
            puff.position.set(px, py, pz);
            puff.scale.set(1.25, 0.72, 0.95);
            cg.add(puff);
        }
        root.add(cg);
    }

    // 5. GIANT 3D GREEN HILL CHECKERBOARD LOOP-DE-LOOP at (0, groundY, -95)
    const loopCenterZ = -95;
    const loopRadius = 22;
    const loopBaseY = getGreenHillHeight(0, loopCenterZ);
    const loopData = {
        cx: 0,
        cy: loopBaseY + loopRadius,
        cz: loopCenterZ,
        r: loopRadius,
        width: 11,
        lateralShift: 12 // Spiral offset so entrance & exit don't collide!
    };

    // Build curved 3D checkerboard loop track mesh
    const loopSegs = 40;
    const loopTrackMat = new THREE.MeshStandardMaterial({
        map: textures.checkerSoil,
        roughness: 0.72,
        side: THREE.DoubleSide
    });
    textures.checkerSoil.repeat.set(1, 1);
    for (let i = 0; i < loopSegs; i++) {
        const t0 = i / loopSegs;
        const t1 = (i + 1) / loopSegs;
        const a0 = -Math.PI * 0.5 + t0 * Math.PI * 2;
        const a1 = -Math.PI * 0.5 + t1 * Math.PI * 2;
        const midA = (a0 + a1) * 0.5;
        const segLen = (2 * Math.PI * loopRadius) / loopSegs + 0.4;
        const slab = new THREE.Mesh(new THREE.BoxGeometry(loopData.width, 1.4, segLen), loopTrackMat);
        const y = loopData.cy + Math.sin(midA) * loopRadius;
        const z = loopData.cz - Math.cos(midA) * loopRadius;
        const x = (t0 - 0.5) * loopData.lateralShift;
        slab.position.set(x, y, z);
        slab.rotation.x = midA + Math.PI * 0.5;
        slab.castShadow = true;
        slab.receiveShadow = true;
        root.add(slab);

        // Bright emerald grass outer trim on loop!
        const trim = new THREE.Mesh(
            new THREE.BoxGeometry(loopData.width + 0.8, 0.55, segLen),
            new THREE.MeshStandardMaterial({ color: 0x22C55E })
        );
        trim.position.set(x, y - Math.sin(midA) * 0.7, z + Math.cos(midA) * 0.7);
        trim.rotation.x = midA + Math.PI * 0.5;
        root.add(trim);
    }

    // 6. Floating Checkerboard Sky Platforms (for high-speed launches & Homing Attack exploring!)
    const platforms = [
        { x: -105, y: 31, z: -65, w: 22, d: 22 },
        { x: -68,  y: 23, z: -98, w: 16, d: 16 },
        { x: 95,   y: 16, z: -128, w: 20, d: 16 },
        { x: 46,   y: 14, z: -48, w: 14, d: 14 }
    ];
    for (const p of platforms) {
        const block = new THREE.Mesh(
            new THREE.BoxGeometry(p.w, 4, p.d),
            new THREE.MeshStandardMaterial({ map: textures.checkerSoil, roughness: 0.8 })
        );
        block.position.set(p.x, p.y - 2, p.z);
        block.castShadow = true;
        block.receiveShadow = true;
        root.add(block);

        const cap = new THREE.Mesh(
            new THREE.BoxGeometry(p.w + 0.6, 0.9, p.d + 0.6),
            new THREE.MeshStandardMaterial({ color: 0x2DD43B, roughness: 0.7 })
        );
        cap.position.set(p.x, p.y + 0.2, p.z);
        cap.receiveShadow = true;
        root.add(cap);
    }

    // 7. Speed Dash Panels (launch Sonic forward at blazing speed!)
    const dashPads = [
        { x: 0,    z: -32, dirX: 0,  dirZ: -1, power: 50 }, // Straight into the Giant 3D Loop!
        { x: -6,   z: -62, dirX: 0,  dirZ: -1, power: 54 }, // Loop entry turbo!
        { x: 35,   z: -20, dirX: 0.85, dirZ: -0.52, power: 48 }, // Toward East Speed Bowl
        { x: 95,   z: -55, dirX: 0,  dirZ: -1, power: 56 }, // Bowl bottom mega launch!
        { x: -42,  z: -24, dirX: -0.85, dirZ: -0.52, power: 48 }, // Toward West Checkerboard Mesa
        { x: 0,    z: -145, dirX: 0, dirZ: -1, power: 54 }  // Up the North Lookout Mountain!
    ];
    const dashMat = new THREE.MeshStandardMaterial({
        map: textures.dashPanel,
        emissive: 0x552200,
        roughness: 0.3
    });
    for (const dp of dashPads) {
        const y = getGreenHillHeight(dp.x, dp.z);
        const mesh = new THREE.Mesh(new THREE.BoxGeometry(5.5, 0.35, 7.5), dashMat);
        mesh.position.set(dp.x, y + 0.25, dp.z);
        const norm = getGreenHillNormal(dp.x, dp.z);
        const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), norm);
        const yaw = Math.atan2(dp.dirX, dp.dirZ);
        mesh.quaternion.copy(q).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), yaw + Math.PI));
        root.add(mesh);
        dp.y = y;
        dp.cooldown = 0;
    }

    // 8. Red & Yellow 3D Springs
    const springs = [
        { x: -75, z: -48, power: 44 },
        { x: -84, z: -85, power: 42 },
        { x: 52,  z: -36, power: 38 },
        { x: 95,  z: -102, power: 48 },
        { x: 18,  z: -162, power: 50 },
        { x: -24, z: 24,  power: 36 }
    ];
    for (const sp of springs) {
        sp.y = getGreenHillHeight(sp.x, sp.z);
        sp.cooldown = 0;
        const sg = new THREE.Group();
        sg.position.set(sp.x, sp.y, sp.z);
        const base = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.6, 0.5, 12), new THREE.MeshStandardMaterial({ color: 0xFACC15, metalness: 0.3 }));
        base.position.y = 0.25;
        const coil = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.65, 1.0, 10), new THREE.MeshStandardMaterial({ color: 0xCBD5E1, metalness: 0.6 }));
        coil.position.y = 0.9;
        const pad = new THREE.Mesh(new THREE.CylinderGeometry(1.75, 1.75, 0.55, 14), new THREE.MeshStandardMaterial({ color: 0xEF4444, roughness: 0.3 }));
        pad.position.y = 1.5;
        sg.add(base, coil, pad);
        sp.mesh = sg;
        root.add(sg);
    }

    // 9. 150+ Spinning 3D Golden Rings across speed valleys, loop, bowl, and mesas!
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

    // Sweeping entrance line straight toward the Giant Loop!
    for (let i = 0; i < 14; i++) {
        const z = -12 - i * 4.5;
        addRing(0, getGreenHillHeight(0, z) + 1.8, z);
    }
    // Loop-de-loop rings all around the 360° loop!
    for (let i = 0; i < 14; i++) {
        const t = i / 14;
        const a = -Math.PI * 0.5 + t * Math.PI * 2;
        const rx = (t - 0.5) * loopData.lateralShift;
        const ry = loopData.cy + Math.sin(a) * (loopRadius - 2.3);
        const rz = loopData.cz - Math.cos(a) * (loopRadius - 2.3);
        addRing(rx, ry, rz);
    }
    // Ring arc around East Speed Bowl rim
    for (let i = 0; i < 24; i++) {
        const a = (i / 24) * Math.PI * 2;
        const rx = 95 + Math.cos(a) * 44;
        const rz = -55 + Math.sin(a) * 52;
        addRing(rx, getGreenHillHeight(rx, rz) + 2.0, rz);
    }
    // Ring trails leading to West Mesa & North Mountain
    for (let i = 0; i < 16; i++) {
        const t = i / 15;
        const rx = -20 - t * 85;
        const rz = -12 - t * 53;
        addRing(rx, getGreenHillHeight(rx, rz) + 1.9, rz);
    }
    for (let i = 0; i < 18; i++) {
        const rz = -132 - i * 5.2;
        const rx = Math.sin(i * 0.45) * 14;
        addRing(rx, getGreenHillHeight(rx, rz) + 2.0, rz);
    }
    // Sky platform bonus rings
    for (const p of platforms) {
        for (let i = 0; i < 6; i++) {
            const a = (i / 6) * Math.PI * 2;
            addRing(p.x + Math.cos(a) * 4.5, p.y + 2.2, p.z + Math.sin(a) * 4.5);
        }
    }
    // Scenic island loop ring clusters
    for (let c = 0; c < 10; c++) {
        const ang = (c / 10) * Math.PI * 2;
        const cx = Math.cos(ang) * 145;
        const cz = Math.sin(ang) * 135;
        for (let k = 0; k < 5; k++) {
            const rx = cx + Math.cos(ang + 1.4) * (k - 2) * 4.2;
            const rz = cz + Math.sin(ang + 1.4) * (k - 2) * 4.2;
            addRing(rx, getGreenHillHeight(rx, rz) + 1.9, rz);
        }
    }

    // 10. 3D Patrolling Badniks (Motobugs & Hovering Buzzers for Homing Attack chains!)
    const badniks = [];
    const badnikSpecs = [
        { type: 'motobug', x: 24,  z: -26, range: 10, speed: 6 },
        { type: 'motobug', x: -24, z: -42, range: 10, speed: 6.5 },
        { type: 'buzzer',  x: 42,  z: -32, yOff: 6, range: 14, speed: 7 },
        { type: 'buzzer',  x: 56,  z: -42, yOff: 9, range: 14, speed: 7 },
        { type: 'buzzer',  x: 70,  z: -50, yOff: 11, range: 14, speed: 7 },
        { type: 'motobug', x: 92,  z: -40, range: 20, speed: 7 },
        { type: 'motobug', x: -64, z: -50, range: 16, speed: 6 },
        { type: 'buzzer',  x: -88, z: -60, yOff: 7, range: 12, speed: 6 },
        { type: 'motobug', x: 0,   z: -165, range: 22, speed: 7.5 },
        { type: 'buzzer',  x: 12,  z: -182, yOff: 7, range: 16, speed: 7 },
        { type: 'motobug', x: -35, z: 32,  range: 18, speed: 6 },
        { type: 'motobug', x: 45,  z: 28,  range: 18, speed: 6 }
    ];
    for (const s of badnikSpecs) {
        const mesh = s.type === 'motobug' ? createMotobug() : createBuzzer();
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
            mesh
        });
    }

    // 11. Iconic Green Hill Palm Trees & Sunflowers dotted across the island
    const palmCoords = [
        [-22, 16], [24, 14], [-30, -14], [30, -10], [-52, 8], [55, 16],
        [-24, -76], [28, -82], [68, -16], [135, -35], [142, -88], [62, -118],
        [-75, -18], [-128, -42], [-118, -96], [-48, -135], [48, -148],
        [-28, -192], [32, -198], [88, 65], [-85, 72], [0, 82], [-145, 25], [155, 15]
    ];
    for (let i = 0; i < palmCoords.length; i++) {
        const [px, pz] = palmCoords[i];
        const py = getGreenHillHeight(px, pz);
        if (py < -2) continue;
        const palm = createPalmTree(textures, 1.15 + (i % 3) * 0.28);
        palm.position.set(px, py - 0.3, pz);
        palm.rotation.y = i * 1.1;
        root.add(palm);

        if (i % 2 === 0) {
            const fl = createSunflower(0.9 + (i % 2) * 0.25);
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
        platforms,
        dashPads,
        springs,
        rings,
        badniks,
        portalPos,
        portalRing,
        portalDisc,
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

            // Patrol 3D badniks
            for (const b of badniks) {
                if (!b.alive) {
                    b.respawnTimer -= dt;
                    if (b.respawnTimer <= 0) {
                        b.alive = true;
                        b.mesh.visible = true;
                    }
                    continue;
                }
                b.phase += dt * (b.speed * 0.12);
                const nx = b.baseX + Math.sin(b.phase) * b.range;
                const nz = b.baseZ + Math.cos(b.phase * 0.6) * (b.range * 0.35);
                const dx = nx - b.x;
                const dz = nz - b.z;
                b.x = nx;
                b.z = nz;
                b.y = getGreenHillHeight(b.x, b.z) + (b.yOff ? b.yOff + Math.sin(time * 4 + b.phase) * 1.4 : 0);
                b.mesh.position.set(b.x, b.y, b.z);
                if (Math.hypot(dx, dz) > 0.001) {
                    b.mesh.rotation.y = Math.atan2(dx, dz);
                }
                if (b.mesh.userData.wings) {
                    const fl = Math.sin(time * 36) * 0.45;
                    b.mesh.userData.wings[0].rotation.z = fl;
                    b.mesh.userData.wings[1].rotation.z = -fl;
                }
            }
        }
    };
}
