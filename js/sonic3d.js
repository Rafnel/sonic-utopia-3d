import * as THREE from 'three';

// ============================================================================
// SONIC ADVENTURE (DREAMCAST / RENDER98) 3D SONIC MODEL
// Sculpted directly from the classic Sonic Adventure Front + Side + 3/4 turnaround:
//   - Big, thick, smooth sweeping Dreamcast quills flowing seamlessly from head
//   - Large prominent triangular ears with peach inner triangles
//   - Tall curved joined white eye mask with vivid emerald irises & seamless V-brow
//   - Sculpted Dreamcast peach muzzle & glossy tapered black nose
//   - Sleek slim torso + oval peach belly + 2 bold back quills + tail
//   - Oversized Dreamcast white gloves with thick double-rolled cuffs
//   - Oversized chunky pointed red sneakers + double-rolled puffy white socks!
// ============================================================================

// Smooth, thick, outward-normal curved quill mesh that merges seamlessly into the head
function createThickQuill(points, radii, flatY = 0.86, segs = 16, radSegs = 12) {
    const curve = new THREE.CatmullRomCurve3(points);
    const frames = curve.computeFrenetFrames(segs, false);
    const positions = [];
    const indices = [];

    for (let i = 0; i <= segs; i++) {
        const t = i / segs;
        const pt = curve.getPointAt(t);
        // Interpolate custom radius profile along the quill length
        const fIdx = t * (radii.length - 1);
        const i0 = Math.floor(fIdx);
        const i1 = Math.min(radii.length - 1, i0 + 1);
        const frac = fIdx - i0;
        const r = radii[i0] * (1 - frac) + radii[i1] * frac;

        const N = frames.normals[i];
        const B = frames.binormals[i];
        for (let j = 0; j <= radSegs; j++) {
            const ang = (j / radSegs) * Math.PI * 2;
            const cos = Math.cos(ang);
            const sin = Math.sin(ang);
            const vx = pt.x + r * (cos * N.x + sin * B.x * flatY);
            const vy = pt.y + r * (cos * N.y + sin * B.y * flatY);
            const vz = pt.z + r * (cos * N.z + sin * B.z * flatY);
            positions.push(vx, vy, vz);
        }
    }

    const row = radSegs + 1;
    for (let i = 0; i < segs; i++) {
        for (let j = 0; j < radSegs; j++) {
            const a = i * row + j;
            const b = (i + 1) * row + j;
            const c = (i + 1) * row + (j + 1);
            const d = i * row + (j + 1);
            indices.push(a, d, b, b, d, c);
        }
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    return geo;
}

// Big, chunky, heroic Dreamcast Sonic Adventure Sneaker + Double-Rolled Puffy White Socks!
function createDreamcastSneaker(side, redMat, whiteMat, goldMat, soleMat) {
    const shoe = new THREE.Group();

    // Chunky sculpted red sneaker upper (wide, bold, curved pointed toe like Pic 2 & Pic 3!)
    const upperGeo = new THREE.SphereGeometry(0.35, 18, 14);
    const pos = upperGeo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
        let x = pos.getX(i);
        let y = pos.getY(i);
        let z = pos.getZ(i);
        // Stretch forward cleanly into the iconic big SA1/SA2 sneaker silhouette
        z = z > 0 ? z * 2.45 : z * 1.38;
        if (z > 0.2) {
            const t = Math.min(1, (z - 0.2) / 0.68);
            x *= 1 - t * 0.36;
            y *= 1 - t * 0.38;
        }
        if (y < -0.14) y = -0.14;
        pos.setXYZ(i, x * 1.06, y * 0.94, z);
    }
    upperGeo.computeVertexNormals();
    const upper = new THREE.Mesh(upperGeo, redMat);
    upper.position.set(0, 0.24, 0.16);
    upper.castShadow = true;
    shoe.add(upper);

    // Thick gray/white rubber sole with slight heel lift
    const soleGeo = new THREE.CylinderGeometry(0.32, 0.35, 0.12, 16);
    soleGeo.scale(1.04, 1, 1.98);
    const sole = new THREE.Mesh(soleGeo, soleMat);
    sole.position.set(0, 0.06, 0.18);
    shoe.add(sole);

    // Bold wide white strap wrapping cleanly across the midfoot
    const strapGeo = new THREE.TorusGeometry(0.34, 0.095, 10, 18, Math.PI * 1.15);
    const strap = new THREE.Mesh(strapGeo, whiteMat);
    strap.position.set(0, 0.22, 0.22);
    strap.rotation.set(0.22, 0, -0.08);
    strap.scale.set(1.06, 1.05, 1.45);
    shoe.add(strap);

    // Iconic rectangular gold buckle on the outer side of the shoe
    const buckleFrame = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.18, 0.24), goldMat);
    buckleFrame.position.set(side * 0.36, 0.21, 0.2);
    shoe.add(buckleFrame);

    // Iconic Dreamcast DOUBLE-ROLLED PUFFY WHITE SOCK CUFFS (see Pic 2 & Pic 3!)
    const sockLower = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.115, 10, 16), whiteMat);
    sockLower.rotation.x = Math.PI / 2;
    sockLower.position.set(0, 0.48, -0.05);
    sockLower.scale.set(1.08, 1.12, 1.0);
    const sockUpper = new THREE.Mesh(new THREE.TorusGeometry(0.21, 0.11, 10, 16), whiteMat);
    sockUpper.rotation.x = Math.PI / 2;
    sockUpper.position.set(0, 0.66, -0.06);
    sockUpper.scale.set(1.06, 1.08, 1.0);
    const sockCore = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.24, 0.36, 12), whiteMat);
    sockCore.position.set(0, 0.56, -0.05);
    shoe.add(sockLower, sockUpper, sockCore);

    return shoe;
}

