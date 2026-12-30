import { create } from 'zustand';
import { CHAPTERS } from '@/data/portfolioData';
import { SPAWN_POS, SPAWN_YAW, getTerrainHeight } from '@/lib/worldTerrain';

export interface ColorReveal {
  id: number;
  x: number;
  y: number;
  z: number;
  radius: number;
}

export interface CapturedPhoto {
  id: string;
  dataUrl: string;
  caption: string;
  date: string;
  chapterId?: number;
}

export type AppPhase = 'loading' | 'revealing' | 'world';

export type LoadingStage =
  | 'INITIALIZING'
  | 'LOADING_ASSETS'
  | 'PREPARING_SCENE'
  | 'READY'
  | 'ENTERING_WORLD'
  | 'WORLD_ACTIVE'
  | 'ERROR';

// Mutable high-frequency state read inside R3F useFrame without triggering React rerenders!
// Strict behind-the-back adventure camera:
// - Character orientation (yaw / targetYaw) ALWAYS drives the trailing camera position.
// - Free-roaming independent orbit is disabled during exploration.
export const livePlayer = {
  x: SPAWN_POS[0],
  y: getTerrainHeight(SPAWN_POS[0], SPAWN_POS[1]),
  z: SPAWN_POS[1],
  yaw: SPAWN_YAW, // rendered character facing direction (0 = -Z)
  targetYaw: SPAWN_YAW, // desired character facing direction (driven by A/D, arrows, horizontal drag)
  camYaw: SPAWN_YAW, // strictly follows player.yaw (synced for minimap & EVF compass!)
  tpPitch: 0.194, // ~11.1 deg gentle downward trailing pitch (horizon ~29% Y)
  targetTpPitch: 0.194,
  tpZoom: 8.9, // exact ~36% samurai screen height at 50 deg FOV
  targetTpZoom: 8.9,
  evfPitch: 0.0, // EVF resets to level 0 deg horizon
  targetEvfPitch: 0.0,
  camPitch: 0.194,
  camZoom: 8.9,
  cameraState: 'intro' as 'intro' | 'exploration' | 'walking' | 'interaction' | 'photography' | 'scrapbook',
  velX: 0,
  velZ: 0,
  speed: 0,
  walkDir: 1, // +1 forward, -1 backward stride without flipping character 180°!
  isRunning: false,
  isGrounded: true,
  vy: 0,
  mobileJoyX: 0,
  mobileJoyY: 0,
  teleportTarget: null as { x: number; z: number; yaw: number } | null,
  captureRequest: null as ((dataUrl: string) => void) | null,
  // Real readiness flags verified before auto-entering the 3D world!
  sceneReadyFlags: {
    terrainReady: false,
    playerReady: false,
    cameraReady: false,
    shaderCompiled: false,
    firstFrameRendered: false,
  },
  waypoint: { x: 0, y: 0, visible: false, dist: 0, num: '01' },
};

let revealIdCounter = 1;

interface PortfolioStore {
  phase: AppPhase;
  loadingStage: LoadingStage;
  loadProgress: number;
  loadLabel: string;
  loadError: string | null;
  loadAttempt: number;
  assetsReady: boolean;

  colorMode: 'bw' | 'full';
  reveals: ColorReveal[];
  unlockedChapters: number[];
  photoCount: number;
  capturedPhotos: CapturedPhoto[];

  cameraOpen: boolean;
  focalLength: number;
  focusChapterId: number | null;
  focusDistance: number;
  shutterFlash: boolean;

  scrapbookOpen: boolean;
  scrapbookSpread: number; // 0..8 (18 pages)
  printingPolaroid: CapturedPhoto | null;

  selfieBoothOpen: boolean;
  guestSelfie: { dataUrl: string; caption: string; date: string } | null;

  colourPopoverOpen: boolean;
  volumePopoverOpen: boolean;
  volume: number;
  musicVolume: number;
  muted: boolean;
  audioUnlocked: boolean;
  toastMessage: string | null;
  windGustCounter: number;

