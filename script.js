import * as THREE from "three";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";

const gsap = window.gsap;
const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const isMobile = window.matchMedia("(max-width: 900px)").matches;
const lowPowerDefault = isMobile || (navigator.hardwareConcurrency || 8) <= 4;
const qaMode = new URLSearchParams(window.location.search).has("qa");

const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => [...document.querySelectorAll(selector)];

const els = {
  canvas: $("#world"),
  trailCanvas: $("#trailCanvas"),
  intro: $("#intro"),
  begin: $("#beginExperience"),
  hud: $("#hud"),
  nav: $("#worldNav"),
  panel: $("#scenePanel"),
  currentChamber: $("#currentChamber"),
  houseName: $("#houseName"),
  houseSigil: $("#houseSigil"),
  levelLabel: $("#levelLabel"),
  xpFill: $("#xpFill"),
  xpLabel: $("#xpLabel"),
  mapButton: $("#mapButton"),
  voiceButton: $("#voiceButton"),
  audioButton: $("#audioButton"),
  qualityButton: $("#qualityButton"),
  guide: $("#guide"),
  guidePanel: $("#guidePanel"),
  guideToggle: $("#guideToggle"),
  guideMessage: $("#guideMessage"),
  guideForm: $("#guideForm"),
  guideInput: $("#guideInput"),
  sortingContent: $("#sortingContent"),
  characterGrid: $("#characterGrid"),
  spellButtons: $("#spellButtons"),
  spellCanvas: $("#spellCanvas"),
  ingredientShelf: $("#ingredientShelf"),
  cauldronDrop: $("#cauldronDrop"),
  brewPotion: $("#brewPotion"),
  clearPotion: $("#clearPotion"),
  potionResult: $("#potionResult"),
  artifactList: $("#artifactList"),
  secretList: $("#secretList"),
  characterModal: $("#characterModal"),
  characterName: $("#characterName"),
  characterHouse: $("#characterHouse"),
  characterLore: $("#characterLore"),
  characterTraits: $("#characterTraits"),
  projectModal: $("#projectModal"),
  projectType: $("#projectType"),
  projectTitle: $("#projectTitle"),
  projectDescription: $("#projectDescription"),
  projectStack: $("#projectStack"),
  projectDemo: $("#projectDemo"),
  projectGithub: $("#projectGithub"),
  mapOverlay: $("#mapOverlay"),
  closeMap: $("#closeMap"),
  toast: $("#achievementToast"),
  stormFlash: $("#stormFlash"),
  portal: $("#portal"),
  cursor: $("#wandCursor"),
};

const houses = {
  gryffindor: {
    name: "Gryffindor",
    sigil: "G",
    className: "house-gryffindor",
    colors: [0xae1f2a, 0xd6a330],
  },
  slytherin: {
    name: "Slytherin",
    sigil: "S",
    className: "house-slytherin",
    colors: [0x1f7a4a, 0xc3c8c6],
  },
  ravenclaw: {
    name: "Ravenclaw",
    sigil: "R",
    className: "house-ravenclaw",
    colors: [0x255fbd, 0xb88a42],
  },
  hufflepuff: {
    name: "Hufflepuff",
    sigil: "H",
    className: "house-hufflepuff",
    colors: [0xf1c232, 0x161616],
  },
};

const zones = {
  greatHall: {
    label: "The Great Hall",
    pos: new THREE.Vector3(0, 7.6, 18),
    look: new THREE.Vector3(0, 3.2, 0),
    guide: "The Great Hall is your living hub. The candles mark unlocked paths, and the artifacts remember your work.",
  },
  sorting: {
    label: "The Sorting Ceremony",
    pos: new THREE.Vector3(35, 7.2, 16),
    look: new THREE.Vector3(32, 2.2, 0),
    guide: "Answer with instinct. The castle colors, particles, and spell aura will shift once the hat decides.",
  },
  characters: {
    label: "Character Realm",
    pos: new THREE.Vector3(-34, 7.4, 17),
    look: new THREE.Vector3(-32, 2.2, 0),
    guide: "Tap a hologram to reveal a cinematic archive entry. The same names in the panel work too.",
  },
  spells: {
    label: "Spellcasting Arena",
    pos: new THREE.Vector3(0, 7.7, -20),
    look: new THREE.Vector3(0, 2.4, -36),
    guide: "Cast from the buttons, draw a glyph, or say Lumos if your browser supports speech recognition.",
  },
  potions: {
    label: "Potion Lab",
    pos: new THREE.Vector3(34, 7.2, -21),
    look: new THREE.Vector3(32, 2.1, -36),
    guide: "Drag three ingredients into the cauldron. Correct reactions award XP and unlock rare entries.",
  },
  artifacts: {
    label: "Magical Artifacts",
    pos: new THREE.Vector3(-34, 7.4, -21),
    look: new THREE.Vector3(-32, 2.4, -36),
    guide: "Each floating artifact is a portfolio project. Replace the sample links with your live demo and repository URLs.",
  },
  secrets: {
    label: "The Room of Requirement",
    pos: new THREE.Vector3(0, 7.6, -66),
    look: new THREE.Vector3(0, 2.5, -82),
    guide: "This hidden room opens after you earn enough XP or brew a notable potion.",
  },
};

const sortingQuestions = [
  {
    q: "A sealed door hums with old magic. What do you trust first?",
    options: [
      ["A brave push forward", "gryffindor"],
      ["A clever pattern in the runes", "ravenclaw"],
      ["A quiet test for hidden leverage", "slytherin"],
      ["A patient look for who needs help", "hufflepuff"],
    ],
  },
  {
    q: "Your artifact project is late, but the concept is powerful. You choose:",
    options: [
      ["Ship the bold version and defend it", "gryffindor"],
      ["Polish the architecture until it sings", "ravenclaw"],
      ["Cut scope and win the deadline", "slytherin"],
      ["Rally the team around the cleanest path", "hufflepuff"],
    ],
  },
  {
    q: "A spell backfires in the arena. Your first move is:",
    options: [
      ["Stand between the blast and the crowd", "gryffindor"],
      ["Trace the wand motion that caused it", "ravenclaw"],
      ["Contain the energy before anyone notices", "slytherin"],
      ["Check every person before the equipment", "hufflepuff"],
    ],
  },
  {
    q: "A secret room offers one reward. You take:",
    options: [
      ["A sword of earned nerve", "gryffindor"],
      ["A book that answers new questions", "ravenclaw"],
      ["A key that opens difficult doors", "slytherin"],
      ["A charm that protects your circle", "hufflepuff"],
    ],
  },
];

const characters = [
  {
    id: "harry",
    name: "Harry Potter",
    house: "Gryffindor",
    color: 0xead36a,
    lore: "A young wizard marked by courage, instinct, and fierce loyalty. His projection pulses brighter when danger is near.",
    traits: ["Courage", "Seeker", "Loyalty"],
  },
  {
    id: "hermione",
    name: "Hermione Granger",
    house: "Gryffindor",
    color: 0x7bdcff,
    lore: "A brilliant spellcrafter whose preparation turns impossible puzzles into solved systems.",
    traits: ["Research", "Precision", "Resolve"],
  },
  {
    id: "ron",
    name: "Ron Weasley",
    house: "Gryffindor",
    color: 0xff8f55,
    lore: "A grounded friend with a strategist's heart, steady in the strange moments where panic would be easy.",
    traits: ["Humor", "Strategy", "Heart"],
  },
  {
    id: "snape",
    name: "Severus Snape",
    house: "Slytherin",
    color: 0x91ffbb,
    lore: "A severe master of potions and hidden motives, surrounded here by a cold green aura and precise shadows.",
    traits: ["Potions", "Discipline", "Secrets"],
  },
];

const spells = [
  { id: "lumos", name: "Lumos", cooldown: 2200, unlock: () => true },
  { id: "expelliarmus", name: "Expelliarmus", cooldown: 3200, unlock: () => true },
  { id: "alohomora", name: "Alohomora", cooldown: 3600, unlock: () => true },
  { id: "protego", name: "Protego", cooldown: 4200, unlock: () => state.level >= 2 },
  { id: "patronus", name: "Patronus", cooldown: 5200, unlock: () => state.achievements.has("dream-draught") || state.level >= 4 },
];

const ingredients = [
  { id: "moonstone", name: "Moonstone", color: "#c9d8ff" },
  { id: "lavender", name: "Lavender", color: "#b697ff" },
  { id: "starlight", name: "Starlight", color: "#ffe694" },
  { id: "bezoar", name: "Bezoar", color: "#e1c27a" },
  { id: "ashwinder", name: "Ashwinder Ash", color: "#ff735d" },
  { id: "mint", name: "Mint", color: "#70e0a0" },
  { id: "mandrake", name: "Mandrake Leaf", color: "#9dcc66" },
  { id: "lacewing", name: "Lacewing", color: "#9ee9ff" },
];

const potionCombos = {
  "lavender+moonstone+starlight": {
    id: "dream-draught",
    name: "Dream Draught",
    color: 0x96d7ff,
    xp: 70,
    message: "Dream Draught stabilized. A rare spell resonance unlocks.",
  },
  "ashwinder+bezoar+mint": {
    id: "silver-antidote",
    name: "Silver Antidote",
    color: 0xc8ffe4,
    xp: 55,
    message: "Silver Antidote complete. The cauldron clears with a clean chime.",
  },
  "lacewing+mandrake+starlight": {
    id: "growth-elixir",
    name: "Growth Elixir",
    color: 0xd4ff71,
    xp: 55,
    message: "Growth Elixir blooms. The lab shelves wake up around you.",
  },
};

const projects = [
  {
    id: "atlas",
    type: "Enchanted Book",
    title: "Arcane Portfolio Atlas",
    description: "A high-performance 3D portfolio shell with cinematic navigation, project capsules, and animated state transitions.",
    stack: ["Three.js", "GSAP", "WebGL", "Design Systems"],
    demo: "#",
    github: "#",
  },
  {
    id: "wand",
    type: "Runic Wand",
    title: "Spell Interaction Engine",
    description: "Gesture, button, and voice driven spell UX with cooldowns, particles, and unlockable ability states.",
    stack: ["Canvas", "Web Audio", "Speech API", "Particles"],
    demo: "#",
    github: "#",
  },
  {
    id: "orb",
    type: "Memory Orb",
    title: "Holographic Character Archive",
    description: "A cinematic modal system blending 3D focus pulls, floating projections, and lore panels.",
    stack: ["Three.js", "UI Motion", "Raycasting"],
    demo: "#",
    github: "#",
  },
  {
    id: "cauldron",
    type: "Mini Cauldron",
    title: "Potion Lab Game Loop",
    description: "A drag-and-drop crafting loop with recipe matching, XP rewards, achievements, and reactive 3D feedback.",
    stack: ["Drag and Drop", "State Machines", "CSS Effects"],
    demo: "#",
    github: "#",
  },
];

