/* Motor 3D mínimo (WebGL puro, sem bibliotecas externas) */
'use strict';
const M4 = {
  id: () => [1,0,0,0, 0,1,0,0, 0,0,1,0, 0,0,0,1],
  mul(a, b) { const r = new Array(16); for (let c = 0; c < 4; c++) for (let l = 0; l < 4; l++) r[c*4+l] = a[l]*b[c*4] + a[4+l]*b[c*4+1] + a[8+l]*b[c*4+2] + a[12+l]*b[c*4+3]; return r; },
  t: (x, y, z) => [1,0,0,0, 0,1,0,0, 0,0,1,0, x,y,z,1],
  s: (x, y, z) => [x,0,0,0, 0,y,0,0, 0,0,z,0, 0,0,0,1],
  rx: a => { const c = Math.cos(a), s = Math.sin(a); return [1,0,0,0, 0,c,s,0, 0,-s,c,0, 0,0,0,1]; },
  ry: a => { const c = Math.cos(a), s = Math.sin(a); return [c,0,-s,0, 0,1,0,0, s,0,c,0, 0,0,0,1]; },
  rz: a => { const c = Math.cos(a), s = Math.sin(a); return [c,s,0,0, -s,c,0,0, 0,0,1,0, 0,0,0,1]; },
  persp(fov, asp, n, f) { const k = 1/Math.tan(fov/2); return [k/asp,0,0,0, 0,k,0,0, 0,0,(f+n)/(n-f),-1, 0,0,2*f*n/(n-f),0]; },
  look(e, c) {
    const nz = norm([e[0]-c[0], e[1]-c[1], e[2]-c[2]]), x = norm(cross([0,1,0], nz)), y = cross(nz, x);
    return [x[0],y[0],nz[0],0, x[1],y[1],nz[1],0, x[2],y[2],nz[2],0, -dot(x,e),-dot(y,e),-dot(nz,e),1];
  }
};
const dot = (a, b) => a[0]*b[0] + a[1]*b[1] + a[2]*b[2];
const cross = (a, b) => [a[1]*b[2]-a[2]*b[1], a[2]*b[0]-a[0]*b[2], a[0]*b[1]-a[1]*b[0]];
const norm = a => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0]/l, a[1]/l, a[2]/l]; };

