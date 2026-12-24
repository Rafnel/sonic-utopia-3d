import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

// ============================================================================
// AUTHENTIC RIGGED 3D SONIC MODEL (GLTFLoader + THREE.AnimationMixer)
// Loads ./assets/sonic.glb with full skeletal animations:
//   Idle-loop, Jog-loop, Run-loop, Boost-loop, Spin-loop,
//   FallUp-loop, FallDown-loop, Hurt-loop, Skid-loop, Jet-loop
// ============================================================================

export function createSonicModel() {
    const root = new THREE.Group();

    // Container for the loaded rigged GLB model (leans/banks dynamically with speed & turns!)
    const modelWrap = new THREE.Group();
    root.add(modelWrap);

    let mixer = null;
    const actions = {};
    let currentAnim = null;
    let modelLoaded = false;

    function playAnim(name, timeScale = 1.0, fade = 0.14) {
        const next = actions[name];
        if (!next) return;
        next.timeScale = timeScale;
        if (currentAnim === next) return;
        next.reset().fadeIn(fade).play();
        if (currentAnim) currentAnim.fadeOut(fade);
        currentAnim = next;
    }

    const loader = new GLTFLoader();
    loader.load(
        './assets/sonic.glb',
        (gltf) => {
            const model = gltf.scene;

            // Normalize height to 3.15 world units and place feet flush at y = 0
            model.updateMatrixWorld(true);
            const box = new THREE.Box3().setFromObject(model);
            const size = new THREE.Vector3();
            box.getSize(size);
            const targetH = 3.15;
            const scale = size.y > 0.001 ? targetH / size.y : 1.0;
            model.scale.setScalar(scale);

            model.updateMatrixWorld(true);
            const scaledBox = new THREE.Box3().setFromObject(model);
            const center = new THREE.Vector3();
            scaledBox.getCenter(center);
            model.position.set(-center.x, -scaledBox.min.y, -center.z);

            // Ensure crisp shadows & vibrant sunlit material response
            model.traverse((obj) => {
                if (obj.isMesh) {
                    obj.castShadow = true;
                    obj.receiveShadow = true;
                    obj.frustumCulled = false;
                    const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
                    for (const m of mats) {
                        if (!m) continue;
                        if (typeof m.metalness === 'number' && m.metalness > 0.25) m.metalness = 0.15;
                        if (typeof m.roughness === 'number' && m.roughness < 0.35) m.roughness = 0.42;
                        m.needsUpdate = true;
                    }
                }
            });

            modelWrap.add(model);

            // Set up skeletal AnimationMixer with all embedded Sonic clips!
            if (gltf.animations && gltf.animations.length > 0) {
                mixer = new THREE.AnimationMixer(model);
                for (const clip of gltf.animations) {
                    const act = mixer.clipAction(clip);
                    act.setLoop(THREE.LoopRepeat);
                    actions[clip.name] = act;
                }
                playAnim('Idle-loop', 1.0, 0.01);
            }

            modelLoaded = true;
        },
        undefined,
        (err) => {
            console.error('Failed to load ./assets/sonic.glb:', err);
        }
    );

    // --- GLOWING 3D SPINBALL (Jump / Roll / Spin Dash / Homing Attack) ---
    const spinBall = new THREE.Group();
    spinBall.position.set(0, 1.15, 0);
    spinBall.visible = false;

    const ballCore = new THREE.Mesh(
        new THREE.SphereGeometry(0.96, 22, 18),
        new THREE.MeshStandardMaterial({
            color: 0x1D5BFF,
            emissive: 0x0A2488,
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

    // Soft ground contact shadow disc (complements directional shadow map)
    const shadowDisc = new THREE.Mesh(
        new THREE.CircleGeometry(1.12, 22),
        new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.22, depthWrite: false })
    );
    shadowDisc.rotation.x = -Math.PI / 2;

    return {
        root,
        modelWrap,
        spinBall,
        outerAura,
        shadowDisc,
        animate(dt, state, time) {
            const spd = state.horizSpeed;
            const showBall = state.rolling || state.spindash || state.homingActive || (!state.grounded && state.ballAir);

            modelWrap.visible = !showBall;
            spinBall.visible = showBall;

            if (showBall) {
                const spinRate = state.spindash ? 28 + state.spindashCharge * 5 : Math.max(15, spd * 0.65);
                spinBall.rotation.x += dt * spinRate;
                outerAura.scale.setScalar(state.homingActive ? 1.28 + Math.sin(time * 40) * 0.08 : 1.0);
                return;
            }

            if (modelLoaded && mixer) {
                if (state.hurtTimer > 0 && actions['Hurt-loop']) {
                    playAnim('Hurt-loop', 1.0, 0.08);
                } else if (!state.grounded) {
                    if (state.vel.y > 0 && actions['FallUp-loop']) {
                        playAnim('FallUp-loop', 1.1, 0.1);
                    } else if (actions['FallDown-loop']) {
                        playAnim('FallDown-loop', 1.1, 0.1);
                    }
                } else if (spd > 31 && actions['Boost-loop']) {
                    playAnim('Boost-loop', 1.15 + (spd - 31) * 0.022, 0.12);
                } else if (spd > 14 && actions['Run-loop']) {
                    playAnim('Run-loop', 0.95 + (spd - 14) * 0.032, 0.12);
                } else if (spd > 1.2 && actions['Jog-loop']) {
                    playAnim('Jog-loop', 0.85 + spd * 0.06, 0.14);
                } else {
                    playAnim('Idle-loop', 1.0, 0.18);
                }
                mixer.update(dt);
            }

            // Dynamic forward lean & turn banking on the rigged 3D model!
            if (spd > 1.5 && state.grounded) {
                modelWrap.rotation.z = THREE.MathUtils.lerp(
                    modelWrap.rotation.z,
                    THREE.MathUtils.clamp(-state.turnRate * 0.18, -0.38, 0.38),
                    Math.min(1, dt * 10)
                );
            } else {
                modelWrap.rotation.z = THREE.MathUtils.lerp(modelWrap.rotation.z, 0, Math.min(1, dt * 10));
            }
        }
    };
}