const state = {
  started: false,
  currentZone: "greatHall",
  xp: 0,
  level: 1,
  house: null,
  sortIndex: 0,
  sortingScores: { gryffindor: 0, slytherin: 0, ravenclaw: 0, hufflepuff: 0 },
  visited: new Set(),
  achievements: new Set(),
  selectedIngredients: [],
  cooldowns: {},
  lowPower: lowPowerDefault,
  muted: false,
  secretsUnlocked: false,
};

let scene;
let camera;
let renderer;
let composer;
let bloomPass;
let clock;
let worldRoot;
let introCastle;
let magicDust;
let raycaster;
let pointer;
let audio = null;
let recognition = null;
let recognizing = false;
let animationFrame = 0;

const camPosition = new THREE.Vector3(0, 14, 98);
const camLook = new THREE.Vector3(0, 13, -72);
const walkOffset = new THREE.Vector3();
const dragOffset = new THREE.Vector2();
const pointerParallax = new THREE.Vector2();
let scrollDepth = 0;
let dragging = false;
let dragStart = null;
let lastStep = 0;

const interactiveObjects = [];
const candles = [];
const holograms = [];
const floatingArtifacts = [];
const potionBubbles = [];
const trailPoints = [];
const burstSystems = [];
const keys = new Set();

const worldMaterials = {};

initSavedState();
initThree();
buildEnvironment();
buildHogwartsIntro();
buildWorld();
buildUI();
renderSorting();
renderCharacters();
renderSpells();
renderIngredients();
renderArtifacts();
renderSecrets();
applyHouse();
updateHUD();
startIntroCamera();
animate();

function initSavedState() {
  try {
    const saved = JSON.parse(localStorage.getItem("wizardingPortfolioState") || "{}");
    if (typeof saved.xp === "number") state.xp = saved.xp;
    if (saved.house && houses[saved.house]) state.house = saved.house;
    if (Array.isArray(saved.visited)) state.visited = new Set(saved.visited);
    if (Array.isArray(saved.achievements)) state.achievements = new Set(saved.achievements);
    if (saved.secretsUnlocked) state.secretsUnlocked = true;
    if (typeof saved.muted === "boolean") state.muted = saved.muted;
  } catch {
    localStorage.removeItem("wizardingPortfolioState");
  }
  state.level = Math.max(1, Math.floor(state.xp / 100) + 1);
}

function saveState() {
  localStorage.setItem(
    "wizardingPortfolioState",
    JSON.stringify({
      xp: state.xp,
      house: state.house,
      visited: [...state.visited],
      achievements: [...state.achievements],
      secretsUnlocked: state.secretsUnlocked,
      muted: state.muted,
    })
  );
}

function initThree() {
  scene = new THREE.Scene();
  scene.background = new THREE.Color(0x02030a);
  scene.fog = new THREE.FogExp2(0x050711, state.lowPower ? 0.021 : 0.016);

  camera = new THREE.PerspectiveCamera(58, window.innerWidth / window.innerHeight, 0.1, 500);
  camera.position.copy(camPosition);

  renderer = new THREE.WebGLRenderer({
    canvas: els.canvas,
    antialias: !state.lowPower,
    powerPreference: "high-performance",
    preserveDrawingBuffer: qaMode,
  });
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, state.lowPower ? 1.15 : 1.75));
  renderer.shadowMap.enabled = !state.lowPower;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;

  composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));
  bloomPass = new UnrealBloomPass(
    new THREE.Vector2(window.innerWidth, window.innerHeight),
    state.lowPower ? 0.42 : 0.72,
    0.52,
    0.22
  );
  composer.addPass(bloomPass);

  clock = new THREE.Clock();
  raycaster = new THREE.Raycaster();
  pointer = new THREE.Vector2();

  worldRoot = new THREE.Group();
  scene.add(worldRoot);

  worldMaterials.stone = new THREE.MeshStandardMaterial({ color: 0x2d2e38, roughness: 0.86, metalness: 0.05 });
  worldMaterials.darkStone = new THREE.MeshStandardMaterial({ color: 0x171820, roughness: 0.9 });
  worldMaterials.wood = new THREE.MeshStandardMaterial({ color: 0x5b3219, roughness: 0.76 });
  worldMaterials.gold = new THREE.MeshStandardMaterial({ color: 0xe4b64b, roughness: 0.34, metalness: 0.38, emissive: 0x3d2604 });
  worldMaterials.candle = new THREE.MeshStandardMaterial({ color: 0xf8e9b8, roughness: 0.55 });
  worldMaterials.flame = new THREE.MeshBasicMaterial({ color: 0xffd36a, transparent: true, opacity: 0.95 });
  worldMaterials.hologram = new THREE.MeshStandardMaterial({
    color: 0x9be6ff,
    emissive: 0x2b9dff,
    roughness: 0.2,
    transparent: true,
    opacity: 0.48,
  });

  addLights();
  resizeTrailCanvas();
  window.addEventListener("resize", onResize);
}

function addLights() {
  const moon = new THREE.DirectionalLight(0xaecbff, 1.4);
  moon.position.set(-18, 42, 28);
  moon.castShadow = true;
  moon.shadow.mapSize.set(1024, 1024);
  scene.add(moon);

  const ambient = new THREE.HemisphereLight(0x29355d, 0x0c0704, 1.2);
  ambient.name = "ambient";
  scene.add(ambient);

  const hallGlow = new THREE.PointLight(0xffd782, 2.4, 60, 1.8);
  hallGlow.name = "hallGlow";
  hallGlow.position.set(0, 8, 7);
  scene.add(hallGlow);

  const spellLight = new THREE.PointLight(0x9de8ff, 0.2, 42, 1.4);
  spellLight.name = "spellLight";
  spellLight.position.set(0, 6, -30);
  scene.add(spellLight);
}

