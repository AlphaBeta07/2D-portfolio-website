export interface ProjectEntry {
  slug: string;
  title: string;
  tagline: string;
  category: string;
  description: string;
  tech: string[];
  image: string;
  gallery?: string[];
  liveUrl?: string;
  githubUrl?: string;
  highlights: string[];
  featured?: boolean;
  isBlueprint?: boolean;
}

export interface ExperienceEntry {
  role: string;
  company: string;
  period: string;
  type: 'internship' | 'freelance' | 'leadership';
  points: string[];
}

export interface AchievementEntry {
  title: string;
  event: string;
  year: string;
  badge: string;
}

export interface SkillGroup {
  group: string;
  color: string;
  items: { name: string; tag: string }[];
}

export interface ChapterMeta {
  id: number;
  num: string;
  title: string;
  shortTitle: string;
  subtitle: string;
  position: [number, number]; // [x, z] in world space
  triggerRadius: number;
  photoRadius: number; // color splash radius when unlocked
  stampLabel: string;
  spreadIndex: number; // 0-indexed spread in 18-page scrapbook (spread 0 = pages 1-2)
  accentColor: string;
  skyTint: string;
  dioramaCaption: string;
  stickerEmoji: string;
}

export const PROFILE = {
  name: 'Anish Landage',
  fullName: 'Anish Sachin Landage',
  shortTitle: "Anish's Timeline",
  role: 'AI/ML Engineer · Software Developer · Creative Technologist',
  location: 'Ichalkaranji, Maharashtra, India',
  email: 'anishlandage007@gmail.com',
  phone: '+91 72190 54105',
  phoneHref: 'tel:+917219054105',
  linkedin: 'https://www.linkedin.com/in/anish-landage-774511298/',
  github: 'https://github.com/AlphaBeta07',
  portfolio: 'https://anishlandage.fun/',
  resumePath: '/AnishLandageResume.pdf',
  college: "DKTE Society's Textile & Engineering Institute",
  degree: 'B.Tech in Artificial Intelligence and Machine Learning',
  eduPeriod: 'Aug 2023 – Present',
  summary:
    'I am an Artificial Intelligence and Machine Learning engineering student with hands-on experience developing full-stack applications, computer vision utilities, generative AI assistants, and interactive 3D web experiences. I enjoy turning complex ideas into fast, tactile, real-world software.',
  interests: [
    'Computer Vision & Image Metrology',
    'Generative AI, RAG & Agentic Workflows',
    'Interactive 3D Graphics & Creative Coding',
    'Embedded Robotics & IoT Hardware',
  ],
  goals:
    'Building impactful AI-first software products that blend reliable backend engineering with memorable, human-centered interfaces.',
  hobbies: ['Listening to music', 'Watching movies', 'Traveling', '3D & Robotics tinkering'],
  portrait: '/profile.jpg',
  altPortrait: '/anishmain.png',
};

export const SELFIE_BOOTH_POS: [number, number] = [-12.5, 9.5];

