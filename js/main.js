import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { createTextures } from './textures.js';
import { SoundEngine } from './audio.js';
import { buildGreenHillWorld, WORLD_RADIUS, getBiomeWeights, getBiomeName, WORLD_POIS, TIME_TRIAL_COURSES } from './world_greenhill.js';
import { buildChaoGardenWorld, GARDEN_RADIUS } from './world_chao.js';
import { createSonicModel } from './sonic3d.js';

// ============================================================================
// SONIC ADVENTURE WEB 3D SANDBOX + SA2 3D CHAO GARDEN — PS4+ WEBGL2 ENGINE
// 60Hz fixed timestep, true 3D slope momentum, HDR UnrealBloom post-processing,
// physical Rayleigh/Mie Sky, 3-tier 355u carpet grass, & Neon Postgres persistence
// ============================================================================

const canvas = document.getElementById('game-canvas');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 0.96;

const scene = new THREE.Scene();
const pmremGenerator = new THREE.PMREMGenerator(renderer);
scene.environment = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
scene.environmentIntensity = 0.56;
pmremGenerator.dispose();
const camera = new THREE.PerspectiveCamera(64, window.innerWidth / window.innerHeight, 0.25, 9600);

// PS4+ HDR Post-Processing Composer (4x MSAA HalfFloat target + selective UnrealBloom + ACES OutputPass!)
const rt = new THREE.WebGLRenderTarget(window.innerWidth, window.innerHeight, {
    type: THREE.HalfFloatType,
    samples: renderer.capabilities.isWebGL2 ? 4 : 0
});
const composer = new EffectComposer(renderer, rt);
composer.addPass(new RenderPass(scene, camera));
const bloomPass = new UnrealBloomPass(
    new THREE.Vector2(window.innerWidth, window.innerHeight),
    0.18, // Subtle PS4-era radiance on true HDR highlights only
    0.42,
    1.12  // Strictly > 1.1 so daylight surfaces never wash out
);
composer.addPass(bloomPass);
composer.addPass(new OutputPass());

const textures = createTextures();
const audio = new SoundEngine();

const greenHill = buildGreenHillWorld(scene, textures);
const chaoGarden = buildChaoGardenWorld(scene, textures);
chaoGarden.root.visible = false;
scene.background = new THREE.Color(0x1E86F8);
scene.fog = new THREE.FogExp2(0x7EC8FA, 0.00028);

const sonicModel = createSonicModel();
scene.add(sonicModel.root);
scene.add(sonicModel.shadowDisc);

// 3D Speed Particle Burst Pool (ring sparkles, spindash dust, homing cyan sparks!)
const fxParticles = [];
const fxGeo = new THREE.SphereGeometry(0.28, 6, 6);
function spawnFx(pos, color, count = 6, spread = 8, life = 0.45) {
    for (let i = 0; i < count; i++) {
        const mesh = new THREE.Mesh(fxGeo, new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.92 }));
        mesh.position.copy(pos);
        scene.add(mesh);
        fxParticles.push({
            mesh,
            vel: new THREE.Vector3(
                (Math.random() - 0.5) * spread,
                Math.random() * spread * 0.75 + 2,
                (Math.random() - 0.5) * spread
            ),
            life,
            maxLife: life
        });
    }
}

// --- SATISFYING SONIC BADNIK SOFT-EXPLOSION / POP VFX ---
const popPuffs = [];
const popRings = [];
const puffGeo = new THREE.SphereGeometry(0.95, 14, 12);
const shockGeo = new THREE.TorusGeometry(1.0, 0.14, 10, 28);

function spawnBadnikPop(pos) {
    // 1. Expanding luminous cyan-white shockwave ring!
    const ringMat = new THREE.MeshBasicMaterial({
        color: 0xBAE6FD,
        transparent: true,
        opacity: 0.92,
        blending: THREE.AdditiveBlending,
        depthWrite: false
    });
    const ringMesh = new THREE.Mesh(shockGeo, ringMat);
    ringMesh.position.copy(pos);
    ringMesh.rotation.x = Math.PI * 0.45;
    scene.add(ringMesh);
    popRings.push({ mesh: ringMesh, life: 0.42, maxLife: 0.42 });

    // 2. Soft billowing cartoon explosion cloud puffs (classic Sonic pop!)
    for (let i = 0; i < 9; i++) {
        const isCore = i === 0;
        const pMat = new THREE.MeshBasicMaterial({
            color: isCore ? 0xE0F7FF : (i % 2 === 0 ? 0xFFFFFF : 0xBAE6FD),
            transparent: true,
            opacity: isCore ? 0.95 : 0.85,
            depthWrite: false
        });
        const puff = new THREE.Mesh(puffGeo, pMat);
        puff.position.copy(pos);
        const ang = (i / 8) * Math.PI * 2 + Math.random() * 0.4;
        const spd = isCore ? 0.5 : 6.5 + Math.random() * 5.5;
        scene.add(puff);
        popPuffs.push({
            mesh: puff,
            vel: new THREE.Vector3(
                Math.cos(ang) * spd,
                isCore ? 2.5 : (2.5 + Math.random() * 6.0),
                Math.sin(ang) * spd
            ),
            startScale: isCore ? 1.4 : (0.7 + Math.random() * 0.45),
            endScale: isCore ? 3.2 : (2.4 + Math.random() * 0.9),
            life: isCore ? 0.34 : (0.48 + Math.random() * 0.18),
            maxLife: isCore ? 0.34 : 0.58
        });
    }

    // 3. Golden-white celebration sparks
    spawnFx(pos, 0xFEF08A, 10, 18, 0.52);
    spawnFx(pos, 0x38BDF8, 8, 15, 0.46);
}

// --- SA2 / SONIC HEROES LIGHT-BLUE MIST RIBBON TRAIL (Homing Attack & Spinball!) ---
const TRAIL_PTS = 30;
const trailPoints = [];
const trailPositions = new Float32Array(TRAIL_PTS * 2 * 3);
const trailUVs = new Float32Array(TRAIL_PTS * 2 * 2);
const trailIndices = [];
for (let i = 0; i < TRAIL_PTS; i++) {
    const u = i / (TRAIL_PTS - 1);
    trailUVs[i * 4 + 0] = u;
    trailUVs[i * 4 + 1] = 0;
    trailUVs[i * 4 + 2] = u;
    trailUVs[i * 4 + 3] = 1;
    if (i < TRAIL_PTS - 1) {
        const a = i * 2;
        trailIndices.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
    }
}
const trailGeo = new THREE.BufferGeometry();
trailGeo.setAttribute('position', new THREE.BufferAttribute(trailPositions, 3));
trailGeo.setAttribute('uv', new THREE.BufferAttribute(trailUVs, 2));
trailGeo.setIndex(trailIndices);

const trailUniforms = { uIntensity: { value: 0 } };
const trailMat = new THREE.ShaderMaterial({
    uniforms: trailUniforms,
    vertexShader: `
        varying vec2 vUv;
        void main() {
            vUv = uv;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
    `,
    fragmentShader: `
        uniform float uIntensity;
        varying vec2 vUv;
        void main() {
            // Soft misty cross-section: bright luminous cyan-white center fading smoothly at edges!
            float across = sin(vUv.y * 3.14159265);
            float softEdge = pow(across, 1.6);
            float coreBeam = pow(across, 5.0);
            // Smooth length fade from head (u=0) to mist tail (u=1)
            float along = pow(1.0 - vUv.x, 1.45) * smoothstep(0.0, 0.06, vUv.x);
            vec3 mistBlue = vec3(0.32, 0.80, 1.0);
            vec3 coreWhite = vec3(0.85, 0.97, 1.0);
            vec3 col = mix(mistBlue, coreWhite, coreBeam * 0.72);
            float alpha = softEdge * along * uIntensity;
            gl_FragColor = vec4(col * 1.15, clamp(alpha, 0.0, 0.88));
        }
    `,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide
});
const mistTrailMesh = new THREE.Mesh(trailGeo, trailMat);
mistTrailMesh.frustumCulled = false;
scene.add(mistTrailMesh);

const _tDir = new THREE.Vector3();
const _tCam = new THREE.Vector3();
const _tSide = new THREE.Vector3();
function updateMistTrail(dt, active, strong, headPos) {
    if (active) {
        trailPoints.unshift(headPos.clone());
        if (trailPoints.length > TRAIL_PTS) trailPoints.pop();
        const targetInt = strong ? 0.95 : 0.62;
        trailUniforms.uIntensity.value = THREE.MathUtils.lerp(trailUniforms.uIntensity.value, targetInt, Math.min(1, dt * 16));
    } else {
        trailUniforms.uIntensity.value = Math.max(0, trailUniforms.uIntensity.value - dt * 2.8);
        if (trailPoints.length > 0 && trailUniforms.uIntensity.value <= 0.01) {
            trailPoints.length = 0;
        }
    }

    if (trailPoints.length < 2 || trailUniforms.uIntensity.value <= 0.01) {
        mistTrailMesh.visible = false;
        return;
    }
    mistTrailMesh.visible = true;
    const baseWidth = strong ? 1.18 : 0.82;
    for (let i = 0; i < TRAIL_PTS; i++) {
        const idx = Math.min(i, trailPoints.length - 1);
        const p = trailPoints[idx];
        const prev = trailPoints[Math.max(0, idx - 1)];
        const next = trailPoints[Math.min(trailPoints.length - 1, idx + 1)];
        _tDir.subVectors(next, prev);
        if (_tDir.lengthSq() < 0.0001) _tDir.set(0, 1, 0);
        else _tDir.normalize();
        _tCam.subVectors(camera.position, p).normalize();
        _tSide.crossVectors(_tDir, _tCam);
        if (_tSide.lengthSq() < 0.0001) _tSide.set(1, 0, 0);
        else _tSide.normalize();

        const t = i / (TRAIL_PTS - 1);
        const halfW = baseWidth * (1.0 - t * 0.72);
        const vOff = i * 6;
        trailPositions[vOff + 0] = p.x - _tSide.x * halfW;
        trailPositions[vOff + 1] = p.y - _tSide.y * halfW;
        trailPositions[vOff + 2] = p.z - _tSide.z * halfW;
        trailPositions[vOff + 3] = p.x + _tSide.x * halfW;
        trailPositions[vOff + 4] = p.y + _tSide.y * halfW;
        trailPositions[vOff + 5] = p.z + _tSide.z * halfW;
    }
    trailGeo.attributes.position.needsUpdate = true;
}

// ============================================================================
// PERSISTENT ACCOUNT & CHAO STATE (Neon Postgres via /api/* + local fallback)
// ============================================================================
const LOCAL_KEY = 'sonic_utopia_3d_local_v1';
let accountState = {
    mode: 'loading',
    user: { player_tag: 'UTOPIA-GUEST', rings: 30, total_rings_earned: 30, top_speed: 0 },
    chao: [
        { id: 'local_1', name: 'Cheese', variant: 'normal', stage: 'child', alignment: 10, swim: 3, fly: 2, run: 4, power: 2, stamina: 12, happiness: 80, hunger: 85, hat: null, pos_x: -4, pos_z: 6 },
        { id: 'local_2', name: 'Pip', variant: 'sky', stage: 'egg', alignment: 0, swim: 1, fly: 1, run: 1, power: 1, stamina: 10, happiness: 70, hunger: 80, hat: null, pos_x: 5, pos_z: 5 }
    ],
    inventory: { fruit_garden: 2 },
    catalog: null
};

function saveLocalFallback() {
    try {
        localStorage.setItem(LOCAL_KEY, JSON.stringify({
            user: accountState.user,
            chao: accountState.chao,
            inventory: accountState.inventory
        }));
    } catch (_) {}
}

function loadLocalFallback() {
    try {
        const raw = localStorage.getItem(LOCAL_KEY);
        if (raw) {
            const parsed = JSON.parse(raw);
            if (parsed.user) accountState.user = parsed.user;
            if (Array.isArray(parsed.chao)) accountState.chao = parsed.chao;
            if (parsed.inventory) accountState.inventory = parsed.inventory;
        }
    } catch (_) {}
}

async function fetchAccountState() {
    try {
        const res = await fetch('/api/me', { credentials: 'include' });
        const data = await res.json();
        if (data && data.mode === 'postgres' && data.user) {
            accountState = data;
        } else {
            loadLocalFallback();
            if (data && data.catalog) accountState.catalog = data.catalog;
            accountState.mode = 'local';
        }
    } catch (_) {
        loadLocalFallback();
        accountState.mode = 'local';
    }
    chaoGarden.syncChaoList(accountState.chao);
    updateAccountHud();
}

