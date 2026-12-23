// Small self-contained WebGL renderer. No external packages: a hosted File
// project may only import react and @instinct/files, so the 3D maths, geometry
// building and drawing all live here.
export function vsub(a, b) {
    return [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
}
export function vcross(a, b) {
    return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
}
export function vnorm(a) {
    const l = Math.hypot(a[0], a[1], a[2]) || 1;
    return [a[0] / l, a[1] / l, a[2] / l];
}
export function vadd(a, b) {
    return [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
}
export function vscale(a, s) {
    return [a[0] * s, a[1] * s, a[2] * s];
}
export function vlerp(a, b, t) {
    return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
}
export function mat4() {
    const m = new Float32Array(16);
    m[0] = m[5] = m[10] = m[15] = 1;
    return m;
}
export function mat4Multiply(a, b) {
    const out = new Float32Array(16);
    for (let c = 0; c < 4; c++) {
        for (let r = 0; r < 4; r++) {
            let s = 0;
            for (let k = 0; k < 4; k++)
                s += a[k * 4 + r] * b[c * 4 + k];
            out[c * 4 + r] = s;
        }
    }
    return out;
}
export function perspective(fovyRad, aspect, near, far) {
    const f = 1 / Math.tan(fovyRad / 2);
    const m = new Float32Array(16);
    m[0] = f / aspect;
    m[5] = f;
    m[10] = (far + near) / (near - far);
    m[11] = -1;
    m[14] = (2 * far * near) / (near - far);
    return m;
}
export function lookAt(eye, center, up) {
    const z = vnorm(vsub(eye, center));
    const x = vnorm(vcross(up, z));
    const y = vcross(z, x);
    const m = new Float32Array(16);
    m[0] = x[0];
    m[1] = y[0];
    m[2] = z[0];
    m[3] = 0;
    m[4] = x[1];
    m[5] = y[1];
    m[6] = z[1];
    m[7] = 0;
    m[8] = x[2];
    m[9] = y[2];
    m[10] = z[2];
    m[11] = 0;
    m[12] = -(x[0] * eye[0] + x[1] * eye[1] + x[2] * eye[2]);
    m[13] = -(y[0] * eye[0] + y[1] * eye[1] + y[2] * eye[2]);
    m[14] = -(z[0] * eye[0] + z[1] * eye[1] + z[2] * eye[2]);
    m[15] = 1;
    return m;
}
export function hex(value) {
    const n = parseInt(value.replace('#', ''), 16);
    return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
}
/** Accumulates triangles for one visibility group. */
export class Geo {
    constructor() {
        this.pos = [];
        this.nrm = [];
        this.col = [];
        this.emis = [];
    }
    tri(a, b, c, color, emis) {
        const n = vnorm(vcross(vsub(b, a), vsub(c, a)));
        for (const p of [a, b, c]) {
            this.pos.push(p[0], p[1], p[2]);
            this.nrm.push(n[0], n[1], n[2]);
            this.col.push(color[0], color[1], color[2]);
            this.emis.push(emis);
        }
    }
    quad(a, b, c, d, color, emis = 0) {
        this.tri(a, b, c, color, emis);
        this.tri(a, c, d, color, emis);
    }
    /** Horizontal face pointing up. */
    floorRect(x0, z0, x1, z1, y, color, emis = 0) {
        const ax = Math.min(x0, x1), bx = Math.max(x0, x1);
        const az = Math.min(z0, z1), bz = Math.max(z0, z1);
        this.quad([ax, y, az], [ax, y, bz], [bx, y, bz], [bx, y, az], color, emis);
    }
    box(cx, cy, cz, sx, sy, sz, color, opts = {}) {
        const yaw = opts.yaw || 0;
        const emis = opts.emis || 0;
        const hx = sx / 2, hy = sy / 2, hz = sz / 2;
        const cs = Math.cos(yaw), sn = Math.sin(yaw);
        const corner = (dx, dy, dz) => [
            cx + dx * cs + dz * sn,
            cy + dy,
            cz - dx * sn + dz * cs,
        ];
        const p = [
            corner(-hx, -hy, -hz), corner(hx, -hy, -hz), corner(hx, -hy, hz), corner(-hx, -hy, hz),
            corner(-hx, hy, -hz), corner(hx, hy, -hz), corner(hx, hy, hz), corner(-hx, hy, hz),
        ];
        // bottom, top, and four sides
        this.quad(p[0], p[1], p[2], p[3], color, emis);
        this.quad(p[4], p[7], p[6], p[5], color, emis);
        this.quad(p[0], p[4], p[5], p[1], color, emis);
        this.quad(p[1], p[5], p[6], p[2], color, emis);
        this.quad(p[2], p[6], p[7], p[3], color, emis);
        this.quad(p[3], p[7], p[4], p[0], color, emis);
    }
    /** Vertical wall from (x0,z0) to (x1,z1), with optional door/window gaps. */
    wall(x0, z0, x1, z1, y0, y1, t, color, gaps = [], emis = 0) {
        const dx = x1 - x0, dz = z1 - z0;
        const len = Math.hypot(dx, dz);
        if (len < 1e-6)
            return;
        const ux = dx / len, uz = dz / len;
        const pieces = [];
        let cursor = 0;
        const sorted = gaps.slice().sort((a, b) => a[0] - b[0]);
        for (const [at, w] of sorted) {
            if (at > cursor)
                pieces.push([cursor, at]);
            cursor = Math.max(cursor, at + w);
        }
        if (cursor < len)
            pieces.push([cursor, len]);
        for (const [s, e] of pieces) {
            if (e - s < 1e-4)
                continue;
            const ax = x0 + ux * s, az = z0 + uz * s;
            const bx = x0 + ux * e, bz = z0 + uz * e;
            const nx = -uz * t / 2, nz = ux * t / 2;
            const a = [ax + nx, y0, az + nz];
            const b = [bx + nx, y0, bz + nz];
            const c = [bx - nx, y0, bz - nz];
            const d = [ax - nx, y0, az - nz];
            const a2 = [a[0], y1, a[2]];
            const b2 = [b[0], y1, b[2]];
            const c2 = [c[0], y1, c[2]];
            const d2 = [d[0], y1, d[2]];
            this.quad(a, d, c, b, color, emis); // bottom (rarely seen)
            this.quad(a2, b2, c2, d2, color, emis); // top
            this.quad(a, b, b2, a2, color, emis);
            this.quad(b, c, c2, b2, color, emis);
            this.quad(c, d, d2, c2, color, emis);
            this.quad(d, a, a2, d2, color, emis);
        }
        // lintels over each gap
        for (const [at, w] of sorted) {
            const lintelY = y0 + 2.1;
            if (lintelY >= y1)
                continue;
            const ax = x0 + ux * at, az = z0 + uz * at;
            const bx = x0 + ux * (at + w), bz = z0 + uz * (at + w);
            const nx = -uz * t / 2, nz = ux * t / 2;
            this.quad([ax + nx, lintelY, az + nz], [bx + nx, lintelY, bz + nz], [bx + nx, y1, bz + nz], [ax + nx, y1, az + nz], color, emis);
            this.quad([bx - nx, lintelY, bz - nz], [ax - nx, lintelY, az - nz], [ax - nx, y1, az - nz], [bx - nx, y1, bz - nz], color, emis);
        }
    }
    /** Glass panel: a thin wall, usually with a little night glow. */
    glass(x0, z0, x1, z1, y0, y1, color, emis = 0.35) {
        this.wall(x0, z0, x1, z1, y0, y1, 0.06, color, [], emis);
    }
    cylinder(cx, cz, r, y0, y1, color, seg = 10, emis = 0) {
        for (let i = 0; i < seg; i++) {
            const a0 = (i / seg) * Math.PI * 2;
            const a1 = ((i + 1) / seg) * Math.PI * 2;
            const x0 = cx + Math.cos(a0) * r, z0 = cz + Math.sin(a0) * r;
            const x1 = cx + Math.cos(a1) * r, z1 = cz + Math.sin(a1) * r;
            this.quad([x0, y0, z0], [x1, y0, z1], [x1, y1, z1], [x0, y1, z0], color, emis);
            this.quad([cx, y1, cz], [x0, y1, z0], [x1, y1, z1], [cx, y1, cz], color, emis);
        }
    }
    /** Low-poly tree: trunk plus two green blobs. */
    tree(cx, cz, y, h, crown, trunk) {
        this.cylinder(cx, cz, 0.12 * h / 4, y, y + h * 0.45, trunk, 6);
        this.box(cx, y + h * 0.62, cz, h * 0.42, h * 0.34, h * 0.42, crown, { yaw: 0.4 });
        this.box(cx, y + h * 0.82, cz, h * 0.3, h * 0.24, h * 0.3, crown, { yaw: 0.9 });
    }
    mesh(group) {
        return {
            group,
            pos: new Float32Array(this.pos),
            nrm: new Float32Array(this.nrm),
            col: new Float32Array(this.col),
            emis: new Float32Array(this.emis),
            count: this.pos.length / 3,
        };
    }
    get triangles() {
        return this.pos.length / 9;
    }
}
const VERT = `
attribute vec3 aPos;
attribute vec3 aNrm;
attribute vec3 aCol;
attribute float aEmis;
uniform mat4 uVP;
uniform float uOffset;
varying vec3 vNrm;
varying vec3 vCol;
varying float vEmis;
varying vec3 vWorld;
void main() {
    vNrm = aNrm;
    vCol = aCol;
    vEmis = aEmis;
    vec3 p = aPos + vec3(0.0, uOffset, 0.0);
    vWorld = p;
    gl_Position = uVP * vec4(p, 1.0);
}`;
const FRAG = `
precision mediump float;
varying vec3 vNrm;
varying vec3 vCol;
varying float vEmis;
varying vec3 vWorld;
uniform vec3 uLight;
uniform vec3 uEye;
uniform float uAmbient;
uniform float uNight;
uniform vec3 uFog;
uniform float uFogDensity;
void main() {
    vec3 n = normalize(vNrm);
    float diff = max(dot(n, normalize(uLight)), 0.0);
    float sky = 0.62 + 0.38 * max(n.y, 0.0);
    float lit = 0.16 + uAmbient * sky * 0.34 + diff * 0.52;
    vec3 base = vCol * lit;
    base += vCol * vEmis * uNight * 2.2 + vec3(1.0, 0.86, 0.62) * vEmis * uNight * 0.55;
    float d = distance(vWorld, uEye);
    float f = 1.0 - exp(-pow(d * uFogDensity, 2.0));
    gl_FragColor = vec4(mix(base, uFog, clamp(f, 0.0, 1.0)), 1.0);
}`;
function compile(gl, type, src) {
    const sh = gl.createShader(type);
    gl.shaderSource(sh, src);
    gl.compileShader(sh);
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
        throw new Error('shader: ' + gl.getShaderInfoLog(sh));
    }
    return sh;
}
export class Renderer {
    constructor(canvas) {
        this.loc = {};
        this.buffers = [];
        const gl = canvas.getContext('webgl', { antialias: false, alpha: true, premultipliedAlpha: false, preserveDrawingBuffer: true });
        if (!gl)
            throw new Error('WebGL unavailable');
        this.gl = gl;
        const prog = gl.createProgram();
        gl.attachShader(prog, compile(gl, gl.VERTEX_SHADER, VERT));
        gl.attachShader(prog, compile(gl, gl.FRAGMENT_SHADER, FRAG));
        gl.linkProgram(prog);
        if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
            throw new Error('link: ' + gl.getProgramInfoLog(prog));
        }
        this.prog = prog;
        gl.useProgram(prog);
        for (const name of ['uVP', 'uLight', 'uEye', 'uAmbient', 'uNight', 'uFog', 'uFogDensity', 'uOffset']) {
            this.loc[name] = gl.getUniformLocation(prog, name);
        }
        gl.enable(gl.DEPTH_TEST);
        gl.disable(gl.CULL_FACE);
    }
    setMeshes(meshes) {
        const gl = this.gl;
        for (const m of this.buffers)
            gl.deleteBuffer(m.buf);
        this.buffers = [];
        for (const mesh of meshes) {
            if (!mesh.count)
                continue;
            const data = new Float32Array(mesh.count * 10);
            for (let i = 0; i < mesh.count; i++) {
                data[i * 10 + 0] = mesh.pos[i * 3 + 0];
                data[i * 10 + 1] = mesh.pos[i * 3 + 1];
                data[i * 10 + 2] = mesh.pos[i * 3 + 2];
                data[i * 10 + 3] = mesh.nrm[i * 3 + 0];
                data[i * 10 + 4] = mesh.nrm[i * 3 + 1];
                data[i * 10 + 5] = mesh.nrm[i * 3 + 2];
                data[i * 10 + 6] = mesh.col[i * 3 + 0];
                data[i * 10 + 7] = mesh.col[i * 3 + 1];
                data[i * 10 + 8] = mesh.col[i * 3 + 2];
                data[i * 10 + 9] = mesh.emis[i];
            }
            const buf = gl.createBuffer();
            gl.bindBuffer(gl.ARRAY_BUFFER, buf);
            gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
            this.buffers.push({ group: mesh.group, buf, count: mesh.count });
        }
    }
    draw(eye, target, fov, env, visible, offsets = {}) {
        const gl = this.gl;
        const canvas = gl.canvas;
        gl.viewport(0, 0, canvas.width, canvas.height);
        gl.clearColor(0, 0, 0, 0);
        gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
        gl.useProgram(this.prog);
        const proj = perspective(fov, canvas.width / Math.max(1, canvas.height), 0.15, 2600);
        const view = lookAt(eye, target, [0, 1, 0]);
        gl.uniformMatrix4fv(this.loc.uVP, false, mat4Multiply(proj, view));
        gl.uniform3fv(this.loc.uLight, env.lightDir);
        gl.uniform3fv(this.loc.uEye, eye);
        gl.uniform1f(this.loc.uAmbient, env.ambient);
        gl.uniform1f(this.loc.uNight, env.night);
        gl.uniform3fv(this.loc.uFog, env.fogColor);
        gl.uniform1f(this.loc.uFogDensity, env.fogDensity);
        const stride = 10 * 4;
        for (const item of this.buffers) {
            if (!visible(item.group))
                continue;
            gl.uniform1f(this.loc.uOffset, offsets[item.group] || 0);
            gl.bindBuffer(gl.ARRAY_BUFFER, item.buf);
            const aPos = gl.getAttribLocation(this.prog, 'aPos');
            const aNrm = gl.getAttribLocation(this.prog, 'aNrm');
            const aCol = gl.getAttribLocation(this.prog, 'aCol');
            const aEmis = gl.getAttribLocation(this.prog, 'aEmis');
            gl.enableVertexAttribArray(aPos);
            gl.vertexAttribPointer(aPos, 3, gl.FLOAT, false, stride, 0);
            gl.enableVertexAttribArray(aNrm);
            gl.vertexAttribPointer(aNrm, 3, gl.FLOAT, false, stride, 12);
            gl.enableVertexAttribArray(aCol);
            gl.vertexAttribPointer(aCol, 3, gl.FLOAT, false, stride, 24);
            gl.enableVertexAttribArray(aEmis);
            gl.vertexAttribPointer(aEmis, 1, gl.FLOAT, false, stride, 36);
            gl.drawArrays(gl.TRIANGLES, 0, item.count);
        }
    }
}
