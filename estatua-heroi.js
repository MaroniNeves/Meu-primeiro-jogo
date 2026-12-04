// Ateliê Arcano — estátuas de heróis da Cidade Aurora (site v77): guerreiro de armadura, paladino e arqueiro.
// A mesma lógica da maga do chafariz (estatua-maga.js), a partir do personagem jogável (Xbot.glb, rig Mixamo):
//  1. pose osso a osso; mãos e pés por IK de dois ossos (alvos no mundo; frente +z, esquerda do boneco +x);
//  2. o corpo é "assado" na pose (posição de cada vértice pela pele);
//  3. armadura: peças modeladas na pose de repouso em volta de cada osso (medidas no próprio corpo) e levadas à pose
//     pelo osso (peças rígidas) ou pela mistura dos ossos do tronco e das coxas por altura (peitoral, saiote de lâminas);
//  4. peças feitas já no mundo: capa e tabardo (caem desviando do corpo), espada, escudo, arco com corda e flecha;
//  5. pedestal redondo sob os pés. Tudo em mármore, com frisos e detalhes em ouro.
// Devolve {grupo, info}: malhas '<nome> · marmore' e '<nome> · ouro' (topo do pedestal na origem, frente +z).
const XBOT = 'https://raw.githubusercontent.com/mrdoob/three.js/dev/examples/models/gltf/Xbot.glb';