async function bankRingsToServer(amount, topSpeed) {
    if (amount <= 0 && topSpeed <= (accountState.user.top_speed || 0)) return;
    if (accountState.mode === 'postgres') {
        try {
            const res = await fetch('/api/rings', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                credentials: 'include',
                body: JSON.stringify({ rings: amount, topSpeed })
            });
            const data = await res.json();
            if (res.ok && data.user) {
                accountState = data;
                chaoGarden.syncChaoList(accountState.chao);
                updateAccountHud();
                return;
            }
        } catch (_) {}
    }
    accountState.user.rings = (accountState.user.rings || 0) + amount;
    accountState.user.total_rings_earned = (accountState.user.total_rings_earned || 0) + amount;
    accountState.user.top_speed = Math.max(accountState.user.top_speed || 0, Math.floor(topSpeed));
    saveLocalFallback();
    updateAccountHud();
}

async function sendChaoAction(payload) {
    if (accountState.mode === 'postgres') {
        try {
            const res = await fetch('/api/chao/action', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                credentials: 'include',
                body: JSON.stringify(payload)
            });
            const data = await res.json();
            if (!res.ok) {
                showToast(data.error || 'Action failed');
                return false;
            }
            accountState = data;
            chaoGarden.syncChaoList(accountState.chao);
            updateAccountHud();
            renderChaoModal();
            return true;
        } catch (_) {
            showToast('Network error');
            return false;
        }
    }

    // Local fallback mirrors server logic
    const cat = accountState.catalog;
    if (payload.action === 'pet') {
        const c = accountState.chao.find((x) => x.id === payload.chaoId);
        if (c) { c.happiness = Math.min(100, (c.happiness || 60) + 10); c.alignment = Math.min(100, (c.alignment || 0) + 2); }
    } else if (payload.action === 'hatch') {
        const c = accountState.chao.find((x) => x.id === payload.chaoId);
        if (c) { c.stage = 'child'; c.happiness = Math.min(100, (c.happiness || 60) + 15); }
    } else if (payload.action === 'harvest') {
        accountState.inventory.fruit_garden = Math.min(25, (accountState.inventory.fruit_garden || 0) + 1);
    } else if (payload.action === 'buy' && cat) {
        const all = [...cat.eggs, ...cat.fruits, ...cat.hats];
        const item = all.find((x) => x.id === payload.itemId);
        if (!item || accountState.user.rings < item.price) { showToast('Not enough rings!'); return false; }
        accountState.user.rings -= item.price;
        if (item.variant) {
            if (accountState.chao.length >= 8) { accountState.user.rings += item.price; showToast('Garden full!'); return false; }
            accountState.chao.push({
                id: 'local_' + Date.now(), name: 'Mochi', variant: item.variant, stage: 'egg',
                alignment: 0, swim: 1, fly: 1, run: 1, power: 1, stamina: 10, happiness: 70, hunger: 80, hat: null,
                pos_x: (Math.random() - 0.5) * 16, pos_z: 3 + Math.random() * 10
            });
        } else {
            accountState.inventory[item.id] = (accountState.inventory[item.id] || 0) + 1;
        }
    } else if (payload.action === 'feed' && cat) {
        const c = accountState.chao.find((x) => x.id === payload.chaoId);
        const item = cat.fruits.find((x) => x.id === payload.itemId);
        if (!c || !item || !(accountState.inventory[item.id] > 0)) return false;
        accountState.inventory[item.id]--;
        if (['swim', 'fly', 'run', 'power', 'stamina'].includes(item.stat)) c[item.stat] = Math.min(99, (c[item.stat] || 1) + item.gain);
        if (item.stat === 'hero' || item.stat === 'dark') c.alignment = Math.max(-100, Math.min(100, (c.alignment || 0) + item.gain));
        c.hunger = Math.min(100, (c.hunger || 70) + (item.hunger || 25));
        c.happiness = Math.min(100, (c.happiness || 70) + (item.happiness || 8));
        if (c.stage === 'child' && (c.swim + c.fly + c.run + c.power + c.stamina) >= 35) c.stage = 'adult';
    } else if (payload.action === 'equip_hat') {
        const c = accountState.chao.find((x) => x.id === payload.chaoId);
        if (c) c.hat = payload.hatId || null;
    }
    saveLocalFallback();
    chaoGarden.syncChaoList(accountState.chao);
    updateAccountHud();
    renderChaoModal();
    return true;
}

// ============================================================================
// PLAYER & WORLD STATE
// ============================================================================
let currentMode = 'greenhill'; // 'greenhill' | 'chao'
let activeWorld = greenHill;
let sessionRings = 0;
let sessionTopSpeed = 0;
let portalCooldown = 0;

const player = {
    pos: new THREE.Vector3(0, greenHill.getHeight(0, 12), 12),
    vel: new THREE.Vector3(0, 0, 0),
    yaw: Math.PI, // Facing -Z straight toward the Giant 3D Loop & speed valley!
    turnRate: 0,
    horizSpeed: 0,
    grounded: true,
    rolling: false,
    ballAir: false,
    spindash: false,
    spindashCharge: 0,
    homingActive: false,
    homingTarget: null,
    homingLockTarget: null,
    homingUsed: false,
    homingTimer: 0,
    homingGrace: 0,
    inLoop: false,
    loopProgress: 0,
    loopSpeed: 0,
    loopCooldown: 0,
    hurtTimer: 0,
    invulnTimer: 0,
    runPhase: 0
};

// Dynamic Sonic Utopia Camera (yaw = 0 places camera at +Z looking toward -Z behind Sonic!)
const cam = {
    yaw: 0,
    pitch: 0.22,
    dist: 11.5,
    currentPos: new THREE.Vector3(0, 7.5, 24),
    lookTarget: new THREE.Vector3(0, 4, 12)
};

// ============================================================================
// UNIFIED DESKTOP + MOBILE (LANDSCAPE & PORTRAIT) INPUTS
// ============================================================================
const keys = {
    up: false, down: false, left: false, right: false,
    jump: false, jumpPressed: false,
    roll: false, rollPressed: false,
    camLeft: false, camRight: false,
    interactPressed: false,
    carryPressed: false
};
const stick = { active: false, id: null, startX: 0, startY: 0, x: 0, y: 0 };
const camDrag = { active: false, id: null, lastX: 0, lastY: 0 };

window.addEventListener('keydown', (e) => {
    audio.init();
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
        if (!document.getElementById('chao-modal').classList.contains('open')) e.preventDefault();
    }
    if (e.code === 'KeyW' || e.code === 'ArrowUp') keys.up = true;
    if (e.code === 'KeyS' || e.code === 'ArrowDown') keys.down = true;
    if (e.code === 'KeyA' || e.code === 'ArrowLeft') keys.left = true;
    if (e.code === 'KeyD' || e.code === 'ArrowRight') keys.right = true;
    if (e.code === 'KeyQ') keys.camLeft = true;
    if (e.code === 'KeyE') { keys.camRight = true; if (!e.repeat) keys.interactPressed = true; }
    if (e.code === 'KeyP' && !e.repeat) keys.interactPressed = true;
    if (e.code === 'KeyG' && !e.repeat) keys.carryPressed = true;
    if (e.code === 'Space' || e.code === 'KeyZ') {
        if (!keys.jump) keys.jumpPressed = true;
        keys.jump = true;
    }
    if (e.code === 'ShiftLeft' || e.code === 'ShiftRight' || e.code === 'KeyC' || e.code === 'KeyX') {
        if (!keys.roll) keys.rollPressed = true;
        keys.roll = true;
    }
});

window.addEventListener('keyup', (e) => {
    if (e.code === 'KeyW' || e.code === 'ArrowUp') keys.up = false;
    if (e.code === 'KeyS' || e.code === 'ArrowDown') keys.down = false;
    if (e.code === 'KeyA' || e.code === 'ArrowLeft') keys.left = false;
    if (e.code === 'KeyD' || e.code === 'ArrowRight') keys.right = false;
    if (e.code === 'KeyQ') keys.camLeft = false;
    if (e.code === 'KeyE') keys.camRight = false;
    if (e.code === 'Space' || e.code === 'KeyZ') keys.jump = false;
    if (e.code === 'ShiftLeft' || e.code === 'ShiftRight' || e.code === 'KeyC' || e.code === 'KeyX') keys.roll = false;
});

// Mouse drag on canvas to orbit camera cleanly on desktop
canvas.addEventListener('pointerdown', (e) => {
    audio.init();
    if (e.pointerType === 'mouse') {
        camDrag.active = true;
        camDrag.id = e.pointerId;
        camDrag.lastX = e.clientX;
        camDrag.lastY = e.clientY;
    }
});
window.addEventListener('pointermove', (e) => {
    if (camDrag.active && e.pointerId === camDrag.id) {
        const dx = e.clientX - camDrag.lastX;
        const dy = e.clientY - camDrag.lastY;
        camDrag.lastX = e.clientX;
        camDrag.lastY = e.clientY;
        cam.yaw -= dx * 0.0065;
        cam.pitch = THREE.MathUtils.clamp(cam.pitch + dy * 0.0045, 0.08, 0.65);
    }
});
window.addEventListener('pointerup', (e) => {
    if (camDrag.active && e.pointerId === camDrag.id) camDrag.active = false;
});

// Mobile Floating Left Thumbstick + Right-side Camera Swipe
const stickZone = document.getElementById('stick-zone');
const stickBase = document.getElementById('stick-base');
const stickKnob = document.getElementById('stick-knob');

function bindTouchControls() {
    stickZone.addEventListener('touchstart', (e) => {
        audio.init();
        if (stick.active) return;
        const t = e.changedTouches[0];
        stick.active = true;
        stick.id = t.identifier;
        stick.startX = t.clientX;
        stick.startY = t.clientY;
        stick.x = 0;
        stick.y = 0;
        stickBase.style.left = `${t.clientX}px`;
        stickBase.style.top = `${t.clientY}px`;
        stickBase.classList.add('active');
        stickKnob.style.transform = 'translate(-50%, -50%)';
        e.preventDefault();
    }, { passive: false });

    stickZone.addEventListener('touchmove', (e) => {
        if (!stick.active) return;
        for (const t of e.changedTouches) {
            if (t.identifier === stick.id) {
                const maxR = 46;
                let dx = t.clientX - stick.startX;
                let dy = t.clientY - stick.startY;
                const d = Math.hypot(dx, dy);
                if (d > maxR) { dx = (dx / d) * maxR; dy = (dy / d) * maxR; }
                stick.x = dx / maxR;
                stick.y = dy / maxR;
                stickKnob.style.transform = `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px))`;
                e.preventDefault();
                break;
            }
        }
    }, { passive: false });

    const endStick = (e) => {
        if (!stick.active) return;
        for (const t of e.changedTouches) {
            if (t.identifier === stick.id) {
                stick.active = false;
                stick.id = null;
                stick.x = 0;
                stick.y = 0;
                stickBase.classList.remove('active');
                stickKnob.style.transform = 'translate(-50%, -50%)';
                break;
            }
        }
    };
    stickZone.addEventListener('touchend', endStick);
    stickZone.addEventListener('touchcancel', endStick);

    // Right-side touch swipe to orbit camera smoothly on phone
    canvas.addEventListener('touchstart', (e) => {
        audio.init();
        if (camDrag.active) return;
        for (const t of e.changedTouches) {
            if (t.clientX > window.innerWidth * 0.42) {
                camDrag.active = true;
                camDrag.id = t.identifier;
                camDrag.lastX = t.clientX;
                camDrag.lastY = t.clientY;
                break;
            }
        }
    }, { passive: true });
    canvas.addEventListener('touchmove', (e) => {
        if (!camDrag.active) return;
        for (const t of e.changedTouches) {
            if (t.identifier === camDrag.id) {
                const dx = t.clientX - camDrag.lastX;
                const dy = t.clientY - camDrag.lastY;
                camDrag.lastX = t.clientX;
                camDrag.lastY = t.clientY;
                cam.yaw -= dx * 0.0075;
                cam.pitch = THREE.MathUtils.clamp(cam.pitch + dy * 0.0045, 0.08, 0.65);
                break;
            }
        }
    }, { passive: true });
    const endCam = (e) => {
        for (const t of e.changedTouches) {
            if (t.identifier === camDrag.id) { camDrag.active = false; camDrag.id = null; }
        }
    };
    canvas.addEventListener('touchend', endCam);
    canvas.addEventListener('touchcancel', endCam);

    // Tactile Action Buttons
    const bindBtn = (id, onDown, onUp) => {
        const el = document.getElementById(id);
        const down = (e) => { audio.init(); e.preventDefault(); el.classList.add('pressed'); onDown(); };
        const up = (e) => { e.preventDefault(); el.classList.remove('pressed'); if (onUp) onUp(); };
        el.addEventListener('pointerdown', down);
        el.addEventListener('pointerup', up);
        el.addEventListener('pointercancel', up);
        el.addEventListener('pointerleave', up);
    };
    bindBtn('btn-jump', () => { if (!keys.jump) keys.jumpPressed = true; keys.jump = true; }, () => { keys.jump = false; });
    bindBtn('btn-roll', () => { if (!keys.roll) keys.rollPressed = true; keys.roll = true; }, () => { keys.roll = false; });
    bindBtn('btn-interact', () => { keys.interactPressed = true; });
}
bindTouchControls();