  nearbyInteract: 'selfie-booth' | number | null;
  activeChapterId: number; // next unphotographed chapter (1..6)
  activeDistance: number;
  isTouchDevice: boolean;
  controlHintVisible: boolean;

  setLoadProgress: (progress: number, label: string) => void;
  setLoadingStage: (stage: LoadingStage, label?: string, progress?: number) => void;
  setLoadError: (error: string | null) => void;
  setAssetsReady: (ready: boolean) => void;
  enterWorld: () => void;
  retryLoading: () => void;
  setPhase: (phase: AppPhase) => void;

  toggleColorMode: () => void;
  setColorMode: (mode: 'bw' | 'full') => void;
  addColorReveal: (x: number, y: number, z: number, radius?: number) => void;

  setCameraOpen: (open: boolean) => void;
  toggleCamera: () => void;
  setFocalLength: (mm: number) => void;
  setFocusInfo: (chapterId: number | null, distance: number) => void;
  triggerShutterFlash: () => void;
  recordPhoto: (photo: CapturedPhoto, hitPos?: [number, number, number]) => void;

  unlockChapter: (chapterId: number, suppressToast?: boolean) => void;
  unlockAllChapters: () => void;

  openScrapbook: (spreadIndex?: number) => void;
  closeScrapbook: () => void;
  setScrapbookSpread: (spread: number) => void;
  dismissPrintingPolaroid: () => void;

  setSelfieBoothOpen: (open: boolean) => void;
  saveGuestSelfie: (dataUrl: string, caption: string, date: string) => void;

  setColourPopoverOpen: (open: boolean) => void;
  setVolumePopoverOpen: (open: boolean) => void;
  setVolume: (vol: number) => void;
  setMusicVolume: (vol: number) => void;
  setMuted: (muted: boolean) => void;
  setAudioUnlocked: (unlocked: boolean) => void;
  toggleMute: () => void;

  showToast: (msg: string) => void;
  triggerWindGust: () => void;
  setNearbyInteract: (target: 'selfie-booth' | number | null) => void;
  setObjectiveHUD: (chapterId: number, distance: number) => void;
  setIsTouchDevice: (v: boolean) => void;
  dismissControlHint: () => void;
}

let toastTimer: ReturnType<typeof setTimeout> | null = null;
let flashTimer: ReturnType<typeof setTimeout> | null = null;

