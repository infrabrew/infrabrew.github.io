import * as THREE from "three";

const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const isMobile = window.innerWidth < 768;
if (reducedMotion) document.body.classList.add("no-motion");

/* ================= 3D SCENE — knowledge constellation ================= */
const canvas = document.getElementById("scene");
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "high-performance" });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
renderer.setSize(window.innerWidth, window.innerHeight);

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(55, window.innerWidth / window.innerHeight, 0.1, 100);
camera.position.set(0, 0, 6.5);

const keyLight = new THREE.PointLight(0xf59e0b, 60, 40);
keyLight.position.set(4, 3, 5);
scene.add(keyLight);
scene.add(new THREE.AmbientLight(0xffffff, 0.35));

const world = new THREE.Group();
scene.add(world);

// Core: the article — wireframe icosahedron with an inner solid shell
const coreGeo = new THREE.IcosahedronGeometry(1.15, 1);
const coreWire = new THREE.LineSegments(
  new THREE.WireframeGeometry(coreGeo),
  new THREE.LineBasicMaterial({ color: 0xf59e0b, transparent: true, opacity: 0.85 })
);
const coreSolid = new THREE.Mesh(
  coreGeo,
  new THREE.MeshStandardMaterial({ color: 0x1a1a20, metalness: 0.85, roughness: 0.25, transparent: true, opacity: 0.92 })
);
world.add(coreWire, coreSolid);

// Orbit ring: the structure rails
const ring = new THREE.Mesh(
  new THREE.TorusGeometry(2.15, 0.008, 8, 128),
  new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.35 })
);
ring.rotation.x = Math.PI / 2.35;
world.add(ring);

// Particles: facts & links
const COUNT = isMobile ? 550 : 900;
const positions = new Float32Array(COUNT * 3);
for (let i = 0; i < COUNT; i++) {
  const r = 2.6 + Math.random() * 3.4;
  const theta = Math.random() * Math.PI * 2;
  const phi = Math.acos(2 * Math.random() - 1);
  positions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
  positions[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta) * 0.72;
  positions[i * 3 + 2] = r * Math.cos(phi);
}
const particleGeo = new THREE.BufferGeometry();
particleGeo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
const particles = new THREE.Points(particleGeo, new THREE.PointsMaterial({
  color: 0xf5f5f7, size: 0.035, transparent: true, opacity: 0.75, sizeAttenuation: true,
}));
world.add(particles);

// Chapter-driven targets: [coreScale, particleSpread, ringTilt, lightColor, cameraZ]
const CHAPTER_STATES = [
  { core: 1.0, spread: 1.0, tilt: Math.PI / 2.35, light: new THREE.Color(0xf59e0b), camZ: 6.5 },
  { core: 1.12, spread: 1.18, tilt: Math.PI / 2.0, light: new THREE.Color(0xfbbf24), camZ: 5.9 },
  { core: 0.95, spread: 1.32, tilt: Math.PI / 2.8, light: new THREE.Color(0xfde68a), camZ: 5.4 },
  { core: 1.08, spread: 1.45, tilt: Math.PI / 2.15, light: new THREE.Color(0xf59e0b), camZ: 5.0 },
  { core: 1.0, spread: 1.6, tilt: Math.PI / 2.5, light: new THREE.Color(0xfcd34d), camZ: 5.4 },
  { core: 1.3, spread: 1.85, tilt: Math.PI / 2.35, light: new THREE.Color(0xf59e0b), camZ: 3.4 },
];
const current = { core: 1, spread: 1, tilt: Math.PI / 2.35, camZ: 6.5 };
const lightColor = new THREE.Color(0xf59e0b);

let docMax = 0;
function measureDoc() { docMax = document.documentElement.scrollHeight - window.innerHeight; }
measureDoc();
function scrollProgress() {
  return docMax > 0 ? Math.min(1, Math.max(0, window.scrollY / docMax)) : 0;
}
function targetFor(p) {
  const x = p * (CHAPTER_STATES.length - 1);
  const i = Math.min(CHAPTER_STATES.length - 2, Math.floor(x));
  const t = x - i;
  const a = CHAPTER_STATES[i], b = CHAPTER_STATES[i + 1];
  return {
    core: a.core + (b.core - a.core) * t,
    spread: a.spread + (b.spread - a.spread) * t,
    tilt: a.tilt + (b.tilt - a.tilt) * t,
    camZ: a.camZ + (b.camZ - a.camZ) * t,
    light: a.light.clone().lerp(b.light, t),
  };
}