// ============================================================================
// WORLD SWITCHING (Green Hill 3D Sandbox <-> SA2 3D Chao Garden)
// ============================================================================
async function switchWorld(targetMode) {
    if (targetMode === currentMode) return;
    audio.sfxPortal();

    // Bank any collected rings when leaving Green Hill!
    if (currentMode === 'greenhill' && (sessionRings > 0 || sessionTopSpeed > 0)) {
        const toBank = sessionRings;
        sessionRings = 0;
        await bankRingsToServer(toBank, sessionTopSpeed);
        if (toBank > 0) showToast(`+${toBank} Rings banked for your Chao!`);
    }

    currentMode = targetMode;
    activeWorld = currentMode === 'greenhill' ? greenHill : chaoGarden;
    greenHill.root.visible = currentMode === 'greenhill';
    chaoGarden.root.visible = currentMode === 'chao';
    if (currentMode !== 'chao') {
        carriedChaoId = null;
        carriedFruitKind = null;
        if (typeof sonicHeldFruit !== 'undefined') sonicHeldFruit.visible = false;
        if (typeof renderChaoStatCard === 'function') renderChaoStatCard(null);
    }

    if (currentMode === 'greenhill') {
        scene.background = new THREE.Color(0x1E86F8);
        scene.fog = new THREE.FogExp2(0x7EC8FA, 0.00028);
        player.pos.set(0, greenHill.getHeight(0, 12), 12);
        player.yaw = Math.PI;
        cam.yaw = 0;
        cam.currentPos.set(0, player.pos.y + 5.5, 24);
        audio.startBgm('greenhill');
    } else {
        scene.background = new THREE.Color(0x52C2FF);
        scene.fog = new THREE.FogExp2(0x96E2FF, 0.0011);
        player.pos.set(0, chaoGarden.getHeight(0, 12), 12);
        player.yaw = Math.PI;
        cam.yaw = 0;
        cam.currentPos.set(0, player.pos.y + 5.2, 21.5);
        chaoGarden.syncChaoList(accountState.chao);
        audio.startBgm('chao');
    }

    player.vel.set(0, 0, 0);
    player.grounded = true;
    player.rolling = false;
    player.spindash = false;
    player.homingActive = false;
    player.inLoop = false;
    player.activeLoop = null;
    portalCooldown = 2.0;

    updateModeUI();
}

// ============================================================================
// 3D HOMING ATTACK TARGET FINDER
// ============================================================================
function find3DHomingTarget() {
    if (currentMode !== 'greenhill' || player.grounded || player.homingUsed || player.homingActive || player.inLoop || player.hurtTimer > 0) {
        return null;
    }
    const fwdX = Math.sin(player.yaw);
    const fwdZ = Math.cos(player.yaw);
    let best = null;
    let bestScore = Infinity;

    for (const b of greenHill.badniks) {
        if (!b.alive) continue;
        const dx = b.x - player.pos.x;
        const dy = (b.y + 1.0) - (player.pos.y + 1.0);
        const dz = b.z - player.pos.z;
        const dist = Math.hypot(dx, dy, dz);
        if (dist > 38 || dist < 1.8) continue;
        const horiz = Math.max(0.001, Math.hypot(dx, dz));
        const dot = (dx / horiz) * fwdX + (dz / horiz) * fwdZ;
        if (dot < 0.15) continue; // Roughly in front of Sonic
        const score = dist - dot * 8;
        if (score < bestScore) {
            bestScore = score;
            best = b;
        }
    }
    return best;
}

// ============================================================================
// FIXED 60HZ PHYSICS UPDATE (SONIC UTOPIA MOMENTUM!)
// ============================================================================
const tmpNormal = new THREE.Vector3();
const tmpQuat = new THREE.Quaternion();
const upVec = new THREE.Vector3(0, 1, 0);

let nearestPrompt = null; // Contextual Chao Garden interaction prompt
let carriedChaoId = null;
let carriedFruitKind = null;
let inspectChaoEntity = null;
const chaoStatCardEl = document.getElementById('chao-stat-card');
let lastStatCardKey = '';

// Visual fruit mesh carried in front of Sonic when holding a fallen Garden Fruit!
const sonicHeldFruit = new THREE.Group();
{
    const fb = new THREE.Mesh(
        new THREE.SphereGeometry(0.42, 12, 10),
        new THREE.MeshStandardMaterial({ color: 0xFB7185, emissive: 0x9F1239, emissiveIntensity: 0.4, roughness: 0.24 })
    );
    const fl = new THREE.Mesh(
        new THREE.ConeGeometry(0.15, 0.34, 5),
        new THREE.MeshStandardMaterial({ color: 0x22C55E, roughness: 0.5 })
    );
    fl.position.set(0.12, 0.48, 0);
    fl.rotation.z = -0.8;
    sonicHeldFruit.add(fb, fl);
    sonicHeldFruit.position.set(0, 1.55, 1.25);
    sonicHeldFruit.visible = false;
    sonicModel.root.add(sonicHeldFruit);
}

chaoGarden.setOnChaoAteFruit((chaoData, kind) => {
    const c = accountState.chao.find((x) => x.id === chaoData.id);
    if (!c) return;
    const prevRun = c.run || 1;
    const prevFly = c.fly || 1;
    c.run = Math.min(99, prevRun + 1);
    c.fly = Math.min(99, prevFly + 1);
    c.stamina = Math.min(99, (c.stamina || 10) + 1);
    c.happiness = Math.min(100, (c.happiness || 70) + 12);
    c.hunger = Math.min(100, (c.hunger || 70) + 30);
    if (c.stage === 'child' && (c.swim + c.fly + c.run + c.power + c.stamina) >= 35) c.stage = 'adult';
    saveLocalFallback();
    chaoGarden.syncChaoList(accountState.chao);
    updateAccountHud();
    renderChaoModal();
    audio.sfxChaoHappy();

    if (prevRun < 5 && c.run >= 5) {
        showToast(`${c.name} learned to WALK! 🏃✨`);
    } else if (prevFly < 5 && c.fly >= 5) {
        showToast(`${c.name} GREW WINGS & can FLY! 🪽✨`);
    } else {
        showToast(`${c.name}: Omnomnom! +1 RUN & +1 FLY ♥`);
    }
});

function renderChaoStatCard(ce) {
    if (!chaoStatCardEl) return;
    if (currentMode !== 'chao' || !ce) {
        chaoStatCardEl.classList.remove('show');
        lastStatCardKey = '';
        return;
    }
    const d = ce.data;
    const isEgg = d.stage === 'egg';
    const isCarried = carriedChaoId === d.id;
    const canWalk = (d.run || 1) >= 5;
    const canFly = (d.fly || 1) >= 5;
    const stateLabel = isEgg
        ? '🥚 Ready to Hatch!'
        : isCarried
            ? '🤲 Being Carried'
            : ce.state === 'eating'
                ? '🍓 Omnomnom! Eating!'
                : ce.state === 'petted'
                    ? '♥ Happy & Petted!'
                    : ce.state === 'fly'
                        ? '🪽 Flying!'
                        : ce.state === 'walk'
                            ? '🏃 Walking'
                            : ce.state === 'crawl'
                                ? '🐾 Crawling (RUN 5 = Walk)'
                                : ce.state === 'seek_fruit'
                                    ? '👀 Heading to Fruit!'
                                    : (canFly ? '🪽 Resting · Winged' : canWalk ? '😊 Resting · Walker' : '😊 Resting · Crawler');
    const key = `${d.id}|${d.stage}|${d.run}|${d.fly}|${d.swim}|${d.power}|${d.stamina}|${d.happiness}|${stateLabel}|${isCarried}|${Boolean(carriedFruitKind)}`;
    if (key === lastStatCardKey) return;
    lastStatCardKey = key;

    const barRow = (lbl, val, col) => {
        const pct = Math.min(100, Math.round((val / 20) * 100));
        return `<div class="csc-row"><span class="csc-lbl">${lbl}</span><div class="csc-track"><div class="csc-fill" style="width:${pct}%;background:${col};"></div></div><span class="csc-val">${val}</span></div>`;
    };
    const tierBadge = isEgg ? 'EGG' : ((d.alignment || 0) >= 25 ? 'HERO' : (d.alignment || 0) <= -25 ? 'DARK' : d.stage.toUpperCase());
    chaoStatCardEl.innerHTML = `
        <div class="csc-head">
            <span class="csc-name">${d.name}</span>
            <span class="csc-badge">${tierBadge}</span>
        </div>
        ${barRow('RUN', d.run || 1, '#34D399')}
        ${barRow('FLY', d.fly || 1, '#C084FC')}
        ${barRow('SWIM', d.swim || 1, '#38BDF8')}
        ${barRow('PWR', d.power || 1, '#FB923C')}
        ${barRow('HP%', d.happiness || 70, '#FB7185')}
        <div class="csc-state">${stateLabel}</div>
        <div class="csc-actions">
            ${isEgg
                ? `<button class="csc-btn warm" data-csc="hatch">HATCH</button>`
                : carriedFruitKind
                    ? `<button class="csc-btn warm" data-csc="feed">GIVE FRUIT</button><button class="csc-btn" data-csc="pet">PET</button>`
                    : `<button class="csc-btn warm" data-csc="pet">PET</button><button class="csc-btn" data-csc="carry">${isCarried ? 'DROP' : 'PICK UP'}</button>`
            }
        </div>
    `;
    chaoStatCardEl.classList.add('show');
}

if (chaoStatCardEl) {
    chaoStatCardEl.addEventListener('pointerdown', (e) => {
        const btn = e.target.closest('[data-csc]');
        if (!btn) return;
        e.preventDefault();
        e.stopPropagation();
        audio.init();
        const act = btn.dataset.csc;
        if (act === 'pet' || act === 'hatch' || act === 'feed') keys.interactPressed = true;
        if (act === 'carry') keys.carryPressed = true;
    });
}

