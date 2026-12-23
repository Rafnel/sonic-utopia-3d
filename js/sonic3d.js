import * as THREE from 'three';

// ============================================================================
// HIGH-CRAFT 3D SONIC MODEL (SONIC UTOPIA / ADVENTURE PROPORTIONS)
// Rounded shoulders, articulated elbows, dramatic sweeping 6-quill silhouette,
// figure-8 sprint sneaker blur, dynamic leaning/banking, and glowing spinball!
// ============================================================================

export function createSonicModel() {
    const root = new THREE.Group();

    const blueMat = new THREE.MeshStandardMaterial({ color: 0x1D5BFF, roughness: 0.3, metalness: 0.06 });
    const peachMat = new THREE.MeshStandardMaterial({ color: 0xFFCCA0, roughness: 0.48 });
    const whiteMat = new THREE.MeshStandardMaterial({ color: 0xFFFFFF, roughness: 0.28 });
    const redMat = new THREE.MeshStandardMaterial({ color: 0xE61E2A, roughness: 0.28, metalness: 0.08 });
    const goldMat = new THREE.MeshStandardMaterial({ color: 0xFACC15, metalness: 0.7, roughness: 0.22 });
    const blackMat = new THREE.MeshStandardMaterial({ color: 0x0B0F1A, roughness: 0.18 });
    const emeraldMat = new THREE.MeshStandardMaterial({ color: 0x10B981, emissive: 0x055C40, roughness: 0.18 });
    const soleMat = new THREE.MeshStandardMaterial({ color: 0x94A3B8, roughness: 0.65 });

    // --- UPRIGHT BODY RIG ---
    const bodyRig = new THREE.Group();
    root.add(bodyRig);

    // Sleek athletic torso + peach belly
    const torso = new THREE.Mesh(new THREE.SphereGeometry(0.5, 18, 14), blueMat);
    torso.scale.set(0.84, 1.15, 0.8);
    torso.position.set(0, 1.12, 0);
    torso.castShadow = true;
    bodyRig.add(torso);

    const belly = new THREE.Mesh(new THREE.SphereGeometry(0.4, 14, 12), peachMat);
    belly.scale.set(0.8, 1.04, 0.56);
    belly.position.set(0, 1.1, 0.23);
    bodyRig.add(belly);

    // Sleek swept back-spine quills & tail
    const backQuill = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.88, 12), blueMat);
    backQuill.rotation.x = -Math.PI * 0.66;
    backQuill.position.set(0, 1.24, -0.5);
    backQuill.castShadow = true;
    bodyRig.add(backQuill);

    const tail = new THREE.Mesh(new THREE.ConeGeometry(0.15, 0.52, 8), blueMat);
    tail.rotation.x = -Math.PI * 0.72;
    tail.position.set(0, 0.82, -0.44);
    bodyRig.add(tail);

    // --- HEAD GROUP (Classic Utopia Sweeping Quills!) ---
    const head = new THREE.Group();
    head.position.set(0, 2.04, 0.06);
    bodyRig.add(head);

    const cranium = new THREE.Mesh(new THREE.SphereGeometry(0.7, 22, 18), blueMat);
    cranium.castShadow = true;
    head.add(cranium);

    // Dramatic, long, sweeping 6-quill Classic/Adventure Sonic hairstyle!
    const quillSpecs = [
        // Top-center long sweeping crown quill
        { pos: [0, 0.26, -0.82], rot: [-1.18, 0, 0], r: 0.42, h: 1.65 },
        // Mid-center long sweeping quill
        { pos: [0, -0.1, -0.88], rot: [-1.46, 0, 0], r: 0.38, h: 1.55 },
        // Lower-center sweeping quill
        { pos: [0, -0.44, -0.74], rot: [-1.74, 0, 0], r: 0.3, h: 1.18 },
        // Left & right sweeping side-upper quills
        { pos: [-0.46, 0.1, -0.68], rot: [-1.28, 0.34, 0.24], r: 0.34, h: 1.42 },
        { pos: [0.46, 0.1, -0.68], rot: [-1.28, -0.34, -0.24], r: 0.34, h: 1.42 },
        // Left & right lower cheek-back quills
        { pos: [-0.42, -0.24, -0.56], rot: [-1.52, 0.42, 0.32], r: 0.26, h: 1.05 },
        { pos: [0.42, -0.24, -0.56], rot: [-1.52, -0.42, -0.32], r: 0.26, h: 1.05 }
    ];
    for (const q of quillSpecs) {
        const qm = new THREE.Mesh(new THREE.ConeGeometry(q.r, q.h, 14), blueMat);
        qm.position.set(...q.pos);
        qm.rotation.set(...q.rot);
        qm.castShadow = true;
        head.add(qm);
    }

    // Sculpted Hedgehog Ears
    [-0.4, 0.4].forEach((ex) => {
        const ear = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.48, 4), blueMat);
        ear.position.set(ex, 0.62, -0.02);
        ear.rotation.z = ex < 0 ? 0.32 : -0.32;
        ear.rotation.y = ex < 0 ? 0.22 : -0.22;
        head.add(ear);
        const inner = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.28, 4), peachMat);
        inner.position.set(ex * 0.98, 0.59, 0.06);
        inner.rotation.copy(ear.rotation);
        head.add(inner);
    });

    // Sculpted Peach Muzzle + Cheeks + Glossy Black Nose
    const muzzle = new THREE.Mesh(new THREE.SphereGeometry(0.43, 16, 12), peachMat);
    muzzle.scale.set(1.22, 0.7, 0.78);
    muzzle.position.set(0, -0.18, 0.5);
    head.add(muzzle);

    const nose = new THREE.Mesh(new THREE.SphereGeometry(0.12, 10, 8), blackMat);
    nose.scale.set(1, 0.78, 1.5);
    nose.position.set(0, -0.04, 0.86);
    head.add(nose);

    // Iconic Joined Sonic Eyes + Emerald Irises + Specular Glints
    [-0.18, 0.18].forEach((ex) => {
        const whiteEye = new THREE.Mesh(new THREE.SphereGeometry(0.25, 14, 12), whiteMat);
        whiteEye.scale.set(0.95, 1.28, 0.65);
        whiteEye.position.set(ex, 0.14, 0.55);
        head.add(whiteEye);

        const iris = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 10), emeraldMat);
        iris.scale.set(0.85, 1.32, 0.5);
        iris.position.set(ex * 0.88, 0.13, 0.69);
        head.add(iris);

        const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.065, 8, 8), blackMat);
        pupil.scale.set(0.8, 1.25, 0.5);
        pupil.position.set(ex * 0.86, 0.13, 0.73);
        head.add(pupil);

        const glint = new THREE.Mesh(new THREE.SphereGeometry(0.032, 6, 6), whiteMat);
        glint.position.set(ex * 0.86 + 0.03, 0.2, 0.76);
        head.add(glint);
    });

    // --- ORGANIC ARTICULATED ARMS (Rounded Shoulder Sockets + Natural Elbow Bend!) ---
    function makeArm(side) {
        const piv = new THREE.Group();
        piv.position.set(side * 0.36, 1.4, 0);

        // Rounded cobalt shoulder socket blending seamlessly into torso
        const shoulder = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 10), blueMat);
        piv.add(shoulder);

        const upper = new THREE.Mesh(new THREE.CapsuleGeometry(0.095, 0.28, 6, 8), peachMat);
        upper.position.set(side * 0.13, -0.2, 0.02);
        upper.rotation.z = side * 0.36;
        piv.add(upper);

        const forearm = new THREE.Group();
        forearm.position.set(side * 0.22, -0.38, 0.06);
        forearm.rotation.x = -0.38; // Natural athletic forward elbow bend!

        const lower = new THREE.Mesh(new THREE.CapsuleGeometry(0.09, 0.24, 6, 8), peachMat);
        lower.position.set(0, -0.14, 0);
        forearm.add(lower);

        const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.14, 0.16, 10), whiteMat);
        cuff.position.set(0, -0.28, 0.02);
        forearm.add(cuff);

        const glove = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 10), whiteMat);
        glove.scale.set(1.02, 0.96, 1.15);
        glove.position.set(0, -0.44, 0.05);
        glove.castShadow = true;
        forearm.add(glove);

        piv.add(forearm);
        piv.userData.forearm = forearm;
        return piv;
    }
    const leftArm = makeArm(-1);
    const rightArm = makeArm(1);
    bodyRig.add(leftArm, rightArm);

    // --- ATHLETIC LEGS & ICONIC RED/WHITE SNEAKERS ---
    function makeLeg(side) {
        const piv = new THREE.Group();
        piv.position.set(side * 0.22, 0.68, 0);

        const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.095, 0.38, 6, 8), blueMat);
        leg.position.set(0, -0.24, 0);
        piv.add(leg);

        const sock = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.14, 0.16, 10), whiteMat);
        sock.position.set(0, -0.48, 0);
        piv.add(sock);

        const shoe = new THREE.Group();
        shoe.position.set(0, -0.6, 0.15);
        const shoeBody = new THREE.Mesh(new THREE.SphereGeometry(0.24, 14, 10), redMat);
        shoeBody.scale.set(0.95, 0.72, 1.8);
        shoeBody.castShadow = true;
        shoe.add(shoeBody);

        const strap = new THREE.Mesh(new THREE.BoxGeometry(0.47, 0.18, 0.16), whiteMat);
        strap.position.set(0, 0.02, 0.05);
        shoe.add(strap);

        const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, 0.1), goldMat);
        buckle.position.set(side * 0.22, 0.02, 0.05);
        shoe.add(buckle);

        const sole = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.08, 0.76), soleMat);
        sole.position.set(0, -0.14, 0);
        shoe.add(sole);

        piv.add(shoe);
        return piv;
    }
    const leftLeg = makeLeg(-1);
    const rightLeg = makeLeg(1);
    bodyRig.add(leftLeg, rightLeg);

    // Iconic Sonic Figure-8 Red/White Sprint Sneaker Blur (appears above 46 speed!)
    const sprintBlur = new THREE.Group();
    sprintBlur.position.set(0, 0.42, 0.05);
    sprintBlur.visible = false;
    const blurMat = new THREE.MeshBasicMaterial({ color: 0xFF3B4E, transparent: true, opacity: 0.72 });
    const blurWhiteMat = new THREE.MeshBasicMaterial({ color: 0xFFFFFF, transparent: true, opacity: 0.65 });
    [-0.22, 0.22].forEach((bx) => {
        const loop = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.13, 8, 18), blurMat);
        loop.rotation.y = Math.PI / 2;
        loop.position.x = bx;
        const inner = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.07, 6, 16), blurWhiteMat);
        inner.rotation.y = Math.PI / 2;
        inner.position.x = bx;
        sprintBlur.add(loop, inner);
    });
    bodyRig.add(sprintBlur);

    // --- GLOWING 3D SPINBALL ---
    const spinBall = new THREE.Group();
    spinBall.position.set(0, 1.0, 0);
    spinBall.visible = false;

    const ballCore = new THREE.Mesh(
        new THREE.SphereGeometry(0.98, 22, 18),
        new THREE.MeshStandardMaterial({
            color: 0x1D5BFF,
            emissive: 0x0A2488,
            roughness: 0.2,
            metalness: 0.15
        })
    );
    ballCore.castShadow = true;
    spinBall.add(ballCore);

    const streakMat = new THREE.MeshBasicMaterial({ color: 0x7DD3FC, transparent: true, opacity: 0.88 });
    for (let i = 0; i < 3; i++) {
        const ring = new THREE.Mesh(new THREE.TorusGeometry(1.02, 0.07, 8, 24), streakMat);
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

    // Ground contact shadow disc
    const shadowDisc = new THREE.Mesh(
        new THREE.CircleGeometry(1.05, 18),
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
                const spinRate = state.spindash ? 28 + state.spindashCharge * 5 : Math.max(14, spd * 0.55);
                spinBall.rotation.x += dt * spinRate;
                outerAura.scale.setScalar(state.homingActive ? 1.26 + Math.sin(time * 40) * 0.08 : 1.0);
                return;
            }

            const blazing = spd > 46;
            sprintBlur.visible = blazing;
            leftLeg.visible = !blazing;
            rightLeg.visible = !blazing;

            if (spd > 1.2) {
                const strideRate = Math.min(30, 8 + spd * 0.38);
                state.runPhase += dt * strideRate;
                const s = Math.sin(state.runPhase);
                const amp = Math.min(1.36, 0.48 + spd * 0.017);

                leftLeg.rotation.x = s * amp;
                rightLeg.rotation.x = -s * amp;
                if (blazing) sprintBlur.rotation.x += dt * 36;

                // Iconic Sonic Utopia Airplane-Arms Sprint above speed 32!
                if (spd > 32) {
                    leftArm.rotation.x = 1.22 + Math.sin(state.runPhase * 0.5) * 0.07;
                    rightArm.rotation.x = 1.22 - Math.sin(state.runPhase * 0.5) * 0.07;
                    leftArm.rotation.z = 0.42;
                    rightArm.rotation.z = -0.42;
                    leftArm.userData.forearm.rotation.x = -0.1;
                    rightArm.userData.forearm.rotation.x = -0.1;
                } else {
                    leftArm.rotation.x = -s * amp * 0.78;
                    rightArm.rotation.x = s * amp * 0.78;
                    leftArm.rotation.z = 0.08;
                    rightArm.rotation.z = -0.08;
                    leftArm.userData.forearm.rotation.x = -0.45;
                    rightArm.userData.forearm.rotation.x = -0.45;
                }

                // Dynamic forward sprint lean & sharp turn banking!
                bodyRig.rotation.x = Math.min(0.46, spd * 0.0072);
                bodyRig.rotation.z = THREE.MathUtils.clamp(-state.turnRate * 0.26, -0.5, 0.5);
                bodyRig.position.y = Math.abs(Math.cos(state.runPhase)) * 0.14;
                head.rotation.x = -bodyRig.rotation.x * 0.65;
            } else {
                leftLeg.rotation.x *= 0.82;
                rightLeg.rotation.x *= 0.82;
                leftArm.rotation.x *= 0.82;
                rightArm.rotation.x *= 0.82;
                leftArm.rotation.z = 0.06;
                rightArm.rotation.z = -0.06;
                leftArm.userData.forearm.rotation.x = -0.38;
                rightArm.userData.forearm.rotation.x = -0.38;
                bodyRig.rotation.x *= 0.82;
                bodyRig.rotation.z *= 0.82;
                bodyRig.position.y = Math.sin(time * 3.2) * 0.04;
                head.rotation.y = Math.sin(time * 1.4) * 0.14;
                head.rotation.x = 0;
            }
        }
    };
}