export const CHAPTERS: ChapterMeta[] = [
  {
    id: 1,
    num: '01',
    title: 'Introduction',
    shortTitle: 'Intro',
    subtitle: 'Where it starts',
    position: [-16, -24],
    triggerRadius: 24,
    photoRadius: 34,
    stampLabel: 'CHAPTER 01',
    spreadIndex: 1, // pages 3-4
    accentColor: '#dc2626',
    skyTint: '#0d2b38',
    dioramaCaption: 'Ichalkaranji stepped terrace, hillside cottages & Sahyadri peak',
    stickerEmoji: '🏔',
  },
  {
    id: 2,
    num: '02',
    title: 'About Me',
    shortTitle: 'About',
    subtitle: 'DKTE · B.Tech AIML',
    position: [-88, -66],
    triggerRadius: 28,
    photoRadius: 40,
    stampLabel: 'CHAPTER 02',
    spreadIndex: 2, // pages 5-6
    accentColor: '#2563eb',
    skyTint: '#3e2336',
    dioramaCaption: 'DKTE multi-wing brick campus, clock tower, gate & basketball court',
    stickerEmoji: '🎓',
  },
  {
    id: 3,
    num: '03',
    title: 'Projects',
    shortTitle: 'Projects',
    subtitle: 'AI, Vision & Web',
    position: [-18, -134],
    triggerRadius: 30,
    photoRadius: 42,
    stampLabel: 'CHAPTER 03',
    spreadIndex: 3, // pages 7-8 (all 8 projects)
    accentColor: '#059669',
    skyTint: '#2b5876',
    dioramaCaption: 'Domed Expo Pavilion, live screenshot billboards, PuneBus & Quaddle',
    stickerEmoji: '🚀',
  },
  {
    id: 4,
    num: '04',
    title: 'Experience',
    shortTitle: 'Work',
    subtitle: 'Roles & Honors',
    position: [74, -108],
    triggerRadius: 28,
    photoRadius: 40,
    stampLabel: 'CHAPTER 04',
    spreadIndex: 4, // pages 9-10 (spans 9-12)
    accentColor: '#d97706',
    skyTint: '#3a536b',
    dioramaCaption: 'Career tower crane, pavilion kiosks, site office & trophy podium',
    stickerEmoji: '🏆',
  },
  {
    id: 5,
    num: '05',
    title: 'Skills',
    shortTitle: 'Skills',
    subtitle: 'Stack & Craft',
    position: [108, -32],
    triggerRadius: 28,
    photoRadius: 38,
    stampLabel: 'CHAPTER 05',
    spreadIndex: 6, // pages 13-14 (all 5 skill groups)
    accentColor: '#7c3aed',
    skyTint: '#3c1f2e',
    dioramaCaption: 'Neon AI skyline, orbiting skill totems & giant controller monolith',
    stickerEmoji: '⚡',
  },
  {
    id: 6,
    num: '06',
    title: 'Contact',
    shortTitle: 'Contact',
    subtitle: 'Say hello anytime',
    position: [86, 42],
    triggerRadius: 26,
    photoRadius: 38,
    stampLabel: 'CHAPTER 06',
    spreadIndex: 7, // pages 15-16
    accentColor: '#06b6d4',
    skyTint: '#240c36',
    dioramaCaption: 'Flip-phone monolith, torii gate, arched footbridge & koi pond',
    stickerEmoji: '☎',
  },
];