function stepPhysics(dt, time) {
    if (portalCooldown > 0) portalCooldown -= dt;
    if (player.loopCooldown > 0) player.loopCooldown -= dt;
    if (player.hurtTimer > 0) player.hurtTimer -= dt;
    if (player.invulnTimer > 0) player.invulnTimer -= dt;
    if (player.homingGrace > 0) player.homingGrace -= dt;

    // Keyboard camera orbit
    if (keys.camLeft) cam.yaw += 2.1 * dt;
    if (keys.camRight) cam.yaw -= 2.1 * dt;

    // Combine keyboard + floating virtual thumbstick into camera-relative movement vector
    let ix = (keys.right ? 1 : 0) - (keys.left ? 1 : 0);
    let iy = (keys.down ? 1 : 0) - (keys.up ? 1 : 0);
    if (stick.active && Math.hypot(stick.x, stick.y) > 0.12) {
        ix = stick.x;
        iy = stick.y;
    }
    const inputMag = Math.min(1, Math.hypot(ix, iy));

    // Camera forward (in XZ plane) & right vectors
    const camFwdX = -Math.sin(cam.yaw);
    const camFwdZ = -Math.cos(cam.yaw);
    const camRightX = Math.cos(cam.yaw);
    const camRightZ = -Math.sin(cam.yaw);

    const wishX = inputMag > 0.05 ? (camRightX * ix - camFwdX * iy) : 0;
    const wishZ = inputMag > 0.05 ? (camRightZ * ix - camFwdZ * iy) : 0;
    const wishLen = Math.hypot(wishX, wishZ);
    const dirX = wishLen > 0.001 ? wishX / wishLen : 0;
    const dirZ = wishLen > 0.001 ? wishZ / wishLen : 0;

    const isGarden = currentMode === 'chao';
    const TOP_RUN = isGarden ? 20 : 54;
    const MAX_SPEED = isGarden ? 28 : 96;
    const GRAVITY = 48;
    const JUMP_VEL = isGarden ? 23.5 : 34.5;

    // Progressive analog curve: gentle precision at light tilt, instant full response at full tilt
    const smoothInput = Math.pow(inputMag, 1.15);

    if (player.grounded) {
        player.homingActive = false;
        player.homingTarget = null;
        player.homingLockTarget = null;
        player.homingUsed = false;
        player.ballAir = false;

        activeWorld.getNormal(player.pos.x, player.pos.z, tmpNormal);

        // --- SPIN DASH (Hold Roll while slow + Tap Jump!) ---
        if (!isGarden && player.spindash) {
            player.vel.x *= 0.82;
            player.vel.z *= 0.82;
            if (inputMag > 0.15) {
                player.yaw = Math.atan2(dirX, dirZ);
            }
            if (keys.jumpPressed) {
                player.spindashCharge = Math.min(6, player.spindashCharge + 1.5);
                audio.sfxSpinRev(player.spindashCharge);
                spawnFx(player.pos, 0x7DD3FC, 5, 7, 0.28);
            }
            if (!keys.roll) {
                const launch = 50 + player.spindashCharge * 6.5;
                player.vel.x = Math.sin(player.yaw) * launch;
                player.vel.z = Math.cos(player.yaw) * launch;
                player.spindash = false;
                player.rolling = true;
                player.spindashCharge = 0;
                audio.sfxSpinRelease();
                spawnFx(player.pos, 0x7DD3FC, 12, 12, 0.35);
            }
        } else {
            const curSpeed = Math.hypot(player.vel.x, player.vel.z);

            // Enter Spin Dash or Roll
            if (!isGarden && keys.rollPressed) {
                if (curSpeed < 10) {
                    player.spindash = true;
                    player.spindashCharge = 1.5;
                    audio.sfxSpinRev(1.5);
                } else {
                    player.rolling = !player.rolling;
                }
            }
            if (!keys.roll && player.rolling && curSpeed < 10) {
                player.rolling = false;
            }

            // Exhilarating Sonic Utopia / Frontiers Slope Momentum!
            const slopeForce = player.rolling ? 58 : 26;
            player.vel.x += tmpNormal.x * slopeForce * dt;
            player.vel.z += tmpNormal.z * slopeForce * dt;

            if (inputMag > 0.08 && !player.rolling) {
                const targetYaw = Math.atan2(dirX, dirZ);
                let diff = targetYaw - player.yaw;
                while (diff > Math.PI) diff -= Math.PI * 2;
                while (diff < -Math.PI) diff += Math.PI * 2;

                // Snappy low-speed turning, confident smooth carving at high speed
                const turnSpeed = Math.max(5.5, 14.5 - curSpeed * 0.08);
                const stepYaw = THREE.MathUtils.clamp(diff, -turnSpeed * dt, turnSpeed * dt);
                player.turnRate = stepYaw / dt;
                player.yaw += stepYaw;

                const desiredTop = TOP_RUN * smoothInput;
                // Two-stage Sonic acceleration: instant punchy launch (0->26), brisk surge to full cruise (26->54)!
                const accelRate = isGarden ? 48 : (curSpeed < 26 ? 95 : 52);
                let alignSpeed = curSpeed;
                if (curSpeed < desiredTop) {
                    alignSpeed = Math.min(desiredTop, curSpeed + accelRate * dt);
                    // Kick up light sprint dust on rapid takeoff
                    if (!isGarden && curSpeed < 24 && Math.random() < 0.35) {
                        spawnFx(player.pos, 0xE2F8E8, 1, 3.5, 0.22);
                    }
                } else if (curSpeed > TOP_RUN) {
                    // Gently coast downhill/boost momentum so speed feels rewarding!
                    alignSpeed = Math.max(TOP_RUN, curSpeed - 4.2 * dt);
                }
                const blend = Math.min(1, dt * (curSpeed > 40 ? 11 : 18));
                player.vel.x = THREE.MathUtils.lerp(player.vel.x, Math.sin(player.yaw) * alignSpeed, blend);
                player.vel.z = THREE.MathUtils.lerp(player.vel.z, Math.cos(player.yaw) * alignSpeed, blend);
            } else if (player.rolling) {
                if (inputMag > 0.1) {
                    player.vel.x += dirX * 18 * dt;
                    player.vel.z += dirZ * 18 * dt;
                }
                const fric = Math.max(0, 1 - 0.32 * dt);
                player.vel.x *= fric;
                player.vel.z *= fric;
                if (curSpeed > 1) player.yaw = Math.atan2(player.vel.x, player.vel.z);
                player.turnRate *= 0.85;
            } else {
                // Crisp stop when releasing stick/keys
                const drag = Math.max(0, 1 - 7.8 * dt);
                player.vel.x *= drag;
                player.vel.z *= drag;
                if (Math.hypot(player.vel.x, player.vel.z) < 0.4) {
                    player.vel.x = 0;
                    player.vel.z = 0;
                }
                player.turnRate *= 0.78;
            }

            // High, Floaty-Crisp SA2 / Frontiers Jump with Uphill Slope Launch!
            if (keys.jumpPressed) {
                // Estimate upward terrain slope velocity so jumping while running uphill launches cleanly!
                const nextH = activeWorld.getHeight(player.pos.x + player.vel.x * 0.1, player.pos.z + player.vel.z * 0.1);
                const slopeUpVel = Math.max(0, (nextH - player.pos.y) / 0.1);
                player.grounded = false;
                player.ballAir = true;
                player.rolling = false;
                player.vel.y = JUMP_VEL + Math.min(12, slopeUpVel * 0.45);
                audio.sfxJump();
                spawnFx(player.pos, 0x38BDF8, 6, 7, 0.28);
            }
        }
    } else {
        // --- AIR CONTROL + 3D HOMING ATTACK / JUMP DASH ---
        const prevTarget = player.homingLockTarget;
        player.homingLockTarget = find3DHomingTarget();
        if (player.homingLockTarget && player.homingLockTarget !== prevTarget) {
            audio.sfxHomingLock();
        }

        if (!isGarden && !player.homingUsed && !player.homingActive && keys.jumpPressed) {
            player.homingUsed = true;
            player.ballAir = true;
            audio.sfxHomingDash();
            spawnFx(player.pos, 0x7DD3FC, 10, 10, 0.34);

            if (player.homingLockTarget) {
                player.homingActive = true;
                player.homingTarget = player.homingLockTarget;
                player.homingTimer = 0.55;
            } else {
                // Crisp forward Air Dash in glowing ball form!
                const cur = Math.hypot(player.vel.x, player.vel.z);
                const dashSpd = Math.min(MAX_SPEED, Math.max(48, cur + 14));
                if (inputMag > 0.15) player.yaw = Math.atan2(dirX, dirZ);
                player.vel.x = Math.sin(player.yaw) * dashSpd;
                player.vel.z = Math.cos(player.yaw) * dashSpd;
                player.vel.y = Math.max(player.vel.y, 7.5);
            }
        }

        if (player.homingActive) {
            player.homingTimer -= dt;
            const tgt = player.homingTarget;
            if (!tgt || !tgt.alive || player.homingTimer <= 0) {
                player.homingActive = false;
                player.homingTarget = null;
                player.homingGrace = 0.15;
            } else {
                const dx = tgt.x - player.pos.x;
                const dy = (tgt.y + 1.0) - (player.pos.y + 0.8);
                const dz = tgt.z - player.pos.z;
                const dist = Math.max(0.01, Math.hypot(dx, dy, dz));
                const hSpd = 82;
                player.vel.set((dx / dist) * hSpd, (dy / dist) * hSpd, (dz / dist) * hSpd);
                player.yaw = Math.atan2(dx, dz);
                if (Math.random() < 0.85) spawnFx(new THREE.Vector3(player.pos.x, player.pos.y + 1.05, player.pos.z), 0x7DD3FC, 1, 2.5, 0.28);
            }
        } else {
            // Snappy Frontiers / SA2 air steering so platform & hill landings feel awesome!
            if (inputMag > 0.08) {
                const airAccel = 42 * dt;
                player.vel.x += dirX * airAccel;
                player.vel.z += dirZ * airAccel;
                const sp = Math.hypot(player.vel.x, player.vel.z);
                if (sp > 2) player.yaw = Math.atan2(player.vel.x, player.vel.z);
            } else {
                player.vel.x *= Math.max(0, 1 - 1.0 * dt);
                player.vel.z *= Math.max(0, 1 - 1.0 * dt);
            }
            // Gentle variable jump cut so quick taps still get great air time!
            if (!keys.jump && player.vel.y > 20) {
                player.vel.y = THREE.MathUtils.lerp(player.vel.y, 20, Math.min(1, dt * 12));
            }
            player.vel.y -= GRAVITY * dt;
        }
    }

    // Clamp max horizontal speed
    const hSpd = Math.hypot(player.vel.x, player.vel.z);
    if (hSpd > MAX_SPEED) {
        const s = MAX_SPEED / hSpd;
        player.vel.x *= s;
        player.vel.z *= s;
    }
    player.horizSpeed = Math.hypot(player.vel.x, player.vel.z);
    if (currentMode === 'greenhill' && player.horizSpeed > sessionTopSpeed) {
        sessionTopSpeed = Math.floor(player.horizSpeed * 1.4);
    }

    // Integrate 3D position
    const prevY = player.pos.y;
    player.pos.addScaledVector(player.vel, dt);

    // Keep player inside island / garden boundary smoothly
    const maxR = isGarden ? GARDEN_RADIUS - 7 : WORLD_RADIUS - 18;
    const distOrigin = Math.hypot(player.pos.x, player.pos.z);
    if (distOrigin > maxR) {
        const nx = player.pos.x / distOrigin;
        const nz = player.pos.z / distOrigin;
        player.pos.x = nx * maxR;
        player.pos.z = nz * maxR;
        const outward = player.vel.x * nx + player.vel.z * nz;
        if (outward > 0) {
            player.vel.x -= nx * outward * 1.15;
            player.vel.z -= nz * outward * 1.15;
        }
    }

    // --- ROCK-SOLID GROUND & SKY PLATFORM COLLISION (NEVER JUMP THROUGH TERRAIN!) ---
    let groundY = activeWorld.getHeight(player.pos.x, player.pos.z);
    let onPlatform = false;
    if (currentMode === 'greenhill') {
        for (const p of greenHill.platforms) {
            if (Math.abs(player.pos.x - p.x) <= p.w * 0.52 && Math.abs(player.pos.z - p.z) <= p.d * 0.52) {
                if (prevY >= p.y - 1.2 && player.vel.y <= 0 && player.pos.y <= p.y + 0.6) {
                    groundY = Math.max(groundY, p.y);
                    onPlatform = true;
                }
            }
        }
    }

    if (player.homingActive) {
        if (player.pos.y < groundY) player.pos.y = groundY;
    } else if (player.grounded) {
        const drop = player.pos.y - groundY;
        // Only launch off steep crests when going genuinely fast (> 36); otherwise hug hills smoothly!
        if (drop > 2.2 && player.horizSpeed > 36) {
            player.grounded = false;
            player.vel.y = Math.max(player.vel.y, Math.min(12, player.horizSpeed * 0.14));
        } else if (drop > 3.2) {
            player.grounded = false;
        } else {
            player.pos.y = groundY;
            player.vel.y = 0;
        }
    } else {
        // NEVER allow Sonic to clip below terrain even while jumping up a steep hill!
        if (player.pos.y <= groundY) {
            player.pos.y = groundY;
            if (player.vel.y <= 2.5) {
                player.vel.y = 0;
                player.grounded = true;
                player.ballAir = false;
                player.homingUsed = false;
                if (!keys.roll) player.rolling = false;
            }
        }
    }

    // --- GREEN HILL INTERACTIONS ---
    if (currentMode === 'greenhill') {
        // 1. Speed Dash Panels
        for (const dp of greenHill.dashPads) {
            if (dp.cooldown <= 0 && Math.hypot(player.pos.x - dp.x, player.pos.z - dp.z) < 4.5 && Math.abs(player.pos.y - dp.y) < 3.5) {
                dp.cooldown = 0.5;
                const boost = Math.max(dp.power, player.horizSpeed + 12);
                player.vel.x = dp.dirX * boost;
                player.vel.z = dp.dirZ * boost;
                player.yaw = Math.atan2(dp.dirX, dp.dirZ);
                audio.sfxDashPad();
                spawnFx(player.pos, 0xFACC15, 10, 10, 0.35);
            }
        }

        // 3. Red & Yellow Springs
        for (const sp of greenHill.springs) {
            if (sp.cooldown <= 0 && Math.hypot(player.pos.x - sp.x, player.pos.z - sp.z) < 2.6 && Math.abs(player.pos.y - sp.y) < 3.0) {
                sp.cooldown = 0.35;
                player.grounded = false;
                player.ballAir = player.rolling; // Classic upright spring launch unless rolling!
                player.vel.y = sp.power;
                player.homingUsed = false;
                audio.sfxSpring();
                spawnFx(player.pos, 0xEF4444, 8, 9, 0.3);
            }
        }

        // 4. Collect 3D Golden Rings
        for (const r of greenHill.rings) {
            if (!r.collected && Math.hypot(player.pos.x - r.x, (player.pos.y + 1.1) - r.y, player.pos.z - r.z) < 2.5) {
                r.collected = true;
                r.respawnTimer = 28;
                r.mesh.visible = false;
                sessionRings++;
                audio.sfxRing();
                spawnFx(r.mesh.position, 0xFFD700, 4, 6, 0.3);
            }
        }

        // 5. 3D Badnik Collisions (Spinball / Homing Attack pop, Chain Combo & Outpost Guard Tracking!)
        if (comboTimer > 0) {
            comboTimer -= dt;
            if (comboTimer <= 0) comboCount = 0;
        }
        const isHoming = player.homingActive || player.homingGrace > 0;
        const attacking = player.rolling || player.spindash || player.ballAir || isHoming || (!player.grounded && player.vel.y < -2);
        for (const b of greenHill.badniks) {
            if (!b.alive) continue;
            const hitR = isHoming ? 4.0 : (b.isElite ? 3.2 : 2.6);
            if (Math.hypot(player.pos.x - b.x, (player.pos.y + 1.0) - (b.y + 1.0), player.pos.z - b.z) < hitR) {
                if (attacking) {
                    b.alive = false;
                    b.respawnTimer = 18;
                    b.mesh.visible = false;
                    if (b.warnRing) b.warnRing.visible = false;

                    // Homing Chain Combo Multiplier (x1 -> x5)!
                    comboCount = Math.min(10, comboCount + 1);
                    comboTimer = 4.5;
                    const mult = Math.min(5, Math.max(1, Math.ceil(comboCount / 1.5)));
                    const bonus = 3 * mult;
                    sessionRings += bonus;
                    audio.sfxPop();
                    const popCenter = new THREE.Vector3(b.x, b.y + 1.2, b.z);
                    spawnBadnikPop(popCenter);
                    if (greenHill.spawnFreedFlicky) greenHill.spawnFreedFlicky(popCenter);

                    if (b.outpostId) {
                        const op = greenHill.outposts.find((o) => o.id === b.outpostId);
                        if (op && !op.cleared) {
                            const rem = op.guards.filter((g) => g.alive).length;
                            if (rem === 0) {
                                op.shieldDown = true;
                                op.shield.visible = false;
                                showToast(`🛡️ ${op.name}: SHIELD DOWN! Smash the Capsule!`);
                            } else {
                                showToast(`🛡️ Elite Guard Down! ${rem} left!`);
                            }
                        }
                    } else if (mult >= 2) {
                        showToast(`COMBO ×${mult}! +${bonus} Rings!`);
                    }

                    if (isHoming || !player.grounded) {
                        player.homingActive = false;
                        player.homingTarget = null;
                        player.homingUsed = false; // Chain Homing Attacks!
                        player.homingGrace = 0;
                        player.grounded = false;
                        player.ballAir = true;
                        player.vel.y = 28;
                        player.vel.x *= 0.45;
                        player.vel.z *= 0.45;
                    }
                } else if (player.invulnTimer <= 0) {
                    const lost = Math.min(sessionRings, b.isElite ? 15 : 10);
                    sessionRings -= lost;
                    comboCount = 0;
                    comboTimer = 0;
                    player.hurtTimer = 0.65;
                    player.invulnTimer = 2.0;
                    player.grounded = false;
                    player.vel.y = 18;
                    player.vel.x = -Math.sin(player.yaw) * 16;
                    player.vel.z = -Math.cos(player.yaw) * 16;
                    audio.sfxHurt();
                    spawnFx(player.pos, 0xFFD700, 12, 16, 0.6);
                    showToast(lost > 0 ? `OUCH! -${lost} Rings!` : 'Watch out! Attack with Homing/Spin!');
                }
            }
        }

        // 5B. Enemy Plasma Projectile Hits (from attacking Buzz Bombers!)
        for (let i = greenHill.enemyProjectiles.length - 1; i >= 0; i--) {
            const pr = greenHill.enemyProjectiles[i];
            if (Math.hypot(player.pos.x - pr.x, (player.pos.y + 1.2) - pr.y, player.pos.z - pr.z) < 2.1) {
                greenHill.root.remove(pr.mesh);
                greenHill.enemyProjectiles.splice(i, 1);
                if (player.invulnTimer <= 0) {
                    const lost = Math.min(sessionRings, 12);
                    sessionRings -= lost;
                    comboCount = 0;
                    comboTimer = 0;
                    player.hurtTimer = 0.65;
                    player.invulnTimer = 1.9;
                    player.grounded = false;
                    player.vel.y = 16;
                    audio.sfxHurt();
                    spawnFx(player.pos, 0xFF3B30, 10, 14, 0.55);
                    showToast(lost > 0 ? `ZAPPED! -${lost} Rings!` : 'Dodged/Zapped! Watch for Buzz Bombers!');
                }
            }
        }

        // 5C. Vertical Exploration RED STAR RINGS (20 total, 5 per biome!)
        for (const rs of greenHill.redStarRings) {
            if (rs.collected) continue;
            if (Math.hypot(player.pos.x - rs.x, (player.pos.y + 1.2) - rs.y, player.pos.z - rs.z) < 3.4) {
                rs.collected = true;
                rs.mesh.visible = false;
                progressState.redStars[rs.id] = true;
                saveProgress();
                sessionRings += 25;
                audio.sfxChaoHappy();
                spawnFx(new THREE.Vector3(rs.x, rs.y, rs.z), 0xEF4444, 14, 16, 0.7);
                const biomeStars = greenHill.redStarRings.filter((x) => x.biome === rs.biome);
                const found = biomeStars.filter((x) => x.collected).length;
                if (found === biomeStars.length) {
                    sessionRings += 100;
                    showToast(`★ ALL ${found}/5 ${rs.biome.toUpperCase()} RED STARS! +125 RINGS!`);
                } else {
                    showToast(`★ RED STAR RING (${found}/5 ${rs.biome.toUpperCase()})! +25 Rings!`);
                }
                updateRedStarHud();
            }
        }

        // 5D. Guarded EGG CAPSULE OUTPOSTS (Smash once all elite guards are defeated!)
        for (const op of greenHill.outposts) {
            if (op.cleared) continue;
            const d = Math.hypot(player.pos.x - op.x, player.pos.z - op.z);
            if (d < 7.2 && Math.abs(player.pos.y - op.y) < 12) {
                if (!op.shieldDown) {
                    if (player.invulnTimer <= 0 && d < 6.4) {
                        const rem = op.guards.filter((g) => g.alive).length;
                        player.vel.x = (player.pos.x - op.x) * 3.5;
                        player.vel.z = (player.pos.z - op.z) * 3.5;
                        showToast(`🛡️ Shield locked! Defeat ${rem} guard${rem === 1 ? '' : 's'}!`);
                    }
                } else if (attacking || player.horizSpeed > 18) {
                    op.cleared = true;
                    op.mesh.visible = false;
                    progressState.outposts[op.id] = true;
                    saveProgress();
                    sessionRings += 50;
                    audio.sfxChaoHappy();
                    const center = new THREE.Vector3(op.x, op.y + 4, op.z);
                    spawnBadnikPop(center);
                    for (let f = 0; f < 8; f++) {
                        if (greenHill.spawnFreedFlicky) greenHill.spawnFreedFlicky(center);
                    }
                    showToast(`💥 ${op.name} CLEARED! +50 Rings & 8 Flickies!`);
                }
            }
        }

        // 5E. Biome TIME TRIAL COURSES (Start Gate -> Boost Checkpoints -> Finish Gate!)
        if (activeTrial) {
            activeTrial.elapsedMs += dt * 1000;
            const course = activeTrial.course;
            const cpIdx = activeTrial.cpIdx;
            if (cpIdx < course.cpGates.length) {
                const gt = course.cpGates[cpIdx];
                if (Math.hypot(player.pos.x - gt.x, player.pos.z - gt.z) < 11.5) {
                    gt.beam.visible = false;
                    activeTrial.cpIdx++;
                    if (activeTrial.cpIdx < course.cpGates.length) {
                        course.cpGates[activeTrial.cpIdx].beam.visible = true;
                    } else {
                        course.finishGate.beam.visible = true;
                    }
                    // Speed boost ring kick!
                    const boostSpd = Math.max(player.horizSpeed, 78);
                    player.vel.x = Math.sin(player.yaw) * boostSpd;
                    player.vel.z = Math.cos(player.yaw) * boostSpd;
                    audio.sfxRing();
                    showToast(`CHECKPOINT ${activeTrial.cpIdx}/${course.cpGates.length}! BOOST!`);
                }
            } else {
                const fin = course.finishGate;
                if (Math.hypot(player.pos.x - fin.x, player.pos.z - fin.z) < 12.5) {
                    fin.beam.visible = false;
                    const finishMs = Math.round(activeTrial.elapsedMs);
                    const finishedCourse = course;
                    activeTrial = null;
                    handleTimeTrialFinish(finishedCourse, finishMs);
                }
            }
        } else {
            for (const c of greenHill.timeTrials) {
                if (Math.hypot(player.pos.x - c.startGate.x, player.pos.z - c.startGate.z) < 9.5) {
                    c.cpGates.forEach((g, idx) => { g.beam.visible = idx === 0; });
                    c.finishGate.beam.visible = false;
                    activeTrial = { course: c, elapsedMs: 0, cpIdx: 0 };
                    audio.sfxRing();
                    showToast(`⏱️ ${c.name} STARTED! Hit all Boost Gates!`);
                    break;
                }
            }
        }

        // 6. Chao Garden Warp Portal
        if (portalCooldown <= 0 && Math.hypot(player.pos.x - greenHill.portalPos.x, player.pos.z - greenHill.portalPos.z) < 3.6) {
            switchWorld('chao');
            return;
        }
    } else {
        // --- 3D CHAO GARDEN INTERACTIONS ---
        nearestPrompt = null;
        if (player.pettingTimer > 0) player.pettingTimer = Math.max(0, player.pettingTimer - dt);

        // Check nearest Chao (wider radius 7.8u for stat card inspection!)
        let closestChao = null;
        let closestDist = 7.8;
        for (const c of chaoGarden.chaoEntities) {
            if (carriedChaoId && c.data.id === carriedChaoId) {
                closestChao = c;
                closestDist = 0;
                break;
            }
            const d = Math.hypot(player.pos.x - c.x, player.pos.z - c.z);
            if (d < closestDist) { closestDist = d; closestChao = c; }
        }
        inspectChaoEntity = closestChao;

        // Check nearest grounded dropped Fruit on the grass
        let nearFruit = null;
        let nearFruitDist = 4.2;
        for (const df of chaoGarden.droppedFruits) {
            if (!df.grounded) continue;
            const d = Math.hypot(player.pos.x - df.x, player.pos.z - df.z);
            if (d < nearFruitDist) { nearFruitDist = d; nearFruit = df; }
        }

        // Check Black Market Cottage Pavilion
        const shopDist = Math.hypot(player.pos.x - chaoGarden.shopPos.x, player.pos.z - chaoGarden.shopPos.z);

        // Check Fruit Palm Trees
        let nearTree = null;
        for (const ft of chaoGarden.fruitTrees) {
            if (ft.hasFruit && Math.hypot(player.pos.x - ft.x, player.pos.z - ft.z) < 5.2) {
                nearTree = ft;
                break;
            }
        }

        const nearChaoInteract = closestChao && closestDist < 5.8;

        if (carriedChaoId) {
            const cc = chaoGarden.chaoEntities.find((x) => x.data.id === carriedChaoId);
            nearestPrompt = {
                type: 'drop_chao',
                chao: cc ? cc.data : null,
                label: cc ? `SET DOWN ${cc.data.name.toUpperCase()} [G]` : 'SET DOWN CHAO [G]'
            };
        } else if (carriedFruitKind && nearChaoInteract && closestChao.data.stage !== 'egg') {
            nearestPrompt = {
                type: 'hand_fruit',
                chao: closestChao.data,
                label: `GIVE FRUIT TO ${closestChao.data.name.toUpperCase()} [E]`
            };
        } else if (carriedFruitKind) {
            nearestPrompt = { type: 'drop_fruit', label: 'DROP FRUIT [G]' };
        } else if (nearFruit) {
            nearestPrompt = { type: 'pickup_fruit', fruit: nearFruit, label: 'PICK UP FRUIT [E/G]' };
        } else if (nearChaoInteract) {
            nearestPrompt = {
                type: closestChao.data.stage === 'egg' ? 'hatch' : 'pet',
                chao: closestChao.data,
                label: closestChao.data.stage === 'egg'
                    ? `HATCH ${closestChao.data.name.toUpperCase()} [E]`
                    : `PET ${closestChao.data.name.toUpperCase()} [E] · CARRY [G]`
            };
        } else if (shopDist < 9.5) {
            nearestPrompt = { type: 'shop', label: 'OPEN BLACK MARKET [E]' };
        } else if (nearTree) {
            nearestPrompt = { type: 'tree', tree: nearTree, label: 'SHAKE FRUIT TREE [E]' };
        }

        // Handle Carry / Drop ([G] key or Stat Card button)
        if (keys.carryPressed) {
            if (carriedChaoId) {
                const cc = chaoGarden.chaoEntities.find((x) => x.data.id === carriedChaoId);
                carriedChaoId = null;
                if (cc) {
                    const dx = player.pos.x + Math.sin(player.yaw) * 2.2;
                    const dz = player.pos.z + Math.cos(player.yaw) * 2.2;
                    cc.x = dx;
                    cc.z = dz;
                    cc.y = chaoGarden.getHeight(dx, dz);
                    showToast(`Set ${cc.data.name} down gently!`);
                }
            } else if (carriedFruitKind) {
                const dx = player.pos.x + Math.sin(player.yaw) * 2.0;
                const dz = player.pos.z + Math.cos(player.yaw) * 2.0;
                chaoGarden.dropFruitAt(dx, dz, carriedFruitKind);
                carriedFruitKind = null;
                showToast('Dropped Garden Fruit! Chao may eat it!');
            } else if (nearFruit) {
                carriedFruitKind = nearFruit.kind || 'fruit_garden';
                chaoGarden.removeDroppedFruit(nearFruit);
                audio.sfxRing();
                showToast('Picked up Garden Fruit! Bring to a Chao!');
            } else if (nearChaoInteract && closestChao.data.stage !== 'egg') {
                carriedChaoId = closestChao.data.id;
                audio.sfxChaoHappy();
                showToast(`Holding ${closestChao.data.name}! Press [G] to set down.`);
            }
        }

        // Handle Interact / Pet / Hand Fruit / Shake Tree ([E]/[P] or prompt tap)
        if (keys.interactPressed && nearestPrompt) {
            if (nearestPrompt.type === 'hatch') {
                audio.sfxChaoHappy();
                chaoGarden.celebrateChao(nearestPrompt.chao.id);
                sendChaoAction({ action: 'hatch', chaoId: nearestPrompt.chao.id });
                showToast(`${nearestPrompt.chao.name} hatched!`);
            } else if (nearestPrompt.type === 'pet') {
                audio.sfxChaoHappy();
                player.pettingTimer = 1.05;
                chaoGarden.celebrateChao(nearestPrompt.chao.id);
                sendChaoAction({ action: 'pet', chaoId: nearestPrompt.chao.id });
                showToast(`Petted ${nearestPrompt.chao.name}! ♥`);
            } else if (nearestPrompt.type === 'hand_fruit') {
                const kind = carriedFruitKind;
                carriedFruitKind = null;
                if (chaoGarden.startChaoEating(nearestPrompt.chao.id, kind)) {
                    audio.sfxChaoHappy();
                    showToast(`${nearestPrompt.chao.name}: Omnomnom! 🍓`);
                }
            } else if (nearestPrompt.type === 'pickup_fruit') {
                carriedFruitKind = nearestPrompt.fruit.kind || 'fruit_garden';
                chaoGarden.removeDroppedFruit(nearestPrompt.fruit);
                audio.sfxRing();
                showToast('Picked up Garden Fruit! Bring to a Chao!');
            } else if (nearestPrompt.type === 'drop_chao') {
                const cc = chaoGarden.chaoEntities.find((x) => x.data.id === carriedChaoId);
                carriedChaoId = null;
                if (cc) showToast(`Set ${cc.data.name} down gently!`);
            } else if (nearestPrompt.type === 'shop') {
                openChaoModal('shop');
            } else if (nearestPrompt.type === 'tree') {
                if (chaoGarden.shakeFruitTree(nearestPrompt.tree)) {
                    audio.sfxRing();
                    showToast('Shook the palm! Fruits fell to the ground! 🍓');
                }
            }
        }

        // Sync carried visual flags for Sonic
        sonicHeldFruit.visible = Boolean(carriedFruitKind);
        player.carrying = Boolean(carriedChaoId || carriedFruitKind);

        // Return to Green Hill Portal
        if (portalCooldown <= 0 && Math.hypot(player.pos.x - chaoGarden.portalPos.x, player.pos.z - chaoGarden.portalPos.z) < 3.4) {
            switchWorld('greenhill');
            return;
        }
    }

    // --- UPDATE 3D SONIC TRANSFORM & SHADOW ---
    sonicModel.root.position.copy(player.pos);
    if (player.grounded && !onPlatform) {
        activeWorld.getNormal(player.pos.x, player.pos.z, tmpNormal);
        tmpQuat.setFromUnitVectors(upVec, tmpNormal);
        const yawQuat = new THREE.Quaternion().setFromAxisAngle(upVec, player.yaw);
        sonicModel.root.quaternion.slerp(tmpQuat.multiply(yawQuat), Math.min(1, dt * 14));
    } else {
        const yawQuat = new THREE.Quaternion().setFromAxisAngle(upVec, player.yaw);
        sonicModel.root.quaternion.slerp(yawQuat, Math.min(1, dt * 12));
    }
    sonicModel.root.visible = !(player.invulnTimer > 0 && Math.floor(time * 18) % 2 === 0);
    sonicModel.animate(dt, player, time);

    // Contact shadow right on the terrain below Sonic
    sonicModel.shadowDisc.visible = true;
    sonicModel.shadowDisc.position.set(player.pos.x, groundY + 0.08, player.pos.z);
    const airH = Math.max(0, player.pos.y - groundY);
    sonicModel.shadowDisc.scale.setScalar(Math.max(0.35, 1.0 - airH * 0.025));

    // High-speed dust/cyan trail particles
    if (currentMode === 'greenhill' && player.grounded && player.horizSpeed > 44 && Math.random() < 0.45) {
        spawnFx(player.pos, player.rolling ? 0x38BDF8 : 0xFEF08A, 1, 3, 0.25);
    }

    keys.jumpPressed = false;
    keys.rollPressed = false;
    keys.interactPressed = false;
    keys.carryPressed = false;
}