let pointerX = 0, pointerY = 0, dragX = 0, dragY = 0, dragging = false, lastPX = 0, lastPY = 0;
window.addEventListener("pointermove", (e) => {
  pointerX = (e.clientX / window.innerWidth - 0.5) * 2;
  pointerY = (e.clientY / window.innerHeight - 0.5) * 2;
  if (dragging) {
    dragX += (e.clientX - lastPX) * 0.004;
    dragY += (e.clientY - lastPY) * 0.004;
    lastPX = e.clientX; lastPY = e.clientY;
  }
});
window.addEventListener("pointerdown", (e) => {
  if (e.target.closest("button, input, select, a, [data-interactive]")) return;
  dragging = true; lastPX = e.clientX; lastPY = e.clientY;
});
window.addEventListener("pointerup", () => { dragging = false; });

const clock = new THREE.Clock();
let blasting = false;
function animate() {
  requestAnimationFrame(animate);
  const t = clock.getElapsedTime();
  const target = reducedMotion ? CHAPTER_STATES[0] : targetFor(scrollProgress());
  if (blasting) { target.camZ = 11; target.spread = 2.4; }
  const k = reducedMotion ? 1 : 0.045;
  current.core += (target.core - current.core) * k;
  current.spread += (target.spread - current.spread) * k;
  current.tilt += (target.tilt - current.tilt) * k;
  current.camZ += (target.camZ - current.camZ) * k;
  lightColor.lerp(target.light, k);
  keyLight.color.copy(lightColor);

  const spin = reducedMotion ? 0 : 0.0016;
  coreWire.rotation.y += spin; coreSolid.rotation.y += spin * 0.7;
  coreWire.rotation.x = Math.sin(t * 0.25) * 0.12;
  coreWire.scale.setScalar(current.core);
  coreSolid.scale.setScalar(current.core * 0.96);
  particles.scale.setScalar(current.spread);
  particles.rotation.y += 0.0006;
  ring.rotation.x = current.tilt;
  ring.rotation.z += 0.0012;

  world.position.x += ((pointerX * 0.45) - world.position.x) * 0.04;
  world.position.y += ((-pointerY * 0.35) - world.position.y) * 0.04;
  world.rotation.y += ((dragX - world.rotation.y) * 0.05);
  world.rotation.x += ((dragY * 0.5 - world.rotation.x) * 0.05);
  camera.position.z = current.camZ;
  camera.lookAt(0, 0, 0);
  renderer.render(scene, camera);
}
animate();

window.addEventListener("resize", () => {
  measureDoc();
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
});

/* ================= SMOOTH SCROLL + CHAPTER REVEALS ================= */
const railButtons = [...document.querySelectorAll(".rail button")];
const chapterIds = railButtons.map((b) => b.dataset.goto);
function setActiveRail(id) {
  railButtons.forEach((b) => b.classList.toggle("active", b.dataset.goto === id));
}
const observer = new IntersectionObserver(
  (entries) => entries.forEach((e) => { if (e.isIntersecting) setActiveRail(e.target.id); }),
  { rootMargin: "-45% 0px -45% 0px" }
);
chapterIds.forEach((id) => { const el = document.getElementById(id); if (el) observer.observe(el); });