// Expressive Dreamcast White Glove with Double-Rolled Cuff & Sculpted Fingers!
function createDreamcastGlove(side, whiteMat) {
    const g = new THREE.Group();

    // Thick folded white glove cuff
    const cuff1 = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.075, 8, 14), whiteMat);
    cuff1.rotation.x = Math.PI / 2;
    cuff1.position.set(0, 0.08, 0);
    const cuff2 = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.07, 8, 14), whiteMat);
    cuff2.rotation.x = Math.PI / 2;
    cuff2.position.set(0, -0.02, 0);
    g.add(cuff1, cuff2);

    // Big heroic white palm/fist
    const palm = new THREE.Mesh(new THREE.SphereGeometry(0.24, 14, 12), whiteMat);
    palm.scale.set(0.95, 1.05, 1.15);
    palm.position.set(0, -0.22, 0.04);
    palm.castShadow = true;
    g.add(palm);

    // Sculpted thumb tucked cleanly on inner-front side
    const thumb = new THREE.Mesh(new THREE.CapsuleGeometry(0.065, 0.14, 6, 8), whiteMat);
    thumb.position.set(-side * 0.17, -0.18, 0.18);
    thumb.rotation.set(0.5, 0, side * 0.45);
    g.add(thumb);

    return g;
}