// ============================================================================
// DYNAMIC SONIC UTOPIA CAMERA + 3D HOMING RETICLE PROJECTION
// ============================================================================
const reticleEl = document.getElementById('homing-reticle');
const tmpProj = new THREE.Vector3();

function updateCamera(dt) {
    // Gently auto-align camera behind Sonic when running without manual drag
    if (!camDrag.active && player.horizSpeed > 6) {
        const desiredYaw = player.yaw + Math.PI;
        let diff = desiredYaw - cam.yaw;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        cam.yaw += diff * Math.min(1, dt * 2.4);
    }

    // Dynamic FOV widens at blazing speed (classic Sonic Utopia speed sensation!)
    const targetFov = currentMode === 'greenhill'
        ? THREE.MathUtils.clamp(62 + (player.horizSpeed - 25) * 0.36, 62, 88)
        : 60;
    camera.fov = THREE.MathUtils.lerp(camera.fov, targetFov, Math.min(1, dt * 6));
    camera.updateProjectionMatrix();

    const dist = currentMode === 'chao' ? 10.5 : (11.5 + Math.min(4.5, player.horizSpeed * 0.055));
    const camX = player.pos.x + Math.sin(cam.yaw) * Math.cos(cam.pitch) * dist;
    const camZ = player.pos.z + Math.cos(cam.yaw) * Math.cos(cam.pitch) * dist;
    const rawCamY = player.pos.y + 3.2 + Math.sin(cam.pitch) * dist;
    const minCamY = activeWorld.getHeight(camX, camZ) + 2.0;

    cam.currentPos.lerp(new THREE.Vector3(camX, Math.max(rawCamY, minCamY), camZ), Math.min(1, dt * 9));
    cam.lookTarget.lerp(new THREE.Vector3(player.pos.x, player.pos.y + 1.8, player.pos.z), Math.min(1, dt * 12));

    camera.position.copy(cam.currentPos);
    camera.lookAt(cam.lookTarget);

    // Project 3D Homing Attack lock-on target onto screen HUD
    const tgt = player.homingActive ? player.homingTarget : player.homingLockTarget;
    if (currentMode === 'greenhill' && tgt && tgt.alive) {
        tmpProj.set(tgt.x, tgt.y + 1.0, tgt.z).project(camera);
        if (tmpProj.z < 1) {
            const sx = (tmpProj.x * 0.5 + 0.5) * window.innerWidth;
            const sy = (-tmpProj.y * 0.5 + 0.5) * window.innerHeight;
            reticleEl.style.left = `${sx}px`;
            reticleEl.style.top = `${sy}px`;
            reticleEl.classList.add('visible');
            reticleEl.classList.toggle('locked', player.homingActive);
        } else {
            reticleEl.classList.remove('visible');
        }
    } else {
        reticleEl.classList.remove('visible');
    }
}

