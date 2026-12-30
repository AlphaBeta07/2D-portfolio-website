'use client';

import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { CHAPTERS } from '@/data/portfolioData';
import { WORLD_COLLIDERS, getTerrainHeight } from '@/lib/worldTerrain';
import { livePlayer, usePortfolioStore } from '@/store/usePortfolioStore';
import { audioEngine } from '@/lib/audioEngine';

// Strict behind-the-character third-person adventure camera!
// - NO free-roaming independent orbit: player orientation (yaw / quaternion) ALWAYS drives the trailing camera.
// - Local character forward is -Z, so local trailing offset behind the back is (0, height, +distance).
const DRAG_SENS_YAW = 0.0020; // steers character + trailing camera together!
const DRAG_SENS_PITCH = 0.0020; // gentle elevation adjustment while staying behind back
const TP_PITCH_MIN = 0.08; // ~4.6 deg ground-hug
const TP_PITCH_MAX = 0.92; // ~52.7 deg elevated rear angle (never flips overhead in front!)
const EVF_PITCH_MIN = -0.52;
const EVF_PITCH_MAX = 0.56;
const TP_ZOOM_MIN = 5.2;
const TP_ZOOM_MAX = 14.0;
const TP_ZOOM_DESKTOP = 8.9; // calibrated ~35–36% character screen height at 50 deg FOV
const TP_ZOOM_MOBILE = 11.4;
const TP_PITCH_DEFAULT = 0.194; // ~11.1 deg gentle downward pitch -> horizon ~29–33% Y
const ARROW_TAP_YAW = (2.0 * Math.PI) / 180; // exact 2.0 deg per quick tap
const ARROW_TAP_PITCH = (1.0 * Math.PI) / 180; // exact 1.0 deg per quick tap

const arrowKeys = new Map<string, number>();

type CameraMode =
  | 'intro'
  | 'exploration'
  | 'walking'
  | 'interaction'
  | 'photography'
  | 'scrapbook';

// Collision-aware horizontal ray-vs-circle pull-in so the trailing camera never clips inside obstacles
function clampCameraAgainstObstacles(
  px: number,
  pz: number,
  cx: number,
  cz: number
): { x: number; z: number } {
  const dx = cx - px;
  const dz = cz - pz;
  const dist = Math.hypot(dx, dz);
  if (dist < 0.01) return { x: cx, z: cz };

  let bestT = 1.0;
  const dirX = dx / dist;
  const dirZ = dz / dist;
  const pad = 0.55;

  for (const col of WORLD_COLLIDERS) {
    const r = col.radius + pad;
    const fx = px - col.x;
    const fz = pz - col.z;
    const b = 2 * (fx * dirX + fz * dirZ);
    const c = fx * fx + fz * fz - r * r;
    let disc = b * b - 4 * c;
    if (disc < 0) continue;
    disc = Math.sqrt(disc);
    const t1 = (-b - disc) * 0.5;
    if (t1 > 0.25 && t1 < dist * bestT) {
      bestT = Math.max(0.26, (t1 - 0.15) / dist);
    }
  }

  return {
    x: px + dx * bestT,
    z: pz + dz * bestT,
  };
}