export const usePortfolioStore = create<PortfolioStore>((set, get) => ({
  phase: 'loading',
  loadingStage: 'INITIALIZING',
  loadProgress: 4,
  loadLabel: 'INITIALIZING',
  loadError: null,
  loadAttempt: 0,
  assetsReady: false,

  colorMode: 'full',
  reveals: [],
  unlockedChapters: [],
  photoCount: 999,
  capturedPhotos: [],

  cameraOpen: false,
  focalLength: 35,
  focusChapterId: null,
  focusDistance: 38.4,
  shutterFlash: false,

  scrapbookOpen: false,
  scrapbookSpread: 0,
  printingPolaroid: null,

  selfieBoothOpen: false,
  guestSelfie: null,

  colourPopoverOpen: false,
  volumePopoverOpen: false,
  volume: 55,
  musicVolume: 25, // Always-on default soundtrack level (25%)
  muted: false,
  audioUnlocked: false,
  toastMessage: null,
  windGustCounter: 0,

  nearbyInteract: null,
  activeChapterId: 1,
  activeDistance: 44,
  isTouchDevice: false,
  controlHintVisible: true,

  setLoadProgress: (progress, label) =>
    set({ loadProgress: Math.max(0, Math.min(100, Math.round(progress))), loadLabel: label }),
  setLoadingStage: (stage, label, progress) =>
    set((s) => ({
      loadingStage: stage,
      loadLabel: label ?? stage.replace('_', ' '),
      loadProgress: typeof progress === 'number' ? Math.max(0, Math.min(100, Math.round(progress))) : s.loadProgress,
      phase:
        stage === 'ENTERING_WORLD'
          ? 'revealing'
          : stage === 'WORLD_ACTIVE'
            ? 'world'
            : 'loading',
    })),
  setLoadError: (error) =>
    set({
      loadError: error,
      loadingStage: error ? 'ERROR' : 'INITIALIZING',
      loadLabel: error ? 'LOAD ERROR' : 'INITIALIZING',
    }),
  setAssetsReady: (ready) =>
    set({
      assetsReady: ready,
      loadProgress: ready ? 100 : get().loadProgress,
      loadingStage: ready ? 'READY' : get().loadingStage,
      loadLabel: ready ? 'READY TO EXPLORE' : get().loadLabel,
    }),
  enterWorld: () => set({ phase: 'revealing', loadingStage: 'ENTERING_WORLD', loadLabel: 'ENTERING WORLD' }),
  retryLoading: () => {
    livePlayer.sceneReadyFlags.firstFrameRendered = false;
    livePlayer.sceneReadyFlags.shaderCompiled = false;
    set((s) => ({
      phase: 'loading',
      loadingStage: 'INITIALIZING',
      loadProgress: 4,
      loadLabel: 'INITIALIZING',
      loadError: null,
      loadAttempt: s.loadAttempt + 1,
      assetsReady: false,
    }));
  },
  setPhase: (phase) =>
    set({
      phase,
      loadingStage: phase === 'world' ? 'WORLD_ACTIVE' : phase === 'revealing' ? 'ENTERING_WORLD' : get().loadingStage,
    }),

  toggleColorMode: () => {
    const next = get().colorMode === 'bw' ? 'full' : 'bw';
    set({ colorMode: next, colourPopoverOpen: false });
    get().showToast(next === 'full' ? 'Full colour restored across the valley.' : 'Kurosawa monochrome mode enabled.');
  },
  setColorMode: (mode) => set({ colorMode: mode, colourPopoverOpen: false }),

  addColorReveal: (x, y, z, radius = 22) => {
    set((state) => {
      const next = [...state.reveals, { id: revealIdCounter++, x, y, z, radius }];
      return { reveals: next.length > 30 ? next.slice(next.length - 30) : next };
    });
  },

  setCameraOpen: (open) =>
    set({
      cameraOpen: open,
      scrapbookOpen: open ? false : get().scrapbookOpen,
      selfieBoothOpen: open ? false : get().selfieBoothOpen,
      volumePopoverOpen: false,
    }),
  toggleCamera: () => get().setCameraOpen(!get().cameraOpen),
  setFocalLength: (mm) => set({ focalLength: Math.max(24, Math.min(105, Math.round(mm))) }),
  setFocusInfo: (chapterId, distance) => set({ focusChapterId: chapterId, focusDistance: distance }),

  triggerShutterFlash: () => {
    if (flashTimer) clearTimeout(flashTimer);
    set({ shutterFlash: true });
    flashTimer = setTimeout(() => set({ shutterFlash: false }), 580);
  },

  recordPhoto: (photo, hitPos) => {
    const state = get();
    const nextCount = Math.max(0, state.photoCount - 1);
    const nextPhotos = [photo, ...state.capturedPhotos].slice(0, 24);
    set({
      photoCount: nextCount,
      capturedPhotos: nextPhotos,
      colourPopoverOpen: false,
    });
    if (hitPos) {
      get().addColorReveal(hitPos[0], hitPos[1], hitPos[2], photo.chapterId ? 32 : 20);
    }
    if (photo.chapterId) {
      get().unlockChapter(photo.chapterId);
      set({ printingPolaroid: photo });
    } else {
      get().showToast(`Colour restored. ${nextPhotos.length} photo${nextPhotos.length === 1 ? '' : 's'} in your camera roll`);
    }
  },

  unlockChapter: (chapterId, suppressToast = false) => {
    const state = get();
    const ch = CHAPTERS.find((c) => c.id === chapterId);
    if (!ch) return;
    if (!state.unlockedChapters.includes(chapterId)) {
      const updated = [...state.unlockedChapters, chapterId].sort((a, b) => a - b);
      // Guarantee chapter biome splashes into vivid color
      get().addColorReveal(ch.position[0], getTerrainHeight(ch.position[0], ch.position[1]), ch.position[1], ch.photoRadius);
      // Determine next active chapter
      const nextChapter = CHAPTERS.find((c) => !updated.includes(c.id));
      set({
        unlockedChapters: updated,
        activeChapterId: nextChapter ? nextChapter.id : 6,
      });
      if (!suppressToast) {
        if (updated.length === 6) {
          get().showToast('All 6 chapters unlocked! Scrapbook complete.');
          set({ colorMode: 'full' });
        } else {
          get().showToast(`Chapter ${ch.num} · ${ch.title} unlocked & coloured!`);
        }
      }
    }
  },

  unlockAllChapters: () => {
    const reveals: ColorReveal[] = CHAPTERS.map((ch) => ({
      id: revealIdCounter++,
      x: ch.position[0],
      y: getTerrainHeight(ch.position[0], ch.position[1]),
      z: ch.position[1],
      radius: ch.photoRadius + 12,
    }));
    set({
      unlockedChapters: CHAPTERS.map((c) => c.id),
      reveals,
      colorMode: 'full',
      colourPopoverOpen: false,
      activeChapterId: 6,
    });
    get().showToast('All 6 chapters unlocked! Browse the complete scrapbook.');
  },

  openScrapbook: (spreadIndex) =>
    set((state) => ({
      scrapbookOpen: true,
      scrapbookSpread: typeof spreadIndex === 'number' ? Math.max(0, Math.min(8, spreadIndex)) : state.scrapbookSpread,
      cameraOpen: false,
      selfieBoothOpen: false,
      volumePopoverOpen: false,
      printingPolaroid: null,
    })),
  closeScrapbook: () => set({ scrapbookOpen: false }),
  setScrapbookSpread: (spread) => set({ scrapbookSpread: Math.max(0, Math.min(8, spread)) }),
  dismissPrintingPolaroid: () => set({ printingPolaroid: null }),

  setSelfieBoothOpen: (open) =>
    set({
      selfieBoothOpen: open,
      cameraOpen: open ? false : get().cameraOpen,
      scrapbookOpen: open ? false : get().scrapbookOpen,
      volumePopoverOpen: false,
    }),

  saveGuestSelfie: (dataUrl, caption, date) => {
    set({ guestSelfie: { dataUrl, caption, date } });
    get().showToast('Polaroid selfie pinned to your scrapbook (pages 17–18)!');
  },

  setColourPopoverOpen: (open) => set({ colourPopoverOpen: open }),
  setVolumePopoverOpen: (open) => set({ volumePopoverOpen: open }),
  setVolume: (vol) => set({ volume: Math.max(0, Math.min(100, vol)), muted: vol === 0 }),
  setMusicVolume: (vol) => set({ musicVolume: Math.max(0, Math.min(100, vol)) }),
  setMuted: (muted) => set({ muted }),
  setAudioUnlocked: (audioUnlocked) => set({ audioUnlocked }),
  toggleMute: () => set((s) => ({ muted: !s.muted })),

  showToast: (msg) => {
    if (toastTimer) clearTimeout(toastTimer);
    set({ toastMessage: msg });
    toastTimer = setTimeout(() => set({ toastMessage: null }), 3800);
  },

  triggerWindGust: () => {
    set((s) => ({ windGustCounter: s.windGustCounter + 1 }));
    const ch = CHAPTERS.find((c) => c.id === get().activeChapterId);
    if (ch) {
      get().showToast(`Wind blows toward Chapter ${ch.num} · ${ch.title}`);
    }
  },

  setNearbyInteract: (target) => set({ nearbyInteract: target }),
  setObjectiveHUD: (chapterId, distance) => set({ activeChapterId: chapterId, activeDistance: Math.round(distance) }),
  setIsTouchDevice: (v) => set({ isTouchDevice: v }),
  dismissControlHint: () => set({ controlHintVisible: false }),
}));