let lenis = null;
if (!reducedMotion && window.gsap && window.ScrollTrigger && window.Lenis) {
  gsap.registerPlugin(ScrollTrigger);
  ScrollTrigger.config({ ignoreMobileResize: true });
  lenis = new Lenis({ lerp: 0.09, wheelMultiplier: 1 });
  lenis.on("scroll", ScrollTrigger.update);
  gsap.ticker.add((time) => lenis.raf(time * 1000));
  gsap.ticker.lagSmoothing(0);

  gsap.utils.toArray(".reveal").forEach((el) => {
    gsap.fromTo(el, { opacity: 0, y: 28 }, {
      opacity: 1, y: 0, duration: 0.9, ease: "power3.out",
      scrollTrigger: { trigger: el, start: "top 86%" },
    });
  });
  // Pin chapters only on desktop — on mobile the stacked copy + widget is
  // taller than the viewport, so pinning hides the widget below the fold.
  const mm = gsap.matchMedia();
  mm.add("(min-width: 1024px)", () => {
    gsap.utils.toArray(".chapter").forEach((el) => {
      gsap.to(el, {
        scrollTrigger: {
          trigger: el, start: "top top", end: "+=60%",
          pin: true, pinSpacing: true, anticipatePin: 1,
        },
      });
    });
  });
  gsap.fromTo(".hero h1", { opacity: 0, scale: 0.96 }, { opacity: 1, scale: 1, duration: 1.2, ease: "power3.out" });
} else {
  document.querySelectorAll(".reveal").forEach((el) => { el.style.opacity = 1; el.style.transform = "none"; });
}
railButtons.forEach((b) => b.addEventListener("click", () => {
  const el = document.getElementById(b.dataset.goto);
  if (!el) return;
  if (lenis) lenis.scrollTo(el, { offset: 0, duration: 1.4 });
  else el.scrollIntoView({ behavior: reducedMotion ? "auto" : "smooth" });
}));

/* ================= LAUNCH — ROCKET BLAST-OFF ================= */
let blastStartedAt = 0;
let blastParticleTimer = 0;
function launch() {
  if (blastStartedAt) return;
  blastStartedAt = Date.now();
  if (reducedMotion || !window.gsap) {
    window.location.href = "/wikipedia-reader/app.html";
    return;
  }
  const blast = document.getElementById("blast");
  const rocket = document.getElementById("rocket");
  const flame = rocket.querySelector(".flame");
  const label = blast.querySelector(".blast-label");
  const flash = blast.querySelector(".blast-flash");
  blast.classList.add("active");
  blasting = true;
  lenis?.stop();
  document.body.classList.add("shake");

  // Speed lines rushing past
  const lineTweens = [];
  for (let i = 0; i < (isMobile ? 8 : 16); i++) {
    const line = document.createElement("div");
    line.className = "speed-line";
    line.style.left = Math.random() * 100 + "%";
    line.style.height = 70 + Math.random() * 110 + "px";
    blast.appendChild(line);
    lineTweens.push(gsap.fromTo(line, { top: "-30%" }, {
      top: "115%", duration: 0.35 + Math.random() * 0.3, ease: "power2.in", repeat: -1, delay: Math.random() * 0.4,
    }));
  }

  // Exhaust particles spawned from the rocket's tail while it climbs
  blastParticleTimer = setInterval(() => {
    const r = rocket.getBoundingClientRect();
    if (r.bottom < -40) return;
    for (let i = 0; i < 3; i++) {
      const p = document.createElement("div");
      p.className = "exhaust";
      const size = 6 + Math.random() * 12;
      p.style.width = p.style.height = size + "px";
      p.style.left = r.left + r.width / 2 - size / 2 + (Math.random() - 0.5) * 30 + "px";
      p.style.top = r.bottom - 14 + "px";
      blast.appendChild(p);
      gsap.to(p, {
        y: 130 + Math.random() * 110, x: (Math.random() - 0.5) * 60,
        scale: 0.2, opacity: 0, duration: 0.5 + Math.random() * 0.35, ease: "power1.out",
        onComplete: () => p.remove(),
      });
    }
  }, 30);

  gsap.timeline({
    onComplete: () => {
      clearInterval(blastParticleTimer);
      lineTweens.forEach((t) => t.kill());
      window.location.href = "/wikipedia-reader/app.html";
    },
  })
    .to(label, { opacity: 1, y: 0, duration: 0.3, ease: "power2.out" }, 0)
    .call(() => flame.classList.add("ignited"), null, 0.15)
    .to(rocket, { y: -window.innerHeight * 0.55, duration: 0.55, ease: "power2.in" }, 0.15)
    .to(rocket, { y: -window.innerHeight * 1.6, duration: 0.85, ease: "power4.in" }, 0.7)
    .to(label, { opacity: 0, duration: 0.3 }, 0.9)
    .to(flash, { opacity: 1, duration: 0.28, ease: "power2.in" }, 1.45);
}
document.querySelectorAll("[data-launch]").forEach((b) => b.addEventListener("click", launch));

/* BFCache restore: hitting Back from /app restores this page frozen mid-flash.
   Clear every blast artifact so the landing comes back clean. */