function buildEnvironment() {
  const skyGeo = new THREE.SphereGeometry(220, 48, 32);
  const skyMat = new THREE.MeshBasicMaterial({
    color: 0x02040f,
    side: THREE.BackSide,
  });
  const sky = new THREE.Mesh(skyGeo, skyMat);
  scene.add(sky);

  const starCount = state.lowPower ? 500 : 1200;
  const starPositions = new Float32Array(starCount * 3);
  for (let i = 0; i < starCount; i++) {
    const r = 120 + Math.random() * 90;
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.acos(THREE.MathUtils.randFloatSpread(1));
    starPositions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
    starPositions[i * 3 + 1] = 35 + Math.abs(r * Math.cos(phi)) * 0.78;
    starPositions[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute("position", new THREE.BufferAttribute(starPositions, 3));
  const stars = new THREE.Points(
    starGeo,
    new THREE.PointsMaterial({
      size: state.lowPower ? 0.12 : 0.18,
      color: 0xdbe8ff,
      transparent: true,
      opacity: 0.78,
      depthWrite: false,
    })
  );
  stars.name = "starfield";
  scene.add(stars);

  const moon = new THREE.Mesh(
    new THREE.SphereGeometry(5.2, 32, 32),
    new THREE.MeshBasicMaterial({ color: 0xdde9ff })
  );
  moon.position.set(-58, 54, -80);
  scene.add(moon);

  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(260, 260, 16, 16),
    new THREE.MeshStandardMaterial({ color: 0x09110d, roughness: 0.92 })
  );
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -0.08;
  ground.receiveShadow = true;
  scene.add(ground);

  const lake = new THREE.Mesh(
    new THREE.PlaneGeometry(84, 46, 1, 1),
    new THREE.MeshStandardMaterial({
      color: 0x071626,
      roughness: 0.18,
      metalness: 0.32,
      transparent: true,
      opacity: 0.62,
    })
  );
  lake.rotation.x = -Math.PI / 2;
  lake.position.set(-42, 0.02, -62);
  scene.add(lake);

  createMagicDust();
  createFogWisps();
}

function createFogWisps() {
  const count = state.lowPower ? 16 : 38;
  const mat = new THREE.MeshBasicMaterial({
    color: 0x98a7c8,
    transparent: true,
    opacity: 0.08,
    depthWrite: false,
  });
  for (let i = 0; i < count; i++) {
    const wisp = new THREE.Mesh(new THREE.CircleGeometry(THREE.MathUtils.randFloat(4, 11), 24), mat.clone());
    wisp.position.set(THREE.MathUtils.randFloatSpread(120), THREE.MathUtils.randFloat(1.1, 5), THREE.MathUtils.randFloat(-94, 24));
    wisp.rotation.set(Math.random() * Math.PI, Math.random() * Math.PI, Math.random() * Math.PI);
    wisp.userData.speed = THREE.MathUtils.randFloat(0.025, 0.08);
    wisp.userData.seed = Math.random() * 1000;
    scene.add(wisp);
    holograms.push(wisp);
  }
}

function createMagicDust() {
  const count = state.lowPower ? 700 : 1800;
  const positions = new Float32Array(count * 3);
  const seeds = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    positions[i * 3] = THREE.MathUtils.randFloatSpread(92);
    positions[i * 3 + 1] = THREE.MathUtils.randFloat(1, 16);
    positions[i * 3 + 2] = THREE.MathUtils.randFloatSpread(110);
    seeds[i] = Math.random() * 100;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  geo.setAttribute("seed", new THREE.BufferAttribute(seeds, 1));
  magicDust = new THREE.Points(
    geo,
    new THREE.PointsMaterial({
      size: state.lowPower ? 0.035 : 0.055,
      color: 0xffe6a3,
      transparent: true,
      opacity: 0.58,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  scene.add(magicDust);
}

function buildHogwartsIntro() {
  introCastle = new THREE.Group();
  introCastle.position.set(0, 0, -86);
  scene.add(introCastle);

  const stone = new THREE.MeshStandardMaterial({ color: 0x2a2b33, roughness: 0.86 });
  const roof = new THREE.MeshStandardMaterial({ color: 0x111523, roughness: 0.7 });
  const windowMat = new THREE.MeshBasicMaterial({ color: 0xffd36e });

  const base = new THREE.Mesh(new THREE.BoxGeometry(40, 14, 12), stone);
  base.position.y = 7;
  base.castShadow = true;
  introCastle.add(base);

  const hallRoof = new THREE.Mesh(new THREE.ConeGeometry(25, 8, 4), roof);
  hallRoof.position.set(0, 18, 0);
  hallRoof.rotation.y = Math.PI / 4;
  introCastle.add(hallRoof);

  for (const x of [-24, -13, 14, 25]) {
    const tower = new THREE.Mesh(new THREE.CylinderGeometry(3.1, 3.8, THREE.MathUtils.randFloat(18, 27), 12), stone);
    tower.position.set(x, tower.geometry.parameters.height / 2, THREE.MathUtils.randFloat(-4, 4));
    tower.castShadow = true;
    introCastle.add(tower);

    const cone = new THREE.Mesh(new THREE.ConeGeometry(4.5, 9, 12), roof);
    cone.position.set(x, tower.geometry.parameters.height + 4.5, tower.position.z);
    introCastle.add(cone);
  }

  for (let i = 0; i < 58; i++) {
    const win = new THREE.Mesh(new THREE.PlaneGeometry(0.55, 1.1), windowMat.clone());
    win.material.color.offsetHSL(0.05 * Math.random(), 0, Math.random() * 0.18);
    win.position.set(THREE.MathUtils.randFloat(-18, 18), THREE.MathUtils.randFloat(4, 14), 6.04);
    introCastle.add(win);
  }

  const bridge = new THREE.Mesh(new THREE.BoxGeometry(28, 2.4, 4), stone);
  bridge.position.set(34, 4, 4);
  introCastle.add(bridge);
}

function buildWorld() {
  buildGreatHall();
  buildSortingCeremony();
  buildCharacterRealm();
  buildSpellArena();
  buildPotionLab();
  buildArtifactVault();
  buildSecretRoom();
}

function buildGreatHall() {
  const group = new THREE.Group();
  group.name = "greatHall";
  worldRoot.add(group);

  const floor = new THREE.Mesh(new THREE.PlaneGeometry(34, 48, 12, 12), worldMaterials.stone);
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  group.add(floor);

  const backWall = new THREE.Mesh(new THREE.BoxGeometry(36, 14, 1.4), worldMaterials.darkStone);
  backWall.position.set(0, 7, -20);
  backWall.receiveShadow = true;
  group.add(backWall);

  const sideMat = worldMaterials.darkStone;
  for (const x of [-18, 18]) {
    const wall = new THREE.Mesh(new THREE.BoxGeometry(1.4, 12, 44), sideMat);
    wall.position.set(x, 6, 1);
    group.add(wall);
  }

  for (let i = 0; i < 10; i++) {
    const arch = new THREE.Mesh(new THREE.BoxGeometry(1.2, 9, 0.9), worldMaterials.stone);
    arch.position.set(-14 + i * 3.1, 4.5, -18.9);
    group.add(arch);
  }

  for (const x of [-8, 8]) {
    for (const z of [-7, 2, 11]) {
      const table = new THREE.Mesh(new THREE.BoxGeometry(5.4, 0.55, 9), worldMaterials.wood);
      table.position.set(x, 0.72, z);
      table.castShadow = true;
      group.add(table);
      const runner = new THREE.Mesh(new THREE.BoxGeometry(4.9, 0.06, 8.4), new THREE.MeshStandardMaterial({ color: 0x661922, roughness: 0.8 }));
      runner.position.set(x, 1.04, z);
      group.add(runner);
    }
  }

  const ceiling = new THREE.Mesh(
    new THREE.PlaneGeometry(34, 46, 1, 1),
    new THREE.MeshBasicMaterial({
      color: 0x071226,
      transparent: true,
      opacity: 0.48,
      side: THREE.DoubleSide,
    })
  );
  ceiling.rotation.x = Math.PI / 2;
  ceiling.position.y = 13;
  group.add(ceiling);

  const candleCount = state.lowPower ? 34 : 82;
  for (let i = 0; i < candleCount; i++) {
    const candle = createCandle();
    candle.position.set(THREE.MathUtils.randFloat(-14, 14), THREE.MathUtils.randFloat(4.6, 11.5), THREE.MathUtils.randFloat(-16, 16));
    candle.userData.seed = Math.random() * 100;
    group.add(candle);
    candles.push(candle);
  }

  const secretDoor = new THREE.Group();
  const door = new THREE.Mesh(new THREE.BoxGeometry(5.4, 8.4, 0.35), new THREE.MeshStandardMaterial({ color: 0x1c1613, roughness: 0.7 }));
  const trim = new THREE.Mesh(new THREE.TorusGeometry(2.95, 0.08, 8, 42), worldMaterials.gold);
  trim.scale.y = 1.42;
  trim.rotation.x = Math.PI / 2;
  trim.position.z = 0.25;
  secretDoor.add(door, trim);
  secretDoor.position.set(0, 4.2, -19.18);
  secretDoor.userData = { kind: "secretDoor" };
  group.add(secretDoor);
  interactiveObjects.push(secretDoor);

  group.add(createLabelSprite("Great Hall", "#f8d77a", new THREE.Vector3(0, 6.3, -17.8)));
}

function createCandle() {
  const group = new THREE.Group();
  const wax = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, 0.62, 10), worldMaterials.candle);
  const flame = new THREE.Mesh(new THREE.SphereGeometry(0.12, 10, 10), worldMaterials.flame.clone());
  const light = new THREE.PointLight(0xffc86a, state.lowPower ? 0.12 : 0.22, 3.2, 2);
  flame.scale.set(0.75, 1.5, 0.75);
  flame.position.y = 0.42;
  light.position.y = 0.45;
  group.add(wax, flame, light);
  group.userData.flame = flame;
  group.userData.light = light;
  return group;
}

function buildSortingCeremony() {
  const group = new THREE.Group();
  group.name = "sorting";
  group.position.set(32, 0, 0);
  worldRoot.add(group);

  const platform = new THREE.Mesh(new THREE.CylinderGeometry(8, 9, 0.8, 48), worldMaterials.stone);
  platform.position.y = 0.4;
  group.add(platform);

  const stool = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.25, 1.6, 16), worldMaterials.wood);
  stool.position.y = 1.45;
  group.add(stool);

  const hat = new THREE.Group();
  const brim = new THREE.Mesh(new THREE.TorusGeometry(1.7, 0.22, 12, 36), new THREE.MeshStandardMaterial({ color: 0x6b3e1d, roughness: 0.88 }));
  brim.scale.y = 0.52;
  const cone = new THREE.Mesh(new THREE.ConeGeometry(1.18, 2.4, 18), new THREE.MeshStandardMaterial({ color: 0x70431f, roughness: 0.9 }));
  cone.position.y = 1.08;
  cone.rotation.z = 0.18;
  const fold = new THREE.Mesh(new THREE.SphereGeometry(0.46, 16, 10), new THREE.MeshStandardMaterial({ color: 0x4b2d18, roughness: 0.9 }));
  fold.position.set(0.18, 0.66, 0.78);
  fold.scale.set(1.4, 0.36, 0.18);
  hat.add(brim, cone, fold);
  hat.position.y = 2.32;
  hat.userData = { kind: "sorting" };
  group.add(hat);
  interactiveObjects.push(hat);

  for (let i = 0; i < 4; i++) {
    const banner = new THREE.Mesh(new THREE.PlaneGeometry(2.1, 5.2), new THREE.MeshBasicMaterial({
      color: [0xae1f2a, 0x1f7a4a, 0x255fbd, 0xf1c232][i],
      transparent: true,
      opacity: 0.7,
      side: THREE.DoubleSide,
    }));
    banner.position.set(-5.4 + i * 3.6, 4, -5.2);
    group.add(banner);
  }

  group.add(createLabelSprite("Sorting Ceremony", "#f8d77a", new THREE.Vector3(0, 5.8, -5.5)));
}

function buildCharacterRealm() {
  const group = new THREE.Group();
  group.name = "characters";
  group.position.set(-32, 0, 0);
  worldRoot.add(group);

  const dais = new THREE.Mesh(new THREE.CylinderGeometry(9.2, 9.2, 0.5, 64), worldMaterials.darkStone);
  dais.position.y = 0.25;
  group.add(dais);

  const ring = new THREE.Mesh(new THREE.TorusGeometry(7.4, 0.04, 8, 96), new THREE.MeshBasicMaterial({ color: 0x75ddff }));
  ring.position.y = 0.62;
  ring.rotation.x = Math.PI / 2;
  group.add(ring);

  const positions = [
    [-4.8, 0, -2.8],
    [4.8, 0, -2.8],
    [-4.8, 0, 3.4],
    [4.8, 0, 3.4],
  ];
  characters.forEach((character, index) => {
    const holo = createHologram(character, new THREE.Vector3(...positions[index]));
    group.add(holo);
    interactiveObjects.push(holo);
    holograms.push(holo);
  });
}

function createHologram(character, position) {
  const group = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({
    color: character.color,
    emissive: character.color,
    emissiveIntensity: 0.7,
    roughness: 0.16,
    transparent: true,
    opacity: 0.44,
  });
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.48, 1.6, 8, 16), mat);
  body.position.y = 1.72;
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.38, 16, 16), mat);
  head.position.y = 3.02;
  const beam = new THREE.Mesh(
    new THREE.ConeGeometry(1.4, 3.4, 24, 1, true),
    new THREE.MeshBasicMaterial({
      color: character.color,
      transparent: true,
      opacity: 0.08,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  beam.position.y = 1.72;
  beam.rotation.x = Math.PI;
  const base = new THREE.Mesh(new THREE.TorusGeometry(1.1, 0.04, 8, 52), new THREE.MeshBasicMaterial({ color: character.color }));
  base.rotation.x = Math.PI / 2;
  base.position.y = 0.18;
  group.add(beam, body, head, base, createLabelSprite(character.name, "#c9f4ff", new THREE.Vector3(0, 3.72, 0)));
  group.position.copy(position);
  group.userData = { kind: "character", id: character.id };
  return group;
}

function buildSpellArena() {
  const group = new THREE.Group();
  group.name = "spells";
  group.position.set(0, 0, -36);
  worldRoot.add(group);

  const floor = new THREE.Mesh(new THREE.CylinderGeometry(11, 11, 0.55, 72), worldMaterials.stone);
  floor.position.y = 0.28;
  floor.receiveShadow = true;
  group.add(floor);

  for (let r = 2.6; r <= 9.2; r += 2.2) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(r, 0.035, 8, 116), new THREE.MeshBasicMaterial({ color: 0x77dfff, transparent: true, opacity: 0.42 }));
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.62;
    group.add(ring);
  }

  const target = new THREE.Mesh(new THREE.IcosahedronGeometry(1.7, 1), new THREE.MeshStandardMaterial({
    color: 0x9edcff,
    emissive: 0x286dff,
    emissiveIntensity: 0.68,
    roughness: 0.25,
    transparent: true,
    opacity: 0.82,
  }));
  target.position.set(0, 3.1, -5);
  target.userData = { kind: "spellTarget" };
  group.add(target);
  holograms.push(target);

  group.add(createLabelSprite("Spellcasting Arena", "#9ee9ff", new THREE.Vector3(0, 5.8, -6.4)));
}