export const PROJECTS: ProjectEntry[] = [
  {
    slug: 'threadcounty',
    title: 'ThreadCounty',
    tagline: 'Automated fabric thread counting via computer vision',
    category: 'Computer Vision · Textile Metrology · Flask SaaS',
    description:
      'Computer vision-based web platform for automated warp and weft thread counting from uploaded fabric images. Uses OpenCV preprocessing, FFT spectral frequency analysis, and K-Means clustering to automate textile quality inspection with downloadable PDF inspection reports.',
    tech: ['Python', 'OpenCV', 'Flask', 'NumPy', 'SciPy', 'Scikit-learn', 'ReportLab', 'Supabase'],
    image: '/threadcountymain.png',
    gallery: ['/threadcountyabout1.png', '/threadcountyabout2.png', '/threadcountyabout3.png'],
    liveUrl: 'https://threadcounty.pythonanywhere.com/',
    highlights: [
      'Automated warp & weft density counting from raw fabric photos',
      'FFT frequency-domain filtering paired with K-Means clustering',
      'Generates structured downloadable PDF inspection reports via ReportLab',
    ],
    featured: true,
  },
  {
    slug: 'punebus',
    title: 'PuneBus',
    tagline: 'Multimodal Pune & PCMC transit planner with Gemini AI',
    category: 'Public Transit · Geospatial Web · Gemini AI',
    description:
      'Map-first public transportation platform unifying PMPML buses, Pune Metro (Purple & Aqua Lines), and walking routes. Tracks 1,300+ active buses via GTFS-Realtime, calculates verified official fares, and integrates "Ask PuneBus AI" backed by Gemini tool-calling.',
    tech: ['Python', 'FastAPI', 'Gemini API', 'MapLibre GL JS', 'GTFS-RT', 'OpenTripPlanner', 'Valhalla', 'SQLite', 'Docker'],
    image: '/punebus1.png',
    gallery: ['/punebus2.png', '/punebus3.png', '/punebus4.png'],
    liveUrl: 'https://punebus.onrender.com/',
    highlights: [
      'Tracks 1,300+ PMPML buses across 689 routes & 7,011 stops with live GPS',
      'Grounded Gemini AI trip assistant connected to 9 verified transit tools',
      'Verified stage-based PMPML & 28×28 Pune Metro Token/NCMC fare engines',
    ],
    featured: true,
  },
  {
    slug: 'textileguru',
    title: 'TextileGuru',
    tagline: 'Freelance textile e-learning digital platform',
    category: 'Full-Stack EdTech · Freelance Client Build',
    description:
      'Custom e-learning platform built as a freelance developer for textile students, featuring structured lessons, responsive interactive learning modules, REST APIs, and optimized UX for smoother study performance.',
    tech: ['React.js', 'Node.js', 'Express.js', 'MongoDB', 'REST APIs'],
    image: '/bg2.png',
    highlights: [
      'Structured lesson modules tailored specifically for textile engineering students',
      'Full MERN stack REST architecture with responsive mobile reading layouts',
      'Improved page performance and overall student engagement',
    ],
    featured: true,
    isBlueprint: true,
  },
  {
    slug: 'camassis',
    title: 'CamAssis',
    tagline: 'On-device AI photography & ghost-pose camera app',
    category: 'Computer Vision · React Native · Mobile',
    description:
      'Retro-pixel AI photography assistant using on-device MediaPipe 33-point pose landmark detection and transparent ghost-pose overlays so photographers can discover, align, and recreate poses with zero cloud photo uploads.',
    tech: ['React Native', 'Expo SDK 58', 'TypeScript', 'MediaPipe', 'Tailwind CSS'],
    image: '/camassis1.png',
    gallery: ['/camassis2.png', '/camassis3.png', '/camassis4.png'],
    liveUrl: 'https://camassis.vercel.app/',
    highlights: [
      'Real-time 33-point body landmark extraction directly on device',
      'Custom pose guide generator from any phone gallery photo',
      '100% private local storage via Expo MediaLibrary & SecureStore',
    ],
  },
  {
    slug: 'quaddle',
    title: 'Quaddle',
    tagline: 'Open-source 3D-printed quadruped robot dog',
    category: 'Robotics · Embedded C++ · IoT · CAD',
    description:
      'Accessible 1-DOF mechanical linkage quadruped robot dog driven by SG90 micro servos and an ESP32/ESP8266 microcontroller, complete with an onboard Wi-Fi web controller, native Android APK, and Blender-modeled 3D-printable chassis.',
    tech: ['ESP32 / ESP8266', 'C++ / Arduino', 'SG90 Servos', 'Blender CAD', 'Android APK', 'SoftAP Wi-Fi'],
    image: '/quaddledemo.gif',
    gallery: ['/quaddleabout1.jpg', '/quaddleschematic.png', '/quaddlewebui.jpeg'],
    githubUrl: 'https://github.com/AlphaBeta07/Quaddle/',
    highlights: [
      'Ingenious 1-DOF per leg linkage without heavy inverse kinematics math',
      'Onboard browser control dashboard + dedicated Android controller APK',
      'Autonomous idle tail-wagging & expressive dual-LED eye status feedback',
    ],
  },
  {
    slug: 'notespathv',
    title: 'NotesPathv',
    tagline: 'Distraction-free academic study notes hub',
    category: 'EdTech · Next.js · TypeScript',
    description:
      'Clean, responsive academic resource hub organized by subjects, units, and topics so engineering students can revise concepts rapidly with dark mode support and crisp transitions.',
    tech: ['Next.js', 'TypeScript', 'Tailwind CSS', 'Framer Motion', 'Lucide React'],
    image: '/notespathvmain.png',
    gallery: ['/notespathvabout1.png', '/notespathvabout2.png', '/notespathvabout3.png'],
    liveUrl: 'https://notespathv.vercel.app/',
    highlights: [
      'Subject → Unit → Topic structured notes discovery',
      'Responsive desktop/tablet/mobile reading ergonomics with theme toggle',
      'High-performance Next.js architecture with animated navigation',
    ],
  },
  {
    slug: 'opencat',
    title: 'OpenCat',
    tagline: 'Programmable quadruped robot cat framework',
    category: 'Robotics · Inverse Kinematics · AI',
    description:
      'Open-source quadruped robotics implementation exploring Arduino/Raspberry Pi control, servo kinematics, MPU6050 IMU balance feedback, and STEM-ready AI/computer vision extensions.',
    tech: ['Arduino', 'Raspberry Pi', 'C/C++', 'Python', 'IMU (MPU6050)', 'OpenCV'],
    image: '/opencatmain.png',
    gallery: ['/opencatabout1.png', '/opencatabout2.png', '/opencatabout3.png'],
    githubUrl: 'https://github.com/AlphaBeta07/opencat',
    highlights: [
      'Coordinated walking, trotting, turning & balancing gaits',
      'Modular sensor architecture supporting IMU & vision modules',
      'Open-source Python & C++ firmware for robotics learning',
    ],
  },
  {
    slug: '3d-room',
    title: '3D Room & Environment',
    tagline: 'Interactive WebGL 3D portfolio experiments',
    category: 'Three.js · R3F · Creative Coding',
    description:
      'Earlier interactive 3D room and environment showcase built with React Three Fiber, Drei, GSAP, and Lenis — exploring spatial storytelling, camera choreography, and dark studio lighting.',
    tech: ['React', 'Next.js', 'Three.js', 'React Three Fiber', 'Drei', 'GSAP'],
    image: '/3droommain.png',
    gallery: ['/3denportmain.png', '/3droomabout2.png'],
    liveUrl: 'https://anishlandage3d.netlify.app/',
    highlights: [
      'Spatial 3D project showcase with interactive object exploration',
      'Smooth camera choreography powered by GSAP & R3F',
      'Foundation leading directly into this full-world storytelling adventure',
    ],
  },
];