function resetBlast() {
  const blast = document.getElementById("blast");
  if (!blast) return;
  clearInterval(blastParticleTimer);
  blast.classList.remove("active");
  document.body.classList.remove("shake");
  const rocket = document.getElementById("rocket");
  const flash = blast.querySelector(".blast-flash");
  const label = blast.querySelector(".blast-label");
  if (window.gsap) {
    if (rocket) gsap.killTweensOf(rocket), gsap.set(rocket, { clearProps: "all" });
    if (flash) gsap.killTweensOf(flash), gsap.set(flash, { clearProps: "all" });
    if (label) gsap.killTweensOf(label), gsap.set(label, { clearProps: "all" });
  }
  rocket?.querySelector(".flame")?.classList.remove("ignited");
  blast.querySelectorAll(".exhaust, .speed-line").forEach((el) => el.remove());
  blasting = false;
  blastStartedAt = 0;
  lenis?.start();
  }
window.addEventListener("pageshow", (e) => { if (e.persisted) resetBlast(); });

/* ================= CHAPTER 1 — SEARCH EXPLAINER ================= */
const ARTICLES = [
  { title: "Albert Einstein", desc: "German-born theoretical physicist, developer of relativity", hue: "#7c3aed" },
  { title: "Photosynthesis", desc: "Process by which plants convert light into chemical energy", hue: "#059669" },
  { title: "The Moon", desc: "Earth's only natural satellite, 384,400 km away", hue: "#64748b" },
  { title: "Internet", desc: "Global system of interconnected computer networks", hue: "#2563eb" },
  { title: "Quantum mechanics", desc: "The theory of physical processes at the subatomic scale", hue: "#db2777" },
  { title: "Thailand", desc: "Southeast Asian country known for beaches and temples", hue: "#d97706" },
  { title: "Black hole", desc: "Region of spacetime where gravity prevents escape", hue: "#111827" },
  { title: "World War II", desc: "Global war from 1939 to 1945, involving most nations", hue: "#78716c" },
];
const searchInput = document.getElementById("searchInput");
const suggestionsEl = document.getElementById("suggestions");
const searchResult = document.getElementById("searchResult");
let activeIdx = -1;

function renderSuggestions(q) {
  const query = q.trim().toLowerCase();
  const matches = ARTICLES.filter((a) => !query || a.title.toLowerCase().includes(query) || a.desc.toLowerCase().includes(query)).slice(0, 5);
  activeIdx = -1;
  suggestionsEl.innerHTML = matches.length
    ? matches.map((a, i) => `
      <button class="suggestion" data-i="${i}" role="option">
        <span class="thumb" style="background:${a.hue}">${a.title[0]}</span>
        <span class="meta"><b>${a.title}</b><span>${a.desc}</span></span>
      </button>`).join("")
    : `<p style="padding:12px;font-size:14px;color:var(--muted)">No matches — try “Moon” or “Quantum”.</p>`;
  suggestionsEl.querySelectorAll(".suggestion").forEach((btn) => {
    btn.addEventListener("click", () => openResult(ARTICLES.find((a) => a.title === btn.querySelector("b").textContent)));
  });
}
function openResult(article) {
  if (!article) return;
  searchResult.innerHTML = `<b>${article.title}</b><p>${article.desc}. In the real app, this opens the full live article — infobox, contents rail, citations and all.</p>`;
  searchResult.classList.add("show");
}
searchInput.addEventListener("input", () => renderSuggestions(searchInput.value));
searchInput.addEventListener("keydown", (e) => {
  const items = suggestionsEl.querySelectorAll(".suggestion");
  if (e.key === "ArrowDown" || e.key === "ArrowUp") {
    e.preventDefault();
    activeIdx = e.key === "ArrowDown" ? Math.min(activeIdx + 1, items.length - 1) : Math.max(activeIdx - 1, 0);
    items.forEach((el, i) => el.classList.toggle("active", i === activeIdx));
  }
  if (e.key === "Enter" && activeIdx >= 0 && items[activeIdx]) {
    openResult(ARTICLES.find((a) => a.title === items[activeIdx].querySelector("b").textContent));
  }
});
renderSuggestions("");