function buildPotionLab() {
  const group = new THREE.Group();
  group.name = "potions";
  group.position.set(32, 0, -36);
  worldRoot.add(group);

  const table = new THREE.Mesh(new THREE.BoxGeometry(13, 0.8, 6), worldMaterials.wood);
  table.position.set(0, 1.1, 0);
  table.castShadow = true;
  group.add(table);

  const cauldron = new THREE.Group();
  const pot = new THREE.Mesh(new THREE.SphereGeometry(2.25, 32, 16, 0, Math.PI * 2, 0, Math.PI * 0.62), new THREE.MeshStandardMaterial({
    color: 0x111315,
    roughness: 0.55,
    metalness: 0.58,
  }));
  pot.scale.y = 0.82;
  pot.position.y = 1.88;
  const rim = new THREE.Mesh(new THREE.TorusGeometry(1.9, 0.18, 12, 48), new THREE.MeshStandardMaterial({ color: 0x232629, roughness: 0.45, metalness: 0.62 }));
  rim.position.y = 2.1;
  const brew = new THREE.Mesh(new THREE.CircleGeometry(1.72, 42), new THREE.MeshBasicMaterial({
    color: 0x39d6a7,
    transparent: true,
    opacity: 0.68,
    side: THREE.DoubleSide,
  }));
  brew.rotation.x = -Math.PI / 2;
  brew.position.y = 2.12;
  cauldron.add(pot, rim, brew);
  cauldron.userData.brew = brew;
  group.add(cauldron);
  state.cauldron = cauldron;

  const light = new THREE.PointLight(0x39d6a7, 1.4, 12, 2);
  light.position.set(0, 3, 0);
  group.add(light);
  state.cauldronLight = light;

  for (let i = 0; i < 12; i++) {
    const bubble = new THREE.Mesh(new THREE.SphereGeometry(0.08 + Math.random() * 0.08, 10, 10), new THREE.MeshBasicMaterial({ color: 0x8bffdc, transparent: true, opacity: 0.62 }));
    bubble.position.set(THREE.MathUtils.randFloatSpread(2.6), 2.2 + Math.random() * 0.4, THREE.MathUtils.randFloatSpread(2.2));
    bubble.userData.home = bubble.position.clone();
    bubble.userData.seed = Math.random() * 100;
    group.add(bubble);
    potionBubbles.push(bubble);
  }

  ingredients.slice(0, state.lowPower ? 4 : 8).forEach((ingredient, index) => {
    const jar = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.38, 1, 16), new THREE.MeshStandardMaterial({
      color: new THREE.Color(ingredient.color),
      roughness: 0.22,
      metalness: 0.05,
      transparent: true,
      opacity: 0.82,
    }));
    jar.position.set(-5.4 + index * 1.55, 2, -2.2);
    group.add(jar);
  });

  group.add(createLabelSprite("Potion Lab", "#b7ffe2", new THREE.Vector3(0, 5.3, -3.4)));
}

function buildArtifactVault() {
  const group = new THREE.Group();
  group.name = "artifacts";
  group.position.set(-32, 0, -36);
  worldRoot.add(group);

  const floor = new THREE.Mesh(new THREE.CylinderGeometry(10, 10, 0.55, 72), worldMaterials.darkStone);
  floor.position.y = 0.28;
  group.add(floor);

  const positions = [
    [-4.8, 2.4, -2.8],
    [4.8, 2.4, -2.8],
    [-4.8, 2.4, 3.6],
    [4.8, 2.4, 3.6],
  ];

  projects.forEach((project, index) => {
    const artifact = createArtifact(project, index);
    artifact.position.set(...positions[index]);
    group.add(artifact);
    interactiveObjects.push(artifact);
    floatingArtifacts.push(artifact);
  });

  group.add(createLabelSprite("Magical Artifacts", "#f8d77a", new THREE.Vector3(0, 5.8, -5.6)));
}

function createArtifact(project, index) {
  const group = new THREE.Group();
  const glowColor = [0xf8d77a, 0x9ee9ff, 0xce9dff, 0x7dffcf][index];

  if (project.id === "atlas") {
    const book = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.32, 2.4), new THREE.MeshStandardMaterial({ color: 0x3c1833, roughness: 0.66, metalness: 0.12, emissive: 0x170510 }));
    const pages = new THREE.Mesh(new THREE.BoxGeometry(1.65, 0.12, 2.14), new THREE.MeshStandardMaterial({ color: 0xe8dcb7, roughness: 0.8 }));
    pages.position.y = 0.24;
    group.add(book, pages);
  } else if (project.id === "wand") {
    const wand = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.15, 3.2, 12), new THREE.MeshStandardMaterial({ color: 0x6b3c1e, roughness: 0.55 }));
    wand.rotation.z = Math.PI / 2.8;
    group.add(wand);
  } else if (project.id === "orb") {
    const orb = new THREE.Mesh(new THREE.SphereGeometry(0.9, 32, 32), new THREE.MeshStandardMaterial({
      color: 0x9ee9ff,
      emissive: 0x2255ff,
      emissiveIntensity: 0.82,
      roughness: 0.12,
      transparent: true,
      opacity: 0.72,
    }));
    group.add(orb);
  } else {
    const mini = new THREE.Mesh(new THREE.SphereGeometry(0.9, 28, 14, 0, Math.PI * 2, 0, Math.PI * 0.62), new THREE.MeshStandardMaterial({ color: 0x151719, roughness: 0.48, metalness: 0.55 }));
    mini.scale.y = 0.8;
    group.add(mini);
  }

  const aura = new THREE.Mesh(
    new THREE.TorusGeometry(1.65, 0.035, 8, 72),
    new THREE.MeshBasicMaterial({ color: glowColor, transparent: true, opacity: 0.7 })
  );
  aura.rotation.x = Math.PI / 2;
  const light = new THREE.PointLight(glowColor, 0.85, 10, 2);
  group.add(aura, light, createLabelSprite(project.title, "#f8d77a", new THREE.Vector3(0, 1.82, 0)));
  group.userData = { kind: "project", id: project.id, seed: Math.random() * 100 };
  return group;
}

function buildSecretRoom() {
  const group = new THREE.Group();
  group.name = "secrets";
  group.position.set(0, 0, -82);
  group.visible = state.secretsUnlocked;
  worldRoot.add(group);
  state.secretGroup = group;

  const floor = new THREE.Mesh(new THREE.CircleGeometry(12, 72), new THREE.MeshStandardMaterial({ color: 0x25202f, roughness: 0.7, metalness: 0.08 }));
  floor.rotation.x = -Math.PI / 2;
  group.add(floor);

  const arch = new THREE.Mesh(new THREE.TorusGeometry(4.6, 0.18, 12, 72, Math.PI), worldMaterials.gold);
  arch.position.set(0, 5.2, -5.8);
  arch.rotation.z = Math.PI;
  group.add(arch);

  const relic = new THREE.Mesh(new THREE.OctahedronGeometry(1.2, 1), new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: 0xffd36a,
    emissiveIntensity: 1.1,
    roughness: 0.2,
    transparent: true,
    opacity: 0.78,
  }));
  relic.position.set(0, 3, -3.2);
  group.add(relic);
  holograms.push(relic);

  group.add(createLabelSprite("Room of Requirement", "#fff1b2", new THREE.Vector3(0, 6.9, -5.8)));
}

function createLabelSprite(text, color = "#f8d77a", position = new THREE.Vector3()) {
  const canvas = document.createElement("canvas");
  const context = canvas.getContext("2d");
  canvas.width = 512;
  canvas.height = 128;
  context.clearRect(0, 0, canvas.width, canvas.height);
  context.font = "700 44px Georgia, serif";
  context.textAlign = "center";
  context.textBaseline = "middle";
  context.shadowColor = color;
  context.shadowBlur = 18;
  context.fillStyle = color;
  context.fillText(text, 256, 64, 480);
  const texture = new THREE.CanvasTexture(canvas);
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: texture, transparent: true, depthWrite: false }));
  sprite.scale.set(5.8, 1.45, 1);
  sprite.position.copy(position);
  return sprite;
}

function buildUI() {
  els.begin.addEventListener("click", beginExperience);

  $$("#worldNav button, .hub-grid button").forEach((button) => {
    button.addEventListener("click", () => switchZone(button.dataset.zone));
  });

  els.mapButton.addEventListener("click", () => {
    els.mapOverlay.classList.remove("hidden");
    playUiSound();
  });
  els.closeMap.addEventListener("click", () => els.mapOverlay.classList.add("hidden"));
  $$("#mapOverlay button[data-zone]").forEach((button) => {
    button.addEventListener("click", () => {
      els.mapOverlay.classList.add("hidden");
      switchZone(button.dataset.zone);
    });
  });

  els.audioButton.addEventListener("click", toggleAudio);
  els.voiceButton.addEventListener("click", toggleVoice);
  els.qualityButton.addEventListener("click", toggleQuality);
  els.guideToggle.addEventListener("click", () => els.guidePanel.classList.toggle("collapsed"));
  els.guideForm.addEventListener("submit", handleGuideQuestion);

  $$(".close-modal").forEach((button) => {
    button.addEventListener("click", () => button.closest(".modal").classList.add("hidden"));
  });
  window.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      els.characterModal.classList.add("hidden");
      els.projectModal.classList.add("hidden");
      els.mapOverlay.classList.add("hidden");
    }
    if (["w", "a", "s", "d"].includes(event.key.toLowerCase())) keys.add(event.key.toLowerCase());
  });
  window.addEventListener("keyup", (event) => keys.delete(event.key.toLowerCase()));

  window.addEventListener("pointermove", handlePointerMove);
  window.addEventListener("pointerdown", handlePointerDown);
  window.addEventListener("pointerup", handlePointerUp);
  window.addEventListener("wheel", handleWheel, { passive: false });

  setupSpellDrawing();
  setupPotionDragDrop();
}

