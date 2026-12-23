// Kitab salonu: divarlarda kitab taxçaları, ortada açılan cildlər, günbəzdən asılan qəndillər.
import * as THREE from 'three';
import { AP } from './pavilion';
import { archInto, archShape, band, belt, col, damp, doseme, dome, extrude, halo, mulberry, octa, rect, semse, tex, uz, type Mats } from './kit';

export interface Volume { seed: string; basliq: string; bg: string; ink: string; acc: string }
const R = 15, WH = 9, FW = 2 * R * Math.tan(Math.PI / 8);
export const ARC = 5.6, STEP = 0.52; // cildlərin düzüldüyü qövs

export function makeHall(mats: Mats, vols: Volume[], mobile: boolean) {
  const root = new THREE.Group(), M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), V = new THREE.Vector3(), S = new THREE.Vector3(1, 1, 1), UP = new THREE.Vector3(0, 1, 0), rnd = mulberry(5);
  // Döşəmə
  const kF = R / Math.cos(Math.PI / 8), fg = new THREE.CircleGeometry(kF, 8, Math.PI / 8); fg.rotateX(-Math.PI / 2);
  const ft = tex(doseme(mobile ? 1024 : 2048)); ft.wrapS = ft.wrapT = THREE.ClampToEdgeWrapping;
  root.add(new THREE.Mesh(fg, new THREE.MeshStandardMaterial({ map: ft, roughness: 0.22, metalness: 0.05, envMapIntensity: 0.9 })));
  // Divarlar: hər üzdə üç tağlı taxça
  const wallS = rect(new THREE.Shape(), -FW / 2, 0, FW, WH) as THREE.Shape; const nw = 3.3;
  [-1, 0, 1].forEach((k) => wallS.holes.push(archInto(new THREE.Path(), nw, 4.6, 7, k * 3.95, 0.6)));
  const wallG = extrude(wallS, 0.9, 0, 12);
  const rimG = extrude(band(archInto(new THREE.Shape(), nw + 0.34, 4.62, 7.2), archInto(new THREE.Path(), nw, 4.6, 7)), 0.14, 0.02);
  const backG = new THREE.PlaneGeometry(FW, WH);
  const shelfG = new THREE.BoxGeometry(nw, 0.12, 0.85), nS = 8 * 3 * 5, shelves = new THREE.InstancedMesh(shelfG, new THREE.MeshStandardMaterial({ color: '#6b4426', roughness: 0.6 }), nS);
  const rims = new THREE.InstancedMesh(rimG, mats.qizil, 24), backM = new THREE.MeshStandardMaterial({ color: '#3d2716', roughness: 1 });
  const bookG = new THREE.BoxGeometry(1, 1, 1); bookG.translate(0, 0.5, 0);
  const cs = ['#7c2230', '#123a6d', '#0f5a4a', '#8a5a22', '#4a2350', '#17646b', '#a8782f', '#5b2a18', '#23315f', '#d8c49a'].map(col);
  const mBooks: THREE.Matrix4[] = [], cBooks: THREE.Color[] = [];
  let si = 0, ri = 0;
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4; Q.setFromAxisAngle(UP, a);
    const f = new THREE.Group(); f.rotation.y = a;
    const w = new THREE.Mesh(wallG, mats.das); w.position.z = R - 0.9; w.rotation.y = 0; f.add(w);
    const b = new THREE.Mesh(backG, backM); b.position.set(0, WH / 2, R + 0.02); b.rotation.y = Math.PI; f.add(b); root.add(f);
    for (const k of [-1, 0, 1]) {
      const cx = k * 3.95;
      V.set(cx, 0.6, R - 1.04).applyQuaternion(Q); rims.setMatrixAt(ri++, M4.compose(V, Q, S.set(1, 1, 1)));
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
  root.add(books, shelves, rims);
  // Divarın üstündə kaşı kəmər və günbəzin içi
  const zone = new THREE.Mesh(octa(R - 0.3, R - 0.6, 1.7, true), belt(mats.kasiT, 58, 1, THREE.BackSide)); zone.position.y = WH + 0.85; root.add(zone);
  const dG = dome(R - 0.4, 13, 32, 5); { const q = dG.attributes.position, u = dG.attributes.uv; for (let i = 0; i < q.count; i++) { const d = Math.hypot(q.getX(i), q.getZ(i)), h = (q.getY(i) / 13) * 0.42, e = (d / R) * 0.72 + 0.28 * (d / R) * (1 - h); u.setXY(i, 0.5 + (q.getX(i) / (d || 1)) * e * 0.46, 0.5 + (q.getZ(i) / (d || 1)) * e * 0.46); } }
  const sT = new THREE.CanvasTexture(semse(mobile ? 1024 : 2048)); sT.colorSpace = THREE.SRGBColorSpace; sT.anisotropy = 8;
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
  vols.forEach((v, i) => {
    const g = new THREE.Group(), t = new THREE.CanvasTexture(uz(v, mobile ? 384 : 640, mobile ? 540 : 900)); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    const side = new THREE.MeshStandardMaterial({ color: v.bg, roughness: 0.55 }), front = new THREE.MeshStandardMaterial({ map: t, roughness: 0.42, metalness: 0.1, envMapIntensity: 0.9 });
    const cover = new THREE.Group(); cover.position.set(-BW / 2, 0, BD / 2);
    cover.add(new THREE.Mesh(coverG, [side, side, side, side, front, pageM])); g.add(cover);
    const back = new THREE.Mesh(coverG, side); back.position.set(-BW / 2, 0, -BD / 2); g.add(back);
    const pg = new THREE.Mesh(pagesG, pageM); pg.position.x = 0.0; g.add(pg);
    const sp = new THREE.Mesh(spineG, side); sp.position.x = -BW / 2; g.add(sp);
    g.userData.i = i; root.add(g); group.push({ g, cover, k: 0 });
  });
  // Cildlərin altında dəyirmi rəf (kürsü)
  const ringS = new THREE.Shape(); ringS.absarc(0, 0, ARC + 0.55, 0, Math.PI * 2, false); const rh = new THREE.Path(); rh.absarc(0, 0, ARC - 0.45, 0, Math.PI * 2, true); ringS.holes.push(rh);
  const ringG = extrude(ringS, 0.16, 0.03, 72); ringG.rotateX(-Math.PI / 2); const ring = new THREE.Mesh(ringG, mats.das); ring.position.y = 0.95; root.add(ring);
  const legs = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.16, 0.24, 0.95, 12), mats.das, 24); for (let i = 0; i < 24; i++) { const a = (i / 24) * Math.PI * 2; legs.setMatrixAt(i, M4.makeTranslation(Math.sin(a) * ARC, 0.475, Math.cos(a) * ARC)); } root.add(legs);
  const gt = new THREE.Mesh(new THREE.TorusGeometry(ARC + 0.58, 0.035, 8, 96), mats.qizil); gt.rotation.x = Math.PI / 2; gt.position.y = 1.03; root.add(gt);

  /* Qəndillər: məscid çırağı formasında şüşə, zəncirdən asılıb; tək-tək yanır */
  const prof = [[0.02, -0.52], [0.2, -0.5], [0.3, -0.4], [0.52, -0.12], [0.5, 0.12], [0.27, 0.34], [0.44, 0.74]].map(([a, b]) => new THREE.Vector2(a, b));
  const lampG = new THREE.LatheGeometry(new THREE.SplineCurve(prof).getPoints(22), 20);
  const rings = [[6.1, 14, 7.9], [8, 20, 8.9], [9.7, 24, 7.6], [11.4, 30, 9.2]] as const, spots: THREE.Vector3[] = [];
  rings.forEach(([r, n, y], q) => { for (let i = 0; i < n; i++) { const a = ((i + (q % 2) / 2) / n) * Math.PI * 2; spots.push(new THREE.Vector3(Math.sin(a) * r, y + (rnd() - 0.5) * 0.5, Math.cos(a) * r)); } });
  const nL = spots.length, litA = new THREE.InstancedBufferAttribute(new Float32Array(nL), 1); lampG.setAttribute('lit', litA);
  // Şüşə: ortası parlaq, kənarı kəhrəba; yanmayan qəndil tünd göy şüşə kimi qalır
  const lampM = new THREE.ShaderMaterial({ side: THREE.DoubleSide, vertexShader: 'attribute float lit; varying float l; varying vec3 n,v; varying float y; void main(){ l=lit; y=position.y; vec4 p=modelViewMatrix*instanceMatrix*vec4(position,1.); n=normalize(normalMatrix*mat3(instanceMatrix)*normal); v=normalize(-p.xyz); gl_Position=projectionMatrix*p; }',
    fragmentShader: `varying float l,y; varying vec3 n,v; void main(){ float f=abs(dot(normalize(n),normalize(v)));
      vec3 on=mix(vec3(.62,.2,.02),vec3(1.,.72,.3),smoothstep(.0,.6,f)); on=mix(on,vec3(1.,.95,.78),smoothstep(.55,1.,f));
      vec3 off=mix(vec3(.16,.3,.55),vec3(.02,.05,.14),f); vec3 c=mix(off,on,l);
      float b=smoothstep(.03,.0,abs(y-.1))+smoothstep(.03,.0,abs(y+.3))+smoothstep(.04,.0,abs(y-.7)); c=mix(c,vec3(.55,.3,.05),clamp(b,0.,1.)*.75);
      gl_FragColor=vec4(c,1.);
      #include <colorspace_fragment>
    }` });
  const lamps = new THREE.InstancedMesh(lampG, lampM, nL), chG = new THREE.CylinderGeometry(0.014, 0.014, 1, 5); chG.translate(0, 0.5, 0);
  const chains = new THREE.InstancedMesh(chG, new THREE.MeshStandardMaterial({ color: '#8f6a2a', metalness: 0.6, roughness: 0.5 }), nL);
  spots.forEach((p, i) => { lamps.setMatrixAt(i, M4.makeTranslation(p.x, p.y, p.z)); const top = WH + 1.6 + 13 * Math.sqrt(Math.max(0, 1 - (Math.hypot(p.x, p.z) / R) ** 2)) * 0.9; chains.setMatrixAt(i, M4.compose(V.set(p.x, p.y + 0.55, p.z), Q.identity(), S.set(1, top - p.y, 1))); });
  root.add(lamps, chains);
  const hg = new THREE.BufferGeometry().setFromPoints(spots), kAt = new THREE.BufferAttribute(new Float32Array(nL), 1); hg.setAttribute('k', kAt);
  const HU = { map: { value: new THREE.CanvasTexture(halo('rgba(255,205,120,1)')) }, px: { value: 900 }, t: { value: 0 } };
  const halos = new THREE.Points(hg, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: HU, vertexShader: 'attribute float k; uniform float px,t; varying float v; void main(){ v=k*(.93+.07*sin(t*3.+position.x*9.)); vec4 p=modelViewMatrix*vec4(position,1.); gl_PointSize=min(px*4.6/-p.z,560.); gl_Position=projectionMatrix*p; }', fragmentShader: 'uniform sampler2D map; varying float v; void main(){ gl_FragColor=texture2D(map,gl_PointCoord)*v*.7; }' }));
  halos.frustumCulled = false; root.add(halos);

  const sunL = new THREE.DirectionalLight('#ffe3b0', 2.1); sunL.position.set(-6, 14, 6); const hem = new THREE.HemisphereLight('#fff0d6', '#8a6a48', 1.35), key = new THREE.PointLight('#ffd9a0', 0, 60, 1.3); key.position.set(0, 6.5, 0);
  const front = new THREE.PointLight('#ffe2b4', 26, 14, 1.5); root.add(sunL, sunL.target, hem, key, front);
  const tmp = new THREE.Color(), order = spots.map((p, i) => [(Math.hypot(p.x, p.z) - 6) / 6 + ((i * 7) % 11) * 0.03, i] as const);
  let lastLit = -1;
  return {
    root, count: vols.length,
    pick(ray: THREE.Raycaster) { const h = ray.intersectObjects(group.map((x) => x.g), true)[0]; let o: THREE.Object3D | null = h?.object ?? null; while (o && o.userData.i === undefined) o = o.parent; return o ? (o.userData.i as number) : -1; },
    /** cur: kəsr nömrə (hansı cild qarşıdadır), lit: 0…1 qəndillər, day: gündüz işığı */
    update(dt: number, time: number, cur: number, lit: number, day: number, px: number, calm: boolean) {
      const act = Math.round(cur);
      group.forEach((b, i) => {
        b.k = damp(b.k, i === act && lit < 0.02 ? 1 : 0, 3.2, dt);
        const a = (i - (vols.length - 1) / 2) * STEP - Math.min(1, Math.max(0, cur - i)) * 0.5, r = ARC - b.k * 1.25, fl = calm ? 0 : Math.sin(time * 0.9 + i * 1.7) * 0.035;
        b.g.position.set(Math.sin(a) * r, 2.36 + b.k * 0.12 + fl * (0.4 + b.k), -Math.cos(a) * r);
        b.g.rotation.set(0, -a + (1 - b.k) * 0.24 + b.k * 0.2, 0);
        b.cover.rotation.y = -b.k * 0.62;
      });
      if (Math.abs(lit - lastLit) > 0.002) {
        lastLit = lit;
        order.forEach(([d, i]) => { const k = Math.min(1, Math.max(0, (lit * 1.5 - d) / 0.32)); litA.setX(i, k); kAt.setX(i, k); });
        litA.needsUpdate = true; kAt.needsUpdate = true;
      }
      HU.t.value = calm ? 0 : time; HU.px.value = px;
      hem.intensity = 0.22 + day * 1.2; hem.color.set(day > 0.5 ? '#fff0d6' : '#7d95d6'); sunL.intensity = day * 2.2; key.intensity = lit * 62; front.intensity = 8 + day * 22;
      beamM.uniforms.k.value = day; beams.visible = day > 0.02; wM.color.set('#13244f').lerp(tmp.set('#fff2d0'), day);
    },
    /** Cildin qarşısında dayanan ön işıq */
    aim(a: number) { front.position.set(Math.sin(a) * 2.6, 3.4, -Math.cos(a) * 2.6); },
    angle: (cur: number) => (cur - (vols.length - 1) / 2) * STEP,
  };
}
export { AP };
