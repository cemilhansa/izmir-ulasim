// 3B görünüm: yatık harita, binalar (WebGL) ve otobüs çizimi (2B tuval). Binaların yeri gerçek, yüksekliklerinin çoğu tahmin.
// Koordinatlar: x doğu, y güney (metre). Yatık düzlemde bir nokta: (u, v) piksel, menteşeye göre; w derinlik bölenidir.
function UcBoyut({ X, Y, boya, tuval, kok = 'veri/bina/' }) {
  const gl = tuval.getContext('webgl', { antialias: true, alpha: false }); if (!gl) return null;
  const ORTAK = `precision highp float;uniform vec2 uE,uP;uniform vec4 uA;uniform float uD;varying float vS;
vec4 yer(vec2 q,float h){float u=q.x*uA.x-q.y*uA.y,v=q.x*uA.y+q.y*uA.x,w=1.-(v*uA.w+h*uA.z)/uD;vS=w;
return vec4((2.*uP.x/uE.x-1.)*w+2.*u/uE.x,-((2.*uP.y/uE.y-1.)*w+2.*(v*uA.z-h*uA.w)/uE.y),1.03*w-.203,w);}`;
  const program = (v, f) => { const p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, ORTAK + v], [gl.FRAGMENT_SHADER, 'precision mediump float;varying float vS;uniform vec3 uSis;' + f]]) { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); gl.attachShader(p, o); }
    gl.bindAttribLocation(p, 0, 'a'); gl.linkProgram(p); const u = {}; for (const k of ['uE', 'uP', 'uA', 'uD', 'uSis', 'uO', 'uZ', 'uY', 'uCati', 'uDuvar']) u[k] = gl.getUniformLocation(p, k); return { p, u }; };
  let zeminP, binaP, doku, dortgen, bozuk = false; const parca = new Map(); let liste = null, sayac = 0;
  function hazirla() {
    zeminP = program('attribute vec4 a;varying vec2 t;void main(){t=a.zw;gl_Position=yer(a.xy,0.);}', 'varying vec2 t;uniform sampler2D s;void main(){gl_FragColor=vec4(mix(texture2D(s,t).rgb,uSis,smoothstep(1.7,3.2,vS)),1.);}');
    // a: x, y (0,25 m), z (0,25 m), ışık (0-255; çatı 255)
    binaP = program('attribute vec4 a;uniform vec2 uO;uniform float uZ,uY;varying float i,c;void main(){c=step(254.5,a.w);i=a.w/255.*(a.z>0.?1.:.82);gl_Position=yer(uO+vec2(a.x,-a.y)*uZ,a.z*uZ*uY);}', 'varying float i,c;uniform vec3 uCati,uDuvar;void main(){gl_FragColor=vec4(mix(c>.5?uCati:uDuvar*i,uSis,smoothstep(1.5,2.9,vS)),1.);}');
    dortgen = gl.createBuffer(); doku = gl.createTexture(); parca.clear(); gl.enable(gl.DEPTH_TEST);
  }
  try { hazirla(); } catch { return null; }
  tuval.addEventListener('webglcontextlost', e => { e.preventDefault(); bozuk = true; }); tuval.addEventListener('webglcontextrestored', () => { hazirla(); bozuk = false; api.dokuEski = true; boya(); });
  // dışbükey olmayan çatılar için kulak kesme; köşeler saat yönünün tersine
  function ucgenle(p) {
    const n = p.length / 2, s = [...Array(n).keys()], o = [], al = (a, b, c) => (p[2 * b] - p[2 * a]) * (p[2 * c + 1] - p[2 * a + 1]) - (p[2 * b + 1] - p[2 * a + 1]) * (p[2 * c] - p[2 * a]);
    for (let tur = 0, i = 0; s.length > 3 && tur <= s.length;) {
      const m = s.length, a = s[(i + m - 1) % m], b = s[i % m], c = s[(i + 1) % m];
      if (al(a, b, c) > 0 && !s.some(q => q !== a && q !== b && q !== c && al(a, b, q) >= 0 && al(b, c, q) >= 0 && al(c, a, q) >= 0)) { o.push(a, b, c); s.splice(i % m, 1); tur = 0; } else { i = (i + 1) % m; tur++; } if (i >= s.length) i = 0;
    }
    if (s.length >= 3) for (let i = 1; i < s.length - 1; i++) o.push(s[0], s[i], s[i + 1]); return o;
  }
  function orgu(b) { // dosya -> köşe dizisi
    const d = new DataView(b), v = []; let k = 0, bina = 0;
    while (k < b.byteLength) {
      const n = d.getUint8(k), z = d.getUint8(k + 1) * 2, p = []; k += 2; for (let i = 0; i < 2 * n; i++, k += 2) p.push(d.getInt16(k, true));
      for (let i = 0; i < n; i++) { const j = (i + 1) % n, x = p[2 * i], y = p[2 * i + 1], x1 = p[2 * j], y1 = p[2 * j + 1], L = Math.hypot(x1 - x, y1 - y) || 1, w = Math.round(212 + 38 * ((y1 - y) / L * -.55 + -(x1 - x) / L * -.83)); v.push(x, y, 0, w, x1, y1, 0, w, x1, y1, z, w, x, y, 0, w, x1, y1, z, w, x, y, z, w); }
      for (const i of ucgenle(p)) v.push(p[2 * i], p[2 * i + 1], z, 255); bina++;
    }
    return [new Int16Array(v), bina];
  }
  async function al(k) {
    const o = { n: 0, son: ++sayac }; parca.set(k, o);
    try { const r = await fetch(kok + k + '.bin'); if (!r.ok) throw 0; const [v, b] = orgu(await r.arrayBuffer()); if (parca.get(k) !== o) return; o.b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, o.b); gl.bufferData(gl.ARRAY_BUFFER, v, gl.STATIC_DRAW); o.n = v.length / 4; o.bina = b; boya(); }
    catch { o.hata = Date.now(); }
  }
  const listeAl = () => { liste = new Set(); fetch(kok + 'liste.json').then(r => r.ok ? r.json() : Promise.reject()).then(l => { liste = new Set(l); boya(); }).catch(() => setTimeout(() => { liste = null; }, 8000)); };
  const rgb = s => s.match(/[\d.]+/g).slice(0, 3).map(x => x / 255);
  // g: { bak, W, H, r, P, D, be, fi, t (0-1 geçiş), taban, tb, yeni, kose: ekran köşelerinin dünya yeri, sis, koyu }
  function ciz(g) {
    if (bozuk) return; const w = Math.round(g.W * g.r), h = Math.round(g.H * g.r); if (tuval.width !== w || tuval.height !== h) { tuval.width = w; tuval.height = h; }
    const sis = rgb(g.sis), z = g.bak.z; gl.viewport(0, 0, w, h); gl.clearColor(...sis, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    const ortak = q => { gl.useProgram(q.p); gl.uniform2f(q.u.uE, g.W, g.H); gl.uniform2f(q.u.uP, ...g.P); gl.uniform4f(q.u.uA, Math.cos(g.be), Math.sin(g.be), Math.cos(g.fi), Math.sin(g.fi)); gl.uniform1f(q.u.uD, g.D); gl.uniform3f(q.u.uSis, ...sis); };
    const kay = (x, y) => [(x - g.bak.x) * z + g.W / 2 - g.P[0], (y - g.bak.y) * z + g.H / 2 - g.P[1]];
    ortak(zeminP); gl.disable(gl.DEPTH_TEST); gl.bindTexture(gl.TEXTURE_2D, doku);
    if (g.yeni || api.dokuEski) { api.dokuEski = false; gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, g.taban); for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v); }
    const b = g.tb, c = Math.cos(b.be), s = Math.sin(b.be), q = []; for (const [i, j] of [[0, 0], [1, 0], [0, 1], [1, 1]]) { const u = (i - .5) * b.w / b.z, v = (j - .5) * b.h / b.z; q.push(...kay(b.x + u * c + v * s, b.y - u * s + v * c), i, j); }
    gl.enableVertexAttribArray(0); gl.bindBuffer(gl.ARRAY_BUFFER, dortgen); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(q), gl.STREAM_DRAW); gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 0, 0); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    const boy = Math.max(0, Math.min(1, (z - .09) / .07)) * g.t; api.bina = 0; if (!boy) return; if (!liste) listeAl();
    // ekrandaki hücreler; en çok 30, ortaya yakın olanlar önce
    const xs = g.kose.map(k => k[0]), ys = g.kose.map(k => k[1]), lo = x => (x / 87200 + 27) * 100, la = y => (38.42 - y / 111200) * 100, l = [];
    for (let i = Math.floor(la(Math.max(...ys))); i <= la(Math.min(...ys)); i++) for (let j = Math.floor(lo(Math.min(...xs))); j <= lo(Math.max(...xs)); j++) if (liste?.has(i + '_' + j)) l.push([i + '_' + j, X(j / 100), Y(i / 100)]);
    const ox = g.odak[0] - 436, oy = g.odak[1] + 556; l.sort((a, b) => Math.hypot(a[1] - ox, a[2] - oy) - Math.hypot(b[1] - ox, b[2] - oy)); l.length = Math.min(l.length, 30);
    gl.enable(gl.DEPTH_TEST); ortak(binaP); gl.uniform1f(binaP.u.uZ, z / 4); gl.uniform1f(binaP.u.uY, boy); gl.uniform3f(binaP.u.uCati, ...(g.koyu ? [.235, .31, .41] : [.985, .97, .945])); gl.uniform3f(binaP.u.uDuvar, ...(g.koyu ? [.2, .265, .355] : [.9, .865, .815]));
    for (const [k, x, y] of l) { let o = parca.get(k); if (o?.hata && Date.now() - o.hata > 8000) { parca.delete(k); o = null; } if (!o) { al(k); continue; } o.son = ++sayac; if (!o.n) continue; gl.uniform2f(binaP.u.uO, ...kay(x, y)); gl.bindBuffer(gl.ARRAY_BUFFER, o.b); gl.vertexAttribPointer(0, 4, gl.SHORT, false, 0, 0); gl.drawArrays(gl.TRIANGLES, 0, o.n); api.bina += o.bina; }
    if (parca.size > 60) for (const [k, o] of [...parca].sort((a, b) => a[1].son - b[1].son).slice(0, parca.size - 45)) { if (o.b) gl.deleteBuffer(o.b); parca.delete(k); }
  }
  const api = { ciz, bina: 0, dokuEski: false }; return api;
}
// Otobüs: gerçek oranlarda kutu, okunaklı kalsın diye uzaklaştıkça büyütülür. izd(x, y, h) metre -> ekran; yon: [doğu, güney]
function otobusCiz(cx, izd, z, x, y, yon, renk, k = Math.max(1, 52 / (11.5 * z))) {
  const L = 5.75 * k, G = 1.4 * k, [fx, fy] = yon, n = (f, s, h) => izd(x + fx * f - fy * s, y + fy * f + fx * s, h);
  const cok = (l, c, a = 1) => { cx.globalAlpha = a; cx.beginPath(); l.forEach((p, i) => i ? cx.lineTo(...p) : cx.moveTo(...p)); cx.closePath(); cx.fillStyle = c; if (c === 'hale') { cx.strokeStyle = '#fff'; cx.lineWidth = 5; cx.lineJoin = 'round'; cx.stroke(); } else cx.fill(); cx.globalAlpha = 1; };
  const on = l => { let s = 0; l.forEach((p, i) => { const q = l[(i + 1) % l.length]; s += p[0] * q[1] - q[0] * p[1]; }); return s > 0; }, a0 = .45 * k, a1 = 3.2 * k, c0 = 1.45 * k, c1 = 2.6 * k;
  cok([[-L - .5 * k, -G - .5 * k], [L + .5 * k, -G - .5 * k], [L + .5 * k, G + .5 * k], [-L - .5 * k, G + .5 * k]].map(([f, s]) => n(f, s, 0)), '#000', .28);
  for (const h of [a0, a1]) cok([n(-L, -G, h), n(L, -G, h), n(L, G, h), n(-L, G, h)], 'hale'); for (const [f, s] of [[-L, -G], [L, -G], [L, G], [-L, G]]) cok([n(f, s, a0), n(f, s, a1)], 'hale');
  const yuz = (P, golge, cam) => { const q = [P(0, a0), P(1, a0), P(1, a1), P(0, a1)].reverse(); if (!on(q)) return; cok(q, renk); if (golge) cok(q, '#000', golge); for (const [u, v] of cam) cok([P(u, c0), P(v, c0), P(v, c1), P(u, c1)], '#dff1ff', .93); };
  const pen = [0, 1, 2, 3, 4].map(i => [.04 + i * .19, .2 + i * .19]);
  yuz((t, h) => n(-L + 2 * L * t, G, h), .16, pen); yuz((t, h) => n(L - 2 * L * t, -G, h), .16, pen); yuz((t, h) => n(L, G - 2 * G * t, h), .05, [[.08, .92]]); yuz((t, h) => n(-L, -G + 2 * G * t, h), .26, [[.2, .8]]);
  cok([n(-L, -G, a1), n(L, -G, a1), n(L, G, a1), n(-L, G, a1)], renk); cok([n(-L, -G, a1), n(L, -G, a1), n(L, G, a1), n(-L, G, a1)], '#fff', .3); cok([n(-L * .5, -G * .55, a1), n(-L * .05, -G * .55, a1), n(-L * .05, G * .55, a1), n(-L * .5, G * .55, a1)], '#fff', .6);
  return n(0, 0, a1);
}