function beginExperience() {
  state.started = true;
  document.body.classList.add("experience-started");
  startAudio();
  els.hud.classList.remove("hidden");
  els.nav.classList.remove("hidden");
  els.panel.classList.remove("hidden");
  els.guide.classList.remove("hidden");
  els.intro.style.pointerEvents = "none";
  addXP(15, "Threshold crossed");
  showPanel("greatHall");
  switchZone("greatHall", { intro: true });
  gsap.to(els.intro, { opacity: 0, duration: 1.2, ease: "power2.out", onComplete: () => els.intro.classList.add("hidden") });
}

function startIntroCamera() {
  if (prefersReducedMotion) return;
  gsap.to(camPosition, { z: 58, y: 11.5, duration: 8.5, ease: "sine.inOut" });
  gsap.to(camLook, { y: 8, z: -84, duration: 8.5, ease: "sine.inOut" });
  gsap.delayedCall(1.8, triggerLightning);
  gsap.delayedCall(5.2, triggerLightning);
}

function switchZone(zone, options = {}) {
  if (!zones[zone]) return;
  if (zone === "secrets" && !state.secretsUnlocked) {
    toast("The door refuses to open. Earn more XP or brew a rare potion.");
    setGuide("The hidden room opens at Level 3, or after a rare potion unlocks the castle's trust.");
    playLockedSound();
    return;
  }

  state.currentZone = zone;
  showPanel(zone);
  els.currentChamber.textContent = zones[zone].label;
  setGuide(zones[zone].guide);
  updateNav();

  if (!state.visited.has(zone)) {
    state.visited.add(zone);
    addXP(zone === "secrets" ? 60 : 22, `${zones[zone].label} discovered`);
  } else {
    saveState();
  }

  const duration = options.intro ? 3.8 : 1.55;
  portalFlash();
  gsap.to(camPosition, {
    x: zones[zone].pos.x,
    y: zones[zone].pos.y,
    z: zones[zone].pos.z,
    duration,
    ease: options.intro ? "power3.inOut" : "power2.inOut",
  });
  gsap.to(camLook, {
    x: zones[zone].look.x,
    y: zones[zone].look.y,
    z: zones[zone].look.z,
    duration,
    ease: options.intro ? "power3.inOut" : "power2.inOut",
  });
  gsap.to(walkOffset, { x: 0, y: 0, z: 0, duration: 0.9, ease: "power2.out" });
  playPortalSound();
}

function showPanel(zone) {
  $$(".panel-shell").forEach((panel) => {
    panel.classList.toggle("hidden", panel.dataset.panel !== zone);
  });
}

function updateNav() {
  $$("#worldNav button, #mapOverlay button[data-zone]").forEach((button) => {
    const isLocked = button.dataset.zone === "secrets" && !state.secretsUnlocked;
    button.classList.toggle("locked", isLocked);
    if (button.dataset.zone === "secrets") button.textContent = state.secretsUnlocked ? "Secrets" : "Locked";
    button.classList.toggle("active", button.dataset.zone === state.currentZone);
  });
}

function portalFlash() {
  gsap.killTweensOf(els.portal);
  gsap.fromTo(
    els.portal,
    { opacity: 0, scale: 0.35, rotation: 0 },
    { opacity: 0.82, scale: 1.08, rotation: 90, duration: 0.42, ease: "power2.out", yoyo: true, repeat: 1 }
  );
}

function renderSorting() {
  if (state.house) {
    const house = houses[state.house];
    els.sortingContent.innerHTML = `
      <div class="sort-result">
        <p class="panel-kicker">Assigned House</p>
        <h3>${house.name}</h3>
        <p>Your UI aura, spell particles, and Great Hall glow now follow your house colors.</p>
        <button data-zone="spells">Cast your first spell</button>
      </div>
    `;
    els.sortingContent.querySelector("button").addEventListener("click", () => switchZone("spells"));
    return;
  }

  const question = sortingQuestions[state.sortIndex];
  els.sortingContent.innerHTML = `
    <div class="sorting-question">
      <p class="panel-kicker">Question ${state.sortIndex + 1} of ${sortingQuestions.length}</p>
      <h3>${question.q}</h3>
      <div class="sorting-options">
        ${question.options.map(([label, house]) => `<button data-house="${house}">${label}</button>`).join("")}
      </div>
    </div>
  `;
  els.sortingContent.querySelectorAll("button").forEach((button) => {
    button.addEventListener("click", () => answerSorting(button.dataset.house));
  });
}

function answerSorting(house) {
  state.sortingScores[house] += 1;
  state.sortIndex += 1;
  playUiSound();
  burstAt(new THREE.Vector3(32, 3.4, 0), houses[house].colors[0], 80);

  if (state.sortIndex >= sortingQuestions.length) {
    const winner = Object.entries(state.sortingScores).sort((a, b) => b[1] - a[1])[0][0];
    state.house = winner;
    applyHouse();
    addXP(70, `Sorted into ${houses[winner].name}`);
    toast(`The hat has chosen ${houses[winner].name}.`);
    renderSorting();
    renderSpells();
    saveState();
  } else {
    renderSorting();
  }
}

function applyHouse() {
  Object.values(houses).forEach((house) => document.body.classList.remove(house.className));
  if (!state.house) {
    els.houseName.textContent = "Unsorted";
    els.houseSigil.textContent = "?";
    return;
  }
  const house = houses[state.house];
  document.body.classList.add(house.className);
  els.houseName.textContent = house.name;
  els.houseSigil.textContent = house.sigil;
  tintHouseLights();
}

function tintHouseLights() {
  if (!state.house) return;
  const [primary, secondary] = houses[state.house].colors;
  scene.getObjectByName("spellLight").color.setHex(primary);
  scene.getObjectByName("hallGlow").color.setHex(secondary);
  if (magicDust) magicDust.material.color.setHex(secondary);
}

function renderCharacters() {
  els.characterGrid.innerHTML = characters
    .map((character) => `<button data-character="${character.id}">${character.name}<small>${character.house}</small></button>`)
    .join("");
  els.characterGrid.querySelectorAll("button").forEach((button) => {
    button.addEventListener("click", () => revealCharacter(button.dataset.character));
  });
}

function revealCharacter(id) {
  const character = characters.find((item) => item.id === id);
  if (!character) return;
  els.characterHouse.textContent = character.house;
  els.characterName.textContent = character.name;
  els.characterLore.textContent = character.lore;
  els.characterTraits.innerHTML = character.traits.map((trait) => `<span>${trait}</span>`).join("");
  els.characterModal.classList.remove("hidden");
  addXPOnce(`character-${id}`, 18, `${character.name} archive revealed`);
  burstAt(new THREE.Vector3(-32, 3.4, 0), character.color, 100);
  playRevealSound(character.color);
}

function renderSpells() {
  els.spellButtons.innerHTML = spells
    .filter((spell) => spell.unlock())
    .map((spell) => `<button data-spell="${spell.id}">${spell.name}<span class="cooldown"></span></button>`)
    .join("");
  els.spellButtons.querySelectorAll("button").forEach((button) => {
    button.addEventListener("click", () => castSpell(button.dataset.spell));
  });
}

function castSpell(id) {
  const spell = spells.find((item) => item.id === id);
  if (!spell || state.cooldowns[id]) return;
  state.cooldowns[id] = true;
  const button = els.spellButtons.querySelector(`[data-spell="${id}"]`);
  if (button) {
    button.dataset.cooling = "true";
    const bar = button.querySelector(".cooldown");
    gsap.fromTo(bar, { scaleX: 1 }, { scaleX: 0, duration: spell.cooldown / 1000, ease: "none" });
  }
  setTimeout(() => {
    state.cooldowns[id] = false;
    if (button) button.dataset.cooling = "false";
  }, spell.cooldown);

  addXP(10, `${spell.name} cast`);
  toast(spell.name);
  playSpellSound(id);

  if (id === "lumos") {
    const light = scene.getObjectByName("spellLight");
    light.position.copy(camera.position).lerp(camLook, 0.35);
    gsap.to(light, { intensity: 6.4, distance: 64, duration: 0.22, yoyo: true, repeat: 1, ease: "power2.out" });
    burstAt(camera.position.clone().lerp(camLook, 0.36), 0xfff4a8, 130);
    triggerLightning(0.2);
  }

  if (id === "expelliarmus") {
    createForceWave(new THREE.Vector3(0, 1.2, -36), 0x9ee9ff);
    burstAt(new THREE.Vector3(0, 3.2, -41), 0xff5a49, 170);
    floatingArtifacts.forEach((artifact, index) => {
      gsap.to(artifact.rotation, { z: artifact.rotation.z + 0.8 + index * 0.12, duration: 0.7, ease: "back.out(2)" });
    });
  }

  if (id === "alohomora") {
    if (state.level >= 3 || state.achievements.has("dream-draught")) {
      unlockSecrets("Alohomora answered the hidden door.");
    } else {
      toast("The lock stirs, but wants Level 3 magic.");
      playLockedSound();
    }
    burstAt(new THREE.Vector3(0, 4, -18), 0xf8d77a, 120);
  }

  if (id === "protego") {
    createShield();
    burstAt(camera.position.clone().lerp(camLook, 0.28), 0x81d7ff, 140);
  }

  if (id === "patronus") {
    createGuardianRibbon();
    addXPOnce("patronus-cast", 45, "Rare spell mastered");
  }

  setGuide(`You cast ${spell.name}. ${spellHint(id)}`);
  addAchievement(`spell-${id}`);
}

function spellHint(id) {
  return {
    lumos: "The room brightens and nearby particles flare.",
    expelliarmus: "A visible force wave rolls through the arena.",
    alohomora: "Locked spaces respond when your level is high enough.",
    protego: "A shield blooms around your camera path.",
    patronus: "A silver ribbon marks rare mastery.",
  }[id];
}

