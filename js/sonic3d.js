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

    // --- SONIC FRONTIERS / HEROES GLOWING 3D SPINBALL ---
    // Motion-blurred cobalt quill core + smooth volumetric additive blue Fresnel aura!
    const spinBall = new THREE.Group();
    spinBall.position.set(0, 1.08, 0);
    spinBall.visible = false;

    const coreUniforms = {
        uTime: { value: 0 },
        uBoost: { value: 0 }
    };
    const coreMat = new THREE.ShaderMaterial({
        uniforms: coreUniforms,
        vertexShader: `
            varying vec3 vNormal;
            varying vec3 vViewPos;
            varying vec3 vLocalPos;
            void main() {
                vLocalPos = position;
                vNormal = normalize(normalMatrix * normal);
                vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
                vViewPos = -mvPos.xyz;
                gl_Position = projectionMatrix * mvPos;
            }
        `,
        fragmentShader: `
            uniform float uTime;
            uniform float uBoost;
            varying vec3 vNormal;
            varying vec3 vViewPos;
            varying vec3 vLocalPos;
            void main() {
                vec3 N = normalize(vNormal);
                vec3 V = normalize(vViewPos);
                float fresnel = pow(1.0 - max(dot(N, V), 0.0), 2.2);

                // Fast radial motion-blur bands around the X spin axis (spinning Sonic quills!)
                float ang = atan(vLocalPos.y, vLocalPos.z);
                float band1 = sin(ang * 5.0 - uTime * 28.0) * 0.5 + 0.5;
                float band2 = sin(ang * 10.0 + vLocalPos.x * 5.5 - uTime * 42.0) * 0.5 + 0.5;
                float equator = 1.0 - smoothstep(0.0, 0.88, abs(vLocalPos.x));
                float streak = mix(band1, band2, 0.45) * (0.45 + 0.55 * equator);

                // Deep royal Sonic cobalt core with crisp spinning quill streaks (opaque, never bleached!)
                vec3 deepIndigo = vec3(0.015, 0.05, 0.34);
                vec3 sonicBlue  = vec3(0.04, 0.22, 0.88);
                vec3 brightEdge = vec3(0.10, 0.50, 1.00);

                vec3 srgbCol = mix(deepIndigo, sonicBlue, 0.28 + streak * 0.72);
                // Crisp directional specular highlight for solid 3D volume
                vec3 L = normalize(vec3(0.45, 0.8, 0.45));
                float spec = pow(max(dot(reflect(-L, N), V), 0.0), 28.0);
                srgbCol += brightEdge * (fresnel * 0.36 + spec * 0.28);

                // Convert to linear space so ACES preserves deep saturated Sonic blue!
                vec3 linCol = pow(max(srgbCol, 0.0), vec3(2.2));
                linCol += vec3(0.02, 0.24, 1.05) * pow(fresnel, 3.2) * (0.28 + uBoost * 0.42);

                gl_FragColor = vec4(linCol, 1.0);
            }
        `,
        transparent: false
    });
    const ballCore = new THREE.Mesh(new THREE.SphereGeometry(0.88, 28, 22), coreMat);
    ballCore.scale.set(0.92, 1.02, 1.02);
    ballCore.castShadow = true;
    spinBall.add(ballCore);

    // Sleek Normal-Blended electric-blue energy sheath (stays rich cobalt even over bright green grass!)
    const auraUniforms = {
        uTime: { value: 0 },
        uBoost: { value: 0 }
    };
    const auraMat = new THREE.ShaderMaterial({
        uniforms: auraUniforms,
        vertexShader: `
            varying vec3 vNormal;
            varying vec3 vViewPos;
            void main() {
                vNormal = normalize(normalMatrix * normal);
                vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
                vViewPos = -mvPos.xyz;
                gl_Position = projectionMatrix * mvPos;
            }
        `,
        fragmentShader: `
            uniform float uTime;
            uniform float uBoost;
            varying vec3 vNormal;
            varying vec3 vViewPos;
            void main() {
                vec3 N = normalize(vNormal);
                vec3 V = normalize(vViewPos);
                float ndv = clamp(dot(N, V), 0.0, 1.0);
                // Smooth radial sheath hugging Sonic's ball silhouette, fading cleanly to 0 at edge
                float sheath = smoothstep(0.02, 0.45, ndv) * pow(1.0 - ndv, 1.35);
                float pulse = 0.90 + 0.10 * sin(uTime * 26.0);
                vec3 srgbAura = mix(vec3(0.04, 0.34, 0.98), vec3(0.16, 0.72, 1.00), sheath);
                vec3 linAura = pow(max(srgbAura, 0.0), vec3(2.2)) * (1.05 + uBoost * 0.35);
                float alpha = clamp(sheath * (0.62 + uBoost * 0.25) * pulse, 0.0, 0.72);
                gl_FragColor = vec4(linAura, alpha);
            }
        `,
        transparent: true,
        blending: THREE.NormalBlending,
        depthWrite: false,
        side: THREE.FrontSide
    });
    const outerAura = new THREE.Mesh(new THREE.SphereGeometry(1.14, 24, 18), auraMat);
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
                const spinRate = state.spindash ? 24 + state.spindashCharge * 4 : Math.max(14, spd * 0.45);
                ballCore.rotation.x += dt * spinRate;
                coreUniforms.uTime.value = time;
                auraUniforms.uTime.value = time;
                const boostAmt = state.homingActive ? 1.0 : state.spindash ? 0.65 : 0.2;
                coreUniforms.uBoost.value = boostAmt;
                auraUniforms.uBoost.value = boostAmt;
                const s = state.homingActive ? 1.15 + Math.sin(time * 36) * 0.05 : 1.0;
                outerAura.scale.setScalar(s);
                return;
            }

            if (modelLoaded && mixer) {
                if (state.hurtTimer > 0 && actions['Hurt-loop']) {
                    playAnim('Hurt-loop', 1.6, 0.08);
                } else if (!state.grounded) {
                    if (state.vel.y > 0 && actions['FallUp-loop']) {
                        playAnim('FallUp-loop', 1.2, 0.1);
                    } else if (actions['FallDown-loop']) {
                        playAnim('FallDown-loop', 1.2, 0.1);
                    }
                } else if (spd > 42 && actions['Boost-loop']) {
                    // 1.32s clip -> 4.6x to 9.2x for blazing supersonic Sonic leg cycles!
                    playAnim('Boost-loop', 4.6 + (spd - 42) * 0.085, 0.1);
                } else if (spd > 18 && actions['Run-loop']) {
                    // 1.32s clip -> 3.2x to 5.6x for crisp, snappy Sonic running stride!
                    playAnim('Run-loop', 3.2 + (spd - 18) * 0.10, 0.1);
                } else if (spd > 1.0 && actions['Jog-loop']) {
                    // 1.32s clip -> 1.8x to 4.3x so even slow movement feels lively!
                    playAnim('Jog-loop', 1.8 + spd * 0.14, 0.12);
                } else {
                    playAnim('Idle-loop', 1.25, 0.16);
                }
                mixer.update(dt);
            }

            // Dynamic forward lean & turn banking on the rigged 3D model!
            if (state.pettingTimer > 0) {
                modelWrap.rotation.x = THREE.MathUtils.lerp(modelWrap.rotation.x, 0.24 + Math.sin(time * 14) * 0.08, Math.min(1, dt * 14));
                modelWrap.rotation.z = THREE.MathUtils.lerp(modelWrap.rotation.z, Math.sin(time * 10) * 0.08, Math.min(1, dt * 12));
            } else if (state.carrying) {
                modelWrap.rotation.x = THREE.MathUtils.lerp(modelWrap.rotation.x, -0.06, Math.min(1, dt * 10));
                modelWrap.rotation.z = THREE.MathUtils.lerp(modelWrap.rotation.z, spd > 1.5 ? THREE.MathUtils.clamp(-state.turnRate * 0.08, -0.18, 0.18) : 0, Math.min(1, dt * 10));
            } else if (spd > 1.5 && state.grounded) {
                modelWrap.rotation.x = THREE.MathUtils.lerp(modelWrap.rotation.x, 0, Math.min(1, dt * 10));
                modelWrap.rotation.z = THREE.MathUtils.lerp(
                    modelWrap.rotation.z,
                    THREE.MathUtils.clamp(-state.turnRate * 0.16, -0.38, 0.38),
                    Math.min(1, dt * 10)
                );
            } else {
                modelWrap.rotation.x = THREE.MathUtils.lerp(modelWrap.rotation.x, 0, Math.min(1, dt * 10));
                modelWrap.rotation.z = THREE.MathUtils.lerp(modelWrap.rotation.z, 0, Math.min(1, dt * 10));
            }
        }
    };
}
