import * as THREE from 'three';

export const DURATION_SEC = 5.0;

export interface BeatCaption {
  id: number;
  label: string;
  start: number;
  end: number;
  eyebrow: string;
  headline: string;
  sub: string;
}

export const EXPLAINER_BEATS: BeatCaption[] = [
  {
    id: 1,
    label: '01 Brand',
    start: 0.0,
    end: 1.3,
    eyebrow: 'INTRODUCING',
    headline: 'aitoolhindi.online',
    sub: 'India ka practical Hindi AI hub',
  },
  {
    id: 2,
    label: '02 Pillars',
    start: 1.3,
    end: 2.8,
    eyebrow: '30+ VERIFIED TOOLS',
    headline: 'Tools · Prompts · Guides',
    sub: 'India ₹ pricing, free quotas aur step-by-step Hinglish tutorials',
  },
  {
    id: 3,
    label: '03 Prompts',
    start: 2.8,
    end: 4.0,
    eyebrow: 'REALISTIC WORKFLOW',
    headline: 'Copy Prompt. Create Fast.',
    sub: 'Natural phone-photo Gemini prompts with 1-tap copy',
  },
  {
    id: 4,
    label: '04 Lockup',
    start: 4.0,
    end: 5.01,
    eyebrow: 'DISCOVER · COPY · CREATE',
    headline: 'aitoolhindi.online',
    sub: 'Start free on mobile or desktop',
  },
];

// Smooth easing helpers
function clamp01(v: number): number {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}
function seg(t: number, start: number, end: number): number {
  return clamp01((t - start) / (end - start));
}
function easeOutCubic(x: number): number {
  return 1 - Math.pow(1 - x, 3);
}
function easeInOutCubic(x: number): number {
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
}
function easeOutBack(x: number): number {
  const c1 = 1.45;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
}

