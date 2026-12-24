import * as THREE from 'three';

// ============================================================================
// AAA GPU DYNAMIC WEATHER SYSTEM (PS4+ QUALITY)
// - North Snow Biome: Soft feathered swirling 3D alpine snowfall (GPU wrapped)
// - South Jungle Biome: Wind-tilted translucent rain streaks + ground splash ripples
// - East Lava Biome: Rising glowing HDR volcanic embers & thermal ash
// Zero CPU per-particle loops; each system sleeps completely when outside its biome!
// ============================================================================

export function createWeatherSystem(parent, getHeight) {
    const group = new THREE.Group();
    parent.add(group);

    // ------------------------------------------------------------------------
    // 1. ALPINE SNOWFALL (1,500 soft feathered swirling snowflakes in 90x46x90 box)
    // ------------------------------------------------------------------------
    const snowCount = 1500;
    const snowGeo = new THREE.BufferGeometry();
    const snowSeeds = new Float32Array(snowCount * 3);
    const snowMeta = new Float32Array(snowCount * 3); // size, speed, phase
    for (let i = 0; i < snowCount; i++) {
        snowSeeds[i * 3]     = Math.random();
        snowSeeds[i * 3 + 1] = Math.random();
        snowSeeds[i * 3 + 2] = Math.random();
        snowMeta[i * 3]      = 0.55 + Math.random() * 0.95;
        snowMeta[i * 3 + 1]  = 0.75 + Math.random() * 0.65;
        snowMeta[i * 3 + 2]  = Math.random() * Math.PI * 2;
    }
    snowGeo.setAttribute('position', new THREE.BufferAttribute(snowSeeds, 3));
    snowGeo.setAttribute('aMeta', new THREE.BufferAttribute(snowMeta, 3));

    const snowUniforms = {
        uTime: { value: 0 },
        uCenter: { value: new THREE.Vector3() },
        uIntensity: { value: 0 },
        uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 2) }
    };
    const snowMat = new THREE.ShaderMaterial({
        uniforms: snowUniforms,
        vertexShader: `
            attribute vec3 aMeta;
            uniform float uTime;
            uniform vec3 uCenter;
            uniform float uIntensity;
            uniform float uPixelRatio;
            varying float vAlpha;
            void main() {
                vec3 box = vec3(92.0, 48.0, 92.0);
                float spd = aMeta.y;
                float phase = aMeta.z;
                // Smooth swirling alpine wind + vertical descent wrapped seamlessly around player
                vec3 p = position * box;
                p.y -= uTime * (6.8 * spd);
                p.x += sin(uTime * 0.85 + phase + p.y * 0.08) * 3.8 + uTime * 2.4;
                p.z += cos(uTime * 0.72 + phase * 1.3 + p.y * 0.07) * 3.2;

                vec3 rel = mod(p - uCenter + box * 0.5, box) - box * 0.5;
                vec3 worldPos = uCenter + rel;

                vec4 mvPos = viewMatrix * vec4(worldPos, 1.0);
                float dist = -mvPos.z;
                // Soft edge fade near box boundary & near camera lens
                float edgeFade = (1.0 - smoothstep(32.0, 46.0, length(rel.xz)))
                               * smoothstep(1.8, 5.5, dist)
                               * (1.0 - smoothstep(42.0, 56.0, dist));
                vAlpha = edgeFade * uIntensity * 0.88;

                gl_PointSize = clamp((135.0 * aMeta.x * uPixelRatio) / max(2.0, dist), 1.5, 16.0);
                gl_Position = projectionMatrix * mvPos;
            }
        `,
        fragmentShader: `
            varying float vAlpha;
            void main() {
                vec2 uv = gl_PointCoord - 0.5;
                float r = length(uv);
                if (r > 0.5) discard;
                // Soft Gaussian feathered snowflake (never a harsh pixel square!)
                float soft = exp(-r * r * 14.0) * smoothstep(0.5, 0.12, r);
                vec3 linCol = pow(vec3(0.92, 0.96, 1.0), vec3(2.2));
                gl_FragColor = vec4(linCol, soft * vAlpha);
            }
        `,
        transparent: true,
        depthWrite: false
    });
    const snowPoints = new THREE.Points(snowGeo, snowMat);
    snowPoints.frustumCulled = false;
    snowPoints.visible = false;
    group.add(snowPoints);

    // ------------------------------------------------------------------------
    // 2. TROPICAL RAINFALL (1,200 wind-tilted translucent rain streaks + 180 ground splash rings)
    // ------------------------------------------------------------------------
    const rainCount = 1200;
    const rainBaseGeo = new THREE.PlaneGeometry(0.055, 2.75);
    const rainGeo = new THREE.InstancedBufferGeometry();
    rainGeo.index = rainBaseGeo.index;
    rainGeo.attributes.position = rainBaseGeo.attributes.position;
    rainGeo.attributes.uv = rainBaseGeo.attributes.uv;
    const rainSeeds = new Float32Array(rainCount * 3);
    const rainSpeeds = new Float32Array(rainCount);
    for (let i = 0; i < rainCount; i++) {
        rainSeeds[i * 3]     = Math.random();
        rainSeeds[i * 3 + 1] = Math.random();
        rainSeeds[i * 3 + 2] = Math.random();
        rainSpeeds[i]        = 0.85 + Math.random() * 0.45;
    }
    rainGeo.setAttribute('aSeed', new THREE.InstancedBufferAttribute(rainSeeds, 3));
    rainGeo.setAttribute('aSpd', new THREE.InstancedBufferAttribute(rainSpeeds, 1));
    rainGeo.instanceCount = rainCount;

    const rainUniforms = {
        uTime: { value: 0 },
        uCenter: { value: new THREE.Vector3() },
        uIntensity: { value: 0 }
    };
    const rainMat = new THREE.ShaderMaterial({
        uniforms: rainUniforms,
        vertexShader: `
            attribute vec3 aSeed;
            attribute float aSpd;
            uniform float uTime;
            uniform vec3 uCenter;
            uniform float uIntensity;
            varying vec2 vUv;
            varying float vAlpha;
            void main() {
                vUv = uv;
                vec3 box = vec3(78.0, 44.0, 78.0);
                vec3 p = aSeed * box;
                float fall = uTime * (46.0 * aSpd);
                p.y -= fall;
                p.x += fall * 0.14; // Subtle tropical monsoon wind slant

                vec3 rel = mod(p - uCenter + box * 0.5, box) - box * 0.5;
                vec3 worldBase = uCenter + rel;

                // Cylindrical billboard around tilted rain velocity vector
                vec3 rainDir = normalize(vec3(0.14, -1.0, 0.04));
                vec3 toCam = normalize(cameraPosition - worldBase);
                vec3 right = normalize(cross(toCam, rainDir));

                vec3 worldPos = worldBase
                    + right * position.x
                    - rainDir * position.y;

                vec4 mvPos = viewMatrix * vec4(worldPos, 1.0);
                float dist = -mvPos.z;
                float fade = (1.0 - smoothstep(26.0, 39.0, length(rel.xz)))
                           * smoothstep(1.5, 4.5, dist)
                           * (1.0 - smoothstep(34.0, 48.0, dist));
                vAlpha = fade * uIntensity * 0.42;

                gl_Position = projectionMatrix * mvPos;
            }
        `,
        fragmentShader: `
            varying vec2 vUv;
            varying float vAlpha;
            void main() {
                // Tapered raindrop streak: crisp lower droplet tip -> evaporating soft top tail
                float horiz = 1.0 - abs(vUv.x * 2.0 - 1.0);
                float vert = smoothstep(0.0, 0.22, vUv.y) * smoothstep(1.0, 0.15, vUv.y);
                float alpha = horiz * vert * vAlpha;
                if (alpha < 0.01) discard;
                vec3 linCol = pow(vec3(0.76, 0.90, 1.0), vec3(2.2));
                gl_FragColor = vec4(linCol, alpha);
            }
        `,
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide
    });
    const rainMesh = new THREE.Mesh(rainGeo, rainMat);
    rainMesh.frustumCulled = false;
    rainMesh.visible = false;
    group.add(rainMesh);

    // Subtle expanding rain-splash rings on the jungle ground around Sonic
    const splashCount = 90;
    const splashGeo = new THREE.RingGeometry(0.16, 0.26, 12);
    splashGeo.rotateX(-Math.PI / 2);
    const splashMat = new THREE.MeshBasicMaterial({
        color: 0xBAE6FD,
        transparent: true,
        opacity: 0.36,
        depthWrite: false,
        side: THREE.DoubleSide
    });
    const splashInst = new THREE.InstancedMesh(splashGeo, splashMat, splashCount);
    splashInst.frustumCulled = false;
    splashInst.visible = false;
    const splashData = [];
    for (let i = 0; i < splashCount; i++) {
        splashData.push({
            x: 0, y: 0, z: 0,
            age: Math.random(),
            life: 0.35 + Math.random() * 0.30
        });
    }
    const sDummy = new THREE.Object3D();
    group.add(splashInst);

    // ------------------------------------------------------------------------
    // 3. VOLCANIC RISING EMBERS (900 glowing HDR sparks drifting up on lava updrafts!)
    // ------------------------------------------------------------------------
    const emberCount = 900;
    const emberGeo = new THREE.BufferGeometry();
    const emberSeeds = new Float32Array(emberCount * 3);
    const emberMeta = new Float32Array(emberCount * 3);
    for (let i = 0; i < emberCount; i++) {
        emberSeeds[i * 3]     = Math.random();
        emberSeeds[i * 3 + 1] = Math.random();
        emberSeeds[i * 3 + 2] = Math.random();
        emberMeta[i * 3]      = 0.5 + Math.random() * 0.95;
        emberMeta[i * 3 + 1]  = 0.7 + Math.random() * 0.85;
        emberMeta[i * 3 + 2]  = Math.random() * Math.PI * 2;
    }
    emberGeo.setAttribute('position', new THREE.BufferAttribute(emberSeeds, 3));
    emberGeo.setAttribute('aMeta', new THREE.BufferAttribute(emberMeta, 3));

    const emberUniforms = {
        uTime: { value: 0 },
        uCenter: { value: new THREE.Vector3() },
        uIntensity: { value: 0 },
        uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 2) }
    };
    const emberMat = new THREE.ShaderMaterial({
        uniforms: emberUniforms,
        vertexShader: `
            attribute vec3 aMeta;
            uniform float uTime;
            uniform vec3 uCenter;
            uniform float uIntensity;
            uniform float uPixelRatio;
            varying float vAlpha;
            varying float vHeat;
            void main() {
                vec3 box = vec3(92.0, 48.0, 92.0);
                float spd = aMeta.y;
                float phase = aMeta.z;
                vec3 p = position * box;
                p.y += uTime * (5.6 * spd); // Rising thermal updraft!
                p.x += sin(uTime * 1.4 + phase + p.y * 0.10) * 3.4;
                p.z += cos(uTime * 1.2 + phase * 1.4 + p.y * 0.09) * 3.0;

                vec3 rel = mod(p - uCenter + box * 0.5, box) - box * 0.5;
                vec3 worldPos = uCenter + rel;

                vec4 mvPos = viewMatrix * vec4(worldPos, 1.0);
                float dist = -mvPos.z;
                float edgeFade = (1.0 - smoothstep(32.0, 46.0, length(rel.xz)))
                               * smoothstep(1.5, 4.5, dist)
                               * (1.0 - smoothstep(42.0, 56.0, dist));
                float flicker = 0.65 + 0.35 * sin(uTime * 9.0 + phase * 5.0);
                vAlpha = edgeFade * uIntensity * flicker;
                vHeat = 0.5 + 0.5 * sin(uTime * 4.5 + phase * 3.0);

                gl_PointSize = clamp((105.0 * aMeta.x * uPixelRatio) / max(2.0, dist), 1.5, 13.0);
                gl_Position = projectionMatrix * mvPos;
            }
        `,
        fragmentShader: `
            varying float vAlpha;
            varying float vHeat;
            void main() {
                vec2 uv = gl_PointCoord - 0.5;
                float r = length(uv);
                if (r > 0.5) discard;
                float glow = exp(-r * r * 16.0);
                // HDR ember orange -> golden core (triggers subtle UnrealBloom!)
                vec3 col = mix(vec3(1.4, 0.28, 0.02), vec3(2.2, 1.35, 0.25), vHeat * glow);
                gl_FragColor = vec4(col, glow * vAlpha);
            }
        `,
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false
    });
    const emberPoints = new THREE.Points(emberGeo, emberMat);
    emberPoints.frustumCulled = false;
    emberPoints.visible = false;
    group.add(emberPoints);

    return {
        group,
        update(dt, time, playerPos, weights) {
            if (!playerPos || !weights) return;

            // 1. Snowfall (active only in/near North Snow Biome)
            const snowI = Math.max(0, Math.min(1, (weights.snow - 0.08) / 0.55));
            snowPoints.visible = snowI > 0.01;
            if (snowPoints.visible) {
                snowUniforms.uTime.value = time;
                snowUniforms.uCenter.value.set(playerPos.x, playerPos.y + 12, playerPos.z);
                snowUniforms.uIntensity.value = snowI;
            }

            // 2. Tropical Rain + Ground Splashes (active only in/near South Jungle Biome)
            const rainI = Math.max(0, Math.min(1, (weights.jungle - 0.08) / 0.55));
            rainMesh.visible = rainI > 0.01;
            splashInst.visible = rainI > 0.15;
            if (rainMesh.visible) {
                rainUniforms.uTime.value = time;
                rainUniforms.uCenter.value.set(playerPos.x, playerPos.y + 14, playerPos.z);
                rainUniforms.uIntensity.value = rainI;
            }
            if (splashInst.visible) {
                splashMat.opacity = rainI * 0.36;
                for (let i = 0; i < splashCount; i++) {
                    const s = splashData[i];
                    s.age += dt;
                    if (s.age >= s.life) {
                        s.age = 0;
                        const ang = Math.random() * Math.PI * 2;
                        const rad = 2.5 + Math.random() * 28;
                        s.x = playerPos.x + Math.cos(ang) * rad;
                        s.z = playerPos.z + Math.sin(ang) * rad;
                        s.y = getHeight(s.x, s.z) + 0.12;
                    }
                    const p = s.age / s.life;
                    sDummy.position.set(s.x, s.y, s.z);
                    sDummy.scale.setScalar(0.35 + p * 2.1);
                    sDummy.updateMatrix();
                    splashInst.setMatrixAt(i, sDummy.matrix);
                }
                splashInst.instanceMatrix.needsUpdate = true;
            }

            // 3. Volcanic Embers (active only in/near East Lava Biome)
            const emberI = Math.max(0, Math.min(1, (weights.lava - 0.08) / 0.55));
            emberPoints.visible = emberI > 0.01;
            if (emberPoints.visible) {
                emberUniforms.uTime.value = time;
                emberUniforms.uCenter.value.set(playerPos.x, playerPos.y + 10, playerPos.z);
                emberUniforms.uIntensity.value = emberI;
            }
        }
    };
}
