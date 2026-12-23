import * as THREE from 'three';

// ============================================================================
// HIGH-CRAFT 3D SONIC MODEL + SONIC UTOPIA MOMENTUM PHYSICS
// ============================================================================

export function createSonicModel() {
    const root = new THREE.Group();

    const blueMat = new THREE.MeshStandardMaterial({ color: 0x1D5BFF, roughness: 0.34, metalness: 0.08 });
    const darkBlueMat = new THREE.MeshStandardMaterial({ color: 0x1038B8, roughness: 0.42 });
    const peachMat = new THREE.MeshStandardMaterial({ color: 0xFFCCA0, roughness: 0.52 });
    const whiteMat = new THREE.MeshStandardMaterial({ color: 0xFFFFFF, roughness: 0.3 });
    const redMat = new THREE.MeshStandardMaterial({ color: 0xE11D2E, roughness: 0.32, metalness: 0.08 });
    const goldMat = new THREE.MeshStandardMaterial({ color: 0xFACC15, metalness: 0.65, roughness: 0.25 });
    const blackMat = new THREE.MeshStandardMaterial({ color: 0x0B0F1A, roughness: 0.2 });
    const emeraldMat = new THREE.MeshStandardMaterial({ color: 0x10B981, emissive: 0x044E36, roughness: 0.2 });
    const soleMat = new THREE.MeshStandardMaterial({ color: 0x94A3B8, roughness: 0.7 });

    // --- UPRIGHT BODY RIG ---
    const bodyRig = new THREE.Group();
    root.add(bodyRig);

    // Torso (slightly tapered sporty oval + peach belly)
    const torso = new THREE.Mesh(new THREE.SphereGeometry(0.54, 16, 14), blueMat);
    torso.scale.set(0.88, 1.12, 0.84);
    torso.position.set(0, 1.05, 0);
    torso.castShadow = true;
    bodyRig.add(torso);

    const belly = new THREE.Mesh(new THREE.SphereGeometry(0.42, 14, 12), peachMat);
    belly.scale.set(0.84, 1.02, 0.62);
    belly.position.set(0, 1.03, 0.24);
    bodyRig.add(belly);

    // Back spine quills (2 sleek blue spikes on upper & lower back)
    const backQuill1 = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.75, 10), blueMat);
    backQuill1.rotation.x = -Math.PI * 0.65;
    backQuill1.position.set(0, 1.22, -0.5);
    bodyRig.add(backQuill1);

    const backQuill2 = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.55, 8), blueMat);
    backQuill2.rotation.x = -Math.PI * 0.75;
    backQuill2.position.set(0, 0.82, -0.45);
    bodyRig.add(backQuill2);

    // --- HEAD GROUP ---
    const head = new THREE.Group();
    head.position.set(0, 1.98, 0.06);
    bodyRig.add(head);

    const cranium = new THREE.Mesh(new THREE.SphereGeometry(0.68, 20, 16), blueMat);
    cranium.castShadow = true;
    head.add(cranium);

    // Iconic 6 swept-back Sonic quills!
    const quillSpecs = [
        { pos: [0, 0.28, -0.68], rot: [-1.15, 0, 0], r: 0.34, h: 1.22 },
        { pos: [0, -0.06, -0.74], rot: [-1.45, 0, 0], r: 0.31, h: 1.15 },
        { pos: [0, -0.36, -0.64], rot: [-1.72, 0, 0], r: 0.26, h: 0.92 },
        { pos: [-0.46, 0.06, -0.52], rot: [-1.32, 0.35, 0.28], r: 0.27, h: 1.02 },
        { pos: [0.46, 0.06, -0.52], rot: [-1.32, -0.35, -0.28], r: 0.27, h: 1.02 }
    ];
    for (const q of quillSpecs) {
        const qm = new THREE.Mesh(new THREE.ConeGeometry(q.r, q.h, 12), blueMat);
        qm.position.set(...q.pos);
        qm.rotation.set(...q.rot);
        qm.castShadow = true;
        head.add(qm);
    }

    // Pointed Hedgehog Ears
    [-0.4, 0.4].forEach((ex) => {
        const ear = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.44, 4), blueMat);
        ear.position.set(ex, 0.62, -0.02);
        ear.rotation.z = ex < 0 ? 0.35 : -0.35;
        ear.rotation.y = ex < 0 ? 0.2 : -0.2;
        head.add(ear);
        const inner = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.26, 4), peachMat);
        inner.position.set(ex * 0.98, 0.59, 0.06);
        inner.rotation.copy(ear.rotation);
        head.add(inner);
    });

    // Sculpted Peach Muzzle + Cheeks + Nose
    const muzzle = new THREE.Mesh(new THREE.SphereGeometry(0.42, 16, 12), peachMat);
    muzzle.scale.set(1.22, 0.72, 0.78);
    muzzle.position.set(0, -0.18, 0.48);
    head.add(muzzle);

    const nose = new THREE.Mesh(new THREE.SphereGeometry(0.12, 10, 8), blackMat);
    nose.scale.set(1, 0.8, 1.45);
    nose.position.set(0, -0.04, 0.84);
    head.add(nose);

    // Iconic Joined Sonic Eyes + Emerald Irises + Specular Glints
    [-0.18, 0.18].forEach((ex) => {
        const whiteEye = new THREE.Mesh(new THREE.SphereGeometry(0.24, 14, 12), whiteMat);
        whiteEye.scale.set(0.95, 1.28, 0.65);
        whiteEye.position.set(ex, 0.14, 0.54);
        head.add(whiteEye);

        const iris = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 10), emeraldMat);
        iris.scale.set(0.85, 1.32, 0.5);
        iris.position.set(ex * 0.88, 0.13, 0.68);
        head.add(iris);

        const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.065, 8, 8), blackMat);
        pupil.scale.set(0.8, 1.25, 0.5);
        pupil.position.set(ex * 0.86, 0.13, 0.72);
        head.add(pupil);

        const glint = new THREE.Mesh(new THREE.SphereGeometry(0.032, 6, 6), whiteMat);
        glint.position.set(ex * 0.86 + 0.03, 0.2, 0.75);
        head.add(glint);
    });

    // --- ARMS & WHITE GLOVES ---
    function makeArm(side) {
        const piv = new THREE.Group();
        piv.position.set(side * 0.48, 1.32, 0);
        const upper = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.1, 0.58, 8), peachMat);
        upper.position.set(side * 0.14, -0.25, 0);
        upper.rotation.z = side * 0.35;
        piv.add(upper);

        const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.15, 0.16, 10), whiteMat);
        cuff.position.set(side * 0.26, -0.52, 0.04);
        cuff.rotation.z = side * 0.35;
        piv.add(cuff);

        const glove = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 10), whiteMat);
        glove.scale.set(1.05, 0.95, 1.15);
        glove.position.set(side * 0.32, -0.68, 0.08);
        glove.castShadow = true;
        piv.add(glove);
        return piv;
    }
    const leftArm = makeArm(-1);
    const rightArm = makeArm(1);
    bodyRig.add(leftArm, rightArm);

    // --- LEGS & ICONIC RED/WHITE SNEAKERS ---
    function makeLeg(side) {
        const piv = new THREE.Group();
        piv.position.set(side * 0.24, 0.62, 0);

        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.1, 0.46, 8), blueMat);
        leg.position.set(0, -0.22, 0);
        piv.add(leg);

        const sock = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.14, 0.16, 10), whiteMat);
        sock.position.set(0, -0.44, 0);
        piv.add(sock);

        // Iconic Red Sneaker with crisp white strap & gold buckle!
        const shoe = new THREE.Group();
        shoe.position.set(0, -0.56, 0.14);
        const shoeBody = new THREE.Mesh(new THREE.SphereGeometry(0.24, 12, 10), redMat);
        shoeBody.scale.set(0.95, 0.72, 1.75);
        shoeBody.castShadow = true;
        shoe.add(shoeBody);

        const strap = new THREE.Mesh(new THREE.BoxGeometry(0.47, 0.18, 0.16), whiteMat);
        strap.position.set(0, 0.02, 0.05);
        shoe.add(strap);

        const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, 0.1), goldMat);
        buckle.position.set(side * 0.22, 0.02, 0.05);
        shoe.add(buckle);

        const sole = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.08, 0.74), soleMat);
        sole.position.set(0, -0.14, 0);
        shoe.add(sole);

        piv.add(shoe);
        return piv;
    }
    const leftLeg = makeLeg(-1);
    const rightLeg = makeLeg(1);
    bodyRig.add(leftLeg, rightLeg);

    // --- GLOWING 3D SPINBALL (Jump / Roll / Spin Dash / Homing Attack) ---
    const spinBall = new THREE.Group();
    spinBall.position.set(0, 1.0, 0);
    spinBall.visible = false;

    const ballCore = new THREE.Mesh(
        new THREE.SphereGeometry(0.98, 20, 16),
        new THREE.MeshStandardMaterial({
            color: 0x1D5BFF,
            emissive: 0x0A2488,
            roughness: 0.2,
            metalness: 0.15
        })
    );
    ballCore.castShadow = true;
    spinBall.add(ballCore);

    // Bright cyan speed streaks wrapped around the spinball!
    const streakMat = new THREE.MeshBasicMaterial({ color: 0x7DD3FC, transparent: true, opacity: 0.85 });
    for (let i = 0; i < 3; i++) {
        const ring = new THREE.Mesh(new THREE.TorusGeometry(1.02, 0.07, 8, 24), streakMat);
        ring.rotation.y = (i / 3) * Math.PI;
        ring.rotation.x = i * 0.35;
        spinBall.add(ring);
    }
    const outerAura = new THREE.Mesh(
        new THREE.SphereGeometry(1.18, 16, 12),
        new THREE.MeshBasicMaterial({ color: 0x38BDF8, transparent: true, opacity: 0.24, side: THREE.BackSide })
    );
    spinBall.add(outerAura);
    root.add(spinBall);

    // Ground contact shadow disc (helps depth perception hugely when jumping high!)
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
                outerAura.scale.setScalar(state.homingActive ? 1.24 + Math.sin(time * 40) * 0.08 : 1.0);
                return;
            }

            if (spd > 1.2) {
                const strideRate = Math.min(28, 7 + spd * 0.36);
                state.runPhase += dt * strideRate;
                const s = Math.sin(state.runPhase);
                const amp = Math.min(1.32, 0.45 + spd * 0.016);

                leftLeg.rotation.x = s * amp;
                rightLeg.rotation.x = -s * amp;

                // Iconic Sonic Utopia Airplane-Arms Sprint above speed 34!
                if (spd > 34) {
                    leftArm.rotation.x = 1.18 + Math.sin(state.runPhase * 0.5) * 0.08;
                    rightArm.rotation.x = 1.18 - Math.sin(state.runPhase * 0.5) * 0.08;
                    leftArm.rotation.z = 0.52;
                    rightArm.rotation.z = -0.52;
                } else {
                    leftArm.rotation.x = -s * amp * 0.78;
                    rightArm.rotation.x = s * amp * 0.78;
                    leftArm.rotation.z = 0.15;
                    rightArm.rotation.z = -0.15;
                }

                // Dynamic forward lean & turn banking!
                bodyRig.rotation.x = Math.min(0.42, spd * 0.0065);
                bodyRig.rotation.z = THREE.MathUtils.clamp(-state.turnRate * 0.22, -0.45, 0.45);
                bodyRig.position.y = Math.abs(Math.cos(state.runPhase)) * 0.14;
                head.rotation.x = -bodyRig.rotation.x * 0.6;
            } else {
                // Relaxed breathing idle
                leftLeg.rotation.x *= 0.82;
                rightLeg.rotation.x *= 0.82;
                leftArm.rotation.x *= 0.82;
                rightArm.rotation.x *= 0.82;
                leftArm.rotation.z = 0.12;
                rightArm.rotation.z = -0.12;
                bodyRig.rotation.x *= 0.82;
                bodyRig.rotation.z *= 0.82;
                bodyRig.position.y = Math.sin(time * 3.2) * 0.04;
                head.rotation.y = Math.sin(time * 1.4) * 0.14;
                head.rotation.x = 0;
            }
        }
    };
}