function createRoundedRectShape(w: number, h: number, r: number): THREE.Shape {
  const hw = w / 2;
  const hh = h / 2;
  const rr = Math.min(r, hw, hh);
  const s = new THREE.Shape();
  s.moveTo(-hw + rr, -hh);
  s.lineTo(hw - rr, -hh);
  s.quadraticCurveTo(hw, -hh, hw, -hh + rr);
  s.lineTo(hw, hh - rr);
  s.quadraticCurveTo(hw, hh, hw - rr, hh);
  s.lineTo(-hw + rr, hh);
  s.quadraticCurveTo(-hw, hh, -hw, hh - rr);
  s.lineTo(-hw, -hh + rr);
  s.quadraticCurveTo(-hw, -hh, -hw + rr, -hh);
  return s;
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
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

function createHubScreenTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 1024;
  const ctx = c.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, 1024, 1024);
  grad.addColorStop(0, '#131A2D');
  grad.addColorStop(1, '#1E2845');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1024, 1024);

  // Subtle accent grid
  ctx.strokeStyle = 'rgba(255,255,255,0.04)';
  ctx.lineWidth = 2;
  for (let i = 64; i < 1024; i += 64) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, 1024);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(1024, i);
    ctx.stroke();
  }

  // Orange brand emblem square
  drawRoundedRect(ctx, 352, 230, 320, 320, 28);
  const g2 = ctx.createLinearGradient(352, 230, 672, 550);
  g2.addColorStop(0, '#F57A2E');
  g2.addColorStop(1, '#D9540D');
  ctx.fillStyle = g2;
  ctx.fill();

  ctx.fillStyle = '#FFFFFF';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = 'bold 148px sans-serif';
  ctx.fillText('AI', 512, 368);
  ctx.font = 'bold 64px sans-serif';
  ctx.fillStyle = '#FFE7D5';
  ctx.fillText('हिंदी', 512, 476);

  ctx.fillStyle = '#FFFFFF';
  ctx.font = '700 68px sans-serif';
  ctx.fillText('AI Tool Hindi', 512, 665);

  ctx.fillStyle = '#F59E56';
  ctx.font = '600 40px sans-serif';
  ctx.fillText('aitoolhindi.online', 512, 745);

  // Thin bottom progress accent
  drawRoundedRect(ctx, 260, 825, 504, 10, 5);
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  ctx.fill();
  drawRoundedRect(ctx, 260, 825, 340, 10, 5);
  ctx.fillStyle = '#E8681C';
  ctx.fill();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function createPillarCardTexture(
  kicker: string,
  title: string,
  detail: string,
  stat: string,
  accent: string
): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 768;
  c.height = 960;
  const ctx = c.getContext('2d')!;

  // Warm cream editorial card
  ctx.fillStyle = '#FAF6F0';
  ctx.fillRect(0, 0, 768, 960);

  // Top accent bar
  ctx.fillStyle = accent;
  ctx.fillRect(0, 0, 768, 22);

  // Subtle decorative card preview block
  drawRoundedRect(ctx, 64, 92, 640, 290, 18);
  ctx.fillStyle = '#171D2F';
  ctx.fill();

  ctx.fillStyle = accent;
  ctx.font = '700 108px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(stat, 112, 238);

  ctx.fillStyle = '#CBD5E1';
  ctx.font = '600 32px sans-serif';
  ctx.fillText(kicker.toUpperCase(), 112, 316);

  // Title
  ctx.fillStyle = '#171D2F';
  ctx.font = '800 66px sans-serif';
  const words = title.split(' ');
  let y = 490;
  let line = '';
  for (const w of words) {
    const test = line ? `${line} ${w}` : w;
    if (ctx.measureText(test).width > 620) {
      ctx.fillText(line, 64, y);
      line = w;
      y += 78;
    } else {
      line = test;
    }
  }
  if (line) ctx.fillText(line, 64, y);

  // Subtitle
  ctx.fillStyle = '#4B5565';
  ctx.font = '500 34px sans-serif';
  const dWords = detail.split(' ');
  let dy = y + 76;
  let dLine = '';
  for (const w of dWords) {
    const test = dLine ? `${dLine} ${w}` : w;
    if (ctx.measureText(test).width > 620) {
      ctx.fillText(dLine, 64, dy);
      dLine = w;
      dy += 48;
    } else {
      dLine = test;
    }
  }
  if (dLine) ctx.fillText(dLine, 64, dy);

  // Clean bottom CTA bar
  drawRoundedRect(ctx, 64, 800, 640, 88, 12);
  ctx.fillStyle = accent;
  ctx.fill();
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '700 34px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('Explore Now  ->', 384, 855);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function createPhoneScreenTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 1024;
  const ctx = c.getContext('2d')!;

  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, 512, 1024);

  // Phone top bar
  ctx.fillStyle = '#171D2F';
  ctx.fillRect(0, 0, 512, 124);
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '700 30px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('AI Tool Hindi', 40, 78);
  drawRoundedRect(ctx, 376, 48, 96, 44, 8);
  ctx.fillStyle = '#E8681C';
  ctx.fill();
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '700 22px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('अ हिं', 424, 78);

  // Hero card preview
  drawRoundedRect(ctx, 34, 158, 444, 236, 12);
  const heroG = ctx.createLinearGradient(34, 158, 478, 394);
  heroG.addColorStop(0, '#E8681C');
  heroG.addColorStop(1, '#171D2F');
  ctx.fillStyle = heroG;
  ctx.fill();
  ctx.fillStyle = '#FFFFFF';
  ctx.textAlign = 'left';
  ctx.font = '800 38px sans-serif';
  ctx.fillText('Prompt Pack', 62, 240);
  ctx.font = '500 26px sans-serif';
  ctx.fillStyle = '#FFE8D8';
  ctx.fillText('Natural Phone Look', 62, 286);
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '700 22px sans-serif';
  ctx.fillText('1-Tap Copy Ready', 62, 346);

  // Prompt box 1
  drawRoundedRect(ctx, 34, 430, 444, 220, 12);
  ctx.fillStyle = '#FAF6F0';
  ctx.fill();
  ctx.fillStyle = '#171D2F';
  ctx.font = '700 24px sans-serif';
  ctx.fillText('Gemini Photo Prompt', 58, 478);
  ctx.fillStyle = '#4B5565';
  ctx.font = '500 20px sans-serif';
  ctx.fillText('Candid cool overcast daylight,', 58, 520);
  ctx.fillText('real skin pores, natural fold,', 58, 550);
  ctx.fillText('exact reference face match...', 58, 580);
  drawRoundedRect(ctx, 314, 594, 140, 40, 6);
  ctx.fillStyle = '#E8681C';
  ctx.fill();
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '700 18px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('Copy Prompt', 384, 620);

  // Prompt box 2
  ctx.textAlign = 'left';
  drawRoundedRect(ctx, 34, 682, 444, 168, 12);
  ctx.fillStyle = '#171D2F';
  ctx.fill();
  ctx.fillStyle = '#F59E56';
  ctx.font = '700 22px sans-serif';
  ctx.fillText('CHATGPT · GEMINI · KLING', 58, 730);
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '700 32px sans-serif';
  ctx.fillText('30+ Tools & ₹ Pricing', 58, 782);
  ctx.fillStyle = '#CBD5E1';
  ctx.font = '500 22px sans-serif';
  ctx.fillText('Updated late-2026 India plans', 58, 822);

  // Footer hint
  ctx.textAlign = 'center';
  ctx.fillStyle = '#64748B';
  ctx.font = '600 24px sans-serif';
  ctx.fillText('aitoolhindi.online', 256, 946);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

