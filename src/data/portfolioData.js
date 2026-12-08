export const PORTFOLIO_CONFIG = {
  brandName: 'Carlos',
  roleBadgeTitle: 'INTERACTIVE PORTFOLIO',
  roleBadgeSubtitle: 'CREATIVE DEV & 3D · 2026',
  leftHeadlineTop: 'Creative',
  leftHeadlineBottom: 'Code',
  rightHeadlineTop: 'Motion',
  rightHeadlineBottom: 'Craft',
  description:
    'Crafting expressive web experiences, real-time WebGL worlds, and tactile interfaces — engineered with precision and play.',
  primaryCtaLabel: 'Explore Work',
  contactBtnLabel: 'Contact Us',
  email: 'hello@carlos.studio',
  location: 'Available Worldwide · Remote',
  socials: [
    { label: 'GitHub', url: 'https://github.com' },
    { label: 'LinkedIn', url: 'https://linkedin.com' },
    { label: 'Dribbble', url: 'https://dribbble.com' },
  ],
};

export const MODEL_CONFIG = {
  // Default humanoid .glb inside public/models/
  humanoidUrl: '/models/hatsune_miku_-_idle_animation.glb',
  targetHeight: 2.75,
  verticalOffset: -0.08,
  // Cursor look-at sensitivity (radians)
  headMaxYaw: 0.55,
  headMaxPitch: 0.34,
  bodyMaxYaw: 0.16,
  bodyMaxPitch: 0.08,
};

export const FLAVOR_THEMES = {
  emerald: {
    id: 'emerald',
    title: 'Emerald Lab',
    subtitle: 'Hatsune Miku · 2026',
    modelUrl: '/models/hatsune_miku_-_idle_animation.glb',
    accentShape: 'crystal',
    colors: {
      inner: '#0b8a78',
      mid: '#044e3b',
      outer: '#011411',
      glow: 'rgba(16, 185, 129, 0.14)',
      lightHex: 0x34d399,
      rimHex: 0xfbcfe8,
      propHex: 0x10b981,
    },
    projectSummary:
      'Spatial product showcase combining real-time GLSL refraction, GSAP choreography, and 60fps cursor physics.',
    tags: ['React', 'Three.js', 'GSAP', 'GLSL'],
  },
  cobalt: {
    id: 'cobalt',
    title: 'Cobalt Pulse',
    subtitle: 'Kasane Teto · 2026',
    modelUrl: '/models/kasane_teto_-_anime_punk_style_model.glb',
    accentShape: 'orb',
    colors: {
      inner: '#0b4f8a',
      mid: '#04294e',
      outer: '#010c14',
      glow: 'rgba(56, 189, 248, 0.14)',
      lightHex: 0x38bdf8,
      rimHex: 0xfbcfe8,
      propHex: 0x60a5fa,
    },
    projectSummary:
      'Interactive humanoid avatar interface with bone-driven gaze tracking, glassmorphic HUD, and fluid state transitions.',
    tags: ['React', 'WebGL', 'Rigging', 'UI/UX'],
  },
};

export const NAV_ITEMS = [
  { id: 'home', label: 'Home' },
  { id: 'projects', label: 'Projects' },
  { id: 'skills', label: 'Skills' },
  { id: 'about', label: 'About' },
  { id: 'reviews', label: 'Reviews' },
];

export const PROJECTS_LIST = [
  {
    title: 'Emerald Lab — Spatial 3D Hero',
    category: 'WebGL / Creative Dev',
    year: '2026',
    description:
      'Full-viewport interactive showcase with real-time cursor parallax, force-field physics, and choreographed GSAP state transitions.',
    stack: ['React', 'Three.js', 'GSAP', 'Custom Shaders'],
  },
  {
    title: 'Cobalt Pulse — Avatar Gaze Engine',
    category: 'Character Rigging / UX',
    year: '2026',
    description:
      'Bone-aware GLB loader that automatically binds head, neck, and spine kinematics to pointer coordinates with natural damping.',
    stack: ['Three.js', 'GLTFLoader', 'Draco', 'CSS Glassmorphism'],
  },
  {
    title: 'Prism Audio — Reactive Visualizer',
    category: 'Audio / Motion Design',
    year: '2025',
    description:
      'Browser-based frequency analyzer driving procedural particle fields and iridescent surface materials at 120Hz.',
    stack: ['Web Audio API', 'React', 'GLSL', 'Vite'],
  },
];

export const SKILLS_LIST = [
  { group: 'Frontend & Motion', items: ['React 18/19', 'GSAP', 'CSS Glassmorphism', 'TypeScript', 'Vite'] },
  { group: '3D & Creative Coding', items: ['Three.js', 'GLTF / GLB Rigging', 'GLSL Shaders', 'Blender', 'WebGL'] },
  { group: 'Product & Design', items: ['Interactive Prototyping', 'Micro-interactions', 'Typography', 'UI Systems'] },
];

export const REVIEWS_LIST = [
  {
    quote:
      'Turned a complex 3D product concept into a butter-smooth browser experience that immediately hooked every visitor.',
    author: 'Elena Vance',
    role: 'Creative Director, Studio North',
  },
  {
    quote:
      'Rare blend of visual taste and engineering depth — the cursor interactions and motion timing felt effortless.',
    author: 'Marcus Chen',
    role: 'Founder, Kinetic Labs',
  },
];
