// The walkthrough itself. Framework-free on purpose: the hosted page mounts it
// inside a div, and the same module can be bundled as a plain static site.
import { Renderer, vadd, vlerp, vnorm, vscale, vsub } from './engine.js';
import { buildWorld, floorY, stationsFor } from './world.js';
const ENV_DAY = {
    night: 0,
    ambient: 0.95,
    fogColor: [0.91, 0.89, 0.85],
    fogDensity: 0.0012,
    lightDir: [-0.45, 0.82, 0.36],
    clear: [0.66, 0.77, 0.88],
};
const ENV_NIGHT = {
    night: 1,
    ambient: 0.5,
    fogColor: [0.11, 0.15, 0.25],
    fogDensity: 0.0021,
    lightDir: [0.32, 0.5, -0.7],
    clear: [0.04, 0.06, 0.12],
};
const DAY = { top: '#7fb0d8', mid: '#cfe3ef', horizon: '#e9e4da', horizonRgb: [0.91, 0.89, 0.85] };
const DUSK = { top: '#2b3c60', mid: '#b76a44', horizon: '#f0c79a', horizonRgb: [0.94, 0.78, 0.6] };
const NIGHT = { top: '#05070f', mid: '#0c1630', horizon: '#1b2740', horizonRgb: [0.11, 0.15, 0.25] };
function lerpHex(a, b, t) {
    const pa = parseInt(a.slice(1), 16);
    const pb = parseInt(b.slice(1), 16);
    const ch = (shift) => {
        const va = (pa >> shift) & 255;
        const vb = (pb >> shift) & 255;
        return Math.round(va + (vb - va) * t);
    };
    return `rgb(${ch(16)}, ${ch(8)}, ${ch(0)})`;
}
function lerpPalette(a, b, t) {
    const mix = (x, y) => [x[0] + (y[0] - x[0]) * t, x[1] + (y[1] - x[1]) * t, x[2] + (y[2] - x[2]) * t];
    return {
        top: lerpHex(a.top, b.top, t),
        mid: lerpHex(a.mid, b.mid, t),
        horizon: lerpHex(a.horizon, b.horizon, t),
        horizonRgb: mix(a.horizonRgb, b.horizonRgb),
    };
}
function paletteFor(night) {
    return night < 0.5 ? lerpPalette(DAY, DUSK, night * 2) : lerpPalette(DUSK, NIGHT, (night - 0.5) * 2);
}
function mixEnv(night) {
    const lerp = (a, b) => a + (b - a) * night;
    const mix3 = (a, b) => [lerp(a[0], b[0]), lerp(a[1], b[1]), lerp(a[2], b[2])];
    return {
        night,
        ambient: lerp(ENV_DAY.ambient, ENV_NIGHT.ambient),
        fogColor: mix3(ENV_DAY.fogColor, ENV_NIGHT.fogColor),
        fogDensity: lerp(ENV_DAY.fogDensity, ENV_NIGHT.fogDensity),
        lightDir: mix3(ENV_DAY.lightDir, ENV_NIGHT.lightDir),
        clear: mix3(ENV_DAY.clear, ENV_NIGHT.clear),
    };
}
function envFor(mode, night) {
    const env = mixEnv(night);
    const palette = paletteFor(night);
    env.fogColor = palette.horizonRgb;
    env.clear = palette.horizonRgb;
    if (mode === 'home') {
        env.ambient = night > 0.5 ? 0.9 : 1.35;
        env.lightDir = [-0.62, 0.55, 0.56];
        env.fogDensity = 0.0002;
    }
    return env;
}
function skyCss(night) {
    const p = paletteFor(night);
    return `linear-gradient(180deg, ${p.top} 0%, ${p.mid} 46%, ${p.horizon} 66%, ${p.horizon} 100%)`;
}
function ease(t) {
    return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
}
function orbit(target, dist, yaw, pitch) {
    return [
        target[0] + dist * Math.cos(pitch) * Math.sin(yaw),
        target[1] + dist * Math.sin(pitch),
        target[2] + dist * Math.cos(pitch) * Math.cos(yaw),
    ];
}
function dirFrom(yaw, pitch) {
    return [Math.cos(pitch) * Math.sin(yaw), Math.sin(pitch), Math.cos(pitch) * Math.cos(yaw)];
}
function yawPitchOf(dir) {
    const d = vnorm(dir);
    return [Math.atan2(d[0], d[2]), Math.asin(Math.max(-1, Math.min(1, d[1])))];
}
function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
}
const CAPTIONS = [
    { at: 0.0, text: 'DTC Skyler, Joka', sub: 'One tower, G+25, 89% open space' },
    { at: 0.1, text: 'Pick a floor', sub: 'The view you would actually get' },
    { at: 0.19, text: '3 BHK simplex · 1,600 sq ft', sub: 'Living & dining 19\'0" × 11\'6"' },
    { at: 0.33, text: 'Kitchen 8\'0" × 10\'6"', sub: 'Utility balcony behind it' },
    { at: 0.42, text: 'Bedroom 2 · 10\'0" × 11\'6"' },
    { at: 0.5, text: 'Master bedroom · balcony 9\'4" × 4\'0"' },
    { at: 0.58, text: 'Balcony, floor 24', sub: 'The view from the floor you pick' },
    { at: 0.67, text: '4 BHK duplex · 2,030 sq ft', sub: 'Double-height dining, three bedrooms above' },
    { at: 0.78, text: 'The podium', sub: 'Pool, gym, yoga lawn, amphitheatre, skating rink' },
    { at: 0.87, text: 'Sky Den and glass pavilion', sub: 'On the roof, above the city' },
    { at: 0.93, text: 'Joka metro 3 min · Behala Chowrasta 9 min · airport 43 min' },
    { at: 0.975, text: 'Book a visit', sub: 'dtcgroup.in/dtc-skyler' },
];
function stationCam(st, yawOff = 0, pitchOff = 0) {
    const [yaw, pitch] = yawPitchOf(vsub(st.target, st.eye));
    const dir = dirFrom(yaw + yawOff, pitch + pitchOff);
    return { eye: st.eye, target: vadd(st.eye, vscale(dir, 12)), fov: (72 * Math.PI) / 180 };
}
function findStation(list, id) {
    return list.find((s) => s.id === id) || list[0];
}
function buildFilm(duration, amen) {
    const D = duration;
    const at = (f) => f * D;
    const simplex = stationsFor('simplex', 24);
    const duplex = stationsFor('duplex', 12);
    const top = floorY(24);
    const roofY = 9 + 26 * 3.15;
    const shots = [];
    const push = (f, cam, night, mode, caption, cut = false, floor = 24, unit = 'simplex') => {
        void caption;
        shots.push({ at: at(f), cam, night, mode, floor, unit, cut });
    };
    push(0.0, { eye: [150, 128, 210], target: [0, 42, 0], fov: (52 * Math.PI) / 180 }, 0, 'tower');
    push(0.075, { eye: [58, 58, 96], target: [0, 46, 0], fov: (55 * Math.PI) / 180 }, 0, 'tower');
    push(0.12, { eye: [26, floorY(7) + 4, -34], target: [0, floorY(7) + 6, -8], fov: (62 * Math.PI) / 180 }, 0, 'tower');
    push(0.18, { eye: [-16, top + 3, -34], target: [-4, top + 2, -8], fov: (62 * Math.PI) / 180 }, 0, 'tower');
    push(0.22, stationCam(findStation(simplex, 'living')), 0, 'home', undefined, true);
    push(0.26, stationCam(findStation(simplex, 'living'), 0.06, 0.02), 0, 'home');
    push(0.3, stationCam(findStation(simplex, 'living')), 0, 'home');
    push(0.33, stationCam(findStation(simplex, 'dining')), 0, 'home');
    push(0.37, stationCam(findStation(simplex, 'kitchen')), 0, 'home', undefined, true);
    push(0.42, stationCam(findStation(simplex, 'bed2')), 0, 'home', undefined, true);
    push(0.5, stationCam(findStation(simplex, 'master')), 0, 'home', undefined, true);
    push(0.57, stationCam(findStation(simplex, 'balcony'), -0.26, -0.05), 0, 'home', undefined, true);
    push(0.64, stationCam(findStation(simplex, 'balcony'), 0.26, -0.02), 0, 'home');
    push(0.67, stationCam(findStation(duplex, 'living')), 0, 'home', undefined, true, 12, 'duplex');
    push(0.71, stationCam(findStation(duplex, 'stair')), 0, 'home', undefined, false, 12, 'duplex');
    push(0.745, stationCam(findStation(duplex, 'upper')), 0, 'home', undefined, true, 12, 'duplex');
    push(0.78, { eye: amen[0].eye, target: amen[0].target, fov: (62 * Math.PI) / 180 }, 0, 'amenities', undefined, true);
    push(0.81, { eye: amen[1].eye, target: amen[1].target, fov: (62 * Math.PI) / 180 }, 0.18, 'amenities');
    push(0.84, { eye: amen[2].eye, target: amen[2].target, fov: (62 * Math.PI) / 180 }, 0.32, 'amenities');
    push(0.87, { eye: [18, roofY + 10, 26], target: [0, roofY + 2, 0], fov: (60 * Math.PI) / 180 }, 0.55, 'amenities', undefined, true);
    push(0.9, { eye: [34, roofY + 6, 34], target: [4, roofY + 3, 2], fov: (58 * Math.PI) / 180 }, 0.78, 'amenities');
    push(0.94, { eye: [86, 96, 128], target: [0, 50, 0], fov: (54 * Math.PI) / 180 }, 0.92, 'tower');
    push(1.0, { eye: [120, 104, 168], target: [0, 52, 0], fov: (52 * Math.PI) / 180 }, 1, 'tower');
    return { shots, duration: D };
}
function camAt(film, t) {
    const shots = film.shots;
    const first = shots[0];
    if (t <= first.at)
        return { cam: first.cam, night: first.night, mode: first.mode, floor: first.floor, unit: first.unit };
    for (let i = 1; i < shots.length; i++) {
        const b = shots[i];
        const a = shots[i - 1];
        if (t <= b.at) {
            if (b.cut)
                return { cam: b.cam, night: b.night, mode: b.mode, floor: b.floor, unit: b.unit };
            const span = b.at - a.at || 1;
            const k = ease(Math.max(0, Math.min(1, (t - a.at) / span)));
            return {
                cam: {
                    eye: vlerp(a.cam.eye, b.cam.eye, k),
                    target: vlerp(a.cam.target, b.cam.target, k),
                    fov: a.cam.fov + (b.cam.fov - a.cam.fov) * k,
                },
                night: a.night + (b.night - a.night) * k,
                mode: b.mode,
                floor: b.floor,
                unit: b.unit,
            };
        }
    }
    const last = shots[shots.length - 1];
    return { cam: last.cam, night: last.night, mode: last.mode, floor: last.floor, unit: last.unit };
}
export function mountExperience(host, opts = {}) {
    const world = buildWorld();
    const filmMode = !!opts.film;
    const film = buildFilm(opts.duration || 84, world.amenityStations);
    host.innerHTML = '';
    const stage = document.createElement('div');
    stage.className = 'skly-stage';
    const glCanvas = document.createElement('canvas');
    glCanvas.className = 'skly-gl';
    const ov = document.createElement('canvas');
    ov.className = 'skly-ov';
    stage.appendChild(glCanvas);
    stage.appendChild(ov);
    const hud = document.createElement('div');
    hud.className = 'skly-hud';
    hud.innerHTML = [
        '<div class="skly-top"><span class="skly-badge">DTC Skyler · Joka</span><span class="skly-state"></span></div>',
        '<div class="skly-tabs" role="tablist">',
        '<button type="button" data-mode="tower">Tower</button>',
        '<button type="button" data-mode="home">Home</button>',
        '<button type="button" data-mode="amenities">Amenities</button>',
        '</div>',
        '<div class="skly-chips" role="group" aria-label="Views"></div>',
        '<div class="skly-controls">',
        '<label class="skly-floor">Floor <input type="range" min="1" max="25" step="1" value="12"><b class="skly-floor-val">12</b></label>',
        '<button type="button" class="skly-night">Dusk</button>',
        '</div>',
        '<a class="skly-book" href="#book">Book a visit</a>',
        '<p class="skly-hint">Drag to look around · tap a room or a view</p>',
    ].join('');
    stage.appendChild(hud);
    if (filmMode)
        stage.classList.add('is-film');
    host.appendChild(stage);
    const renderer = new Renderer(glCanvas);
    renderer.setMeshes(world.meshes);
    let currentNight = 0;
    let filmOverride = filmMode;
    let mode = 'tower';
    let floor = 12;
    let unit = 'simplex';
    let night = 0;
    let stationIndex = 0;
    let cam = { eye: [58, 58, 96], target: [0, 46, 0], fov: (55 * Math.PI) / 180 };
    let tweenFrom = null;
    let tweenTo = null;
    let tweenStart = 0;
    let tweenMs = 900;
    let userYaw = 0;
    let userPitch = 0;
    const towerTarget = () => [0, floorY(floor) + 3, 0];
    let orbitYaw = 0.42;
    let orbitPitch = 0.16;
    let orbitDist = 118;
    function stations() {
        return mode === 'amenities' ? world.amenityStations : stationsFor(unit, floor);
    }
    function targetCam() {
        if (mode === 'tower') {
            const target = towerTarget();
            return { eye: orbit(target, orbitDist, orbitYaw, orbitPitch), target, fov: (55 * Math.PI) / 180 };
        }
        const list = stations();
        const st = list[Math.min(stationIndex, list.length - 1)];
        if (mode === 'home')
            return stationCam(st, userYaw, userPitch);
        return { eye: st.eye, target: st.target, fov: (62 * Math.PI) / 180 };
    }
    function goTo(next, ms = 900) {
        tweenFrom = { eye: cam.eye, target: cam.target, fov: cam.fov };
        tweenTo = next;
        tweenStart = performance.now();
        tweenMs = ms;
    }
    function currentCam(now) {
        if (tweenFrom && tweenTo) {
            const k = Math.min(1, (now - tweenStart) / tweenMs);
            const e = ease(k);
            const out = {
                eye: vlerp(tweenFrom.eye, tweenTo.eye, e),
                target: vlerp(tweenFrom.target, tweenTo.target, e),
                fov: tweenFrom.fov + (tweenTo.fov - tweenFrom.fov) * e,
            };
            if (k >= 1) {
                tweenFrom = null;
                tweenTo = null;
            }
            return out;
        }
        return targetCam();
    }
    const stateEl = hud.querySelector('.skly-state');
    const chipsEl = hud.querySelector('.skly-chips');
    const floorInput = hud.querySelector('.skly-floor input');
    const floorVal = hud.querySelector('.skly-floor-val');
    function renderChips() {
        chipsEl.innerHTML = '';
        if (mode === 'tower') {
            const items = [
                ['Aerial', () => { orbitYaw = 0.42; orbitPitch = 0.42; orbitDist = 150; goTo(targetCam()); }],
                ['Entrance', () => { orbitYaw = 0.1; orbitPitch = 0.05; orbitDist = 62; goTo(targetCam()); }],
                ['Balcony side', () => { orbitYaw = 0.02; orbitPitch = 0.02; orbitDist = 34; goTo(targetCam()); }],
                ['Roof', () => { orbitYaw = 0.7; orbitPitch = 0.5; orbitDist = 96; goTo(targetCam()); }],
                ['Walk this floor', () => { mode = 'home'; stationIndex = 0; userYaw = 0; userPitch = 0; goTo(targetCam(), 900); renderChips(); updateState(); }],
            ];
            for (const [label, fn] of items) {
                const b = document.createElement('button');
                b.type = 'button';
                b.textContent = label;
                b.addEventListener('click', fn);
                chipsEl.appendChild(b);
            }
            return;
        }
        const list = stations();
        list.forEach((st, i) => {
            const b = document.createElement('button');
            b.type = 'button';
            b.textContent = st.label;
            if (i === stationIndex)
                b.className = 'is-on';
            b.addEventListener('click', () => {
                stationIndex = i;
                userYaw = 0;
                userPitch = 0;
                goTo(targetCam());
                renderChips();
                updateState();
            });
            chipsEl.appendChild(b);
        });
    }
    function updateState() {
        const label = mode === 'tower'
            ? `Floor ${floor} · tower`
            : mode === 'amenities'
                ? 'Amenity deck'
                : `${unit === 'simplex' ? '3 BHK simplex' : '4 BHK duplex'} · floor ${floor}`;
        stateEl.textContent = label;
        floorVal.textContent = String(floor);
        for (const b of Array.from(hud.querySelectorAll('.skly-tabs button'))) {
            b.classList.toggle('is-on', b.dataset.mode === mode);
        }
    }
    // ---- pointer look
    let dragging = false;
    let lastX = 0;
    let lastY = 0;
    stage.addEventListener('pointerdown', (e) => {
        if (e.target.closest('button, a, input, label'))
            return;
        dragging = true;
        lastX = e.clientX;
        lastY = e.clientY;
        stage.classList.add('is-touched');
        try {
            stage.setPointerCapture(e.pointerId);
        }
        catch (err) {
            /* ignore */
        }
    });
    stage.addEventListener('pointermove', (e) => {
        if (!dragging)
            return;
        const dx = e.clientX - lastX;
        const dy = e.clientY - lastY;
        lastX = e.clientX;
        lastY = e.clientY;
        if (mode === 'home') {
            userYaw = Math.max(-1.2, Math.min(1.2, userYaw - dx * 0.004));
            userPitch = Math.max(-0.5, Math.min(0.5, userPitch - dy * 0.003));
            if (!tweenTo)
                goTo(targetCam(), 120);
        }
        else if (mode === 'amenities') {
            const st = stations()[Math.min(stationIndex, stations().length - 1)];
            const target = st.target;
            const r = Math.max(6, Math.hypot(st.eye[0] - target[0], st.eye[1] - target[1], st.eye[2] - target[2]));
            orbitYaw = Math.atan2(st.eye[0] - target[0], st.eye[2] - target[2]) - dx * 0.005;
            orbitPitch = Math.max(0.04, Math.min(0.7, Math.asin((st.eye[1] - target[1]) / r) + dy * 0.003));
            goTo({ eye: orbit(target, r, orbitYaw, orbitPitch), target, fov: (62 * Math.PI) / 180 }, 120);
        }
        else {
            orbitYaw -= dx * 0.005;
            orbitPitch = Math.max(-0.15, Math.min(0.9, orbitPitch + dy * 0.003));
            if (!tweenTo)
                goTo(targetCam(), 120);
        }
    });
    const stop = () => { dragging = false; };
    stage.addEventListener('pointerup', stop);
    stage.addEventListener('pointercancel', stop);
    // ---- controls
    for (const b of Array.from(hud.querySelectorAll('.skly-tabs button'))) {
        b.addEventListener('click', () => {
            mode = b.dataset.mode || 'tower';
            stationIndex = 0;
            userYaw = 0;
            userPitch = 0;
            if (mode === 'home')
                unit = 'simplex';
            goTo(targetCam(), 1000);
            renderChips();
            updateState();
        });
    }
    floorInput.addEventListener('input', () => {
        floor = Number(floorInput.value);
        goTo(targetCam(), 500);
        renderChips();
        updateState();
    });
    hud.querySelector('.skly-night').addEventListener('click', (e) => {
        night = night > 0.5 ? 0 : 1;
        e.currentTarget.textContent = night > 0.5 ? 'Day' : 'Dusk';
    });
    // ---- sizing
    let dpr = Math.min(2, window.devicePixelRatio || 1);
    function resize() {
        const rect = stage.getBoundingClientRect();
        const w = Math.max(320, Math.round(rect.width));
        const h = Math.max(220, Math.round(rect.height));
        dpr = Math.min(2, window.devicePixelRatio || 1);
        for (const c of [glCanvas, ov]) {
            c.width = Math.round(w * dpr);
            c.height = Math.round(h * dpr);
            c.style.width = w + 'px';
            c.style.height = h + 'px';
        }
        const ctx = ov.getContext('2d');
        if (ctx)
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(stage);
    // ---- overlay: room label and film captions
    function drawOverlay(caption, alpha = 1) {
        const ctx = ov.getContext('2d');
        if (!ctx)
            return;
        const w = ov.width / dpr;
        const h = ov.height / dpr;
        ctx.clearRect(0, 0, w, h);
        if (!filmOverride && mode === 'home') {
            const st = stations()[Math.min(stationIndex, stations().length - 1)];
            if (st && st.room) {
                const text = st.room;
                ctx.font = '600 13px system-ui, sans-serif';
                const tw = ctx.measureText(text).width;
                ctx.fillStyle = 'rgba(20,22,26,0.62)';
                roundRect(ctx, w - tw - 44, 16, tw + 28, 34, 17);
                ctx.fill();
                ctx.fillStyle = '#fff';
                ctx.fillText(text, w - tw - 30, 38);
            }
        }
        if (filmOverride && caption) {
            const boxW = Math.min(w - 48, 860);
            const y = h - 116;
            ctx.globalAlpha = alpha;
            const grad = ctx.createLinearGradient(0, y - 40, 0, h);
            grad.addColorStop(0, 'rgba(8,10,14,0)');
            grad.addColorStop(1, 'rgba(8,10,14,0.74)');
            ctx.fillStyle = grad;
            ctx.fillRect(0, y - 40, w, h - y + 40);
            ctx.textAlign = 'center';
            ctx.fillStyle = '#ffffff';
            ctx.font = '600 26px system-ui, sans-serif';
            ctx.fillText(caption.text, w / 2, y + 18, boxW);
            if (caption.sub) {
                ctx.font = '400 16px system-ui, sans-serif';
                ctx.fillStyle = 'rgba(255,255,255,0.78)';
                ctx.fillText(caption.sub, w / 2, y + 48, boxW);
            }
            ctx.textAlign = 'left';
            ctx.font = '600 15px system-ui, sans-serif';
            ctx.fillStyle = 'rgba(255,255,255,0.92)';
            ctx.fillText('DTC Skyler · Joka', 28, 38);
            ctx.globalAlpha = 1;
        }
    }
    function captionAt(t) {
        const norm = t / film.duration;
        let current;
        for (const c of CAPTIONS)
            if (norm >= c.at)
                current = c;
        if (!current)
            return undefined;
        const idx = CAPTIONS.indexOf(current);
        const start = current.at * film.duration;
        const end = idx + 1 < CAPTIONS.length ? CAPTIONS[idx + 1].at * film.duration : film.duration;
        const fade = 0.45;
        let alpha = 1;
        if (t < start + fade)
            alpha = (t - start) / fade;
        if (t > end - fade)
            alpha = Math.max(0, (end - t) / fade);
        if (alpha <= 0.01)
            return undefined;
        return { text: current.text, sub: current.sub, alpha };
    }
    function visibleFor(m) {
        return (group) => {
            if (m === 'home')
                return group === 'city' || group === 'site' || group === 'home' || group === 'duplex';
            return group !== 'home' && group !== 'duplex';
        };
    }
    function unitVisibleFor(m, u) {
        if (m !== 'home')
            return visibleFor(m);
        return (group) => group === 'city' || group === 'site' || group === (u === 'duplex' ? 'duplex' : 'home');
    }
    function setFilmTime(t) {
        if (!filmOverride) {
            filmOverride = true;
            cancelAnimationFrame(raf);
            stage.classList.add('is-film');
        }
        const clamped = Math.max(0, Math.min(film.duration, t));
        const frame = camAt(film, clamped);
        cam = frame.cam;
        const caption = captionAt(clamped);
        const off = floorY(frame.floor);
        currentNight = frame.night;
        stage.style.background = skyCss(frame.night);
        renderer.draw(cam.eye, cam.target, cam.fov, envFor(frame.mode, frame.night), unitVisibleFor(frame.mode, frame.unit), {
            home: off,
            duplex: off,
        });
        drawOverlay(caption, caption ? caption.alpha : 0);
    }
    // ---- loop
    let raf = 0;
    function frame(now) {
        raf = requestAnimationFrame(frame);
        if (filmOverride)
            return;
        cam = currentCam(now);
        currentNight = night;
        stage.style.background = skyCss(night);
        renderer.draw(cam.eye, cam.target, cam.fov, envFor(mode, night), visibleFor(mode), {
            home: floorY(floor),
            duplex: floorY(floor),
        });
        drawOverlay();
    }
    renderChips();
    updateState();
    goTo(targetCam(), 1);
    window.setTimeout(() => stage.classList.add('is-touched'), 6500);
    if (filmMode)
        setFilmTime(0);
    else
        raf = requestAnimationFrame(frame);
    function composite() {
        const out = document.createElement('canvas');
        out.width = glCanvas.width;
        out.height = glCanvas.height;
        const ctx = out.getContext('2d');
        if (!ctx)
            return null;
        const p = paletteFor(currentNight);
        const grad = ctx.createLinearGradient(0, 0, 0, out.height);
        grad.addColorStop(0, p.top);
        grad.addColorStop(0.46, p.mid);
        grad.addColorStop(0.66, p.horizon);
        grad.addColorStop(1, p.horizon);
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, out.width, out.height);
        ctx.drawImage(glCanvas, 0, 0);
        ctx.drawImage(ov, 0, 0);
        return out;
    }
    function captureFrames(startT, step, count, quality = 0.92) {
        const frames = [];
        for (let i = 0; i < count; i++) {
            setFilmTime(startT + i * step);
            const out = composite();
            frames.push(out ? out.toDataURL('image/jpeg', quality) : '');
        }
        return frames;
    }
    function snapshot() {
        const out = document.createElement('canvas');
        out.width = glCanvas.width;
        out.height = glCanvas.height;
        const ctx = out.getContext('2d');
        if (!ctx)
            return '';
        const p = paletteFor(currentNight);
        const grad = ctx.createLinearGradient(0, 0, 0, out.height);
        grad.addColorStop(0, p.top);
        grad.addColorStop(0.46, p.mid);
        grad.addColorStop(0.66, p.horizon);
        grad.addColorStop(1, p.horizon);
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, out.width, out.height);
        ctx.drawImage(glCanvas, 0, 0);
        ctx.drawImage(ov, 0, 0);
        return out.toDataURL('image/png');
    }
    return {
        filmDuration: film.duration,
        setFilmTime,
        snapshot,
        captureFrames,
        setMode: (m) => {
            mode = m;
            stationIndex = 0;
            goTo(targetCam(), 800);
            renderChips();
            updateState();
        },
        destroy: () => {
            cancelAnimationFrame(raf);
            ro.disconnect();
            host.innerHTML = '';
        },
    };
}
