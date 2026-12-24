import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

// ============================================================================
// SONIC ADVENTURE 2–STYLE 3D CHAO GARDEN
// Authentic 3D Chao GLB models (per-variant/Hero/Dark tinting & hats),
// whimsical SA2 Black Market Cottage Pavilion, feathered fruit palm trees,
// sparkling turquoise pond, rocky waterfall, & autonomous 3D Chao AI!
// ============================================================================

export const GARDEN_RADIUS = 44;

export function getChaoGardenHeight(x, z) {
    // Central sunken turquoise swimming pond extending right under the waterfall at (0, -10.5)!
    const pondDist = Math.hypot(x, z + 10.5);
    let h = 1.6;
    if (pondDist < 14.5) {
        const t = Math.max(0, 1 - pondDist / 14.5);
        h = 1.6 - t * t * 2.6;
    } else {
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
    normal: { body: 0xFFFFFF, tip: 0x38BDF8, belly: 0xFFFBEB, wing: 0xFDA4AF, ball: 0xFACC15, eggA: '#F8FAFC', eggB: '#38BDF8' },
    sky:    { body: 0xBAE6FD, tip: 0x0284C7, belly: 0xFFFFFF, wing: 0x7DD3FC, ball: 0x38BDF8, eggA: '#E0F2FE', eggB: '#0284C7' },
    ruby:   { body: 0xFFD1DC, tip: 0xF43F5E, belly: 0xFFF5F7, wing: 0xFB7185, ball: 0xFB7185, eggA: '#FFE4E6', eggB: '#E11D48' },
    gold:   { body: 0xFEF08A, tip: 0xF59E0B, belly: 0xFFFBEB, wing: 0xFDE047, ball: 0xFACC15, eggA: '#FEF9C3', eggB: '#D97706' }
};

function makeEggTexture(colorA, colorB) {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 256;
    const ctx = canvas.getContext('2d');
    const g = ctx.createLinearGradient(0, 0, 0, 256);
    g.addColorStop(0, colorA);
    g.addColorStop(0.62, colorA);
    g.addColorStop(1, colorB);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 256, 256);
    ctx.fillStyle = colorB;
    for (let i = 0; i < 12; i++) {
        const x = (i * 53 + 22) % 240;
        const y = 32 + (i % 4) * 46;
        ctx.beginPath();
        ctx.ellipse(x, y, 16, 12, (i % 3) * 0.4, 0, Math.PI * 2);
        ctx.fill();
    }
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
}

function makeBlackMarketSignTexture() {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 160;
    const ctx = canvas.getContext('2d');

    // Warm dark cedar wood sign background with gold frame
    const bg = ctx.createLinearGradient(0, 0, 0, 160);
    bg.addColorStop(0, '#1E293B');
    bg.addColorStop(1, '#0F172A');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 512, 160);

    ctx.strokeStyle = '#FACC15';
    ctx.lineWidth = 10;
    ctx.strokeRect(10, 10, 492, 140);

    // Golden Ring emblem on left
    ctx.strokeStyle = '#FACC15';
    ctx.lineWidth = 9;
    ctx.beginPath();
    ctx.arc(54, 80, 24, 0, Math.PI * 2);
    ctx.stroke();

    // Crisp SA2 Black Market title
    ctx.fillStyle = '#FEF08A';
    ctx.font = 'bold 42px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('BLACK MARKET', 298, 64);

    ctx.fillStyle = '#7DD3FC';
    ctx.font = 'bold 22px system-ui, -apple-system, sans-serif';
    ctx.fillText('CHAO EGGS • FRUITS • HATS', 298, 114);

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
}

function createChaoHatMesh(hatId) {
    const g = new THREE.Group();
    if (hatId === 'hat_shell') {
        const shell = new THREE.Mesh(
            new THREE.SphereGeometry(0.46, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.52),
            new THREE.MeshStandardMaterial({ color: 0xF8FAFC, roughness: 0.4 })
        );
        g.add(shell);
    } else if (hatId === 'hat_cap') {
        const dome = new THREE.Mesh(
            new THREE.SphereGeometry(0.44, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.5),
            new THREE.MeshStandardMaterial({ color: 0xEF4444, roughness: 0.38 })
        );
        const visor = new THREE.Mesh(
            new THREE.BoxGeometry(0.68, 0.08, 0.45),
            new THREE.MeshStandardMaterial({ color: 0xDC2626 })
        );
        visor.position.set(0, 0.04, 0.4);
        g.add(dome, visor);
    } else if (hatId === 'hat_halo') {
        const halo = new THREE.Mesh(
            new THREE.TorusGeometry(0.38, 0.055, 8, 22),
            new THREE.MeshStandardMaterial({ color: 0xFDE047, emissive: 0xCA8A04, roughness: 0.2 })
        );
        halo.rotation.x = Math.PI / 2;
        halo.position.y = 0.48;
        g.add(halo);
    } else if (hatId === 'hat_crown') {
        const band = new THREE.Mesh(
            new THREE.CylinderGeometry(0.32, 0.26, 0.32, 6),
            new THREE.MeshStandardMaterial({ color: 0xF59E0B, metalness: 0.65, roughness: 0.22 })
        );
        band.position.y = 0.22;
        g.add(band);
    }
    return g;
}

