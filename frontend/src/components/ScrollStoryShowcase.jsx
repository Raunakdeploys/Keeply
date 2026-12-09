import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { ArrowDown, ArrowRight, Upload } from "lucide-react";

const _camPos = new THREE.Vector3();
const _camLook = new THREE.Vector3();

const CHAPTERS = [
  {
    id: "capture",
    step: "01",
    label: "Capture",
    kicker: "Instant capture",
    title: "Drop a receipt. Keeply reads every line.",
    body: "Upload a PDF invoice, snap a photo, or enter a purchase manually. Seller name, invoice number, price, and serial details are organized automatically.",
    howTo: "Click Save a receipt and attach any JPG, PNG, or PDF invoice.",
  },
  {
    id: "passes",
    step: "02",
    label: "Coverage",
    kicker: "Living ownership",
    title: "Paper receipts become structured warranty passes.",
    body: "No more digging through old email threads. Each item lives on a clean pass displaying coverage status, category, and total paid.",
    howTo: "Select any item in your archive below to inspect full purchase details.",
  },
  {
    id: "deadlines",
    step: "03",
    label: "Alerts",
    kicker: "Measured reminders",
    title: "Know 30, 7, and 2 days before coverage ends.",
    body: "Short return windows and manufacturer warranties are tracked quietly in the background, surfacing only what needs your attention next.",
    howTo: "Customize email and in-app lead days anytime in Settings.",
  },
  {
    id: "claims",
    step: "04",
    label: "Claims",
    kicker: "Claim ready",
    title: "Serial numbers, notes, and proof—ready in one tap.",
    body: "When an appliance needs service or exchange, every model number, warranty expiry date, and portable JSON backup is right where you expect it.",
    howTo: "Add service notes inside any record or export your complete archive.",
  },
];

function detectSoftwareGl() {
  if (typeof document === "undefined") return true;
  const gl = document.createElement("canvas").getContext("webgl2");
  if (!gl) return true;
  const ext = gl.getExtension("WEBGL_debug_renderer_info");
  const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
  const gpu = String(gl.getParameter(param) || "");
  gl.getExtension("WEBGL_lose_context")?.loseContext();
  return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
}

function createRoundedRectShape(width, height, radius) {
  const s = new THREE.Shape();
  const x = -width / 2;
  const y = -height / 2;
  s.moveTo(x + radius, y);
  s.lineTo(x + width - radius, y);
  s.quadraticCurveTo(x + width, y, x + width, y + radius);
  s.lineTo(x + width, y + height - radius);
  s.quadraticCurveTo(x + width, y + height, x + width - radius, y + height);
  s.lineTo(x + radius, y + height);
  s.quadraticCurveTo(x, y + height, x, y + height - radius);
  s.lineTo(x, y + radius);
  s.quadraticCurveTo(x, y, x + radius, y);
  return s;
}

function normalizePlanarUVs(geometry, width, height) {
  const posAttr = geometry.attributes.position;
  const uvs = new Float32Array(posAttr.count * 2);
  for (let i = 0; i < posAttr.count; i++) {
    uvs[i * 2] = (posAttr.getX(i) + width / 2) / width;
    uvs[i * 2 + 1] = (posAttr.getY(i) + height / 2) / height;
  }
  geometry.setAttribute("uv", new THREE.BufferAttribute(uvs, 2));
}

