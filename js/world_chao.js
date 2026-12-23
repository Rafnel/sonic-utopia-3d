import * as THREE from 'three';

// ============================================================================
// SONIC ADVENTURE 2–STYLE 3D CHAO GARDEN
// Lush sunny paradise basin, sparkling turquoise pond, animated cliff waterfall,
// fruit-bearing Chao palm trees, Black Market kiosk, Green Hill Warp Portal,
// and adorable autonomous 3D Chao with floating emotion balls, hats, & AI!
// ============================================================================

export const GARDEN_RADIUS = 44;

export function getChaoGardenHeight(x, z) {
    // Central sunken turquoise swimming pond around (0, -6) radius ~12
    const pondDist = Math.hypot(x, z + 6);
    let h = 1.6;
    if (pondDist < 13) {
        const t = Math.max(0, 1 - pondDist / 13);
        h = 1.6 - t * t * 2.5; // Gentle sandy slope into shallow sparkling water
    } else {
        // Gentle sunny SA2 grassy mounds around the perimeter
        h = 1.6 + Math.sin(x * 0.09) * Math.cos(z * 0.09) * 1.1;
    }

    // Raised scenic rim cliffs enclosing the cozy garden
    const r = Math.hypot(x, z);
    if (r > GARDEN_RADIUS - 8) {
        const t = Math.min(1, (r - (GARDEN_RADIUS - 8)) / 10);
        h += t * t * 14;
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
    normal: { body: 0xF8FAFC, tip: 0x38BDF8, belly: 0xFEF9C3, ball: 0xFACC15 },
    sky:    { body: 0xBAE6FD, tip: 0x0284C7, belly: 0xFFFFFF, ball: 0x38BDF8 },
    ruby:   { body: 0xFFE4E6, tip: 0xF43F5E, belly: 0xFFFBEB, ball: 0xFB7185 },
    gold:   { body: 0xFEF08A, tip: 0xF59E0B, belly: 0xFFFFFF, ball: 0xFDE047 }
};

function createChaoHatMesh(hatId) {
    const g = new THREE.Group();
    if (hatId === 'hat_shell') {
        const shell = new THREE.Mesh(
            new THREE.SphereGeometry(0.56, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.52),
            new THREE.MeshStandardMaterial({ color: 0xF8FAFC, roughness: 0.45 })
        );
        shell.position.y = 0.15;
        g.add(shell);
    } else if (hatId === 'hat_cap') {
        const dome = new THREE.Mesh(
            new THREE.SphereGeometry(0.52, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.5),
            new THREE.MeshStandardMaterial({ color: 0xEF4444, roughness: 0.4 })
        );
        dome.position.y = 0.18;
        const visor = new THREE.Mesh(
            new THREE.BoxGeometry(0.75, 0.08, 0.5),
            new THREE.MeshStandardMaterial({ color: 0xDC2626 })
        );
        visor.position.set(0, 0.22, 0.46);
        g.add(dome, visor);
    } else if (hatId === 'hat_halo') {
        const halo = new THREE.Mesh(
            new THREE.TorusGeometry(0.42, 0.06, 8, 20),
            new THREE.MeshStandardMaterial({ color: 0xFDE047, emissive: 0xCA8A04, roughness: 0.2 })
        );
        halo.rotation.x = Math.PI / 2;
        halo.position.y = 0.92;
        g.add(halo);
    } else if (hatId === 'hat_crown') {
        const band = new THREE.Mesh(
            new THREE.CylinderGeometry(0.36, 0.3, 0.34, 6),
            new THREE.MeshStandardMaterial({ color: 0xF59E0B, metalness: 0.65, roughness: 0.25 })
        );
        band.position.y = 0.62;
        g.add(band);
    }
    return g;
}

function createChaoMesh(data) {
    const g = new THREE.Group();
    const pal = VARIANT_PALETTES[data.variant] || VARIANT_PALETTES.normal;

    if (data.stage === 'egg') {
        const egg = new THREE.Mesh(
            new THREE.SphereGeometry(0.78, 16, 14),
            new THREE.MeshStandardMaterial({ color: pal.body, roughness: 0.32 })
        );
        egg.scale.set(0.92, 1.28, 0.92);
        egg.position.y = 0.95;
        egg.castShadow = true;
        g.add(egg);

        // Decorative pastel spots on the Chao Egg!
        const spotMat = new THREE.MeshStandardMaterial({ color: pal.tip, roughness: 0.35 });
        for (let i = 0; i < 4; i++) {
            const a = (i / 4) * Math.PI * 2;
            const s = new THREE.Mesh(new THREE.SphereGeometry(0.24, 8, 8), spotMat);
            s.position.set(Math.cos(a) * 0.58, 0.85 + (i % 2) * 0.25, Math.sin(a) * 0.58);
            g.add(s);
        }
        g.userData.isEgg = true;
        return g;
    }

    const isHero = (data.alignment || 0) >= 25;
    const isDark = (data.alignment || 0) <= -25;
    const bodyColor = isHero ? 0xFFFDF5 : isDark ? 0x334155 : pal.body;
    const tipColor = isHero ? 0x38BDF8 : isDark ? 0xF43F5E : pal.tip;

    const bodyMat = new THREE.MeshStandardMaterial({ color: bodyColor, roughness: 0.38 });
    const tipMat = new THREE.MeshStandardMaterial({ color: tipColor, roughness: 0.32 });
    const bellyMat = new THREE.MeshStandardMaterial({ color: pal.belly, roughness: 0.45 });
    const blackMat = new THREE.MeshStandardMaterial({ color: 0x0F172A, roughness: 0.15 });
    const whiteMat = new THREE.MeshBasicMaterial({ color: 0xFFFFFF });

    // Round chubby SA2 Chao body
    const torso = new THREE.Mesh(new THREE.SphereGeometry(0.52, 14, 12), bodyMat);
    torso.scale.set(0.95, 1.05, 0.9);
    torso.position.y = 0.65;
    torso.castShadow = true;
    g.add(torso);

    const belly = new THREE.Mesh(new THREE.SphereGeometry(0.36, 12, 10), bellyMat);
    belly.position.set(0, 0.62, 0.24);
    g.add(belly);

    // Big adorable SA2 teardrop Chao head
    const head = new THREE.Group();
    head.position.set(0, 1.42, 0.04);
    const headBall = new THREE.Mesh(new THREE.SphereGeometry(0.62, 18, 14), bodyMat);
    headBall.scale.set(1.06, 0.94, 1.0);
    headBall.castShadow = true;
    head.add(headBall);

    // Signature pointed teardrop crest on top of head!
    const crest = new THREE.Mesh(new THREE.ConeGeometry(0.36, 0.62, 12), tipMat);
    crest.position.set(0, 0.62, -0.05);
    crest.rotation.x = -0.18;
    head.add(crest);

    // Oversized glossy SA2 Chao eyes!
    [-0.24, 0.24].forEach((ex) => {
        const eye = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 10), blackMat);
        eye.scale.set(0.95, 1.22, 0.55);
        eye.position.set(ex, 0.02, 0.56);
        head.add(eye);
        const glint = new THREE.Mesh(new THREE.SphereGeometry(0.048, 6, 6), whiteMat);
        glint.position.set(ex + 0.035, 0.09, 0.63);
        head.add(glint);
    });

    // Optional wearable 3D Hat!
    if (data.hat) {
        head.add(createChaoHatMesh(data.hat));
    }

    // Iconic SA2 Floating Glowing Emotion Ball above head!
    const emoBall = new THREE.Mesh(
        new THREE.SphereGeometry(0.18, 12, 10),
        new THREE.MeshStandardMaterial({ color: pal.ball, emissive: pal.ball, emissiveIntensity: 0.45, roughness: 0.2 })
    );
    emoBall.position.set(0, 1.25, 0);
    head.add(emoBall);
    g.userData.emoBall = emoBall;
    g.add(head);

    // Cute tiny stubby arms & feet with colored tips
    const leftArm = new THREE.Mesh(new THREE.SphereGeometry(0.19, 10, 8), tipMat);
    leftArm.scale.set(0.85, 1.25, 0.85);
    leftArm.position.set(-0.52, 0.74, 0.1);
    const rightArm = leftArm.clone();
    rightArm.position.x = 0.52;
    g.add(leftArm, rightArm);

    const leftFoot = new THREE.Mesh(new THREE.SphereGeometry(0.21, 10, 8), tipMat);
    leftFoot.scale.set(0.9, 0.72, 1.25);
    leftFoot.position.set(-0.24, 0.18, 0.12);
    const rightFoot = leftFoot.clone();
    rightFoot.position.x = 0.24;
    g.add(leftFoot, rightFoot);

    // Cute miniature fluttering Chao wings on back!
    const wingMat = new THREE.MeshStandardMaterial({
        color: isHero ? 0xE0F2FE : isDark ? 0x9333EA : 0xFDA4AF,
        roughness: 0.4
    });
    const wingL = new THREE.Mesh(new THREE.SphereGeometry(0.24, 8, 8), wingMat);
    wingL.scale.set(1.2, 0.85, 0.25);
    wingL.position.set(-0.34, 0.82, -0.45);
    const wingR = wingL.clone();
    wingR.position.x = 0.34;
    g.add(wingL, wingR);

    g.userData.parts = { head, leftArm, rightArm, leftFoot, rightFoot, wingL, wingR, emoBall };
    return g;
}

