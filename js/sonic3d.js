import * as THREE from 'three';

// ============================================================================
// SONIC ADVENTURE 2–STYLE 3D SONIC MODEL
// Tall sleek Dreamcast proportions, curved tapered sweeping quills,
// confident angled brow + joined eye mask, sculpted muzzle & smirk,
// long athletic legs, iconic pointed red sneakers, & matte stylized shading!
// ============================================================================

// Builds a smooth, curved, tapered 3D Sonic quill along a 3D arc (zero stiff cones!)
function createCurvedQuill(length, baseRadius, droop, curveSide = 0, segs = 14, radSegs = 10) {
    const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, 0, 0),
        new THREE.Vector3(curveSide * 0.35, length * 0.14, -length * 0.36),
        new THREE.Vector3(curveSide * 0.75, -droop * 0.35, -length * 0.72),
        new THREE.Vector3(curveSide, -droop, -length)
    ]);

    const frames = curve.computeFrenetFrames(segs, false);
    const positions = [];
    const indices = [];

    for (let i = 0; i <= segs; i++) {
        const t = i / segs;
        const pt = curve.getPointAt(t);
        // Smooth sculpted teardrop taper: slightly swells right past base, then tapers cleanly to a sharp tip!
        const r = i === segs ? 0.004 : baseRadius * Math.pow(1 - t, 0.78) * (1 + Math.sin(t * Math.PI) * 0.18);
        const N = frames.normals[i];
        const B = frames.binormals[i];
        for (let j = 0; j <= radSegs; j++) {
            const ang = (j / radSegs) * Math.PI * 2;
            const cos = Math.cos(ang);
            const sin = Math.sin(ang);
            // Slightly flatten vertically for that sleek Sonic Adventure 2 blade-quill silhouette
            const vx = pt.x + r * (cos * N.x + sin * B.x * 0.88);
            const vy = pt.y + r * (cos * N.y + sin * B.y * 0.88);
            const vz = pt.z + r * (cos * N.z + sin * B.z * 0.88);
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

// Builds a sleek curved Sonic Adventure 2 pointed sneaker!
function createSA2Sneaker(side, redMat, whiteMat, goldMat, soleMat) {
    const shoe = new THREE.Group();

    // Sculpted elongated shoe body (sleek heel tapering to pointed toe!)
    const upperGeo = new THREE.SphereGeometry(0.24, 16, 12);
    const pos = upperGeo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
        let x = pos.getX(i);
        let y = pos.getY(i);
        let z = pos.getZ(i);
        // Stretch forward into a sleek pointed Sonic sneaker
        z = z > 0 ? z * 2.55 : z * 1.45;
        // Taper toe width and height cleanly
        if (z > 0.15) {
            const t = Math.min(1, (z - 0.15) / 0.55);
            x *= 1 - t * 0.42;
            y *= 1 - t * 0.35;
        }
        // Flatten bottom onto sole
        if (y < -0.1) y = -0.1;
        pos.setXYZ(i, x * 1.05, y * 0.92, z);
    }
    upperGeo.computeVertexNormals();
    const upper = new THREE.Mesh(upperGeo, redMat);
    upper.position.set(0, 0.16, 0.12);
    upper.castShadow = true;
    shoe.add(upper);

    // Thick sculpted rubber sole
    const soleGeo = new THREE.CylinderGeometry(0.21, 0.23, 0.09, 14);
    soleGeo.scale(1.02, 1, 2.05);
    const sole = new THREE.Mesh(soleGeo, soleMat);
    sole.position.set(0, 0.045, 0.14);
    shoe.add(sole);

    // Crisp white midfoot strap wrapping over the arch
    const strap = new THREE.Mesh(new THREE.BoxGeometry(0.49, 0.22, 0.18), whiteMat);
    strap.position.set(0, 0.19, 0.18);
    strap.rotation.x = 0.16;
    shoe.add(strap);

    // Outer gold buckle
    const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.12, 0.14), goldMat);
    buckle.position.set(side * 0.25, 0.17, 0.18);
    shoe.add(buckle);

    // Folded white SA2 sock cuff around the ankle!
    const sock = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.2, 0.22, 12), whiteMat);
    sock.position.set(0, 0.36, -0.05);
    sock.rotation.x = 0.08;
    shoe.add(sock);

    return shoe;
}