/* ================= CHAPTER 2 — READING EXPLAINER ================= */
const readerPreview = document.getElementById("readerPreview");
const readerTitle = document.getElementById("readerTitle");
const readerText = document.getElementById("readerText");
const fontRange = document.getElementById("fontRange");
const progressBar = document.getElementById("progressBar");
const READING_SAMPLES = {
  en: ["Photosynthesis", "Photosynthesis is a biological process used by plants and other organisms to convert light energy into chemical energy that can later be used for growth and reproduction. In most cases, oxygen is released as a waste product."],
  es: ["Fotosíntesis", "La fotosíntesis es un proceso biológico mediante el cual las plantas y otros organismos convierten la energía luminosa en energía química que luego se utiliza para el crecimiento y la reproducción. En la mayoría de los casos, se libera oxígeno como producto de desecho."],
  fr: ["Photosynthèse", "La photosynthèse est un processus biologique par lequel les plantes et d'autres organismes convertissent l'énergie lumineuse en énergie chimique utilisable pour la croissance et la reproduction. Dans la plupart des cas, l'oxygène est libéré comme produit résiduel."],
  de: ["Photosynthese", "Die Photosynthese ist ein biologischer Prozess, bei dem Pflanzen und andere Organismen Lichtenergie in chemische Energie umwandeln, die später für Wachstum und Fortpflanzung genutzt werden kann. In den meisten Fällen wird Sauerstoff als Abfallprodukt freigesetzt."],
};
document.querySelectorAll(".theme-seg button").forEach((btn) => {
  btn.addEventListener("click", () => {
    document.querySelectorAll(".theme-seg button").forEach((b) => b.classList.remove("on"));
    btn.classList.add("on");
    readerPreview.classList.remove("dark", "sepia");
    if (btn.dataset.theme !== "light") readerPreview.classList.add(btn.dataset.theme);
  });
});
fontRange.addEventListener("input", () => {
  readerPreview.style.fontSize = fontRange.value + "px";
  progressBar.style.width = Math.round(((fontRange.value - 14) / 8) * 100) + "%";
});
document.getElementById("langSelect").addEventListener("change", (e) => {
  const [t, body] = READING_SAMPLES[e.target.value];
  readerTitle.textContent = t;
  readerText.textContent = body;
});

/* ================= CHAPTER 3 — RAILS EXPLAINER ================= */
const SECTIONS = [
  { id: "geo", name: "Geography", text: "Thailand is located in Southeast Asia, bordered by Myanmar, Laos, Cambodia, and Malaysia. The country spans the Malay Peninsula and the Indochinese mainland, with the Gulf of Thailand to the southwest and the Andaman Sea to the west." },
  { id: "hist", name: "History", text: "The Kingdom of Thailand, historically known as Siam, has a history stretching back over a thousand years. Unlike its neighbours, it was never colonized, a distinction shaped by skilled diplomacy and internal reform." },
  { id: "econ", name: "Economy", text: "Thailand has one of the largest economies in Southeast Asia, driven by manufacturing, tourism, agriculture, and automotive exports. Bangkok is the financial and cultural centre of the country." },
  { id: "cult", name: "Culture", text: "Thai culture blends Theravada Buddhism with centuries of regional influence. Festivals such as Songkran (the water festival) and Loy Krathong draw visitors from around the world each year." },
];
const miniToc = document.getElementById("miniToc");
const miniBody = document.getElementById("miniBody");
miniToc.innerHTML = SECTIONS.map((s) => `<button data-sec="${s.id}">${s.name}</button>`).join("");
miniBody.innerHTML = SECTIONS.map((s) => `<h5 id="sec-${s.id}">${s.name}</h5><p>${s.text}</p>`).join("");
function setActiveSection(id) {
  miniToc.querySelectorAll("button").forEach((b) => b.classList.toggle("on", b.dataset.sec === id));
}
miniToc.addEventListener("click", (e) => {
  const btn = e.target.closest("button");
  if (!btn) return;
  // Scroll only the mini-body panel — scrollIntoView would also drag the
  // whole page (and fight the pinned chapter) up/down.
  const target = document.getElementById("sec-" + btn.dataset.sec);
  if (target) miniBody.scrollTo({ top: target.offsetTop - 12, behavior: reducedMotion ? "auto" : "smooth" });
  setActiveSection(btn.dataset.sec);
});
new IntersectionObserver(
  (entries) => entries.forEach((e) => { if (e.isIntersecting) setActiveSection(e.target.id.replace("sec-", "")); }),
  { root: miniBody, rootMargin: "-30% 0px -60% 0px" }
).observe(miniBody.firstElementChild);
SECTIONS.slice(1).forEach((s) => {
  new IntersectionObserver(
    (entries) => entries.forEach((e) => { if (e.isIntersecting) setActiveSection(s.id); }),
    { root: miniBody, rootMargin: "-30% 0px -60% 0px" }
  ).observe(document.getElementById("sec-" + s.id));
});
setActiveSection("geo");