function createForceWave(origin, color) {
  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(1, 0.06, 8, 90),
    new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.88, blending: THREE.AdditiveBlending })
  );
  ring.position.copy(origin);
  ring.rotation.x = Math.PI / 2;
  scene.add(ring);
  gsap.to(ring.scale, { x: 15, y: 15, z: 15, duration: 1.1, ease: "power3.out" });
  gsap.to(ring.material, {
    opacity: 0,
    duration: 1.1,
    ease: "power3.out",
    onComplete: () => {
      scene.remove(ring);
      ring.geometry.dispose();
      ring.material.dispose();
    },
  });
}

function createShield() {
  const shield = new THREE.Mesh(
    new THREE.SphereGeometry(3.2, 36, 18),
    new THREE.MeshBasicMaterial({
      color: 0x9ee9ff,
      transparent: true,
      opacity: 0.18,
      wireframe: true,
      blending: THREE.AdditiveBlending,
    })
  );
  shield.position.copy(camera.position).lerp(camLook, 0.2);
  scene.add(shield);
  gsap.to(shield.rotation, { y: Math.PI * 2, duration: 1.6, ease: "none" });
  gsap.to(shield.scale, { x: 1.55, y: 1.55, z: 1.55, duration: 1.6, ease: "power2.out" });
  gsap.to(shield.material, {
    opacity: 0,
    duration: 1.6,
    ease: "power2.out",
    onComplete: () => {
      scene.remove(shield);
      shield.geometry.dispose();
      shield.material.dispose();
    },
  });
}

function createGuardianRibbon() {
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-4, 2, -38),
    new THREE.Vector3(-1, 5, -42),
    new THREE.Vector3(3, 4, -39),
    new THREE.Vector3(5, 2, -44),
  ]);
  const tube = new THREE.Mesh(
    new THREE.TubeGeometry(curve, 80, 0.045, 8, false),
    new THREE.MeshBasicMaterial({ color: 0xeaf7ff, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending })
  );
  scene.add(tube);
  gsap.fromTo(tube.scale, { x: 0.2, y: 0.2, z: 0.2 }, { x: 1.2, y: 1.2, z: 1.2, duration: 1, ease: "back.out(1.8)" });
  gsap.to(tube.material, {
    opacity: 0,
    duration: 2.8,
    delay: 0.6,
    onComplete: () => {
      scene.remove(tube);
      tube.geometry.dispose();
      tube.material.dispose();
    },
  });
  burstAt(new THREE.Vector3(0, 4, -40), 0xeaf7ff, 220);
}

function setupSpellDrawing() {
  const canvas = els.spellCanvas;
  const ctx = canvas.getContext("2d");
  let drawing = false;
  let points = [];

  function pointFromEvent(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * canvas.width,
      y: ((event.clientY - rect.top) / rect.height) * canvas.height,
    };
  }

  canvas.addEventListener("pointerdown", (event) => {
    drawing = true;
    points = [pointFromEvent(event)];
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.lineWidth = 5;
    ctx.lineCap = "round";
    ctx.strokeStyle = "#fff1a8";
    ctx.shadowColor = "#f8d77a";
    ctx.shadowBlur = 18;
    canvas.setPointerCapture(event.pointerId);
  });

  canvas.addEventListener("pointermove", (event) => {
    if (!drawing) return;
    const point = pointFromEvent(event);
    const previous = points[points.length - 1];
    points.push(point);
    ctx.beginPath();
    ctx.moveTo(previous.x, previous.y);
    ctx.lineTo(point.x, point.y);
    ctx.stroke();
  });

  canvas.addEventListener("pointerup", () => {
    if (!drawing) return;
    drawing = false;
    const spell = recognizeGlyph(points);
    if (spell) castSpell(spell);
    gsap.to(canvas, { opacity: 0.72, duration: 0.12, yoyo: true, repeat: 1 });
    setTimeout(() => ctx.clearRect(0, 0, canvas.width, canvas.height), 460);
  });
}

function recognizeGlyph(points) {
  if (points.length < 8) return null;
  const xs = points.map((p) => p.x);
  const ys = points.map((p) => p.y);
  const minX = Math.min(...xs);
  const maxX = Math.max(...xs);
  const minY = Math.min(...ys);
  const maxY = Math.max(...ys);
  const width = maxX - minX;
  const height = maxY - minY;
  const start = points[0];
  const end = points[points.length - 1];
  const closingDistance = Math.hypot(start.x - end.x, start.y - end.y);
  let turns = 0;
  for (let i = 2; i < points.length; i++) {
    const a = points[i - 2];
    const b = points[i - 1];
    const c = points[i];
    const cross = (b.x - a.x) * (c.y - b.y) - (b.y - a.y) * (c.x - b.x);
    if (Math.abs(cross) > 120) turns += Math.sign(cross);
  }
  if (closingDistance < Math.max(width, height) * 0.34 && width > 80 && height > 70) return state.level >= 2 ? "protego" : "lumos";
  if (height > width * 1.25 && end.y < start.y) return "lumos";
  if (Math.abs(turns) > 4 || width > height * 1.8) return "expelliarmus";
  return "alohomora";
}

function renderIngredients() {
  els.ingredientShelf.innerHTML = ingredients
    .map(
      (ingredient) => `
      <div class="ingredient" draggable="true" data-ingredient="${ingredient.id}" style="--ingredient-color: ${ingredient.color}">
        ${ingredient.name}
      </div>
    `
    )
    .join("");

  els.ingredientShelf.querySelectorAll(".ingredient").forEach((item) => {
    item.addEventListener("dragstart", (event) => {
      event.dataTransfer.setData("text/plain", item.dataset.ingredient);
    });
    item.addEventListener("click", () => selectIngredient(item.dataset.ingredient));
  });
}

function setupPotionDragDrop() {
  els.cauldronDrop.addEventListener("dragover", (event) => {
    event.preventDefault();
    els.cauldronDrop.classList.add("dragover");
  });
  els.cauldronDrop.addEventListener("dragleave", () => els.cauldronDrop.classList.remove("dragover"));
  els.cauldronDrop.addEventListener("drop", (event) => {
    event.preventDefault();
    els.cauldronDrop.classList.remove("dragover");
    selectIngredient(event.dataTransfer.getData("text/plain"));
  });
  els.brewPotion.addEventListener("click", brewPotion);
  els.clearPotion.addEventListener("click", clearPotion);
}

function selectIngredient(id) {
  if (!ingredients.some((ingredient) => ingredient.id === id)) return;
  if (state.selectedIngredients.length >= 3) {
    toast("The cauldron only wants three ingredients.");
    return;
  }
  state.selectedIngredients.push(id);
  updateCauldronDrop();
  playUiSound();
}

function updateCauldronDrop() {
  if (!state.selectedIngredients.length) {
    els.cauldronDrop.innerHTML = "<span>Drop ingredients</span>";
    return;
  }
  els.cauldronDrop.innerHTML = `<span>${state.selectedIngredients
    .map((id) => ingredients.find((ingredient) => ingredient.id === id).name)
    .join(" + ")}</span>`;
}

function brewPotion() {
  if (state.selectedIngredients.length !== 3) {
    toast("Add exactly three ingredients.");
    playLockedSound();
    return;
  }
  const key = [...state.selectedIngredients].sort().join("+");
  const combo = potionCombos[key];
  els.cauldronDrop.classList.add("reacting");
  setTimeout(() => els.cauldronDrop.classList.remove("reacting"), 720);

  if (combo) {
    els.potionResult.textContent = combo.message;
    addXPOnce(combo.id, combo.xp, `${combo.name} brewed`);
    addAchievement(combo.id);
    reactCauldron(combo.color);
    toast(combo.name);
    if (combo.id === "dream-draught") unlockSecrets("The Dream Draught revealed a hidden room.");
    renderSpells();
  } else {
    els.potionResult.textContent = "The mixture hisses, sparks, and settles into ordinary smoke.";
    addXP(5, "Potion experiment");
    reactCauldron(0xff735d);
  }
  state.selectedIngredients = [];
  updateCauldronDrop();
}

function clearPotion() {
  state.selectedIngredients = [];
  updateCauldronDrop();
  els.potionResult.textContent = "";
}

function reactCauldron(color) {
  const brew = state.cauldron?.userData.brew;
  if (!brew) return;
  const threeColor = new THREE.Color(color);
  brew.material.color.copy(threeColor);
  state.cauldronLight.color.copy(threeColor);
  gsap.fromTo(state.cauldronLight, { intensity: 5 }, { intensity: 1.4, duration: 1.4, ease: "power2.out" });
  burstAt(new THREE.Vector3(32, 3.2, -36), color, 160);
  playPotionSound();
}

function renderArtifacts() {
  els.artifactList.innerHTML = projects
    .map((project) => `<button data-project="${project.id}">${project.title}<small>${project.type}</small></button>`)
    .join("");
  els.artifactList.querySelectorAll("button").forEach((button) => {
    button.addEventListener("click", () => openProject(button.dataset.project));
  });
}

function openProject(id) {
  const project = projects.find((item) => item.id === id);
  if (!project) return;
  els.projectType.textContent = project.type;
  els.projectTitle.textContent = project.title;
  els.projectDescription.textContent = project.description;
  els.projectStack.innerHTML = project.stack.map((item) => `<span>${item}</span>`).join("");
  els.projectDemo.href = project.demo;
  els.projectGithub.href = project.github;
  els.projectModal.classList.remove("hidden");
  addXPOnce(`project-${id}`, 20, `${project.title} inspected`);
  burstAt(new THREE.Vector3(-32, 3.5, -36), 0xf8d77a, 120);
  playRevealSound(0xf8d77a);
}

function renderSecrets() {
  const entries = [
    ["Hidden Spell", state.achievements.has("dream-draught") ? "Patronus resonance unlocked" : "Brew Dream Draught"],
    ["Secret Door", state.secretsUnlocked ? "The Room of Requirement is open" : "Reach Level 3"],
    ["Rare Artifact", state.level >= 4 ? "Memory prism stabilized" : "Earn more XP"],
  ];
  els.secretList.innerHTML = entries.map(([title, detail]) => `<button>${title}<small>${detail}</small></button>`).join("");
}

function unlockSecrets(reason) {
  if (state.secretsUnlocked) return;
  state.secretsUnlocked = true;
  if (state.secretGroup) state.secretGroup.visible = true;
  toast("Hidden room unlocked.");
  setGuide(reason);
  addXPOnce("secret-room-unlocked", 80, "Hidden room unlocked");
  updateNav();
  renderSecrets();
  saveState();
}