export const EXPERIENCE: ExperienceEntry[] = [
  {
    role: 'Google Student Ambassador',
    company: 'Google Student Ambassador Program',
    period: 'June 2026 – Dec 2026',
    type: 'leadership',
    points: [
      'Represent Google on campus promoting AI, Cloud, Android, and developer technologies through workshops, events, and community initiatives.',
      'Organize coding sessions and hackathons while mentoring peers and connecting students with Google learning resources.',
    ],
  },
  {
    role: 'GeeksforGeeks Campus Mantri',
    company: 'GeeksforGeeks',
    period: 'June 2026 – Dec 2026',
    type: 'leadership',
    points: [
      'Lead coding culture, competitive programming, DSA workshops, and contests across the campus community.',
      'Mentor aspiring developers and connect students with technical resources and career growth programs.',
    ],
  },
  {
    role: 'Full Stack Development Intern',
    company: 'Sysslan IT Solutions',
    period: 'May 2026 – June 2026',
    type: 'internship',
    points: [
      'Building scalable full-stack applications and integrating modern web technologies for production workflows.',
      'Collaborating end-to-end on real-world projects from feature design through deployment.',
    ],
  },
  {
    role: 'Frontend Development Intern',
    company: 'CodeAlpha',
    period: 'May 2026 – June 2026',
    type: 'internship',
    points: [
      'Developed responsive web applications with reusable UI components and smooth user experiences.',
      'Delivered project-driven frontend interfaces focused on accessibility and performance.',
    ],
  },
  {
    role: 'Gen AI Intern',
    company: 'Sunbeam Infotech',
    period: 'Dec 2025 – Jan 2026',
    type: 'internship',
    points: [
      'Built a full-stack Generative AI chatbot using Streamlit, ChromaDB vector search, web scraping, and LLM integration.',
      'Strengthened applied prompt engineering, retrieval accuracy, and end-to-end AI deployment workflows.',
    ],
  },
  {
    role: 'Technical Director',
    company: 'AISA (AI Student Association)',
    period: 'Aug 2025 – July 2026',
    type: 'leadership',
    points: [
      'Led website development, backend systems, and technical operations for the AI student association at DKTE.',
    ],
  },
  {
    role: 'Freelance Developer',
    company: 'TextileGuru',
    period: 'Mar 2025 – Apr 2025',
    type: 'freelance',
    points: [
      'Developed an e-learning platform for textile students using React.js, Node.js, Express.js, MongoDB, and REST APIs.',
      'Enhanced responsive UI/UX, page performance, and learner engagement.',
    ],
  },
];

