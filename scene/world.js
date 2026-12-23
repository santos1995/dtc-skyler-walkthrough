// The Skyler Joka world, built from DTC's own drawings: the 3 BHK simplex and
// 4 BHK duplex plans, the tower elevation and the podium amenity renders on
// dtcskyler.com, plus the project facts on dtcgroup.in/dtc-skyler/.
// Dimensions are the plans' own, converted from feet.
import { Geo, hex } from './engine.js';
export const F = 0.3048;
export const FLOORS = 26; // G + 25
export const FLOOR_H = 3.15;
export const PODIUM_TOP = 9;
export const TOWER_X0 = -17;
export const TOWER_X1 = 17;
export const TOWER_Z0 = -9.6;
export const TOWER_Z1 = 10.4;
const C = {
    wall: hex('#f4f0e8'),
    wallIn: hex('#f7f3ec'),
    wallOut: hex('#fbf8f3'),
    slab: hex('#d8d2c7'),
    stone: hex('#c3b7a3'),
    wood: hex('#9c6f4b'),
    woodDark: hex('#7d5233'),
    tile: hex('#d9d3c6'),
    bath: hex('#dfe4e3'),
    balcony: hex('#b3ada1'),
    glass: hex('#c2d6e0'),
    glassDark: hex('#5d7686'),
    frame: hex('#5c5b58'),
    orange: hex('#c05a2a'),
    green: hex('#4f7a48'),
    greenDeep: hex('#3c6039'),
    lawn: hex('#7a9464'),
    water: hex('#2f6f86'),
    waterLight: hex('#5ea3b4'),
    road: hex('#4a4a4c'),
    paving: hex('#b8b1a3'),
    white: hex('#ffffff'),
    cream: hex('#e8e1d5'),
    fabric: hex('#b9b2a6'),
    fabricDark: hex('#6f6a63'),
    metal: hex('#8b8b88'),
    accent: hex('#d9a441'),
};
function ceilRect(geo, x0, z0, x1, z1, y, color, emis = 0) {
    const ax = Math.min(x0, x1), bx = Math.max(x0, x1);
    const az = Math.min(z0, z1), bz = Math.max(z0, z1);
    geo.quad([ax, y, az], [bx, y, az], [bx, y, bz], [ax, y, bz], color, emis);
}
// ---------------------------------------------------------------- city + site
function rand(seed) {
    let s = seed;
    return () => {
        s = (s * 1664525 + 1013904223) % 4294967296;
        return s / 4294967296;
    };
}
function buildCity(geo) {
    const r = rand(20241223);
    const ground = hex('#6e7a5f');
    const blockTones = ['#d6d0c3', '#c8c1b3', '#b9b2a5', '#a9a296', '#cdc5b6', '#dcd6c9'];
    geo.floorRect(-1200, -1200, 1200, 1200, 0, ground);
    const step = 96;
    for (let i = -6; i <= 6; i++) {
        const x = i * step;
        if (Math.abs(x) > 70)
            geo.floorRect(x - 7, -1200, x + 7, 1200, 0.05, C.road);
        const z = i * step;
        if (Math.abs(z) > 70)
            geo.floorRect(-1200, z - 7, 1200, z + 7, 0.05, C.road);
    }
    geo.floorRect(-252, -1200, -238, 1200, 0.06, C.road);
    geo.floorRect(62, -1200, 76, 1200, 0.06, C.road);
    for (let gx = -5; gx <= 5; gx++) {
        for (let gz = -5; gz <= 5; gz++) {
            const bx = gx * step;
            const bz = gz * step;
            if (Math.abs(bx) < 78 && Math.abs(bz) < 78)
                continue;
            const count = 2 + Math.floor(r() * 3);
            for (let k = 0; k < count; k++) {
                const w = 12 + r() * 20;
                const d = 12 + r() * 20;
                const cx = bx + (r() - 0.5) * (step - w - 22);
                const cz = bz + (r() - 0.5) * (step - d - 22);
                const tall = r() > 0.86;
                const h = tall ? 34 + r() * 46 : 7 + r() * 22;
                const tone = blockTones[Math.floor(r() * blockTones.length)];
                geo.box(cx, h / 2, cz, w, h, d, hex(tone), { yaw: r() > 0.7 ? 0.15 : 0 });
                if (h > 20)
                    geo.box(cx, h + 0.7, cz, w * 0.94, 1.4, d * 0.94, hex('#b7b0a3'));
                else
                    geo.box(cx, h + 0.35, cz, w * 1.02, 0.7, d * 1.02, hex('#9d8f7d'));
            }
        }
    }
    for (let x = -420; x < 460; x += 26) {
        geo.box(x, 5.5, -250, 2.2, 11, 2.2, C.paving);
        geo.box(x, 11.6, -250, 3.4, 1.2, 3.4, C.slab);
    }
    geo.box(0, 12.4, -250, 900, 0.9, 7.2, C.slab);
    geo.box(130, 16, -250, 74, 7, 15, hex('#e6e3dc'), { emis: 0.5 });
    geo.box(130, 19.5, -242, 74, 0.5, 1.2, C.glassDark, { emis: 0.9 });
    geo.box(-60, 14.4, -250, 58, 3.2, 3.4, hex('#e9eaec'), { emis: 0.25 });
    geo.box(-60, 15.2, -248.2, 56, 1.1, 0.3, C.glassDark, { emis: 0.8 });
    for (let i = 0; i < 220; i++) {
        const ang = r() * Math.PI * 2;
        const dist = 55 + r() * 520;
        const x = Math.cos(ang) * dist;
        const z = Math.sin(ang) * dist - 20;
        if (Math.abs(x) < 36 && Math.abs(z) < 34)
            continue;
        geo.tree(x, z, 0, 6 + r() * 7, r() > 0.5 ? C.green : C.greenDeep, C.woodDark);
    }
}
function buildSite(geo) {
    // the plot, 89% of it left open
    geo.floorRect(-46, -40, 46, 40, 0.1, C.lawn);
    geo.floorRect(-46, -40, 46, -33, 0.12, C.paving);
    // podium: two levels carrying the amenities deck
    geo.box(0, PODIUM_TOP / 2, 0, 62, PODIUM_TOP, 44, C.cream);
    geo.floorRect(-31, -22, 31, 22, PODIUM_TOP, C.paving);
    // podium fascia bands
    for (let i = 0; i < 2; i++) {
        geo.box(0, 2.6 + i * 4.2, 0, 62.6, 0.9, 44.6, hex('#cfc7b8'));
    }
    // entrance canopy and steps on the south side
    geo.box(0, 4.2, 23.6, 26, 0.7, 5.2, C.white);
    geo.box(0, 0.6, 27.5, 18, 1.2, 3.2, C.paving);
    geo.box(-6, 2.2, 26.4, 0.9, 4.4, 0.9, C.frame);
    geo.box(6, 2.2, 26.4, 0.9, 4.4, 0.9, C.frame);
    const y = PODIUM_TOP + 0.02;
    // swimming pool with deck
    geo.floorRect(-13, -20.5, -1, -13.5, y + 0.05, C.water);
    geo.floorRect(-13.4, -20.9, -0.6, -13.1, y + 0.02, C.white);
    geo.floorRect(-13, -20.5, -1, -13.5, y + 0.09, C.waterLight, 0.18);
    geo.wall(-13.2, -20.7, -0.8, -20.7, y, y + 0.45, 0.5, C.white);
    geo.wall(-13.2, -13.3, -0.8, -13.3, y, y + 0.45, 0.5, C.white);
    geo.wall(-13.2, -20.7, -13.2, -13.3, y, y + 0.45, 0.5, C.white);
    geo.wall(-0.8, -20.7, -0.8, -13.3, y, y + 0.45, 0.5, C.white);
    for (let i = 0; i < 5; i++)
        geo.box(-12 + i * 2.6, y + 0.3, -21.8, 1.4, 0.5, 0.7, C.white);
    // yoga lawn + jogging track
    geo.floorRect(2, -21, 15, -13, y + 0.03, C.lawn);
    geo.floorRect(15.5, -21.4, 27.5, -12.6, y + 0.03, hex('#c9a98b'));
    geo.floorRect(15.5, -21.4, 27.5, -12.6, y + 0.05, hex('#b98d63'));
    // amphitheatre steps
    for (let i = 0; i < 4; i++) {
        geo.box(-25, y + 0.25 + i * 0.5, -19 + i * 1.3, 12 - i * 0.6, 0.5 + i, 1.3, C.cream);
    }
    // kids play area
    geo.floorRect(2, -10.5, 12, -3.5, y + 0.03, hex('#d9b46a'));
    geo.box(5, y + 1.6, -7, 2.6, 3.2, 2.6, C.accent);
    geo.box(9, y + 1.1, -6, 1.8, 2.2, 1.8, hex('#4e7f9e'));
    // skating rink
    geo.floorRect(-25, -9.5, -14, -3, y + 0.04, hex('#cfd6d8'));
    geo.floorRect(-24.4, -9, -14.6, -3.6, y + 0.06, hex('#b9c4c8'));
    // glass pavilion
    geo.box(6, y + 2.1, 6, 8, 4.2, 6, C.glass, { emis: 0.55 });
    geo.box(6, y + 4.35, 6, 8.6, 0.3, 6.6, C.white);
    for (const dx of [-4, 0, 4])
        geo.box(6 + dx, y + 2.1, 3.2, 0.22, 4.2, 0.22, C.frame);
    // gym + community hall blocks
    geo.box(19, y + 2, -6, 12, 4, 8, C.glass, { emis: 0.6 });
    geo.box(19, y + 4.2, -6, 12.6, 0.4, 8.6, C.white);
    geo.box(-20, y + 2.2, 8, 14, 4.4, 10, C.cream);
    geo.box(-20, y + 4.5, 8, 14.6, 0.4, 10.6, C.slab);
    // jogging track loop markings
    for (let i = 0; i < 26; i++) {
        const t = (i / 26) * Math.PI * 2;
        geo.box(Math.cos(t) * 22, y + 0.07, -14 + Math.sin(t) * 7, 0.6, 0.02, 0.6, C.white);
    }
    // trees on the deck and around the plot
    const deckTrees = [
        [-28, -20], [-28, -6], [-28, 6], [-28, 18], [28, -20], [28, -6], [28, 8], [28, 18],
        [-16, 19], [-6, 19], [4, 19], [14, 19], [22, 16], [-22, -15], [-17, -1], [15, -10],
    ];
    for (let i = 0; i < deckTrees.length; i++) {
        const [tx, tz] = deckTrees[i];
        geo.tree(tx, tz, PODIUM_TOP, 4.5 + (i % 3), C.green, C.woodDark);
    }
    for (let i = 0; i < 34; i++) {
        const a = (i / 34) * Math.PI * 2;
        geo.tree(Math.cos(a) * 41, Math.sin(a) * 35, 0.1, 7 + (i % 4) * 2, C.greenDeep, C.woodDark);
    }
}
function buildTower(geo) {
    const top = PODIUM_TOP + FLOORS * FLOOR_H;
    const w = TOWER_X1 - TOWER_X0;
    const d = TOWER_Z1 - TOWER_Z0;
    const cx = (TOWER_X0 + TOWER_X1) / 2;
    const cz = (TOWER_Z0 + TOWER_Z1) / 2;
    // core mass
    geo.box(cx, PODIUM_TOP + (top - PODIUM_TOP) / 2, cz, w, top - PODIUM_TOP, d, C.wallOut);
    // floor bands, window bands and balcony slabs on the long faces
    for (let f = 0; f < FLOORS; f++) {
        const y0 = PODIUM_TOP + f * FLOOR_H;
        // window band, north and south faces
        for (const zFace of [TOWER_Z0 - 0.06, TOWER_Z1 + 0.06]) {
            for (let k = 0; k < 8; k++) {
                const x = TOWER_X0 + 1.6 + k * 4.2;
                geo.box(x, y0 + 1.55, zFace, 2.7, 1.9, 0.14, C.glassDark, { emis: 0.55 });
            }
        }
        // slab line
        geo.box(cx, y0 + FLOOR_H - 0.18, cz, w + 0.5, 0.36, d + 0.5, C.slab);
        // balconies on the north face
        for (const bx of [-11.5, 9.5]) {
            geo.box(bx, y0 + 0.06, TOWER_Z0 - 0.75, 3.6, 0.22, 1.5, C.slab);
            geo.box(bx, y0 + 0.75, TOWER_Z0 - 1.42, 3.6, 1.3, 0.08, C.glass, { emis: 0.3 });
            geo.box(bx, y0 + 0.75, TOWER_Z0 - 0.75, 0.1, 1.3, 1.4, C.glass, { emis: 0.3 });
        }
        // wood-tone fins and the orange accent columns from the elevation
        for (const fx of [-16.4, -6.2, 6.2, 16.4]) {
            geo.box(fx, y0 + FLOOR_H / 2, TOWER_Z0 - 0.22, 0.55, FLOOR_H, 0.5, C.wood);
        }
    }
    // orange accent shafts
    for (const fx of [-13.8, 13.8]) {
        geo.box(fx, PODIUM_TOP + (top - PODIUM_TOP) / 2, TOWER_Z0 - 0.3, 1.1, top - PODIUM_TOP, 0.6, C.orange);
    }
    // roof parapet + terrace
    geo.floorRect(TOWER_X0, TOWER_Z0, TOWER_X1, TOWER_Z1, top + 0.05, C.paving);
    geo.box(cx, top + 0.9, TOWER_Z0, w, 1.8, 0.4, C.white);
    geo.box(cx, top + 0.9, TOWER_Z1, w, 1.8, 0.4, C.white);
    geo.box(TOWER_X0, top + 0.9, cz, 0.4, 1.8, d, C.white);
    geo.box(TOWER_X1, top + 0.9, cz, 0.4, 1.8, d, C.white);
    // roof: sky den, glass pavilion, pool, planting
    geo.box(-9, top + 2.2, 4, 9, 4.4, 7, C.cream);
    geo.box(-9, top + 4.6, 4, 9.6, 0.4, 7.6, C.white);
    geo.box(6, top + 2.4, 2, 10, 4.8, 8, C.glass, { emis: 0.7 });
    geo.box(6, top + 5, 2, 10.6, 0.4, 8.6, C.white);
    geo.floorRect(-14, -8.5, -2, -3, top + 0.12, C.water);
    geo.floorRect(-14.3, -8.8, -1.7, -2.7, top + 0.06, C.white);
    for (let i = 0; i < 9; i++) {
        const a = (i / 9) * Math.PI * 2;
        geo.tree(Math.cos(a) * 13, 2 + Math.sin(a) * 8, top, 4.5, C.green, C.woodDark);
    }
}
const SIMPLEX_ROOMS = [
    { id: 'bed2', name: 'Bedroom 2', size: "10'0\" × 11'6\"", x0: 4.75, z0: 0, x1: 15, z1: 11.5, floor: C.wood },
    { id: 'toilet1', name: 'Toilet', size: "4'9\" × 7'9\"", x0: 0, z0: 3.75, x1: 4.75, z1: 11.5, floor: C.bath },
    { id: 'living', name: 'Living & dining', size: "19'0\" × 11'6\"", x0: 15, z0: 0, x1: 34, z1: 11.5, floor: C.stone },
    { id: 'bed1', name: 'Bedroom 1', size: "10'0\" × 10'6\"", x0: 34, z0: 1, x1: 44, z1: 11.5, floor: C.wood },
    { id: 'master', name: 'Master bedroom', size: "11'0\" × 11'6\"", x0: 44, z0: 0, x1: 55, z1: 11.5, floor: C.wood },
    { id: 'kitchen', name: 'Kitchen', size: "8'0\" × 10'6\"", x0: 4, z0: 13, x1: 12, z1: 23.5, floor: C.tile },
    { id: 'utility', name: 'Utility balcony', size: "4'0\" × 8'4\"", x0: 0, z0: 13, x1: 4, z1: 21.33, floor: C.balcony },
    { id: 'toilet2', name: 'Toilet', size: "4'9\" × 7'9\"", x0: 19, z0: 15, x1: 23.75, z1: 22.75, floor: C.bath },
    { id: 'dressing', name: 'Dressing', size: "7'9\" × 5'9\"", x0: 28, z0: 18, x1: 35.75, z1: 23.75, floor: C.tile },
    { id: 'mtoilet', name: 'Master toilet', size: "4'9\" × 7'9\"", x0: 44, z0: 20, x1: 48.75, z1: 27.75, floor: C.bath },
    { id: 'passage', name: 'Passage', size: '', x0: 12, z0: 11.5, x1: 34, z1: 15, floor: C.stone },
    { id: 'entry', name: 'Entrance', size: '', x0: 24, z0: 23.5, x1: 28, z1: 30, floor: C.stone },
    { id: 'balcony', name: 'Balcony', size: "9'10\" × 4'0\"", x0: 17, z0: -4, x1: 27, z1: 0, floor: C.balcony },
    { id: 'mbalcony', name: 'Balcony', size: "9'4\" × 4'0\"", x0: 45, z0: -4, x1: 54.5, z1: 0, floor: C.balcony },
];
const SIMPLEX_WALLS = [
    { a: [0, 0], b: [55, 0], gaps: [[5.75, 8], [17, 10], [35, 8], [45, 9.5]] },
    { a: [55, 0], b: [55, 30], gaps: [[19.5, 3]] },
    { a: [55, 30], b: [0, 30], gaps: [[24, 4], [46, 3]] },
    { a: [0, 30], b: [0, 0], gaps: [[14, 3.5]] },
    { a: [4.75, 0], b: [4.75, 11.5], gaps: [[6.5, 3]] },
    { a: [15, 0], b: [15, 11.5], gaps: [[1.6, 3]] },
    { a: [34, 0], b: [34, 11.5], gaps: [[2.2, 3]] },
    { a: [44, 0], b: [44, 11.5], gaps: [[2.2, 3]] },
    { a: [0, 11.5], b: [34, 11.5], gaps: [[17, 5], [7, 3]] },
    { a: [34, 11.5], b: [34, 30], gaps: [[9, 3]] },
    { a: [12, 13], b: [12, 23.5], gaps: [[2, 3]] },
    { a: [0, 13], b: [12, 13], gaps: [[1, 3]] },
    { a: [4, 13], b: [4, 21.33], gaps: [] },
    { a: [12, 23.5], b: [0, 23.5], gaps: [] },
    { a: [19, 15], b: [19, 22.75], gaps: [[1.2, 2.6]] },
    { a: [19, 15], b: [23.75, 15], gaps: [] },
    { a: [19, 22.75], b: [23.75, 22.75], gaps: [] },
    { a: [23.75, 15], b: [23.75, 22.75], gaps: [] },
    { a: [28, 18], b: [35.75, 18], gaps: [[1.2, 3]] },
    { a: [28, 18], b: [28, 23.75], gaps: [] },
    { a: [28, 23.75], b: [35.75, 23.75], gaps: [] },
    { a: [35.75, 18], b: [35.75, 23.75], gaps: [] },
    { a: [44, 20], b: [44, 27.75], gaps: [[1.4, 2.6]] },
    { a: [44, 20], b: [48.75, 20], gaps: [] },
    { a: [44, 27.75], b: [48.75, 27.75], gaps: [] },
    { a: [48.75, 20], b: [48.75, 27.75], gaps: [] },
    { a: [24, 23.5], b: [28, 23.5], gaps: [[1, 3]] },
    { a: [24, 23.5], b: [24, 30], gaps: [] },
    { a: [28, 23.5], b: [28, 30], gaps: [] },
];
function furniture(geo, ox, oz, y) {
    const X = (v) => ox + v * F;
    const Z = (v) => oz + v * F;
    const S = (v) => v * F;
    const box = (fx, fz, fw, fd, fh, fy, color, emis = 0) => geo.box(X(fx + fw / 2), y + S(fy + fh / 2), Z(fz + fd / 2), S(fw), S(fh), S(fd), color, { emis });
    // living: sofa facing the balcony, coffee table, rug, TV wall
    box(20.5, 3.2, 6.4, 2.2, 1.3, 0, C.fabric);
    box(20.5, 3.2, 6.4, 0.5, 2.5, 0, C.fabricDark);
    box(21.5, 5.6, 1.9, 1.6, 0.45, 0, C.woodDark);
    box(19.5, 1.2, 9, 5.4, 0.05, 0, hex('#b8a894'));
    box(31.5, 3.4, 1.2, 4.6, 0.6, 0, C.woodDark);
    box(33.2, 4.2, 0.25, 3, 2.2, 1.2, hex('#22242a'), 0.35);
    // dining: table and four chairs
    box(23.5, 7.4, 4.6, 2.6, 0.4, 2.3, C.woodDark);
    for (const [dx, dz] of [[23.9, 7.0], [27.3, 7.0], [23.9, 9.4], [27.3, 9.4]]) {
        box(dx, dz, 1.1, 1.1, 1.5, 0, C.fabricDark);
    }
    // kitchen: counters, tall units, hob
    box(4.4, 13.4, 7.2, 2.0, 0.9, 0, C.cream);
    box(4.4, 13.4, 7.2, 2.0, 0.1, 0.9, C.metal);
    box(10.2, 15.4, 1.8, 6.2, 2.2, 0, C.cream);
    box(4.4, 13.4, 2.4, 2.0, 0.25, 0.95, hex('#2b2b2b'));
    box(5.2, 20.5, 2.2, 2.2, 1.9, 0, C.metal);
    // bedroom 2
    box(8.4, 1.2, 5.4, 6.4, 0.6, 0, C.fabric);
    box(8.4, 1.0, 5.4, 0.4, 2.4, 0, C.woodDark);
    box(14.0, 3.0, 0.8, 6.0, 2.2, 0, C.wood);
    // bedroom 1
    box(35.6, 2.4, 5.2, 6.2, 0.6, 0, C.fabric);
    box(35.6, 2.2, 5.2, 0.4, 2.4, 0, C.woodDark);
    box(43.0, 3.4, 0.8, 5.4, 2.2, 0, C.wood);
    // master bedroom
    box(46.4, 1.4, 5.6, 6.6, 0.6, 0, C.fabric);
    box(46.4, 1.2, 5.6, 0.4, 2.5, 0, C.woodDark);
    box(53.8, 3.6, 0.8, 5.6, 2.2, 0, C.wood);
    // dressing and bathrooms
    box(28.6, 18.4, 6.4, 1.6, 0.85, 0, C.cream);
    box(29.0, 22.6, 4.6, 1.0, 0.9, 0, C.cream);
    for (const [bx, bz] of [[45.0, 21.0], [21.0, 16.2], [1.0, 5.4]]) {
        box(bx, bz, 1.6, 2.2, 1.4, 0, C.white);
        box(bx + 0.3, bz + 2.6, 1.0, 1.0, 1.6, 0, C.white);
    }
    // entrance shoe cabinet
    box(24.4, 28.4, 3.0, 1.2, 1.9, 0, C.wood);
    // balcony furniture and planters
    box(18.2, -3.2, 1.6, 1.6, 1.3, 0, C.fabricDark);
    box(19.6, -3.2, 1.6, 1.6, 1.3, 0, C.fabricDark);
    box(25.4, -3.0, 1.2, 1.2, 1.2, 0, C.green);
    box(46.2, -3.0, 1.4, 1.4, 1.1, 0, C.green);
}
function buildSimplex(geo, ox, oz, y) {
    const X = (v) => ox + v * F;
    const Z = (v) => oz + v * F;
    const H = 3.0;
    for (const room of SIMPLEX_ROOMS) {
        const yy = room.id === 'balcony' || room.id === 'mbalcony' ? y - 0.04 : y;
        geo.floorRect(X(room.x0), Z(room.z0), X(room.x1), Z(room.z1), yy, room.floor);
        if (room.id !== 'balcony' && room.id !== 'mbalcony') {
            ceilRect(geo, X(room.x0), Z(room.z0), X(room.x1), Z(room.z1), y + H, C.wallIn);
        }
    }
    // floor slab under the flat, seen from the balcony edge
    geo.floorRect(X(-0.4), Z(-4.4), X(55.4), Z(30.4), y - 0.14, C.slab);
    for (const seg of SIMPLEX_WALLS) {
        geo.wall(X(seg.a[0]), Z(seg.a[1]), X(seg.b[0]), Z(seg.b[1]), y, y + H, 0.13, C.wallIn, (seg.gaps || []).map(([at, w]) => [at * F, w * F]));
    }
    // glazing on the openings of the north face and the two balconies
    for (const [a, b] of [[5.75, 13.75], [35, 43], [17, 27], [45, 54.5]]) {
        geo.glass(X(a), Z(0), X(b), Z(0), y + 0.15, y + 2.4, C.glass, 0.12);
    }
    geo.glass(X(0), Z(30), X(0), Z(0), y + 0.15, y + 2.4, C.glass, 0.1);
    // mullions on the north glazing
    for (const [a, b] of [[5.75, 13.75], [35, 43], [17, 27], [45, 54.5]]) {
        const span = b - a;
        const n = Math.max(2, Math.round(span / 2.6));
        for (let i = 0; i <= n; i++) {
            const fx = a + (span * i) / n;
            geo.box(X(fx), y + 1.28, Z(0), 0.14, 2.26, 0.16, C.frame);
        }
        geo.box(X(a + span / 2), y + 2.32, Z(0), span * F, 0.12, 0.18, C.frame);
        geo.box(X(a + span / 2), y + 0.18, Z(0), span * F, 0.12, 0.18, C.frame);
    }
    // balcony parapets
    for (const [a, b] of [[17, 27], [45, 54.5]]) {
        geo.wall(X(a), Z(-4), X(b), Z(-4), y, y + 1.15, 0.1, C.glass, [], 0.25);
        geo.wall(X(a), Z(-4), X(a), Z(0), y, y + 1.15, 0.1, C.glass, [], 0.25);
        geo.wall(X(b), Z(-4), X(b), Z(0), y, y + 1.15, 0.1, C.glass, [], 0.25);
    }
    furniture(geo, ox, oz, y);
}
function buildDuplex(geo, ox, oz, y) {
    const X = (v) => ox + v * F;
    const Z = (v) => oz + v * F;
    const H = 3.0;
    const UPPER = 5.9;
    const lower = SIMPLEX_ROOMS.filter((r) => ['bed1', 'kitchen', 'utility', 'toilet1', 'passage', 'entry', 'balcony', 'toilet2'].includes(r.id));
    const living = { id: 'living', name: 'Living & dining', size: "19'6\" × 11'6\"", x0: 15, z0: 0, x1: 34, z1: 11.5, floor: C.stone };
    for (const room of lower) {
        geo.floorRect(X(room.x0), Z(room.z0), X(room.x1), Z(room.z1), y, room.floor);
        ceilRect(geo, X(room.x0), Z(room.z0), X(room.x1), Z(room.z1), y + H, C.wallIn);
    }
    geo.floorRect(X(living.x0), Z(living.z0), X(living.x1), Z(living.z1), y, living.floor);
    ceilRect(geo, X(living.x0), Z(living.z0), X(living.x1), Z(living.z1), y + UPPER, C.wallIn);
    geo.floorRect(X(-0.4), Z(-4.4), X(55.4), Z(30.4), y - 0.14, C.slab);
    for (const seg of SIMPLEX_WALLS) {
        if (seg.a[0] === 15 && seg.a[1] === 0) {
            geo.wall(X(15), Z(0), X(15), Z(11.5), y, y + UPPER, 0.13, C.wallIn, [[1.6 * F, 3 * F]]);
            continue;
        }
        if (seg.a[0] === 34 && seg.a[1] === 0) {
            geo.wall(X(34), Z(0), X(34), Z(11.5), y, y + UPPER, 0.13, C.wallIn, [[2.2 * F, 3 * F]]);
            continue;
        }
        geo.wall(X(seg.a[0]), Z(seg.a[1]), X(seg.b[0]), Z(seg.b[1]), y, y + H, 0.13, C.wallIn, (seg.gaps || []).map(([at, w]) => [at * F, w * F]));
    }
    for (const [a, b] of [[5.75, 13.75], [35, 43], [17, 27], [45, 54.5]]) {
        geo.glass(X(a), Z(0), X(b), Z(0), y + 0.15, y + 2.4, C.glass, 0.12);
    }
    geo.glass(X(0), Z(30), X(0), Z(0), y + 0.15, y + 2.4, C.glass, 0.1);
    for (const [a, b] of [[17, 27], [45, 54.5]]) {
        geo.wall(X(a), Z(-4), X(b), Z(-4), y, y + 1.15, 0.1, C.glass, [], 0.25);
        geo.wall(X(a), Z(-4), X(a), Z(0), y, y + 1.15, 0.1, C.glass, [], 0.25);
        geo.wall(X(b), Z(-4), X(b), Z(0), y, y + 1.15, 0.1, C.glass, [], 0.25);
    }
    furniture(geo, ox, oz, y);
    // stair up, inside the passage
    const steps = 15;
    for (let i = 0; i < steps; i++) {
        geo.box(X(25.4), y + (i + 0.5) * (UPPER / steps), Z(16.2 + i * 0.62), 3.2 * F, UPPER / steps, 0.66 * F, C.stone);
    }
    // upper slab, leaving the dining void open
    const upperSlab = y + UPPER - 0.2;
    geo.floorRect(X(0), Z(0), X(15), Z(11.5), upperSlab, C.wood);
    geo.floorRect(X(34), Z(0), X(55), Z(11.5), upperSlab, C.wood);
    geo.floorRect(X(34), Z(11.5), X(55), Z(30), upperSlab, C.wood);
    geo.floorRect(X(15), Z(11.5), X(34), Z(30), upperSlab, C.wood);
    // void railing over the double-height dining
    geo.wall(X(15), Z(11.5), X(34), Z(11.5), y + UPPER, y + UPPER + 1.05, 0.1, C.glass, [], 0.25);
    geo.wall(X(15), Z(0), X(15), Z(11.5), y + UPPER, y + UPPER + 1.05, 0.1, C.glass, [], 0.25);
    geo.wall(X(34), Z(0), X(34), Z(11.5), y + UPPER, y + UPPER + 1.05, 0.1, C.glass, [], 0.25);
    // upper rooms: master, bedroom 2, bedroom 3
    geo.wall(X(44), Z(0), X(44), Z(11.5), y + UPPER, y + UPPER + H, 0.13, C.wallIn, [[2.2 * F, 3 * F]]);
    geo.wall(X(34), Z(0), X(44), Z(0), y + UPPER, y + UPPER + H, 0.13, C.wallIn, []);
    geo.wall(X(34), Z(11.5), X(55), Z(11.5), y + UPPER, y + UPPER + H, 0.13, C.wallIn, [[9 * F, 3 * F]]);
    geo.wall(X(34), Z(11.5), X(34), Z(20), y + UPPER, y + UPPER + H, 0.13, C.wallIn, [[3 * F, 3 * F]]);
    ceilRect(geo, X(34), Z(0), X(55), Z(11.5), y + UPPER + H, C.wallIn);
    ceilRect(geo, X(34), Z(11.5), X(55), Z(30), y + UPPER + H, C.wallIn);
    // upper furniture
    geo.box(X(49), y + UPPER + 0.3, Z(4.4), 5.6 * F, 0.6 * F, 6.4 * F, C.fabric);
    geo.box(X(40), y + UPPER + 0.3, Z(4.2), 5.0 * F, 0.6 * F, 6.0 * F, C.fabric);
    geo.box(X(39.4), y + UPPER + 0.3, Z(16.4), 4.4 * F, 0.6 * F, 5.0 * F, C.fabric);
    geo.box(X(54.2), y + UPPER + 1.1, Z(4.6), 0.8 * F, 2.2 * F, 5.2 * F, C.wood);
}
export const UNIT_ORIGIN = { x: -16.6, z: -9.5 };
export function floorY(floor) {
    return PODIUM_TOP + floor * FLOOR_H + 0.2;
}
function homeStations(kind, floor) {
    const y = floorY(floor);
    const ox = UNIT_ORIGIN.x, oz = UNIT_ORIGIN.z;
    const P = (fx, fz, fy) => [ox + fx * F, y + fy, oz + fz * F];
    const eye = 1.62;
    const simplex = [
        { id: 'living', label: 'Living & dining', room: "Living & dining · 19'0\" x 11'6\"", eye: P(32.8, 10.6, eye), target: P(17.5, 1.6, 1.15) },
        { id: 'dining', label: 'Dining', room: "Living & dining · 19'0\" x 11'6\"", eye: P(16.4, 10.8, eye), target: P(30, 2.4, 1.2) },
        { id: 'kitchen', label: 'Kitchen', room: "Kitchen · 8'0\" x 10'6\"", eye: P(11.5, 22.6, eye), target: P(4.6, 14.2, 1.05) },
        { id: 'bed2', label: 'Bedroom 2', room: "Bedroom 2 · 10'0\" x 11'6\"", eye: P(14.2, 10.6, eye), target: P(5.6, 1.6, 1.15) },
        { id: 'bed1', label: 'Bedroom 1', room: "Bedroom 1 · 10'0\" x 10'6\"", eye: P(43.4, 10.6, eye), target: P(35.2, 1.8, 1.15) },
        { id: 'master', label: 'Master bedroom', room: "Master bedroom · 11'0\" x 11'6\"", eye: P(54.2, 10.6, eye), target: P(45.4, 1.5, 1.15) },
        { id: 'balcony', label: 'Balcony', room: "Balcony · 9'10\" x 4'0\"", eye: P(22, -1.7, eye), target: [ox + 22 * F, y - 7, oz - 150] },
        { id: 'entry', label: 'Entrance', room: 'Entrance', eye: P(26, 28.8, eye), target: P(26, 13, 1.2) },
    ];
    if (kind === 'simplex')
        return simplex;
    const upper = y + 5.9;
    const Q = (fx, fz, fy) => [ox + fx * F, upper + fy, oz + fz * F];
    return [
        { id: 'living', label: 'Living & dining', room: "Living & dining, double height · 19'6\" x 11'6\"", eye: P(32.8, 10.6, eye), target: P(17.5, 1.6, 2.6) },
        { id: 'kitchen', label: 'Kitchen', room: "Kitchen · 9'0\" x 8'0\"", eye: P(11.5, 22.6, eye), target: P(4.6, 14.2, 1.05) },
        { id: 'stair', label: 'Stair', room: 'Stair to the upper floor', eye: P(26, 23.2, 1.5), target: P(25.8, 16, 4.2) },
        { id: 'upper', label: 'Upper floor', room: 'Upper floor · three bedrooms', eye: Q(32.4, 24.4, eye), target: Q(22, 6, 0.4) },
        { id: 'master', label: 'Master bedroom', room: "Master bedroom, upper · 10'0\" x 11'6\"", eye: Q(54, 10.4, eye), target: Q(46, 1.6, 1.15) },
        { id: 'balcony', label: 'Balcony', room: "Balcony · 8'0\" x 4'0\"", eye: P(22, -1.7, eye), target: [ox + 22 * F, y - 7, oz - 150] },
    ];
}
export function buildWorld() {
    const city = new Geo();
    buildCity(city);
    const site = new Geo();
    buildSite(site);
    const tower = new Geo();
    buildTower(tower);
    const home = new Geo();
    buildSimplex(home, UNIT_ORIGIN.x, UNIT_ORIGIN.z, 0);
    const duplex = new Geo();
    buildDuplex(duplex, UNIT_ORIGIN.x, UNIT_ORIGIN.z, 0);
    const amenityStations = [
        { id: 'pool', label: 'Swimming pool', eye: [-6, PODIUM_TOP + 3.4, -27], target: [-7, PODIUM_TOP + 1, -17] },
        { id: 'lawn', label: 'Yoga lawn', eye: [9, PODIUM_TOP + 3.2, -26], target: [8, PODIUM_TOP + 1, -17] },
        { id: 'pavilion', label: 'Glass pavilion', eye: [10, PODIUM_TOP + 2.6, 13], target: [6, PODIUM_TOP + 2, 6] },
        { id: 'gym', label: 'Gym and clubhouse', eye: [26, PODIUM_TOP + 3, -12], target: [19, PODIUM_TOP + 2, -6] },
        { id: 'kids', label: 'Kids play and skating', eye: [14, PODIUM_TOP + 3.4, -12], target: [6, PODIUM_TOP + 1, -7] },
        { id: 'amphi', label: 'Amphitheatre', eye: [-20, PODIUM_TOP + 4, -12], target: [-25, PODIUM_TOP + 1.5, -18] },
        { id: 'roof', label: 'Sky Den and roof terrace', eye: [14, PODIUM_TOP + FLOORS * FLOOR_H + 9, 18], target: [0, PODIUM_TOP + FLOORS * FLOOR_H + 2, 0] },
    ];
    return {
        meshes: [city.mesh('city'), site.mesh('site'), tower.mesh('tower'), home.mesh('home'), duplex.mesh('duplex')],
        stations: { simplex: simplexStationsCached('simplex', 12), duplex: simplexStationsCached('duplex', 12) },
        amenityStations,
        floorY,
    };
}
const stationCache = {};
function simplexStationsCached(kind, floor) {
    if (!stationCache[kind])
        stationCache[kind] = homeStations(kind, floor);
    return stationCache[kind];
}
export function stationsFor(kind, floor) {
    return homeStations(kind, floor);
}