function addXP(amount, reason) {
  state.xp += amount;
  const oldLevel = state.level;
  state.level = Math.max(1, Math.floor(state.xp / 100) + 1);
  if (state.level > oldLevel) {
    toast(`Level ${state.level} reached.`);
    burstAt(camLook.clone(), state.house ? houses[state.house].colors[1] : 0xf8d77a, 200);
    renderSpells();
  } else if (reason) {
    toast(`+${amount} XP`);
  }
  checkUnlocks();
  updateHUD();
  saveState();
}

function addXPOnce(key, amount, reason) {
  if (state.achievements.has(key)) return;
  state.achievements.add(key);
  addXP(amount, reason);
}

function addAchievement(key) {
  if (!state.achievements.has(key)) {
    state.achievements.add(key);
    saveState();
  }
}

function checkUnlocks() {
  if (state.level >= 3 && !state.secretsUnlocked) {
    unlockSecrets("The castle opened a hidden path when you reached Level 3.");
  }
  renderSecrets();
}

function updateHUD() {
  els.levelLabel.textContent = `Level ${state.level}`;
  els.xpLabel.textContent = `${state.xp} XP`;
  els.xpFill.style.width = `${state.xp % 100}%`;
  els.audioButton.classList.toggle("active", !state.muted);
  els.qualityButton.classList.toggle("active", state.lowPower);
  updateNav();
}

function toast(message) {
  els.toast.textContent = message;
  els.toast.classList.remove("hidden");
  gsap.killTweensOf(els.toast);
  gsap.fromTo(els.toast, { y: -10, opacity: 0 }, { y: 0, opacity: 1, duration: 0.22, ease: "power2.out" });
  gsap.to(els.toast, { opacity: 0, y: -8, duration: 0.35, delay: 1.2, onComplete: () => els.toast.classList.add("hidden") });
}

function setGuide(message) {
  els.guideMessage.textContent = message;
}

function handleGuideQuestion(event) {
  event.preventDefault();
  const question = els.guideInput.value.trim().toLowerCase();
  if (!question) return;
  let answer = "The castle is listening. Try the map, brew a potion, inspect artifacts, or cast Lumos in the arena.";
  if (question.includes("spell") || question.includes("lumos")) {
    answer = "For spells, use the arena buttons, draw a tall rising line for Lumos, or speak Lumos with voice mode enabled.";
  } else if (question.includes("potion") || question.includes("brew")) {
    answer = "A strong first recipe is Moonstone, Lavender, and Starlight. The cauldron rewards clean combinations.";
  } else if (question.includes("project") || question.includes("artifact")) {
    answer = "The portfolio lives in Magical Artifacts. Each floating object opens a project panel.";
  } else if (question.includes("map")) {
    answer = "Open the Marauder's Map from the HUD. It reveals the hidden room after enough progress.";
  } else if (question.includes("house") || question.includes("sort")) {
    answer = "The Sorting Ceremony changes the UI aura and spell glow. Answer by instinct, not strategy.";
  } else if (question.includes("secret") || question.includes("locked")) {
    answer = "Secrets unlock at Level 3 or after the Dream Draught. Alohomora can open the door once you are ready.";
  }
  setGuide(answer);
  els.guideInput.value = "";
  playUiSound();
}

function toggleAudio() {
  state.muted = !state.muted;
  if (!audio && !state.muted) startAudio();
  if (audio) audio.master.gain.setTargetAtTime(state.muted ? 0 : 0.72, audio.ctx.currentTime, 0.04);
  updateHUD();
  saveState();
}

function toggleQuality() {
  state.lowPower = !state.lowPower;
  scene.fog.density = state.lowPower ? 0.021 : 0.016;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, state.lowPower ? 1.15 : 1.75));
  bloomPass.strength = state.lowPower ? 0.38 : 0.72;
  toast(state.lowPower ? "Low-poly mode enabled" : "High glow mode enabled");
  updateHUD();
}

function toggleVoice() {
  const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SpeechRecognition) {
    toast("Voice spells are not supported in this browser.");
    return;
  }
  if (!recognition) {
    recognition = new SpeechRecognition();
    recognition.continuous = true;
    recognition.interimResults = false;
    recognition.lang = "en-US";
    recognition.onresult = (event) => {
      const transcript = [...event.results]
        .slice(event.resultIndex)
        .map((result) => result[0].transcript.toLowerCase())
        .join(" ");
      if (transcript.includes("lumos")) castSpell("lumos");
      if (transcript.includes("expelliarmus")) castSpell("expelliarmus");
      if (transcript.includes("alohomora")) castSpell("alohomora");
      if (transcript.includes("protego") && state.level >= 2) castSpell("protego");
    };
    recognition.onend = () => {
      if (recognizing) recognition.start();
    };
  }
  recognizing = !recognizing;
  if (recognizing) {
    recognition.start();
    toast("Voice spells listening");
  } else {
    recognition.stop();
    toast("Voice spells paused");
  }
  els.voiceButton.classList.toggle("active", recognizing);
}

function handlePointerMove(event) {
  const x = event.clientX;
  const y = event.clientY;
  if (els.cursor) {
    els.cursor.style.transform = `translate(${x}px, ${y}px) rotate(-24deg)`;
  }
  pointerParallax.x = (x / window.innerWidth - 0.5) * 1.8;
  pointerParallax.y = (y / window.innerHeight - 0.5) * 1.1;
  addTrailPoint(x, y);

  if (dragging && dragStart) {
    const dx = (x - dragStart.x) / window.innerWidth;
    const dy = (y - dragStart.y) / window.innerHeight;
    dragOffset.x = THREE.MathUtils.clamp(dx * -8, -3.6, 3.6);
    dragOffset.y = THREE.MathUtils.clamp(dy * 5, -2.4, 2.4);
  }
}

function handlePointerDown(event) {
  if (!state.started || isUiEvent(event)) return;
  dragging = true;
  dragStart = { x: event.clientX, y: event.clientY };
}

function handlePointerUp(event) {
  if (!state.started || isUiEvent(event)) return;
  const moved = dragStart ? Math.hypot(event.clientX - dragStart.x, event.clientY - dragStart.y) : 999;
  dragging = false;
  dragStart = null;
  gsap.to(dragOffset, { x: 0, y: 0, duration: 0.8, ease: "power2.out" });
  if (moved < 8) raycastWorld(event);
}

function isUiEvent(event) {
  return Boolean(event.target.closest("button, a, input, .panel-shell, .modal, .map-overlay, #spellCanvas, .ingredient"));
}

function raycastWorld(event) {
  const rect = renderer.domElement.getBoundingClientRect();
  pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
  pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
  raycaster.setFromCamera(pointer, camera);
  const hits = raycaster.intersectObjects(interactiveObjects, true);
  if (!hits.length) return;
  let target = hits[0].object;
  while (target && !target.userData.kind) target = target.parent;
  if (!target) return;
  if (target.userData.kind === "character") revealCharacter(target.userData.id);
  if (target.userData.kind === "project") openProject(target.userData.id);
  if (target.userData.kind === "sorting") switchZone("sorting");
  if (target.userData.kind === "secretDoor") switchZone("secrets");
}

function handleWheel(event) {
  if (!state.started) return;
  event.preventDefault();
  scrollDepth = THREE.MathUtils.clamp(scrollDepth + event.deltaY * 0.006, -5.5, 8);
}

function addTrailPoint(x, y) {
  if (isMobile) return;
  trailPoints.push({ x, y, life: 1, size: 8 + Math.random() * 8 });
  if (trailPoints.length > 42) trailPoints.shift();
}

function resizeTrailCanvas() {
  const ratio = window.devicePixelRatio || 1;
  els.trailCanvas.width = window.innerWidth * ratio;
  els.trailCanvas.height = window.innerHeight * ratio;
  els.trailCanvas.getContext("2d").setTransform(ratio, 0, 0, ratio, 0, 0);
}

function renderTrail(delta) {
  if (isMobile) return;
  const ctx = els.trailCanvas.getContext("2d");
  ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
  for (let i = trailPoints.length - 1; i >= 0; i--) {
    const point = trailPoints[i];
    point.life -= delta * 1.8;
    if (point.life <= 0) {
      trailPoints.splice(i, 1);
      continue;
    }
    const gradient = ctx.createRadialGradient(point.x, point.y, 0, point.x, point.y, point.size);
    gradient.addColorStop(0, `rgba(255, 244, 168, ${point.life * 0.5})`);
    gradient.addColorStop(1, "rgba(255, 244, 168, 0)");
    ctx.fillStyle = gradient;
    ctx.beginPath();
    ctx.arc(point.x, point.y, point.size, 0, Math.PI * 2);
    ctx.fill();
  }
}

function updateCamera(delta) {
  const speed = (keys.has("shift") ? 8 : 4.3) * delta;
  if (keys.has("w")) walkOffset.z -= speed;
  if (keys.has("s")) walkOffset.z += speed;
  if (keys.has("a")) walkOffset.x -= speed;
  if (keys.has("d")) walkOffset.x += speed;
  walkOffset.x = THREE.MathUtils.clamp(walkOffset.x, -5, 5);
  walkOffset.z = THREE.MathUtils.clamp(walkOffset.z, -5, 5);

  if (keys.size && performance.now() - lastStep > 440) {
    playFootstep();
    lastStep = performance.now();
  }

  const base = camPosition.clone();
  const look = camLook.clone();
  const direction = look.clone().sub(base).normalize();
  const zoomed = base.clone().add(direction.multiplyScalar(scrollDepth));
  zoomed.x += walkOffset.x + dragOffset.x + pointerParallax.x;
  zoomed.y += dragOffset.y - pointerParallax.y * 0.25;
  zoomed.z += walkOffset.z;
  camera.position.lerp(zoomed, 1 - Math.pow(0.001, delta));

  const lookTarget = look.clone().add(new THREE.Vector3(walkOffset.x * 0.2 + pointerParallax.x, -pointerParallax.y, walkOffset.z * 0.2));
  camera.lookAt(lookTarget);
}

function animate() {
  animationFrame = requestAnimationFrame(animate);
  const delta = Math.min(clock.getDelta(), 0.033);
  const time = clock.elapsedTime;
  updateCamera(delta);
  updateWorld(time, delta);
  renderTrail(delta);
  composer.render();
}