function buildBlackMarketCottage(textures) {
    const shopGroup = new THREE.Group();

    const stoneMat = new THREE.MeshStandardMaterial({ color: 0xCBD5E1, roughness: 0.88 });
    const stoneTrimMat = new THREE.MeshStandardMaterial({ color: 0x94A3B8, roughness: 0.85 });
    const stuccoMat = new THREE.MeshStandardMaterial({ color: 0xFFF9EC, roughness: 0.72 });
    const timberMat = new THREE.MeshStandardMaterial({ map: textures.palmBark, color: 0x7C4A22, roughness: 0.78 });
    const roofMat = new THREE.MeshStandardMaterial({ color: 0x0EA5E9, roughness: 0.44, metalness: 0.08 });
    const roofTrimMat = new THREE.MeshStandardMaterial({ color: 0xFACC15, metalness: 0.55, roughness: 0.28 });
    const windowGlowMat = new THREE.MeshStandardMaterial({ color: 0xFEF08A, emissive: 0xF59E0B, emissiveIntensity: 0.7, roughness: 0.2 });

    // 1. Raised Cobblestone Terrace & Front Entry Steps
    const terrace = new THREE.Mesh(new THREE.BoxGeometry(10.6, 0.85, 8.6), stoneMat);
    terrace.position.set(0, 0.42, 0.4);
    terrace.receiveShadow = true;
    terrace.castShadow = true;
    shopGroup.add(terrace);

    const step1 = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.42, 1.4), stoneTrimMat);
    step1.position.set(0, 0.21, 5.1);
    step1.receiveShadow = true;
    shopGroup.add(step1);

    // 2. Main Cream Stucco Cottage Walls + Half-Timber Framing
    const wallW = 8.4, wallH = 5.2, wallD = 6.2;
    const body = new THREE.Mesh(new THREE.BoxGeometry(wallW, wallH, wallD), stuccoMat);
    body.position.set(0, 0.85 + wallH * 0.5, -0.3);
    body.castShadow = true;
    body.receiveShadow = true;
    shopGroup.add(body);

    // Dark timber corner pillars & horizontal cross-beams
    [-wallW * 0.5, wallW * 0.5].forEach((px) => {
        [-wallD * 0.5 - 0.3, wallD * 0.5 - 0.3].forEach((pz) => {
            const post = new THREE.Mesh(new THREE.BoxGeometry(0.42, wallH + 0.1, 0.42), timberMat);
            post.position.set(px, 0.85 + wallH * 0.5, pz);
            post.castShadow = true;
            shopGroup.add(post);
        });
    });
    const frontBeam = new THREE.Mesh(new THREE.BoxGeometry(wallW + 0.4, 0.36, 0.36), timberMat);
    frontBeam.position.set(0, 0.85 + wallH, wallD * 0.5 - 0.28);
    shopGroup.add(frontBeam);

    // 3. Whimsical Sculpted Overhanging SA2 Gable Roof (two pitched slopes + gable triangles + gold finial!)
    const roofGroup = new THREE.Group();
    roofGroup.position.set(0, 0.85 + wallH, -0.3);

    const slopeW = 5.6;
    const slopeD = wallD + 2.2;
    const slopeL = new THREE.Mesh(new THREE.BoxGeometry(slopeW, 0.38, slopeD), roofMat);
    slopeL.position.set(-2.3, 1.55, 0);
    slopeL.rotation.z = 0.56;
    slopeL.castShadow = true;
    const slopeR = new THREE.Mesh(new THREE.BoxGeometry(slopeW, 0.38, slopeD), roofMat);
    slopeR.position.set(2.3, 1.55, 0);
    slopeR.rotation.z = -0.56;
    slopeR.castShadow = true;

    const ridgeBeam = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, slopeD + 0.4, 10), roofTrimMat);
    ridgeBeam.rotation.x = Math.PI / 2;
    ridgeBeam.position.set(0, 3.05, 0);

    // Front & back cream stucco gable pediments
    const gableShape = new THREE.Shape();
    gableShape.moveTo(-wallW * 0.5, 0);
    gableShape.lineTo(wallW * 0.5, 0);
    gableShape.lineTo(0, 2.95);
    gableShape.closePath();
    const gableGeo = new THREE.ExtrudeGeometry(gableShape, { depth: wallD - 0.05, bevelEnabled: false });
    gableGeo.translate(0, 0, -(wallD - 0.05) * 0.5);
    const gableMesh = new THREE.Mesh(gableGeo, stuccoMat);
    gableMesh.castShadow = true;

    // Decorative golden star / Chao orb finial on front roof peak!
    const finial = new THREE.Mesh(new THREE.OctahedronGeometry(0.62, 0), roofTrimMat);
    finial.position.set(0, 3.65, slopeD * 0.5 - 0.15);
    roofGroup.add(slopeL, slopeR, ridgeBeam, gableMesh, finial);
    shopGroup.add(roofGroup);

    // 4. Arched Wooden Boutique Doorway + Glowing Mullioned Windows & Flower Boxes
    const doorFrame = new THREE.Mesh(new THREE.BoxGeometry(2.3, 3.1, 0.35), timberMat);
    doorFrame.position.set(0, 2.4, wallD * 0.5 - 0.25);
    const doorArch = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.15, 0.35, 16, 1, false, 0, Math.PI), timberMat);
    doorArch.rotation.z = Math.PI / 2;
    doorArch.rotation.y = Math.PI / 2;
    doorArch.position.set(0, 3.95, wallD * 0.5 - 0.25);
    const doorInner = new THREE.Mesh(new THREE.BoxGeometry(1.85, 2.85, 0.38), windowGlowMat);
    doorInner.position.set(0, 2.35, wallD * 0.5 - 0.24);
    shopGroup.add(doorFrame, doorArch, doorInner);

    // Flanking warm glowing windows + flower boxes!
    const flowerColors = [0xFB7185, 0xFACC15, 0x38BDF8];
    [-2.75, 2.75].forEach((wx) => {
        const winFrame = new THREE.Mesh(new THREE.BoxGeometry(1.75, 1.75, 0.28), timberMat);
        winFrame.position.set(wx, 3.4, wallD * 0.5 - 0.26);
        const winPane = new THREE.Mesh(new THREE.BoxGeometry(1.42, 1.42, 0.32), windowGlowMat);
        winPane.position.set(wx, 3.4, wallD * 0.5 - 0.25);
        const box = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.42, 0.55), timberMat);
        box.position.set(wx, 2.35, wallD * 0.5 - 0.05);
        shopGroup.add(winFrame, winPane, box);
        for (let b = 0; b < 3; b++) {
            const fl = new THREE.Mesh(
                new THREE.DodecahedronGeometry(0.24, 0),
                new THREE.MeshStandardMaterial({ color: flowerColors[b], roughness: 0.45 })
            );
            fl.position.set(wx - 0.5 + b * 0.5, 2.68, wallD * 0.5 + 0.05);
            shopGroup.add(fl);
        }
    });

    // 5. Scalloped Boutique Market Awning & Carved Display Counter with Glossy Chao Eggs!
    for (let i = 0; i < 7; i++) {
        const stripe = new THREE.Mesh(
            new THREE.BoxGeometry(1.18, 0.16, 2.35),
            new THREE.MeshStandardMaterial({ color: i % 2 === 0 ? 0x0284C7 : 0xFFFFFF, roughness: 0.42 })
        );
        stripe.position.set(-3.54 + i * 1.18, 4.75, wallD * 0.5 + 0.85);
        stripe.rotation.x = 0.26;
        stripe.castShadow = true;
        shopGroup.add(stripe);
    }

    // Carved wooden display counter on right front porch
    const counter = new THREE.Mesh(new THREE.BoxGeometry(3.6, 1.25, 1.25), timberMat);
    counter.position.set(2.5, 1.48, 3.6);
    counter.castShadow = true;
    shopGroup.add(counter);

    // Glossy display Chao Eggs on counter!
    [
        { a: '#E0F2FE', b: '#0284C7' },
        { a: '#FFE4E6', b: '#E11D48' },
        { a: '#FEF9C3', b: '#D97706' }
    ].forEach((ec, idx) => {
        const egg = new THREE.Mesh(
            new THREE.SphereGeometry(0.32, 12, 10),
            new THREE.MeshStandardMaterial({ map: makeEggTexture(ec.a, ec.b), roughness: 0.22 })
        );
        egg.scale.set(0.85, 1.25, 0.85);
        egg.position.set(1.35 + idx * 1.15, 2.48, 3.6);
        shopGroup.add(egg);
    });

    // 6. Crisp Hand-Painted "BLACK MARKET" Signboard mounted on the Gable!
    const signTex = makeBlackMarketSignTexture();
    const signBoard = new THREE.Mesh(
        new THREE.BoxGeometry(5.6, 1.65, 0.24),
        [
            timberMat, timberMat, timberMat, timberMat,
            new THREE.MeshBasicMaterial({ map: signTex }),
            timberMat
        ]
    );
    signBoard.position.set(0, 6.25, wallD * 0.5 + 0.1);
    shopGroup.add(signBoard);

    // Flanking warm glowing lanterns!
    [-1.65, 1.65].forEach((lx) => {
        const lantern = new THREE.Mesh(
            new THREE.SphereGeometry(0.26, 10, 8),
            new THREE.MeshStandardMaterial({ color: 0xFEF08A, emissive: 0xF59E0B, emissiveIntensity: 1.0 })
        );
        lantern.position.set(lx, 4.1, wallD * 0.5 + 0.15);
        shopGroup.add(lantern);
    });

    return shopGroup;
}