export function CameraController() {
  const { camera, gl, scene, size } = useThree();
  const draggingRef = useRef(false);
  const lastPtrRef = useRef({ x: 0, y: 0 });
  const prevCameraOpenRef = useRef(false);
  const prevPhaseRef = useRef('loading');
  const introTimerRef = useRef(0);
  const initializedRef = useRef(false);

  // Reusable math objects (zero per-frame GC allocations)
  const playerPosRef = useRef(new THREE.Vector3());
  const playerQuatRef = useRef(new THREE.Quaternion());
  const offsetVecRef = useRef(new THREE.Vector3());
  const desiredPosRef = useRef(new THREE.Vector3());
  const desiredTargetRef = useRef(new THREE.Vector3());
  const smoothedTargetRef = useRef(new THREE.Vector3());
  const lookMatrixRef = useRef(new THREE.Matrix4());
  const desiredQuatRef = useRef(new THREE.Quaternion());
  const upVec = useMemo(() => new THREE.Vector3(0, 1, 0), []);
  const forwardVec = useMemo(() => new THREE.Vector3(), []);
  const raycaster = useMemo(() => new THREE.Raycaster(), []);
  const projVec = useMemo(() => new THREE.Vector3(), []);
  const focusCheckRef = useRef(0);

  // Exact initial behind-the-back spawn framing
  useEffect(() => {
    const isPortrait = size.width < 768;
    const baseZoom = isPortrait ? TP_ZOOM_MOBILE : TP_ZOOM_DESKTOP;
    if (!initializedRef.current) {
      initializedRef.current = true;
      livePlayer.tpZoom = baseZoom;
      livePlayer.targetTpZoom = baseZoom;
      livePlayer.camZoom = baseZoom;
      livePlayer.tpPitch = TP_PITCH_DEFAULT;
      livePlayer.targetTpPitch = TP_PITCH_DEFAULT;
      livePlayer.camPitch = TP_PITCH_DEFAULT;
      livePlayer.evfPitch = 0;
      livePlayer.targetEvfPitch = 0;
      livePlayer.camYaw = livePlayer.yaw;

      const targetY = livePlayer.y + 2.82;
      const sinP = Math.sin(TP_PITCH_DEFAULT);
      const cosP = Math.cos(TP_PITCH_DEFAULT);
      playerPosRef.current.set(livePlayer.x, livePlayer.y, livePlayer.z);
      playerQuatRef.current.setFromAxisAngle(upVec, livePlayer.yaw);
      offsetVecRef.current.set(0, 2.82 + sinP * baseZoom, cosP * baseZoom).applyQuaternion(playerQuatRef.current);
      camera.position.copy(playerPosRef.current).add(offsetVecRef.current);
      smoothedTargetRef.current.set(livePlayer.x, targetY, livePlayer.z);
      camera.lookAt(smoothedTargetRef.current);
    }
  }, [camera, size.width, upVec]);

  // EVF capture & keyboard look controls (steer character + trailing camera together!)
  useEffect(() => {
    const triggerShot = () => {
      const store = usePortfolioStore.getState();
      if (store.phase !== 'world' || store.scrapbookOpen || store.selfieBoothOpen) return;

      if (!store.cameraOpen) {
        store.setCameraOpen(true);
        return;
      }

      audioEngine.playShutter();
      store.triggerShutterFlash();

      raycaster.setFromCamera(new THREE.Vector2(0, 0), camera);
      const hits = raycaster.intersectObjects(scene.children, true);
      let hitPos: [number, number, number] | undefined;
      for (const h of hits) {
        if (h.object.name === 'sky-dome' || h.distance < 1.2) continue;
        hitPos = [h.point.x, h.point.y, h.point.z];
        break;
      }
      if (!hitPos) {
        camera.getWorldDirection(forwardVec);
        const fx = livePlayer.x + forwardVec.x * 26;
        const fz = livePlayer.z + forwardVec.z * 26;
        hitPos = [fx, getTerrainHeight(fx, fz), fz];
      }

      const lockedChapterId = store.focusChapterId;
      const lockedCh = lockedChapterId ? CHAPTERS.find((c) => c.id === lockedChapterId) : undefined;
      const isNewUnlock = lockedCh && !store.unlockedChapters.includes(lockedCh.id);

      const dateStr = new Date().toLocaleDateString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      });

      livePlayer.captureRequest = (dataUrl: string) => {
        store.recordPhoto(
          {
            id: `photo-${Date.now()}`,
            dataUrl,
            caption: lockedCh ? `Chapter ${lockedCh.num} · ${lockedCh.title}` : 'Valley Snapshot',
            date: dateStr,
            chapterId: lockedCh?.id,
          },
          hitPos
        );
        if (isNewUnlock) {
          audioEngine.playChapterUnlock();
          audioEngine.playPolaroidPrint();
        }
      };
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      const store = usePortfolioStore.getState();
      if (store.scrapbookOpen || store.selfieBoothOpen || store.phase === 'loading') {
        return;
      }

      if (e.code === 'ArrowLeft' || e.code === 'ArrowRight' || e.code === 'ArrowUp' || e.code === 'ArrowDown') {
        e.preventDefault();
        if (!e.repeat) {
          // ArrowLeft / ArrowRight steer the CHARACTER (so camera ALWAYS stays strictly behind!)
          if (e.code === 'ArrowLeft') livePlayer.targetYaw += ARROW_TAP_YAW;
          if (e.code === 'ArrowRight') livePlayer.targetYaw -= ARROW_TAP_YAW;
          if (e.code === 'ArrowUp') {
            if (store.cameraOpen) {
              livePlayer.targetEvfPitch = THREE.MathUtils.clamp(livePlayer.targetEvfPitch - ARROW_TAP_PITCH, EVF_PITCH_MIN, EVF_PITCH_MAX);
            } else {
              livePlayer.targetTpPitch = THREE.MathUtils.clamp(livePlayer.targetTpPitch - ARROW_TAP_PITCH, TP_PITCH_MIN, TP_PITCH_MAX);
            }
          }
          if (e.code === 'ArrowDown') {
            if (store.cameraOpen) {
              livePlayer.targetEvfPitch = THREE.MathUtils.clamp(livePlayer.targetEvfPitch + ARROW_TAP_PITCH, EVF_PITCH_MIN, EVF_PITCH_MAX);
            } else {
              livePlayer.targetTpPitch = THREE.MathUtils.clamp(livePlayer.targetTpPitch + ARROW_TAP_PITCH, TP_PITCH_MIN, TP_PITCH_MAX);
            }
          }
        }
        arrowKeys.set(e.code, performance.now());
      }

      if (e.code === 'Space' && !e.repeat) {
        e.preventDefault();
        triggerShot();
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      arrowKeys.delete(e.code);
    };
    const onBlur = () => {
      arrowKeys.clear();
      draggingRef.current = false;
      gl.domElement.style.cursor = 'grab';
    };
    const onCustomShoot = () => triggerShot();

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    window.addEventListener('anish-evf-shoot', onCustomShoot);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
      window.removeEventListener('anish-evf-shoot', onCustomShoot);
    };
  }, [camera, forwardVec, gl, raycaster, scene]);

  // Drag steering (NEVER detaches camera to orbit in front — horizontal drag turns player + trailing camera together!)
  useEffect(() => {
    const dom = gl.domElement;
    dom.style.cursor = 'grab';

    const onPointerDown = (e: PointerEvent) => {
      const store = usePortfolioStore.getState();
      if (store.scrapbookOpen || store.selfieBoothOpen || store.phase !== 'world') return;
      if (e.target !== dom) return;
      draggingRef.current = true;
      lastPtrRef.current = { x: e.clientX, y: e.clientY };
      dom.style.cursor = 'grabbing';
    };

    const onPointerMove = (e: PointerEvent) => {
      if (!draggingRef.current) return;
      const store = usePortfolioStore.getState();
      if (store.scrapbookOpen || store.selfieBoothOpen || store.phase !== 'world') {
        draggingRef.current = false;
        dom.style.cursor = 'grab';
        return;
      }

      const dx = e.clientX - lastPtrRef.current.x;
      const dy = e.clientY - lastPtrRef.current.y;
      lastPtrRef.current = { x: e.clientX, y: e.clientY };

      // Steer character facing direction so camera stays locked behind character's back
      livePlayer.targetYaw -= dx * DRAG_SENS_YAW;

      if (store.cameraOpen) {
        livePlayer.targetEvfPitch = THREE.MathUtils.clamp(livePlayer.targetEvfPitch + dy * DRAG_SENS_PITCH, EVF_PITCH_MIN, EVF_PITCH_MAX);
      } else {
        livePlayer.targetTpPitch = THREE.MathUtils.clamp(livePlayer.targetTpPitch + dy * DRAG_SENS_PITCH, TP_PITCH_MIN, TP_PITCH_MAX);
      }
    };

    const onPointerUp = () => {
      draggingRef.current = false;
      dom.style.cursor = 'grab';
    };

    const onWheel = (e: WheelEvent) => {
      const store = usePortfolioStore.getState();
      if (store.scrapbookOpen || store.selfieBoothOpen || store.phase !== 'world') return;
      if (store.cameraOpen) {
        store.setFocalLength(store.focalLength + (e.deltaY > 0 ? -5 : 5));
      } else {
        livePlayer.targetTpZoom = THREE.MathUtils.clamp(
          livePlayer.targetTpZoom + e.deltaY * 0.0085,
          TP_ZOOM_MIN,
          TP_ZOOM_MAX
        );
      }
    };

    dom.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('pointercancel', onPointerUp);
    dom.addEventListener('wheel', onWheel, { passive: true });
    return () => {
      dom.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointercancel', onPointerUp);
      dom.removeEventListener('wheel', onWheel);
    };
  }, [gl]);

  useFrame((_, rawDelta) => {
    const delta = Math.min(rawDelta, 0.05);
    const store = usePortfolioStore.getState();
    const persp = camera as THREE.PerspectiveCamera;

    // 1. Freeze cleanly while Scrapbook / Selfie Booth / Simple Version are open
    if (store.scrapbookOpen || store.selfieBoothOpen) {
      livePlayer.cameraState = 'scrapbook';
      arrowKeys.clear();
      return;
    }

    // 2. Smooth phase transitions (intro ease-in & EVF pitch reset)
    if (prevPhaseRef.current === 'loading' && store.phase === 'revealing') {
      introTimerRef.current = 1.4;
      const baseZoom = size.width < 768 ? TP_ZOOM_MOBILE : TP_ZOOM_DESKTOP;
      livePlayer.tpZoom = baseZoom + 1.5;
      livePlayer.targetTpZoom = baseZoom;
    }
    prevPhaseRef.current = store.phase;

    if (store.cameraOpen && !prevCameraOpenRef.current) {
      livePlayer.targetEvfPitch = 0.0;
      livePlayer.evfPitch = 0.0;
    }
    prevCameraOpenRef.current = store.cameraOpen;

    // 3. Determine active camera state
    let mode: CameraMode = 'exploration';
    if (introTimerRef.current > 0) {
      introTimerRef.current = Math.max(0, introTimerRef.current - delta);
      mode = 'intro';
    } else if (store.cameraOpen) {
      mode = 'photography';
    } else if (livePlayer.speed > 0.45) {
      mode = 'walking';
    } else if (store.nearbyInteract !== null) {
      mode = 'interaction';
    }
    livePlayer.cameraState = mode;

    // 4. Held arrow key continuous steering (starts after 120ms so quick taps stay exact 2.0° / 1.0°!)
    if (store.phase === 'world') {
      const nowMs = performance.now();
      const held = (code: string) => {
        const t0 = arrowKeys.get(code);
        return t0 !== undefined && nowMs - t0 > 120;
      };
      const yawSpeed = 1.65;
      const pitchSpeed = 0.85;
      if (held('ArrowLeft')) livePlayer.targetYaw += yawSpeed * delta;
      if (held('ArrowRight')) livePlayer.targetYaw -= yawSpeed * delta;
      if (held('ArrowUp')) {
        if (store.cameraOpen) {
          livePlayer.targetEvfPitch = THREE.MathUtils.clamp(livePlayer.targetEvfPitch - pitchSpeed * delta, EVF_PITCH_MIN, EVF_PITCH_MAX);
        } else {
          livePlayer.targetTpPitch = THREE.MathUtils.clamp(livePlayer.targetTpPitch - pitchSpeed * delta, TP_PITCH_MIN, TP_PITCH_MAX);
        }
      }
      if (held('ArrowDown')) {
        if (store.cameraOpen) {
          livePlayer.targetEvfPitch = THREE.MathUtils.clamp(livePlayer.targetEvfPitch + pitchSpeed * delta, EVF_PITCH_MIN, EVF_PITCH_MAX);
        } else {
          livePlayer.targetTpPitch = THREE.MathUtils.clamp(livePlayer.targetTpPitch + pitchSpeed * delta, TP_PITCH_MIN, TP_PITCH_MAX);
        }
      }
    }

    // 5. Damped pitch/zoom + sync shared camYaw to character's orientation (player ALWAYS leads!)
    const pitchDamp = 1 - Math.exp(-14.5 * delta);
    const zoomDamp = 1 - Math.exp(-9.5 * delta);
    livePlayer.tpPitch = THREE.MathUtils.lerp(livePlayer.tpPitch, livePlayer.targetTpPitch, pitchDamp);
    livePlayer.evfPitch = THREE.MathUtils.lerp(livePlayer.evfPitch, livePlayer.targetEvfPitch, pitchDamp);
    livePlayer.tpZoom = THREE.MathUtils.lerp(livePlayer.tpZoom, livePlayer.targetTpZoom, zoomDamp);
    livePlayer.camPitch = store.cameraOpen ? livePlayer.evfPitch : livePlayer.tpPitch;
    livePlayer.camZoom = livePlayer.tpZoom;

    // Shortest-angle follow of character yaw (never flips 180°, never drifts in front!)
    let followYawDiff = livePlayer.yaw - livePlayer.camYaw;
    while (followYawDiff > Math.PI) followYawDiff -= Math.PI * 2;
    while (followYawDiff < -Math.PI) followYawDiff += Math.PI * 2;
    const yawFollowSpeed = mode === 'photography' ? 16.0 : 12.0;
    livePlayer.camYaw += followYawDiff * (1 - Math.exp(-yawFollowSpeed * delta));

    // Character world position & quaternion driving the trailing offset
    playerPosRef.current.set(livePlayer.x, livePlayer.y, livePlayer.z);
    playerQuatRef.current.setFromAxisAngle(upVec, livePlayer.camYaw);

    if (mode === 'photography') {
      // Eye-level Sony A7C II viewfinder camera mounted directly inside player's head looking forward along -Z
      offsetVecRef.current.set(0, 2.38, 0);
      desiredPosRef.current.copy(playerPosRef.current).add(offsetVecRef.current);

      const cosP = Math.cos(livePlayer.evfPitch);
      const sinP = Math.sin(livePlayer.evfPitch);
      forwardVec.set(0, -sinP * 20, -cosP * 20).applyQuaternion(playerQuatRef.current);
      desiredTargetRef.current.copy(desiredPosRef.current).add(forwardVec);

      const posSmooth = 1 - Math.exp(-13.5 * delta);
      const rotSmooth = 1 - Math.exp(-15.0 * delta);
      camera.position.lerp(desiredPosRef.current, posSmooth);
      smoothedTargetRef.current.lerp(desiredTargetRef.current, rotSmooth);
      lookMatrixRef.current.lookAt(camera.position, smoothedTargetRef.current, upVec);
      desiredQuatRef.current.setFromRotationMatrix(lookMatrixRef.current);
      camera.quaternion.slerp(desiredQuatRef.current, rotSmooth);

      const targetFov = THREE.MathUtils.mapLinear(store.focalLength, 24, 105, 58, 19);
      persp.fov = THREE.MathUtils.lerp(persp.fov, targetFov, 1 - Math.exp(-11 * delta));
      persp.updateProjectionMatrix();

      // Autofocus lock & raycast distance (~10Hz)
      focusCheckRef.current += delta;
      if (focusCheckRef.current > 0.1) {
        focusCheckRef.current = 0;
        camera.getWorldDirection(forwardVec);

        let lockedId: number | null = null;
        let bestDot = 0.89;
        for (const ch of CHAPTERS) {
          const chY = getTerrainHeight(ch.position[0], ch.position[1]) + 3.2;
          const toCh = new THREE.Vector3(ch.position[0] - desiredPosRef.current.x, chY - desiredPosRef.current.y, ch.position[1] - desiredPosRef.current.z);
          const dist = toCh.length();
          if (dist < 62) {
            toCh.normalize();
            const d = forwardVec.dot(toCh);
            if (d > bestDot) {
              bestDot = d;
              lockedId = ch.id;
            }
          }
        }

        raycaster.setFromCamera(new THREE.Vector2(0, 0), camera);
        const hits = raycaster.intersectObjects(scene.children, true);
        let distReadout = 74.3;
        for (const h of hits) {
          if (h.object.name === 'sky-dome' || h.distance < 1.2) continue;
          distReadout = Math.min(99.9, h.distance);
          break;
        }
        store.setFocusInfo(lockedId, Number(distReadout.toFixed(1)));
      }
    } else {
      // STRICT BEHIND-THE-BACK TRAILING OFFSET:
      // Character forward = -Z, so local offset behind character's back = (0, targetH + sin(pitch)*d, +cos(pitch)*d)
      const interactionPull = mode === 'interaction' ? -0.85 : 0;
      const followDist = THREE.MathUtils.clamp(livePlayer.tpZoom + interactionPull, TP_ZOOM_MIN, TP_ZOOM_MAX);
      const pitch = livePlayer.tpPitch;
      const targetHeight = 2.82;

      offsetVecRef.current
        .set(0, targetHeight + Math.sin(pitch) * followDist, Math.cos(pitch) * followDist)
        .applyQuaternion(playerQuatRef.current);

      const rawPosX = playerPosRef.current.x + offsetVecRef.current.x;
      const rawPosZ = playerPosRef.current.z + offsetVecRef.current.z;
      const clampedXZ = clampCameraAgainstObstacles(playerPosRef.current.x, playerPosRef.current.z, rawPosX, rawPosZ);

      let camY = playerPosRef.current.y + offsetVecRef.current.y;
      const groundUnderCam = getTerrainHeight(clampedXZ.x, clampedXZ.z);
      if (camY < groundUnderCam + 1.05) camY = groundUnderCam + 1.05;

      desiredPosRef.current.set(clampedXZ.x, camY, clampedXZ.z);
      // Keep the character dead-center horizontally at shoulder/helmet target height
      desiredTargetRef.current.set(playerPosRef.current.x, playerPosRef.current.y + targetHeight, playerPosRef.current.z);

      // Exponential damping + quaternion slerp (silky smooth, zero snapping, zero oscillation!)
      const followSpeed = mode === 'walking' ? 9.5 : mode === 'intro' ? 5.5 : 11.5;
      const rotSpeed = mode === 'walking' ? 11.0 : 13.0;
      const posSmooth = 1 - Math.exp(-followSpeed * delta);
      const rotSmooth = 1 - Math.exp(-rotSpeed * delta);

      camera.position.lerp(desiredPosRef.current, posSmooth);
      smoothedTargetRef.current.lerp(desiredTargetRef.current, rotSmooth);
      lookMatrixRef.current.lookAt(camera.position, smoothedTargetRef.current, upVec);
      desiredQuatRef.current.setFromRotationMatrix(lookMatrixRef.current);
      camera.quaternion.slerp(desiredQuatRef.current, rotSmooth);

      const targetFov = livePlayer.isRunning ? 52.0 : 50.0;
      persp.fov = THREE.MathUtils.lerp(persp.fov, targetFov, 1 - Math.exp(-7.5 * delta));
      persp.updateProjectionMatrix();
    }

    // 6. Project active chapter red-diamond waypoint into screen coords
    const activeCh = CHAPTERS.find((c) => c.id === store.activeChapterId) ?? CHAPTERS[0];
    const wy = getTerrainHeight(activeCh.position[0], activeCh.position[1]) + 7.2;
    projVec.set(activeCh.position[0], wy, activeCh.position[1]);
    projVec.project(camera);
    const inFront = projVec.z >= -1 && projVec.z <= 1;
    const sx = (projVec.x * 0.5 + 0.5) * size.width;
    const sy = (-projVec.y * 0.5 + 0.5) * size.height;
    const dist = Math.round(Math.hypot(livePlayer.x - activeCh.position[0], livePlayer.z - activeCh.position[1]));

    livePlayer.waypoint.x = THREE.MathUtils.clamp(sx, 48, size.width - 48);
    livePlayer.waypoint.y = THREE.MathUtils.clamp(sy, 72, size.height - 110);
    livePlayer.waypoint.visible =
      inFront && !store.cameraOpen && !store.scrapbookOpen && !store.selfieBoothOpen && store.phase === 'world';
    livePlayer.waypoint.dist = dist;
    livePlayer.waypoint.num = activeCh.num;
  });

  return null;
}