export const ACHIEVEMENTS: AchievementEntry[] = [
  {
    title: 'Winner — Best Innovation',
    event: 'Shark Tank (MANEDGE 2026)',
    year: '2026',
    badge: '1ST',
  },
  {
    title: '2nd Runner-Up — Paper Presentation',
    event: 'Textvision & Fashionova 2026',
    year: '2026',
    badge: '3RD',
  },
  {
    title: 'Gemini 4 Sprints Participant',
    event: 'GDG Cloud Pune × Google DeepMind & Google Cloud',
    year: '2026',
    badge: 'AI',
  },
  {
    title: 'National Paper Presentations',
    event: 'TEXQUEST 2026 (ICT Mumbai) & VASTRA 2026 (VJTI Mumbai)',
    year: '2026',
    badge: 'NAT',
  },
  {
    title: 'Winner — Startx',
    event: 'Textvision & Fashionova 2025',
    year: '2025',
    badge: 'WIN',
  },
];

export const SKILL_GROUPS: SkillGroup[] = [
  {
    group: 'Languages',
    color: '#dc2626',
    items: [
      { name: 'Python', tag: 'CORE' },
      { name: 'JavaScript', tag: 'WEB' },
      { name: 'TypeScript', tag: 'WEB' },
      { name: 'C / C++', tag: 'SYS' },
      { name: 'Java', tag: 'OOP' },
      { name: 'C#', tag: '.NET' },
    ],
  },
  {
    group: 'Frontend & Creative 3D',
    color: '#2563eb',
    items: [
      { name: 'React', tag: 'UI' },
      { name: 'Next.js', tag: 'SSR' },
      { name: 'Three.js / R3F', tag: '3D' },
      { name: 'Tailwind CSS', tag: 'CSS' },
      { name: 'React Native', tag: 'APP' },
      { name: 'GSAP', tag: 'FX' },
    ],
  },
  {
    group: 'Backend & Databases',
    color: '#059669',
    items: [
      { name: 'Node.js', tag: 'API' },
      { name: 'Flask', tag: 'PY' },
      { name: 'FastAPI', tag: 'PY' },
      { name: 'MongoDB', tag: 'NoSQL' },
      { name: 'SQL / MySQL', tag: 'DB' },
      { name: 'Supabase', tag: 'BaaS' },
    ],
  },
  {
    group: 'AI / ML & Vision',
    color: '#7c3aed',
    items: [
      { name: 'Machine Learning', tag: 'ML' },
      { name: 'Deep Learning', tag: 'DL' },
      { name: 'OpenCV', tag: 'CV' },
      { name: 'Generative AI', tag: 'LLM' },
      { name: 'Agentic AI', tag: 'MCP' },
      { name: 'RAG & ChromaDB', tag: 'VEC' },
    ],
  },
  {
    group: 'DevOps & Workflow',
    color: '#d97706',
    items: [
      { name: 'Git & GitHub', tag: 'VCS' },
      { name: 'Docker', tag: 'OPS' },
      { name: 'CI/CD', tag: 'AUTO' },
      { name: 'AWS / Vercel', tag: 'CLOUD' },
      { name: 'Render / Railway', tag: 'HOST' },
      { name: 'Postman', tag: 'REST' },
    ],
  },
];

export const ORBITING_SKILL_TOTEMS = [
  { name: 'Python', color: '#3776ab' },
  { name: 'TS / JS', color: '#3178c6' },
  { name: 'React', color: '#0ea5e9' },
  { name: 'Next.js', color: '#111827' },
  { name: 'Node.js', color: '#16a34a' },
  { name: 'Flask', color: '#334155' },
  { name: 'OpenCV', color: '#e11d48' },
  { name: 'GenAI', color: '#7c3aed' },
  { name: 'RAG', color: '#9333ea' },
  { name: 'Docker', color: '#0284c7' },
  { name: 'MongoDB', color: '#15803d' },
  { name: 'SQL', color: '#d97706' },
];
