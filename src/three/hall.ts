// Kitab salonu: divarlarda kitab taxçaları, ortada açılan cildlər, günbəzdən asılan qəndillər.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { AP } from './pavilion';
import { archInto, archShape, band, belt, col, damp, doseme, dome, extrude, halo, mina, mulberry, octa, sebekeTor, suse, rect, semse, tex, uz, type Mats } from './kit';

export interface Volume { seed: string; basliq: string; bg: string; ink: string; acc: string }
const R = 15, WH = 9, FW = 2 * R * Math.tan(Math.PI / 8);
export const ARC = 5.6, STEP = 0.52; // cildlərin düzüldüyü qövs

export function* makeHall(mats: Mats, vols: Volume[], mobile: boolean) {
  const root = new THREE.Group(), M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), V = new THREE.Vector3(), S = new THREE.Vector3(1, 1, 1), UP = new THREE.Vector3(0, 1, 0), rnd = mulberry(5);
  // Döşəmə
  const kF = R / Math.cos(Math.PI / 8), fg = new THREE.CircleGeometry(kF, 8, Math.PI / 8); fg.rotateX(-Math.PI / 2);
  const ft = tex(doseme(mobile ? 1024 : 2048)); ft.wrapS = ft.wrapT = THREE.ClampToEdgeWrapping;
  root.add(new THREE.Mesh(fg, new THREE.MeshStandardMaterial({ map: ft, roughness: 0.2, metalness: 0.05, envMapIntensity: 1.1 }))); yield;
  // Divarlar: hər üzdə üç tağlı taxça
  const wallS = rect(new THREE.Shape(), -FW / 2, 0, FW, WH) as THREE.Shape; const nw = 3.3;
  [-1, 0, 1].forEach((k) => wallS.holes.push(archInto(new THREE.Path(), nw, 4.6, 7, k * 3.95, 0.6)));
  const wallG = extrude(wallS, 0.9, 0, 12);
  const rimG = extrude(band(archInto(new THREE.Shape(), nw + 0.34, 4.62, 7.2), archInto(new THREE.Path(), nw, 4.6, 7)), 0.14, 0.02);
  const backG = new THREE.PlaneGeometry(FW, WH);
  // Mişkat üçün açılışı olan arxa divar
  const backN = new THREE.ShapeGeometry(band(rect(new THREE.Shape(), -FW / 2, -WH / 2, FW, WH), archInto(new THREE.Path(), nw + 0.1, 4.6, 7.05, 0, 0.6 - WH / 2)));
  yield;
  const shelfG = new THREE.BoxGeometry(nw, 0.12, 0.85), nS = 8 * 2 * 5, shelves = new THREE.InstancedMesh(shelfG, new THREE.MeshStandardMaterial({ color: '#6b4426', roughness: 0.6 }), nS);
  const rims = new THREE.InstancedMesh(rimG, mats.qizil, 24), backM = new THREE.MeshStandardMaterial({ color: '#3d2716', roughness: 1 });
  const bookG = new THREE.BoxGeometry(1, 1, 1); bookG.translate(0, 0.5, 0);
  const cs = ['#7c2230', '#123a6d', '#0f5a4a', '#8a5a22', '#4a2350', '#17646b', '#a8782f', '#5b2a18', '#23315f', '#d8c49a'].map(col);
  const mBooks: THREE.Matrix4[] = [], cBooks: THREE.Color[] = [];
  let si = 0, ri = 0;
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4; Q.setFromAxisAngle(UP, a);
    const f = new THREE.Group(); f.rotation.y = a;
    const w = new THREE.Mesh(wallG, mats.das); w.position.z = R - 0.9; w.rotation.y = 0; f.add(w);
    const b = new THREE.Mesh(i === 4 ? backN : backG, backM); b.position.set(0, WH / 2, R + 0.02); b.rotation.y = Math.PI; f.add(b); root.add(f);
    for (const k of [-1, 0, 1]) {
      const cx = k * 3.95;
      V.set(cx, 0.6, R - 1.04).applyQuaternion(Q); rims.setMatrixAt(ri++, M4.compose(V, Q, S.set(1, 1, 1))); if (k === 0) continue; // orta tağ: şəbəkə pəncərəsi və ya mişkat
      for (let r = 0; r < 5; r++) {
        const y = 0.66 + r * 1.12;
        V.set(cx, y, R - 0.45).applyQuaternion(Q); shelves.setMatrixAt(si++, M4.compose(V, Q, S.set(1, 1, 1)));
        // Kitablar: müxtəlif qalınlıq və boy, bəzən boş yer
        let x = -nw / 2 + 0.1; const lim = r === 4 ? nw / 2 - 0.55 : nw / 2 - 0.1; if (r === 4) x += 0.45;
        while (x < lim - 0.1) { const t = (mobile ? 0.14 : 0.09) + rnd() * 0.13, h = (r === 4 ? 0.62 : 0.72) + rnd() * 0.24; if (x + t > lim) break; if (rnd() > 0.06) { V.set(cx + x + t / 2, y + 0.06, R - 0.5 - rnd() * 0.06).applyQuaternion(Q); mBooks.push(new THREE.Matrix4().compose(V, Q, S.set(t * 0.93, h, 0.62))); cBooks.push(cs[Math.floor(rnd() * cs.length)].clone().multiplyScalar(0.75 + rnd() * 0.5)); } x += t; }
      }
    }
  }
  const books = new THREE.InstancedMesh(bookG, new THREE.MeshStandardMaterial({ roughness: 0.7 }), mBooks.length); mBooks.forEach((m, i) => { books.setMatrixAt(i, m); books.setColorAt(i, cBooks[i]); });
  root.add(books, shelves, rims); yield;
  /* Şəbəkə pəncərələri: qoz ağacından tor, arxasında rəngli şüşə; işığı döşəməyə düşür. Kursor və ya toxunuş yaxın şüşələri işıqlandırır */
  const wz = [0, 1, 2, 3, 5, 6, 7], ww = 3.5, wh = 7.05, ws = mobile ? 0.875 : 0.7, sT0 = new THREE.CanvasTexture(suse(ww, wh, ws, mobile ? 90 : 150)); sT0.colorSpace = THREE.SRGBColorSpace; sT0.anisotropy = 8; yield;
  const GU = { t: { value: sT0 }, day: { value: 1 }, p: { value: new THREE.Vector3(0, -99, 0) }, h: { value: 0 }, w: { value: 99 } };
  const glassM = new THREE.ShaderMaterial({ uniforms: GU, vertexShader: 'varying vec2 u; varying vec3 q; void main(){ u=uv; vec4 m=instanceMatrix*vec4(position,1.); q=m.xyz; gl_Position=projectionMatrix*modelViewMatrix*m; }',
    fragmentShader: `uniform sampler2D t; uniform float day,h,w; uniform vec3 p; varying vec2 u; varying vec3 q; void main(){ vec3 c=texture2D(t,u).rgb; float g=.55+.45*smoothstep(0.,1.,u.y);
      vec3 o=c*mix(vec3(.10,.13,.24),vec3(1.5,1.32,1.05)*g,day); float d=length(q-p), k=h*exp(-d*d*.42), e=length(vec2((u.x-.5)*3.5,(u.y-1.)*7.))-w; k=max(k,exp(-e*e*1.6)*.9);
      o+=c*k*vec3(2.1,1.8,1.3)+vec3(1.,.9,.7)*k*.07; gl_FragColor=vec4(o,1.);\n#include <colorspace_fragment>\n }` });
  const gG = new THREE.PlaneGeometry(ww, wh); gG.translate(0, wh / 2, 0); gG.rotateY(Math.PI); const [torO, torU] = sebekeTor(ww, wh, ws); yield;
  const glass = new THREE.InstancedMesh(gG, glassM, 7), tor1 = new THREE.InstancedMesh(torO, new THREE.MeshStandardMaterial({ color: '#5a3418', roughness: 0.55 }), 7), tor2 = new THREE.InstancedMesh(torU, mats.qizil, 7);
  // Şüşədən keçib döşəməyə düşən rəngli işıq
  const lG = new THREE.PlaneGeometry(3.6, 7.2); lG.rotateX(-Math.PI / 2); lG.rotateY(Math.PI);
  const lekeM = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: GU, vertexShader: 'varying vec2 u; void main(){ u=uv; gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.); }', fragmentShader: 'uniform sampler2D t; uniform float day; varying vec2 u; void main(){ vec3 c=texture2D(t,vec2(u.x,u.y),2.6).rgb; float e=smoothstep(0.,.14,u.x)*smoothstep(1.,.86,u.x)*smoothstep(0.,.3,u.y)*smoothstep(1.,.8,u.y); gl_FragColor=vec4(c*c*2.7*e*day,1.);\n#include <colorspace_fragment>\n }' });
  const leke = new THREE.InstancedMesh(lG, lekeM, 7); leke.renderOrder = 1;
  wz.forEach((i, n) => { Q.setFromAxisAngle(UP, (i * Math.PI) / 4); const at = (m: THREE.InstancedMesh, y: number, z: number) => m.setMatrixAt(n, M4.compose(V.set(0, y, z).applyQuaternion(Q), Q, S.set(1, 1, 1))); at(glass, 0.6, R - 0.2); at(tor1, 0.6, R - 0.36); at(tor2, 0.6, R - 0.33); at(leke, 0.03, R - 4.7); });
  root.add(glass, tor1, tor2, leke);
  /* Mişkat (Nur 24:35): divardakı taxça, içində çıraq */
  const nP: THREE.Vector2[] = [new THREE.Vector2(nw / 2, 0)], ap = archInto(new THREE.Path(), nw, 4.6, 7).getPoints(16).filter((q) => q.x >= 0 && q.y >= 4.6).sort((a, b) => a.y - b.y); ap.forEach((q) => nP.push(new THREE.Vector2(Math.max(0.001, q.x), q.y)));
  const nG = new THREE.LatheGeometry(nP, 28, -Math.PI / 2, Math.PI); { const p = nG.attributes.position, u = nG.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * Math.PI * (nw / 2), p.getY(i)); }
  const nM = mats.kasi.clone(); nM.onBeforeCompile = mats.kasi.onBeforeCompile; nM.customProgramCacheKey = mats.kasi.customProgramCacheKey; nM.side = THREE.DoubleSide; nM.emissive = col('#ffb35c'); nM.emissiveMap = nM.map; nM.emissiveIntensity = 0;
  const nis = new THREE.Mesh(nG, nM); nis.position.set(0, 0.6, -R + 0.02); nis.rotation.y = Math.PI; root.add(nis);
  const nf = new THREE.Mesh(new THREE.CircleGeometry(nw / 2, 28), mats.dasT); nf.rotation.x = -Math.PI / 2; nf.position.set(0, 0.61, -R); root.add(nf);
  const MIS = new THREE.Vector3(0, 3.55, -R + 0.15), misL = new THREE.PointLight('#ffc46e', 0, 16, 1.6); misL.position.set(0, 3.5, -R + 1.5); root.add(misL);

  yield;
  // Divarın üstündə kaşı kəmər və günbəzin içi
  const zone = new THREE.Mesh(octa(R - 0.3, R - 0.6, 1.7, true), belt(mats.kasiT, 58, 1, THREE.BackSide)); zone.position.y = WH + 0.85; root.add(zone);
  const dG = dome(R - 0.4, 13, 32, 5); { const q = dG.attributes.position, u = dG.attributes.uv; for (let i = 0; i < q.count; i++) { const d = Math.hypot(q.getX(i), q.getZ(i)), h = (q.getY(i) / 13) * 0.42, e = (d / R) * 0.72 + 0.28 * (d / R) * (1 - h); u.setXY(i, 0.5 + (q.getX(i) / (d || 1)) * e * 0.46, 0.5 + (q.getZ(i) / (d || 1)) * e * 0.46); } }
  yield;
  const sT = new THREE.CanvasTexture(semse(mobile ? 1024 : 2048)); sT.colorSpace = THREE.SRGBColorSpace; sT.anisotropy = 8; yield;
  const dM = new THREE.MeshStandardMaterial({ map: sT, roughness: 0.4, side: THREE.BackSide, envMapIntensity: 0.7 }); const dm = new THREE.Mesh(dG, dM); dm.position.y = WH + 1.6; root.add(dm);
  // Günbəz ətəyində işıqlı pəncərələr
  const wM = new THREE.MeshBasicMaterial({ color: '#fff2d0', toneMapped: false }), wins = new THREE.InstancedMesh(new THREE.ShapeGeometry(archShape(1.1, 1.4, 2.2), 10), wM, 16);
  for (let i = 0; i < 16; i++) { const a = (i * Math.PI) / 8 + Math.PI / 16; Q.setFromAxisAngle(UP, a + Math.PI); V.set(Math.sin(a) * (R - 1.15), WH + 2, Math.cos(a) * (R - 1.15)); wins.setMatrixAt(i, M4.compose(V, Q, S.set(1, 1, 1))); }
  root.add(wins);
  // Gündüz şüaları
  const beamM = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { k: { value: 1 } }, vertexShader: 'varying vec2 u; void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 u; uniform float k; void main(){ float e=smoothstep(0.,.35,u.x)*smoothstep(1.,.65,u.x); gl_FragColor=vec4(1.,.86,.6,e*pow(u.y,1.4)*.17*k);}' });
  const beams = new THREE.Group();
  for (let i = 0; i < 5; i++) { const a = (i * Math.PI) / 8 + Math.PI / 16 - 0.6, g = new THREE.PlaneGeometry(2.4, 17, 1, 1); g.translate(0, -8.5, 0); const m = new THREE.Mesh(g, beamM); m.position.set(Math.sin(a) * (R - 1.4), WH + 3.6, Math.cos(a) * (R - 1.4)); m.rotation.order = 'YXZ'; m.rotation.y = a; m.rotation.x = 0.72; beams.add(m); }
  root.add(beams);

  /* Cildlər: qapaq menteşədən açılır, içində səhifə qalınlığı */
  const BW = 1.62, BH = 2.28, BD = 0.34, group: { g: THREE.Group; cover: THREE.Group; k: number }[] = [];
  const pageM = new THREE.MeshStandardMaterial({ color: '#f3e9d2', roughness: 0.95 });
  const coverG = new THREE.BoxGeometry(BW, BH, 0.05); coverG.translate(BW / 2, 0, 0);
  const pagesG = new THREE.BoxGeometry(BW - 0.09, BH - 0.12, BD - 0.08); const spineG = new THREE.BoxGeometry(0.05, BH, BD);
  for (const [i, v] of vols.entries()) {
    const g = new THREE.Group(), tw = mobile ? 512 : 768, th = mobile ? 716 : 1074, t = new THREE.CanvasTexture(uz(v, tw, th)); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; yield;
    const rl = new THREE.CanvasTexture(uz(v, tw, th, true)); rl.anisotropy = 4; yield;
    const side = new THREE.MeshStandardMaterial({ color: v.bg, roughness: 0.55 }), front = new THREE.MeshStandardMaterial({ map: t, bumpMap: rl, bumpScale: 0.7, roughnessMap: rl, metalnessMap: rl, roughness: 1, metalness: 0.45, envMapIntensity: 1 });
    const cover = new THREE.Group(); cover.position.set(-BW / 2, 0, BD / 2);
    cover.add(new THREE.Mesh(coverG, [side, side, side, side, front, pageM])); g.add(cover);
    const back = new THREE.Mesh(coverG, side); back.position.set(-BW / 2, 0, -BD / 2); g.add(back);
    const pg = new THREE.Mesh(pagesG, pageM); pg.position.x = 0.0; g.add(pg);
    const sp = new THREE.Mesh(spineG, side); sp.position.x = -BW / 2; g.add(sp);
    g.userData.i = i; root.add(g); group.push({ g, cover, k: 0 });
  }
  // Cildlərin altında dəyirmi rəf (kürsü)
  const ringS = new THREE.Shape(); ringS.absarc(0, 0, ARC + 0.55, 0, Math.PI * 2, false); const rh = new THREE.Path(); rh.absarc(0, 0, ARC - 0.45, 0, Math.PI * 2, true); ringS.holes.push(rh);
  const ringG = extrude(ringS, 0.16, 0.03, 72); ringG.rotateX(-Math.PI / 2); const ring = new THREE.Mesh(ringG, mats.das); ring.position.y = 0.95; root.add(ring);
  const legs = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.16, 0.24, 0.95, 16), mats.sutun, 24); for (let i = 0; i < 24; i++) { const a = (i / 24) * Math.PI * 2; legs.setMatrixAt(i, M4.makeTranslation(Math.sin(a) * ARC, 0.475, Math.cos(a) * ARC)); } root.add(legs);
  // Ayaqların və halqanın yerə düşən yumşaq kölgəsi
  const kg = new THREE.PlaneGeometry(1.5, 1.5); kg.rotateX(-Math.PI / 2); const kT = new THREE.CanvasTexture(halo('rgba(0,0,0,1)')), kol = new THREE.InstancedMesh(kg, new THREE.MeshBasicMaterial({ map: kT, transparent: true, depthWrite: false, opacity: 0.75 }), 24); for (let i = 0; i < 24; i++) { const a = (i / 24) * Math.PI * 2; kol.setMatrixAt(i, M4.makeTranslation(Math.sin(a) * ARC, 0.012, Math.cos(a) * ARC)); } root.add(kol);
  const kr = new THREE.Mesh(new THREE.RingGeometry(ARC - 1.3, ARC + 1.4, 72, 6), new THREE.MeshBasicMaterial({ color: '#0a0f24', transparent: true, depthWrite: false, vertexColors: true, opacity: 0.55 })); { const p = kr.geometry.attributes.position, c: number[] = []; for (let i = 0; i < p.count; i++) { const e = Math.abs(Math.hypot(p.getX(i), p.getY(i)) - ARC) / 1.4; c.push(1, 1, 1, Math.max(0, 1 - e) ** 1.4); } kr.geometry.setAttribute('color', new THREE.Float32BufferAttribute(c, 4)); } kr.rotation.x = -Math.PI / 2; kr.position.y = 0.008; root.add(kr);
  const gt = new THREE.Mesh(new THREE.TorusGeometry(ARC + 0.58, 0.035, 8, 96), mats.qizil); gt.rotation.x = Math.PI / 2; gt.position.y = 1.03; root.add(gt);

  yield;
  /* Qəndillər: məscid çırağı formasında şüşə, zəncirdən asılıb; tək-tək yanır */
  const prof = [[0.02, -0.55], [0.13, -0.56], [0.15, -0.5], [0.37, -0.36], [0.5, -0.12], [0.42, 0.1], [0.2, 0.26], [0.24, 0.5], [0.42, 0.88]].map(([a, b]) => new THREE.Vector2(a, b));
  const lampG = new THREE.LatheGeometry(new THREE.SplineCurve(prof).getPoints(26), 28); { const p = lampG.attributes.position, u = lampG.attributes.uv; for (let i = 0; i < p.count; i++) u.setY(i, (p.getY(i) + 0.6) / 1.48); }
  const rings = [[6.1, 14, 7.9], [8, 20, 8.9], [9.7, 24, 7.6], [11.4, 30, 9.2]] as const, spots: THREE.Vector3[] = [];
  rings.forEach(([r, n, y], q) => { for (let i = 0; i < n; i++) { const a = ((i + (q % 2) / 2) / n) * Math.PI * 2; spots.push(new THREE.Vector3(Math.sin(a) * r, y + (rnd() - 0.5) * 0.5, Math.cos(a) * r)); } });
  spots.push(MIS); const nL = spots.length, iM = nL - 1, litA = new THREE.InstancedBufferAttribute(new Float32Array(nL), 1); lampG.setAttribute('lit', litA);
  // Şüşə: ortası parlaq, kənarı kəhrəba; yanmayan qəndil tünd göy şüşə kimi qalır
  yield; const mT = tex(mina()); yield;
  const lampM = new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { tM: { value: mT } }, vertexShader: 'attribute float lit; varying float l; varying vec3 n,v; varying float y; varying vec2 vU; void main(){ l=lit; y=position.y; vU=uv; vec4 p=modelViewMatrix*instanceMatrix*vec4(position,1.); n=normalize(normalMatrix*mat3(instanceMatrix)*normal); v=normalize(-p.xyz); gl_Position=projectionMatrix*p; }',
    // Minalı şüşə: içəridən işıq naxışın rənglərindən keçir, gövdənin ortası ən isti yerdir
    fragmentShader: `varying float l,y; varying vec3 n,v; varying vec2 vU; uniform sampler2D tM; void main(){ float f=abs(dot(normalize(n),normalize(v))); vec3 m=texture2D(tM,vU).rgb; m=gl_FrontFacing?m:mix(m,vec3(1.,.9,.7),.6);
      m=mix(m,vec3(1.,.86,.6),smoothstep(-.3,-.44,y)); float hot=smoothstep(.62,0.,abs(y+.16)); vec3 on=m*mix(vec3(1.15,.56,.2),vec3(1.75,1.2,.68),hot*f+.25*f)+vec3(.3,.13,.02)*hot; on+=vec3(1.,.8,.45)*pow(f,5.)*hot*.45;
      vec3 off=m*mix(vec3(.2,.26,.42),vec3(.09,.12,.22),f)+vec3(.25,.35,.55)*pow(1.-f,3.)*.5; gl_FragColor=vec4(mix(off,on,l),1.);
      #include <colorspace_fragment>
    }` });
  yield;
  // Qulplar və üç zəncir: yuxarıda bir düyündə birləşir
  const asq = (() => { const gs: THREE.BufferGeometry[] = [], Y = new THREE.Vector3(0, 1, 0); for (let i = 0; i < 3; i++) { const a = i * 2.094, t = new THREE.TorusGeometry(0.13, 0.026, 6, 14); t.rotateY(-a); t.translate(Math.cos(a) * 0.47, 0.13, Math.sin(a) * 0.47); gs.push(t.toNonIndexed()); const A = new THREE.Vector3(Math.cos(a) * 0.55, 0.24, Math.sin(a) * 0.55), B = new THREE.Vector3(0, 1.75, 0), d = B.clone().sub(A), c = new THREE.CylinderGeometry(0.011, 0.011, d.length(), 4); c.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(Y, d.clone().normalize())); c.translate((A.x + B.x) / 2, (A.y + B.y) / 2, (A.z + B.z) / 2); gs.push(c.toNonIndexed()); } gs.push(new THREE.SphereGeometry(0.07, 10, 8).translate(0, 1.78, 0).toNonIndexed()); return mergeGeometries(gs); })();
  const asqi = new THREE.InstancedMesh(asq, mats.qizil, nL); root.add(asqi);
  const lamps = new THREE.InstancedMesh(lampG, lampM, nL), chG = new THREE.CylinderGeometry(0.014, 0.014, 1, 5); chG.translate(0, 0.5, 0);
  const chains = new THREE.InstancedMesh(chG, new THREE.MeshStandardMaterial({ color: '#8f6a2a', metalness: 0.6, roughness: 0.5 }), nL);
  spots.forEach((p, i) => { Q.setFromAxisAngle(UP, i * 1.7); { const k = i === iM ? 1.55 : 1; M4.compose(p, Q, S.set(k, k, k)); } lamps.setMatrixAt(i, M4); asqi.setMatrixAt(i, M4); const top = i === iM ? 7.35 : WH + 1.6 + 13 * Math.sqrt(Math.max(0, 1 - (Math.hypot(p.x, p.z) / R) ** 2)) * 0.9; chains.setMatrixAt(i, M4.compose(V.set(p.x, p.y + (i === iM ? 2.75 : 1.8), p.z), Q.identity(), S.set(1, Math.max(0.1, top - p.y - (i === iM ? 2.75 : 1.4)), 1))); });
  root.add(lamps, chains);
  const hg = new THREE.BufferGeometry().setFromPoints(spots), kAt = new THREE.BufferAttribute(new Float32Array(nL), 1); hg.setAttribute('k', kAt);
  const HU = { map: { value: new THREE.CanvasTexture(halo('rgba(255,205,120,1)')) }, px: { value: 900 }, t: { value: 0 } };
  const halos = new THREE.Points(hg, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: HU, vertexShader: 'attribute float k; uniform float px,t; varying float v; void main(){ v=k*(.93+.07*sin(t*3.+position.x*9.)); vec4 p=modelViewMatrix*vec4(position,1.); gl_PointSize=min(px*4.6/-p.z,560.); gl_Position=projectionMatrix*p; }', fragmentShader: 'uniform sampler2D map; varying float v; void main(){ gl_FragColor=texture2D(map,gl_PointCoord)*v*.42; }' }));
  halos.frustumCulled = false; root.add(halos);

  yield;
  const sunL = new THREE.DirectionalLight('#ffe3b0', 1.55); sunL.position.set(-6, 14, 6); const hem = new THREE.HemisphereLight('#fff0d6', '#8a6a48', 1.05), key = new THREE.PointLight('#ffd9a0', 0, 60, 1.3); key.position.set(0, 6.5, 0);
  const front = new THREE.PointLight('#ffe2b4', 11, 14, 1.5); root.add(sunL, sunL.target, hem, key, front);
  const tmp = new THREE.Color(), order = spots.map((p, i) => [(Math.hypot(p.x, p.z) - 6) / 6 + ((i * 7) % 11) * 0.03, i] as const);
  let lastLit = -1, lastMis = -1, wave = 99, heat = 0, heatT = 0;
  return {
    root, count: vols.length,
    pick(ray: THREE.Raycaster) { const h = ray.intersectObjects(group.map((x) => x.g), true)[0]; let o: THREE.Object3D | null = h?.object ?? null; while (o && o.userData.i === undefined) o = o.parent; return o ? (o.userData.i as number) : -1; },
    /** cur: kəsr nömrə (hansı cild qarşıdadır), lit: 0…1 qəndillər, day: gündüz işığı */
    update(dt: number, time: number, cur: number, lit: number, day: number, px: number, calm: boolean, mis = 0) {
      const act = Math.round(cur);
      group.forEach((b, i) => {
        b.k = damp(b.k, i === act && lit < 0.02 ? 1 : 0, 3.2, dt);
        const a = (i - (vols.length - 1) / 2) * STEP - Math.min(1, Math.max(0, cur - i)) * 0.5, r = ARC - b.k * 1.25, fl = calm ? 0 : Math.sin(time * 0.9 + i * 1.7) * 0.035;
        b.g.position.set(Math.sin(a) * r, 2.36 + b.k * 0.12 + fl * (0.4 + b.k), -Math.cos(a) * r);
        b.g.rotation.set(0, -a + (1 - b.k) * 0.24 + b.k * 0.2, 0);
        b.cover.rotation.y = -b.k * 0.62;
      });
      if (Math.abs(lit - lastLit) > 0.002 || Math.abs(mis - lastMis) > 0.002) {
        lastLit = lit; lastMis = mis;
        order.forEach(([d, i]) => { const k = i === iM ? mis : Math.min(1, Math.max(0, (lit * 1.5 - d) / 0.32)); litA.setX(i, k); kAt.setX(i, k); });
        litA.needsUpdate = true; kAt.needsUpdate = true;
      }
      HU.t.value = calm ? 0 : time; HU.px.value = px;
      hem.intensity = 0.22 + day * 1.2; hem.color.set(day > 0.5 ? '#fff0d6' : '#7d95d6'); sunL.intensity = day * 2.2; key.intensity = lit * 62; front.intensity = 4 + day * 5;
      const fl = calm ? 1 : 0.95 + 0.05 * Math.sin(time * 5.3) * Math.sin(time * 3.1); misL.intensity = mis * 26 * fl; nM.emissiveIntensity = mis * 0.34 * fl;
      GU.day.value = day; wave = calm ? 99 : Math.min(99, wave + dt * 5.2); GU.w.value = wave; heat = damp(heat, heatT, 4, dt); GU.h.value = heat;
      beamM.uniforms.k.value = day; beams.visible = day > 0.02; wM.color.set('#13244f').lerp(tmp.set('#fff2d0'), day);
    },
    /** İşıq dalğası tağın təpəsindən şüşələrə yayılır (salona girəndə bir dəfə) */
    wave() { wave = -0.5; },
    /** Kursorun baxdığı divar nöqtəsi: yaxın şüşələr qızışır, uzaqlaşanda yavaş sönür */
    glow(ray: THREE.Ray | null) { heatT = 0; if (!ray) return; const o = ray.origin, d = ray.direction, a = d.x * d.x + d.z * d.z, b = o.x * d.x + o.z * d.z, c = o.x * o.x + o.z * o.z - (R - 0.3) ** 2, t = (-b + Math.sqrt(Math.max(0, b * b - a * c))) / (a || 1); GU.p.value.copy(o).addScaledVector(d, t); heatT = 1; },
    /** Cildin qarşısında dayanan ön işıq */
    aim(a: number) { front.position.set(Math.sin(a - 0.5) * 1.6, 5.2, -Math.cos(a - 0.5) * 1.6); },
    angle: (cur: number) => (cur - (vols.length - 1) / 2) * STEP,
  };
}
export { AP };
