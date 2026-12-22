// Beauty Lens reklamasi — Three.js sahna. Har kadr holati faqat t (soniya) dan. Oldinga +Z, tepaga +Y.
import * as THREE from 'three';
import { Font } from 'three/examples/jsm/loaders/FontLoader.js';
import { TextGeometry } from 'three/examples/jsm/geometries/TextGeometry.js';

export const W = 1080;
export const H = 1920;
const MAGENTA = '#ED4BDA', CYAN = '#19D9FF', AMBER = '#FFB547', PINK = '#FF4F8B';
// Holatlar Beauty Lens ilovasining ingredient-db.json bazasidan
const CHIPS: [string, string, string][] = [
  ['Phenoxyethanol', 'EU: approved preservative', CYAN],
  ['Retinol', 'EU: restricted', AMBER],
  ['Formaldehyde', 'EU: banned', PINK],
];

type V3 = [number, number, number];
const clamp = (x: number) => Math.max(0, Math.min(1, x));
const win = (t: number, a: number, b: number) => clamp((t - a) / (b - a));
const ease = (x: number) => x * x * (3 - 2 * x);
const out = (x: number) => 1 - (1 - x) ** 3;
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
const mix = (p: V3, q: V3, k: number): V3 => [lerp(p[0], q[0], k), lerp(p[1], q[1], k), lerp(p[2], q[2], k)];
const pulse = (t: number, a: number, d = 0.5) => 1 + 0.1 * Math.sin(Math.PI * win(t, a, a + d));

// Rakurslar: [boshi, oxiri, holat, holat]; holat = burchak°, balandlik, masofa, nishon y
type Cam = [number, number, number, number];
const RAKURS: [number, number, Cam, Cam][] = [
  [0, 1.6, [24, -1.7, 10.9, 0.35], [9, -0.8, 10.6, 0.35]],
  [1.6, 2.8, [-36, 0.9, 5.8, -0.35], [-16, 0.3, 5.2, -0.65]],
  [2.8, 3.9, [-16, 0.8, 11, 0.3], [-5, 0.4, 10.8, 0.3]],
  [3.9, 5.5, [14, 0.7, 7.0, -0.35], [-7, 0.2, 6.3, -0.95]],
  [5.5, 6.2, [-7, 0.4, 10.9, 0.3], [-3, 0.4, 10.9, 0.3]],
  [6.2, 8.4, [-25, 1.7, 11.2, 0.35], [-12, 1.0, 10.8, 0.35]],
  [8.4, 10.6, [21, -1.3, 10.6, 0.45], [7, -0.5, 10.5, 0.4]],
  [10.6, 12.5, [34, -1.8, 7.8, 1.0], [0, 0.2, 11, 0.25]],
  [12.5, 99, [0, 0.2, 11, 0.25], [0, 0.2, 11, 0.25]],
];

const arc = (cx: number, cy: number, r: number, a0: number, a1: number, n = 10) =>
  Array.from({ length: n + 1 }, (_, i) => {
    const a = ((a0 + ((a1 - a0) * i) / n) * Math.PI) / 180;
    return new THREE.Vector2(Math.max(0, cx + r * Math.cos(a)), cy + r * Math.sin(a));
  });
const v2 = (x: number, y: number) => new THREE.Vector2(x, y);

const slab = (w: number, h: number, d: number, r: number, bevel = 0.035) => {
  const x = w / 2 - bevel, y = h / 2 - bevel, q = Math.min(r - bevel, y - 0.001);
  const s = new THREE.Shape();
  s.moveTo(-x + q, -y);
  s.lineTo(x - q, -y); s.absarc(x - q, -y + q, q, -Math.PI / 2, 0, false);
  s.lineTo(x, y - q); s.absarc(x - q, y - q, q, 0, Math.PI / 2, false);
  s.lineTo(-x + q, y); s.absarc(-x + q, y - q, q, Math.PI / 2, Math.PI, false);
  s.lineTo(-x, -y + q); s.absarc(-x + q, -y + q, q, Math.PI, Math.PI * 1.5, false);
  const g = new THREE.ExtrudeGeometry(s, { depth: d - 2 * bevel, bevelEnabled: true, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 5, curveSegments: 20 });
  g.translate(0, 0, -(d / 2 - bevel));
  return g;
};

