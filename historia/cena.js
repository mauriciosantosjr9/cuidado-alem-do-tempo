/* A história: cada trecho da rolagem é um capítulo. Tudo é desenhado a cada quadro a partir de p (0 a 1). */
'use strict';
(function () {
const tela = document.getElementById('mundo');
const E = criarMotor(tela);
if (!E) { document.body.classList.add('sem3d'); return; }

const TAU = Math.PI*2;
const clamp = x => x < 0 ? 0 : x > 1 ? 1 : x;
const faixa = (p, a, b) => { const x = clamp((p-a)/(b-a)); return x*x*(3-2*x); };
const mola = x => { x = clamp(x) - 1; return 1 + 2.4*x*x*x + 1.4*x*x; };
const mix = (a, b, t) => a + (b-a)*t;
const mixV = (a, b, t) => a.map((v, i) => mix(v, b[i], t));
const rgb = h => [parseInt(h.slice(1,3),16)/255, parseInt(h.slice(3,5),16)/255, parseInt(h.slice(5,7),16)/255];
const chave = (p, lista) => {            // interpola entre chaves [p, valor]
  if (p <= lista[0][0]) return lista[0][1];
  for (let i = 1; i < lista.length; i++) if (p <= lista[i][0]) { const [a, va] = lista[i-1], [b, vb] = lista[i], k = faixa(p, a, b); return Array.isArray(va) ? mixV(va, vb, k) : mix(va, vb, k); }
  return lista[lista.length-1][1];
};
// matrizes: posição, rotação, escala
const tr = (pai, x, y, z, ry = 0, rz = 0, rx = 0) => { let m = M4.mul(pai, M4.t(x, y, z)); if (ry) m = M4.mul(m, M4.ry(ry)); if (rz) m = M4.mul(m, M4.rz(rz)); if (rx) m = M4.mul(m, M4.rx(rx)); return m; };
const d = (mesh, m, sx, sy, sz, cor, em, a) => E.desenhar(mesh, M4.mul(m, M4.s(sx, sy, sz)), cor, em, a);
const bola = (m, x, y, z, r, cor, em, a) => d(E.esfera, tr(m, x, y, z), r, r, r, cor, em, a);
const liso = (m, x, y, z, w, h, dp, cor, em, a) => d(E.caixa, tr(m, x, y, z), w, h, dp, cor, em, a);
const bloco = (m, x, y, z, w, h, dp, cor, em, a) => E.desenhar(E.caixaR(w, h, dp), tr(m, x, y, z), cor, em, a);
function membro(m, a, b, r, cor) {       // cápsula entre dois pontos
  const v = [b[0]-a[0], b[1]-a[1], b[2]-a[2]], L = Math.hypot(...v) || 1e-3, y = [v[0]/L, v[1]/L, v[2]/L];
  const x = norm(cross(y, Math.abs(y[2]) > .9 ? [1,0,0] : [0,0,1])), z = cross(x, y);
  const q = [x[0],x[1],x[2],0, y[0],y[1],y[2],0, z[0],z[1],z[2],0, (a[0]+b[0])/2, (a[1]+b[1])/2, (a[2]+b[2])/2, 1];
  d(E.cilindro, M4.mul(m, q), r, L, r, cor); bola(m, ...a, r, cor); bola(m, ...b, r, cor);
}

// ---------- pessoa estilo boneco (idoso e família) ----------
function pessoa(m, o) {
  const s = o.sentado || 0, pele = o.pele || rgb('#e9a878'), roupa = o.roupa, calca = o.calca || rgb('#5d6b66');
  const passo = o.passo || 0, baixo = o.cabisbaixo || 0, sorriso = o.sorriso ?? 1, acena = o.acena || 0;
  const quadril = mix(1.0, 0.72, s);
  for (const l of [-1, 1]) {
    const osc = Math.sin(passo + (l > 0 ? Math.PI : 0))*(o.andando || 0);
    const joelho = [l*.2, mix(.55, quadril, s), mix(osc*.22, .55, s)];
    const pe = [l*.22, mix(.12 + Math.max(0, osc)*.12, .1, s), mix(osc*.42, .62, s)];
    membro(m, [l*.18, quadril, 0], joelho, .14, calca); membro(m, joelho, pe, .12, calca);
    d(E.esfera, tr(m, pe[0], pe[1]-.01, pe[2]+.07), .14, .095, .22, rgb('#6b4a36'));
    d(E.esfera, tr(m, pe[0], pe[1]-.065, pe[2]+.075), .15, .045, .235, rgb('#efe6d8'));
    d(E.cilindro, tr(m, pe[0], pe[1]+.08, pe[2]), .128, .07, .128, calca);
  }
  const curva = baixo*.22, peito = quadril + .62;
  d(E.esfera, tr(m, 0, quadril+.34, curva*.3, 0, 0, curva), .4, .5, .31, roupa);
  d(E.esfera, tr(m, 0, quadril+.02, 0), .34, .22, .27, calca);
  d(E.cilindro, tr(m, 0, quadril+.13, curva*.1), .345, .06, .285, rgb('#4a3426'));
  bloco(m, 0, quadril+.13, curva*.1 + .285, .1, .075, .03, rgb('#d9b45c'), .2);
  const claro = mixV(roupa, [1,1,1], .55);
  for (const l of [-1, 1]) d(E.esfera, tr(m, l*.11, peito+.13, curva*.45 + .2, 0, -l*.55), .14, .055, .09, claro);
  for (let i = 0; i < 3; i++) bola(m, 0, peito - .05 - i*.15, curva*.3 + .305 - i*.002, .028, claro);
  d(E.cilindro, tr(m, 0, peito+.18, curva*.45), .13, .14, .13, pele);
  for (const l of [-1, 1]) {
    const osc = Math.sin(passo + (l > 0 ? 0 : Math.PI))*(o.andando || 0);
    const ombro = [l*.36, peito, curva*.4];
    let cot = [l*.52, peito-.32, mix(osc*.15, .12, s)], mao = [l*.5, peito-.66, mix(osc*.3, .42, s)];
    if (l > 0 && acena) { cot = mixV(cot, [.7, peito+.02, .1], acena); mao = mixV(mao, [.76 + Math.sin(performance.now()/160)*.14, peito+.46, .12], acena); }
    if (o.abraco && l === o.abraco[0]) { cot = mixV(cot, [l*.62, peito-.1, .2], o.abraco[1]); mao = mixV(mao, [l*.95, peito-.02, .25], o.abraco[1]); }
    membro(m, ombro, cot, .11, roupa); membro(m, cot, mao, .09, roupa);
    const punho = mixV(cot, mao, .84); bola(m, ...punho, .1, claro);
    bola(m, ...mao, .105, pele); bola(m, mao[0] - l*.085, mao[1] + .02, mao[2] + .05, .045, pele);
    for (let k = -1; k <= 1; k++) bola(m, mao[0] + k*.045, mao[1] - .095, mao[2] + .02, .033, pele);
  }
  const c = tr(m, 0, peito + .58 - baixo*.14, curva + baixo*.14, 0, Math.sin(performance.now()/900 + (o.fase || 0))*.04, baixo*.55);
  d(E.esfera, c, .4, .43, .39, pele);
  const cab = o.cabelo || rgb('#c9c3bd');
  d(E.esfera, tr(c, 0, .14, -.07), .43, .36, .41, cab);
  if (o.coque) { bola(c, 0, .5, -.14, .18, cab); d(E.toro, tr(c, 0, .39, -.13, 0, 0, Math.PI/2), .15, .15, .15, rgb('#d2697a')); }
  for (let i = -2; i <= 2; i++) d(E.esfera, tr(c, i*.11, .34 - Math.abs(i)*.035, .24 - Math.abs(i)*.025, 0, -.5 - i*.12), .13, .065, .1, cab);
  if (o.barba) d(E.esfera, tr(c, 0, -.27, .17), .24, .16, .17, cab);
  for (const l of [-1, 1]) {
    bola(c, l*.4, -.02, 0, .09, pele);
    d(E.esfera, tr(c, l*.14, .02, .36), .042, mix(.02, .055, sorriso), .035, rgb('#2a1c18'));
    d(E.cilindro, tr(c, l*.14, .14, .36, 0, l*(baixo*.45 - .05)), .09, .022, .022, rgb('#8d847c'));
    bola(c, l*.14 + .014, .045, .395, .013, [1,1,1], 1);
    bola(c, l*.41, -.02, .035, .045, rgb('#d98f68'));
    if (o.oculos) { d(E.cilindro, tr(c, l*.3, .03, .26, 0, l*.0, Math.PI/2), .012, .28, .012, rgb('#8a6b3a')); }
    if (o.oculos && l < 0) d(E.cilindro, tr(c, 0, .045, .41), .07, .016, .016, rgb('#8a6b3a'));
    if (o.oculos) d(E.toro, tr(c, l*.15, .02, .39), .11, .1, .11, rgb('#8a6b3a'));
    bola(c, l*.24, -.11, .31, .06, rgb('#e98a75'), 0, .5*sorriso);
  }
  bola(c, 0, -.07, .39, .06, rgb('#dd9a6e'));
  for (let i = -3; i <= 3; i++) bola(c, i*.035, -.19 + (sorriso*2 - 1)*(i*i)*.0065, .355 - (i*i)*.002, .022, rgb('#8c3b32'));
}

// ---------- objetos ----------
function poltrona(m, cor) {
  const almofada = mixV(cor, [1,1,1], .14), manta = rgb('#d98b5f');
  bloco(m, 0, .46, 0, 1.3, .3, 1.0, cor); bloco(m, 0, 1.15, -.48, 1.3, 1.3, .28, cor);
  d(E.esfera, tr(m, 0, .64, .06), .6, .12, .48, almofada); d(E.esfera, tr(m, 0, 1.25, -.34), .54, .46, .1, almofada);
  d(E.cilindro, tr(m, 0, 1.82, -.48, 0, Math.PI/2), .16, 1.3, .16, cor);
  bloco(m, .42, 1.55, -.32, .42, .6, .08, manta); bloco(m, .42, 1.86, -.46, .42, .1, .36, manta);
  for (let i = 0; i < 5; i++) d(E.cilindro, tr(m, .25 + i*.085, 1.2, -.3), .012, .12, .012, manta);
  for (let i = 0; i < 4; i++) bola(m, 0, .9 + i*.2, -.255, .025, mixV(cor, [0,0,0], .3));
  for (const l of [-1, 1]) { d(E.cilindro, tr(m, l*.74, .8, 0, 0, 0, Math.PI/2), .17, 1.05, .17, cor); bloco(m, l*.74, .5, 0, .28, .55, 1.05, cor); for (const z of [-.45, .45]) bloco(m, l*.6, .14, z, .12, .28, .12, rgb('#4a3426')); }
}
function xicara(m, t) {
  d(E.cilindro, m, .34, .06, .34, rgb('#e4d7bd')); d(E.cilindro, tr(m, 0, .2, 0), .22, .32, .22, rgb('#fbf7ee'));
  d(E.cilindro, tr(m, 0, .362, 0), .19, .01, .19, rgb('#c9812f'), .4); d(E.toro, tr(m, .24, .2, 0), .11, .11, .11, rgb('#fbf7ee'));
  for (let i = 0; i < 9; i++) { const k = (t*.35 + i/9) % 1; bola(m, Math.sin(k*9 + i)*.09, .45 + k*.9, Math.cos(k*7 + i)*.09, .05 + k*.06, [1,1,1], 1, (1-k)*.35); }
}
function livro(m, abre) {
  for (const l of [-1, 1]) { const q = tr(m, 0, 0, 0, 0, l*(1 - abre)*1.3); bloco(q, l*.28, 0, 0, .56, .06, .72, rgb('#7d3f36')); bloco(q, l*.26, .05, 0, .5, .05, .66, rgb('#fbf5e6')); }
}
function gota(m, s) { bola(m, 0, 0, 0, .3*s, rgb('#8fd0e6'), .25); d(E.cone, tr(m, 0, .38*s, 0), .26*s, .44*s, .26*s, rgb('#8fd0e6'), .25); bola(m, -.1*s, .06*s, .24*s, .07*s, [1,1,1], 1); }
function coracao(m, s, cor, em = .2, a = 1) {
  d(E.coracao, m, s, s, s, cor, em, a);
}
function casa(m, p, t) {
  const parede = rgb('#e8d9bd'), madeira = rgb('#7a5236');
  bloco(m, 0, .06, -.4, 6.4, .12, 3.4, rgb('#a9754c'));
  for (let i = 0; i < 9; i++) bloco(m, -2.85 + i*.71, .125, -.4, .03, .01, 3.4, rgb('#8c5f3c'));
  liso(m, -1.9, 1.7, -2.15, 2.6, 3.3, .2, parede); liso(m, 1.9, 1.7, -2.15, 2.6, 3.3, .2, parede);
  liso(m, 0, .6, -2.15, 1.2, 1.1, .2, parede); liso(m, 0, 2.95, -2.15, 1.2, .8, .2, parede);
  const luz = faixa(p, .3, .42);
  bloco(m, 0, 1.85, -2.3, 1.2, 1.45, .04, mixV(rgb('#31436b'), rgb('#ffd98a'), luz), 1);
  bola(m, mix(-.3, .25, luz), mix(2.25, 1.7, luz), -2.26, mix(.13, .24, luz), mixV(rgb('#dfe8ff'), rgb('#ff9a4d'), luz), 1);
  bloco(m, 0, 1.85, -2.05, .06, 1.45, .06, madeira); bloco(m, 0, 1.85, -2.05, 1.2, .06, .06, madeira);
  for (const l of [-1, 1]) bloco(m, l*.74, 1.85, -2.0, .28, 1.75, .1, rgb('#8a3f3a'));
  // acabamento das paredes: rodape, moldura superior e peitoril
  const creme = rgb('#f6efdd');
  for (const l of [-1, 1]) { bloco(m, l*1.9, .24, -2.02, 2.6, .2, .08, creme); bloco(m, l*3.22, 1.75, -2.12, .16, 3.4, .28, creme); }
  bloco(m, 0, 3.42, -2.12, 6.6, .16, .3, creme);
  bloco(m, 0, 1.08, -2.0, 1.55, .1, .26, creme); bloco(m, 0, 2.62, -2.02, 1.36, .12, .14, creme);
  for (const l of [-1, 1]) bloco(m, l*.64, 1.85, -2.02, .09, 1.55, .14, creme);
  d(E.cilindro, tr(m, 0, 2.76, -1.93, 0, Math.PI/2), .028, 2.05, .028, rgb('#b69a65'));
  for (const l of [-1, 1]) { bola(m, l*1.04, 2.76, -1.93, .065, rgb('#b69a65'), .2);
    for (let i = 0; i < 3; i++) d(E.cilindro, tr(m, l*(.66 + i*.09), 1.87, -1.93), .06, 1.68, .06, i%2 ? rgb('#a04e47') : rgb('#8a3f3a'));
    d(E.toro, tr(m, l*.76, 1.5, -1.9, 0, 0, Math.PI/2), .15, .15, .09, rgb('#b69a65')); }
  // vaso no peitoril, estante com livros e flores na mesinha
  d(E.cilindro, tr(m, -.35, 1.23, -1.95), .09, .2, .09, rgb('#b5653f'));
  for (let i = 0; i < 4; i++) bola(m, -.35 + Math.cos(i*1.8)*.09, 1.42 + (i%2)*.07, -1.95 + Math.sin(i*1.8)*.06, .065, [rgb('#f28ba0'), rgb('#ffd166')][i%2], .25);
  bloco(m, 2.65, 1.6, -1.95, .95, .07, .28, rgb('#7a5236'));
  ['#7d3f36','#57736b','#b69a65','#3f6f8c','#8a3f3a'].forEach((h, i) => bloco(m, 2.3 + i*.12, 1.86 - (i%3)*.025, -1.97, .095, .45 - (i%3)*.05, .2, rgb(h)));
  bola(m, 3.0, 1.78, -1.95, .11, rgb('#eadfc8'), .15);
  d(E.cilindro, tr(m, 1.45, .915, -.45), .36, .012, .36, creme);
  d(E.cilindro, tr(m, 1.68, 1.04, -.62), .075, .24, .075, rgb('#7fb3c4'), .15);
  for (let i = 0; i < 5; i++) { const g = i*1.26; membro(m, [1.68, 1.1, -.62], [1.68 + Math.cos(g)*.13, 1.34, -.62 + Math.sin(g)*.1], .009, rgb('#4f7a55')); bola(m, 1.68 + Math.cos(g)*.13, 1.37, -.62 + Math.sin(g)*.1, .055, [rgb('#f28ba0'), rgb('#ffd166'), rgb('#f7f2e8')][i%3], .25); }
  d(E.cilindro, tr(m, .2, .14, .2), 1.6, .016, 1.02, rgb('#c9b48a'));
  d(E.cilindro, tr(m, .2, .142, .2), 1.45, .018, .91, rgb('#57736b'));
  // soleira, caminho de pedras, arbustos e cerquinha
  bloco(m, 0, .05, 1.42, 1.7, .1, .34, rgb('#c9b48a'));
  for (let i = 0; i < 7; i++) d(E.cilindro, tr(m, Math.sin(i*1.7)*.22, -.035, 1.95 + i*.5), .34 - (i%2)*.05, .045, .22, rgb('#cfc6b4'));
  for (const l of [-1, 1]) {
    for (let i = 0; i < 3; i++) { const x = l*(3.55 + i*.34), z = .9 - i*.75; bola(m, x, .3, z, .36 - i*.03, rgb('#4f8a5c')); bola(m, x + l*.24, .24, z + .22, .24, rgb('#66a06c'));
      for (let j = 0; j < 4; j++) bola(m, x + Math.cos(j*2.1 + i)*.24, .46 + Math.sin(j*1.3)*.13, z + .24 + (j%2)*.08, .045, rgb('#f7f2e8'), .35); }
    for (let i = 0; i < 9; i++) { const x = l*(3.55 + i*.3); bloco(m, x, .36, -2.6, .11, .68, .08, creme); d(E.cone, tr(m, x, .77, -2.6), .085, .14, .065, creme); }
    bloco(m, l*4.75, .24, -2.64, 2.5, .08, .05, creme); bloco(m, l*4.75, .5, -2.64, 2.5, .08, .05, creme);
  }
  // telhado que sobe e abre quando a história entra na casa
  const abre = faixa(p, .11, .2), alt = abre*5, a = 1 - faixa(p, .15, .2);
  if (a > 0.01) for (const l of [-1, 1]) bloco(tr(m, l*1.65, 4.1 + alt, -.4, 0, -l*.52), 0, 0, 0, 3.85, .22, 3.8, rgb('#8d4f3b'), 0, a);
  // quadro na parede e relógio
  bloco(m, -1.9, 2.3, -2.0, .9, .7, .08, madeira); bloco(m, -1.9, 2.3, -1.95, .74, .54, .04, rgb('#f3ead6'));
  coracao(tr(m, -1.9, 2.3, -1.9), .42, rgb('#b69a65'));
  const rel = tr(m, 1.9, 2.55, -1.98);
  d(E.cilindro, tr(rel, 0, 0, 0, 0, 0, Math.PI/2), .46, .08, .46, madeira); d(E.cilindro, tr(rel, 0, 0, .05, 0, 0, Math.PI/2), .39, .04, .39, rgb('#fbf5e6'));
  const giro = p < .3 ? t*.3 + p*60 : 18 + t*.12;
  bloco(tr(rel, 0, 0, .1, 0, -giro*3), 0, .16, 0, .035, .32, .02, rgb('#243b37')); bloco(tr(rel, 0, 0, .12, 0, -giro*.25), 0, .11, 0, .05, .22, .02, rgb('#8a3f3a'));
  // abajur
  d(E.cilindro, tr(m, -2.7, .95, -1.4), .04, 1.7, .04, madeira);
  d(E.cone, tr(m, -2.7, 1.95, -1.4), .42, .5, .42, mixV(rgb('#7c6b58'), rgb('#ffdc93'), faixa(p, .28, .36)), faixa(p, .28, .36));
  // tapete e mesinha
  d(E.cilindro, tr(m, .2, .135, .2), 1.9, .02, 1.25, rgb('#57736b'));
  d(E.cilindro, tr(m, 1.45, .86, -.45), .5, .09, .5, madeira); d(E.cilindro, tr(m, 1.45, .48, -.45), .08, .72, .08, madeira);
  d(E.cilindro, tr(m, 2.65, .42, -1.45), .24, .6, .24, rgb('#b5653f'));
  for (let i = 0; i < 7; i++) { const g = i*2.4; d(E.esfera, tr(m, 2.65 + Math.cos(g)*.2, .95 + i*.09, -1.45 + Math.sin(g)*.2, g, .6), .09, .3, .14, rgb('#4f7a55')); }
}
function arvore(m, p, t, escala) {
  const tronco = rgb('#6d4a33');
  membro(m, [0,0,0], [0, 1.7*escala, 0], .24*escala, tronco);
  const flor = faixa(p, .68, .84);
  const galhos = [[-1,2.6,0], [1,2.75,.2], [0,3.25,-.2], [-.55,3.05,.5], [.6,3.2,.45], [-1.15,2.05,.4], [1.2,2.1,-.3]];
  galhos.forEach(([x,y,z], i) => {
    const q = [x*escala, y*escala + Math.sin(t*1.2 + i)*.03, z*escala];
    membro(m, [0, 1.4*escala, 0], q, .07*escala, tronco);
    const k = mola((flor*1.6 - i*.08));
    if (k > .02) {
      bola(m, ...q, .62*escala*k, mixV(rgb('#4f8a5c'), i%2 ? rgb('#f3a9b4') : rgb('#f9c9c4'), faixa(flor, .35, .9)), .12);
      for (let j = 0; j < 6; j++) { const g = j*1.9 + i; bola(m, q[0] + Math.cos(g)*.55*escala*k, q[1] + Math.sin(g*1.7)*.4*escala*k, q[2] + Math.sin(g)*.55*escala*k, .16*escala*k, rgb('#ffe3e0'), .35); }
    }
  });
}
function ilha(t, p) {
  const verde = mixV(rgb('#3d5347'), rgb('#6f9c62'), faixa(p, .55, .8));
  d(E.cilindro, M4.t(0, -.3, 0), 8.2, .5, 6.6, verde);
  d(E.cone, M4.mul(M4.t(0, -2.95, 0), M4.rz(Math.PI)), 8.1, 4.8, 6.5, rgb('#5a4034'));
  for (let i = 0; i < 9; i++) { const g = i*2.4, r = 9 + (i%3); bola(M4.id(), Math.cos(g)*r, -2.5 + Math.sin(t*.6 + i)*.4 - (i%4)*.5, Math.sin(g)*r*.75 - 1, .25 + (i%3)*.16, rgb('#5a4034')); }
  for (let i = 0; i < 90; i++) {            // flores que brotam
    const g = i*2.39996, r = 3.6 + (i*37 % 100)/100*4, x = Math.cos(g)*r, z = Math.sin(g)*r*.8;
    if (z > -3 && z < 2 && Math.abs(x) < 4) continue;
    const k = mola((faixa(p, .62, .86)*2 - (i%13)/13));
    d(E.cone, tr(M4.id(), x, .12, z), .05, .34, .05, rgb('#4f7a55'));
    if (k > .02) bola(M4.id(), x, .32, z, .13*k, [rgb('#ffd166'), rgb('#f28ba0'), rgb('#f7f2e8'), rgb('#c9a3e8')][i%4], .3);
  }
}

function nuvens(t, k) {
  if (k <= .02) return;
  [[-9, 8, -9, 1.1], [6, 9.5, -11, 1.4], [11, 6.5, -7, .8], [-3, 10.5, -13, 1]].forEach(([x, y, z, e], i) => {
    const px = ((x + t*.18*(1 + i*.2) + 16) % 32) - 16, m = M4.mul(M4.t(px, y, z), M4.s(e*k, e*k, e*k));
    [[0,0,0,1], [.95,-.1,.1,.72], [-.95,-.15,0,.66], [.35,.45,-.1,.7]].forEach(([a, b, c2, r]) => bola(m, a, b, c2, r, [1, .97, .94], .72));
  });
}

// ---------- a cuidadora (quadros do personagem do site) ----------
const SEQ = (window.Shimeji && Shimeji.SEQUENCES) || {};
const cache = {};
function quadroDe(i, direita) {
  const url = '../personagem/' + (direita ? 'd/' : '') + 'f' + String(i+1).padStart(4, '0') + '.webp';
  let c = cache[url];
  if (!c) { c = cache[url] = {}; const im = new Image(); im.onload = () => { c.tex = E.textura(im); }; im.src = url; }
  return c.tex;
}
for (const [nome, dir] of [['Walk',0], ['Walk',1], ['Stand',0], ['Heart',0], ['Cheer',0]]) (SEQ[nome] || []).forEach(s => quadroDe(s.i, dir));
let ultimoTex = null;
const mov = {};                       // estado de movimento de cada personagem
function movimento(id, x, z, dt) {
  const m = mov[id] || (mov[id] = { x, z, v: 0, dir: false, dist: 0 });
  const dx = x - m.x, passo = Math.hypot(dx, z - m.z);
  m.x = x; m.z = z; m.dist += passo;
  m.v += (passo/Math.max(dt, .001) - m.v)*Math.min(1, dt*12);
  if (Math.abs(dx) > .002) m.dir = dx > 0;
  m.andando = m.v > .12;
  return m;
}
function sombra(x, z, r, a = .22) { E.desenhar(E.cilindro, M4.mul(M4.t(x, .155, z), M4.s(r, .004, r*.62)), [0,0,0], 1, a); }
function cuidadora(x, z, gesto, t, alfa, camDir, dt) {
  const mv = movimento('cuidadora', x, z, dt), andando = mv.andando, paraDireita = mv.dir;
  const nome = andando ? 'Walk' : gesto || 'Stand', s = SEQ[nome]; if (!s) return;
  const k = andando ? Math.floor(mv.dist*11) % s.length : Math.floor(t*14) % s.length;
  const tex = quadroDe(s[k].i, andando && paraDireita) || ultimoTex; if (!tex) return; ultimoTex = tex;
  sombra(x, z, .62, .26*alfa);
  E.sprite(tex, [x, .12, z], 3.5, camDir, [1,1,1], alfa);
}

// ---------- partículas que mudam de forma ----------
const N = 1800, tam = new Float32Array(N), pos = new Float32Array(N*3);
const rnd = (() => { let s = 11; return () => (s = s*16807 % 2147483647) / 2147483647; })();
const F = { estrelas: [], relogio: [], vagalumes: [], coracao: [], simbolo: [] };
const bz = (a,b,c,e,u) => [0,1].map(i => (1-u)**3*a[i] + 3*(1-u)**2*u*b[i] + 3*(1-u)*u*u*c[i] + u**3*e[i]);
const INF = [[[65,42],[38,5],[10,13],[10,42]], [[10,42],[10,71],[38,79],[65,42]], [[65,42],[92,5],[120,5],[120,42]], [[120,42],[120,79],[92,79],[65,42]]];
const inf3 = v => { const k = Math.min(3, Math.floor(v*4)), q = bz(...INF[k], v*4 - k); return [(q[0]-65)*.075, (42-q[1])*.075 + 4.6, k < 2 ? Math.sin(v*TAU*2)*.3 : -Math.sin(v*TAU*2)*.3]; };
const cor2d = u => { const a = u*TAU; return [16*Math.sin(a)**3/16, (13*Math.cos(a) - 5*Math.cos(2*a) - 2*Math.cos(3*a) - Math.cos(4*a))/16]; };
for (let i = 0; i < N; i++) {
  tam[i] = 2.5 + rnd()*5.5;
  F.estrelas.push([(rnd()-.5)*34, rnd()*18 - 2, (rnd()-.5)*26 - 4]);
  const a = rnd()*TAU, tipo = i % 10;
  if (tipo < 6) F.relogio.push([Math.cos(a)*(3.3 + rnd()*.16), 6 + Math.sin(a)*(3.3 + rnd()*.16), (rnd()-.5)*.3]);
  else if (tipo < 8) { const h = Math.floor(rnd()*12)/12*TAU, r = 2.55 + rnd()*.45; F.relogio.push([Math.sin(h)*r, 6 + Math.cos(h)*r, 0]); }
  else { const r = rnd(), longo = tipo === 8; F.relogio.push(longo ? [r*1.2, 6 + r*2.1, .1] : [-r*1.5, 6 + r*.5, .1]); }
  F.vagalumes.push([Math.cos(a)*(2 + rnd()*7), .5 + rnd()*5.5, Math.sin(a)*(2 + rnd()*5)]);
  const u = rnd(), h = cor2d(u), e = .9 + rnd()*.16; F.coracao.push([h[0]*3.1*e, 4.2 + h[1]*3.1*e, (rnd()-.5)*.6 - .8]);
  if (i < N*.72) { const q = inf3(rnd()); F.simbolo.push([q[0] + (rnd()-.5)*.2, q[1] + (rnd()-.5)*.2, q[2]]); }
  else { const h2 = cor2d(rnd()), s = Math.sqrt(rnd()); F.simbolo.push([h2[0]*.95*s, 6.4 + h2[1]*.95*s, .5]); }
}
const ROTEIRO = [[0,'estrelas'], [.035,'relogio'], [.11,'relogio'], [.18,'vagalumes'], [.36,'vagalumes'], [.43,'coracao'], [.5,'vagalumes'], [.86,'vagalumes'], [.93,'simbolo']];
function moverParticulas(p, t) {
  let j = 1; while (j < ROTEIRO.length-1 && p > ROTEIRO[j][0]) j++;
  const [a, na] = ROTEIRO[j-1], [b, nb] = ROTEIRO[j], k = clamp((p-a)/(b-a)), A = F[na], B = F[nb];
  for (let i = 0; i < N; i++) {
    const at = (i % 97)/97*.35, q = faixa(k, at, at + .65), giro = Math.sin(q*Math.PI)*1.4;
    pos[i*3] = mix(A[i][0], B[i][0], q) + Math.sin(t*.7 + i)*.07 + Math.sin(i)*giro;
    pos[i*3+1] = mix(A[i][1], B[i][1], q) + Math.sin(t*.9 + i*2.3)*.07 + Math.cos(i*1.7)*giro;
    pos[i*3+2] = mix(A[i][2], B[i][2], q) + Math.sin(i*3.1)*giro;
  }
}
const fita = E.tubo(inf3, .13, 240);

// ---------- roteiro de câmera, céu e luz ----------
const CAM = [   // p, [alvo x, y, z, distância, ângulo, altura]
  [0,   [0, 5.6, 0, 14, 0, .4]], [.08, [0, 4.6, 0, 16, -.25, 1.5]], [.17, [0, 2.6, -.5, 17, -.5, 5]],
  [.27, [-.7, 1.7, -.3, 8, .28, 1.7]], [.38, [.8, 1.7, 0, 9.6, -.2, 1.8]], [.47, [.1, 1.8, 0, 8.6, .05, 1.4]],
  [.55, [.5, 1.7, -.2, 7.4, .5, 2.2]], [.63, [0, 1.6, .2, 9, -.45, 2.4]], [.72, [0, 1.5, 2.6, 11.5, -.1, 2.6]],
  [.82, [0, 2.1, 1.2, 15.5, .3, 4]], [.9, [0, 3.6, 0, 15, 0, 1.6]], [1, [0, 3.7, 0, 13.5, 0, .7]]];
const CEU_A = [[0,rgb('#0b1230')], [.18,rgb('#1c2450')], [.34,rgb('#3b3560')], [.47,rgb('#8a4f6a')], [.62,rgb('#e99a6b')], [.76,rgb('#86c5de')], [.86,rgb('#c97f7a')], [1,rgb('#10241f')]];
const CEU_B = [[0,rgb('#1d2a55')], [.18,rgb('#39406e')], [.34,rgb('#7b5a78')], [.47,rgb('#f0a274')], [.62,rgb('#ffd9a0')], [.76,rgb('#f4f0d8')], [.86,rgb('#ffd29c')], [1,rgb('#2c4a41')]];
const css = c => `rgb(${c.map(v => Math.round(v*255)).join(',')})`;

let alvoP = 0, p = 0;
const ler = () => { const h = document.documentElement.scrollHeight - innerHeight; alvoP = h > 0 ? clamp(scrollY/h) : 0; };
addEventListener('scroll', ler, { passive: true }); addEventListener('resize', ler);
const ponteiro = { x: 0, y: 0, sx: 0, sy: 0 };
addEventListener('pointermove', e => { ponteiro.x = e.clientX/innerWidth - .5; ponteiro.y = e.clientY/innerHeight - .5; }, { passive: true });
ler(); p = alvoP;

const fim = document.getElementById('fim'), marca = document.getElementById('marca'), dica = document.getElementById('dica'), capitulos = [...document.querySelectorAll('#barra button')];
const INICIOS = [0, .18, .33, .47, .7, .91], PARADAS = [0, .27, .45, .57, .83, 1];
capitulos.forEach((s, i) => s.addEventListener('click', () => scrollTo({ top: PARADAS[i]*(document.documentElement.scrollHeight - innerHeight), behavior: 'smooth' })));
let ceuAnt = '', ultimo = performance.now();
function quadro(agora) {
  const dt = Math.min(.05, (agora - ultimo)/1000); ultimo = agora;
  p += (alvoP - p)*Math.min(1, dt*6); if (Math.abs(alvoP - p) < .0001) p = alvoP;
  const t = agora/1000;
  ponteiro.sx += (ponteiro.x - ponteiro.sx)*.05; ponteiro.sy += (ponteiro.y - ponteiro.sy)*.05;

  const asp = tela.clientWidth/tela.clientHeight;
  const c = chave(p, CAM), largura = (meia) => meia/(Math.tan(.36)*asp);
  let dist = c[3]*(asp < 1 ? 1 + (1/asp - 1)*.55 : 1);
  dist = mix(dist, Math.max(dist, largura(4.9)), faixa(p, .88, .95));
  if (asp < .8) dist = mix(dist, Math.max(dist, largura(5.0)), faixa(p, .72, .79)*(1 - faixa(p, .86, .9)));
  dist = mix(dist, Math.max(dist, largura(4.0)), faixa(p, .02, .05)*(1 - faixa(p, .12, .18)));
  const ang = c[4] + ponteiro.sx*.25 + Math.sin(t*.25)*.025;
  const olho = [c[0] + Math.sin(ang)*dist, c[1] + c[5]*(dist/c[3]) - ponteiro.sy*1.2, c[2] + Math.cos(ang)*dist];
  const view = M4.look(olho, [c[0], c[1], c[2]]), vp = M4.mul(M4.persp(.72, asp, .5, 90), view);
  const camDir = [view[0], 0, view[8]];

  const ceuA = chave(p, CEU_A), ceuB = chave(p, CEU_B), grad = `linear-gradient(${css(ceuA)} 0%, ${css(ceuB)} 100%)`;
  if (grad !== ceuAnt) { tela.style.background = grad; ceuAnt = grad; }
  const calor = faixa(p, .3, .48);
  E.comecar({ vp, olho, nevoa: ceuB, sol: norm([mix(-.5, .5, faixa(p, .4, .8)), .8, .6]),
    solCor: chave(p, [[0,rgb('#54649a')], [.3,rgb('#4f5a8c')], [.48,rgb('#94735c')], [.72,rgb('#a39a82')], [.86,rgb('#a88264')], [1,rgb('#9a9078')]]),
    ceu: mixV(rgb('#59638f'), rgb('#8f8b89'), calor), chao: mixV(rgb('#2a2a3d'), rgb('#54463a'), calor),
    luzPos: [mix(-2.6, 2, faixa(p, .33, .5)), 2.4, mix(-1, 1.6, faixa(p, .33, .5))], luzCor: mixV([0,0,0], [1.3, .8, .36], faixa(p, .28, .4)*(1 - faixa(p, .7, .85))) });

  // o mundo aparece depois do relógio
  const surge = faixa(p, .07, .18), some = faixa(p, .88, .95);
  moverParticulas(p, t);
  if (surge > 0 && some < 1) {
    const I = M4.mul(M4.t(0, mix(-16, 0, surge) - some*18, 0), M4.ry((1 - surge)*-1.6));
    const mundo = I;
    ilha(t, p);
    nuvens(t, faixa(p, .5, .66)*(1 - some));
    if (surge > .02) {
      casa(mundo, p, t);
      arvore(tr(mundo, -5.2, 0, -1.6), p, t, 1.15); arvore(tr(mundo, 5.4, 0, -1.2), p - .03, t + 2, .9);
      poltrona(tr(mundo, -1.15, .12, -.55, .25), rgb('#7b8f86'));
    }
    const vem = faixa(p, .33, .46), sai = faixa(p, .63, .73);

    // idoso: sozinho e cabisbaixo -> sorri -> levanta e passeia
    const levanta = faixa(p, .57, .65);
    const ix = mix(mix(-1.15, -.75, faixa(p, .6, .67)), -.85, sai), iz = mix(mix(-.45, .55, faixa(p, .6, .67)), 3.4, sai);
    const mi = movimento('idoso', ix, iz, dt);
    if (surge > .02 && levanta > .5) sombra(ix, iz, .5);
    if (surge > .02) pessoa(M4.mul(mundo, M4.mul(M4.t(ix, .12, iz), M4.ry(mix(.3, 0, levanta)))), {
      sentado: 1 - levanta, cabisbaixo: (1 - faixa(p, .39, .47)), sorriso: faixa(p, .4, .48), oculos: 1, barba: 1,
      roupa: mixV(rgb('#6b6f80'), rgb('#c4763f'), calor), passo: mi.dist*6, andando: mi.andando ? 1 : 0, acena: faixa(p, .43, .46)*(1 - faixa(p, .5, .53)),
      abraco: [1, faixa(p, .78, .83)] });

    // objetos do cuidado, um a um
    if (p > .46 && p < .7) {
      const sumir = 1 - faixa(p, .63, .68);
      const serve = mola(faixa(p, .47, .52))*sumir;
      if (serve > .02) xicara(M4.mul(M4.t(1.45, mix(3.4, .94, faixa(p, .47, .52)), -.45), M4.s(serve, serve, serve)), t);
      [[.5, -2.4, 2.9], [.53, 0, 3.6], [.56, 2.4, 3.0]].forEach(([ini, x, y], i) => {
        const k = mola(faixa(p, ini, ini + .045))*sumir; if (k <= .02) return;
        const m = M4.mul(M4.t(x, y + Math.sin(t*1.6 + i*2)*.14, .2), M4.mul(M4.ry(Math.sin(t + i)*.5), M4.s(k, k, k)));
        d(E.toro, M4.mul(m, M4.rz(t*.5)), .72, .72, .72, rgb('#d9bd80'), .5);
        if (i === 0) gota(m, 1.15); else if (i === 1) coracao(m, .95 + Math.sin(t*4)*.05, rgb('#e56b72'), .35); else livro(M4.mul(m, M4.rx(.9)), faixa(p, .56, .62));
      });
    }

    // cuidadora: chega, serve, passeia junto
    if (p > .32) {
      const cx = mix(mix(mix(6.8, 1.0, vem), .55, faixa(p, .6, .67)), .85, sai), cz = mix(mix(mix(.5, .65, vem), .7, faixa(p, .6, .67)), 3.4, sai);
      const gesto = (p > .455 && p < .56) || p > .79 ? 'Heart' : null;
      cuidadora(cx, cz, gesto, t, faixa(p, .32, .35)*(1 - some), camDir, dt);
    }

    // família chega e todos comemoram
    const fam = faixa(p, .71, .8);
    if (fam > 0) {
      [[-2.5, -7.5, 3.0, 1, '#3f7f8c', '#4a3226'], [-3.9, -9, 2.5, 1, '#d2697a', '#5a3a22'], [2.6, 8, 3.2, .66, '#e8b23c', '#38251c']].forEach(([x, de, z, esc, roupa, cab], i) => {
        const px = mix(de, x, fam), mf = movimento('fam' + i, px, z, dt);
        sombra(px, z, .5*esc);
        const m = M4.mul(M4.mul(M4.t(px, .12, z), M4.ry(fam < 1 ? (de < x ? 1.4 : -1.4)*(1 - faixa(fam, .8, 1)) : 0)), M4.s(esc, esc, esc));
        pessoa(m, { roupa: rgb(roupa), cabelo: rgb(cab), coque: i === 1, passo: mf.dist*6, andando: mf.andando ? 1 : 0, acena: faixa(p, .8, .84)*(i !== 1), fase: i*2 });
      });
    }
    // corações subindo
    const amor = faixa(p, .76, .84)*(1 - some);
    if (amor > 0) for (let i = 0; i < 14; i++) { const k = (t*.14 + i/14) % 1; coracao(M4.mul(M4.t(Math.sin(i*2.6)*4 + Math.sin(t + i)*.3, 2 + k*5, 2 + Math.cos(i*1.9)*1.5), M4.ry(t + i)), .34*amor*Math.sin(k*Math.PI), i%2 ? rgb('#e56b72') : rgb('#f4b6a8'), .4); }
  }

  // final: o símbolo em 3D
  const final = faixa(p, .91, .985);
  if (final > 0) {
    const m = M4.mul(M4.t(0, 4.6, 0), M4.mul(M4.ry(Math.sin(t*.6)*.35*final + (1-final)*3), M4.s(final, final, final)));
    E.desenhar(fita, M4.mul(m, M4.t(0, -4.6, 0)), rgb('#7fae9f'), .25);
    coracao(tr(m, 0, 1.68, .1), 2.0*mola(faixa(p, .94, 1))*(1 + Math.pow(Math.max(0, Math.sin(t*3.2)), 8)*.09), rgb('#d3ad6c'), .3);
  }
  E.particulas(pos, tam, mixV(rgb('#fff2c8'), rgb('#ffd57a'), calor), chave(p, [[0,.9], [.14,.7], [.24,.16], [.4,.14], [.43,.6], [.5,.14], [.7,.1], [.9,.85], [.96,.55]]));

  marca.style.opacity = 1 - faixa(p, .02, .06);
  dica.style.opacity = 1 - faixa(p, .005, .03);
  const f = faixa(p, .955, .99); fim.style.opacity = f; fim.style.transform = `translateY(${(1-f)*30}px)`; fim.style.visibility = f > .01 ? 'visible' : 'hidden';
  let atualCap = 0; INICIOS.forEach((v, i) => { if (p >= v) atualCap = i; });
  capitulos.forEach((s, i) => { s.classList.toggle('on', i === atualCap); s.setAttribute('aria-current', i === atualCap ? 'step' : 'false'); });
  requestAnimationFrame(quadro);
}
tela.addEventListener('webglcontextlost', e => { e.preventDefault(); document.body.classList.add('sem3d'); });
tela.addEventListener('webglcontextrestored', () => location.reload());
requestAnimationFrame(quadro);
})();