// ============================================================================
// HUD, TOASTS & CHAO CARE / BLACK MARKET MODAL
// ============================================================================
const hudRings = document.getElementById('hud-rings');
const hudBank = document.getElementById('hud-bank');
const bankPill = document.getElementById('bank-pill');
const hudZone = document.getElementById('hud-zone');
const btnSwitchWorld = document.getElementById('btn-switch-world');
const btnOpenChao = document.getElementById('btn-open-chao');
const btnInteract = document.getElementById('btn-interact');
const promptPill = document.getElementById('prompt-pill');
const toastEl = document.getElementById('toast');

promptPill.addEventListener('pointerdown', (e) => {
    audio.init();
    e.preventDefault();
    e.stopPropagation();
    keys.interactPressed = true;
});

let toastTimer = null;
function showToast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove('show'), 2400);
}

function updateAccountHud() {
    if (hudBank) hudBank.textContent = accountState.user.rings ?? 0;
}

// ============================================================================
// OPEN-WORLD PROGRESS, HOMING COMBO, TIME TRIALS & ONLINE LEADERBOARDS
// ============================================================================
const PROGRESS_KEY = 'sonic_utopia_progress_v1';
let progressState = { redStars: {}, outposts: {}, bestTimes: {} };
try {
    const raw = localStorage.getItem(PROGRESS_KEY);
    if (raw) {
        const p = JSON.parse(raw);
        if (p && typeof p === 'object') {
            progressState = {
                redStars: p.redStars || {},
                outposts: p.outposts || {},
                bestTimes: p.bestTimes || {}
            };
        }
    }
} catch (_) {}

function saveProgress() {
    try { localStorage.setItem(PROGRESS_KEY, JSON.stringify(progressState)); } catch (_) {}
}

// Hydrate already-collected Red Stars & cleared Outposts from saved progress
for (const rs of greenHill.redStarRings) {
    if (progressState.redStars[rs.id]) {
        rs.collected = true;
        rs.mesh.visible = false;
    }
}
for (const op of greenHill.outposts) {
    if (progressState.outposts[op.id]) {
        op.cleared = true;
        op.shieldDown = true;
        op.mesh.visible = false;
        for (const g of op.guards) {
            g.alive = false;
            g.mesh.visible = false;
        }
    }
}

let comboCount = 0;
let comboTimer = 0;
let activeTrial = null;
let onlineLeaderboards = {};
let activeLbCourse = TIME_TRIAL_COURSES[0].id;

const hudRedStars = document.getElementById('hud-redstars');
const ttHud = document.getElementById('tt-hud');
const ttName = document.getElementById('tt-name');
const ttTime = document.getElementById('tt-time');
const ttCp = document.getElementById('tt-cp');
const comboBadge = document.getElementById('combo-badge');
const lbModal = document.getElementById('lb-modal');
const btnLb = document.getElementById('btn-lb');
const btnCloseLb = document.getElementById('btn-close-lb');

function updateRedStarHud() {
    if (!hudRedStars) return;
    const found = greenHill.redStarRings.filter((r) => r.collected).length;
    hudRedStars.textContent = `${found}/${greenHill.redStarRings.length}`;
}
updateRedStarHud();

function formatMs(ms) {
    return `${(ms / 1000).toFixed(2)}s`;
}

function rankColor(rank) {
    if (rank === 'S') return '#FACC15';
    if (rank === 'A') return '#38BDF8';
    if (rank === 'B') return '#4ADE80';
    return '#94A3B8';
}

function getCourseRank(course, ms) {
    if (ms <= course.sMs) return 'S';
    if (ms <= course.aMs) return 'A';
    if (ms <= course.bMs) return 'B';
    return 'C';
}

