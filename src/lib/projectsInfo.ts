export const portfolioItems = [
  {
    slug: 'punebus',
    text: 'PuneBus',
    image: '/punebus1.png',
    tagline: 'Pune & PCMC Multimodal Transit',
    mainTagline: 'PMPML BUS · PUNE METRO · WALKING · GEMINI AI',
    category: 'Public Transit / Artificial Intelligence / Geospatial Web Platform',
    aboutPics: [
      '/punebus1.png',
      '/punebus2.png',
      '/punebus3.png',
      '/punebus4.png',
      '/punebus5.png',
      '/punebus6.png',
      '/punebus7.png',
      '/punebus8.png',
      '/punebus9.png',
      '/punebus10.png',
    ],
    description:
      'PuneBus is an intelligent public transportation platform designed to simplify commuting across Pune and Pimpri-Chinchwad (PCMC). It integrates PMPML buses, Pune Metro, and walking routes into a unified journey-planning experience. Built around a map-first geospatial architecture with GTFS schedules, live fleet GPS telemetry, OpenTripPlanner, and Valhalla pedestrian routing, the platform provides real-time bus tracking, interactive route visualization, nearby bus stop discovery, destination-based search, verified official fare information, saved journeys, and AI-powered travel assistance using the Gemini API.',
    link: 'https://github.com/AlphaBeta07/PuneBus',
    more: ['/portfolio/camassis', '/portfolio/quaddle'],
    moreImgs: ['/camassis1.png', '/quaddledemo.gif'],

    features: [
      {
        title: 'Unified Multimodal Journey Planner',
        description:
          'Plans end-to-end commutes combining PMPML buses, Pune Metro (Purple & Aqua Lines), and OSM pedestrian walking segments, sortable by Fastest, Cheapest, Least Walk, Fewest Transfers, and Earliest arrival.',
      },
      {
        title: 'Real-Time PMPML Fleet Tracking',
        description:
          'Tracks 1,300+ active PMPML buses via Chartr and GTFS-Realtime feeds with smooth coordinate interpolation, strict GPS freshness checks (Live, Delayed, Scheduled), and AC / Non-AC / fleet filters.',
      },
      {
        title: 'Gemini AI Travel Assistant',
        description:
          'Natural-language conversational trip assistant ("Ask PuneBus AI") built on the Gemini API with 9 controlled backend tools so every stop, timetable, and fare answer comes strictly from verified transit routers.',
      },
      {
        title: 'Interactive Vector Map & 3D Isometric Buses',
        description:
          'MapLibre GL JS interface featuring custom WebGL2 3D isometric bus sprites, multi-route lane bundling, selectable Default, Satellite, Transit, and Traffic styles, plus Dark Map mode.',
      },
      {
        title: 'Network Explorer & Destination Search',
        description:
          'Instant search across 689 directional PMPML routes, 7,011 stops, 28 operational Pune Metro stations, major IT parks (Hinjawadi, Magarpatta, Kharadi), vehicle numbers (MH12 / MH14), and landmarks.',
      },
      {
        title: 'Verified PMPML & Metro Fare Engine',
        description:
          'Official stage-based PMPML fare calculator (including senior concessions) and 28x28 Pune Metro Token/QR & NCMC (-10%) fare calculator verified against published authority charts.',
      },
      {
        title: 'Nearby Stop & Pedestrian Walk Discovery',
        description:
          'Progressive spatial radius search (500 m to 2 km) identifying nearest bus stops and Metro stations with turn-by-turn Valhalla/OSRM footpath routing and predicted arrival times.',
      },
      {
        title: 'Saved Journeys & Quick Commute Templates',
        description:
          'Save frequent daily itineraries for one-tap access alongside curated commute presets such as Swargate to Hinjawadi IT Park and Deccan Gymkhana to Viman Nagar.',
      },
      {
        title: 'Bidirectional Route & Stop Rail View',
        description:
          'Inspect road-snapped route polylines with directional chevrons, UP/DOWN two-rail stop diagrams, first/last bus timings, and 24-hour departure frequency charts.',
      },
      {
        title: 'Mobile-First PWA & Offline Resilience',
        description:
          'Responsive multi-snap bottom sheets (320px to 1920px+) paired with an installable Progressive Web App shell and service worker caching for static transit schedules.',
      },
    ],

    technologies: [
      {
        title: 'Python & FastAPI',
        description:
          'High-performance async REST and GeoJSON API backend handling live fleet ingestion, spatial proximity queries, fare calculation, and AI tool orchestration.',
      },
      {
        title: 'Gemini API (google-genai)',
        description:
          'Powers the grounded conversational journey assistant with structured schemas, automatic fallback models, and real-time transit router function calling.',
      },
      {
        title: 'MapLibre GL JS & WebGL2',
        description:
          'Renders fullscreen vector and satellite maps, custom 3D isometric bus sprites, multi-route cables, and layered transit overlays.',
      },
      {
        title: 'JavaScript (ES6) & CSS3',
        description:
          'Responsive consumer UI featuring draggable bottom sheets, multi-mode transit cards, layer switchers, and dark map theming.',
      },
      {
        title: 'GTFS & GTFS-Realtime',
        description:
          'Processes full PMPML and Pune Metro GTFS schedules (689 directional routes, 7,011 stops, 403,618 stop times) alongside live Protobuf/JSON telemetry feeds.',
      },
      {
        title: 'OpenTripPlanner & Valhalla',
        description:
          'Multimodal transit graph routing combined with OpenStreetMap pedestrian street-graph footpath distances and turn-by-turn walking steps.',
      },
      {
        title: 'SQLite Spatial Store',
        description:
          'Indexed transit database (pune_transit.db) powering sub-second stop lookups, Haversine radius scans, and verified stage fare tables.',
      },
      {
        title: 'Pydantic & HTTPX',
        description:
          'Provides strict request/response validation and resilient async HTTP communication with live GPS, OTP, and OSM Nominatim/Photon services.',
      },
      {
        title: 'Docker & Render',
        description:
          'Automated container build pipeline that compiles GTFS map layers and serves the unified FastAPI + PWA deployment.',
      },
      {
        title: 'PWA & Service Worker',
        description:
          'Installable web app manifest and service worker caching static transit data and app shell assets for reliable mobile use.',
      },
    ],
  },
  {
    slug: 'camassis',
    text: 'CamAssis',
    image: '/camassis1.png',
    tagline: 'Your Personal AI Photography Assistant',
    mainTagline: 'POSE IT. CAPTURE IT.',
    category: 'Artificial Intelligence / Computer Vision / Mobile Application',
    aboutPics: ['/camassis1.png', '/camassis2.png', '/camassis3.png', '/camassis4.png'],
    description:
      'CamAssis is an AI-powered photography assistant designed to help users discover, recreate, and capture professional photography poses. It combines an interactive pose library, transparent pose guides, AI-powered pose alignment, and custom pose guide generation to make photography easier, more accessible, and 100% private. Built with a retro-pixel visual aesthetic, CamAssis executes real-time computer vision and body landmark extraction directly on device, storing captured photographs locally in the native phone gallery with zero cloud uploads.',
    link: 'https://camassis.vercel.app/',
    more: ['/portfolio/quaddle', '/portfolio/opencat'],
    moreImgs: ['/quaddledemo.gif', '/opencatmain.png'],

    features: [
      {
        title: 'AI Camera Assistant',
        description:
          'Real-time on-device AI alignment assisting photographers and models to match reference poses accurately through the viewfinder.',
      },
      {
        title: 'Smart Pose Library',
        description:
          'Discover curated photography inspirations across diverse lifestyles, moods, and occasions with comprehensive aesthetic guides.',
      },
      {
        title: 'Photography Categories',
        description:
          'Explore specialized pose collections categorized into Beach, Selfies, Couple, Travel, Urban, and Lifestyle themes.',
      },
      {
        title: 'Difficulty Levels',
        description:
          'Filter poses by Beginner (effortless natural stances), Intermediate, and Advanced (dynamic fashion angles and editorial framing).',
      },
      {
        title: 'Transparent Pose Guides (Ghost Camera)',
        description:
          'Follow visual pose reference silhouettes projected transparently over the live camera preview for flawless angle recreation.',
      },
      {
        title: 'Custom Pose Guide Generator',
        description:
          'Select any photograph from your phone gallery; CamAssis extracts anatomical body landmarks and synthesizes a custom transparent guide.',
      },
      {
        title: 'Direct Device Saving',
        description:
          'Captured photographs are saved directly into the phone’s native camera roll inside a dedicated CamAssis album without extra export steps.',
      },
      {
        title: 'Privacy First Architecture',
        description:
          '100% private on-device processing. No captured photographs or camera frames are ever transmitted to remote cloud servers.',
      },
      {
        title: 'Favorites & Saved Poses',
        description:
          'Save, bookmark, and organize preferred photography poses for instant one-tap recall during on-location photo sessions.',
      },
      {
        title: 'AI Photography Coach',
        description:
          'Points-based coaching and gamified photography assistance offering posture suggestions, framing scores, and continuous improvement.',
      },
    ],

    technologies: [
      {
        title: 'React Native',
        description:
          'Cross-platform native mobile application framework powering smooth 60fps animations, navigation, and camera interfaces.',
      },
      {
        title: 'Expo SDK 58',
        description:
          'Robust ecosystem powering native camera access, media library filesystem operations, device sensors, and rapid deployment.',
      },
      {
        title: 'TypeScript',
        description:
          'Strict type definitions ensuring data integrity across pose landmarks, camera states, and category collections.',
      },
      {
        title: 'AI & Computer Vision',
        description:
          'On-device body landmark detection and pose estimation algorithms providing real-time skeleton extraction.',
      },
      {
        title: 'MediaPipe 33-Point Pose Landmarks',
        description:
          'High-precision joint tracking and alignment calculations comparing viewfinder landmarks with reference poses.',
      },
      {
        title: 'Direct Storage API (Expo MediaLibrary)',
        description:
          'Native gallery bridge ensuring all photos are written directly to the dedicated CamAssis phone album with zero cloud lag.',
      },
      {
        title: 'Expo SecureStore',
        description:
          'Hardware-backed encrypted keychain and keystore storage for local settings, privacy preferences, and session persistence.',
      },
      {
        title: 'Tailwind CSS & Mobile UI',
        description:
          'Custom retro-pixel design system featuring warm cream canvas, dark brown typography, and vibrant yellow/green accents.',
      },
    ],
  },
  {
    slug: 'quaddle',
    text: 'Quaddle',
    image: '/quaddledemo.gif',
    video: '/quaddledemo.mp4',
    aboutPics: [
      '/quaddleabout1.jpg',
      '/quaddleabout2.jpg',
      '/quaddleabout3.jpg',
      '/quaddledemo.gif',
      '/quaddleschematic.png',
      '/quaddlewebui.jpeg',
      '/quaddleappui.jpeg',
    ],
    description:
      'Quaddle is an open-source quadruped robotic dog project engineered to demonstrate real-world robotics, embedded systems, and IoT capabilities. Designed as a streamlined and accessible robot dog, it utilizes an ingenious 1-DOF (Degree of Freedom) mechanical linkage design per leg driven by SG90 micro servos and powered by an ESP32 / ESP8266 microcontroller, eliminating the need for complex inverse kinematics while delivering agile and lifelike movements. Quaddle hosts an onboard Wi-Fi web server for instant, zero-install browser control and includes a dedicated native Android controller app. With integrated dual-LED eyes, LiPo battery power management, and versatile pre-programmed motion routines—including walking, turning, sitting, standing, lying down, waving, and idle tail-wagging—Quaddle brings interactive, remotely controlled robotics to life.',
    link: 'https://github.com/AlphaBeta07/Quaddle/',
    more: ['/portfolio/opencat', '/portfolio/notespathv'],
    moreImgs: ['/opencatmain.png', '/notespathvmain.png'],

    features: [
      {
        title: '1-DOF Leg Linkage Mechanism',
        description:
          'Features an ingenious single degree-of-freedom per leg linkage system that delivers coordinated walking, trotting, and turning without demanding computationally intensive inverse kinematics.',
      },
      {
        title: 'ESP32 & ESP8266 Architecture',
        description:
          'Powered by high-performance 32-bit Wi-Fi microcontrollers that handle multi-channel servo PWM signaling, asynchronous network handling, and state machine motion routines.',
      },
      {
        title: 'Onboard Web Control Dashboard',
        description:
          'Hosts a mobile-responsive web interface directly on the microcontroller flash memory, allowing anyone on the Wi-Fi network to drive Quaddle directly from a browser without installing software.',
      },
      {
        title: 'Dedicated Android Application',
        description:
          'Includes a pre-built native Android APK with custom directional control pads, status monitors, and rapid action triggers for intuitive smartphone steering.',
      },
      {
        title: 'Dynamic Motion Sequences',
        description:
          'Pre-programmed with multiple expressive robotic behaviors including forward and backward walking, directional turning, sitting, standing, lying down, and greeting waves.',
      },
      {
        title: 'Autonomous Idle & Tail-Wagging',
        description:
          'Intelligent inactivity detection automatically triggers expressive animations—such as playful tail-wagging and eye-blinking routines—when the robot remains idle for several minutes.',
      },
      {
        title: 'Fully 3D Printable Chassis',
        description:
          'Designed in Blender with modular, snap-in components and lightweight geometries that can be easily fabricated on any standard consumer 3D printer without complex supports.',
      },
      {
        title: 'Integrated Power & Battery Circuitry',
        description:
          'Features a complete portable power supply system utilizing a rechargeable lithium battery, TP4056 USB charging protection module, and a 5V boost converter with filter capacitors to prevent servo voltage drops.',
      },
      {
        title: 'Expressive Dual-LED Eyes',
        description:
          'Hardware status indicators configured as robot eyes that provide clear visual feedback for power status, Wi-Fi connectivity, and command execution.',
      },
      {
        title: 'Open-Source & Hackable',
        description:
          'Clean, well-documented Arduino C++ firmware and CAD models allowing makers to easily modify gait algorithms, add sensors, or expand IoT integrations.',
      },
    ],

    technologies: [
      {
        title: 'ESP32 / ESP8266',
        description:
          '32-bit Wi-Fi enabled microcontrollers providing real-time processing, wireless connectivity, and hardware PWM servo signal generation.',
      },
      {
        title: 'C++ / Arduino IDE',
        description:
          'Embedded firmware written in C++ using Arduino frameworks, featuring non-blocking timer loops, servo driver logic, and HTTP server handlers.',
      },
      {
        title: 'SG90 Micro Servos',
        description:
          'Compact 9g servomotors delivering precise angular positioning and optimal torque-to-weight ratio for driving leg linkages.',
      },
      {
        title: 'Embedded Web Server',
        description:
          'Lightweight HTML5, CSS3, and JavaScript control interface hosted directly in microcontroller flash memory for instant local network control.',
      },
      {
        title: 'Android (APK)',
        description:
          'Custom Android application providing tactile robotic controls, IP configuration, and low-latency Wi-Fi communication.',
      },
      {
        title: '3D CAD / Blender',
        description:
          'Mechanical modeling and STL generation for 3D printed body components, linkages, and servo mounting brackets.',
      },
      {
        title: 'Power & Voltage Regulation',
        description:
          'Lithium battery power regulation with TP4056 charging module, 5V DC-DC boost converter, and 1500µF smoothing capacitors.',
      },
      {
        title: 'Wi-Fi & SoftAP Networking',
        description:
          'Supports both Wi-Fi Station mode (joining existing LANs) and SoftAP mode (creating its own direct Wi-Fi network for field operation).',
      },
      {
        title: 'Git & GitHub',
        description:
          'Version control, open-source repository hosting, release distribution, and technical project documentation.',
      },
    ],
  },
  {
    slug: 'notespathv',
    text: 'NotesPathv',
    image: '/notespathvmain.png',
    aboutPics: ['/notespathvabout2.png', '/notespathvabout1.png', '/notespathvabout3.png'],
    description:
      'NotesPathv is an advanced academic study materials platform and educational resource hub designed specifically for students to streamline their learning experience. Built with a clean, distraction-free modern UI and lightning-fast navigation, it organizes academic notes categorized by subjects, units, and topics for quick discovery. Leveraging Next.js, TypeScript, and Tailwind CSS, NotesPathv provides an optimized reading experience across desktops, tablets, and mobile devices, complete with smooth animations and dark mode support to ensure students can effectively access and revise key concepts anytime, anywhere.',
    link: 'https://notespathv.vercel.app/',
    more: ['/portfolio/3D-Room', '/portfolio/opencat'],
    moreImgs: ['/3droomabout2.png', '/opencatmain.png'],

    features: [
      {
        title: 'Responsive Design',
        description:
          'NotesPath is fully responsive and optimized for desktops, tablets, and mobile devices, ensuring students can access study materials anytime and anywhere.',
      },
      {
        title: 'Organized Study Notes',
        description:
          'Provides well-structured academic notes categorized by subjects, units, and topics, helping students easily navigate and find relevant study material.',
      },
      {
        title: 'Clean & Modern UI',
        description:
          'A simple and distraction-free interface designed for effective learning, with clear typography and structured layouts for easy reading.',
      },
      {
        title: 'Fast Navigation',
        description:
          'Intuitive navigation allows users to quickly browse through subjects, units, and topics without unnecessary complexity.',
      },
      {
        title: 'Educational Resource Hub',
        description:
          'Acts as a centralized platform where students can access important notes, concepts, and explanations in one place.',
      },
      {
        title: 'Optimized Reading Experience',
        description:
          'Content is formatted for clarity and readability, making it easier for students to understand and revise important topics quickly.',
      },
      {
        title: 'Smooth User Experience',
        description:
          'Optimized page transitions, smooth scrolling, and responsive elements provide a seamless learning experience.',
      },
      {
        title: 'Student-Friendly Platform',
        description:
          'Designed specifically for students to simplify studying by providing concise notes and structured academic content.',
      },
      {
        title: 'High Performance',
        description:
          'Built with performance optimization to ensure fast loading speeds and efficient browsing across devices.',
      },
    ],

    technologies: [
      {
        title: 'Next.js',
        description:
          'Used to build a fast and scalable web application with optimized performance and efficient page rendering.',
      },
      {
        title: 'TypeScript',
        description:
          'Provides strong type safety and improves code reliability, making the application more maintainable.',
      },
      {
        title: 'Tailwind CSS',
        description:
          'A utility-first CSS framework used to create responsive and clean UI components with modern styling.',
      },
      {
        title: 'Framer Motion',
        description:
          'Enables smooth animations and transitions that enhance the visual experience of navigating the platform.',
      },
      {
        title: 'Lucide React',
        description:
          'Provides modern SVG icons integrated into the interface for improved visual clarity and usability.',
      },
      {
        title: 'Next Themes',
        description:
          'Manages light and dark theme support to provide a comfortable viewing experience in different environments.',
      },
      {
        title: 'tw-animate-css',
        description:
          'Adds animation utilities that enhance UI interactions and transitions.',
      },
      {
        title: 'Sonner',
        description:
          'A lightweight notification system used for displaying alerts and user feedback messages.',
      },
      {
        title: 'Clsx',
        description:
          'Utility for conditionally combining class names, simplifying styling logic in components.',
      },
      {
        title: 'class-variance-authority',
        description:
          'Helps manage component style variations efficiently, improving UI scalability and maintainability.',
      },
      {
        title: 'tailwind-merge',
        description:
          'Optimizes Tailwind CSS class usage by intelligently merging classes and preventing style conflicts.',
      },
    ],
  },

  {
    slug: '3D-Room',
    text: '3D Room',
    image: '/3droommain.png',
    aboutPics: ['/3droomabout1.png', '/3droomabout2.png', '/3droomabout3.png'],
    description:
      'AnishLandage3D is a personal portfolio website that showcases creative 3D visuals, digital projects, and technical work in a modern interactive environment. Designed to highlight innovation and technical creativity, the site combines sleek layouts, immersive 3D elements, and smooth transitions to present projects in an engaging and visually striking way. It serves as a digital space where visitors can explore the creator’s work, skills, and experiments in technology, design, and development.',
    link: 'https://anishlandage3d.netlify.app/',
    more: ['/portfolio/notespathv', '/portfolio/opencat'],
    moreImgs: ['/notespathvmain.png', '/opencatmain.png'],
    features: [ 
      {
        title: 'Visual Experience & Intro',
        description:
          'The website opens with a visually striking introduction that blends modern layouts, smooth animations, and immersive visuals to create an engaging digital portfolio experience.',
      },
      {
        title: '3D Project Showcase',
        description:
          'Explore a collection of creative 3D projects, experiments, and technical builds presented in an interactive and visually engaging format.',
      },
      {
        title: 'Interactive Project Exploration',
        description:
          'Users can browse through projects and experiments with smooth navigation and intuitive layouts designed for easy discovery.',
      },
      {
        title: 'Detailed Project Pages',
        description:
          'Each project includes detailed descriptions, visuals, and technical insights explaining the concept, implementation, and technologies used.',
      },
      {
        title: 'Creative Portfolio Collection',
        description:
          'A curated portfolio highlighting innovative ideas, development experiments, and creative digital work across design and technology.',
      },
      {
        title: 'Contact & Social Links',
        description:
          'A dedicated contact section allows visitors to connect through social media and professional platforms.',
      },
      {
        title: 'Smooth Animations',
        description:
          'High-quality animations and motion effects create a polished and immersive browsing experience throughout the site.',
      },
      {
        title: 'Responsive Design',
        description:
          'Fully responsive layout ensures the portfolio looks great and functions smoothly across desktops, tablets, and mobile devices.',
      },
    ],

    technologies: [
      {
        title: 'Next.js',
        description:
          'A modern React framework used to build the portfolio with optimized performance, routing, and server-side rendering.',
      },
      {
        title: 'TypeScript',
        description:
          'Provides type safety and improved maintainability, ensuring a more stable and scalable codebase.',
      },
      {
        title: 'Tailwind CSS',
        description:
          'Utility-first CSS framework used to rapidly design responsive and visually consistent user interfaces.',
      },
      {
        title: 'Framer Motion',
        description:
          'Used for implementing smooth page transitions, motion effects, and interactive UI animations.',
      },
      {
        title: 'GSAP',
        description:
          'Advanced animation library used for scroll-based interactions and complex motion design effects.',
      },
      {
        title: 'Lenis',
        description:
          'Enables ultra-smooth scrolling behavior to enhance the overall browsing experience.',
      },
      {
        title: 'React Three Fiber',
        description:
          'A React renderer for Three.js that allows the integration of 3D elements and scenes directly within the website.',
      },
      {
        title: '@react-three/drei',
        description:
          'A helper toolkit built on React Three Fiber that simplifies 3D scene creation and reusable components.',
      },
      {
        title: 'React Icons',
        description:
          'Icon library used to provide scalable and visually consistent icons across the interface.',
      },
      {
        title: 'Cursify',
        description:
          'Adds a custom animated cursor to enhance interactivity and give the site a unique personality.',
      },
      {
        title: 'UI Libraries Collection',
        description:
          'Design inspiration and UI components from hover.dev, Cult UI, Magic UI, Aceternity UI, SparkUI, and UI Layouts were used to accelerate development and maintain modern design standards.',
      },
    ],
  },
  {
    slug: 'opencat',
    text: 'OpenCat',
    image: '/opencatmain.png',
    aboutPics: ['/opencatabout2.png', '/opencatabout1.png', '/opencatabout3.png'],
    more: ['/portfolio/quaddle', '/portfolio/3D-Room'],
    moreImgs: ['/quaddledemo.gif', '/3droommain.png'],

    description:
      'OpenCat is an open-source quadruped robotics framework designed to help developers and robotics enthusiasts build programmable robot pets using Arduino and Raspberry Pi. It combines hardware design, motion algorithms, and AI integration to create agile four-legged robots capable of lifelike movements. With its flexible architecture and strong focus on STEM learning, OpenCat makes robotics experimentation, education, and AI-powered robot development both accessible and engaging.',
    link: 'https://github.com/AlphaBeta07/opencat',
    features: [
      {
        title: 'Quadruped Robot Framework',
        description:
          'OpenCat provides a complete framework for building programmable four-legged robot pets capable of walking, balancing, and performing dynamic movements.',
      },
      {
        title: 'Advanced Motion Control',
        description:
          'Implements efficient servo motor control and motion algorithms that enable smooth robotic movements such as walking, trotting, and turning.',
      },
      {
        title: 'Inverse Kinematics Support',
        description:
          'Uses inverse kinematics calculations to control joint angles precisely, allowing realistic and coordinated leg movements.',
      },
      {
        title: 'Modular Hardware Design',
        description:
          'Designed with modular hardware components, making it easy to assemble, upgrade, or customize robotic platforms and servo configurations.',
      },
      {
        title: 'Sensor Integration',
        description:
          'Supports integration with sensors such as IMU modules and cameras for balance control, environment awareness, and intelligent behavior.',
      },
      {
        title: 'Arduino and Raspberry Pi Compatibility',
        description:
          'The system works with microcontrollers like Arduino and single-board computers such as Raspberry Pi for flexible robotics development.',
      },
      {
        title: 'Programmable Robot Behaviors',
        description:
          'Developers can program different robotic behaviors and motion sequences using open-source code and configurable parameters.',
      },
      {
        title: 'AI and Computer Vision Expansion',
        description:
          'Allows integration with AI and computer vision systems for advanced robotic applications such as object detection and autonomous interaction.',
      },
      {
        title: 'STEM Learning Platform',
        description:
          'Widely used as an educational robotics platform for students, researchers, and hobbyists to learn embedded systems and robotics.',
      },
      {
        title: 'Open-Source Ecosystem',
        description:
          'Fully open-source project encouraging collaboration, customization, and community-driven robotics innovation.',
      },
    ],

    technologies: [
      {
        title: 'Arduino',
        description:
          'Used as the primary microcontroller platform to control servo motors, sensors, and robotic movement algorithms.',
      },
      {
        title: 'Raspberry Pi',
        description:
          'Provides higher-level processing capabilities for AI integration, camera processing, and advanced robot behaviors.',
      },
      {
        title: 'C/C++',
        description:
          'Core programming language used for embedded system development and real-time robot motion control.',
      },
      {
        title: 'Python',
        description:
          'Used for high-level scripting, AI integration, and communication between the robot and external systems.',
      },
      {
        title: 'Servo Motor Control',
        description:
          'Controls multiple servo motors responsible for joint movement and leg articulation in the quadruped robot.',
      },
      {
        title: 'Inverse Kinematics',
        description:
          'Mathematical algorithms used to calculate joint angles for realistic robotic leg movements.',
      },
      {
        title: 'IMU Sensors',
        description:
          'Inertial Measurement Units such as MPU6050 help maintain robot balance and orientation during movement.',
      },
      {
        title: 'Serial Communication',
        description:
          'Enables communication between microcontrollers, computers, and additional modules for command execution and debugging.',
      },
      {
        title: 'Computer Vision Integration',
        description:
          'Supports camera modules and AI models for object detection, tracking, and environmental interaction.',
      },
      {
        title: 'Open-Source Robotics Platform',
        description:
          'Encourages community contributions, customization, and experimentation with robotic hardware and software.',
      },
    ],
  },
  {
    slug: 'threadcounty',
    text: 'ThreadCounty',
    image: '/threadcountymain.png',
    aboutPics: ['/threadcountyabout1.png', '/threadcountyabout2.png', '/threadcountyabout3.png'],
    more: ['/portfolio/opencat', '/portfolio/3D-Website'],
    moreImgs: ['/opencatmain.png', '/3denportmain.png'],

    description:
      'ThreadCounty is a all in one Textile analysis website.',
    link: 'https://threadcounty.pythonanywhere.com/',
    features: [
      {
        title: 'Fabric Thread Counting',
        description:
          'Automatically detects and counts warp and weft threads from uploaded fabric images using advanced computer vision techniques.',
      },
      {
        title: 'Image Processing Analysis',
        description:
          'Uses OpenCV-based image processing and frequency analysis to accurately identify fabric thread structures and patterns.',
      },
      {
        title: 'AI-Assisted Fabric Inspection',
        description:
          'Integrates machine learning techniques to improve detection accuracy and assist in textile quality inspection.',
      },
      {
        title: 'Automated Fabric Report Generation',
        description:
          'Generates structured analysis reports containing thread density, fabric parameters, and inspection results.',
      },
      {
        title: 'Industrial Textile Utility',
        description:
          'Designed for textile engineers, researchers, and manufacturers to analyze fabric construction digitally.',
      },
      {
        title: 'Web-Based Analysis Platform',
        description:
          'Users can upload fabric images directly through a browser interface and receive instant analysis results.',
      },
      {
        title: 'High Accuracy Thread Detection',
        description:
          'Applies advanced filtering, edge detection, and FFT-based frequency analysis for precise thread counting.',
      },
      {
        title: 'Scalable Architecture',
        description:
          'Built with a modular backend structure that allows integration of additional AI models and textile datasets.',
      },
    ],

    technologies: [
      {
        title: 'Python',
        description:
          'Primary programming language used to implement the fabric analysis algorithms and backend logic.',
      },
      {
        title: 'Flask',
        description:
          'Lightweight backend framework used to build the web application and handle image uploads and analysis requests.',
      },
      {
        title: 'OpenCV',
        description:
          'Computer vision library used for image processing, edge detection, and thread structure analysis.',
      },
      {
        title: 'NumPy',
        description:
          'Provides numerical computing capabilities required for matrix operations and image data processing.',
      },
      {
        title: 'SciPy',
        description:
          'Used for signal processing and frequency-domain analysis of fabric patterns.',
      },
      {
        title: 'Scikit-Image',
        description:
          'Provides additional advanced image processing tools for texture and pattern analysis.',
      },
      {
        title: 'Scikit-Learn',
        description:
          'Used to integrate machine learning models for improving thread detection accuracy.',
      },
      {
        title: 'Matplotlib',
        description:
          'Used to visualize analysis results such as thread frequency patterns and inspection outputs.',
      },
      {
        title: 'ReportLab',
        description:
          'Generates downloadable PDF reports containing the results of fabric thread analysis.',
      },
      {
        title: 'Supabase / Cloud Storage',
        description:
          'Handles storage of uploaded images and analysis results for scalable cloud-based deployment.',
      },
    ],
  },
  {
    slug: '3D-Website',
    text: '3D Env Website ',
    image: '/3denportmain.png',
    aboutPics: ['/3denportabout1.png', '/3denportabout2.png', '/3denportabout3.png'],
    more: ['/portfolio/opencat', '/portfolio/threadcounty'],
    moreImgs: ['/opencatmain.png', '/threadcountymain.png'],

    description:
      '3D Environment Website to show case 3d activities.',
    link: 'https://anishlandage3d.netlify.app/',
    features: [
      {
        title: 'Interactive 3D Portfolio',
        description:
          'Showcases projects and skills through immersive 3D elements that create a visually engaging portfolio experience.',
      },
      {
        title: 'Smooth Animations',
        description:
          'Implements fluid animations and transitions that enhance the browsing experience and make the interface feel dynamic.',
      },
      {
        title: 'Project Showcase',
        description:
          'Highlights major development projects with clear visuals, descriptions, and technology stacks used.',
      },
      {
        title: 'Modern UI Design',
        description:
          'Features a clean dark-themed interface with well-structured sections for an aesthetically pleasing developer portfolio.',
      },
      {
        title: 'Responsive Web Experience',
        description:
          'Designed to work smoothly across desktops, tablets, and mobile devices with adaptive layouts.',
      },
      {
        title: 'Developer Skill Presentation',
        description:
          'Displays technical skills, programming languages, and development tools in an organized and professional format.',
      },
      {
        title: 'Interactive User Experience',
        description:
          'Allows visitors to explore sections, animations, and portfolio elements in an intuitive and engaging way.',
      },
      {
        title: 'Personal Branding Platform',
        description:
          'Acts as a digital identity that represents the developer’s work, creativity, and technical expertise.',
      },
    ],

    technologies: [
      {
        title: 'React',
        description:
          'JavaScript library used to build a fast and interactive user interface for the portfolio website.',
      },
      {
        title: 'Three.js / React Three Fiber',
        description:
          'Used to render interactive 3D graphics and models directly inside the web browser.',
      },
      {
        title: 'JavaScript',
        description:
          'Core scripting language used to implement dynamic functionality and interactivity.',
      },
      {
        title: 'Tailwind CSS',
        description:
          'Utility-first CSS framework used to design a modern and responsive user interface.',
      },
      {
        title: 'HTML5',
        description:
          'Provides the structural foundation of the website and its content sections.',
      },
      {
        title: 'CSS3',
        description:
          'Used for styling, layout design, and visual effects across the website.',
      },
      {
        title: 'Vercel',
        description:
          'Deployment platform used to host and deliver the portfolio website with high performance.',
      },
      {
        title: 'Git & GitHub',
        description:
          'Used for version control and managing the project’s source code.',
      },
    ],
  },
];