export function createSonicModel() {
    const root = new THREE.Group();

    // Vibrant Dreamcast Sonic Adventure palette (bright royal cobalt blue, soft luminous fill!)
    const blueMat = new THREE.MeshStandardMaterial({
        color: 0x2266FF,
        emissive: 0x0A1F66,
        emissiveIntensity: 0.24,
        roughness: 0.52,
        metalness: 0.02
    });
    const peachMat = new THREE.MeshStandardMaterial({
        color: 0xFFD29D,
        emissive: 0x331E0C,
        emissiveIntensity: 0.15,
        roughness: 0.62,
        metalness: 0.0
    });
    const whiteMat = new THREE.MeshStandardMaterial({
        color: 0xF8FAFC,
        emissive: 0x1E293B,
        emissiveIntensity: 0.1,
        roughness: 0.48,
        metalness: 0.0
    });
    const redMat = new THREE.MeshStandardMaterial({
        color: 0xE81C24,
        emissive: 0x3A0608,
        emissiveIntensity: 0.16,
        roughness: 0.38,
        metalness: 0.06
    });
    const goldMat = new THREE.MeshStandardMaterial({ color: 0xFACC15, metalness: 0.7, roughness: 0.22 });
    const blackMat = new THREE.MeshStandardMaterial({ color: 0x0B0F18, roughness: 0.22 });
    const emeraldMat = new THREE.MeshStandardMaterial({ color: 0x14C864, emissive: 0x065F32, roughness: 0.2 });
    const soleMat = new THREE.MeshStandardMaterial({ color: 0xCBD5E1, roughness: 0.7 });

    // --- UPRIGHT BODY RIG (Authentic SA1/SA2 Heroic Proportions!) ---
    const bodyRig = new THREE.Group();
    root.add(bodyRig);

    // 1. Slim Compact Torso + Smooth Oval Peach Belly (matches Pic 3!)
    const torso = new THREE.Mesh(new THREE.SphereGeometry(0.42, 18, 14), blueMat);
    torso.scale.set(0.84, 1.24, 0.78);
    torso.position.set(0, 1.66, 0);
    torso.castShadow = true;
    bodyRig.add(torso);

    const belly = new THREE.Mesh(new THREE.SphereGeometry(0.32, 14, 12), peachMat);
    belly.scale.set(0.76, 1.14, 0.42);
    belly.position.set(0, 1.64, 0.22);
    bodyRig.add(belly);

    // 2 Bold Sweeping Back Spines + Pointed Tail (matches Pic 3 side profile!)
    const backQuill1 = new THREE.Mesh(
        createThickQuill(
            [new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, 0.05, -0.45), new THREE.Vector3(0, -0.18, -0.95)],
            [0.24, 0.18, 0.01], 0.85, 10, 8
        ),
        blueMat
    );
    backQuill1.position.set(0, 1.9, -0.2);
    backQuill1.castShadow = true;
    bodyRig.add(backQuill1);

    const backQuill2 = new THREE.Mesh(
        createThickQuill(
            [new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, -0.02, -0.35), new THREE.Vector3(0, -0.15, -0.78)],
            [0.18, 0.13, 0.01], 0.85, 8, 8
        ),
        blueMat
    );
    backQuill2.position.set(0, 1.56, -0.22);
    bodyRig.add(backQuill2);

    const tail = new THREE.Mesh(
        createThickQuill(
            [new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, -0.04, -0.32), new THREE.Vector3(0, 0.04, -0.62)],
            [0.13, 0.09, 0.01], 0.9, 8, 8
        ),
        blueMat
    );
    tail.position.set(0, 1.28, -0.24);
    bodyRig.add(tail);

    // --- 2. ICONIC DREAMCAST SONIC HEAD & BIG THICK SWEEPING QUILLS ---
    const head = new THREE.Group();
    head.position.set(0, 2.66, 0.05);
    bodyRig.add(head);

    // Big sculpted Dreamcast cranium (radius 0.68 — bold heroic ratio like Pic 2 & Pic 3!)
    const cranium = new THREE.Mesh(new THREE.SphereGeometry(0.68, 24, 20), blueMat);
    cranium.scale.set(1.02, 0.98, 1.05);
    cranium.castShadow = true;
    head.add(cranium);

    // MASSIVE, THICK, FLOWING DREAMCAST QUILLS (exact Pic 3 side & front silhouette!)
    // 1) Giant Top Crown Quill — starts forward on crown and sweeps hugely up-back & down!
    const topQuill = new THREE.Mesh(
        createThickQuill(
            [
                new THREE.Vector3(0, 0.36, 0.12),
                new THREE.Vector3(0, 0.68, -0.58),
                new THREE.Vector3(0, 0.42, -1.35),
                new THREE.Vector3(0, -0.05, -1.85)
            ],
            [0.54, 0.5, 0.3, 0.01], 0.82
        ),
        blueMat
    );
    topQuill.castShadow = true;
    head.add(topQuill);

    // 2) Giant Middle Back Quill — sweeps grandly behind the head & arcs downward!
    const midQuill = new THREE.Mesh(
        createThickQuill(
            [
                new THREE.Vector3(0, 0.06, -0.08),
                new THREE.Vector3(0, 0.14, -0.82),
                new THREE.Vector3(0, -0.18, -1.52),
                new THREE.Vector3(0, -0.78, -1.86)
            ],
            [0.5, 0.44, 0.26, 0.01], 0.84
        ),
        blueMat
    );
    midQuill.castShadow = true;
    head.add(midQuill);

    // 3) Thick Lower Back Quill — sweeps gracefully down behind neck & shoulders!
    const lowQuill = new THREE.Mesh(
        createThickQuill(
            [
                new THREE.Vector3(0, -0.24, -0.12),
                new THREE.Vector3(0, -0.34, -0.76),
                new THREE.Vector3(0, -0.74, -1.26),
                new THREE.Vector3(0, -1.22, -1.42)
            ],
            [0.42, 0.34, 0.18, 0.01], 0.86
        ),
        blueMat
    );
    lowQuill.castShadow = true;
    head.add(lowQuill);

    // 4 & 5) Thick Upper Side Quills (left & right — creates Pic 3's wide front silhouette!)
    [-1, 1].forEach((s) => {
        const sideQ = new THREE.Mesh(
            createThickQuill(
                [
                    new THREE.Vector3(s * 0.34, 0.14, -0.04),
                    new THREE.Vector3(s * 0.74, 0.08, -0.56),
                    new THREE.Vector3(s * 0.88, -0.26, -1.16),
                    new THREE.Vector3(s * 0.78, -0.72, -1.42)
                ],
                [0.4, 0.34, 0.18, 0.01], 0.85
            ),
            blueMat
        );
        sideQ.castShadow = true;
        head.add(sideQ);

        // Lower cheek-back tuft curving neatly behind jaw (like Pic 3 front view!)
        const cheekQ = new THREE.Mesh(
            createThickQuill(
                [
                    new THREE.Vector3(s * 0.36, -0.22, -0.06),
                    new THREE.Vector3(s * 0.64, -0.36, -0.45),
                    new THREE.Vector3(s * 0.58, -0.78, -0.78)
                ],
                [0.28, 0.2, 0.01], 0.86, 10, 10
            ),
            blueMat
        );
        head.add(cheekQ);
    });

    // LARGE, PROMINENT DREAMCAST TRIANGULAR EARS (matches Pic 2 & Pic 3!)
    [-1, 1].forEach((s) => {
        const ear = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.68, 4), blueMat);
        ear.position.set(s * 0.44, 0.66, 0.08);
        ear.rotation.z = -s * 0.34;
        ear.rotation.y = -s * 0.22;
        ear.scale.set(0.95, 1.0, 0.6);
        ear.castShadow = true;
        head.add(ear);

        const inner = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.44, 4), peachMat);
        inner.position.set(s * 0.42, 0.62, 0.19);
        inner.rotation.copy(ear.rotation);
        inner.scale.set(0.9, 1.0, 0.48);
        head.add(inner);
    });

    // TALL, SLEEK DREAMCAST JOINED WHITE EYE MASK (large expressive SA1/SA2 eyes!)
    const eyeMask = new THREE.Mesh(new THREE.SphereGeometry(0.56, 22, 16), whiteMat);
    eyeMask.scale.set(0.98, 0.94, 0.48);
    eyeMask.position.set(0, 0.08, 0.44);
    head.add(eyeMask);

    // SEAMLESS SCULPTED FOREHEAD V-BROW (smoothly curved cobalt arch dipping between eyes — NO blocky floating bar!)
    const browBridge = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.42, 10), blueMat);
    browBridge.position.set(0, 0.24, 0.64);
    browBridge.rotation.set(0.32, 0, Math.PI); // Pointed V dipping cleanly between the eyes!
    browBridge.scale.set(1.15, 1.0, 0.55);
    head.add(browBridge);

    [-1, 1].forEach((s) => {
        const browArch = new THREE.Mesh(new THREE.SphereGeometry(0.26, 12, 10), blueMat);
        browArch.scale.set(1.35, 0.68, 0.85);
        browArch.position.set(s * 0.22, 0.44, 0.54);
        browArch.rotation.z = -s * 0.38;
        head.add(browArch);
    });

    // TALL VIVID EMERALD SA2 IRISES + BLACK PUPILS + WHITE GLINTS
    [-1, 1].forEach((s) => {
        const iris = new THREE.Mesh(new THREE.SphereGeometry(0.145, 14, 12), emeraldMat);
        iris.scale.set(0.7, 1.62, 0.28);
        iris.position.set(s * 0.17, 0.08, 0.69);
        iris.rotation.y = s * 0.22;
        head.add(iris);

        const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.088, 12, 10), blackMat);
        pupil.scale.set(0.66, 1.54, 0.26);
        pupil.position.set(s * 0.165, 0.08, 0.72);
        pupil.rotation.y = s * 0.22;
        head.add(pupil);

        const glint = new THREE.Mesh(new THREE.SphereGeometry(0.04, 8, 8), whiteMat);
        glint.position.set(s * 0.165 + 0.032, 0.18, 0.745);
        head.add(glint);
    });

    // SCULPTED DREAMCAST PEACH MUZZLE (wide smooth cheeks curving cleanly into nose bridge!)
    const muzzle = new THREE.Mesh(new THREE.SphereGeometry(0.46, 20, 14), peachMat);
    muzzle.scale.set(1.22, 0.56, 0.76);
    muzzle.position.set(0, -0.26, 0.48);
    head.add(muzzle);

    const noseBridge = new THREE.Mesh(new THREE.SphereGeometry(0.2, 12, 10), peachMat);
    noseBridge.scale.set(1.0, 0.72, 1.38);
    noseBridge.position.set(0, -0.15, 0.68);
    head.add(noseBridge);

    // Glossy tapered black Dreamcast nose!
    const nose = new THREE.Mesh(new THREE.SphereGeometry(0.095, 12, 10), blackMat);
    nose.scale.set(0.95, 0.72, 1.85);
    nose.position.set(0, -0.12, 0.92);
    head.add(nose);

    // Confident Sonic Adventure side smirk!
    const smirk = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.018, 6, 14, Math.PI * 0.65), blackMat);
    smirk.position.set(0.2, -0.29, 0.72);
    smirk.rotation.set(0.18, 0.58, Math.PI * 1.1);
    head.add(smirk);

    // --- 3. SLEEK ARMS & BIG DREAMCAST GLOVES ---
    function makeArm(side) {
        const piv = new THREE.Group();
        piv.position.set(side * 0.36, 1.98, 0);

        const shoulder = new THREE.Mesh(new THREE.SphereGeometry(0.15, 10, 10), blueMat);
        piv.add(shoulder);

        const upper = new THREE.Mesh(new THREE.CapsuleGeometry(0.075, 0.36, 6, 8), peachMat);
        upper.position.set(side * 0.1, -0.22, 0);
        upper.rotation.z = side * 0.2;
        piv.add(upper);

        const forearm = new THREE.Group();
        forearm.position.set(side * 0.16, -0.44, 0.02);
        forearm.rotation.x = -0.48;

        const lower = new THREE.Mesh(new THREE.CapsuleGeometry(0.072, 0.34, 6, 8), peachMat);
        lower.position.set(0, -0.18, 0);
        forearm.add(lower);

        const glove = createDreamcastGlove(side, whiteMat);
        glove.position.set(0, -0.4, 0.03);
        forearm.add(glove);

        piv.add(forearm);
        piv.userData.forearm = forearm;
        return piv;
    }
    const leftArm = makeArm(-1);
    const rightArm = makeArm(1);
    bodyRig.add(leftArm, rightArm);

    // --- 4. SLEEK LONG LEGS + BIG DREAMCAST SNEAKERS & PUFFY SOCKS ---
    function makeLeg(side) {
        const piv = new THREE.Group();
        piv.position.set(side * 0.21, 1.28, 0);

        const thigh = new THREE.Mesh(new THREE.CapsuleGeometry(0.09, 0.42, 6, 8), blueMat);
        thigh.position.set(0, -0.25, 0);
        piv.add(thigh);

        const shin = new THREE.Mesh(new THREE.CapsuleGeometry(0.082, 0.34, 6, 8), blueMat);
        shin.position.set(0, -0.58, -0.02);
        piv.add(shin);

        const shoe = createDreamcastSneaker(side, redMat, whiteMat, goldMat, soleMat);
        shoe.position.set(0, -1.28, 0);
        shoe.rotation.y = side * 0.14; // Confident outward Dreamcast stance!
        piv.add(shoe);
        return piv;
    }
    const leftLeg = makeLeg(-1);
    const rightLeg = makeLeg(1);
    bodyRig.add(leftLeg, rightLeg);

    // Iconic Sonic Figure-8 Red/White Sprint Sneaker Blur (at high speed!)
    const sprintBlur = new THREE.Group();
    sprintBlur.position.set(0, 0.56, 0.06);
    sprintBlur.visible = false;
    const blurMat = new THREE.MeshBasicMaterial({ color: 0xFF2E43, transparent: true, opacity: 0.74 });
    const blurWhiteMat = new THREE.MeshBasicMaterial({ color: 0xFFFFFF, transparent: true, opacity: 0.68 });
    [-0.22, 0.22].forEach((bx) => {
        const loop = new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.14, 8, 18), blurMat);
        loop.rotation.y = Math.PI / 2;
        loop.position.x = bx;
        const inner = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.07, 6, 16), blurWhiteMat);
        inner.rotation.y = Math.PI / 2;
        inner.position.x = bx;
        sprintBlur.add(loop, inner);
    });
    bodyRig.add(sprintBlur);

    // --- 5. GLOWING 3D SPINBALL ---
    const spinBall = new THREE.Group();
    spinBall.position.set(0, 1.15, 0);
    spinBall.visible = false;

    const ballCore = new THREE.Mesh(
        new THREE.SphereGeometry(0.96, 22, 18),
        new THREE.MeshStandardMaterial({
            color: 0x2266FF,
            emissive: 0x0C2E99,
            roughness: 0.25,
            metalness: 0.1
        })
    );
    ballCore.castShadow = true;
    spinBall.add(ballCore);

    const streakMat = new THREE.MeshBasicMaterial({ color: 0x7DD3FC, transparent: true, opacity: 0.88 });
    for (let i = 0; i < 3; i++) {
        const ring = new THREE.Mesh(new THREE.TorusGeometry(1.0, 0.065, 8, 24), streakMat);
        ring.rotation.y = (i / 3) * Math.PI;
        ring.rotation.x = i * 0.35;
        spinBall.add(ring);
    }
    const outerAura = new THREE.Mesh(
        new THREE.SphereGeometry(1.18, 16, 12),
        new THREE.MeshBasicMaterial({ color: 0x38BDF8, transparent: true, opacity: 0.26, side: THREE.BackSide })
    );
    spinBall.add(outerAura);
    root.add(spinBall);

    // Crisp ground contact shadow disc
    const shadowDisc = new THREE.Mesh(
        new THREE.CircleGeometry(1.15, 22),
        new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.34, depthWrite: false })
    );
    shadowDisc.rotation.x = -Math.PI / 2;

    return {
        root,
        bodyRig,
        head,
        leftArm,
        rightArm,
        leftLeg,
        rightLeg,
        spinBall,
        outerAura,
        shadowDisc,
        animate(dt, state, time) {
            const spd = state.horizSpeed;
            const showBall = state.rolling || state.spindash || state.homingActive || (!state.grounded && state.ballAir);

            bodyRig.visible = !showBall;
            spinBall.visible = showBall;

            if (showBall) {
                const spinRate = state.spindash ? 28 + state.spindashCharge * 5 : Math.max(15, spd * 0.65);
                spinBall.rotation.x += dt * spinRate;
                outerAura.scale.setScalar(state.homingActive ? 1.28 + Math.sin(time * 40) * 0.08 : 1.0);
                return;
            }

            const blazing = spd > 38;
            sprintBlur.visible = blazing;
            leftLeg.visible = !blazing;
            rightLeg.visible = !blazing;

            if (spd > 1.0) {
                const strideRate = Math.min(28, 7 + spd * 0.45);
                state.runPhase += dt * strideRate;
                const s = Math.sin(state.runPhase);
                const amp = Math.min(1.28, 0.45 + spd * 0.022);

                leftLeg.rotation.x = s * amp;
                rightLeg.rotation.x = -s * amp;
                if (blazing) sprintBlur.rotation.x += dt * 36;

                // Iconic Sonic Adventure Airplane-Arms Sprint above speed 26!
                if (spd > 26) {
                    leftArm.rotation.x = 1.24 + Math.sin(state.runPhase * 0.5) * 0.06;
                    rightArm.rotation.x = 1.24 - Math.sin(state.runPhase * 0.5) * 0.06;
                    leftArm.rotation.z = 0.34;
                    rightArm.rotation.z = -0.34;
                    leftArm.userData.forearm.rotation.x = -0.12;
                    rightArm.userData.forearm.rotation.x = -0.12;
                } else {
                    leftArm.rotation.x = -s * amp * 0.8;
                    rightArm.rotation.x = s * amp * 0.8;
                    leftArm.rotation.z = 0.14;
                    rightArm.rotation.z = -0.14;
                    leftArm.userData.forearm.rotation.x = -0.45;
                    rightArm.userData.forearm.rotation.x = -0.45;
                }

                bodyRig.rotation.x = Math.min(0.45, spd * 0.01);
                bodyRig.rotation.z = THREE.MathUtils.clamp(-state.turnRate * 0.24, -0.48, 0.48);
                bodyRig.position.y = Math.abs(Math.cos(state.runPhase)) * 0.12;
                head.rotation.x = -bodyRig.rotation.x * 0.7;
            } else {
                // Confident Sonic Adventure idle stance
                leftLeg.rotation.x *= 0.82;
                rightLeg.rotation.x *= 0.82;
                leftArm.rotation.x *= 0.82;
                rightArm.rotation.x *= 0.82;
                leftArm.rotation.z = 0.28;
                rightArm.rotation.z = -0.28;
                leftArm.userData.forearm.rotation.x = -0.52;
                rightArm.userData.forearm.rotation.x = -0.52;
                bodyRig.rotation.x *= 0.82;
                bodyRig.rotation.z *= 0.82;
                bodyRig.position.y = Math.sin(time * 3.0) * 0.035;
                head.rotation.y = Math.sin(time * 1.3) * 0.12;
                head.rotation.x = 0;
            }
        }
    };
}