/* ================= CHAPTER 4 — PREVIEW / CITATION EXPLAINER ================= */
const relLink = document.getElementById("relLink");
const hoverCard = document.getElementById("hoverCard");
const citePop = document.getElementById("citePop");
function placeCard(card, anchor) {
  if (window.innerWidth <= 560) return;
  const wrap = document.getElementById("sampleText").getBoundingClientRect();
  const r = anchor.getBoundingClientRect();
  card.style.left = Math.max(0, Math.min(r.left - wrap.left - 60, wrap.width - 280)) + "px";
  card.style.top = (r.bottom - wrap.top + 8) + "px";
}
relLink.addEventListener("mouseenter", () => { placeCard(hoverCard, relLink); hoverCard.classList.add("show"); });
relLink.addEventListener("focus", () => { placeCard(hoverCard, relLink); hoverCard.classList.add("show"); });
relLink.addEventListener("mouseleave", () => hoverCard.classList.remove("show"));
relLink.addEventListener("blur", () => hoverCard.classList.remove("show"));
const CITATIONS = {
  1: { src: "Source 1 · Encyclopaedia", text: "Einstein published his special theory of relativity in 1905, presenting the famous equation E = mc² and redefining space and time." },
  2: { src: "Source 2 · Biography", text: "Einstein campaigned publicly against nuclear weapons and supported civil rights causes throughout his later life in Princeton, New Jersey." },
};
document.querySelectorAll("sup.cite").forEach((sup) => {
  sup.addEventListener("click", () => {
    const c = CITATIONS[sup.dataset.cite];
    citePop.innerHTML = `<p class="src">${c.src}</p><p>${c.text}</p>`;
    placeCard(citePop, sup);
    citePop.classList.add("show");
  });
});
document.addEventListener("click", (e) => {
  if (!e.target.closest("sup.cite") && !e.target.closest("#citePop")) citePop.classList.remove("show");
});

/* ================= CHAPTER 5 — SAVED EXPLAINER ================= */
const SAVE_ARTICLES = [
  { title: "Albert Einstein", meta: "Physics · 3 min read", hue: "#7c3aed" },
  { title: "The Moon", meta: "Astronomy · 4 min read", hue: "#64748b" },
  { title: "Quantum mechanics", meta: "Physics · 6 min read", hue: "#db2777" },
  { title: "Photosynthesis", meta: "Biology · 2 min read", hue: "#059669" },
];
const saveList = document.getElementById("saveList");
const savedChips = document.getElementById("savedChips");
const savedCount = document.getElementById("savedCount");
const saved = new Set();
saveList.innerHTML = SAVE_ARTICLES.map((a) => `
  <div class="save-row">
    <span class="tile" style="background:${a.hue}">${a.title[0]}</span>
    <span class="t"><b>${a.title}</b><span>${a.meta}</span></span>
    <button class="bm" data-title="${a.title}" aria-label="Bookmark ${a.title}" aria-pressed="false">🔖</button>
  </div>`).join("");
saveList.addEventListener("click", (e) => {
  const btn = e.target.closest(".bm");
  if (!btn) return;
  const title = btn.dataset.title;
  if (saved.has(title)) {
    saved.delete(title);
    btn.classList.remove("on"); btn.setAttribute("aria-pressed", "false");
  } else {
    saved.add(title);
    btn.classList.add("on"); btn.setAttribute("aria-pressed", "true");
  }
  savedCount.textContent = saved.size;
  savedChips.innerHTML = saved.size
    ? [...saved].map((t) => `<span class="chip">${t}</span>`).join("")
    : `<span class="empty">Nothing saved yet — bookmark an article above.</span>`;
});