export const createScene = (canvas: HTMLCanvasElement, font: Font) => {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(1);
  renderer.setSize(W, H, false);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.transmissionResolutionScale = 0.6;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#02030c');
  const cam = new THREE.PerspectiveCamera((2 * Math.atan(18 / 50) * 180) / Math.PI, W / H, 0.1, 60);

  // ---------------- studiya: shisha shu yorug' panellarni aks ettiradi
  const env = new THREE.Scene();
  env.background = new THREE.Color('#0b0820');
  const panel = (color: string, k: number, w: number, h: number, p: V3) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(k), side: THREE.DoubleSide }));
    m.position.set(...p); m.lookAt(0, 0, 0); env.add(m);
  };
  panel('#ffffff', 9, 3, 5, [-5, 4, 5]);
  panel('#ffffff', 5, 0.7, 8, [6, 1, 4]);
  panel(MAGENTA, 10, 2.5, 8, [-7, 0, -2]);
  panel(CYAN, 10, 2.5, 8, [7, 0, -2]);
  panel('#ffffff', 4, 7, 2, [0, 8, 0]);
  panel('#5a35ff', 3, 9, 3, [0, -7, 2]);
  const pm = new THREE.PMREMGenerator(renderer);
  scene.environment = pm.fromScene(env, 0.02).texture;
  const key = new THREE.DirectionalLight('#fff4ff', 1.6); key.position.set(-4, 5, 7); scene.add(key);
  const l1 = new THREE.PointLight(MAGENTA, 40); l1.position.set(-4, 1, 1); scene.add(l1);
  const l2 = new THREE.PointLight(CYAN, 40); l2.position.set(4, 0, 1); scene.add(l2);

  // ---------------- fon: brend nurlari
  const bg = new THREE.Mesh(new THREE.PlaneGeometry(40, 32), new THREE.ShaderMaterial({
    vertexShader: 'varying vec3 p; void main(){ p=(modelMatrix*vec4(position,1.)).xyz; gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }',
    fragmentShader: `varying vec3 p;
      float g(vec2 c,float r){ float d=clamp(1.-distance(p.xy,c)/r,0.,1.); return d*d*(3.-2.*d); }
      void main(){
        vec3 c=vec3(.0008,.001,.006);
        c+=vec3(.62,.045,.48)*g(vec2(-1.7,1.9),6.)*.62;
        c+=vec3(.012,.12,.85)*g(vec2(1.9,-1.6),6.6)*.6;
        c+=vec3(.2,.035,.8)*g(vec2(.2,.3),5.)*.5;
        gl_FragColor=vec4(c,1.);
        #include <colorspace_fragment>
      }`,
  }));
  bg.position.z = -5; scene.add(bg);

  // ---------------- materiallar
  const glass = (o: THREE.MeshPhysicalMaterialParameters) => new THREE.MeshPhysicalMaterial({ transmission: 1, roughness: 0.03, ior: 1.45, thickness: 0.25, metalness: 0, envMapIntensity: 1.2, ...o });
  const clear = glass({ color: '#ffffff', thickness: 0.18 });
  const pinkGlass = glass({ color: '#ff8cf0', attenuationColor: new THREE.Color('#d61fbd'), attenuationDistance: 0.35, thickness: 0.5, clearcoat: 1 });
  const ctaGlass = glass({ color: '#ff9cf2', attenuationColor: new THREE.Color('#d61fbd'), attenuationDistance: 0.9, thickness: 0.5, roughness: 0.12, clearcoat: 1 });
  const cardGlass = glass({ color: '#aab9ff', roughness: 0.3, thickness: 0.5, attenuationColor: new THREE.Color('#2747d8'), attenuationDistance: 1.0, clearcoat: 1, clearcoatRoughness: 0.08 });
  const lit = (color: string, e = 0.75) => new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: e, roughness: 0.35, envMapIntensity: 0.35 });
  const side = (color: string) => new THREE.MeshStandardMaterial({ color: new THREE.Color(color).multiplyScalar(0.45), emissive: new THREE.Color(color).multiplyScalar(0.12), roughness: 0.25 });

  /** width berilsa — eni bo'yicha, bo'lmasa em o'lchami bo'yicha */
  const text = (s: string, color: string, o: { width?: number; em?: number; depth?: number; left?: boolean; e?: number }) => {
    const depth = o.depth ?? 0.14, b = o.width ? 0.012 : 0.002;
    const make = (size: number) => new TextGeometry(s, { font, size, depth, curveSegments: 8, bevelEnabled: true, bevelThickness: b, bevelSize: b, bevelOffset: -b, bevelSegments: 2 });
    let size = (o.em ?? 1) * 0.72;
    if (o.width) { const p = make(1); p.computeBoundingBox(); size = o.width / (p.boundingBox!.max.x - p.boundingBox!.min.x); p.dispose(); }
    const g = make(size); g.computeBoundingBox();
    const bb = g.boundingBox!;
    g.translate(o.left ? -bb.min.x : -(bb.max.x + bb.min.x) / 2, -size * 0.36, -depth / 2);
    return new THREE.Mesh(g, [lit(color, o.e), side(color)]);
  };
  const at = <T extends THREE.Object3D>(o: T, p: V3, parent: THREE.Object3D) => { o.position.set(...p); parent.add(o); return o; };
  const group = () => { const g = new THREE.Group(); scene.add(g); return g; };

  // ---------------- zardob shishasi
  const bottle = group();
  const R = 0.86;
  const lathe = (pts: THREE.Vector2[], m: THREE.Material) => { const o = new THREE.Mesh(new THREE.LatheGeometry(pts, 96), m); bottle.add(o); return o; };
  lathe([v2(0, -1.35), ...arc(R - 0.16, -1.19, 0.16, -90, 0), ...arc(R - 0.3, 0.72, 0.3, 0, 90), v2(0.3, 1.04), v2(0.3, 1.1)], clear);
  const rl = R - 0.09;
  lathe([v2(0, -1.24), ...arc(rl - 0.12, -1.12, 0.12, -90, 0), v2(rl, 0.42), v2(rl - 0.03, 0.44), v2(0, 0.42)],
    new THREE.MeshPhysicalMaterial({ color: '#e01870', emissive: '#b00a58', emissiveIntensity: 0.55, roughness: 0.12, clearcoat: 1 }));
  lathe([v2(0, 1.04), v2(0.36, 1.04), v2(0.38, 1.07), v2(0.38, 1.36), v2(0.36, 1.39), v2(0, 1.39)], new THREE.MeshStandardMaterial({ color: '#f2c9da', metalness: 1, roughness: 0.14, envMapIntensity: 1.3 }));
  lathe([v2(0, 1.38), v2(0.25, 1.38), v2(0.25, 1.5), ...arc(0, 1.88, 0.22, 0, 90)], new THREE.MeshPhysicalMaterial({ color: '#1c1240', roughness: 0.28, clearcoat: 0.8 }));
  lathe([v2(0, 0.4), v2(0.07, 0.42), v2(0.07, 1.06)], new THREE.MeshStandardMaterial({ color: '#cfc4ff', roughness: 0.1, transparent: false, metalness: 0.4 }));
  const lc = document.createElement('canvas'); lc.width = 1400; lc.height = 1220;
  const x = lc.getContext('2d')!;
  x.fillStyle = '#f8eef5'; x.fillRect(0, 0, 1400, 1220);
  x.fillStyle = '#1b1033'; x.textAlign = 'center'; x.textBaseline = 'middle';
  x.font = '118px PoppinsBL'; x.fillText('GLOW SERUM', 700, 165);
  x.fillStyle = MAGENTA; x.fillRect(610, 255, 180, 10); x.fillStyle = '#1b1033';
  x.font = '80px PoppinsBL';
  ['INGREDIENTS:', 'AQUA, GLYCERIN,', 'NIACINAMIDE,', 'PHENOXYETHANOL,', 'RETINOL, PARFUM,', 'FORMALDEHYDE'].forEach((s, i) => x.fillText(s, 700, 375 + i * 138));
  const lt = new THREE.CanvasTexture(lc); lt.colorSpace = THREE.SRGBColorSpace; lt.anisotropy = 8;
  const half = (58 * Math.PI) / 180;
  // yorliq shisha sirtida, tashqarida — tiniq o'qiladi
  at(new THREE.Mesh(new THREE.CylinderGeometry(R + 0.012, R + 0.012, 1.52, 64, 1, true, -half, 2 * half),
    new THREE.MeshStandardMaterial({ map: lt, emissiveMap: lt, emissive: '#ffffff', color: '#cdc4cf', emissiveIntensity: 0.1, roughness: 0.6, envMapIntensity: 0.25, side: THREE.DoubleSide })), [0, -0.26, 0], bottle);

  // ---------------- linza: ortidagi tasvirni haqiqatan kattalashtiradi (render target)
  const lens = group();
  at(new THREE.Mesh(new THREE.TorusGeometry(1, 0.1, 32, 128), pinkGlass), [0, 0, 0], lens);
  at(new THREE.Mesh(new THREE.TorusGeometry(0.875, 0.02, 16, 128), new THREE.MeshBasicMaterial({ color: '#ff6df0' })), [0, 0, 0.06], lens);
  const rt = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType });
  const lm = new THREE.ShaderMaterial({
    transparent: true,
    uniforms: { map: { value: rt.texture }, c: { value: new THREE.Vector2() }, res: { value: new THREE.Vector2(W, H) }, mag: { value: 1.5 } },
    vertexShader: 'varying vec2 q; void main(){ q=uv*2.-1.; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `uniform sampler2D map; uniform vec2 c,res; uniform float mag; varying vec2 q;
      vec3 s(float k){ vec2 u=gl_FragCoord.xy/res; return texture2D(map,clamp(c+(u-c)*k,.002,.998)).rgb; }
      void main(){
        float r=length(q); float e=pow(r,7.);
        float k=mix(1./mag,1.25,e);
        vec3 col=vec3(s(k*(1.-.012*r)).r, s(k).g, s(k*(1.+.012*r)).b);
        col*=1.-.55*smoothstep(.82,1.,r);
        col+=vec3(.35,.1,.6)*.12;
        col+=vec3(.1,.7,1.)*.5*pow(r,10.)*smoothstep(.1,.9,q.x);
        col+=vec3(1.,.25,.85)*.5*pow(r,10.)*smoothstep(.1,.9,-q.x);
        vec2 h=q-vec2(-.46,.5); h=mat2(.8,-.6,.6,.8)*h;
        float w=smoothstep(.3,.24,abs(h.x))*smoothstep(.15,.1,abs(h.y+h.x*h.x*.55));
        col+=vec3(1.)*w*.22;
        float a2=length(q-vec2(.06,-.07)); col+=vec3(.9,.8,1.)*.18*smoothstep(.82,.86,a2)*smoothstep(.93,.88,a2)*smoothstep(.2,.8,(q.x-q.y)*.7);
        gl_FragColor=vec4(col,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  at(new THREE.Mesh(new THREE.CircleGeometry(0.88, 96), lm), [0, 0, 0.02], lens);
  const dot = at(new THREE.Mesh(new THREE.SphereGeometry(0.34, 48, 32), new THREE.MeshPhysicalMaterial({ color: '#ffffff', emissive: '#ffe6fb', emissiveIntensity: 0.35, roughness: 0.2, clearcoat: 1 })), [0, 0, 0.25], lens);

  // ---------------- skaner nuri
  const beam = group();
  at(new THREE.Mesh(new THREE.PlaneGeometry(2.4, 0.75), new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: 'varying vec2 q; void main(){ q=uv*2.-1.; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: 'varying vec2 q; void main(){ float x=1.-pow(abs(q.x),4.); float g=exp(-abs(q.y)*9.)*.55+exp(-abs(q.y)*90.)*2.; gl_FragColor=vec4(vec3(.1,.8,1.)*g*x,1.); }',
  })), [0, 0, 0], beam);

  // ---------------- yozuvlar
  const pair = (a: THREE.Mesh, b: THREE.Mesh, ya: number, yb: number) => { const g = group(); at(a, [0, ya, 0], g); at(b, [0, yb, 0], g); return g; };
  const hook = pair(text("WHAT'S", '#ffffff', { width: 2.75 }), text('INSIDE?', '#ff4fe0', { width: 2.95 }), 0.5, -0.45);
  const scan = pair(text('SCAN', '#ffffff', { width: 2.3 }), text('THE LABEL', CYAN, { width: 3.2 }), 0.48, -0.42);
  const rule = pair(text('CHECKED AGAINST', '#ffffff', { width: 3.35, depth: 0.1 }), text('EU & U.S. RULES', '#ff4fe0', { width: 3.35, depth: 0.1 }), 0.36, -0.2);
  const chips = CHIPS.map(([n, s, col]) => {
    const g = group();
    at(new THREE.Mesh(slab(3.2, 0.94, 0.16, 0.3), cardGlass), [0, 0, 0], g);
    const d = at(new THREE.Mesh(new THREE.SphereGeometry(0.15, 32, 24), lit(col, 0.6)), [-1.24, 0, 0.13], g); d.scale.z = 0.6;
    at(text(n, '#ffffff', { em: 0.25, left: true, depth: 0.03 }), [-0.95, 0.15, 0.13], g);
    at(text(s, col, { em: 0.15, left: true, depth: 0.02 }), [-0.95, -0.21, 0.13], g);
    return g;
  });
  const name = group(); at(text('Beauty Lens', '#ffffff', { width: 3.35 }), [0, 0, 0], name);
  const cta = group();
  at(new THREE.Mesh(slab(3.3, 0.84, 0.2, 0.41, 0.06), ctaGlass), [0, 0, 0], cta);
  at(text('Scan before you buy', '#ffffff', { width: 2.6, depth: 0.04 }), [0, 0, 0.17], cta);

  // ---------------- zarralar
  let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const N = 60; const base = Array.from({ length: N }, () => [(rnd() - 0.5) * 9, rnd() * 9, rnd() * -4 + 1.2, rnd() * 6.28]);
  const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 3), 3));
  const pc = document.createElement('canvas'); pc.width = pc.height = 32;
  const p2 = pc.getContext('2d')!; const gr = p2.createRadialGradient(16, 16, 0, 16, 16, 16);
  gr.addColorStop(0, '#fff'); gr.addColorStop(0.35, 'rgba(230,215,255,.8)'); gr.addColorStop(1, 'rgba(200,180,255,0)');
  p2.fillStyle = gr; p2.fillRect(0, 0, 32, 32);
  const dust = new THREE.Points(pg, new THREE.PointsMaterial({ size: 0.075, map: new THREE.CanvasTexture(pc), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  dust.frustumCulled = false; scene.add(dust);

  const show = (o: THREE.Object3D, t: number, t0: number, t1: number, p: V3, k0 = 1) => {
    const k = out(win(t, t0, t0 + 0.45)), q = ease(win(t, t1 - 0.25, t1));
    o.visible = k > 0 && q < 1;
    const s = k0 * (0.55 + 0.45 * k) * (1 - 0.95 * q) * (1 + 0.07 * Math.sin(Math.PI * win(t, t0 + 0.27, t0 + 0.68)));
    o.position.set(p[0], p[1] - 0.5 * (1 - k), p[2]); o.scale.setScalar(Math.max(0.001, s));
  };

  const pose = (t: number) => {
    show(hook, t, -1, 1.6, [0, 2.42, 0.6]);
    show(scan, t, 2.75, 6.2, [0, 2.42, 0.6]);
    show(rule, t, 6.2, 10.6, [0, 2.55, 0.6]);
    const k3 = ease(win(t, 6, 6.9)), o = ease(win(t, 10.3, 10.85));
    bottle.visible = o < 1;
    bottle.position.set(...mix([0, -0.72 + 0.1 * k3 + 0.05 * Math.sin((t * Math.PI) / 2), -2.2 * k3], [0, 1.35, -0.9], o));
    bottle.scale.setScalar(1.1 * (1 - 0.97 * o));
    bottle.rotation.y = -0.85 + 0.85 * ease(win(t, 0, 3)) + 0.45 * ease(win(t, 6, 10.5)) + 3 * ease(win(t, 10.3, 10.9));

    lens.visible = (t >= 2.7 && t < 6.75) || t >= 10.35;
    if (t < 6.75) {
      const ki = out(win(t, 2.7, 3.5)), dn = ease(win(t, 3.5, 5.9)), ko = ease(win(t, 6.05, 6.75));
      lens.position.set(...mix(mix([4.2, 0.9, 2], [0, -0.1 - 1.1 * dn, 1.75], ki), [-4.4, -0.6, 2], ko));
      lens.scale.setScalar(1); lens.rotation.y = 0.7 * (1 - ki) - 0.7 * ko;
    } else {
      const k = out(win(t, 10.35, 11.5));
      lens.position.set(0, 1.35 + 0.04 * Math.sin(t * 1.57), 0.4);
      lens.scale.setScalar(0.25 + 0.95 * k);
      lens.rotation.y = 2 * Math.PI * (1 - k) + 0.2 * Math.sin((t - 11.7) * 1.3) * win(t, 11.7, 12.2);
    }
    const dk = out(win(t, 11.4, 11.9)) * pulse(t, 11.7, 0.4);
    dot.visible = t > 11.4; dot.scale.set(dk || 0.001, dk || 0.001, 0.6 * dk || 0.001);

    beam.visible = t > 3.5 && t < 6;
    const b = 0.5 - 0.5 * Math.cos(((t - 3.5) / 2.5) * 4 * Math.PI);
    beam.position.set(0, -1.75 * b, 1.2); beam.scale.x = Math.max(0.02, Math.min(win(t, 3.5, 3.7), 1 - win(t, 5.8, 6)));

    chips.forEach((c, i) => {
      const t0 = 6.6 + i * 0.5, k = out(win(t, t0, t0 + 0.6)), q = ease(win(t, 10.1 + i * 0.08, 10.55 + i * 0.08)), s = i % 2 ? -1 : 1;
      c.visible = k > 0 && q < 1;
      c.position.set(s * 5.5 * (1 - k - q), 1.0 - i * 1.15 + 0.03 * Math.sin((t + i) * 1.96), 0.9);
      c.rotation.y = s * 0.6 * (1 - k) + 0.07 * Math.sin(t * 1.4 + i);
    });
    show(name, t, 11.5, 99, [0, -0.45, 0.6]);
    show(cta, t, 12.2, 99, [0, -1.6, 0.6], pulse(t, 13.2) * pulse(t, 14.1));

    const a = pg.attributes.position as THREE.BufferAttribute;
    base.forEach(([bx, by, bz, ph], i) => a.setXYZ(i, bx + 0.15 * Math.sin(t * 0.7 + ph), ((by + t * 0.25) % 9) - 4.5, bz));
    a.needsUpdate = true;

    const [t0, t1, p, q] = RAKURS.find((r) => t < r[1] - 1e-4)!;
    let k = win(t, t0, t1); if (t0 === 10.6) k = out(k);
    const [az, h, d, ty] = p.map((v, i) => lerp(v, q[i], k));
    // yakuniy sekin yaqinlashish
    const e = t > 12.5 ? (t - 12.5) / 2.5 : 0;
    const A = ((az - 6 * ease(clamp(e))) * Math.PI) / 180, D = d - 0.6 * ease(clamp(e));
    cam.position.set(D * Math.sin(A), ty + h, D * Math.cos(A)); cam.lookAt(0, ty, 0); cam.updateMatrixWorld();
    scene.environmentRotation.y = 0.5 * Math.sin(t * 0.6); // aks sirpanadi
  };

  const c3 = new THREE.Vector3();
  return (t: number) => {
    pose(t);
    if (lens.visible) {
      lens.getWorldPosition(c3).project(cam);
      lm.uniforms.c.value.set(c3.x * 0.5 + 0.5, c3.y * 0.5 + 0.5);
      lm.uniforms.mag.value = t < 7 ? 1.45 : 1.15;
      lens.visible = false; renderer.setRenderTarget(rt); renderer.render(scene, cam); renderer.setRenderTarget(null); lens.visible = true;
    }
    renderer.render(scene, cam);
  };
};
