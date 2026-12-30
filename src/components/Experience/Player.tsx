'use client';

import React, { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import {
  getSurfaceAt,
  getTerrainHeight,
  resolveWorldCollisions,
} from '@/lib/worldTerrain';
import { CHAPTERS, SELFIE_BOOTH_POS } from '@/data/portfolioData';
import { livePlayer, usePortfolioStore } from '@/store/usePortfolioStore';
import { audioEngine } from '@/lib/audioEngine';
import { InkBox, InkCylinder, InkSphere } from './InkMesh';

const keysPressed = new Set<string>();

export function Player() {
  const rootRef = useRef<THREE.Group>(null);
  const bodyRef = useRef<THREE.Group>(null);
  const hipsRef = useRef<THREE.Group>(null);
  const upperBodyRef = useRef<THREE.Group>(null);
  const armLRef = useRef<THREE.Group>(null);
  const armRRef = useRef<THREE.Group>(null);
  const legLRef = useRef<THREE.Group>(null);
  const legRRef = useRef<THREE.Group>(null);
  const kneeLRef = useRef<THREE.Group>(null);
  const kneeRRef = useRef<THREE.Group>(null);
  const footLRef = useRef<THREE.Group>(null);
  const footRRef = useRef<THREE.Group>(null);
  const strideRef = useRef(0);
  const stepPhaseTickRef = useRef(0);
  const footSideRef = useRef<'left' | 'right'>('left');
  const wasWalkingRef = useRef(false);
  const wasGroundedRef = useRef(true);
  const nearCheckRef = useRef(0);

  const shadowGeo = useMemo(() => new THREE.CircleGeometry(0.82, 16), []);
  useEffect(() => () => shadowGeo.dispose(), [shadowGeo]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const code = e.code;
      const key = e.key.toLowerCase();
      const store = usePortfolioStore.getState();

      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) {
        return;
      }

      if (code === 'Escape' || key === 'escape') {
        keysPressed.clear();
        if (store.cameraOpen) store.setCameraOpen(false);
        else if (store.scrapbookOpen) store.closeScrapbook();
        else if (store.selfieBoothOpen) store.setSelfieBoothOpen(false);
        else if (store.volumePopoverOpen) store.setVolumePopoverOpen(false);
        else if (store.colourPopoverOpen) store.setColourPopoverOpen(false);
        return;
      }

      if (store.phase === 'loading') return;

      // Ensure Web Audio & preloaded footstep buffers unlock on first gameplay key gesture
      audioEngine.unlockAndStartAmbience();

      if (code) keysPressed.add(code);

      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(code)) {
        e.preventDefault();
      }

      if (e.repeat) return;

      // Global shortcuts supporting both e.code and e.key for universal reliability
      if ((code === 'KeyB' || key === 'b') && !store.selfieBoothOpen) {
        keysPressed.clear();
        audioEngine.playBookOpen();
        if (store.scrapbookOpen) store.closeScrapbook();
        else store.openScrapbook();
        return;
      }
      if ((code === 'KeyV' || key === 'v') && !store.scrapbookOpen && !store.selfieBoothOpen) {
        store.toggleColorMode();
        return;
      }
      if ((code === 'KeyG' || key === 'g') && !store.scrapbookOpen && !store.selfieBoothOpen) {
        audioEngine.playWindGust();
        store.triggerWindGust();
        return;
      }
      if (code === 'KeyM' || key === 'm') {
        store.toggleMute();
        return;
      }
      if ((code === 'KeyC' || key === 'c') && !store.scrapbookOpen && !store.selfieBoothOpen) {
        keysPressed.clear();
        store.toggleCamera();
        return;
      }
      if ((code === 'KeyE' || key === 'e') && !store.scrapbookOpen && !store.selfieBoothOpen && !store.cameraOpen) {
        if (store.nearbyInteract === 'selfie-booth') {
          keysPressed.clear();
          store.setSelfieBoothOpen(true);
        } else if (typeof store.nearbyInteract === 'number') {
          const ch = CHAPTERS.find((c) => c.id === store.nearbyInteract);
          if (ch) {
            keysPressed.clear();
            if (!store.unlockedChapters.includes(ch.id)) {
              store.unlockChapter(ch.id);
              audioEngine.playChapterUnlock();
            }
            audioEngine.playBookOpen();
            store.openScrapbook(ch.spreadIndex);
          }
        }
        return;
      }
      if ((code === 'KeyF' || key === 'f') && livePlayer.isGrounded && !store.cameraOpen && !store.scrapbookOpen && !store.selfieBoothOpen) {
        livePlayer.vy = 6.8;
        livePlayer.isGrounded = false;
        audioEngine.stopFootsteps();
      }
      if (
        (code === 'KeyW' || code === 'KeyA' || code === 'KeyS' || code === 'KeyD') &&
        store.controlHintVisible
      ) {
        store.dismissControlHint();
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      keysPressed.delete(e.code);
    };

    const onBlur = () => keysPressed.clear();

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
    };
  }, []);

  useFrame((state, rawDelta) => {
    const delta = Math.min(rawDelta, 0.05);
    const store = usePortfolioStore.getState();

    // Teleport handler if invoked from UI
    if (livePlayer.teleportTarget) {
      livePlayer.x = livePlayer.teleportTarget.x;
      livePlayer.z = livePlayer.teleportTarget.z;
      livePlayer.yaw = livePlayer.teleportTarget.yaw;
      livePlayer.targetYaw = livePlayer.teleportTarget.yaw;
      livePlayer.camYaw = livePlayer.teleportTarget.yaw;
      livePlayer.y = getTerrainHeight(livePlayer.x, livePlayer.z);
      livePlayer.teleportTarget = null;
    }

    const locked =
      store.phase === 'loading' ||
      store.scrapbookOpen ||
      store.selfieBoothOpen;

    let forwardInput = 0; // +1 = W (forward), -1 = S (backward, keeps character facing forward!)
    let turnInput = 0; // +1 = A (turn left / CCW), -1 = D (turn right / CW)

    if (!locked) {
      if (keysPressed.has('KeyW')) forwardInput += 1;
      if (keysPressed.has('KeyS')) forwardInput -= 1;
      if (keysPressed.has('KeyA')) turnInput += 1;
      if (keysPressed.has('KeyD')) turnInput -= 1;

      // Blend mobile virtual thumbstick: up/down walks forward/backward, left/right steers character smoothly!
      if (Math.abs(livePlayer.mobileJoyX) > 0.08 || Math.abs(livePlayer.mobileJoyY) > 0.08) {
        forwardInput += -livePlayer.mobileJoyY;
        turnInput += -livePlayer.mobileJoyX;
      }
    }

    forwardInput = THREE.MathUtils.clamp(forwardInput, -1, 1);
    turnInput = THREE.MathUtils.clamp(turnInput, -1, 1);

    // Turn character smoothly left/right (camera ALWAYS rotates behind the character!)
    if (Math.abs(turnInput) > 0.06) {
      const turnRate = store.cameraOpen ? 1.45 : 2.15;
      livePlayer.targetYaw += turnInput * turnRate * delta;
    }

    // Smooth shortest-angle damping toward targetYaw (prevents 180-deg flips & jitter!)
    let yawDiff = livePlayer.targetYaw - livePlayer.yaw;
    while (yawDiff > Math.PI) yawDiff -= Math.PI * 2;
    while (yawDiff < -Math.PI) yawDiff += Math.PI * 2;
    livePlayer.yaw += yawDiff * (1 - Math.exp(-delta * 13.5));

    const moving = Math.abs(forwardInput) > 0.08;
    const isRunning = !locked && (keysPressed.has('ShiftLeft') || keysPressed.has('ShiftRight')) && forwardInput > 0.1;
    const targetSpeed = moving
      ? store.cameraOpen
        ? 3.8
        : forwardInput < 0
          ? 3.8 // natural slower backward walk without turning character 180°!
          : isRunning
            ? 10.6
            : 6.4
      : 0;

    livePlayer.speed = THREE.MathUtils.lerp(
      livePlayer.speed,
      targetSpeed * (moving ? Math.abs(forwardInput) : 0),
      1 - Math.exp(-delta * (targetSpeed > livePlayer.speed ? 10 : 12))
    );
    livePlayer.walkDir = forwardInput < -0.05 ? -1 : 1;
    livePlayer.isRunning = isRunning;

    if (livePlayer.speed > 0.02 && moving) {
      // Forward vector of our character model is ( -sin(yaw), 0, -cos(yaw) )
      const fwdX = -Math.sin(livePlayer.yaw);
      const fwdZ = -Math.cos(livePlayer.yaw);
      const sign = Math.sign(forwardInput);
      const step = livePlayer.speed * sign * delta;

      const prevX = livePlayer.x;
      const prevZ = livePlayer.z;
      const resolved = resolveWorldCollisions(livePlayer.x + fwdX * step, livePlayer.z + fwdZ * step);
      livePlayer.x = resolved.x;
      livePlayer.z = resolved.z;
      livePlayer.velX = delta > 0 ? (livePlayer.x - prevX) / delta : 0;
      livePlayer.velZ = delta > 0 ? (livePlayer.z - prevZ) / delta : 0;
    } else {
      livePlayer.velX = THREE.MathUtils.lerp(livePlayer.velX, 0, 1 - Math.exp(-delta * 12));
      livePlayer.velZ = THREE.MathUtils.lerp(livePlayer.velZ, 0, 1 - Math.exp(-delta * 12));
    }

    // Ground clamping + jump/landing physics with surface-aware landing thud!
    const groundY = getTerrainHeight(livePlayer.x, livePlayer.z);
    if (!livePlayer.isGrounded) {
      const prevVy = livePlayer.vy;
      livePlayer.vy -= 18.5 * delta;
      livePlayer.y += livePlayer.vy * delta;
      if (livePlayer.y <= groundY) {
        livePlayer.y = groundY;
        livePlayer.vy = 0;
        livePlayer.isGrounded = true;
        if (!wasGroundedRef.current && !locked) {
          audioEngine.playLanding(getSurfaceAt(livePlayer.x, livePlayer.z), Math.abs(prevVy));
          // Prevent a duplicate walk footstep from double-firing on the exact landing frame
          stepPhaseTickRef.current = Math.floor((strideRef.current + Math.PI / 2) / Math.PI);
        }
      }
    } else {
      livePlayer.y = THREE.MathUtils.lerp(livePlayer.y, groundY, 1 - Math.exp(-delta * 18));
    }
    wasGroundedRef.current = livePlayer.isGrounded;

    // Apply transform & procedural animation
    if (rootRef.current) {
      rootRef.current.position.set(livePlayer.x, livePlayer.y, livePlayer.z);
      rootRef.current.rotation.y = livePlayer.yaw;
    }

    // Hide player mesh when aiming Sony EVF camera (first-person viewfinder view)
    if (bodyRef.current) {
      bodyRef.current.visible = !store.cameraOpen;
      const activelyWalking = !locked && livePlayer.speed > 0.35;

      if (activelyWalking && livePlayer.isGrounded) {
        // Minecraft-style rhythmic stride frequency matched to walk / backward / run!
        const freq = isRunning ? 12.6 : livePlayer.walkDir < 0 ? 6.2 : store.cameraOpen ? 6.4 : 8.4;
        strideRef.current += delta * freq * livePlayer.walkDir;

        const swing = Math.sin(strideRef.current);
        const cosS = Math.cos(strideRef.current);
        const amp = isRunning ? 0.68 : livePlayer.walkDir < 0 ? 0.34 : 0.48;
        const kneeAmp = isRunning ? 0.92 : livePlayer.walkDir < 0 ? 0.38 : 0.62;

        // Forward is -Z, so +rotation.x swings leg FORWARD (-Z) and -rotation.x bends knee BACKWARD (+Z)!
        const lHip = swing * amp;
        const rHip = -swing * amp;
        const lKnee = -Math.max(0, cosS) * kneeAmp;
        const rKnee = -Math.max(0, -cosS) * kneeAmp;

        const animBlend = 1 - Math.exp(-delta * 16);
        if (legLRef.current) legLRef.current.rotation.x = THREE.MathUtils.lerp(legLRef.current.rotation.x, lHip, animBlend);
        if (legRRef.current) legRRef.current.rotation.x = THREE.MathUtils.lerp(legRRef.current.rotation.x, rHip, animBlend);
        if (kneeLRef.current) kneeLRef.current.rotation.x = THREE.MathUtils.lerp(kneeLRef.current.rotation.x, lKnee, animBlend);
        if (kneeRRef.current) kneeRRef.current.rotation.x = THREE.MathUtils.lerp(kneeRRef.current.rotation.x, rKnee, animBlend);
        if (footLRef.current) footLRef.current.rotation.x = THREE.MathUtils.lerp(footLRef.current.rotation.x, -(lHip * 0.28 + lKnee * 0.38), animBlend);
        if (footRRef.current) footRRef.current.rotation.x = THREE.MathUtils.lerp(footRRef.current.rotation.x, -(rHip * 0.28 + rKnee * 0.38), animBlend);

        // Counter-swinging arms & subtle pelvic yaw twist
        if (armLRef.current) armLRef.current.rotation.x = THREE.MathUtils.lerp(armLRef.current.rotation.x, -swing * amp * 0.85, animBlend);
        if (armRRef.current) armRRef.current.rotation.x = THREE.MathUtils.lerp(armRRef.current.rotation.x, swing * amp * 0.85, animBlend);
        if (hipsRef.current) hipsRef.current.rotation.y = THREE.MathUtils.lerp(hipsRef.current.rotation.y, -swing * (isRunning ? 0.08 : 0.048), animBlend);

        // Body reaches LOWEST bounce (y=0) right at full foot-plant contact (cos = 0 -> stride = π/2, 3π/2...)
        bodyRef.current.position.y = Math.abs(cosS) * (isRunning ? 0.11 : 0.055);
        bodyRef.current.rotation.x = THREE.MathUtils.lerp(
          bodyRef.current.rotation.x,
          isRunning ? 0.11 : livePlayer.walkDir < 0 ? -0.04 : 0.04,
          animBlend
        );
        if (upperBodyRef.current) {
          upperBodyRef.current.position.y = THREE.MathUtils.lerp(upperBodyRef.current.position.y, 0, animBlend);
        }

        // Reset phase counter cleanly on start of a walk so no stale phantom step fires
        const contactTick = Math.floor((strideRef.current + Math.PI / 2) / Math.PI);
        if (!wasWalkingRef.current) {
          stepPhaseTickRef.current = contactTick;
        } else if (contactTick !== stepPhaseTickRef.current) {
          // Exact foot-contact event! Alternate left/right foot & sample material beneath player
          stepPhaseTickRef.current = contactTick;
          footSideRef.current = footSideRef.current === 'left' ? 'right' : 'left';
          const surface = getSurfaceAt(livePlayer.x, livePlayer.z);
          audioEngine.playFootstep(isRunning, surface, footSideRef.current);
        }
        wasWalkingRef.current = true;
      } else if (!livePlayer.isGrounded && !locked) {
        if (wasWalkingRef.current) {
          audioEngine.stopFootsteps();
          wasWalkingRef.current = false;
        }
        const airBlend = 1 - Math.exp(-delta * 10);
        if (legLRef.current) legLRef.current.rotation.x = THREE.MathUtils.lerp(legLRef.current.rotation.x, 0.34, airBlend);
        if (legRRef.current) legRRef.current.rotation.x = THREE.MathUtils.lerp(legRRef.current.rotation.x, -0.22, airBlend);
        if (kneeLRef.current) kneeLRef.current.rotation.x = THREE.MathUtils.lerp(kneeLRef.current.rotation.x, -0.58, airBlend);
        if (kneeRRef.current) kneeRRef.current.rotation.x = THREE.MathUtils.lerp(kneeRRef.current.rotation.x, -0.45, airBlend);
        if (footLRef.current) footLRef.current.rotation.x = THREE.MathUtils.lerp(footLRef.current.rotation.x, -0.18, airBlend);
        if (footRRef.current) footRRef.current.rotation.x = THREE.MathUtils.lerp(footRRef.current.rotation.x, -0.12, airBlend);
        if (armLRef.current) armLRef.current.rotation.x = THREE.MathUtils.lerp(armLRef.current.rotation.x, -0.45, airBlend);
        if (armRRef.current) armRRef.current.rotation.x = THREE.MathUtils.lerp(armRRef.current.rotation.x, -0.32, airBlend);
      } else {
        if (wasWalkingRef.current) {
          // Stop footsteps immediately when player stops, jumps, or opens a modal
          audioEngine.stopFootsteps();
          wasWalkingRef.current = false;
        }
        const t = state.clock.elapsedTime;
        const idleBlend = 1 - Math.exp(-delta * 12);
        if (armLRef.current) armLRef.current.rotation.x = THREE.MathUtils.lerp(armLRef.current.rotation.x, 0, idleBlend);
        if (armRRef.current) armRRef.current.rotation.x = THREE.MathUtils.lerp(armRRef.current.rotation.x, 0, idleBlend);
        if (legLRef.current) legLRef.current.rotation.x = THREE.MathUtils.lerp(legLRef.current.rotation.x, 0, idleBlend);
        if (legRRef.current) legRRef.current.rotation.x = THREE.MathUtils.lerp(legRRef.current.rotation.x, 0, idleBlend);
        if (kneeLRef.current) kneeLRef.current.rotation.x = THREE.MathUtils.lerp(kneeLRef.current.rotation.x, 0, idleBlend);
        if (kneeRRef.current) kneeRRef.current.rotation.x = THREE.MathUtils.lerp(kneeRRef.current.rotation.x, 0, idleBlend);
        if (footLRef.current) footLRef.current.rotation.x = THREE.MathUtils.lerp(footLRef.current.rotation.x, 0, idleBlend);
        if (footRRef.current) footRRef.current.rotation.x = THREE.MathUtils.lerp(footRRef.current.rotation.x, 0, idleBlend);
        if (hipsRef.current) hipsRef.current.rotation.y = THREE.MathUtils.lerp(hipsRef.current.rotation.y, 0, idleBlend);
        // Keep both feet firmly planted on y=0 during idle; breathing lifts upper body only!
        bodyRef.current.position.y = THREE.MathUtils.lerp(bodyRef.current.position.y, 0, idleBlend);
        bodyRef.current.rotation.x = THREE.MathUtils.lerp(bodyRef.current.rotation.x, 0, idleBlend);
        if (upperBodyRef.current) {
          upperBodyRef.current.position.y = Math.sin(t * 2.1) * 0.028;
        }
      }
    }

    // Periodic proximity & objective HUD update (throttled ~8Hz so zero 60fps React rerenders!)
    nearCheckRef.current += delta;
    if (nearCheckRef.current > 0.12) {
      nearCheckRef.current = 0;

      const activeCh = CHAPTERS.find((c) => c.id === store.activeChapterId) ?? CHAPTERS[0];
      const activeDist = Math.hypot(livePlayer.x - activeCh.position[0], livePlayer.z - activeCh.position[1]);
      if (Math.abs(activeDist - store.activeDistance) >= 1) {
        store.setObjectiveHUD(activeCh.id, activeDist);
      }

      const dBooth = Math.hypot(livePlayer.x - SELFIE_BOOTH_POS[0], livePlayer.z - SELFIE_BOOTH_POS[1]);
      let interact: 'selfie-booth' | number | null = null;
      if (dBooth < 5.6) {
        interact = 'selfie-booth';
      } else {
        for (const ch of CHAPTERS) {
          if (Math.hypot(livePlayer.x - ch.position[0], livePlayer.z - ch.position[1]) < 11) {
            interact = ch.id;
            break;
          }
        }
      }
      if (interact !== store.nearbyInteract) {
        store.setNearbyInteract(interact);
      }
    }
  });

  return (
    <group ref={rootRef}>
      {/* Grounded contact shadow matching pranaybisht.com */}
      <mesh geometry={shadowGeo} rotation={[-Math.PI / 2, 0, 0]} position={[0.16, 0.04, -0.18]}>
        <meshBasicMaterial color="#000000" transparent opacity={0.34} depthWrite={false} />
      </mesh>

      <group ref={bodyRef}>
        {/* Articulated Hips Rig: Hips -> Left/Right Upper Leg (blue hakama) -> Lower Leg (cuff + ankle wrap) -> Foot (sandal) */}
        <group ref={hipsRef} position={[0, 1.08, 0]}>
          {/* Compact blue hakama waistband tucked cleanly under crimson waist armor (open gap below y=1.01!) */}
          <InkBox size={[0.84, 0.18, 0.46]} position={[0, 0.02, 0]} color="#1c3563" outline={0.038} />

          {/* LEFT LEG (separate independent 3D geometry with clear central gap!) */}
          <group ref={legLRef} position={[-0.25, -0.04, 0]}>
            {/* Upper blue hakama leg */}
            <InkBox size={[0.31, 0.46, 0.42]} position={[0, -0.22, 0]} color="#1c3563" outline={0.032} />
            {/* Knee articulation pivot */}
            <group ref={kneeLRef} position={[0, -0.44, 0]}>
              {/* Lower blue hakama trouser leg / flared cuff */}
              <InkBox size={[0.32, 0.34, 0.42]} position={[0, -0.17, 0]} color="#1a315c" outline={0.032} />
              {/* Crisp ivory ankle wrap / tabi */}
              <InkBox size={[0.24, 0.12, 0.3]} position={[0, -0.37, 0]} color="#dad4c8" outline={0.022} />
              {/* Foot pivot (sole sits cleanly at world y = 0.00m!) */}
              <group ref={footLRef} position={[0, -0.46, -0.03]}>
                <InkBox size={[0.26, 0.14, 0.4]} position={[0, -0.07, -0.03]} color="#232328" outline={0.028} />
                <InkBox size={[0.27, 0.04, 0.41]} position={[0, -0.12, -0.03]} color="#6b4a2e" outline={0} />
              </group>
            </group>
          </group>

          {/* RIGHT LEG (symmetrical independent 3D geometry mirroring left!) */}
          <group ref={legRRef} position={[0.25, -0.04, 0]}>
            {/* Upper blue hakama leg */}
            <InkBox size={[0.31, 0.46, 0.42]} position={[0, -0.22, 0]} color="#1c3563" outline={0.032} />
            {/* Knee articulation pivot */}
            <group ref={kneeRRef} position={[0, -0.44, 0]}>
              {/* Lower blue hakama trouser leg / flared cuff */}
              <InkBox size={[0.32, 0.34, 0.42]} position={[0, -0.17, 0]} color="#1a315c" outline={0.032} />
              {/* Crisp ivory ankle wrap / tabi */}
              <InkBox size={[0.24, 0.12, 0.3]} position={[0, -0.37, 0]} color="#dad4c8" outline={0.022} />
              {/* Foot pivot (sole sits cleanly at world y = 0.00m!) */}
              <group ref={footRRef} position={[0, -0.46, -0.03]}>
                <InkBox size={[0.26, 0.14, 0.4]} position={[0, -0.07, -0.03]} color="#232328" outline={0.028} />
                <InkBox size={[0.27, 0.04, 0.41]} position={[0, -0.12, -0.03]} color="#6b4a2e" outline={0} />
              </group>
            </group>
          </group>
        </group>

        {/* Upper Body (subtle breathing lifts torso/arms/head while both feet stay firmly planted!) */}
        <group ref={upperBodyRef}>
          {/* Crimson Waist Tassets / Armor Plates (slightly raised so full leg separation reads unmistakably!) */}
          <InkBox size={[0.92, 0.3, 0.54]} position={[0, 1.2, 0]} color="#b42321" outline={0.038} />
          <InkBox size={[0.94, 0.08, 0.56]} position={[0, 1.31, 0]} color="#1f2026" outline={0.015} />

          {/* Crimson Lamellar Chest Armor */}
          <InkBox size={[0.88, 0.78, 0.5]} position={[0, 1.66, 0]} color="#b92b27" outline={0.045} />
          {/* Horizontal dark armor lacing bands (iconic back silhouette!) */}
          {[1.44, 1.6, 1.76, 1.92].map((y, idx) => (
            <InkBox key={idx} size={[0.9, 0.045, 0.52]} position={[0, y, 0]} color="#1a1a1d" outline={0} />
          ))}
          {/* Gold Collar Trim */}
          <InkBox size={[0.66, 0.1, 0.54]} position={[0, 2.04, 0]} color="#e2b43b" outline={0.02} />

          {/* Katana slung diagonally across back */}
          <group position={[0.04, 1.68, 0.32]} rotation={[0, 0, -0.68]}>
            <InkBox size={[0.08, 1.72, 0.08]} color="#19191b" outline={0.022} />
            <InkBox size={[0.2, 0.05, 0.18]} position={[0, 0.62, 0]} color="#d4af37" outline={0.015} />
            <InkBox size={[0.07, 0.42, 0.07]} position={[0, 0.85, 0]} color="#7f1d1d" outline={0.018} />
          </group>

          {/* Left Ivory Sleeve + Dark Pauldron + Hand */}
          <group ref={armLRef} position={[-0.64, 1.94, 0]}>
            <InkBox size={[0.32, 0.34, 0.46]} position={[0.02, 0.02, 0]} color="#1d1d22" outline={0.03} />
            <InkBox size={[0.34, 0.58, 0.36]} position={[-0.04, -0.26, 0]} color="#dad4c8" outline={0.038} />
            <InkBox size={[0.24, 0.28, 0.24]} position={[-0.05, -0.66, 0]} color="#202127" outline={0.028} />
            <InkSphere radius={0.14} position={[-0.05, -0.84, 0]} color="#d6a57c" outline={0.025} />
          </group>

          {/* Right Ivory Sleeve + Dark Pauldron + Hand */}
          <group ref={armRRef} position={[0.64, 1.94, 0]}>
            <InkBox size={[0.32, 0.34, 0.46]} position={[-0.02, 0.02, 0]} color="#1d1d22" outline={0.03} />
            <InkBox size={[0.34, 0.58, 0.36]} position={[0.04, -0.26, 0]} color="#dad4c8" outline={0.038} />
            <InkBox size={[0.24, 0.28, 0.24]} position={[0.05, -0.66, 0]} color="#202127" outline={0.028} />
            <InkSphere radius={0.14} position={[0.05, -0.84, 0]} color="#d6a57c" outline={0.025} />
          </group>

          {/* Head & Kabuto Helmet */}
          <group position={[0, 2.38, 0]}>
            <InkBox size={[0.56, 0.54, 0.54]} color="#d8a87e" outline={0.04} />
            {/* Simple stylized front eyes */}
            <mesh position={[-0.12, 0.02, -0.275]}>
              <boxGeometry args={[0.08, 0.08, 0.02]} />
              <meshBasicMaterial color="#111111" />
            </mesh>
            <mesh position={[0.12, 0.02, -0.275]}>
              <boxGeometry args={[0.08, 0.08, 0.02]} />
              <meshBasicMaterial color="#111111" />
            </mesh>
            {/* Kabuto Helmet Dome */}
            <InkCylinder args={[0.32, 0.44, 0.34, 8]} position={[0, 0.22, 0.02]} color="#16161b" outline={0.042} />
            {/* Flared Neck Guard */}
            <InkBox size={[0.88, 0.12, 0.72]} position={[0, 0.06, 0.14]} color="#18181c" outline={0.032} />
            {/* Gold Maedate Helmet Crest */}
            <InkBox size={[0.12, 0.32, 0.06]} position={[0, 0.38, -0.32]} color="#eab308" outline={0.02} />
            {/* Topknot */}
            <InkCylinder args={[0.1, 0.14, 0.24, 6]} position={[0, 0.48, 0.06]} color="#111111" outline={0.025} />
          </group>
        </group>
      </group>
    </group>
  );
}