export function createSonicModel() {
    const root = new THREE.Group();

    // Matte/satin SA2 Dreamcast-inspired materials (NO glossy plastic glare!)
    const blueMat = new THREE.MeshStandardMaterial({ color: 0x1652E8, roughness: 0.66, metalness: 0.02 });
    const browBlueMat = new THREE.MeshStandardMaterial({ color: 0x1142C4, roughness: 0.68, metalness: 0.02 });
    const peachMat = new THREE.MeshStandardMaterial({ color: 0xFAD1A6, roughness: 0.72, metalness: 0.0 });
    const whiteMat = new THREE.MeshStandardMaterial({ color: 0xF8FAFC, roughness: 0.55, metalness: 0.0 });
    const redMat = new THREE.MeshStandardMaterial({ color: 0xE21D2B, roughness: 0.48, metalness: 0.06 });
    const goldMat = new THREE.MeshStandardMaterial({ color: 0xFACC15, metalness: 0.72, roughness: 0.25 });
    const blackMat = new THREE.MeshStandardMaterial({ color: 0x0B0F19, roughness: 0.3 });
    const emeraldMat = new THREE.MeshStandardMaterial({ color: 0x16C770, emissive: 0x044F2E, roughness: 0.22 });
    const soleMat = new THREE.MeshStandardMaterial({ color: 0xCBD5E1, roughness: 0.75 });

    // --- UPRIGHT BODY RIG (Tall, sleek SA2 height ~3.25 units!) ---
    const bodyRig = new THREE.Group();
    root.add(bodyRig);

    // 1. Slim Athletic SA2 Torso (compact & V-tapered)
    const torso = new THREE.Mesh(new THREE.SphereGeometry(0.39, 18, 14), blueMat);
    torso.scale.set(0.84, 1.24, 0.76);
    torso.position.set(0, 1.62, 0);
    torso.castShadow = true;
    bodyRig.add(torso);

    // Clean flush peach oval belly
    const belly = new THREE.Mesh(new THREE.SphereGeometry(0.3, 14, 12), peachMat);
    belly.scale.set(0.76, 1.12, 0.42);
    belly.position.set(0, 1.6, 0.21);
    bodyRig.add(belly);

    // Curved back spine quills + sleek pointed tail
    const backQuill1 = new THREE.Mesh(createCurvedQuill(0.92, 0.22, 0.32, 0, 10, 8), blueMat);
    backQuill1.position.set(0, 1.88, -0.22);
    backQuill1.rotation.x = -0.15;
    backQuill1.castShadow = true;
    bodyRig.add(backQuill1);

    const backQuill2 = new THREE.Mesh(createCurvedQuill(0.72, 0.17, 0.22, 0, 8, 8), blueMat);
    backQuill2.position.set(0, 1.56, -0.25);
    backQuill2.rotation.x = -0.3;
    bodyRig.add(backQuill2);

    const tail = new THREE.Mesh(createCurvedQuill(0.45, 0.11, -0.08, 0, 6, 8), blueMat);
    tail.position.set(0, 1.26, -0.24);
    tail.rotation.x = 0.2;
    bodyRig.add(tail);

    // --- 2. SCULPTED SA2 HEAD & CONFIDENT FACE ---
    const head = new THREE.Group();
    head.position.set(0, 2.52, 0.04);
    bodyRig.add(head);

    const cranium = new THREE.Mesh(new THREE.SphereGeometry(0.6, 24, 20), blueMat);
    cranium.scale.set(1.0, 0.96, 1.04);
    cranium.castShadow = true;
    head.add(cranium);

    // Iconic SA2 Curved Sweeping Quills (6 lush sweeping spines curving back & downward!)
    const quillConfigs = [
        // Top-center grand sweeping crown quill
        { pos: [0, 0.34, -0.16], rot: [0.18, 0, 0], len: 1.72, r: 0.37, droop: 0.72, side: 0 },
        // Mid-center sweeping quill
        { pos: [0, 0.02, -0.28], rot: [-0.08, 0, 0], len: 1.56, r: 0.33, droop: 0.68, side: 0 },
        // Lower-center neck quill
        { pos: [0, -0.26, -0.28], rot: [-0.26, 0, 0], len: 1.22, r: 0.26, droop: 0.45, side: 0 },
        // Upper-left & upper-right sweeping side quills
        { pos: [-0.36, 0.18, -0.14], rot: [0.06, 0.34, 0.16], len: 1.52, r: 0.3, droop: 0.62, side: -0.22 },
        { pos: [0.36, 0.18, -0.14], rot: [0.06, -0.34, -0.16], len: 1.52, r: 0.3, droop: 0.62, side: 0.22 },
        // Lower-left & lower-right cheek quills
        { pos: [-0.34, -0.14, -0.18], rot: [-0.15, 0.42, 0.22], len: 1.18, r: 0.24, droop: 0.44, side: -0.18 },
        { pos: [0.34, -0.14, -0.18], rot: [-0.15, -0.42, -0.22], len: 1.18, r: 0.24, droop: 0.44, side: 0.18 }
    ];
    for (const q of quillConfigs) {
        const mesh = new THREE.Mesh(createCurvedQuill(q.len, q.r, q.droop, q.side), blueMat);
        mesh.position.set(...q.pos);
        mesh.rotation.set(...q.rot);
        mesh.castShadow = true;
        head.add(mesh);
    }

    // Wide Sleek Pointed Hedgehog Ears
    [-0.36, 0.36].forEach((ex) => {
        const ear = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.48, 4), blueMat);
        ear.position.set(ex, 0.56, 0.04);
        ear.rotation.z = ex < 0 ? 0.32 : -0.32;
        ear.rotation.y = ex < 0 ? 0.28 : -0.28;
        ear.scale.set(0.95, 1.0, 0.65);
        head.add(ear);

        const inner = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.3, 4), peachMat);
        inner.position.set(ex * 0.96, 0.52, 0.12);
        inner.rotation.copy(ear.rotation);
        inner.scale.set(0.9, 1.0, 0.55);
        head.add(inner);
    });

    // Sleek Joined SA2 Eye Mask (sits cleanly beneath the sculpted cobalt brow with zero top gap!)
    const eyeMask = new THREE.Mesh(new THREE.SphereGeometry(0.44, 18, 14), whiteMat);
    eyeMask.scale.set(1.06, 0.78, 0.5);
    eyeMask.position.set(0, 0.01, 0.39);
    head.add(eyeMask);

    // Smooth Sculpted SA2 Forehead Brow Ridge (blends seamlessly into cranium!)
    [-1, 1].forEach((s) => {
        const brow = new THREE.Mesh(new THREE.CapsuleGeometry(0.085, 0.3, 6, 10), blueMat);
        brow.position.set(s * 0.17, 0.28, 0.5);
        brow.rotation.z = Math.PI * 0.5 - s * 0.22;
        brow.rotation.y = -s * 0.24;
        head.add(brow);
    });

    // Tall Expressive SA2 Emerald Irises + Black Pupils + Crisp Specular Glints
    [-0.16, 0.16].forEach((ex) => {
        const iris = new THREE.Mesh(new THREE.SphereGeometry(0.135, 12, 12), emeraldMat);
        iris.scale.set(0.76, 1.48, 0.32);
        iris.position.set(ex, 0.08, 0.61);
        iris.rotation.y = ex > 0 ? 0.22 : -0.22;
        head.add(iris);

        const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.082, 10, 10), blackMat);
        pupil.scale.set(0.72, 1.42, 0.3);
        pupil.position.set(ex * 0.96, 0.08, 0.64);
        pupil.rotation.y = ex > 0 ? 0.22 : -0.22;
        head.add(pupil);

        const glint = new THREE.Mesh(new THREE.SphereGeometry(0.036, 8, 8), whiteMat);
        glint.position.set(ex * 0.96 + 0.035, 0.16, 0.665);
        head.add(glint);
    });

    // Sculpted SA2 Peach Muzzle (sleek curved cheeks + tapered nose bridge, NOT a round lump!)
    const muzzle = new THREE.Mesh(new THREE.SphereGeometry(0.38, 18, 14), peachMat);
    muzzle.scale.set(1.26, 0.56, 0.72);
    muzzle.position.set(0, -0.22, 0.44);
    head.add(muzzle);

    const snoutTip = new THREE.Mesh(new THREE.ConeGeometry(0.15, 0.34, 12), peachMat);
    snoutTip.rotation.x = Math.PI * 0.46;
    snoutTip.position.set(0, -0.14, 0.66);
    head.add(snoutTip);

    // Sleek SA2 Black Teardrop Nose
    const nose = new THREE.Mesh(new THREE.SphereGeometry(0.095, 12, 10), blackMat);
    nose.scale.set(0.95, 0.72, 1.75);
    nose.position.set(0, -0.1, 0.84);
    head.add(nose);

    // Confident SA2 Side Smirk!
    const smirk = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.016, 6, 12, Math.PI * 0.6), blackMat);
    smirk.position.set(0.16, -0.26, 0.64);
    smirk.rotation.set(0.2, 0.55, Math.PI * 1.12);
    head.add(smirk);

    // --- 3. LONG SLEEK SA2 ARMS & BIG EXPRESSIVE WHITE GLOVES ---
    function makeArm(side) {
        const piv = new THREE.Group();
        piv.position.set(side * 0.34, 1.94, 0);

        const shoulder = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 10), blueMat);
        piv.add(shoulder);

        const upper = new THREE.Mesh(new THREE.CapsuleGeometry(0.072, 0.34, 6, 8), peachMat);
        upper.position.set(side * 0.11, -0.22, -0.02);
        upper.rotation.z = side * 0.24;
        piv.add(upper);

        const forearm = new THREE.Group();
        forearm.position.set(side * 0.18, -0.44, -0.01);
        forearm.rotation.x = -0.35;

        const lower = new THREE.Mesh(new THREE.CapsuleGeometry(0.068, 0.32, 6, 8), peachMat);
        lower.position.set(0, -0.18, 0);
        forearm.add(lower);

        const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.11, 0.16, 10), whiteMat);
        cuff.position.set(0, -0.34, 0.02);
        forearm.add(cuff);

        const glove = new THREE.Mesh(new THREE.SphereGeometry(0.21, 14, 12), whiteMat);
        glove.scale.set(0.95, 0.92, 1.22);
        glove.position.set(0, -0.5, 0.07);
        glove.castShadow = true;
        forearm.add(glove);

        piv.add(forearm);
        piv.userData.forearm = forearm;
        return piv;
    }
    const leftArm = makeArm(-1);
    const rightArm = makeArm(1);
    bodyRig.add(leftArm, rightArm);

    // --- 4. LONG ATHLETIC SA2 LEGS & POINTED RED SNEAKERS ---
    function makeLeg(side) {
        const piv = new THREE.Group();
        piv.position.set(side * 0.19, 1.24, 0);

        const thigh = new THREE.Mesh(new THREE.CapsuleGeometry(0.082, 0.44, 6, 8), blueMat);
        thigh.position.set(0, -0.26, 0);
        piv.add(thigh);

        const shin = new THREE.Mesh(new THREE.CapsuleGeometry(0.075, 0.4, 6, 8), blueMat);
        shin.position.set(0, -0.68, -0.02);
        piv.add(shin);

        const shoe = createSA2Sneaker(side, redMat, whiteMat, goldMat, soleMat);
        shoe.position.set(0, -1.24, 0);
        shoe.rotation.y = side * 0.1; // Natural heroic outward foot stance!
        piv.add(shoe);
        return piv;
    }
    const leftLeg = makeLeg(-1);
    const rightLeg = makeLeg(1);
    bodyRig.add(leftLeg, rightLeg);

    // Iconic Sonic Figure-8 Red/White Sprint Sneaker Blur (appears at high speed!)
    const sprintBlur = new THREE.Group();
    sprintBlur.position.set(0, 0.52, 0.05);
    sprintBlur.visible = false;
    const blurMat = new THREE.MeshBasicMaterial({ color: 0xFF3347, transparent: true, opacity: 0.72 });
    const blurWhiteMat = new THREE.MeshBasicMaterial({ color: 0xFFFFFF, transparent: true, opacity: 0.65 });
    [-0.2, 0.2].forEach((bx) => {
        const loop = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.12, 8, 18), blurMat);
        loop.rotation.y = Math.PI / 2;
        loop.position.x = bx;
        const inner = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.065, 6, 16), blurWhiteMat);
        inner.rotation.y = Math.PI / 2;
        inner.position.x = bx;
        sprintBlur.add(loop, inner);
    });
    bodyRig.add(sprintBlur);

    // --- 5. GLOWING 3D SPINBALL ---
    const spinBall = new THREE.Group();
    spinBall.position.set(0, 1.1, 0);
    spinBall.visible = false;

    const ballCore = new THREE.Mesh(
        new THREE.SphereGeometry(0.95, 22, 18),
        new THREE.MeshStandardMaterial({
            color: 0x1652E8,
            emissive: 0x0A2488,
            roughness: 0.25,
            metalness: 0.1
        })
    );
    ballCore.castShadow = true;
    spinBall.add(ballCore);

    const streakMat = new THREE.MeshBasicMaterial({ color: 0x7DD3FC, transparent: true, opacity: 0.88 });
    for (let i = 0; i < 3; i++) {
        const ring = new THREE.Mesh(new THREE.TorusGeometry(0.99, 0.065, 8, 24), streakMat);
        ring.rotation.y = (i / 3) * Math.PI;
        ring.rotation.x = i * 0.35;
        spinBall.add(ring);
    }
    const outerAura = new THREE.Mesh(
        new THREE.SphereGeometry(1.16, 16, 12),
        new THREE.MeshBasicMaterial({ color: 0x38BDF8, transparent: true, opacity: 0.26, side: THREE.BackSide })
    );
    spinBall.add(outerAura);
    root.add(spinBall);

    // Crisp ground contact shadow disc
    const shadowDisc = new THREE.Mesh(
        new THREE.CircleGeometry(1.05, 20),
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

                // Iconic SA2 Airplane-Arms Sprint above speed 26!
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
                    leftArm.rotation.z = 0.1;
                    rightArm.rotation.z = -0.1;
                    leftArm.userData.forearm.rotation.x = -0.45;
                    rightArm.userData.forearm.rotation.x = -0.45;
                }

                // Dynamic SA2 forward sprint lean & carving turn bank!
                bodyRig.rotation.x = Math.min(0.45, spd * 0.01);
                bodyRig.rotation.z = THREE.MathUtils.clamp(-state.turnRate * 0.24, -0.48, 0.48);
                bodyRig.position.y = Math.abs(Math.cos(state.runPhase)) * 0.12;
                head.rotation.x = -bodyRig.rotation.x * 0.7;
            } else {
                // Confident SA2 idle stance (slight cool sway, arms relaxed out slightly)
                leftLeg.rotation.x *= 0.82;
                rightLeg.rotation.x *= 0.82;
                leftArm.rotation.x *= 0.82;
                rightArm.rotation.x *= 0.82;
                leftArm.rotation.z = 0.26;
                rightArm.rotation.z = -0.26;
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