export function buildChaoGardenWorld(scene, textures) {
    const root = new THREE.Group();
    scene.add(root);

    // Warm Dreamy SA2 Chao Garden Sky & Lighting
    scene.background = new THREE.Color(0x88E5FF);
    scene.fog = new THREE.FogExp2(0xB8F2FF, 0.0045);

    const hemi = new THREE.HemisphereLight(0xFFFCEB, 0x4ADE80, 1.05);
    root.add(hemi);

    const sun = new THREE.DirectionalLight(0xFFF7D6, 1.25);
    sun.position.set(45, 75, 35);
    sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024);
    const d = 55;
    sun.shadow.camera.left = -d;
    sun.shadow.camera.right = d;
    sun.shadow.camera.top = d;
    sun.shadow.camera.bottom = -d;
    root.add(sun);

    // 1. Lush SA2 Garden Terrain Bowl
    const size = GARDEN_RADIUS * 2.2;
    const geo = new THREE.PlaneGeometry(size, size, 80, 80);
    geo.rotateX(-Math.PI / 2);
    const pos = geo.attributes.position;
    const colors = new Float32Array(pos.count * 3);
    const grass = new THREE.Color(0x52D658);
    const grassHi = new THREE.Color(0x7AE86E);
    const sand = new THREE.Color(0xFDE68A);
    const rock = new THREE.Color(0xB07D56);
    const tmp = new THREE.Color();

    for (let i = 0; i < pos.count; i++) {
        const vx = pos.getX(i);
        const vz = pos.getZ(i);
        const vy = getChaoGardenHeight(vx, vz);
        pos.setY(i, vy);
        const r = Math.hypot(vx, vz);
        if (vy < 0.7) tmp.copy(sand);
        else if (r > GARDEN_RADIUS - 6) tmp.copy(rock);
        else tmp.copy(((Math.floor(vx / 4) + Math.floor(vz / 4)) & 1) === 0 ? grass : grassHi);
        colors[i * 3] = tmp.r;
        colors[i * 3 + 1] = tmp.g;
        colors[i * 3 + 2] = tmp.b;
    }
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geo.computeVertexNormals();

    const terrain = new THREE.Mesh(
        geo,
        new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85 })
    );
    terrain.receiveShadow = true;
    root.add(terrain);

    // 2. Sparkling Turquoise SA2 Chao Swimming Pond (reaches right under the waterfall!)
    const pondWater = new THREE.Mesh(
        new THREE.CircleGeometry(15.5, 36),
        new THREE.MeshStandardMaterial({
            map: textures.water,
            color: 0x38BDF8,
            transparent: true,
            opacity: 0.84,
            roughness: 0.14,
            metalness: 0.12
        })
    );
    pondWater.rotation.x = -Math.PI / 2;
    pondWater.position.set(0, 0.65, -7.5);
    root.add(pondWater);

    // 3. Cascading Rocky Cliff Waterfall pouring DIRECTLY into the pond!
    const cliffMat = new THREE.MeshStandardMaterial({ color: 0x9C6B49, roughness: 0.86 });
    const rockCluster = new THREE.Group();
    const mainCliff = new THREE.Mesh(new THREE.DodecahedronGeometry(9.5, 1), cliffMat);
    mainCliff.scale.set(1.25, 1.35, 0.65);
    mainCliff.position.set(0, 6.2, -23.5);
    const sideRockL = new THREE.Mesh(new THREE.DodecahedronGeometry(5.5, 1), cliffMat);
    sideRockL.position.set(-7.5, 3.6, -21.5);
    const sideRockR = new THREE.Mesh(new THREE.DodecahedronGeometry(5.5, 1), cliffMat);
    sideRockR.position.set(7.5, 3.6, -21.5);
    const mossCap = new THREE.Mesh(
        new THREE.SphereGeometry(8.5, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.45),
        new THREE.MeshStandardMaterial({ color: 0x4ADE80, roughness: 0.7 })
    );
    mossCap.scale.set(1.3, 0.55, 0.72);
    mossCap.position.set(0, 12.2, -23.2);
    rockCluster.add(mainCliff, sideRockL, sideRockR, mossCap);
    root.add(rockCluster);

    const wfTex = textures.water.clone();
    wfTex.needsUpdate = true;
    wfTex.repeat.set(1, 2.2);
    const waterfall = new THREE.Mesh(
        new THREE.PlaneGeometry(5.8, 12.8),
        new THREE.MeshBasicMaterial({ map: wfTex, color: 0xE0F7FF, transparent: true, opacity: 0.92, side: THREE.DoubleSide })
    );
    waterfall.position.set(0, 6.7, -16.6);
    root.add(waterfall);

    const splashRing = new THREE.Mesh(
        new THREE.RingGeometry(1.4, 4.4, 22),
        new THREE.MeshBasicMaterial({ color: 0xFFFFFF, transparent: true, opacity: 0.78, side: THREE.DoubleSide })
    );
    splashRing.rotation.x = -Math.PI / 2;
    splashRing.position.set(0, 0.74, -16.0);
    root.add(splashRing);

    // 4. Interactive Fruit-Bearing SA2 Tropical Chao Palm Trees!
    const fruitTrees = [
        { x: -19, z: -2, hasFruit: true, cooldown: 0 },
        { x: 18,  z: -8, hasFruit: true, cooldown: 0 },
        { x: -16, z: 16, hasFruit: true, cooldown: 0 }
    ];
    const frondMat = new THREE.MeshStandardMaterial({ color: 0x22C55E, roughness: 0.58, side: THREE.DoubleSide });
    for (const ft of fruitTrees) {
        const ty = getChaoGardenHeight(ft.x, ft.z);
        const tg = new THREE.Group();
        tg.position.set(ft.x, ty, ft.z);

        // Gently curved segmented palm trunk
        let cy = 0, cx = 0;
        for (let s = 0; s < 5; s++) {
            const seg = new THREE.Mesh(
                new THREE.CylinderGeometry(0.58 - s * 0.05, 0.68 - s * 0.05, 1.75, 8),
                new THREE.MeshStandardMaterial({ map: textures.palmBark, roughness: 0.85 })
            );
            seg.position.set(cx, cy + 0.85, 0);
            seg.rotation.z = -0.05 * s;
            seg.castShadow = true;
            tg.add(seg);
            cy += 1.62;
            cx += 0.1 * s;
        }
        // Lush arched SA2 palm crown
        const crown = new THREE.Group();
        crown.position.set(cx, cy, 0);
        for (let i = 0; i < 7; i++) {
            const frond = new THREE.Group();
            frond.rotation.y = (i / 7) * Math.PI * 2;
            const leaf = new THREE.Mesh(new THREE.ConeGeometry(1.05, 4.4, 4), frondMat);
            leaf.rotation.z = -Math.PI * 0.42;
            leaf.position.set(1.9, 0.25, 0);
            leaf.scale.set(1, 1, 0.24);
            frond.add(leaf);
            crown.add(frond);
        }
        tg.add(crown);

        // Glowing hanging Chao Fruits!
        const fruitGroup = new THREE.Group();
        const fMat = new THREE.MeshStandardMaterial({ color: 0xFB7185, emissive: 0x881337, roughness: 0.22 });
        for (let i = 0; i < 3; i++) {
            const a = (i / 3) * Math.PI * 2;
            const fm = new THREE.Mesh(new THREE.SphereGeometry(0.48, 10, 8), fMat);
            fm.position.set(cx + Math.cos(a) * 1.4, cy - 0.85, Math.sin(a) * 1.4);
            fruitGroup.add(fm);
        }
        tg.add(fruitGroup);
        ft.y = ty;
        ft.fruitGroup = fruitGroup;
        root.add(tg);
    }

    // 5. Cozy SA2 Black Market / Chao Kindergarten Kiosk with Striped Awning & Display Eggs!
    const shopPos = new THREE.Vector3(20, getChaoGardenHeight(20, 12), 12);
    const shopGroup = new THREE.Group();
    shopGroup.position.copy(shopPos);
    shopGroup.rotation.y = -Math.PI * 0.28;

    const booth = new THREE.Mesh(
        new THREE.BoxGeometry(6.8, 4.2, 4.6),
        new THREE.MeshStandardMaterial({ color: 0xFFF7ED, roughness: 0.6 })
    );
    booth.position.y = 2.1;
    booth.castShadow = true;
    const roof = new THREE.Mesh(
        new THREE.ConeGeometry(5.6, 2.8, 4),
        new THREE.MeshStandardMaterial({ color: 0xEF4444, roughness: 0.42 })
    );
    roof.rotation.y = Math.PI / 4;
    roof.position.y = 5.4;
    // Striped red & white front market awning!
    for (let i = 0; i < 6; i++) {
        const stripe = new THREE.Mesh(
            new THREE.BoxGeometry(1.12, 0.2, 1.9),
            new THREE.MeshStandardMaterial({ color: i % 2 === 0 ? 0xEF4444 : 0xFFFFFF, roughness: 0.4 })
        );
        stripe.position.set(-2.8 + i * 1.12, 3.65, 2.85);
        stripe.rotation.x = 0.28;
        shopGroup.add(stripe);
    }
    const counter = new THREE.Mesh(
        new THREE.BoxGeometry(6.2, 1.3, 1.4),
        new THREE.MeshStandardMaterial({ color: 0xB45309, roughness: 0.7 })
    );
    counter.position.set(0, 0.85, 2.7);
    // Decorative Chao Eggs & Glowing Lanterns on the shop counter!
    [0x38BDF8, 0xFB7185, 0xFACC15].forEach((ec, idx) => {
        const egg = new THREE.Mesh(
            new THREE.SphereGeometry(0.32, 10, 8),
            new THREE.MeshStandardMaterial({ color: ec, roughness: 0.25 })
        );
        egg.scale.set(0.85, 1.25, 0.85);
        egg.position.set(-1.6 + idx * 1.6, 1.85, 2.75);
        shopGroup.add(egg);
    });
    const signBoard = new THREE.Mesh(
        new THREE.BoxGeometry(4.4, 1.0, 0.22),
        new THREE.MeshStandardMaterial({ color: 0x1E293B, emissive: 0x0F172A })
    );
    signBoard.position.set(0, 4.75, 2.45);
    const signAccent = new THREE.Mesh(
        new THREE.SphereGeometry(0.32, 10, 8),
        new THREE.MeshStandardMaterial({ color: 0xFACC15, emissive: 0xCA8A04 })
    );
    signAccent.position.set(0, 4.75, 2.65);
    shopGroup.add(booth, roof, counter, signBoard, signAccent);
    root.add(shopGroup);

    // 6. Glowing Green Hill Return Warp Portal at (0, y, 25)
    const portalPos = new THREE.Vector3(0, getChaoGardenHeight(0, 25), 25);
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

    // 7. Live 3D Chao Entity Manager + Floating 3D Hearts!
    const chaoEntities = [];
    const chaoContainer = new THREE.Group();
    root.add(chaoContainer);

    const hearts = [];
    const heartMat = new THREE.MeshBasicMaterial({ color: 0xFB7185 });

    function spawnHeart(x, y, z) {
        const h = new THREE.Mesh(new THREE.OctahedronGeometry(0.32, 0), heartMat);
        h.position.set(x + (Math.random() - 0.5) * 0.8, y + 2.2, z + (Math.random() - 0.5) * 0.8);
        root.add(h);
        hearts.push({ mesh: h, life: 1.1 });
    }

    function syncChaoList(chaoList) {
        // Preserve existing positions where possible
        const oldPos = new Map(chaoEntities.map((c) => [c.data.id, { x: c.x, z: c.z, yaw: c.yaw }]));
        while (chaoContainer.children.length > 0) chaoContainer.remove(chaoContainer.children[0]);
        chaoEntities.length = 0;

        for (let i = 0; i < chaoList.length; i++) {
            const data = chaoList[i];
            const prev = oldPos.get(data.id);
            const x = prev ? prev.x : (Number(data.pos_x) || ((i - 0.5) * 6));
            const z = prev ? prev.z : (Number(data.pos_z) || (4 + (i % 3) * 4));
            const mesh = createChaoMesh(data);
            mesh.position.set(x, getChaoGardenHeight(x, z), z);
            chaoContainer.add(mesh);

            chaoEntities.push({
                data,
                mesh,
                x,
                z,
                yaw: prev ? prev.yaw : Math.random() * Math.PI * 2,
                targetX: x,
                targetZ: z,
                state: 'idle',
                timer: 1 + Math.random() * 2.5,
                happyTimer: 0
            });
        }
    }

    return {
        root,
        chaoEntities,
        fruitTrees,
        shopPos,
        portalPos,
        getHeight: getChaoGardenHeight,
        getNormal: getChaoGardenNormal,
        syncChaoList,
        spawnHeart,
        celebrateChao(chaoId) {
            const c = chaoEntities.find((e) => e.data.id === chaoId);
            if (!c) return;
            c.happyTimer = 1.6;
            const y = getChaoGardenHeight(c.x, c.z);
            for (let i = 0; i < 4; i++) spawnHeart(c.x, y + i * 0.2, c.z);
        },
        update(dt, time) {
            wfTex.offset.y = time * 1.1;
            splashRing.scale.setScalar(1 + Math.sin(time * 8) * 0.12);
            pRing.rotation.z = time * 1.6;

            // Update fruit tree regrowth
            for (const ft of fruitTrees) {
                if (!ft.hasFruit) {
                    ft.cooldown -= dt;
                    if (ft.cooldown <= 0) {
                        ft.hasFruit = true;
                        ft.fruitGroup.visible = true;
                    }
                }
            }

            // Update floating 3D hearts
            for (let i = hearts.length - 1; i >= 0; i--) {
                const h = hearts[i];
                h.life -= dt;
                h.mesh.position.y += dt * 2.2;
                h.mesh.rotation.y += dt * 4;
                const sc = Math.max(0.01, h.life);
                h.mesh.scale.setScalar(sc);
                if (h.life <= 0) {
                    root.remove(h.mesh);
                    hearts.splice(i, 1);
                }
            }

            // Autonomous 3D Chao AI (waddle, swim in pond, nap, bounce!)
            for (const c of chaoEntities) {
                const gy = getChaoGardenHeight(c.x, c.z);
                if (c.data.stage === 'egg') {
                    // Cute subtle egg wobble!
                    c.mesh.position.set(c.x, gy, c.z);
                    c.mesh.rotation.z = Math.sin(time * 3.5 + c.x) * 0.08;
                    continue;
                }

                c.timer -= dt;
                if (c.happyTimer > 0) c.happyTimer -= dt;

                if (c.timer <= 0) {
                    if (Math.random() < 0.65) {
                        c.state = 'walk';
                        const ang = Math.random() * Math.PI * 2;
                        const rad = 4 + Math.random() * 19;
                        c.targetX = Math.cos(ang) * rad;
                        c.targetZ = Math.sin(ang) * rad - 2;
                        c.timer = 3 + Math.random() * 4;
                    } else {
                        c.state = 'idle';
                        c.timer = 2 + Math.random() * 3;
                    }
                }

                let moving = false;
                if (c.state === 'walk') {
                    const dx = c.targetX - c.x;
                    const dz = c.targetZ - c.z;
                    const dist = Math.hypot(dx, dz);
                    if (dist > 0.6) {
                        moving = true;
                        const spd = 2.6 + Math.min(2.5, (c.data.run || 1) * 0.08);
                        c.x += (dx / dist) * spd * dt;
                        c.z += (dz / dist) * spd * dt;
                        c.yaw = Math.atan2(dx, dz);
                    } else {
                        c.state = 'idle';
                    }
                }

                const curY = getChaoGardenHeight(c.x, c.z);
                const inWater = curY < 0.55;
                const drawY = inWater ? 0.38 + Math.sin(time * 4 + c.x) * 0.08 : curY;
                const happyBounce = c.happyTimer > 0 ? Math.abs(Math.sin(time * 14)) * 0.85 : 0;

                c.mesh.position.set(c.x, drawY + happyBounce, c.z);
                c.mesh.rotation.y = c.yaw;

                const parts = c.mesh.userData.parts;
                if (parts) {
                    const w = moving ? Math.sin(time * 12) : 0;
                    parts.leftFoot.rotation.x = w * 0.65;
                    parts.rightFoot.rotation.x = -w * 0.65;
                    parts.leftArm.rotation.x = -w * 0.5 + (c.happyTimer > 0 ? -1.2 : 0);
                    parts.rightArm.rotation.x = w * 0.5 + (c.happyTimer > 0 ? -1.2 : 0);
                    parts.wingL.rotation.y = Math.sin(time * 16) * 0.4;
                    parts.wingR.rotation.y = -Math.sin(time * 16) * 0.4;
                    parts.emoBall.position.y = 1.24 + Math.sin(time * 4.5 + c.x) * 0.08;
                    if (c.happyTimer > 0) {
                        parts.emoBall.material.color.setHex(0xFB7185);
                        parts.emoBall.material.emissive.setHex(0xFB7185);
                    } else {
                        const pal = VARIANT_PALETTES[c.data.variant] || VARIANT_PALETTES.normal;
                        parts.emoBall.material.color.setHex(pal.ball);
                        parts.emoBall.material.emissive.setHex(pal.ball);
                    }
                }
            }
        }
    };
}