function createReceiptTexture(maxAniso, featuredTitle, featuredAmount) {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 720;
  const ctx = canvas.getContext("2d");

  ctx.fillStyle = "#f7f6f2";
  ctx.fillRect(0, 0, 512, 720);

  ctx.fillStyle = "#1d1d1f";
  ctx.font = "700 26px 'Plus Jakarta Sans Variable', 'Plus Jakarta Sans', sans-serif";
  ctx.fillText("CROMA RETAIL", 46, 78);

  ctx.fillStyle = "#6e6e73";
  ctx.font = "500 17px 'Plus Jakarta Sans Variable', 'Plus Jakarta Sans', sans-serif";
  ctx.fillText("Indiranagar · Bengaluru", 46, 110);
  ctx.fillText("INVOICE #CR-240918-4821", 46, 138);

  ctx.strokeStyle = "#d2d2d7";
  ctx.lineWidth = 2;
  ctx.setLineDash([7, 6]);
  ctx.beginPath();
  ctx.moveTo(46, 174);
  ctx.lineTo(466, 174);
  ctx.stroke();
  ctx.setLineDash([]);

  ctx.fillStyle = "#1d1d1f";
  ctx.font = "600 22px 'Plus Jakarta Sans Variable', 'Plus Jakarta Sans', sans-serif";
  ctx.fillText(featuredTitle.slice(0, 22), 46, 230);
  ctx.fillText(featuredAmount, 342, 230);

  ctx.fillStyle = "#6e6e73";
  ctx.font = "500 17px 'Plus Jakarta Sans Variable', 'Plus Jakarta Sans', sans-serif";
  ctx.fillText("Model QA55LS03 · SN-LS03-88412", 46, 268);
  ctx.fillText("12 Months Manufacturer Warranty", 46, 300);

  ctx.fillStyle = "rgba(0, 113, 227, 0.1)";
  ctx.fillRect(38, 200, 436, 44);
  ctx.fillRect(38, 276, 348, 34);

  ctx.strokeStyle = "#d2d2d7";
  ctx.setLineDash([7, 6]);
  ctx.beginPath();
  ctx.moveTo(46, 368);
  ctx.lineTo(466, 368);
  ctx.stroke();
  ctx.setLineDash([]);

  ctx.fillStyle = "#1d1d1f";
  ctx.font = "600 21px 'Plus Jakarta Sans Variable', 'Plus Jakarta Sans', sans-serif";
  ctx.fillText("TOTAL PAID", 46, 422);
  ctx.fillText(featuredAmount, 342, 422);

  // Subtle geometric barcode
  ctx.fillStyle = "#1d1d1f";
  let bx = 56;
  const bars = [4, 2, 6, 3, 2, 5, 4, 2, 7, 3, 2, 4, 6, 2, 3, 5, 2, 6, 4, 2, 5, 3, 4, 6];
  bars.forEach((w, i) => {
    if (i % 2 === 0) ctx.fillRect(bx, 505, w * 2.6, 88);
    bx += w * 3.8;
  });

  ctx.fillStyle = "#0071e3";
  ctx.font = "600 17px 'Plus Jakarta Sans Variable', 'Plus Jakarta Sans', sans-serif";
  ctx.fillText("PARSED BY KEEPLY", 46, 650);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  return tex;
}

function createPassTexture({ title, subtitle, statusLabel, accentHex, amount }, maxAniso) {
  const canvas = document.createElement("canvas");
  canvas.width = 640;
  canvas.height = 400;
  const ctx = canvas.getContext("2d");

  const grad = ctx.createLinearGradient(0, 0, 640, 400);
  grad.addColorStop(0, "#1c1e24");
  grad.addColorStop(1, "#111216");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 640, 400);

  ctx.strokeStyle = "rgba(255,255,255,0.14)";
  ctx.lineWidth = 2;
  ctx.strokeRect(18, 18, 604, 364);

  ctx.fillStyle = accentHex;
  ctx.fillRect(46, 52, 54, 5);

  ctx.fillStyle = accentHex;
  ctx.font = "600 18px 'Plus Jakarta Sans Variable', 'Plus Jakarta Sans', sans-serif";
  ctx.fillText(statusLabel, 46, 94);

  ctx.fillStyle = "#f5f5f7";
  ctx.font = "600 34px 'Plus Jakarta Sans Variable', 'Plus Jakarta Sans', sans-serif";
  ctx.fillText(title, 46, 154);

  ctx.fillStyle = "#98989f";
  ctx.font = "500 21px 'Plus Jakarta Sans Variable', 'Plus Jakarta Sans', sans-serif";
  ctx.fillText(subtitle, 46, 194);

  ctx.fillStyle = "rgba(255,255,255,0.08)";
  ctx.fillRect(46, 266, 548, 2);

  ctx.fillStyle = "#8e8e93";
  ctx.font = "500 17px 'Plus Jakarta Sans Variable', 'Plus Jakarta Sans', sans-serif";
  ctx.fillText("Verified Ownership Pass", 46, 328);

  ctx.fillStyle = "#f5f5f7";
  ctx.font = "600 25px 'Plus Jakarta Sans Variable', 'Plus Jakarta Sans', sans-serif";
  ctx.fillText(amount, 444, 328);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  return tex;
}

function createFloorGlowTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext("2d");
  const grad = ctx.createRadialGradient(128, 128, 14, 128, 128, 124);
  grad.addColorStop(0, "rgba(255, 255, 255, 0.08)");
  grad.addColorStop(0.5, "rgba(41, 151, 255, 0.06)");
  grad.addColorStop(1, "rgba(9, 9, 11, 0)");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export default function ScrollStoryShowcase({
  greetingDate,
  userName,
  primaryPurchase,
  attentionItem,
  onOpenReceipt,
  onOpenManual,
  onJumpToArchive,
}) {
  const storyContainerRef = useRef(null);
  const mountRef = useRef(null);
  const chapterRefs = useRef([]);
  const [activeBeat, setActiveBeat] = useState(0);
  const [contextLost, setContextLost] = useState(false);

  const animRef = useRef({
    targetProgress: 0,
    currentProgress: 0,
    mouseX: 0,
    mouseY: 0,
    requestRender: null,
  });

  const featuredTitle = primaryPurchase?.items?.[0]?.name || 'Samsung 55" Frame TV';
  const featuredSeller = primaryPurchase?.seller || "Croma · Indiranagar";
  const featuredAmount = primaryPurchase?.total?.amount_minor
    ? `₹${Math.round(primaryPurchase.total.amount_minor / 100).toLocaleString("en-IN")}`
    : "₹1,24,990";

  const selectChapter = (idx) => {
    setActiveBeat(idx);
    const ratio = idx / (CHAPTERS.length - 1);
    animRef.current.targetProgress = ratio;
    animRef.current.requestRender?.();

    // Smoothly scroll to that chapter on desktop/tablet
    const node = chapterRefs.current[idx];
    if (node && window.innerWidth >= 768) {
      node.scrollIntoView({ behavior: "smooth", block: "center" });
    }
  };

  // Continuous, spacious scroll progress across the 4 physical editorial chapters
  useEffect(() => {
    const updateFromScroll = () => {
      const container = storyContainerRef.current;
      if (!container || window.innerWidth < 768) return;
      const rect = container.getBoundingClientRect();
      const totalTravel = Math.max(1, rect.height - window.innerHeight * 0.7);
      const scrolled = -rect.top + window.innerHeight * 0.25;
      const raw = THREE.MathUtils.clamp(scrolled / totalTravel, 0, 1);

      animRef.current.targetProgress = raw;
      const nextBeat = Math.min(CHAPTERS.length - 1, Math.round(raw * (CHAPTERS.length - 1)));
      setActiveBeat((prev) => (prev === nextBeat ? prev : nextBeat));
      animRef.current.requestRender?.();
    };

    window.addEventListener("scroll", updateFromScroll, { passive: true });
    window.addEventListener("resize", updateFromScroll);
    updateFromScroll();
    return () => {
      window.removeEventListener("scroll", updateFromScroll);
      window.removeEventListener("resize", updateFromScroll);
    };
  }, []);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareGl();
    const prefersReducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;
    const disposables = [];
    const track = (obj) => {
      disposables.push(obj);
      return obj;
    };

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x09090b);
    scene.fog = new THREE.Fog(0x09090b, 9, 24);

    const width = Math.max(container.clientWidth, 300);
    const height = Math.max(container.clientHeight, 300);
    const camera = new THREE.PerspectiveCamera(34, width / height, 0.1, 45);

    // Serene, sweeping camera rail — smooth slow arcs, never jarring jumps
    const cameraCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.15, 0.35, 5.25), // Beat 0: Receipt scanning in calm studio view
      new THREE.Vector3(1.55, 0.45, 4.75), // Beat 1: Side-3/4 view of fanned warranty cards
      new THREE.Vector3(-0.75, 0.85, 4.35), // Beat 2: Architectural countdown arc focus
      new THREE.Vector3(0.0, 0.55, 5.35), // Beat 3: Balanced equilibrium claim flat-lay
    ]);
    const lookCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.0, 0.0, 0.0),
      new THREE.Vector3(0.1, -0.04, 0.0),
      new THREE.Vector3(0.0, 0.05, 0.0),
      new THREE.Vector3(0.0, 0.0, 0.0),
    ]);

    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: "high-performance",
      });
    } catch {
      setContextLost(true);
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    container.innerHTML = "";
    container.appendChild(renderer.domElement);

    const maxAniso = renderer.capabilities.getMaxAnisotropy();

    // Procedural Studio Environment Map
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = track(pmrem.fromScene(new RoomEnvironment(), 0.04).texture);
    scene.environment = envTex;
    pmrem.dispose();

    // Clean Three-Point Apple Hardware Lighting
    scene.add(new THREE.HemisphereLight(0xe0ecff, 0x18181b, 0.95));

    const keyLight = new THREE.DirectionalLight(0xfff8f0, 2.3);
    keyLight.position.set(4.0, 6.0, 4.5);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x93c5fd, 1.35);
    rimLight.position.set(-4.5, 2.5, -3.5);
    scene.add(rimLight);

    // Subtle radial ground reflection sheen
    const glowTex = track(createFloorGlowTexture());
    const glowGeo = track(new THREE.PlaneGeometry(7, 7));
    const glowMat = track(
      new THREE.MeshBasicMaterial({
        map: glowTex,
        transparent: true,
        depthWrite: false,
      })
    );
    const glowPlane = new THREE.Mesh(glowGeo, glowMat);
    glowPlane.rotation.x = -Math.PI / 2;
    glowPlane.position.y = -1.35;
    scene.add(glowPlane);

    const stageGroup = new THREE.Group();
    scene.add(stageGroup);

    // 1. Minimalist Thermal Receipt + Precision Optical Scan Prism
    const receiptGroup = new THREE.Group();
    stageGroup.add(receiptGroup);

    const receiptTex = track(createReceiptTexture(maxAniso, featuredTitle, featuredAmount));
    const receiptGeo = track(new THREE.BoxGeometry(1.32, 1.88, 0.02));
    const receiptEdgeMat = track(new THREE.MeshStandardMaterial({ color: 0xf7f6f2, roughness: 0.85 }));
    const receiptFaceMat = track(new THREE.MeshStandardMaterial({ map: receiptTex, roughness: 0.6 }));
    const receiptMesh = new THREE.Mesh(receiptGeo, [
      receiptEdgeMat,
      receiptEdgeMat,
      receiptEdgeMat,
      receiptEdgeMat,
      receiptFaceMat,
      receiptEdgeMat,
    ]);
    receiptMesh.castShadow = !isSoftwareGl;
    receiptGroup.add(receiptMesh);

    const scanBarGeo = track(new THREE.BoxGeometry(1.56, 0.022, 0.06));
    const scanBarMat = track(
      new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.85 })
    );
    const scanBar = new THREE.Mesh(scanBarGeo, scanBarMat);
    scanBar.position.z = 0.045;
    receiptGroup.add(scanBar);

    // 2. Three Minimalist Brushed Titanium Ownership Passes
    const cardsGroup = new THREE.Group();
    stageGroup.add(cardsGroup);

    const cardDefs = [
      {
        title: featuredTitle.slice(0, 22),
        subtitle: featuredSeller,
        statusLabel: "EXPIRING · 18 DAYS LEFT",
        accentHex: "#ff9f0a",
        amount: featuredAmount,
      },
      {
        title: 'MacBook Pro 14" M4',
        subtitle: "Apple Store · BKC",
        statusLabel: "COVERED · 284 DAYS LEFT",
        accentHex: "#30d158",
        amount: "₹1,69,900",
      },
      {
        title: "Sony WH-1000XM5",
        subtitle: "Amazon India",
        statusLabel: "RETURN WINDOW · 4 DAYS",
        accentHex: "#2997ff",
        amount: "₹29,990",
      },
    ];

    const cardShape = createRoundedRectShape(2.1, 1.32, 0.11);
    const cardGeo = track(
      new THREE.ExtrudeGeometry(cardShape, {
        depth: 0.04,
        bevelEnabled: true,
        bevelSegments: 3,
        steps: 1,
        bevelSize: 0.012,
        bevelThickness: 0.012,
      })
    );
    cardGeo.center();
    normalizePlanarUVs(cardGeo, 2.1, 1.32);

    const cardMeshes = cardDefs.map((def) => {
      const tex = track(createPassTexture(def, maxAniso));
      const frontMat = track(
        new THREE.MeshStandardMaterial({ map: tex, roughness: 0.36, metalness: 0.25 })
      );
      const sideMat = track(
        new THREE.MeshPhysicalMaterial({
          color: 0x3a3d46,
          metalness: 0.92,
          roughness: 0.22,
          emissive: new THREE.Color(def.accentHex),
          emissiveIntensity: 0.14,
        })
      );
      const mesh = new THREE.Mesh(cardGeo, [frontMat, sideMat]);
      mesh.castShadow = !isSoftwareGl;
      cardsGroup.add(mesh);
      return mesh;
    });

    // 3. Single Precision Machined Countdown Arc (Beat 2 highlight)
    const arcGroup = new THREE.Group();
    stageGroup.add(arcGroup);

    const arcGeo = track(new THREE.TorusGeometry(1.55, 0.02, 16, 80, Math.PI * 1.45));
    const arcMat = track(
      new THREE.MeshPhysicalMaterial({
        color: 0xff9f0a,
        emissive: 0xff9f0a,
        emissiveIntensity: 0.35,
        metalness: 0.88,
        roughness: 0.18,
      })
    );
    const arcMesh = new THREE.Mesh(arcGeo, arcMat);
    arcGroup.add(arcMesh);

    const markerGeo = track(new THREE.SphereGeometry(0.055, 20, 20));
    const markerMat = track(
      new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xff9f0a, emissiveIntensity: 0.6 })
    );
    const marker = new THREE.Mesh(markerGeo, markerMat);
    marker.position.set(1.55, 0, 0);
    arcGroup.add(marker);

    let frameId = 0;
    let renderBusy = false;
    let renderDirty = false;
    let lastTime = performance.now();

    function afterDraw(cb) {
      const gl = renderer.getContext();
      if (!gl || typeof gl.fenceSync !== "function") {
        frameId = window.setTimeout(cb, 80);
        return;
      }
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    function applyCinematicPose(p, now, delta) {
      // Generously overlapping bell weights so transitions NEVER pop or snap abruptly
      const b0 = 1 - THREE.MathUtils.smoothstep(p, 0.04, 0.38);
      const b1 = THREE.MathUtils.smoothstep(p, 0.14, 0.4) * (1 - THREE.MathUtils.smoothstep(p, 0.56, 0.84));
      const b2 = THREE.MathUtils.smoothstep(p, 0.46, 0.74) * (1 - THREE.MathUtils.smoothstep(p, 0.84, 1.0));
      const b3 = THREE.MathUtils.smoothstep(p, 0.7, 0.96);

      // Camera glides smoothly along spline
      cameraCurve.getPointAt(THREE.MathUtils.clamp(p, 0, 1), _camPos);
      lookCurve.getPointAt(THREE.MathUtils.clamp(p, 0, 1), _camLook);
      camera.position.lerp(_camPos, 1 - Math.exp(-5 * delta));
      camera.lookAt(_camLook);

      // Receipt presence (centerpiece in Beat 0, pairs calmly beside pass in Beat 3)
      const receiptVis = Math.max(b0, b3 * 0.92);
      receiptGroup.visible = receiptVis > 0.015;
      receiptGroup.position.x = 0.0 * b0 - 0.95 * b3 + (1 - receiptVis) * -1.8;
      receiptGroup.position.y = Math.sin(now * 0.001) * 0.025;
      receiptGroup.position.z = 0.25 * b0 + 0.05 * b3 - (1 - receiptVis) * 0.8;
      receiptGroup.rotation.y = -0.18 * b0 + 0.2 * b3;
      receiptGroup.rotation.x = -0.05;
      receiptGroup.scale.setScalar(0.85 + 0.15 * receiptVis);

      scanBar.visible = b0 > 0.22;
      scanBar.position.y = Math.sin(now * 0.0022) * 0.72;
      scanBarMat.opacity = b0 * 0.85;

      // Ownership Cards fan out gracefully in Beat 1, isolate primary in Beat 2, pair in Beat 3
      cardMeshes.forEach((card, i) => {
        const offset = i - 1; // -1, 0, 1
        const targetX =
          -0.3 * b0 +
          offset * 0.52 * b1 +
          (i === 0 ? 0.0 : offset * 0.9) * b2 +
          (i === 0 ? 0.88 : offset * 0.45) * b3;
        const targetY =
          -0.45 * b0 +
          -offset * 0.28 * b1 +
          (i === 0 ? 0.04 : -0.75) * b2 +
          (i === 0 ? 0.0 : -0.55) * b3;
        const targetZ =
          -0.75 * b0 +
          (0.35 - i * 0.38) * b1 +
          (i === 0 ? 0.45 : -0.95) * b2 +
          (i === 0 ? 0.15 : -0.85) * b3;

        card.position.set(targetX, targetY, targetZ);
        card.rotation.y = -0.22 * b1 + offset * 0.16 * b1 - 0.16 * b3;
        card.rotation.z = -offset * 0.08 * b1;
        card.rotation.x = 0.04 * b2;

        const scale =
          0.35 * b0 +
          0.95 * b1 +
          (i === 0 ? 1.0 : 0.45) * b2 +
          (i === 0 ? 0.92 : 0.45) * b3;
        card.scale.setScalar(Math.max(0.01, scale));
      });

      // Countdown Arc frames primary pass quietly in Beat 2
      const arcVis = Math.max(b2, b3 * 0.5);
      arcGroup.visible = arcVis > 0.02;
      arcGroup.position.set(0, 0.04, -0.25);
      arcGroup.rotation.z = p * Math.PI * 1.1;
      arcGroup.rotation.x = 0.28 * b2 + 0.45 * b3;
      arcGroup.scale.setScalar(0.65 + 0.35 * arcVis);
      arcMat.emissiveIntensity = 0.2 + 0.45 * b2;

      // Subtle pointer breathing parallax
      stageGroup.rotation.y = THREE.MathUtils.damp(stageGroup.rotation.y, animRef.current.mouseX * 0.1, 4, delta);
      stageGroup.rotation.x = THREE.MathUtils.damp(stageGroup.rotation.x, -animRef.current.mouseY * 0.06, 4, delta);
    }

    function requestRender() {
      if (renderBusy) {
        renderDirty = true;
        return;
      }
      renderBusy = true;
      frameId = requestAnimationFrame((now) => {
        renderDirty = false;
        const delta = Math.min((now - lastTime) / 1000, 0.08);
        lastTime = now;

        const target = animRef.current.targetProgress;
        // Weighted optical damping (3.6) prevents abrupt scroll jumps
        animRef.current.currentProgress = THREE.MathUtils.damp(
          animRef.current.currentProgress,
          target,
          3.6,
          delta
        );

        const diff = Math.abs(animRef.current.currentProgress - target);
        applyCinematicPose(animRef.current.currentProgress, now, delta);
        renderer.render(scene, camera);

        const scanActive = !prefersReducedMotion && animRef.current.currentProgress < 0.22;
        const done = () => {
          renderBusy = false;
          if (renderDirty || diff > 0.0012 || scanActive) {
            requestRender();
          }
        };

        if (isSoftwareGl) afterDraw(done);
        else done();
      });
    }

    animRef.current.requestRender = requestRender;

    const onPointerMove = (e) => {
      const rect = renderer.domElement.getBoundingClientRect();
      animRef.current.mouseX = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      animRef.current.mouseY = ((e.clientY - rect.top) / rect.height) * 2 - 1;
      requestRender();
    };
    window.addEventListener("pointermove", onPointerMove, { passive: true });

    const handleResize = () => {
      if (!container) return;
      const w = Math.max(container.clientWidth, 300);
      const h = Math.max(container.clientHeight, 300);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      requestRender();
    };
    window.addEventListener("resize", handleResize);

    const onLost = (e) => {
      e.preventDefault();
      setContextLost(true);
    };
    const onRestored = () => {
      setContextLost(false);
      requestRender();
    };
    renderer.domElement.addEventListener("webglcontextlost", onLost);
    renderer.domElement.addEventListener("webglcontextrestored", onRestored);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }
    requestRender();

    return () => {
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      window.removeEventListener("resize", handleResize);
      window.removeEventListener("pointermove", onPointerMove);
      renderer.domElement.removeEventListener("webglcontextlost", onLost);
      renderer.domElement.removeEventListener("webglcontextrestored", onRestored);
      disposables.forEach((d) => {
        if (typeof d.dispose === "function") d.dispose();
      });
      renderer.dispose();
    };
  }, [featuredTitle, featuredSeller, featuredAmount]);

  return (
    <div data-testid="scroll-story-showcase" className="bg-[#09090b] text-white">
      {/* 1. Spacious, Unclustered Apple Hero Banner */}
      <section className="mx-auto max-w-[1280px] px-6 pt-14 pb-12 sm:pt-20 sm:pb-16 lg:px-10">
        <div className="max-w-3xl">
          <p data-testid="today-label" className="text-xs font-medium text-[#8e8e93]">
            {greetingDate} · {userName ? `Welcome back, ${userName.split(" ")[0]}` : "Private ownership vault"}
          </p>
          <h1
            data-testid="dashboard-title"
            className="mt-4 bg-gradient-to-b from-white to-white/75 bg-clip-text text-[clamp(2.4rem,5.2vw,4.25rem)] leading-[1.04] font-semibold tracking-[-0.045em] text-transparent text-balance"
          >
            Everything you own. Nothing you forget.
          </h1>
          <p className="mt-5 max-w-xl text-base leading-relaxed text-[#a1a1a6] sm:text-lg">
            One quiet vault for purchase receipts, manufacturer warranties, and return cutoffs.
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-5">
            <button
              type="button"
              data-testid="dashboard-add-purchase-button"
              onClick={onOpenReceipt}
              className="inline-flex h-11 items-center gap-2 rounded-full bg-white px-6 text-sm font-medium text-[#1d1d1f] whitespace-nowrap transition-colors hover:bg-[#f5f5f7] cursor-pointer"
            >
              <Upload size={15} />
              Save a receipt
            </button>
            <button
              type="button"
              onClick={onOpenManual}
              className="inline-flex items-center gap-1.5 text-sm font-medium text-[#2997ff] hover:text-[#66b3ff] cursor-pointer whitespace-nowrap"
            >
              Add manually
              <ArrowRight size={14} />
            </button>
            <button
              type="button"
              onClick={onJumpToArchive}
              className="inline-flex items-center gap-1.5 text-sm font-medium text-[#8e8e93] hover:text-white cursor-pointer whitespace-nowrap"
            >
              Jump to archive
              <ArrowDown size={14} />
            </button>
          </div>

          {attentionItem ? (
            <p className="mt-8 text-xs text-[#8e8e93]">
              Next expiring:{" "}
              <span className="font-medium text-white">{attentionItem.name}</span>{" "}
              <span className="text-[#ff9f0a] tabular-nums">({attentionItem.days_left} days left)</span>
            </p>
          ) : null}
        </div>
      </section>

      {/* 2. Spacious 2-Column Editorial Scroll Walkthrough (Single Canvas Mount, Zero DOM Reparenting) */}
      <section
        ref={storyContainerRef}
        className="mx-auto max-w-[1280px] border-t border-white/[0.08] px-6 py-12 lg:px-10 lg:py-20"
      >
        <div className="grid grid-cols-1 gap-10 md:grid-cols-12 md:items-start md:gap-12">
          {/* 3D Cinema Stage: First on Mobile (non-sticky), Sticky Right Column on Desktop/Tablet */}
          <div className="order-1 md:sticky md:top-20 md:order-2 md:col-span-7">
            <div className="relative h-[300px] w-full overflow-hidden rounded-3xl bg-[#09090b] ring-1 ring-white/[0.08] md:h-[74vh] md:min-h-[480px] md:max-h-[720px]">
              {contextLost ? (
                <div className="flex h-full items-center justify-center p-8 text-center text-sm text-[#8e8e93]">
                  Interactive 3D view paused while WebGL recovers.
                </div>
              ) : (
                <div ref={mountRef} className="h-full w-full" />
              )}

              {/* Subtle bottom step bar (solid dark, no backdrop-filter over WebGL) */}
              <div className="absolute bottom-4 left-1/2 z-10 hidden -translate-x-1/2 items-center gap-1 rounded-full border border-white/10 bg-[#141418] p-1 md:flex">
                {CHAPTERS.map((chap, idx) => (
                  <button
                    key={chap.id}
                    type="button"
                    onClick={() => selectChapter(idx)}
                    className={`rounded-full px-3.5 py-1.5 text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                      activeBeat === idx ? "bg-white text-[#1d1d1f]" : "text-[#a1a1a6] hover:text-white"
                    }`}
                  >
                    {chap.step} · {chap.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Clean Mobile Step Selector right below 3D viewport */}
            <div className="mt-4 grid grid-cols-4 gap-1.5 rounded-2xl bg-white/[0.06] p-1 md:hidden">
              {CHAPTERS.map((chap, idx) => (
                <button
                  key={chap.id}
                  type="button"
                  onClick={() => selectChapter(idx)}
                  className={`rounded-xl py-2 text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                    activeBeat === idx ? "bg-white text-[#1d1d1f]" : "text-[#a1a1a6]"
                  }`}
                >
                  {chap.label}
                </button>
              ))}
            </div>
          </div>

          {/* Editorial Chapters: Stacked cleanly on Mobile, Generously Spaced Scroll Beats on Desktop */}
          <div className="order-2 space-y-8 md:order-1 md:col-span-5 md:space-y-4">
            {CHAPTERS.map((chap, idx) => {
              const isActive = activeBeat === idx;
              return (
                <article
                  key={chap.id}
                  ref={(el) => {
                    chapterRefs.current[idx] = el;
                  }}
                  onClick={() => selectChapter(idx)}
                  className={`cursor-pointer rounded-2xl border border-white/[0.06] bg-white/[0.02] p-6 transition-opacity duration-500 md:flex md:min-h-[70vh] md:flex-col md:justify-center md:rounded-none md:border-0 md:bg-transparent md:p-0 md:py-16 ${
                    isActive ? "opacity-100" : "opacity-80 md:opacity-30 hover:opacity-90"
                  }`}
                >
                  <p className="text-xs font-medium text-[#2997ff]">
                    {chap.step}. {chap.kicker}
                  </p>
                  <h2 className="mt-3 text-xl leading-[1.16] font-semibold tracking-[-0.03em] text-white sm:text-3xl text-balance">
                    {chap.title}
                  </h2>
                  <p className="mt-3.5 text-sm leading-relaxed text-[#a1a1a6] sm:text-[15px]">{chap.body}</p>
                  <p className="mt-4 border-t border-white/10 pt-3.5 text-xs leading-relaxed text-[#d1d1d6]">
                    How to use: {chap.howTo}
                  </p>
                </article>
              );
            })}
          </div>
        </div>
      </section>
    </div>
  );
}