function criarMotor(canvas) {
  const gl = canvas.getContext('webgl', { alpha: true, antialias: true, premultipliedAlpha: true });
  if (!gl) return null;
  const sh = (t, src) => { const s = gl.createShader(t); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; };
  const prog = (v, f) => { const p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, v)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, f)); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p)); const u = {}, a = {};
    for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { const n = gl.getActiveUniform(p, i).name; u[n] = gl.getUniformLocation(p, n); }
    for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_ATTRIBUTES); i++) { const n = gl.getActiveAttrib(p, i).name; a[n] = gl.getAttribLocation(p, n); }
    return { p, u, a }; };

  const solido = prog(
    `attribute vec3 pos, nor; uniform mat4 vp, m; varying vec3 N, W;
     void main(){ vec4 w = m*vec4(pos,1.0); W = w.xyz; N = mat3(m)*nor; gl_Position = vp*w; }`,
    `precision mediump float; varying vec3 N, W;
     uniform vec3 cor, sol, solCor, ceu, chao, luzPos, luzCor, nevoa, olho; uniform float emissivo, alfa, nevoaD;
     void main(){
       vec3 n = normalize(N); vec3 v = normalize(olho - W);
       float d = max(dot(n, sol), 0.0); d = mix(d, smoothstep(0.0, 0.6, d), 0.5);
       vec3 amb = mix(chao, ceu, n.y*0.5+0.5);
       vec3 L = luzPos - W; float dl = length(L); float pl = max(dot(n, L/dl), 0.0) / (1.0 + dl*dl*0.09);
       float borda = pow(1.0 - max(dot(n, v), 0.0), 3.0);
       vec3 c = cor*(amb + solCor*d + luzCor*pl) + ceu*borda*0.35;
       c = mix(c, cor, emissivo);
       float f = clamp((length(olho - W) - 14.0) * nevoaD, 0.0, 0.85);
       c = mix(c, nevoa, f);
       gl_FragColor = vec4(c*alfa, alfa);
     }`);
  const quadro = prog(
    `attribute vec2 uv; uniform mat4 vp; uniform vec3 base, dir; uniform float tam; varying vec2 T;
     void main(){ T = vec2(uv.x, uv.y); vec3 p = base + dir*(uv.x-0.5)*tam + vec3(0.0, (0.992-uv.y)*tam, 0.0); gl_Position = vp*vec4(p,1.0); }`,
    `precision mediump float; varying vec2 T; uniform sampler2D tex; uniform vec3 tinta; uniform float alfa;
     void main(){ vec4 c = texture2D(tex, T); if(c.a < 0.03) discard; gl_FragColor = vec4(c.rgb*tinta, c.a)*alfa; }`);
  const pontos = prog(
    `attribute vec3 pos; attribute float tam; uniform mat4 vp; uniform float escala; varying float K;
     void main(){ gl_Position = vp*vec4(pos,1.0); gl_PointSize = tam*escala/gl_Position.w; K = tam; }`,
    `precision mediump float; uniform vec3 cor; uniform float alfa; varying float K;
     void main(){ vec2 d = gl_PointCoord-0.5; float r = length(d)*2.0; float a = (1.0 - smoothstep(0.1, 1.0, r))*alfa; gl_FragColor = vec4(cor*a, a*0.6); }`);

  const buf = (dados, alvo = gl.ARRAY_BUFFER, uso = gl.STATIC_DRAW) => { const b = gl.createBuffer(); gl.bindBuffer(alvo, b); gl.bufferData(alvo, dados, uso); return b; };
  function malha(pos, nor, idx) { return { p: buf(new Float32Array(pos)), n: buf(new Float32Array(nor)), i: buf(new Uint16Array(idx), gl.ELEMENT_ARRAY_BUFFER), q: idx.length }; }
  // grade paramétrica: f(u,v) -> [posição, normal]
  function grade(nu, nv, f) {
    const P = [], N = [], I = [];
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const [p, n] = f(i/nu, j/nv); P.push(...p); N.push(...norm(n)); }
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j*(nu+1)+i, b = a+nu+1; I.push(a, a+1, b, b, a+1, b+1); }
    return malha(P, N, I);
  }
  const TAU = Math.PI*2;
  const esfera = grade(24, 16, (u, v) => { const t = u*TAU, f = v*Math.PI; const p = [Math.sin(f)*Math.cos(t), Math.cos(f), -Math.sin(f)*Math.sin(t)]; return [p, p]; });
  const revol = perfil => grade(28, perfil.length-1, (u, v) => { const k = Math.round(v*(perfil.length-1)), [r, y, nr, ny] = perfil[k], t = u*TAU; return [[r*Math.cos(t), y, -r*Math.sin(t)], [nr*Math.cos(t), ny, -nr*Math.sin(t)]]; });
  const cilindro = revol([[0,.5,0,1], [1,.5,0,1], [1,.5,1,0], [1,-.5,1,0], [1,-.5,0,-1], [0,-.5,0,-1]].reverse());
  const cone = revol([[0,-.5,0,-1], [1,-.5,0,-1], [1,-.5,1,.6], [0,.5,1,.6]]);
  const caixa = (() => { const P=[], N=[], I=[];
    [[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]].forEach(n => { const a = Math.abs(n[1]) ? [1,0,0] : [0,1,0], b = cross(n, a), o = P.length/3;
      [[-1,-1],[1,-1],[1,1],[-1,1]].forEach(([s,t]) => { P.push(...[0,1,2].map(k => (n[k] + a[k]*s + b[k]*t)*0.5)); N.push(...n); }); I.push(o,o+1,o+2, o,o+2,o+3); });
    return malha(P, N, I); })();
  // tubo ao longo de um caminho fechado
  function tubo(caminho, raio, seg = 200) {
    return grade(10, seg, (u, v) => { const c = caminho(v % 1), c2 = caminho((v+0.002) % 1), tg = norm([c2[0]-c[0], c2[1]-c[1], c2[2]-c[2]]);
      const a = norm(cross(tg, [0,0,1])), b = cross(tg, a), t = u*TAU, n = [0,1,2].map(k => a[k]*Math.cos(t) + b[k]*Math.sin(t));
      return [[0,1,2].map(k => c[k] + n[k]*raio), n]; });
  }
  // caixa com cantos arredondados, no tamanho pedido (guardada para reutilizar)
  const caixas = {};
  function caixaR(w, h, d) {
    const chaveC = w.toFixed(3) + '|' + h.toFixed(3) + '|' + d.toFixed(3);
    if (caixas[chaveC]) return caixas[chaveC];
    const meia = [w/2, h/2, d/2], r = Math.min(.07, Math.min(w, h, d)*.42);
    const eixo = k => { const a = meia[k]; return [-a, -a + r*.3, -a + r*.65, -a + r, a - r, a - r*.65, a - r*.3, a]; };
    const P = [], N = [], I = [];
    for (let e = 0; e < 3; e++) for (const lado of [-1, 1]) {
      const i1 = (e+1) % 3, i2 = (e+2) % 3, A = eixo(i1), B = eixo(i2), o = P.length/3;
      B.forEach(vb => A.forEach(va => {
        const q = [0,0,0]; q[e] = lado*meia[e]; q[i1] = va; q[i2] = vb;
        const dentro = q.map((v, k) => Math.max(-meia[k] + r, Math.min(meia[k] - r, v)));
        const n = norm([q[0]-dentro[0], q[1]-dentro[1], q[2]-dentro[2]]);
        P.push(dentro[0] + n[0]*r, dentro[1] + n[1]*r, dentro[2] + n[2]*r); N.push(...n);
      }));
      for (let j = 0; j < 7; j++) for (let i = 0; i < 7; i++) { const a = o + j*8 + i, b = a + 8; I.push(a, a+1, b, b, a+1, b+1); }
    }
    return (caixas[chaveC] = malha(P, N, I));
  }
  const toro = tubo(v => [Math.cos(v*TAU), Math.sin(v*TAU), 0], 0.12, 48);

  // coração inteiriço e estufado (largura 1, frente virada para +z)
  const pontoCor = (u, v) => {
    const t = u*TAU, f = v*Math.PI, s = Math.sin(t), r = Math.pow(Math.max(0, Math.sin(f)), .85);
    const x = -16*s*s*s/32, y = (13*Math.cos(t) - 5*Math.cos(2*t) - 2*Math.cos(3*t) - Math.cos(4*t) + 2.5)/32;
    // o miolo segue uma elipse lisa; o contorno de coração surge na borda (sem vinco no meio)
    const k = r*r*r, ex = -.4*s, ey = .36*Math.cos(t) - .02;
    return [(ex + (x - ex)*k)*r, (ey + (y - ey)*k)*r, .21*Math.cos(f)];
  };
  const coracao = grade(96, 24, (u, v) => {
    const p = pontoCor(u, v);
    if (v < .001 || v > .999) return [p, [0, 0, v < .5 ? 1 : -1]];
    const a = pontoCor(u + .002, v), b = pontoCor(u - .002, v), c = pontoCor(u, v + .002), d = pontoCor(u, v - .002);
    let n = cross([0,1,2].map(k => c[k] - d[k]), [0,1,2].map(k => a[k] - b[k]));
    if (dot(n, p) < 0) n = n.map(k => -k);
    if (Math.hypot(...n) < 1e-9) n = [p[0], p[1], p[2]];
    return [p, n];
  });

  const quadUV = buf(new Float32Array([0,0, 1,0, 0,1, 0,1, 1,0, 1,1]));
  function textura(img) { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); return t; }

  let atual = null, quadroAmb = {};
  function usar(P) { if (atual === P) return; if (atual) for (const k in atual.a) gl.disableVertexAttribArray(atual.a[k]); atual = P; gl.useProgram(P.p); for (const k in P.a) gl.enableVertexAttribArray(P.a[k]); }
  const ptsPos = gl.createBuffer(), ptsTam = gl.createBuffer();

  return {
    gl, esfera, cilindro, cone, caixa, caixaR, coracao, toro, tubo, textura,
    comecar(amb) {
      const dpr = Math.min(devicePixelRatio || 1, 2), w = Math.round(canvas.clientWidth*dpr), h = Math.round(canvas.clientHeight*dpr);
      if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
      gl.viewport(0, 0, w, h); gl.clearColor(0,0,0,0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.enable(gl.DEPTH_TEST); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      quadroAmb = amb; atual = null;
      usar(solido); const u = solido.u;
      gl.uniformMatrix4fv(u.vp, false, amb.vp); gl.uniform3fv(u.sol, amb.sol); gl.uniform3fv(u.solCor, amb.solCor);
      gl.uniform3fv(u.ceu, amb.ceu); gl.uniform3fv(u.chao, amb.chao); gl.uniform3fv(u.luzPos, amb.luzPos); gl.uniform3fv(u.luzCor, amb.luzCor);
      gl.uniform3fv(u.nevoa, amb.nevoa); gl.uniform3fv(u.olho, amb.olho); gl.uniform1f(u.nevoaD, 0.022);
    },
    desenhar(mesh, m, cor, emissivo = 0, alfa = 1) {
      usar(solido); const u = solido.u, a = solido.a;
      gl.depthMask(alfa >= 1);
      gl.uniformMatrix4fv(u.m, false, m); gl.uniform3fv(u.cor, cor); gl.uniform1f(u.emissivo, emissivo); gl.uniform1f(u.alfa, alfa);
      gl.bindBuffer(gl.ARRAY_BUFFER, mesh.p); gl.vertexAttribPointer(a.pos, 3, gl.FLOAT, false, 0, 0);
      gl.bindBuffer(gl.ARRAY_BUFFER, mesh.n); gl.vertexAttribPointer(a.nor, 3, gl.FLOAT, false, 0, 0);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, mesh.i); gl.drawElements(gl.TRIANGLES, mesh.q, gl.UNSIGNED_SHORT, 0);
      gl.depthMask(true);
    },
    sprite(tex, base, tam, dir, tinta, alfa = 1) {
      usar(quadro); const u = quadro.u;
      gl.uniformMatrix4fv(u.vp, false, quadroAmb.vp); gl.uniform3fv(u.base, base); gl.uniform3fv(u.dir, dir); gl.uniform1f(u.tam, tam);
      gl.uniform3fv(u.tinta, tinta); gl.uniform1f(u.alfa, alfa); gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.bindBuffer(gl.ARRAY_BUFFER, quadUV); gl.vertexAttribPointer(quadro.a.uv, 2, gl.FLOAT, false, 0, 0);
      gl.drawArrays(gl.TRIANGLES, 0, 6);
    },
    particulas(pos, tam, cor, alfa) {
      usar(pontos); const u = pontos.u;
      gl.depthMask(false); gl.uniformMatrix4fv(u.vp, false, quadroAmb.vp); gl.uniform3fv(u.cor, cor); gl.uniform1f(u.alfa, alfa); gl.uniform1f(u.escala, canvas.height/100);
      gl.bindBuffer(gl.ARRAY_BUFFER, ptsPos); gl.bufferData(gl.ARRAY_BUFFER, pos, gl.DYNAMIC_DRAW); gl.vertexAttribPointer(pontos.a.pos, 3, gl.FLOAT, false, 0, 0);
      gl.bindBuffer(gl.ARRAY_BUFFER, ptsTam); gl.bufferData(gl.ARRAY_BUFFER, tam, gl.STATIC_DRAW); gl.vertexAttribPointer(pontos.a.tam, 1, gl.FLOAT, false, 0, 0);
      gl.drawArrays(gl.POINTS, 0, tam.length); gl.depthMask(true);
    }
  };
}