export function buildChaoGardenWorld(scene, textures) {
    const root = new THREE.Group();
    scene.add(root);

    // Warm Dreamy SA2 Chao Garden Sky & Lighting
    scene.background = new THREE.Color(0x88E5FF);
    scene.fog = new THREE.FogExp2(0xB8F2FF, 0.0045);

    const hemi = new THREE.HemisphereLight(0xFFFCEB, 0x4ADE80, 1.15);
    root.add(hemi);

    const sun = new THREE.DirectionalLight(0xFFF7D6, 1.38);
    sun.position.set(45, 75, 35);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    const d = 55;
    sun.shadow.camera.left = -d;
    sun.shadow.camera.right = d;
    sun.shadow.camera.top = d;
    sun.shadow.camera.bottom = -d;
    root.add(sun);

    // 1. Lush SA2 Garden Terrain Bowl (smooth sunlit grass + sandy pond shore!)
    const size = GARDEN_RADIUS * 2.2;
    const geo = new THREE.PlaneGeometry(size, size, 88, 88);
    geo.rotateX(-Math.PI / 2);
    const pos = geo.attributes.position;
    const colors = new Float32Array(pos.count * 3);
    const grass = new THREE.Color(0x4BD454);
    const grassHi = new THREE.Color(0x6BE466);
    const sand = new THREE.Color(0xFDE68A);
    const rock = new THREE.Color(0xB07D56);
    const tmp = new THREE.Color();

    for (let i = 0; i < pos.count; i++) {
        const vx = pos.getX(i);
        const vz = pos.getZ(i);
        const vy = getChaoGardenHeight(vx, vz);
        pos.setY(i, vy);
        const r = Math.hypot(vx, vz);
        if (vy < 0.72) tmp.copy(sand);
        else if (r > GARDEN_RADIUS - 6.5) tmp.copy(rock);
        else {
            const blend = 0.5 + 0.5 * Math.sin(vx * 0.18) * Math.cos(vz * 0.18);
            tmp.copy(grass).lerp(grassHi, blend);
        }
        colors[i * 3] = tmp.r;
        colors[i * 3 + 1] = tmp.g;
        colors[i * 3 + 2] = tmp.b;
    }
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geo.computeVertexNormals();

    const terrain = new THREE.Mesh(
        geo,
        new THREE.MeshStandardMaterial({
            map: textures.chaoGrass,
            vertexColors: true,
            roughness: 0.85
        })
    );
    terrain.receiveShadow = true;
    root.add(terrain);

    // 2. Crystal-Clear Procedural GLSL SA2 Chao Swimming Pond (ripples, caustics, Fresnel sky, sun glints & foam!)
    const pondGeo = new THREE.CircleGeometry(15.2, 56);
    const pondUniforms = {
        uTime: { value: 0 },
        uSunDir: { value: new THREE.Vector3(45, 75, 35).normalize() }
    };
    const pondMat = new THREE.ShaderMaterial({
        uniforms: pondUniforms,
        vertexShader: `
            uniform float uTime;
            varying vec3 vWPos;
            varying vec2 vLocal;
            void main() {
                vLocal = position.xy;
                vec4 wp = modelMatrix * vec4(position, 1.0);
                // Gentle physical water surface ripples
                float rWf = length(wp.xz - vec2(0.0, -16.0));
                float wave = sin(wp.x * 0.85 + uTime * 2.2) * 0.035
                           + cos(wp.z * 0.95 - uTime * 1.9) * 0.035
                           + sin(rWf * 2.4 - uTime * 6.0) * 0.045 * exp(-rWf * 0.16);
                wp.y += wave;
                vWPos = wp.xyz;
                gl_Position = projectionMatrix * viewMatrix * wp;
            }
        `,
        fragmentShader: `
            uniform float uTime;
            uniform vec3 uSunDir;
            varying vec3 vWPos;
            varying vec2 vLocal;

            // Smooth procedural value noise & caustic lattice (ZERO fake hand-drawn ovals!)
            float hash(vec2 p) {
                return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
            }
            float noise(vec2 p) {
                vec2 i = floor(p);
                vec2 f = fract(p);
                vec2 u = f * f * (3.0 - 2.0 * f);
                return mix(
                    mix(hash(i + vec2(0.0, 0.0)), hash(i + vec2(1.0, 0.0)), u.x),
                    mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
                    u.y
                );
            }
            float causticLayer(vec2 uv, float t) {
                float n1 = noise(uv * 1.4 + vec2(t * 0.45, -t * 0.35));
                float n2 = noise(uv * 2.1 - vec2(t * 0.38, t * 0.48) + n1 * 1.2);
                float ridge = 1.0 - abs(n2 * 2.0 - 1.0);
                return pow(ridge, 3.5);
            }

            void main() {
                float distCenter = length(vLocal);
                float edgeT = smoothstep(9.0, 15.0, distCenter);

                // Analytical multi-wave normal for crisp sunlight & sky reflections
                vec2 p = vWPos.xz;
                float rWf = length(p - vec2(0.0, -16.0));
                float nx = cos(p.x * 0.9 + uTime * 2.3) * 0.09
                         + sin((p.x + p.y) * 1.5 - uTime * 2.8) * 0.06
                         + (p.x / max(0.2, rWf)) * cos(rWf * 2.4 - uTime * 6.0) * 0.14 * exp(-rWf * 0.14);
                float nz = -sin(p.y * 0.95 - uTime * 2.0) * 0.09
                         + cos((p.x - p.y) * 1.4 + uTime * 2.5) * 0.06
                         + ((p.y + 16.0) / max(0.2, rWf)) * cos(rWf * 2.4 - uTime * 6.0) * 0.14 * exp(-rWf * 0.14);
                vec3 N = normalize(vec3(nx, 1.0, nz));
                vec3 V = normalize(cameraPosition - vWPos);
                float fresnel = pow(1.0 - max(dot(N, V), 0.0), 2.8);

                // Crystal-clear shallow aquamarine -> rich deep tropical turquoise
                vec3 shallowCol = vec3(0.24, 0.88, 0.94);
                vec3 deepCol    = vec3(0.03, 0.46, 0.78);
                vec3 skyRefl    = vec3(0.72, 0.94, 1.0);
                vec3 col = mix(deepCol, shallowCol, edgeT * 0.85);

                // Shimmering organic caustic light web
                float c = causticLayer(p * 0.32, uTime) + causticLayer(p * 0.52 + 4.1, -uTime * 0.8) * 0.65;
                col += vec3(0.32, 0.88, 0.96) * clamp(c * 0.55, 0.0, 0.75);

                // Fresnel sky reflection + crisp golden sun sparkles
                col = mix(col, skyRefl, fresnel * 0.58);
                vec3 H = normalize(uSunDir + V);
                float spec = pow(max(dot(N, H), 0.0), 110.0);
                col += vec3(1.0, 0.99, 0.90) * spec * 1.75;

                // Animated gentle white shoreline lapping foam + waterfall impact splash foam
                float shoreWave = sin(distCenter * 2.8 - uTime * 2.6 + noise(p * 0.6) * 2.5) * 0.5 + 0.5;
                float shoreFoam = smoothstep(12.2, 14.7, distCenter) * smoothstep(0.35, 0.85, shoreWave);
                float wfSplash = exp(-rWf * 0.34) * (0.65 + 0.35 * sin(rWf * 3.2 - uTime * 7.5 + noise(p * 0.9) * 3.0));
                float wfRings = exp(-rWf * 0.15) * pow(0.5 + 0.5 * sin(rWf * 2.2 - uTime * 5.8), 6.0) * 0.55;
                float foam = clamp(shoreFoam * 0.72 + wfSplash * 0.95 + wfRings, 0.0, 1.0);
                col = mix(col, vec3(0.95, 0.99, 1.0), foam);

                // Translucent crystal water that feathers softly right at the sandy edge
                float alpha = mix(0.86, 0.48, edgeT) + foam * 0.25;
                alpha *= 1.0 - smoothstep(14.3, 15.2, distCenter);
                vec3 linCol = pow(max(col, 0.0), vec3(2.2));
                gl_FragColor = vec4(linCol, clamp(alpha, 0.0, 0.96));
            }
        `,
        transparent: true,
        depthWrite: false
    });
    const pondWater = new THREE.Mesh(pondGeo, pondMat);
    pondWater.rotation.x = -Math.PI / 2;
    pondWater.position.set(0, 0.76, -10.5);
    root.add(pondWater);

    // 3. Sculpted Rocky Cliff Cove + Curved 3D GLSL Cascading Waterfall & Rising Mist!
    const cliffMat = new THREE.MeshStandardMaterial({
        color: 0x9B785A,
        bumpMap: textures.grassBump,
        bumpScale: 0.45,
        roughness: 0.92
    });
    const rockCluster = new THREE.Group();
    const mainCliff = new THREE.Mesh(new THREE.DodecahedronGeometry(9.5, 2), cliffMat);
    mainCliff.scale.set(1.25, 1.35, 0.65);
    mainCliff.position.set(0, 6.2, -23.5);
    mainCliff.castShadow = true;
    mainCliff.receiveShadow = true;
    const sideRockL = new THREE.Mesh(new THREE.DodecahedronGeometry(5.5, 2), cliffMat);
    sideRockL.position.set(-7.2, 3.6, -21.2);
    sideRockL.castShadow = true;
    const sideRockR = new THREE.Mesh(new THREE.DodecahedronGeometry(5.5, 2), cliffMat);
    sideRockR.position.set(7.2, 3.6, -21.2);
    sideRockR.castShadow = true;
    const mossCap = new THREE.Mesh(
        new THREE.SphereGeometry(8.6, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.45),
        new THREE.MeshStandardMaterial({ map: textures.chaoGrass, color: 0x3FD650, roughness: 0.78 })
    );
    mossCap.scale.set(1.3, 0.55, 0.72);
    mossCap.position.set(0, 12.2, -23.2);
    rockCluster.add(mainCliff, sideRockL, sideRockR, mossCap);
    root.add(rockCluster);

    // Curved 3D parabolic waterfall arch pouring over the cliff lip into the pond!
    const wfGeo = new THREE.PlaneGeometry(6.4, 13.2, 16, 28);
    const wfPos = wfGeo.attributes.position;
    for (let i = 0; i < wfPos.count; i++) {
        const x = wfPos.getX(i);
        const y = wfPos.getY(i);
        const t = 1.0 - (y + 6.6) / 13.2; // 0 at top crest -> 1 at pond surface
        // Parabolic water trajectory curving smoothly forward over the lip
        const archZ = Math.pow(t, 0.62) * 3.1;
        // Slight organic bow across width
        const bowZ = (1.0 - Math.pow(x / 3.2, 2.0)) * 0.45;
        wfPos.setXYZ(i, x * (0.86 + t * 0.22), y, archZ + bowZ);
    }
    wfGeo.computeVertexNormals();

    const wfUniforms = { uTime: { value: 0 } };
    const wfMat = new THREE.ShaderMaterial({
        uniforms: wfUniforms,
        vertexShader: `
            varying vec2 vUv;
            varying vec3 vNormal;
            varying vec3 vViewPos;
            void main() {
                vUv = uv;
                vNormal = normalize(normalMatrix * normal);
                vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
                vViewPos = -mvPos.xyz;
                gl_Position = projectionMatrix * mvPos;
            }
        `,
        fragmentShader: `
            uniform float uTime;
            varying vec2 vUv;
            varying vec3 vNormal;
            varying vec3 vViewPos;

            float hash(vec2 p) {
                return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
            }
            float noise(vec2 p) {
                vec2 i = floor(p);
                vec2 f = fract(p);
                vec2 u = f * f * (3.0 - 2.0 * f);
                return mix(
                    mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
                    mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
                    u.y
                );
            }

            void main() {
                // Rapidly rushing vertical water & aerated white foam ribbons!
                vec2 uvFast = vec2(vUv.x * 7.5, vUv.y * 3.2 + uTime * 2.8);
                vec2 uvSlow = vec2(vUv.x * 13.0, vUv.y * 5.0 + uTime * 4.1);
                float streak1 = noise(uvFast);
                float streak2 = noise(uvSlow + streak1 * 0.8);
                float rush = smoothstep(0.28, 0.82, streak1 * 0.6 + streak2 * 0.55);

                // Heavy frothy white foam at top lip and churning base
                float topFoam = smoothstep(0.80, 0.98, vUv.y);
                float baseFoam = 1.0 - smoothstep(0.0, 0.24, vUv.y);
                float foam = clamp(rush * 0.68 + topFoam * 0.85 + baseFoam * 0.95, 0.0, 1.0);

                // Luminous cyan-turquoise rushing water + sunlit Fresnel rim
                vec3 N = normalize(vNormal);
                vec3 V = normalize(vViewPos);
                float fresnel = pow(1.0 - abs(dot(N, V)), 2.2);
                vec3 waterCol = mix(vec3(0.08, 0.64, 0.90), vec3(0.38, 0.88, 0.98), streak1);
                vec3 col = mix(waterCol, vec3(0.95, 0.99, 1.0), foam);
                col += vec3(0.55, 0.92, 1.0) * fresnel * 0.35;

                // Feathered organic left/right edges so there is ZERO hard rectangular border!
                float edgeNoise = (streak2 - 0.5) * 0.14;
                float edgeX = smoothstep(0.0, 0.18, vUv.x + edgeNoise) * smoothstep(1.0, 0.82, vUv.x + edgeNoise);
                float edgeTop = 1.0 - smoothstep(0.94, 1.0, vUv.y);
                float alpha = edgeX * edgeTop * (0.72 + foam * 0.26);

                vec3 linCol = pow(max(col, 0.0), vec3(2.2));
                gl_FragColor = vec4(linCol, clamp(alpha, 0.0, 0.95));
            }
        `,
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide
    });
    const waterfall = new THREE.Mesh(wfGeo, wfMat);
    waterfall.position.set(0, 6.75, -18.8);
    root.add(waterfall);

    // Soft rising 3D waterfall mist spray puffs at the pond impact!
    const mistCanvas = document.createElement('canvas');
    mistCanvas.width = 64;
    mistCanvas.height = 64;
    const mctx = mistCanvas.getContext('2d');
    const mg = mctx.createRadialGradient(32, 32, 2, 32, 32, 32);
    mg.addColorStop(0, 'rgba(240, 252, 255, 0.72)');
    mg.addColorStop(0.5, 'rgba(185, 240, 255, 0.28)');
    mg.addColorStop(1, 'rgba(185, 240, 255, 0.0)');
    mctx.fillStyle = mg;
    mctx.fillRect(0, 0, 64, 64);
    const mistTex = new THREE.CanvasTexture(mistCanvas);

    const mistPuffs = [];
    for (let i = 0; i < 8; i++) {
        const sp = new THREE.Sprite(new THREE.SpriteMaterial({
            map: mistTex,
            transparent: true,
            depthWrite: false,
            opacity: 0.65
        }));
        const baseX = (i - 3.5) * 0.85;
        sp.position.set(baseX, 1.1, -15.6 + (i % 2) * 0.6);
        sp.scale.set(3.4, 2.8, 1);
        root.add(sp);
        mistPuffs.push({ sp, baseX, phase: i * 0.85 });
    }

    // 4. Interactive Fruit-Bearing SA2 Feathered Tropical Chao Palm Trees!
    const fruitTrees = [
        { x: -19, z: -2, hasFruit: true, cooldown: 0 },
        { x: 18,  z: -8, hasFruit: true, cooldown: 0 },
        { x: -16, z: 16, hasFruit: true, cooldown: 0 }
    ];
    const frondMat = new THREE.MeshStandardMaterial({
        map: textures.palmFrond,
        alphaTest: 0.42,
        roughness: 0.55,
        side: THREE.DoubleSide
    });
    const frondGeo = new THREE.PlaneGeometry(2.8, 6.4, 2, 8);
    const fPos = frondGeo.attributes.position;
    for (let i = 0; i < fPos.count; i++) {
        const x = fPos.getX(i);
        const y = fPos.getY(i);
        const t = (y + 3.2) / 6.4;
        const archZ = -Math.sin(t * Math.PI * 0.7) * 1.1 + t * t * 2.4;
        fPos.setXYZ(i, x, t * 6.4, archZ + Math.abs(x) * 0.16);
    }
    frondGeo.computeVertexNormals();

    for (const ft of fruitTrees) {
        const ty = getChaoGardenHeight(ft.x, ft.z);
        const tg = new THREE.Group();
        tg.position.set(ft.x, ty, ft.z);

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
        const crown = new THREE.Group();
        crown.position.set(cx, cy, 0);
        for (let i = 0; i < 10; i++) {
            const frond = new THREE.Mesh(frondGeo, frondMat);
            frond.rotation.order = 'YXZ';
            frond.rotation.y = (i / 10) * Math.PI * 2 + (i % 2) * 0.15;
            frond.rotation.x = Math.PI * (i % 2 === 0 ? 0.36 : 0.50);
            frond.castShadow = true;
            crown.add(frond);
        }
        tg.add(crown);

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

    // 4B. Cozy Garden Perimeter Bushes & Wildflowers
    const bushGeo = new THREE.IcosahedronGeometry(1.2, 1);
    bushGeo.scale(1.2, 0.8, 1.2);
    const bushMat = new THREE.MeshStandardMaterial({ color: 0x34C746, roughness: 0.75 });
    for (let i = 0; i < 22; i++) {
        const a = (i / 22) * Math.PI * 2;
        const bx = Math.cos(a) * (GARDEN_RADIUS - 10.5);
        const bz = Math.sin(a) * (GARDEN_RADIUS - 10.5);
        if (Math.hypot(bx - 20, bz - 12) < 9 || Math.hypot(bx, bz - 25) < 7) continue;
        const bush = new THREE.Mesh(bushGeo, bushMat);
        bush.position.set(bx, getChaoGardenHeight(bx, bz) + 0.45, bz);
        bush.scale.setScalar(0.85 + (i % 4) * 0.22);
        bush.castShadow = true;
        root.add(bush);
    }

    // 5. Whimsical SA2 Black Market Cottage Pavilion!
    const shopPos = new THREE.Vector3(20, getChaoGardenHeight(20, 12), 12);
    const shopGroup = buildBlackMarketCottage(textures);
    shopGroup.position.copy(shopPos);
    shopGroup.rotation.y = -Math.PI * 0.34;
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

    // 7. Authentic 3D Chao GLB Loader + Live Autonomous Chao Entity Manager!
    let chaoGlbTemplate = null;
    let lastSyncedList = [];
    const chaoEntities = [];
    const chaoContainer = new THREE.Group();
    root.add(chaoContainer);

    const gltfLoader = new GLTFLoader();
    gltfLoader.load('./assets/chao.glb', (gltf) => {
        const model = gltf.scene;
        // Hide the baked 'ground' plane inside chao.glb so Chao stand cleanly on the garden grass!
        model.traverse((obj) => {
            if (obj.isMesh) {
                const matName = obj.material && obj.material.name ? obj.material.name.toLowerCase() : '';
                if (matName.includes('ground')) {
                    obj.visible = false;
                } else {
                    obj.castShadow = true;
                    obj.receiveShadow = true;
                }
            }
        });
        model.updateMatrixWorld(true);
        // Measure only visible Chao body meshes
        const box = new THREE.Box3();
        model.traverse((obj) => {
            if (obj.isMesh && obj.visible) box.expandByObject(obj);
        });
        const size = new THREE.Vector3();
        box.getSize(size);
        const targetH = 1.95;
        const scale = size.y > 0.001 ? targetH / size.y : 1.0;
        model.scale.setScalar(scale);
        model.updateMatrixWorld(true);
        const sb = new THREE.Box3();
        model.traverse((obj) => {
            if (obj.isMesh && obj.visible) sb.expandByObject(obj);
        });
        const center = new THREE.Vector3();
        sb.getCenter(center);
        model.position.set(-center.x, -sb.min.y, -center.z);
        chaoGlbTemplate = model;
        if (lastSyncedList.length > 0) syncChaoList(lastSyncedList);
    });

    function buildChaoInstance(data) {
        const g = new THREE.Group();
        const pal = VARIANT_PALETTES[data.variant] || VARIANT_PALETTES.normal;

        // Glossy two-tone SA2 Chao Egg
        if (data.stage === 'egg') {
            const egg = new THREE.Mesh(
                new THREE.SphereGeometry(0.76, 18, 16),
                new THREE.MeshStandardMaterial({
                    map: makeEggTexture(pal.eggA, pal.eggB),
                    roughness: 0.24,
                    metalness: 0.05
                })
            );
            egg.scale.set(0.92, 1.28, 0.92);
            egg.position.y = 0.96;
            egg.castShadow = true;
            g.add(egg);
            g.userData.isEgg = true;
            return g;
        }

        const isHero = (data.alignment || 0) >= 25;
        const isDark = (data.alignment || 0) <= -25;
        const isAdult = data.stage === 'adult';
        const bodyTint = isHero ? 0xFFFDF5 : isDark ? 0x3B4258 : pal.body;
        const tipTint = isHero ? 0x38BDF8 : isDark ? 0xF43F5E : pal.tip;
        const wingTint = isHero ? 0xE0F2FE : isDark ? 0x9333EA : pal.wing;
        const ballTint = isHero ? 0x38BDF8 : isDark ? 0xF43F5E : pal.ball;

        if (chaoGlbTemplate) {
            const clone = chaoGlbTemplate.clone(true);
            clone.traverse((obj) => {
                if (!obj.isMesh || !obj.visible) return;
                const origMat = obj.material;
                if (!origMat) return;
                const m = origMat.clone();
                const name = (m.name || '').toLowerCase();
                // Preserve crisp SA2 Chao eyes untouched; tint body, belly, limbs, wings & emotion dot!
                if (name.includes('head') || name.includes('belly')) {
                    m.color.setHex(bodyTint);
                } else if (name.includes('feet') || name.includes('arm') || name.includes('tail')) {
                    m.color.setHex(tipTint);
                } else if (name.includes('wing')) {
                    m.color.setHex(wingTint);
                } else if (name.includes('dot')) {
                    m.color.setHex(ballTint);
                    if (m.emissive) {
                        m.emissive.setHex(ballTint);
                        m.emissiveIntensity = 0.45;
                    }
                }
                if (typeof m.metalness === 'number' && m.metalness > 0.2) m.metalness = 0.1;
                if (typeof m.roughness === 'number' && m.roughness < 0.3) m.roughness = 0.38;
                m.needsUpdate = true;
                obj.material = m;
            });

            const bodyWrap = new THREE.Group();
            bodyWrap.add(clone);
            if (isAdult) bodyWrap.scale.setScalar(1.18);
            g.add(bodyWrap);
            g.userData.bodyWrap = bodyWrap;

            // Hero Halo or Dark Spike accent above head!
            if (isHero) {
                const halo = new THREE.Mesh(
                    new THREE.TorusGeometry(0.42, 0.05, 8, 22),
                    new THREE.MeshStandardMaterial({ color: 0xFEF08A, emissive: 0xFACC15, emissiveIntensity: 0.7 })
                );
                halo.rotation.x = Math.PI / 2;
                halo.position.y = isAdult ? 2.55 : 2.18;
                g.add(halo);
                g.userData.accent = halo;
            } else if (isDark) {
                const spike = new THREE.Mesh(
                    new THREE.OctahedronGeometry(0.24, 0),
                    new THREE.MeshStandardMaterial({ color: 0xF43F5E, emissive: 0xE11D48, emissiveIntensity: 0.7 })
                );
                spike.position.y = isAdult ? 2.6 : 2.22;
                g.add(spike);
                g.userData.accent = spike;
            }

            if (data.hat) {
                const hat = createChaoHatMesh(data.hat);
                hat.position.set(0, isAdult ? 1.88 : 1.56, 0);
                g.add(hat);
            }
        }
        return g;
    }

    const hearts = [];
    const heartMat = new THREE.MeshBasicMaterial({ color: 0xFB7185 });

    function spawnHeart(x, y, z) {
        const h = new THREE.Mesh(new THREE.OctahedronGeometry(0.32, 0), heartMat);
        h.position.set(x + (Math.random() - 0.5) * 0.8, y + 2.2, z + (Math.random() - 0.5) * 0.8);
        root.add(h);
        hearts.push({ mesh: h, life: 1.1 });
    }

    function chaoVisualKey(d) {
        const tier = (d.alignment || 0) >= 25 ? 'H' : (d.alignment || 0) <= -25 ? 'D' : 'N';
        return `${d.stage}|${d.variant}|${d.hat || ''}|${tier}|${chaoGlbTemplate ? '1' : '0'}`;
    }

    function syncChaoList(chaoList) {
        lastSyncedList = chaoList || [];
        const existingById = new Map(chaoEntities.map((c) => [c.data.id, c]));
        const nextIds = new Set(lastSyncedList.map((d) => d.id));

        // Remove Chao no longer in list
        for (let i = chaoEntities.length - 1; i >= 0; i--) {
            if (!nextIds.has(chaoEntities[i].data.id)) {
                chaoContainer.remove(chaoEntities[i].mesh);
                chaoEntities.splice(i, 1);
            }
        }

        for (let i = 0; i < lastSyncedList.length; i++) {
            const data = lastSyncedList[i];
            const prev = existingById.get(data.id);
            const vKey = chaoVisualKey(data);

            // Fast path: if visual appearance hasn't changed (e.g. petting or stat gain), update data in-place with ZERO hitch!
            if (prev && prev.visualKey === vKey) {
                prev.data = data;
                continue;
            }

            if (prev) {
                chaoContainer.remove(prev.mesh);
                const idx = chaoEntities.indexOf(prev);
                if (idx >= 0) chaoEntities.splice(idx, 1);
            }

            const sx = prev ? prev.x : (Number.isFinite(data.pos_x) ? data.pos_x : (i - 1) * 5);
            const sz = prev ? prev.z : (Number.isFinite(data.pos_z) ? data.pos_z : 6 + (i % 3) * 3);
            const mesh = buildChaoInstance(data);
            const sy = getChaoGardenHeight(sx, sz);
            mesh.position.set(sx, sy, sz);
            chaoContainer.add(mesh);

            chaoEntities.push({
                data,
                visualKey: vKey,
                mesh,
                x: sx,
                y: sy,
                z: sz,
                yaw: prev ? prev.yaw : Math.random() * Math.PI * 2,
                targetX: sx,
                targetZ: sz,
                stateTimer: 1 + Math.random() * 3,
                moving: false,
                excitedTimer: prev ? prev.excitedTimer : 0
            });
        }
    }

    function celebrateChao(chaoId) {
        const c = chaoEntities.find((x) => x.data.id === chaoId);
        if (!c) return;
        c.excitedTimer = 1.4;
        for (let i = 0; i < 4; i++) {
            spawnHeart(c.x, c.y, c.z);
        }
    }

    return {
        root,
        pondWater,
        waterfall,
        fruitTrees,
        shopPos,
        portalPos,
        chaoEntities,
        syncChaoList,
        spawnHeart,
        celebrateChao,
        getHeight: getChaoGardenHeight,
        getNormal: getChaoGardenNormal,
        update(dt, time) {
            pondUniforms.uTime.value = time;
            wfUniforms.uTime.value = time;
            for (const m of mistPuffs) {
                const cycle = (time * 0.9 + m.phase) % 1.0;
                m.sp.position.y = 0.9 + cycle * 2.4;
                m.sp.position.x = m.baseX + Math.sin(time * 2.0 + m.phase) * 0.45;
                const sc = 2.4 + cycle * 2.2;
                m.sp.scale.set(sc, sc * 0.8, 1);
                m.sp.material.opacity = Math.sin(cycle * Math.PI) * 0.65;
            }
            pRing.rotation.z = time * 1.3;
            pDisc.material.opacity = 0.45 + Math.sin(time * 3.5) * 0.16;

            for (const ft of fruitTrees) {
                if (!ft.hasFruit) {
                    ft.cooldown -= dt;
                    if (ft.cooldown <= 0) {
                        ft.hasFruit = true;
                        ft.fruitGroup.visible = true;
                    }
                }
            }

            // Autonomous adorable 3D Chao AI (waddle, swim in pond, hop with joy when petted!)
            for (const c of chaoEntities) {
                if (c.excitedTimer > 0) c.excitedTimer -= dt;
                if (c.mesh.userData.isEgg) {
                    c.mesh.rotation.z = Math.sin(time * 3.2 + c.x) * 0.08;
                    continue;
                }

                c.stateTimer -= dt;
                if (c.stateTimer <= 0) {
                    c.moving = !c.moving;
                    c.stateTimer = c.moving ? (2.5 + Math.random() * 3.5) : (1.5 + Math.random() * 2.5);
                    if (c.moving) {
                        const ang = Math.random() * Math.PI * 2;
                        const rad = 5 + Math.random() * 22;
                        c.targetX = Math.cos(ang) * rad;
                        c.targetZ = Math.sin(ang) * rad;
                    }
                }

                if (c.moving) {
                    const dx = c.targetX - c.x;
                    const dz = c.targetZ - c.z;
                    const dist = Math.hypot(dx, dz);
                    if (dist < 1.2) {
                        c.moving = false;
                    } else {
                        const spd = 2.4 + Math.min(2.5, (c.data.run || 1) * 0.06);
                        c.x += (dx / dist) * spd * dt;
                        c.z += (dz / dist) * spd * dt;
                        c.yaw = Math.atan2(dx, dz);
                    }
                }

                const groundH = getChaoGardenHeight(c.x, c.z);
                const inPond = groundH < 0.5;
                const hop = c.excitedTimer > 0 ? Math.abs(Math.sin(time * 16)) * 0.85 : 0;
                const waddleBob = c.moving ? Math.abs(Math.sin(time * 11 + c.x)) * 0.16 : Math.sin(time * 3.2 + c.x) * 0.05;
                c.y = (inPond ? 0.32 + Math.sin(time * 4 + c.x) * 0.12 : groundH) + hop + waddleBob;
                c.mesh.position.set(c.x, c.y, c.z);
                c.mesh.rotation.y = c.yaw;

                if (c.mesh.userData.bodyWrap) {
                    c.mesh.userData.bodyWrap.rotation.z = c.moving ? Math.sin(time * 11 + c.x) * 0.12 : 0;
                }
                if (c.mesh.userData.accent) {
                    c.mesh.userData.accent.rotation.y = time * 2.2;
                }
            }

            // Floating 3D Hearts when petting Chao!
            for (let i = hearts.length - 1; i >= 0; i--) {
                const h = hearts[i];
                h.life -= dt;
                h.mesh.position.y += dt * 2.4;
                h.mesh.rotation.y += dt * 4;
                h.mesh.scale.setScalar(Math.max(0.01, h.life));
                if (h.life <= 0) {
                    root.remove(h.mesh);
                    hearts.splice(i, 1);
                }
            }
        }
    };
}
