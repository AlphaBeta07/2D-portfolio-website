'use client';

import * as THREE from 'three';
import { CHAPTERS } from '@/data/portfolioData';
import { livePlayer, usePortfolioStore } from '@/store/usePortfolioStore';

// Centralized Environmental Wind Controller!
// Drives grass, trees, bushes, flowers, falling leaves, pollen particles, guiding wind streaks, AND wind audio
// from one cohesive, naturally varying atmospheric field.

export const sharedWindUniforms = {
  uTime: { value: 0 },
  uWindDir: { value: new THREE.Vector2(0.28, -0.96) },
  uWindStrength: { value: 0.42 }, // total current strength (base + gust)
  uGust: { value: 0.0 }, // 0..1 current gust envelope
  uPlayerPos: { value: new THREE.Vector3(0, 0, 34) },
  uPlayerSpeed: { value: 0.0 },
};

class WindSystem {
  public time = 0;
  public dirX = 0.28;
  public dirZ = -0.96;
  public baseStrength = 0.34;
  public gust = 0.0; // smooth 0..1 gust envelope
  public strength = 0.34; // baseStrength + gust
  public manualBoost = 0.0;

  private lastManualCounter = 0;
  private nextGustAt = 4.2;
  private gustStart = -10;
  private gustDuration = 3.2;
  private gustPeak = 0.65;

  public update(delta: number) {
    const store = usePortfolioStore.getState();
    if (store.scrapbookOpen || store.selfieBoothOpen) return;

    this.time += delta;

    // Trigger manual gust boost when player clicks Wind icon / presses G
    if (store.windGustCounter !== this.lastManualCounter) {
      this.lastManualCounter = store.windGustCounter;
      this.manualBoost = 1.0;
      this.gustStart = this.time;
      this.gustDuration = 3.4;
      this.gustPeak = 0.95;
    }
    this.manualBoost = Math.max(0, this.manualBoost - delta * 0.42);

    // Naturally meandering wind direction loosely aligned toward next unphotographed chapter
    const activeCh = CHAPTERS.find((c) => c.id === store.activeChapterId) ?? CHAPTERS[0];
    let tx = activeCh.position[0] - livePlayer.x;
    let tz = activeCh.position[1] - livePlayer.z;
    const len = Math.hypot(tx, tz) || 1;
    tx /= len;
    tz /= len;

    // Subtle organic direction oscillation (+/- ~18 deg)
    const angle = Math.atan2(tx, tz) + Math.sin(this.time * 0.14) * 0.26 + Math.cos(this.time * 0.07) * 0.14;
    const desiredX = Math.sin(angle);
    const desiredZ = Math.cos(angle);
    const dirSmooth = 1 - Math.exp(-delta * 1.1);
    this.dirX += (desiredX - this.dirX) * dirSmooth;
    this.dirZ += (desiredZ - this.dirZ) * dirSmooth;
    const dLen = Math.hypot(this.dirX, this.dirZ) || 1;
    this.dirX /= dLen;
    this.dirZ /= dLen;

    // Spontaneous natural gust waves passing across the valley every 6–12 seconds
    if (this.time >= this.nextGustAt) {
      this.gustStart = this.time;
      this.gustDuration = 2.6 + Math.random() * 2.2;
      this.gustPeak = 0.42 + Math.random() * 0.42;
      this.nextGustAt = this.time + this.gustDuration + 3.5 + Math.random() * 5.0;
    }

    const gustAge = this.time - this.gustStart;
    let targetGust = 0;
    if (gustAge >= 0 && gustAge <= this.gustDuration) {
      const u = gustAge / this.gustDuration;
      // Asymmetric natural envelope: faster rise, gentle tapering tail
      targetGust = Math.pow(Math.sin(u * Math.PI), 1.35) * this.gustPeak;
    }
    targetGust = Math.max(targetGust, this.manualBoost * 0.85);
    this.gust += (targetGust - this.gust) * (1 - Math.exp(-delta * 3.2));

    // Gentle living breeze baseline
    this.baseStrength = 0.28 + 0.12 * Math.sin(this.time * 0.43) + 0.06 * Math.sin(this.time * 1.13 + 1.4);
    this.strength = Math.max(0.18, Math.min(1.45, this.baseStrength + this.gust * 0.82));

    // Push once per frame to shared GPU uniforms (zero React rerenders!)
    sharedWindUniforms.uTime.value = this.time;
    sharedWindUniforms.uWindDir.value.set(this.dirX, this.dirZ);
    sharedWindUniforms.uWindStrength.value = this.strength;
    sharedWindUniforms.uGust.value = this.gust;
    sharedWindUniforms.uPlayerPos.value.set(livePlayer.x, livePlayer.y, livePlayer.z);
    sharedWindUniforms.uPlayerSpeed.value = livePlayer.speed;
  }

  // Local traveling gust wave helper for CPU particle systems
  public sampleLocalStrength(x: number, z: number): number {
    const wave =
      Math.sin((x * this.dirX + z * this.dirZ) * 0.08 - this.time * 1.65) * 0.5 + 0.5;
    return this.strength * (0.72 + wave * 0.56);
  }
}

export const windController = new WindSystem();