async function fetchLeaderboards() {
    try {
        const res = await fetch('/api/timetrials');
        if (res.ok) {
            const data = await res.json();
            if (data && data.leaderboards) onlineLeaderboards = data.leaderboards;
        }
    } catch (_) {}
    if (lbModal && lbModal.classList.contains('open')) renderLeaderboardModal();
}

async function handleTimeTrialFinish(course, finishMs) {
    const rank = getCourseRank(course, finishMs);
    const reward = rank === 'S' ? 80 : rank === 'A' ? 50 : rank === 'B' ? 30 : 15;
    sessionRings += reward;
    const prevBest = progressState.bestTimes[course.id];
    const isLocalPB = !prevBest || finishMs < prevBest;
    if (isLocalPB) {
        progressState.bestTimes[course.id] = finishMs;
        saveProgress();
    }
    audio.sfxChaoHappy();
    showToast(`🏁 ${course.name}: ${formatMs(finishMs)} [${rank}] +${reward} Rings${isLocalPB ? ' · NEW PB!' : ''}`);

    try {
        const res = await fetch('/api/timetrials', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ courseId: course.id, timeMs: finishMs })
        });
        if (res.ok) {
            const data = await res.json();
            if (data.leaderboard) onlineLeaderboards[course.id] = data.leaderboard;
        }
    } catch (_) {}
}

function renderLeaderboardModal() {
    const tabsEl = document.getElementById('lb-tabs');
    const metaEl = document.getElementById('lb-course-meta');
    const rowsEl = document.getElementById('lb-rows');
    if (!tabsEl || !metaEl || !rowsEl) return;

    tabsEl.innerHTML = TIME_TRIAL_COURSES.map((c) => `
        <button class="tab-btn ${c.id === activeLbCourse ? 'active' : ''}" data-lb-course="${c.id}" style="font-size:11px;padding:5px 9px;">${c.icon} ${c.name.split(' ')[0]}</button>
    `).join('');

    const course = TIME_TRIAL_COURSES.find((c) => c.id === activeLbCourse) || TIME_TRIAL_COURSES[0];
    const pb = progressState.bestTimes[course.id];
    metaEl.innerHTML = `
        <span>S ≤${(course.sMs/1000)}s · A ≤${(course.aMs/1000)}s · Your PB: <b style="color:#FEF08A;">${pb ? formatMs(pb) : '--'}</b></span>
        <button class="mini-btn" id="btn-lb-warp" style="padding:4px 9px;font-size:10px;">GO TO GATE</button>
    `;
    const warpBtn = document.getElementById('btn-lb-warp');
    if (warpBtn) {
        warpBtn.onclick = () => {
            if (currentMode !== 'greenhill') switchWorld('greenhill');
            const [sx, sz] = course.start;
            player.pos.set(sx, greenHill.getHeight(sx, sz) + 3.0, sz + 18);
            player.vel.set(0, 0, 0);
            player.yaw = Math.atan2(course.checkpoints[0][0] - sx, course.checkpoints[0][1] - sz);
            activeTrial = null;
            lbModal.classList.remove('open');
            showToast(`Warped to ${course.name} Start Gate!`);
        };
    }

    const rows = onlineLeaderboards[course.id] || [];
    if (!rows.length) {
        rowsEl.innerHTML = `<div style="text-align:center;color:#94A3B8;font-size:12px;padding:18px 8px;">No online times yet — run through the green Start Gate to set the first record!</div>`;
    } else {
        rowsEl.innerHTML = rows.map((r, i) => `
            <div class="lb-row">
                <div style="display:flex;align-items:center;gap:8px;">
                    <span style="color:#94A3B8;width:18px;">#${i + 1}</span>
                    <span style="color:#F8FAFC;">${r.player_tag}</span>
                </div>
                <div style="display:flex;align-items:center;gap:8px;">
                    <span class="lb-rank" style="background:${rankColor(r.rank)};">${r.rank}</span>
                    <span style="color:#FEF08A;font-variant-numeric:tabular-nums;">${formatMs(r.best_ms)}</span>
                </div>
            </div>
        `).join('');
    }
}

if (btnLb && lbModal) {
    btnLb.addEventListener('click', () => {
        audio.init();
        lbModal.classList.add('open');
        renderLeaderboardModal();
        fetchLeaderboards();
    });
}
if (btnCloseLb && lbModal) {
    btnCloseLb.addEventListener('click', () => lbModal.classList.remove('open'));
}
if (lbModal) {
    lbModal.addEventListener('click', (e) => {
        const tb = e.target.closest('[data-lb-course]');
        if (tb) {
            activeLbCourse = tb.dataset.lbCourse;
            renderLeaderboardModal();
        } else if (e.target === lbModal) {
            lbModal.classList.remove('open');
        }
    });
}

function updateModeUI() {
    const isGarden = currentMode === 'chao';
    hudZone.textContent = isGarden ? 'CHAO GARDEN' : 'GREEN HILL';
    btnSwitchWorld.textContent = isGarden ? 'GREEN HILL' : 'CHAO GARDEN';
    btnOpenChao.style.display = isGarden ? 'inline-flex' : 'none';
    document.getElementById('btn-roll').style.display = isGarden ? 'none' : 'flex';
    btnInteract.style.display = isGarden ? 'flex' : 'none';
    document.getElementById('rings-pill').style.display = isGarden ? 'none' : 'flex';
    const rsPill = document.getElementById('redstar-pill');
    if (rsPill) rsPill.style.display = isGarden ? 'none' : 'flex';
    if (btnLb) btnLb.style.display = isGarden ? 'none' : 'inline-flex';
    if (bankPill) bankPill.style.display = isGarden ? 'flex' : 'none';
    const btnMapEl = document.getElementById('btn-map');
    if (btnMapEl) btnMapEl.style.display = isGarden ? 'none' : 'inline-flex';
}

let modalTab = 'chao';
const chaoModal = document.getElementById('chao-modal');

function openChaoModal(tab = 'chao') {
    modalTab = tab;
    chaoModal.classList.add('open');
    renderChaoModal();
}

function closeChaoModal() {
    chaoModal.classList.remove('open');
}

function renderChaoModal() {
    if (!chaoModal.classList.contains('open')) return;
    document.getElementById('modal-rings').textContent = accountState.user.rings ?? 0;
    document.querySelectorAll('.tab-btn').forEach((b) => b.classList.toggle('active', b.dataset.tab === modalTab));

    const body = document.getElementById('modal-body');
    const cat = accountState.catalog;
    const inv = accountState.inventory || {};

    if (modalTab === 'chao') {
        const ownedFruits = (cat?.fruits || []).filter((f) => (inv[f.id] || 0) > 0);
        const ownedHats = (cat?.hats || []).filter((h) => (inv[h.id] || 0) > 0);

        body.innerHTML = accountState.chao.map((c) => {
            const alignLabel = c.alignment >= 25 ? 'Hero' : c.alignment <= -25 ? 'Dark' : 'Neutral';
            const fruitBtns = c.stage === 'egg'
                ? `<button class="mini-btn primary" data-act="hatch" data-id="${c.id}">Hatch Egg</button>`
                : `
                    <button class="mini-btn pink" data-act="pet" data-id="${c.id}">Pet ♥</button>
                    ${ownedFruits.map((f) => `<button class="mini-btn" data-act="feed" data-id="${c.id}" data-item="${f.id}">${f.name} (${inv[f.id]})</button>`).join('')}
                    ${ownedHats.map((h) => `<button class="mini-btn" data-act="equip_hat" data-id="${c.id}" data-hat="${c.hat === h.id ? '' : h.id}">${c.hat === h.id ? 'Remove' : 'Wear'} ${h.name}</button>`).join('')}
                `;
            return `
                <div class="chao-card">
                    <div class="chao-head">
                        <div><strong>${c.name}</strong> <span class="badge">${c.stage.toUpperCase()} · ${alignLabel}</span></div>
                        <div class="chao-mood">♥ ${c.happiness}% · 🍎 ${c.hunger}%</div>
                    </div>
                    <div class="stat-grid">
                        <span>SWIM <b>${c.swim}</b></span>
                        <span>FLY <b>${c.fly}</b></span>
                        <span>RUN <b>${c.run}</b></span>
                        <span>PWR <b>${c.power}</b></span>
                        <span>STA <b>${c.stamina}</b></span>
                    </div>
                    <div class="btn-row">${fruitBtns}</div>
                </div>
            `;
        }).join('');
    } else if (cat) {
        const section = (title, items) => `
            <div class="shop-sec">
                <div class="shop-sec-title">${title}</div>
                <div class="shop-grid">
                    ${items.map((it) => `
                        <div class="shop-item">
                            <div class="shop-item-name">${it.name}</div>
                            <div class="shop-item-desc">${it.desc}</div>
                            <button class="mini-btn primary" data-act="buy" data-item="${it.id}">Buy · ${it.price} Rings</button>
                        </div>
                    `).join('')}
                </div>
            </div>
        `;
        body.innerHTML = section('Chao Eggs', cat.eggs) + section('Stat & Alignment Fruits', cat.fruits) + section('3D Chao Hats', cat.hats);
    }

    body.querySelectorAll('button[data-act]').forEach((btn) => {
        btn.onclick = async () => {
            const act = btn.dataset.act;
            if (act === 'pet' || act === 'hatch') {
                audio.sfxChaoHappy();
                chaoGarden.celebrateChao(btn.dataset.id);
                await sendChaoAction({ action: act, chaoId: btn.dataset.id });
            } else if (act === 'feed') {
                audio.sfxChaoEat();
                chaoGarden.celebrateChao(btn.dataset.id);
                await sendChaoAction({ action: 'feed', chaoId: btn.dataset.id, itemId: btn.dataset.item });
            } else if (act === 'buy') {
                const ok = await sendChaoAction({ action: 'buy', itemId: btn.dataset.item });
                if (ok) { audio.sfxRing(); showToast('Purchased!'); }
            } else if (act === 'equip_hat') {
                audio.sfxChaoHappy();
                await sendChaoAction({ action: 'equip_hat', chaoId: btn.dataset.id, hatId: btn.dataset.hat || null });
            }
        };
    });
}

btnSwitchWorld.addEventListener('click', () => { audio.init(); switchWorld(currentMode === 'greenhill' ? 'chao' : 'greenhill'); });
btnOpenChao.addEventListener('click', () => { audio.init(); openChaoModal('chao'); });
document.getElementById('btn-close-modal').addEventListener('click', closeChaoModal);
document.querySelectorAll('.tab-btn').forEach((b) => b.addEventListener('click', () => { modalTab = b.dataset.tab; renderChaoModal(); }));
document.getElementById('btn-mute').addEventListener('click', (e) => {
    const muted = audio.toggleMute();
    e.currentTarget.textContent = muted ? '🔇' : '🔊';
});
let audioUnlocked = false;
function unlockAudioOnce() {
    if (audioUnlocked) return;
    audioUnlocked = true;
    audio.init();
    audio.startBgm(currentMode);
    window.removeEventListener('pointerdown', unlockAudioOnce);
    window.removeEventListener('keydown', unlockAudioOnce);
}
window.addEventListener('pointerdown', unlockAudioOnce, { passive: true });
window.addEventListener('keydown', unlockAudioOnce);

// ============================================================================
// INTERACTIVE 4-BIOME WORLD MAP (Live Sonic Arrow + POIs + Optional Fast Travel)
// ============================================================================
const mapModal = document.getElementById('map-modal');
const mapCanvas = document.getElementById('world-map-canvas');
const mapBiomeLabel = document.getElementById('map-biome-label');
const mapPoiList = document.getElementById('map-poi-list');
let mapBaseImage = null;