export async function gerar(T, GL, BGU, opts = {}) {
 const tipo = opts.tipo || 'guerreiro', pausa = opts.pausa || (() => new Promise(r => setTimeout(r, 0)));
 const m = opts.cena || (await new GL().loadAsync(XBOT)).scene; await pausa();
 m.updateMatrixWorld(true);
 const B = {}; m.traverse(o => { if (o.isBone) B[o.name.replace('mixamorig', '')] = o; });
 const peles = []; m.traverse(o => { if (o.isSkinnedMesh) peles.push(o); });
 const X = new T.Vector3(1, 0, 0), Y = new T.Vector3(0, 1, 0), Z = new T.Vector3(0, 0, 1), V = (x, y, z) => new T.Vector3(x, y, z);
 const wp = n => B[n].getWorldPosition(new T.Vector3()), atual = () => m.updateMatrixWorld(true);
 const ss = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
 const cmp = (a, i, c) => c === 0 ? a.getX(i) : c === 1 ? a.getY(i) : c === 2 ? a.getZ(i) : a.getW(i);
 const rest = {}, restM = {}; for (const k in B) { rest[k] = wp(k); restM[k] = B[k].matrixWorld.clone(); }
 const pele0 = peles.map(sk => { const g = sk.geometry, p = g.attributes.position, n = p.count, R = new Float32Array(n * 3), v = new T.Vector3();
  for (let i = 0; i < n; i++) { v.fromBufferAttribute(p, i); sk.applyBoneTransform(i, v); v.applyMatrix4(sk.matrixWorld); R[i * 3] = v.x; R[i * 3 + 1] = v.y; R[i * 3 + 2] = v.z; }
  const si = g.attributes.skinIndex, sw = g.attributes.skinWeight, nomes = sk.skeleton.bones.map(b => b.name.replace('mixamorig', '')), dom = new Array(n);
  for (let i = 0; i < n; i++) { let best = 0, bw = -1; for (let c = 0; c < 4; c++) { const w = cmp(sw, i, c); if (w > bw) { bw = w; best = cmp(si, i, c); } } dom[i] = nomes[best]; }
  return { sk, R, dom }; });
 await pausa();
 // ---------- pose ----------
 function aplicaMundo(b, q) { const wq = b.getWorldQuaternion(new T.Quaternion()); const nw = q.clone().multiply(wq); const pq = b.parent.getWorldQuaternion(new T.Quaternion()); b.quaternion.copy(pq.invert().multiply(nw)); atual(); }
 function aponta(n, filho, dir) { atual(); const cur = wp(filho).sub(wp(n)).normalize(); aplicaMundo(B[n], new T.Quaternion().setFromUnitVectors(cur, dir.clone().normalize())); }
 function gira(n, eixo, graus) { aplicaMundo(B[n], new T.Quaternion().setFromAxisAngle(eixo.clone().normalize(), graus * Math.PI / 180)); }
 const normalPalma = lado => { atual(); const h = wp(lado + 'Hand'), d = wp(lado + 'HandMiddle1').sub(h).normalize(), n = new T.Vector3().crossVectors(wp(lado + 'HandIndex1').sub(wp(lado + 'HandPinky1')), d).normalize(); return lado === 'Left' ? n.negate() : n; };
 function orientaPalma(lado, alvo) { const h = wp(lado + 'Hand'), d = wp(lado + 'HandMiddle1').sub(h).normalize(), n = normalPalma(lado);
  const a = alvo.clone().normalize(); a.sub(d.clone().multiplyScalar(a.dot(d))).normalize(); n.sub(d.clone().multiplyScalar(n.dot(d))).normalize();
  aplicaMundo(B[lado + 'Hand'], new T.Quaternion().setFromAxisAngle(d, Math.atan2(new T.Vector3().crossVectors(n, a).dot(d), n.dot(a)))); }
 function dobraDedos(lado, graus) { const n = normalPalma(lado);
  for (const [f, g] of Object.entries(graus)) for (let k = 1; k <= 3; k++) { const b = lado + 'Hand' + f + k, c = lado + 'Hand' + f + (k + 1); if (!B[b] || !B[c]) continue;
   const dir = wp(c).sub(wp(b)).normalize(), eixo = new T.Vector3().crossVectors(dir, n); if (eixo.lengthSq() < 1e-6) continue; aplicaMundo(B[b], new T.Quaternion().setFromAxisAngle(eixo.normalize(), g * (k === 1 ? .7 : 1) * Math.PI / 180)); } }
 // IK de dois ossos: leva a ponta (mão/pé) ao alvo, com o cotovelo/joelho para o lado do polo
 function ik(a, b, c, alvo, polo) { atual(); const pa = wp(a), L1 = rest[b].distanceTo(rest[a]), L2 = rest[c].distanceTo(rest[b]), d = alvo.clone().sub(pa);
  const D = Math.min(d.length(), (L1 + L2) * .998), u = d.clone().normalize(), cosA = Math.min(1, (L1 * L1 + D * D - L2 * L2) / (2 * L1 * D)), sinA = Math.sqrt(Math.max(0, 1 - cosA * cosA));
  let pv = polo.clone().sub(u.clone().multiplyScalar(polo.dot(u))); if (pv.lengthSq() < 1e-8) pv = new T.Vector3().crossVectors(u, X); pv.normalize();
  const cot = pa.clone().addScaledVector(u, L1 * cosA).addScaledVector(pv, L1 * sinA); aponta(a, b, cot.clone().sub(pa)); aponta(b, c, pa.clone().addScaledVector(u, D).sub(wp(b))); }
 const desce = dy => { const s = B.Hips.parent.getWorldScale(new T.Vector3()).y || 1; B.Hips.position.y -= dy / s; atual(); };
 // mão fechada num cabo: dedos perpendiculares ao cabo, palma virada para ele
 function empunha(lado, eixo, dedos, graus = 84, vira = 1) { const e = eixo.clone().normalize(), d = dedos.clone().sub(e.clone().multiplyScalar(dedos.dot(e))).normalize();
  aponta(lado + 'Hand', lado + 'HandMiddle1', d); orientaPalma(lado, new T.Vector3().crossVectors(e, d).multiplyScalar(vira * (lado === 'Left' ? -1 : 1)));
  dobraDedos(lado, { Index: graus, Middle: graus + 4, Ring: graus + 7, Pinky: graus + 10, Thumb: 26 }); }
 const centroCabo = lado => { atual(); const h = wp(lado + 'Hand'), d = wp(lado + 'HandMiddle1').sub(h).normalize(); return h.addScaledVector(d, .072).addScaledVector(normalPalma(lado), .028); };
 // segura o cabo no ponto c (eixo e): IK do braço até o pulso e correção em duas passadas
 function segura(lado, c, e, dedos, polo, graus, vira) { const pulso = c.clone(); for (let k = 0; k < 3; k++) { ik(lado + 'Arm', lado + 'ForeArm', lado + 'Hand', pulso, polo); empunha(lado, e, dedos, graus, vira); pulso.add(c.clone().sub(centroCabo(lado))); } }
 const pernas = (pL, pR, giroL = 10, giroR = -10) => { for (const [L, p, g] of [['Left', pL, giroL], ['Right', pR, giroR]]) {
   const alvo = rest[L + 'Foot'].clone().add(V(p[0], 0, p[1])); ik(L + 'UpLeg', L + 'Leg', L + 'Foot', alvo, V(L === 'Left' ? .15 : -.15, 0, 1));
   const fd = rest[L + 'ToeBase'].clone().sub(rest[L + 'Foot']).normalize().applyAxisAngle(Y, g * Math.PI / 180); aponta(L + 'Foot', L + 'ToeBase', fd); } };
 const ombro = L => wp(L + 'Arm'), F0 = Z.clone();
 let arma = null;   // {cabo, eixo, ...} da espada / do arco, calculado depois da pose
 if (tipo === 'guerreiro') {
  desce(.07); gira('Hips', Y, -14); for (const n of ['Spine', 'Spine1']) gira(n, X, 3); gira('Spine2', Y, 12); gira('Neck', X, -4); gira('Head', X, -10); gira('Head', Y, 16);
  pernas([.17, .30], [-.12, -.32], 14, -22);
  const eS = V(-.12, 1, .22).normalize(), cS = ombro('Right').add(V(-.14, .66, .2));
  segura('Right', cS, eS, V(.25, 0, 1), V(-1, .1, -.4), 84, 1);
  ik('LeftArm', 'LeftForeArm', 'LeftHand', ombro('Left').add(V(-.38, -.32, .42)), V(1, -.5, .35)); empunha('Left', V(0, 1, 0), V(-1, 0, .2), 80, 1);
  arma = { espada: { cabo: centroCabo('Right'), eixo: eS, lado: V(1, 0, -.2), L: .86, larg: .062 } };
 } else if (tipo === 'paladino') {
  desce(.015); gira('Neck', X, 7); gira('Head', X, 14); gira('Head', Y, -4);
  pernas([.07, .03], [-.07, .03], 12, -12);
  const ponta = V(0, rest.LeftToeBase.y - .03, .44), eS = V(0, 1, 0), cR = ponta.clone().add(V(0, 1.06, 0)), cL = ponta.clone().add(V(0, 1.15, 0));
  segura('Right', cR, eS, V(.9, 0, .35), V(-1, -.3, -.2), 80, 1);
  segura('Left', cL, eS, V(-.9, 0, .35), V(1, -.3, -.2), 80, 1);
  arma = { espada: { cabo: cR.clone().add(V(0, .045, 0)), eixo: eS.clone().negate(), lado: X.clone(), L: .94, larg: .07, ponta } };
 } else {
  // arqueiro: corpo de lado (ombro esquerdo para a frente), cabeça virada para o alvo (+z), arco esticado
  desce(.03); gira('Hips', Y, -38); gira('Spine1', Y, -22); gira('Spine2', Y, -16); gira('Spine2', X, -2); gira('Neck', Y, 32); gira('Head', Y, 38); gira('Head', X, -4);
  pernas([.06, .2], [-.12, -.2], 30, -48);
  const oL = ombro('Left'), cArco = oL.clone().add(V(.04, .03, .6)), eArco = V(.12, 1, 0).normalize();
  segura('Left', cArco, eArco, V(-1, 0, -.15), V(.4, -1, -.2), 82, 1);
  const cab = wp('Head'), nockAlvo = cab.clone().add(V(-.07, -.05, .07));
  ik('RightArm', 'RightForeArm', 'RightHand', nockAlvo, V(-.5, .55, -1)); aponta('RightHand', 'RightHandMiddle1', V(.15, 0, 1));
  orientaPalma('Right', V(1, 0, 0)); dobraDedos('Right', { Index: 62, Middle: 70, Ring: 76, Pinky: 84, Thumb: 22 });
  atual(); const nock = wp('RightHandMiddle1').lerp(wp('RightHandIndex1'), .5).addScaledVector(normalPalma('Right'), .015);
  arma = { arco: { cabo: centroCabo('Left'), cima: eArco, nock } };
 }
 atual(); await pausa();
 // ---------- pele: leva pontos do repouso para a pose ----------
 const D = {}; for (const k in B) D[k] = B[k].matrixWorld.clone().multiply(restM[k].clone().invert());
 const pele = (p, pesos) => { const o = new T.Vector3(), t = new T.Vector3(); for (const [k, w] of pesos) if (w > 0) { t.copy(p).applyMatrix4(D[k]); o.addScaledVector(t, w); } return o; };
 const cadeia = (y, nos) => { if (y <= nos[0][1]) return [[nos[0][0], 1]];
  for (let i = 0; i < nos.length - 1; i++) if (y <= nos[i + 1][1]) { const s = ss(nos[i][1], nos[i + 1][1], y); return [[nos[i][0], 1 - s], [nos[i + 1][0], s]]; }
  return [[nos[nos.length - 1][0], 1]]; };
 const TRONCO = [['Hips', rest.Hips.y], ['Spine', rest.Spine.y], ['Spine1', rest.Spine1.y], ['Spine2', rest.Spine2.y]];
 const corpo = pele0.map(({ sk, R, dom }) => { const p = sk.geometry.attributes.position, n = p.count, A = new Float32Array(n * 3), v = new T.Vector3();
  for (let i = 0; i < n; i++) { v.fromBufferAttribute(p, i); sk.applyBoneTransform(i, v); v.applyMatrix4(sk.matrixWorld); A[i * 3] = v.x; A[i * 3 + 1] = v.y; A[i * 3 + 2] = v.z; }
  return { g: sk.geometry, A, R, dom }; });
 // ---------- utilidades de malha ----------
 const geos = { marmore: [], ouro: [] };
 const add = (k, g) => { if (g.attributes.uv) g.deleteAttribute('uv'); if (!g.index) g = BGU.mergeVertices(g); g.computeVertexNormals(); geos[k].push(g); return g; };
 const grade = (pts, nu, nv, k = 'marmore', inverte = false) => { const P2 = new Float32Array(pts.length * 3), I = []; pts.forEach((p, i) => { P2[i * 3] = p.x; P2[i * 3 + 1] = p.y; P2[i * 3 + 2] = p.z; });
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, b = a + nu + 1; if (inverte) I.push(a, a + 1, b, a + 1, b + 1, b); else I.push(a, b, a + 1, a + 1, b, b + 1); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(P2, 3)); g.setIndex(I); g.computeVertexNormals(); geos[k].push(g); return g; };
 const tubo = (pts, rFn, seg = 8, k = 'marmore', fechado = false) => { const c = new T.CatmullRomCurve3(pts, fechado, 'centripetal'), N = Math.max(8, Math.min(pts.length * 4, 120)), fr = c.computeFrenetFrames(N, fechado), Q = [];
  for (let i = 0; i <= N; i++) { const t = i / N, o = c.getPointAt(t), r = typeof rFn === 'function' ? rFn(t) : rFn; for (let j = 0; j <= seg; j++) { const a = j / seg * Math.PI * 2; Q.push(o.clone().addScaledVector(fr.normals[i], Math.cos(a) * r).addScaledVector(fr.binormals[i], Math.sin(a) * r)); } }
  return grade(Q, seg, N, k, true); };
 const base3 = (eY, eZ) => { const y = eY.clone().normalize(), z = eZ.clone().sub(y.clone().multiplyScalar(eZ.dot(y))).normalize(), x = new T.Vector3().crossVectors(y, z); return new T.Matrix4().makeBasis(x, y, z); };
 const geoEm = (k, g, M) => { g.applyMatrix4(M); return add(k, g); };
 const cil = (k, a, b, r0, r1, seg = 10) => { const d = b.clone().sub(a), L = d.length(), g = new T.CylinderGeometry(r1, r0, L, seg); g.translate(0, L / 2, 0); return geoEm(k, g, base3(d, Math.abs(d.y) < .9 ? Y : X).setPosition(a)); };
 const esf = (k, c, r, sy = 1) => { const g = new T.SphereGeometry(r, 14, 10); g.scale(1, sy, 1); g.translate(c.x, c.y, c.z); return add(k, g); };
 const caixa = (k, c, eY, eZ, sx, sy, sz) => geoEm(k, new T.BoxGeometry(sx, sy, sz), base3(eY, eZ).setPosition(c));
 // peça rígida: geometria no repouso, levada à pose pelo osso
 const rigida = (k, g, osso) => { g.applyMatrix4(D[osso]); return add(k, g); };
 const naPele = (k, g, pesosDe) => { const p = g.attributes.position, v = new T.Vector3(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const q = pele(v, pesosDe(v)); p.setXYZ(i, q.x, q.y, q.z); } return add(k, g); };
 // tubo em volta de um osso no repouso (raio medido nos vértices que o osso domina + folga)
 const raioOsso = (osso, filho, folga) => { const a = rest[osso], b = rest[filho], ab = b.clone().sub(a), L2 = ab.lengthSq(), ds = [];
  for (const c of pele0) for (let i = 0; i < c.dom.length; i++) { if (c.dom[i] !== osso) continue; const p = V(c.R[i * 3], c.R[i * 3 + 1], c.R[i * 3 + 2]), t = Math.max(0, Math.min(1, p.clone().sub(a).dot(ab) / L2)); ds.push(p.distanceTo(a.clone().addScaledVector(ab, t))); }
  ds.sort((x, y) => x - y); return (ds.length ? ds[Math.floor(ds.length * .8)] : .05) + folga; };
 const tuboOsso = (k, osso, filho, t0, t1, r0, r1, seg = 14) => { const a = rest[osso].clone().lerp(rest[filho], t0), b = rest[osso].clone().lerp(rest[filho], t1), d = b.clone().sub(a), L = d.length();
  const g = new T.CylinderGeometry(r1, r0, L, seg, 3, true); g.translate(0, L / 2, 0); g.applyMatrix4(base3(d, Math.abs(d.y) < .9 ? Y : X).setPosition(a)); return rigida(k, g, osso); };
 const anelOsso = (k, osso, filho, t, r, tub) => { const a = rest[osso].clone().lerp(rest[filho], t), d = rest[filho].clone().sub(rest[osso]); const g = new T.TorusGeometry(r, tub, 6, 24); g.rotateX(Math.PI / 2); g.applyMatrix4(base3(d, Math.abs(d.y) < .9 ? Y : X).setPosition(a)); return rigida(k, g, osso); };
 await pausa();
 // ---------- corpo inteiro (a armadura vai por cima) ----------
 for (const c of corpo) { const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(c.A, 3)); g.setIndex(c.g.index.clone()); g.computeVertexNormals(); geos.marmore.push(g); }
 // cortes do tronco no repouso (meia largura, frente e costas por altura)
 const cortes = new Map(); for (const c of pele0) for (let i = 0; i < c.dom.length; i++) { if (!/Hips|Spine/.test(c.dom[i])) continue;
  const y = c.R[i * 3 + 1], k = Math.round(y * 100), x = Math.abs(c.R[i * 3]), z = c.R[i * 3 + 2], q = cortes.get(k) || { x: 0, zf: -1, zb: -1 };
  q.x = Math.max(q.x, x); q.zf = Math.max(q.zf, z); q.zb = Math.max(q.zb, -z); cortes.set(k, q); }
 const corte = y => { let r = null; for (let d = 0; d <= 4 && !r; d++) r = cortes.get(Math.round(y * 100) + d) || cortes.get(Math.round(y * 100) - d); return r || { x: .14, zf: .1, zb: .1 }; };
 const yCint = rest.Hips.y + .1, yPeito = rest.Spine2.y + .1, yOmb = rest.LeftArm.y;
 const casca = (y0, y1, folga, NV, NT, extra) => { const Q = []; for (let j = 0; j <= NV; j++) { const y = y0 + (y1 - y0) * j / NV, c = corte(y); for (let i = 0; i <= NT; i++) { const th = i / NT * Math.PI * 2, s = Math.sin(th), co = Math.cos(th), e = 2 / 2.5;
    let x = (c.x + folga) * Math.sign(s) * Math.pow(Math.abs(s), e), z = (co > 0 ? c.zf + folga : c.zb + folga) * Math.sign(co) * Math.pow(Math.abs(co), e); if (extra) [x, z] = extra(x, z, y, th);
    Q.push(V(x, y, z)); } } return { Q, NT, NV }; };
 const armadura = tipo !== 'arqueiro';
 // peitoral (com quilha na frente) e costeiro
 { const yTop = Math.min(yPeito, yOmb - .03), { Q, NT, NV } = casca(yCint, yTop, armadura ? .03 : .018, 12, 48, (x, z, y, th) => [x, z + (armadura ? .026 : .01) * Math.pow(Math.max(0, Math.cos(th)), 10) * ss(yCint, yTop, y)]);
  const P = Q.map(p => pele(p, cadeia(p.y, TRONCO))); grade(P, NT, NV, 'marmore', true);
  // bordas: cintura e decote (friso)
  const borda = j => { const o = []; for (let i = 0; i < NT; i++) o.push(P[j * (NT + 1) + i]); return o; };
  tubo(borda(NV), armadura ? .012 : .008, 6, armadura ? 'ouro' : 'marmore', true); tubo(borda(0), .016, 6, armadura ? 'ouro' : 'marmore', true); }
 // gorjal e cinto com fivela
 { const yN = rest.Neck.y - .035, r = corte(yN); const g = new T.TorusGeometry(Math.max(r.x, r.zf) * .85 + .035, armadura ? .028 : .018, 8, 28); g.rotateX(Math.PI / 2); g.translate(0, yN, 0); rigida('marmore', g, 'Spine2'); }
 { const c = corte(yCint), F = Z.clone().applyQuaternion(B.Hips.getWorldQuaternion(new T.Quaternion()).multiply(new T.Quaternion().setFromRotationMatrix(restM.Hips).invert()));
  const fv = pele(V(0, yCint + .01, c.zf + .05), [['Hips', 1]]), g = new T.BoxGeometry(.07, .06, .02); g.applyMatrix4(base3(Y, F).setPosition(fv)); add('ouro', g); }
 // saiote de lâminas (guerreiro, paladino) ou fraldão curto (arqueiro): cada metade segue a coxa do lado
 { const y1 = yCint - .02, y0 = yCint - (armadura ? .27 : .22), NV = 8, NT = 40, { Q } = casca(y0, y1, armadura ? .05 : .035, NV, NT, (x, z, y) => { const fl = 1 + .3 * (1 - (y - y0) / (y1 - y0)); return [x * fl, z * fl]; });
  const g = new T.BufferGeometry(), P2 = new Float32Array(Q.length * 3); Q.forEach((p, i) => { P2[i * 3] = p.x; P2[i * 3 + 1] = p.y; P2[i * 3 + 2] = p.z; }); g.setAttribute('position', new T.BufferAttribute(P2, 3));
  const I = []; for (let j = 0; j < NV; j++) for (let i = 0; i < NT; i++) { const a = j * (NT + 1) + i, b = a + NT + 1; I.push(a, a + 1, b, a + 1, b + 1, b); } g.setIndex(I);
  naPele('marmore', g, v => { const w = ss(y1, y0, v.y) * .85, s = ss(-.03, .03, v.x); return [['Hips', 1 - w], ['LeftUpLeg', w * s], ['RightUpLeg', w * (1 - s)]]; });
  if (armadura) for (const yy of [y1 - .09, y1 - .18]) { const c = corte(yy); const t = new T.TorusGeometry(1, .009, 5, 40); t.rotateX(Math.PI / 2); t.scale(c.x + .07, 1, Math.max(c.zf, c.zb) + .07); t.translate(0, yy, 0);
   naPele('ouro', t, v => { const w = ss(y1, y0, v.y) * .85, s = ss(-.03, .03, v.x); return [['Hips', 1 - w], ['LeftUpLeg', w * s], ['RightUpLeg', w * (1 - s)]]; }); } }
 // braços e pernas
 for (const L of ['Left', 'Right']) {
  const rA = raioOsso(L + 'Arm', L + 'ForeArm', .012), rF = raioOsso(L + 'ForeArm', L + 'Hand', .01), rU = raioOsso(L + 'UpLeg', L + 'Leg', .018), rL = raioOsso(L + 'Leg', L + 'Foot', .016);
  if (armadura) {
   // ombreira em domo com duas lâminas
   { const a = rest[L + 'Arm'], s = L === 'Left' ? 1 : -1; for (let k = 0; k < 3; k++) { const r = .108 - k * .008, g = new T.SphereGeometry(r, 18, 6, 0, Math.PI * 2, 0, Math.PI * (.27 + k * .02)); g.scale(1, .58, 1.05); g.rotateZ(-s * (.42 + k * .12)); g.translate(a.x + s * (.05 + k * .045), a.y + .045 - k * .04, a.z); rigida('marmore', g, L + 'Arm'); }
     const g = new T.TorusGeometry(.098, .008, 5, 24); g.rotateX(Math.PI / 2); g.scale(1, 1, 1.05); g.rotateZ(-s * .42); g.translate(a.x + s * .055, a.y + .03, a.z); rigida('ouro', g, L + 'Arm'); }
   tuboOsso('marmore', L + 'Arm', L + 'ForeArm', .25, .95, rA, rA - .004);
   { const g = new T.SphereGeometry(rF + .03, 12, 8); g.translate(rest[L + 'ForeArm'].x, rest[L + 'ForeArm'].y, rest[L + 'ForeArm'].z); rigida('marmore', g, L + 'ForeArm'); }
   tuboOsso('marmore', L + 'ForeArm', L + 'Hand', .1, 1.0, rF, rF + .022);
   anelOsso('ouro', L + 'ForeArm', L + 'Hand', .98, rF + .022, .008);
   tuboOsso('marmore', L + 'UpLeg', L + 'Leg', .3, .92, rU, rU - .01);
   { const g = new T.SphereGeometry(rL + .035, 12, 8, 0, Math.PI * 2, 0, Math.PI * .55); g.rotateX(Math.PI / 2); g.scale(1, 1.25, 1); g.translate(rest[L + 'Leg'].x, rest[L + 'Leg'].y, rest[L + 'Leg'].z + .02); rigida('marmore', g, L + 'Leg'); }
   tuboOsso('marmore', L + 'Leg', L + 'Foot', .1, .96, rL + .006, rL - .004);
  } else {
   // arqueiro: braçadeira no braço do arco, botas de cano alto
   if (L === 'Left') { tuboOsso('marmore', L + 'ForeArm', L + 'Hand', .25, .95, rF, rF + .008); anelOsso('marmore', L + 'ForeArm', L + 'Hand', .3, rF + .004, .007); anelOsso('marmore', L + 'ForeArm', L + 'Hand', .9, rF + .012, .007); }
   tuboOsso('marmore', L + 'Leg', L + 'Foot', .42, .97, rL + .004, rL - .002); anelOsso('marmore', L + 'Leg', L + 'Foot', .42, rL + .012, .012);
  }
  // botas: casca por cima do pé
  { const f = rest[L + 'Foot'], t = rest[L + 'ToeBase'], d = t.clone().sub(f), Lf = d.length() + .1, g = new T.SphereGeometry(1, 16, 10, 0, Math.PI * 2, 0, Math.PI * .55);
   g.scale(.062, .085, Lf * .62); g.translate(0, 0, Lf * .22); g.applyMatrix4(base3(Y, V(d.x, 0, d.z)).setPosition(V(f.x, Math.min(f.y, t.y) - .01, f.z))); rigida('marmore', g, L + 'Foot'); }
 }
 await pausa();
 // ---------- cabeça ----------
 const hc = rest.Head.clone().add(V(0, .085, .012)), rH = (() => { let mx = 0; for (const c of pele0) for (let i = 0; i < c.dom.length; i++) if (/Head/.test(c.dom[i])) { const p = V(c.R[i * 3], c.R[i * 3 + 1], c.R[i * 3 + 2]); mx = Math.max(mx, Math.hypot(p.x - hc.x, p.z - hc.z)); } return mx || .11; })();
 if (tipo === 'guerreiro') {
  // elmo aberto: calota, protetores de face, nasal e crista com penacho
  { const g = new T.SphereGeometry(rH + .025, 22, 12, 0, Math.PI * 2, 0, Math.PI * .58); g.scale(1, 1.08, 1.08); g.translate(hc.x, hc.y - .01, hc.z); rigida('marmore', g, 'Head'); }
  for (const s of [-1, 1]) { const g = new T.CylinderGeometry(rH + .03, rH + .015, .13, 8, 1, true, s > 0 ? Math.PI * .18 : Math.PI * 1.32, Math.PI * .5); g.translate(hc.x, hc.y - .07, hc.z); rigida('marmore', g, 'Head'); }
  { const g = new T.BoxGeometry(.018, .1, .02); g.translate(hc.x, hc.y - .04, hc.z + rH + .03); rigida('marmore', g, 'Head'); }
  { const g = new T.TorusGeometry(rH + .028, .012, 6, 30); g.rotateX(Math.PI / 2); g.translate(hc.x, hc.y - .012, hc.z); g.scale(1, 1, 1); rigida('ouro', g, 'Head'); }
  { const pts = []; for (let i = 0; i <= 12; i++) { const a = Math.PI * (.12 + .78 * i / 12); pts.push(V(hc.x, hc.y - .01 + Math.sin(a) * (rH + .07), hc.z + Math.cos(a) * (rH + .07))); } pts.push(pts[12].clone().add(V(0, -.08, -.04)), pts[12].clone().add(V(0, -.2, -.05)));
   const g = tubo(pts, t => .02 + .03 * Math.sin(Math.PI * Math.min(1, t * 1.15)), 8, 'marmore'); g.applyMatrix4(D.Head); }
 } else if (tipo === 'paladino') {
  // elmo fechado (cilindro de topo baixo) com cruz em relevo, fenda dos olhos e coroa de ouro
  { const prof = [[0, .155], [rH * .55, .15], [rH + .02, .12], [rH + .032, .06], [rH + .035, -.02], [rH + .03, -.13], [rH + .005, -.15]];
   const g = new T.LatheGeometry(prof.map(q => new T.Vector2(q[0], q[1])), 28); g.scale(1, 1, 1.1); g.translate(hc.x, hc.y - .02, hc.z); rigida('marmore', g, 'Head'); }
  { const zf = hc.z + (rH + .035) * 1.1; const g1 = new T.BoxGeometry(.022, .19, .016); g1.translate(hc.x, hc.y - .04, zf); rigida('ouro', g1, 'Head'); const g2 = new T.BoxGeometry(.15, .022, .016); g2.translate(hc.x, hc.y + .025, zf); rigida('ouro', g2, 'Head'); }
  { const g = new T.TorusGeometry(rH + .036, .01, 5, 32); g.rotateX(Math.PI / 2); g.scale(1, 1, 1.1); g.translate(hc.x, hc.y + .1, hc.z); rigida('ouro', g, 'Head');
   for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2, c = new T.ConeGeometry(.016, .05, 4); c.translate(hc.x + Math.sin(a) * (rH + .036), hc.y + .13, hc.z + Math.cos(a) * (rH + .036) * 1.1); rigida('ouro', c, 'Head'); } }
 } else {
  // capuz: casca aberta na frente, com ponta caída atrás
  { const NA = 30, NB = 14, Q = []; for (let j = 0; j <= NB; j++) { const ph = -1.05 + 2.45 * j / NB; for (let i = 0; i <= NA; i++) { const th = -2.25 + 4.5 * i / NA, r = (rH + .035) * (1 + .1 * ss(.6, 1.4, ph));
     const p = V(hc.x + Math.sin(th) * Math.cos(Math.min(ph, 1.4)) * r, hc.y - .02 + Math.sin(Math.min(ph, 1.4)) * r * 1.02, hc.z - Math.cos(th) * Math.cos(Math.min(ph, 1.4)) * r * 1.08);
     if (ph > .9) p.add(V(0, -.06 * (ph - .9), -.26 * (ph - .9) * Math.pow(Math.max(0, Math.cos(th)), 2))); Q.push(p); } }
   const P = Q.map(p => pele(p, p.y < rest.Neck.y + .04 ? [['Head', ss(rest.Spine2.y, rest.Neck.y + .04, p.y)], ['Spine2', 1 - ss(rest.Spine2.y, rest.Neck.y + .04, p.y)]] : [['Head', 1]])); grade(P, NA, NB, 'marmore', true); { const o = []; for (let j = 0; j <= NB; j++) o.push(P[j * (NA + 1)]); for (let j = NB; j >= 0; j--) o.push(P[j * (NA + 1) + NA]); tubo(o, .014, 6, 'marmore'); } }
 }
 await pausa();
 // ---------- capa / tabardo (no mundo, desviando do corpo) ----------
 atual();
 const Fq = B.Hips.getWorldQuaternion(new T.Quaternion()).multiply(new T.Quaternion().setFromRotationMatrix(restM.Hips).invert()), FH = Z.clone().applyQuaternion(Fq); FH.y = 0; FH.normalize();
 const FS = Z.clone().applyQuaternion(B.Spine2.getWorldQuaternion(new T.Quaternion()).multiply(new T.Quaternion().setFromRotationMatrix(restM.Spine2).invert())); FS.y = 0; FS.normalize();
 const Cc = wp('Hips'); Cc.y = 0;
 const mapaFundo = (F) => { const E = new T.Vector3().crossVectors(Y, F).normalize(), NE = 50, NY = 120, fr = new Float32Array(NE * NY).fill(-9), tr = new Float32Array(NE * NY).fill(-9);
  const ponto = (p, k) => { const d = p.clone().sub(Cc), e = d.dot(E), f = d.dot(F), ie = Math.floor((e + .5) / .02), iy = Math.floor(p.y / .02); if (ie < 0 || ie >= NE || iy < 0 || iy >= NY) return; const q = iy * NE + ie; if (f + k > fr[q]) fr[q] = f + k; if (-f + k > tr[q]) tr[q] = -f + k; };
  for (const c of corpo) for (let i = 0; i < c.A.length; i += 6) ponto(V(c.A[i], c.A[i + 1], c.A[i + 2]), 0);
  for (const g of geos.marmore.slice(corpo.length)) { const p = g.attributes.position; for (let i = 0; i < p.count; i += 2) ponto(V(p.getX(i), p.getY(i), p.getZ(i)), 0); }
  const em = (A, e, y) => { let mx = -9; const ie = Math.floor((e + .5) / .02), iy = Math.floor(y / .02); for (let a = -2; a <= 2; a++) for (let b = -1; b <= 1; b++) { const ii = ie + a, jj = iy + b; if (ii < 0 || ii >= NE || jj < 0 || jj >= NY) continue; mx = Math.max(mx, A[jj * NE + ii]); } return mx; };
  return { E, frente: (e, y) => em(fr, e, y), costas: (e, y) => em(tr, e, y) }; };
 if (tipo !== 'arqueiro' || true) {
  // capa: do alto das costas até a panturrilha (arqueiro: até a cintura), abrindo para baixo, ondulada
  const MF = mapaFundo(FS), yTopo = Math.max(wp('LeftArm').y, wp('RightArm').y) + .01, yBaixo = tipo === 'arqueiro' ? yCint - .12 : rest.LeftLeg.y - .22, NU = 26, NV = 30, Q = [], larg0 = .2, larg1 = tipo === 'arqueiro' ? .3 : .42;
  for (let j = 0; j <= NV; j++) { const v = j / NV, y = yTopo + (yBaixo - yTopo) * v; for (let i = 0; i <= NU; i++) { const u = i / NU - .5, e = u * 2 * (larg0 + (larg1 - larg0) * Math.pow(v, .8));
    const atras = Math.max(MF.costas(e, y) + .035, (j ? Q[(j - 1) * (NU + 1) + i].fb : MF.costas(e, y) + .035) - .004) + .012 * Math.sin(u * Math.PI * 7) * v;
    const p = Cc.clone().addScaledVector(MF.E, e).addScaledVector(FS, -atras); p.y = y; p.fb = atras; Q.push(p); } }
  grade(Q, NU, NV, 'marmore'); { const o = []; for (let i = 0; i <= NU; i++) o.push(Q[NV * (NU + 1) + i]); tubo(o, .01, 6, armadura ? 'ouro' : 'marmore'); }
  // broches nos ombros
  for (const L of ['Left', 'Right']) esf('ouro', wp(L + 'Shoulder').lerp(wp(L + 'Arm'), .55).addScaledVector(FS, .02).add(V(0, .04, 0)), .028);
 }
 if (tipo === 'paladino') {
  // tabardo na frente: cai da cintura até o joelho, com cruz de ouro em relevo
  const MF = mapaFundo(FH), y0 = yCint + .02, y1 = rest.LeftLeg.y - .02, NU = 10, NV = 22, Q = [];
  for (let j = 0; j <= NV; j++) { const v = j / NV, y = y0 + (y1 - y0) * v; for (let i = 0; i <= NU; i++) { const e = (i / NU - .5) * 2 * (.095 + .025 * v);
    const fr = Math.max(MF.frente(e, y) + .03, j ? Q[(j - 1) * (NU + 1) + i].ff : MF.frente(e, y) + .03); const p = Cc.clone().addScaledVector(MF.E, e).addScaledVector(FH, fr + .012 * Math.sin(i / NU * Math.PI * 4) * v); p.y = y; p.ff = fr; Q.push(p); } }
  grade(Q, NU, NV, 'marmore', true);
  { const mid = Q[Math.floor(NV * .35) * (NU + 1) + NU / 2], n = FH.clone(); caixa('ouro', mid.clone().addScaledVector(n, .012), Y, n, .035, .2, .01); caixa('ouro', mid.clone().addScaledVector(n, .012).add(V(0, .04, 0)), Y, n, .14, .035, .01); }
 }
 await pausa();
 // ---------- armas ----------
 if (arma && arma.espada) { const s = arma.espada, e = s.eixo.clone().normalize(), w = s.lado.clone().sub(e.clone().multiplyScalar(s.lado.dot(e))).normalize(), t = new T.Vector3().crossVectors(e, w);
  const at = (a, b, c) => s.cabo.clone().addScaledVector(e, a).addScaledVector(w, b).addScaledVector(t, c);
  const N = 12, Q = []; for (let i = 0; i <= N; i++) { const q = i / N, y = .125 + q * s.L, hw = s.larg / 2 * (q < .84 ? 1 - .22 * q : .815 * Math.max(0, 1 - (q - .84) / .16)) + .0015, ht = .009 * (1 - .55 * q) + .001;
   for (const [b, c] of [[hw, 0], [0, ht], [-hw, 0], [0, -ht], [hw, 0]]) Q.push(at(y, b, c)); }
  grade(Q, 4, N, 'marmore');
  caixa('ouro', at(.112, 0, 0), e, t, .3, .028, .05); esf('ouro', at(.112, .155, 0), .022); esf('ouro', at(.112, -.155, 0), .022);
  cil('marmore', at(-.1, 0, 0), at(.1, 0, 0), .018, .018, 10); for (const k of [-.06, 0, .06]) { const g = new T.TorusGeometry(.019, .004, 4, 12); g.applyMatrix4(base3(w, e).setPosition(at(k, 0, 0))); add('ouro', g); }
  esf('ouro', at(-.13, 0, 0), .032, 1.15); }
 if (tipo === 'guerreiro') {
  // escudo redondo no antebraço esquerdo (de frente, levemente virado para a esquerda), com estrela em relevo
  atual(); const a = wp('LeftForeArm'), h = wp('LeftHand'), fa = h.clone().sub(a).normalize(), nO = V(.25, 0, 1).sub(fa.clone().multiplyScalar(V(.25, 0, 1).dot(fa))).normalize(), c = a.clone().lerp(h, .55).addScaledVector(nO, .075), R0 = .36;
  const M = base3(Y.clone().sub(nO.clone().multiplyScalar(Y.dot(nO))), nO).setPosition(c);
  const domo = new T.LatheGeometry([[0, .075], [.12, .07], [.24, .052], [R0 - .03, .022], [R0, .004], [R0, -.02], [R0 - .03, -.03], [0, -.03]].map(q => new T.Vector2(q[0], q[1])), 40); domo.rotateX(Math.PI / 2); geoEm('marmore', domo, M.clone());
  const aro = new T.TorusGeometry(R0 - .012, .016, 6, 48); geoEm('ouro', aro, M.clone().multiply(new T.Matrix4().makeTranslation(0, 0, .006)));
  const umbo = new T.SphereGeometry(.065, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2); umbo.rotateX(Math.PI / 2); geoEm('ouro', umbo, M.clone().multiply(new T.Matrix4().makeTranslation(0, 0, .07)));
  const sh = new T.Shape(); for (let k = 0; k < 16; k++) { const ang = k / 16 * Math.PI * 2 + Math.PI / 2, r = k % 2 ? .06 : .17; const x = Math.cos(ang) * r, y = Math.sin(ang) * r; k ? sh.lineTo(x, y) : sh.moveTo(x, y); }
  const est = new T.ExtrudeGeometry(sh, { depth: .012, bevelEnabled: false }); geoEm('marmore', est, M.clone().multiply(new T.Matrix4().makeTranslation(0, 0, .062)));
 }
 if (arma && arma.arco) { const a = arma.arco, u = a.cima.clone().normalize(), fr0 = a.cabo.clone().sub(a.nock), f = fr0.sub(u.clone().multiplyScalar(fr0.dot(u))).normalize(), Lh = .7;
  const pt = s => { const ab = Math.abs(s); return a.cabo.clone().addScaledVector(u, s * Lh).addScaledVector(f, -.24 * s * s + (ab > .8 ? .09 * Math.pow((ab - .8) / .2, 2) : 0)); };
  const pts = []; for (let i = 0; i <= 28; i++) pts.push(pt(-1 + i / 14)); tubo(pts, t => .009 + .014 * Math.pow(1 - Math.abs(t * 2 - 1), .7), 7, 'marmore');
  cil('ouro', pt(-.08), pt(.08), .026, .026, 10);
  tubo([pt(1), a.nock], .0035, 4, 'marmore'); tubo([a.nock, pt(-1)], .0035, 4, 'marmore');
  const ponta = a.cabo.clone().addScaledVector(f, .17); cil('marmore', a.nock, ponta, .006, .006, 6); cil('ouro', ponta, ponta.clone().addScaledVector(f, .07), .02, .002, 4);
  for (let k = 0; k < 3; k++) { const n = new T.Vector3().crossVectors(f, Y).normalize().applyAxisAngle(f, k * Math.PI * 2 / 3), c = a.nock.clone().addScaledVector(f, .09); caixa('marmore', c.clone().addScaledVector(n, .02), f, n, .004, .1, .03); }
  // aljava nas costas (presa ao Spine2): cilindro inclinado com flechas
  { const c0 = rest.Spine2.clone().add(V(-.07, -.1, -.17)), ax = V(-.38, 1, -.08).normalize(), M = base3(ax, Z.clone().negate()).setPosition(c0), g = new T.CylinderGeometry(.065, .055, .56, 14, 1, false); geoEm('marmore', g, M.clone()).applyMatrix4(new T.Matrix4());
   geos.marmore[geos.marmore.length - 1].applyMatrix4(D.Spine2);
   for (let k = 0; k < 6; k++) { const o = V(Math.cos(k * 1.05) * .03, .28, Math.sin(k * 1.05) * .03).applyMatrix4(M), tp = o.clone().addScaledVector(ax, .2 + (k % 3) * .02);
    const g1 = new T.CylinderGeometry(.005, .005, tp.distanceTo(o), 4); g1.translate(0, tp.distanceTo(o) / 2, 0); g1.applyMatrix4(base3(ax, Z).setPosition(o)); rigida('marmore', g1, 'Spine2');
    const g2 = new T.BoxGeometry(.004, .07, .03); g2.applyMatrix4(base3(ax, V(Math.cos(k), 0, Math.sin(k))).setPosition(tp.clone().addScaledVector(ax, -.04))); rigida('marmore', g2, 'Spine2'); }
   } }
 await pausa();
 // ---------- pedestal sob os pés ----------
 atual(); let yMin = 9, cx = 0, cz = 0, rMax = 0; const pes = [];
 for (const c of corpo) for (let i = 0; i < c.dom.length; i++) if (/Foot|Toe/.test(c.dom[i])) { const p = V(c.A[i * 3], c.A[i * 3 + 1], c.A[i * 3 + 2]); pes.push(p); yMin = Math.min(yMin, p.y); }
 for (const p of pes) { cx += p.x; cz += p.z; } cx /= pes.length || 1; cz /= pes.length || 1; for (const p of pes) rMax = Math.max(rMax, Math.hypot(p.x - cx, p.z - cz));
 if (arma && arma.espada && arma.espada.ponta) rMax = Math.max(rMax, Math.hypot(arma.espada.ponta.x - cx, arma.espada.ponta.z - cz));
 const base = V(cx, yMin - .012, cz), RB = Math.max(.42, rMax + .12);
 { const g = new T.LatheGeometry([[0, -.16], [RB + .02, -.16], [RB + .04, -.13], [RB, -.1], [RB - .02, -.03], [RB, 0], [0, 0]].map(q => new T.Vector2(q[0], q[1])), 40); g.translate(base.x, base.y, base.z); add('marmore', g);
  const r = new T.TorusGeometry(RB - .01, .012, 6, 48); r.rotateX(Math.PI / 2); r.translate(base.x, base.y - .05, base.z); add('ouro', r); }
 await pausa();
 // ---------- junta por material, base na origem, UV de mármore por projeção ----------
 const NOME = opts.nome || ({ guerreiro: 'Estátua do guerreiro', paladino: 'Estátua do paladino', arqueiro: 'Estátua do arqueiro' }[tipo]);
 const grupo = new T.Group(); grupo.name = NOME; const mats = opts.mats || {};
 for (const k of Object.keys(geos)) { if (!geos[k].length) continue;
  const lista = geos[k].map(g => { const h = new T.BufferGeometry(); h.setAttribute('position', g.attributes.position); h.setAttribute('normal', g.attributes.normal); h.setIndex(g.index); return h; });
  const g = BGU.mergeGeometries(lista, false); g.translate(-base.x, -base.y, -base.z);
  const p = g.attributes.position, n = g.attributes.normal, uv = new Float32Array(p.count * 2), EU = 1.6;
  for (let i = 0; i < p.count; i++) { const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i)), az = Math.abs(n.getZ(i)); let u, v;
   if (ax >= ay && ax >= az) { u = p.getZ(i); v = p.getY(i); } else if (az >= ay) { u = p.getX(i); v = p.getY(i); } else { u = p.getX(i); v = p.getZ(i); } uv[i * 2] = u * EU; uv[i * 2 + 1] = v * EU; }
  g.setAttribute('uv', new T.BufferAttribute(uv, 2)); g.computeBoundingSphere(); g.computeBoundingBox();
  const me = new T.Mesh(g, mats[k] || new T.MeshStandardMaterial({ color: k === 'ouro' ? '#d9ad52' : '#ece6dc', roughness: .45, side: T.DoubleSide }));
  me.name = NOME + ' · ' + k; grupo.add(me); }
 const bb = new T.Box3().setFromObject(grupo);
 return { grupo, info: { tipo, vertices: grupo.children.reduce((s, o) => s + o.geometry.attributes.position.count, 0), triangulos: grupo.children.reduce((s, o) => s + o.geometry.index.count / 3, 0),
  altura: +bb.max.y.toFixed(3), tam: bb.getSize(V(0, 0, 0)).toArray().map(v => +v.toFixed(2)), raioBase: +RB.toFixed(3), cabeca: wp('Head').sub(base).toArray().map(v => +v.toFixed(3)) } };
}