function updateWorld(time, delta) {
  if (magicDust) {
    const positions = magicDust.geometry.attributes.position.array;
    const seeds = magicDust.geometry.attributes.seed.array;
    for (let i = 0; i < seeds.length; i++) {
      positions[i * 3 + 1] += Math.sin(time * 0.4 + seeds[i]) * delta * 0.12;
      positions[i * 3] += Math.sin(time * 0.25 + seeds[i]) * delta * 0.05;
    }
    magicDust.geometry.attributes.position.needsUpdate = true;
  }

  candles.forEach((candle) => {
    candle.position.y += Math.sin(time * 0.8 + candle.userData.seed) * delta * 0.08;
    const flicker = 0.72 + Math.sin(time * 9 + candle.userData.seed) * 0.18 + Math.random() * 0.08;
    candle.userData.flame.scale.y = flicker * 1.45;
    candle.userData.light.intensity = (state.lowPower ? 0.1 : 0.2) + flicker * 0.08;
  });

  holograms.forEach((item, index) => {
    item.rotation.y += delta * (0.15 + index * 0.012);
    item.position.y += Math.sin(time * 0.9 + index) * delta * 0.07;
    if (item.material?.opacity && item.userData.speed) {
      item.position.x += Math.sin(time * item.userData.speed + item.userData.seed) * delta * 0.14;
    }
  });

  floatingArtifacts.forEach((artifact, index) => {
    artifact.rotation.y += delta * (0.35 + index * 0.06);
    artifact.position.y += Math.sin(time * 1.2 + artifact.userData.seed) * delta * 0.22;
  });

  potionBubbles.forEach((bubble, index) => {
    const home = bubble.userData.home;
    bubble.position.y = home.y + Math.sin(time * 2.6 + bubble.userData.seed) * 0.2 + (index % 3) * 0.02;
    bubble.material.opacity = 0.42 + Math.sin(time * 4 + index) * 0.18;
  });

  updateBursts(delta);
}

function burstAt(origin, color = 0xf8d77a, count = 100) {
  const particleCount = state.lowPower ? Math.floor(count * 0.45) : count;
  const positions = new Float32Array(particleCount * 3);
  const velocities = [];
  for (let i = 0; i < particleCount; i++) {
    positions[i * 3] = origin.x;
    positions[i * 3 + 1] = origin.y;
    positions[i * 3 + 2] = origin.z;
    velocities.push(
      new THREE.Vector3(
        THREE.MathUtils.randFloatSpread(1.9),
        THREE.MathUtils.randFloat(0.1, 1.8),
        THREE.MathUtils.randFloatSpread(1.9)
      )
    );
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  const material = new THREE.PointsMaterial({
    color,
    size: 0.08,
    transparent: true,
    opacity: 1,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const points = new THREE.Points(geo, material);
  points.userData = { velocities, life: 1 };
  scene.add(points);
  burstSystems.push(points);
}

function updateBursts(delta) {
  for (let i = burstSystems.length - 1; i >= 0; i--) {
    const burst = burstSystems[i];
    const positions = burst.geometry.attributes.position.array;
    burst.userData.life -= delta * 1.35;
    for (let p = 0; p < burst.userData.velocities.length; p++) {
      const velocity = burst.userData.velocities[p];
      velocity.y -= delta * 0.6;
      positions[p * 3] += velocity.x * delta * 5;
      positions[p * 3 + 1] += velocity.y * delta * 5;
      positions[p * 3 + 2] += velocity.z * delta * 5;
    }
    burst.geometry.attributes.position.needsUpdate = true;
    burst.material.opacity = Math.max(0, burst.userData.life);
    if (burst.userData.life <= 0) {
      scene.remove(burst);
      burst.geometry.dispose();
      burst.material.dispose();
      burstSystems.splice(i, 1);
    }
  }
}

function onResize() {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
  composer.setSize(window.innerWidth, window.innerHeight);
  bloomPass.setSize(window.innerWidth, window.innerHeight);
  resizeTrailCanvas();
}

function triggerLightning(strength = 1) {
  gsap.fromTo(
    els.stormFlash,
    { backgroundColor: `rgba(210, 232, 255, ${0.36 * strength})` },
    { backgroundColor: "rgba(210, 232, 255, 0)", duration: 0.45, ease: "power2.out" }
  );
  playThunder();
}

function startAudio() {
  if (audio || state.muted) return;
  const AudioContext = window.AudioContext || window.webkitAudioContext;
  if (!AudioContext) return;
  const ctx = new AudioContext();
  const master = ctx.createGain();
  master.gain.value = state.muted ? 0 : 0.72;
  master.connect(ctx.destination);

  const delay = ctx.createDelay(1.2);
  const feedback = ctx.createGain();
  delay.delayTime.value = 0.28;
  feedback.gain.value = 0.23;
  delay.connect(feedback);
  feedback.connect(delay);
  delay.connect(master);

  const windBuffer = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
  const windData = windBuffer.getChannelData(0);
  for (let i = 0; i < windData.length; i++) windData[i] = Math.random() * 2 - 1;
  const wind = ctx.createBufferSource();
  wind.buffer = windBuffer;
  wind.loop = true;
  const windFilter = ctx.createBiquadFilter();
  windFilter.type = "lowpass";
  windFilter.frequency.value = 540;
  const windGain = ctx.createGain();
  windGain.gain.value = 0.1;
  wind.connect(windFilter);
  windFilter.connect(windGain);
  windGain.connect(master);
  wind.start();

  const hum = ctx.createOscillator();
  hum.type = "sine";
  hum.frequency.value = 74;
  const humGain = ctx.createGain();
  humGain.gain.value = 0.032;
  hum.connect(humGain);
  humGain.connect(master);
  hum.start();

  audio = { ctx, master, delay, wind, windGain, hum };
  startOriginalMusicLoop();
  scheduleThunder();
}

function startOriginalMusicLoop() {
  if (!audio) return;
  const notes = [523.25, 659.25, 783.99, 987.77, 880, 659.25, 587.33, 783.99];
  let index = 0;
  audio.musicTimer = setInterval(() => {
    if (!audio || state.muted) return;
    const note = notes[index % notes.length] * (index % 7 === 0 ? 0.5 : 1);
    playBell(note, 0.82, 0.055);
    index += 1;
  }, 1100);
}

function scheduleThunder() {
  if (!audio) return;
  const delay = THREE.MathUtils.randInt(9000, 18000);
  audio.thunderTimer = setTimeout(() => {
    if (state.started) triggerLightning(THREE.MathUtils.randFloat(0.35, 0.85));
    scheduleThunder();
  }, delay);
}

function playBell(freq, duration = 0.55, volume = 0.06) {
  if (!audio || state.muted) return;
  const { ctx, master, delay } = audio;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = "triangle";
  osc.frequency.value = freq;
  gain.gain.setValueAtTime(0, ctx.currentTime);
  gain.gain.linearRampToValueAtTime(volume, ctx.currentTime + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + duration);
  osc.connect(gain);
  gain.connect(master);
  gain.connect(delay);
  osc.start();
  osc.stop(ctx.currentTime + duration + 0.04);
}

function playSpellSound(id) {
  if (!audio || state.muted) return;
  const map = {
    lumos: [620, 1240, 0.35],
    expelliarmus: [180, 720, 0.42],
    alohomora: [360, 910, 0.5],
    protego: [240, 540, 0.6],
    patronus: [740, 1480, 0.85],
  };
  const [start, end, duration] = map[id] || [420, 880, 0.4];
  sweep(start, end, duration, 0.11);
}

function playPortalSound() {
  sweep(160, 720, 0.5, 0.07);
}

function playRevealSound() {
  playBell(987.77, 0.8, 0.08);
  playBell(1318.51, 0.9, 0.045);
}

function playPotionSound() {
  sweep(180, 340, 0.38, 0.09);
  playBell(698.46, 0.45, 0.05);
}

function playLockedSound() {
  sweep(190, 120, 0.22, 0.08);
}

function playUiSound() {
  playBell(1046.5, 0.25, 0.035);
}

function playFootstep() {
  if (!audio || state.muted) return;
  const { ctx, master } = audio;
  const buffer = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 0.08), ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length);
  const source = ctx.createBufferSource();
  const filter = ctx.createBiquadFilter();
  const gain = ctx.createGain();
  const panner = ctx.createPanner();
  panner.panningModel = "HRTF";
  panner.distanceModel = "inverse";
  panner.positionX.value = walkOffset.x;
  panner.positionY.value = 0;
  panner.positionZ.value = walkOffset.z - 2;
  filter.type = "lowpass";
  filter.frequency.value = 300;
  gain.gain.value = 0.035;
  source.buffer = buffer;
  source.connect(filter);
  filter.connect(gain);
  gain.connect(panner);
  panner.connect(master);
  source.start();
}

function playThunder() {
  if (!audio || state.muted) return;
  const { ctx, master } = audio;
  const duration = 1.2;
  const buffer = ctx.createBuffer(1, Math.floor(ctx.sampleRate * duration), ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) {
    const fade = Math.pow(1 - i / data.length, 2);
    data[i] = (Math.random() * 2 - 1) * fade;
  }
  const source = ctx.createBufferSource();
  const filter = ctx.createBiquadFilter();
  const gain = ctx.createGain();
  filter.type = "lowpass";
  filter.frequency.value = 130;
  gain.gain.value = 0.18;
  source.buffer = buffer;
  source.connect(filter);
  filter.connect(gain);
  gain.connect(master);
  source.start();
}

function sweep(start, end, duration, volume) {
  if (!audio || state.muted) return;
  const { ctx, master, delay } = audio;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = "sawtooth";
  osc.frequency.setValueAtTime(start, ctx.currentTime);
  osc.frequency.exponentialRampToValueAtTime(Math.max(end, 1), ctx.currentTime + duration);
  gain.gain.setValueAtTime(0.0001, ctx.currentTime);
  gain.gain.linearRampToValueAtTime(volume, ctx.currentTime + 0.03);
  gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + duration);
  osc.connect(gain);
  gain.connect(master);
  gain.connect(delay);
  osc.start();
  osc.stop(ctx.currentTime + duration + 0.04);
}

function onBeforeUnload() {
  cancelAnimationFrame(animationFrame);
  if (audio?.musicTimer) clearInterval(audio.musicTimer);
  if (audio?.thunderTimer) clearTimeout(audio.thunderTimer);
}

window.addEventListener("beforeunload", onBeforeUnload);