export interface PromoSceneController {
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  applyTime: (timeSec: number, isVertical: boolean) => void;
  dispose: () => void;
}

export function buildPromoScene(isSoftwareGl: boolean): PromoSceneController {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#0E1320');
  scene.fog = new THREE.Fog('#0E1320', 11, 28);

  const camera = new THREE.PerspectiveCamera(38, 16 / 9, 0.1, 100);

  // Studio Lighting Rig (key, cool rim, warm accent)
  const hemi = new THREE.HemisphereLight('#DCE7FF', '#241814', 0.9);
  scene.add(hemi);

  const keyLight = new THREE.DirectionalLight('#FFF7EE', 2.1);
  keyLight.position.set(5, 7, 6);
  if (!isSoftwareGl) {
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.near = 1;
    keyLight.shadow.camera.far = 22;
    keyLight.shadow.bias = -0.0005;
  }
  scene.add(keyLight);

  const rimOrange = new THREE.DirectionalLight('#FF7A2F', 1.65);
  rimOrange.position.set(-6, 3.5, -4);
  scene.add(rimOrange);

  const fillCool = new THREE.PointLight('#60A5FA', 12, 16, 2);
  fillCool.position.set(5, 2, -4);
  scene.add(fillCool);

  const sweepLight = new THREE.PointLight('#FF9D57', 16, 12, 2);
  sweepLight.position.set(0, 1.5, 4);
  scene.add(sweepLight);

  const disposables: Array<{ dispose: () => void }> = [];
  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    disposables.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    disposables.push(m);
    return m;
  };
  const trackTex = <T extends THREE.Texture>(t: T): T => {
    disposables.push(t);
    return t;
  };

  // Materials (varied roughness & metalness)
  const matTitanium = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#2B3552',
      metalness: 0.78,
      roughness: 0.28,
    })
  );
  const matDarkSlate = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#171E31',
      metalness: 0.25,
      roughness: 0.58,
    })
  );
  const matCreamSlab = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#F4EDE2',
      metalness: 0.05,
      roughness: 0.62,
    })
  );
  const matOrangeGlow = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#F57A2E',
      emissive: '#E8681C',
      emissiveIntensity: 1.5,
      metalness: 0.15,
      roughness: 0.25,
    })
  );
  const matSilverRing = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#9FB0D0',
      metalness: 0.85,
      roughness: 0.22,
    })
  );

  // Subtle architectural stage floor + illuminated pedestal
  const floorGeo = trackGeo(new THREE.CircleGeometry(18, 64));
  const floorMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#12182A',
      metalness: 0.22,
      roughness: 0.78,
    })
  );
  const floor = new THREE.Mesh(floorGeo, floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -2.2;
  floor.receiveShadow = true;
  scene.add(floor);

  const stageRing = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(2.6, 0.025, 16, 96)),
    matOrangeGlow
  );
  stageRing.rotation.x = Math.PI / 2;
  stageRing.position.y = -2.18;
  scene.add(stageRing);

  const stageOuterRing = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(4.1, 0.015, 12, 96)),
    matSilverRing
  );
  stageOuterRing.rotation.x = Math.PI / 2;
  stageOuterRing.position.y = -2.19;
  scene.add(stageOuterRing);

  // --- 1. COMPOSITE HERO BRAND CORE (6+ distinct procedural parts) ---
  const hubGroup = new THREE.Group();
  const hubBodyShape = createRoundedRectShape(2.15, 2.15, 0.24);
  const hubBodyGeo = trackGeo(
    new THREE.ExtrudeGeometry(hubBodyShape, {
      depth: 0.26,
      bevelEnabled: true,
      bevelThickness: 0.05,
      bevelSize: 0.05,
      bevelSegments: 4,
    })
  );
  hubBodyGeo.center();
  const hubChassis = new THREE.Mesh(hubBodyGeo, matTitanium);
  hubChassis.castShadow = true;
  hubGroup.add(hubChassis);

  // Recessed dark collar
  const collarShape = createRoundedRectShape(1.94, 1.94, 0.18);
  const collarGeo = trackGeo(
    new THREE.ExtrudeGeometry(collarShape, {
      depth: 0.06,
      bevelEnabled: true,
      bevelThickness: 0.015,
      bevelSize: 0.015,
      bevelSegments: 2,
    })
  );
  collarGeo.center();
  const hubCollar = new THREE.Mesh(collarGeo, matDarkSlate);
  hubCollar.position.z = 0.15;
  hubGroup.add(hubCollar);

  // Front illuminated brand screen
  const hubTex = trackTex(createHubScreenTexture());
  const screenMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: hubTex,
      emissiveMap: hubTex,
      emissive: '#FFFFFF',
      emissiveIntensity: 0.42,
      roughness: 0.2,
      metalness: 0.05,
    })
  );
  const screenMesh = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(1.78, 1.78)), screenMat);
  screenMesh.position.z = 0.2;
  hubGroup.add(screenMesh);

  // Back face subtle dark anodized emblem ring
  const backDisc = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.55, 0.04, 16, 48)),
    matOrangeGlow
  );
  backDisc.position.z = -0.19;
  hubGroup.add(backDisc);

  // Orbiting gimbal rings
  const ring1 = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(1.62, 0.025, 16, 80)),
    matOrangeGlow
  );
  hubGroup.add(ring1);

  const ring2 = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(1.92, 0.018, 12, 80)),
    matSilverRing
  );
  ring2.rotation.x = Math.PI * 0.35;
  ring2.rotation.y = Math.PI * 0.22;
  hubGroup.add(ring2);

  // 4 corner precision accent lugs on chassis
  const lugGeo = trackGeo(new THREE.CylinderGeometry(0.06, 0.06, 0.34, 16));
  const lugOffsets = [
    [-0.95, 0.95],
    [0.95, 0.95],
    [-0.95, -0.95],
    [0.95, -0.95],
  ];
  for (const [lx, ly] of lugOffsets) {
    const lug = new THREE.Mesh(lugGeo, matSilverRing);
    lug.rotation.x = Math.PI / 2;
    lug.position.set(lx, ly, 0);
    hubGroup.add(lug);
  }
  scene.add(hubGroup);

  // --- 2. THREE PILLAR SLAB CARDS (composite beveled frame + cream face + edge accent) ---
  function buildPillarCard(tex: THREE.CanvasTexture, accentHex: string): THREE.Group {
    const g = new THREE.Group();
    const bodyShape = createRoundedRectShape(1.52, 1.9, 0.12);
    const bodyGeo = trackGeo(
      new THREE.ExtrudeGeometry(bodyShape, {
        depth: 0.08,
        bevelEnabled: true,
        bevelThickness: 0.025,
        bevelSize: 0.025,
        bevelSegments: 3,
      })
    );
    bodyGeo.center();
    const body = new THREE.Mesh(bodyGeo, matTitanium);
    body.castShadow = true;
    g.add(body);

    const backing = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(1.42, 1.8, 0.02)),
      matCreamSlab
    );
    backing.position.z = 0.055;
    g.add(backing);

    const faceMat = trackMat(
      new THREE.MeshStandardMaterial({
        map: tex,
        emissiveMap: tex,
        emissive: '#FFFFFF',
        emissiveIntensity: 0.2,
        roughness: 0.38,
        metalness: 0.02,
      })
    );
    const face = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(1.38, 1.72)), faceMat);
    face.position.z = 0.072;
    g.add(face);

    const barMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: accentHex,
        emissive: accentHex,
        emissiveIntensity: 0.9,
        roughness: 0.3,
        metalness: 0.2,
      })
    );
    const topBar = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.48, 0.04, 0.12)), barMat);
    topBar.position.y = 0.97;
    g.add(topBar);
    return g;
  }

  const cardTools = buildPillarCard(
    trackTex(
      createPillarCardTexture(
        'Verified Directory',
        'AI Tools Directory',
        'India ₹ pricing, free quotas & honest alternatives',
        '30+',
        '#E8681C'
      )
    ),
    '#E8681C'
  );
  const cardPrompts = buildPillarCard(
    trackTex(
      createPillarCardTexture(
        'Natural Phone Look',
        'Prompt Packs',
        'Copy-paste Gemini prompts with exact lighting',
        '1-TAP',
        '#2563EB'
      )
    ),
    '#2563EB'
  );
  const cardGuides = buildPillarCard(
    trackTex(
      createPillarCardTexture(
        'Step-by-Step',
        'Hindi Guides',
        'Practical workflows in easy Hindi & Hinglish',
        '36+',
        '#0D9488'
      )
    ),
    '#0D9488'
  );
  scene.add(cardTools, cardPrompts, cardGuides);

  // Connecting spline conduits (from hub to pillars)
  function buildConduit(end: THREE.Vector3): THREE.Mesh {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0, -0.1),
      new THREE.Vector3(end.x * 0.45, end.y + 0.35, -0.35),
      end,
    ]);
    const tubeGeo = trackGeo(new THREE.TubeGeometry(curve, 24, 0.016, 8, false));
    const tubeMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: '#E8681C',
        emissive: '#E8681C',
        emissiveIntensity: 1.1,
        transparent: true,
        opacity: 0,
        roughness: 0.3,
      })
    );
    const mesh = new THREE.Mesh(tubeGeo, tubeMat);
    scene.add(mesh);
    return mesh;
  }

  const conduitL = buildConduit(new THREE.Vector3(-2.85, -0.15, 0.25));
  const conduitR = buildConduit(new THREE.Vector3(2.85, -0.15, 0.25));

  // --- 3. COMPOSITE 3D SMARTPHONE MOCKUP (6+ parts) ---
  const phoneGroup = new THREE.Group();
  const phoneShape = createRoundedRectShape(1.18, 2.38, 0.16);
  const phoneGeo = trackGeo(
    new THREE.ExtrudeGeometry(phoneShape, {
      depth: 0.1,
      bevelEnabled: true,
      bevelThickness: 0.025,
      bevelSize: 0.025,
      bevelSegments: 4,
    })
  );
  phoneGeo.center();
  const phoneBody = new THREE.Mesh(phoneGeo, matTitanium);
  phoneBody.castShadow = true;
  phoneGroup.add(phoneBody);

  const bezel = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(1.06, 2.24)),
    matDarkSlate
  );
  bezel.position.z = 0.077;
  phoneGroup.add(bezel);

  const phoneTex = trackTex(createPhoneScreenTexture());
  const phoneScreenMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: phoneTex,
      emissiveMap: phoneTex,
      emissive: '#FFFFFF',
      emissiveIntensity: 0.38,
      roughness: 0.14,
      metalness: 0.08,
    })
  );
  const phoneScreen = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(1.0, 2.1)),
    phoneScreenMat
  );
  phoneScreen.position.z = 0.082;
  phoneGroup.add(phoneScreen);

  // Side power & volume buttons
  const sideBtnGeo = trackGeo(new THREE.BoxGeometry(0.03, 0.22, 0.04));
  const powerBtn = new THREE.Mesh(sideBtnGeo, matOrangeGlow);
  powerBtn.position.set(0.615, 0.35, 0);
  phoneGroup.add(powerBtn);

  const volBtn = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.03, 0.36, 0.04)), matSilverRing);
  volBtn.position.set(-0.615, 0.28, 0);
  phoneGroup.add(volBtn);

  // Back camera island
  const camIsland = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.46, 0.46, 0.04)),
    matDarkSlate
  );
  camIsland.position.set(-0.26, 0.82, -0.09);
  phoneGroup.add(camIsland);
  scene.add(phoneGroup);

  // --- 4. INSTANCED PRECISION PARTICLES (ambient depth, subtle per-instance tint & scale) ---
  const PARTICLE_COUNT = 84;
  const pGeo = trackGeo(new THREE.OctahedronGeometry(0.042, 0));
  const pMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#FFFFFF',
      roughness: 0.35,
      metalness: 0.5,
      emissive: '#E8681C',
      emissiveIntensity: 0.35,
    })
  );
  const particles = new THREE.InstancedMesh(pGeo, pMat, PARTICLE_COUNT);
  const pData: Array<{ angle: number; radius: number; y: number; speed: number; scale: number }> = [];
  const dummy = new THREE.Object3D();
  const cOrange = new THREE.Color('#F57A2E');
  const cCream = new THREE.Color('#FAF0E1');
  const cSlate = new THREE.Color('#64748B');

  for (let i = 0; i < PARTICLE_COUNT; i++) {
    const seed = Math.sin(i * 127.1 + 31.7) * 43758.5453;
    const r1 = seed - Math.floor(seed);
    const seed2 = Math.sin(i * 269.5 + 11.3) * 43758.5453;
    const r2 = seed2 - Math.floor(seed2);
    const seed3 = Math.sin(i * 419.2 + 7.9) * 43758.5453;
    const r3 = seed3 - Math.floor(seed3);

    pData.push({
      angle: r1 * Math.PI * 2,
      radius: 3.1 + r2 * 4.4,
      y: -1.6 + r3 * 4.2,
      speed: 0.25 + r2 * 0.45,
      scale: 0.55 + r3 * 0.85,
    });
    particles.setColorAt(i, i % 3 === 0 ? cOrange : i % 3 === 1 ? cCream : cSlate);
  }
  particles.instanceMatrix.needsUpdate = true;
  if (particles.instanceColor) particles.instanceColor.needsUpdate = true;
  scene.add(particles);

  // Deterministic timeline evaluation (0.0s .. 5.0s)
  const applyTime = (rawTime: number, isVertical: boolean) => {
    const t = Math.max(0, Math.min(DURATION_SEC, rawTime));

    // Beat progress values
    const introP = easeOutBack(seg(t, 0.0, 1.05));
    const spreadP = easeOutCubic(seg(t, 1.15, 2.25));
    const phoneInP = easeOutBack(seg(t, 2.6, 3.45));
    const lockupP = easeInOutCubic(seg(t, 3.9, 4.85));

    // Subtle floating idle motion
    const floatY = Math.sin(t * 2.1) * 0.08;

    // Hub Core
    hubGroup.scale.setScalar(Math.max(0.001, introP * (1 - phoneInP * 0.18 + lockupP * 0.16)));
    hubGroup.position.set(
      THREE.MathUtils.lerp(0, -0.55, phoneInP * (1 - lockupP)),
      floatY + THREE.MathUtils.lerp(-0.4, 0.18, introP),
      THREE.MathUtils.lerp(0, -0.65, phoneInP * (1 - lockupP))
    );
    hubGroup.rotation.y =
      THREE.MathUtils.lerp(-0.75, 0.12, easeOutCubic(seg(t, 0, 1.2))) +
      Math.sin(t * 1.1) * 0.09 +
      lockupP * -0.14;
    hubGroup.rotation.x = THREE.MathUtils.lerp(0.28, -0.04, easeOutCubic(seg(t, 0, 1.2)));

    ring1.rotation.z = t * 1.15;
    ring1.rotation.x = Math.PI * 0.42 + Math.sin(t * 0.8) * 0.15;
    ring2.rotation.y = -t * 0.72;
    ring2.rotation.z = Math.cos(t * 0.9) * 0.2;

    // Stage rings pulse
    stageRing.scale.setScalar(0.85 + introP * 0.15 + Math.sin(t * 2.6) * 0.02);

    // 3 Pillar Cards fan out from hub -> align symmetrically in Beat 4
    const cardScale = Math.max(0.001, spreadP);
    const spreadX = isVertical ? 1.85 : 2.95;
    const zBack = THREE.MathUtils.lerp(-0.35, -0.9, phoneInP * (1 - lockupP));

    cardTools.visible = spreadP > 0.01;
    cardTools.scale.setScalar(cardScale * (isVertical ? 0.82 : 1));
    cardTools.position.set(
      THREE.MathUtils.lerp(0, -spreadX, spreadP) + THREE.MathUtils.lerp(0, -0.25, lockupP),
      floatY * 0.9 + THREE.MathUtils.lerp(0.15, isVertical ? 1.35 : 0.05, spreadP),
      THREE.MathUtils.lerp(-0.5, zBack + 0.35, spreadP)
    );
    cardTools.rotation.y = THREE.MathUtils.lerp(0.4, 0.36, spreadP) * (1 - lockupP * 0.25);
    cardTools.rotation.z = Math.sin(t * 1.5) * 0.025;

    cardGuides.visible = spreadP > 0.01;
    cardGuides.scale.setScalar(cardScale * (isVertical ? 0.82 : 1));
    cardGuides.position.set(
      THREE.MathUtils.lerp(0, spreadX, spreadP) + THREE.MathUtils.lerp(0, 0.25, lockupP),
      -floatY * 0.9 + THREE.MathUtils.lerp(0.15, isVertical ? -1.15 : 0.05, spreadP),
      THREE.MathUtils.lerp(-0.5, zBack + 0.35, spreadP)
    );
    cardGuides.rotation.y = THREE.MathUtils.lerp(-0.4, -0.36, spreadP) * (1 - lockupP * 0.25);
    cardGuides.rotation.z = -Math.sin(t * 1.5 + 0.7) * 0.025;

    cardPrompts.visible = spreadP > 0.01;
    cardPrompts.scale.setScalar(cardScale * (isVertical ? 0.76 : 0.88));
    cardPrompts.position.set(
      THREE.MathUtils.lerp(0, -0.35, phoneInP) * (1 - lockupP),
      THREE.MathUtils.lerp(0.2, 1.85, spreadP) + Math.sin(t * 1.9 + 1) * 0.05,
      THREE.MathUtils.lerp(-0.8, -1.65, spreadP)
    );
    cardPrompts.rotation.x = 0.14;
    cardPrompts.rotation.y = Math.sin(t * 1.2) * 0.08;

    // Conduit glow fade during Beat 2
    const cOpacity =
      easeOutCubic(seg(t, 1.35, 1.8)) * (1 - easeInOutCubic(seg(t, 2.75, 3.25)) * 0.65);
    (conduitL.material as THREE.MeshStandardMaterial).opacity = cOpacity * 0.85;
    (conduitR.material as THREE.MeshStandardMaterial).opacity = cOpacity * 0.85;
    conduitL.visible = cOpacity > 0.02 && !isVertical;
    conduitR.visible = cOpacity > 0.02 && !isVertical;

    // Smartphone rises in Beat 3, settles beside hero in Beat 4
    phoneGroup.visible = t >= 2.55;
    phoneGroup.scale.setScalar(Math.max(0.001, phoneInP * (isVertical ? 0.96 : 1.02)));
    phoneGroup.position.set(
      THREE.MathUtils.lerp(1.5, isVertical ? 0.2 : 1.45, phoneInP) - lockupP * (isVertical ? 0.2 : 0.0),
      THREE.MathUtils.lerp(-2.2, isVertical ? -0.15 : 0.1, phoneInP) + Math.sin(t * 2.4 + 0.5) * 0.06,
      THREE.MathUtils.lerp(0.9, isVertical ? 1.1 : 1.15, phoneInP) - lockupP * 0.25
    );
    phoneGroup.rotation.y =
      THREE.MathUtils.lerp(-0.9, -0.26, easeOutCubic(seg(t, 2.6, 3.5))) +
      Math.sin(t * 1.7) * 0.06;
    phoneGroup.rotation.x = THREE.MathUtils.lerp(0.18, -0.04, easeOutCubic(seg(t, 2.6, 3.5)));

    // Specular sweep light
    sweepLight.position.set(Math.sin(t * 1.65) * 5.2, 1.6 + Math.cos(t * 1.1) * 0.5, 4.2);

    // Instanced particle gentle swirl
    for (let i = 0; i < PARTICLE_COUNT; i++) {
      const p = pData[i];
      const ang = p.angle + t * p.speed;
      dummy.position.set(
        Math.cos(ang) * p.radius,
        p.y + Math.sin(t * 1.4 + i) * 0.18,
        Math.sin(ang) * p.radius - 0.6
      );
      dummy.rotation.set(t * 0.9 + i, t * 0.6, 0);
      dummy.scale.setScalar(p.scale * (0.4 + introP * 0.6));
      dummy.updateMatrix();
      particles.setMatrixAt(i, dummy.matrix);
    }
    particles.instanceMatrix.needsUpdate = true;

    // Choreographed camera trajectory
    const baseDist = isVertical ? 9.8 : 7.6;
    const camX =
      Math.sin(seg(t, 0, 1.3) * Math.PI) * -1.4 +
      Math.sin(seg(t, 1.3, 2.8) * Math.PI) * 1.2 +
      THREE.MathUtils.lerp(0, 0.95, seg(t, 2.8, 3.7)) * (1 - lockupP);
    const camY =
      THREE.MathUtils.lerp(1.4, 0.55, easeOutCubic(seg(t, 0, 1.4))) +
      Math.sin(seg(t, 1.4, 4.0) * Math.PI) * 0.35 -
      lockupP * 0.12;
    const camZ =
      THREE.MathUtils.lerp(baseDist + 2.8, baseDist, easeOutCubic(seg(t, 0, 1.2))) +
      THREE.MathUtils.lerp(0, 1.05, spreadP * (1 - phoneInP)) -
      THREE.MathUtils.lerp(0, 1.3, phoneInP * (1 - lockupP)) +
      lockupP * (isVertical ? 0.55 : 0.65);

    camera.position.set(camX, camY, camZ);
    camera.lookAt(
      THREE.MathUtils.lerp(0, isVertical ? 0.0 : 0.45, phoneInP * (1 - lockupP)),
      0.18,
      0
    );
  };

  return {
    scene,
    camera,
    applyTime,
    dispose: () => {
      for (const d of disposables) {
        d.dispose();
      }
    },
  };
}