function bakeWorldMapBase() {
    const size = 360;
    const off = document.createElement('canvas');
    off.width = size;
    off.height = size;
    const ctx = off.getContext('2d');
    const img = ctx.createImageData(size, size);
    const data = img.data;
    const span = WORLD_RADIUS * 1.14;

    for (let py = 0; py < size; py++) {
        const wz = ((py / (size - 1)) * 2 - 1) * span;
        for (let px = 0; px < size; px++) {
            const wx = ((px / (size - 1)) * 2 - 1) * span;
            const r = Math.hypot(wx, wz);
            const idx = (py * size + px) * 4;
            if (r > WORLD_RADIUS - 60) {
                // Surrounding sapphire ocean + coastal turquoise rim
                const coast = Math.max(0, 1 - (r - (WORLD_RADIUS - 60)) / 240);
                data[idx]     = Math.round(14 + coast * 35);
                data[idx + 1] = Math.round(78 + coast * 110);
                data[idx + 2] = Math.round(168 + coast * 65);
                data[idx + 3] = 255;
            } else {
                const h = greenHill.getHeight(wx, wz);
                const w = getBiomeWeights(wx, wz);
                const shade = 0.72 + Math.min(0.45, Math.max(0, h / 135));
                // Contour line accent every 22 units of elevation
                const contour = Math.abs((h % 22) - 11) < 0.8 ? 0.90 : 1.0;

                let cr = 46 * w.grass + 56 * w.lava + 228 * w.snow + 28 * w.jungle;
                let cg = 178 * w.grass + 32 * w.lava + 240 * w.snow + 126 * w.jungle;
                let cb = 62 * w.grass + 24 * w.lava + 252 * w.snow + 58 * w.jungle;

                // Highlight Mount Magma glowing caldera & lavafalls in bright orange-gold!
                const vDist = Math.hypot(wx - 1580, wz + 80);
                if (vDist < 82) {
                    cr = 255; cg = 135; cb = 24;
                } else if (vDist < 330 && (Math.abs(wx - 1580) < 30 || Math.abs(wz + 80) < 30)) {
                    cr = 245; cg = 85; cb = 16;
                }
                // Beach coast ring
                if (r > WORLD_RADIUS - 135) {
                    cr = 232; cg = 206; cb = 136;
                }
                data[idx]     = Math.min(255, Math.round(cr * shade * contour));
                data[idx + 1] = Math.min(255, Math.round(cg * shade * contour));
                data[idx + 2] = Math.min(255, Math.round(cb * shade * contour));
                data[idx + 3] = 255;
            }
        }
    }
    ctx.putImageData(img, 0, 0);
    // Subtle biome labels baked cleanly onto map
    ctx.font = '800 11px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(255,255,255,0.92)';
    ctx.shadowColor = 'rgba(0,0,0,0.75)';
    ctx.shadowBlur = 4;
    ctx.fillText('❄️ SNOW', size * 0.5, size * 0.17);
    ctx.fillText('🌋 LAVA', size * 0.81, size * 0.52);
    ctx.fillText('🌴 JUNGLE', size * 0.5, size * 0.85);
    ctx.fillText('🌿 GREEN HILL', size * 0.34, size * 0.52);
    ctx.shadowBlur = 0;
    return off;
}

function renderWorldMap() {
    if (!mapCanvas) return;
    if (!mapBaseImage) mapBaseImage = bakeWorldMapBase();
    const ctx = mapCanvas.getContext('2d');
    const size = mapCanvas.width;
    const span = WORLD_RADIUS * 1.14;
    const toMapX = (wx) => ((wx / span) * 0.5 + 0.5) * size;
    const toMapY = (wz) => ((wz / span) * 0.5 + 0.5) * size;

    ctx.clearRect(0, 0, size, size);
    ctx.drawImage(mapBaseImage, 0, 0);

    // Compass rose markers
    ctx.font = '900 12px system-ui, sans-serif';
    ctx.fillStyle = '#E0F2FE';
    ctx.textAlign = 'center';
    ctx.fillText('N', size * 0.5, 16);
    ctx.fillText('S', size * 0.5, size - 6);
    ctx.fillText('W', 12, size * 0.5 + 4);
    ctx.fillText('E', size - 12, size * 0.5 + 4);

    // Draw POI pins
    for (const poi of WORLD_POIS) {
        const mx = toMapX(poi.x);
        const my = toMapY(poi.z);
        ctx.beginPath();
        ctx.arc(mx, my, 5.5, 0, Math.PI * 2);
        ctx.fillStyle = poi.biome === 'lava' ? '#F97316' : poi.biome === 'snow' ? '#38BDF8' : poi.biome === 'jungle' ? '#10B981' : '#FACC15';
        ctx.fill();
        ctx.lineWidth = 2;
        ctx.strokeStyle = '#0F172A';
        ctx.stroke();
    }

    // Draw Sonic's live position & rotating directional arrow!
    const sx = toMapX(player.pos.x);
    const sy = toMapY(player.pos.z);
    ctx.save();
    ctx.translate(sx, sy);
    ctx.rotate(player.yaw + Math.PI);
    ctx.beginPath();
    ctx.moveTo(0, -11);
    ctx.lineTo(7, 8);
    ctx.lineTo(0, 4);
    ctx.lineTo(-7, 8);
    ctx.closePath();
    ctx.fillStyle = '#2563EB';
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = '#FFFFFF';
    ctx.stroke();
    ctx.restore();

    if (mapBiomeLabel) mapBiomeLabel.textContent = getBiomeName(player.pos.x, player.pos.z);
}

function populateMapPois() {
    if (!mapPoiList) return;
    mapPoiList.innerHTML = '';
    for (const poi of WORLD_POIS) {
        const dist = Math.round(Math.hypot(poi.x - player.pos.x, poi.z - player.pos.z));
        const btn = document.createElement('button');
        btn.className = 'map-poi-btn';
        btn.innerHTML = `<span>${poi.icon} ${poi.name}</span><span class="map-poi-dist">${dist}m</span>`;
        btn.addEventListener('click', () => {
            if (currentMode !== 'greenhill') return;
            // Offset slightly outside Mount Magma caldera rim so Sonic lands safely facing the giant lavafall & burnt grass!
            const tx = poi.id === 'volcano' ? poi.x - 285 : poi.x;
            const tz = poi.id === 'volcano' ? poi.z : poi.z + 10;
            player.pos.set(tx, greenHill.getHeight(tx, tz) + 1.5, tz);
            player.vel.set(0, 0, 0);
            player.grounded = true;
            cam.currentPos.set(tx, player.pos.y + 6.5, tz + 16);
            closeWorldMap();
            showToast(`Fast traveled to ${poi.name}!`);
        });
        mapPoiList.appendChild(btn);
    }
}

function openWorldMap() {
    if (currentMode !== 'greenhill' || !mapModal) return;
    mapModal.classList.add('open');
    renderWorldMap();
    populateMapPois();
}
function closeWorldMap() {
    if (mapModal) mapModal.classList.remove('open');
}
document.getElementById('btn-map')?.addEventListener('click', () => {
    if (mapModal.classList.contains('open')) closeWorldMap();
    else openWorldMap();
});
document.getElementById('btn-close-map')?.addEventListener('click', closeWorldMap);
mapModal?.addEventListener('click', (e) => {
    if (e.target === mapModal) closeWorldMap();
});
window.addEventListener('keydown', (e) => {
    if (e.code === 'KeyM' && currentMode === 'greenhill' && !chaoModal.classList.contains('open')) {
        if (mapModal.classList.contains('open')) closeWorldMap();
        else openWorldMap();
    } else if (e.code === 'Escape' && mapModal?.classList.contains('open')) {
        closeWorldMap();
    }
});

// ============================================================================
// RESIZE & 60HZ FIXED-TIMESTEP MAIN LOOP
// ============================================================================
function onResize() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h, false);
    composer.setSize(w, h);
    bloomPass.setSize(w, h);
}
window.addEventListener('resize', onResize);
onResize();

const FIXED_DT = 1 / 60;
let accumulator = 0;
let lastTime = 0;
let totalTime = 0;

const hudFps = document.getElementById('hud-fps');
let fpsFrames = 0;
let fpsLastSample = 0;

function animate(now) {
    requestAnimationFrame(animate);
    if (!lastTime) { lastTime = now; fpsLastSample = now; }
    const frameDt = Math.min(0.1, (now - lastTime) / 1000);
    lastTime = now;
    accumulator += frameDt;

    fpsFrames++;
    const fpsElapsed = now - fpsLastSample;
    if (fpsElapsed >= 350 && hudFps) {
        const fps = Math.round((fpsFrames * 1000) / fpsElapsed);
        hudFps.textContent = `${fps} FPS`;
        hudFps.style.color = fps >= 50 ? '#4ADE80' : fps >= 30 ? '#FACC15' : '#FB7185';
        fpsFrames = 0;
        fpsLastSample = now;
    }

    const modalOpen = chaoModal.classList.contains('open');
    while (accumulator >= FIXED_DT) {
        totalTime += FIXED_DT;
        const carryInfo = (currentMode === 'chao' && carriedChaoId) ? {
            chaoId: carriedChaoId,
            x: player.pos.x + Math.sin(player.yaw) * 1.15,
            y: player.pos.y + 2.25 + Math.sin(totalTime * 6.0) * 0.08,
            z: player.pos.z + Math.cos(player.yaw) * 1.15,
            yaw: player.yaw
        } : null;
        activeWorld.update(FIXED_DT, totalTime, player.pos, carryInfo);
        if (!modalOpen) stepPhysics(FIXED_DT, totalTime);

        // Update 3D FX particles
        for (let i = fxParticles.length - 1; i >= 0; i--) {
            const p = fxParticles[i];
            p.life -= FIXED_DT;
            p.vel.y -= 24 * FIXED_DT;
            p.mesh.position.addScaledVector(p.vel, FIXED_DT);
            const t = Math.max(0.01, p.life / p.maxLife);
            p.mesh.scale.setScalar(t);
            p.mesh.material.opacity = t;
            if (p.life <= 0) {
                scene.remove(p.mesh);
                fxParticles.splice(i, 1);
            }
        }

        // Update soft badnik pop clouds
        for (let i = popPuffs.length - 1; i >= 0; i--) {
            const p = popPuffs[i];
            p.life -= FIXED_DT;
            p.vel.multiplyScalar(0.92);
            p.mesh.position.addScaledVector(p.vel, FIXED_DT);
            const progress = 1 - Math.max(0, p.life / p.maxLife);
            const sc = THREE.MathUtils.lerp(p.startScale, p.endScale, Math.pow(progress, 0.55));
            p.mesh.scale.setScalar(sc);
            p.mesh.material.opacity = Math.max(0, (1 - progress) * (1 - progress) * 0.92);
            if (p.life <= 0) {
                scene.remove(p.mesh);
                p.mesh.material.dispose();
                popPuffs.splice(i, 1);
            }
        }

        // Update expanding shockwave rings
        for (let i = popRings.length - 1; i >= 0; i--) {
            const r = popRings[i];
            r.life -= FIXED_DT;
            const progress = 1 - Math.max(0, r.life / r.maxLife);
            r.mesh.scale.setScalar(0.6 + progress * 6.4);
            r.mesh.material.opacity = Math.max(0, (1 - progress) * 0.92);
            if (r.life <= 0) {
                scene.remove(r.mesh);
                r.mesh.material.dispose();
                popRings.splice(i, 1);
            }
        }

        // Update SA2 / Sonic Heroes light-blue mist ribbon trail!
        const trailStrong = player.homingActive || player.homingUsed || player.spindash;
        const trailActive = !modalOpen && (player.homingActive || (!player.grounded && player.ballAir) || player.rolling || player.inLoop);
        updateMistTrail(FIXED_DT, trailActive, trailStrong, new THREE.Vector3(player.pos.x, player.pos.y + 1.08, player.pos.z));

        accumulator -= FIXED_DT;
    }

    updateCamera(frameDt);

    // Live HUD updates
    hudRings.textContent = sessionRings;
    if (currentMode === 'greenhill') {
        hudZone.textContent = getBiomeName(player.pos.x, player.pos.z);
        if (mapModal && mapModal.classList.contains('open')) renderWorldMap();
    }
    if (ttHud) {
        if (currentMode === 'greenhill' && activeTrial) {
            ttHud.classList.add('show');
            if (ttName) ttName.textContent = activeTrial.course.name.toUpperCase();
            if (ttTime) ttTime.textContent = formatMs(activeTrial.elapsedMs);
            if (ttCp) ttCp.textContent = `${activeTrial.cpIdx}/${activeTrial.course.cpGates.length}`;
        } else {
            ttHud.classList.remove('show');
        }
    }
    if (comboBadge) {
        const mult = Math.min(5, Math.max(1, Math.ceil(comboCount / 1.5)));
        if (currentMode === 'greenhill' && comboCount >= 2 && comboTimer > 0) {
            comboBadge.textContent = `COMBO ×${mult}!`;
            comboBadge.classList.add('show');
        } else {
            comboBadge.classList.remove('show');
        }
    }
    const mph = Math.round(player.horizSpeed * 1.4);
    const speedLinesEl = document.getElementById('speed-lines');
    if (speedLinesEl) {
        const lineAlpha = currentMode === 'greenhill' ? Math.max(0, Math.min(0.85, (mph - 68) / 48)) : 0;
        speedLinesEl.style.opacity = lineAlpha.toFixed(2);
    }

    if (currentMode === 'chao' && nearestPrompt) {
        promptPill.textContent = nearestPrompt.label;
        promptPill.classList.add('show');
    } else {
        promptPill.classList.remove('show');
    }
    renderChaoStatCard(currentMode === 'chao' ? inspectChaoEntity : null);

    composer.render();
}

updateModeUI();
fetchAccountState();
requestAnimationFrame(animate);
