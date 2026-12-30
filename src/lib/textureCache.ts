import * as THREE from 'three';

// Shared asset cache & request deduplicator for BOTH 3D WebGL textures and HTML images.
// Guarantees zero duplicate downloads, demand-based loading, and instant revisits.

const threeTextureCache = new Map<string, THREE.Texture>();
const threeTextureInFlight = new Map<string, Promise<THREE.Texture>>();
const imagePreloadCache = new Map<string, Promise<void>>();
const imageLoadedSet = new Set<string>();

let sharedLoader: THREE.TextureLoader | null = null;
function getLoader(): THREE.TextureLoader {
  if (!sharedLoader) sharedLoader = new THREE.TextureLoader();
  return sharedLoader;
}

export function getCachedTexture(url: string): THREE.Texture | undefined {
  return threeTextureCache.get(url);
}

export function loadCachedTexture(url: string): Promise<THREE.Texture> {
  const existing = threeTextureCache.get(url);
  if (existing) return Promise.resolve(existing);

  const pending = threeTextureInFlight.get(url);
  if (pending) return pending;

  const promise = new Promise<THREE.Texture>((resolve, reject) => {
    getLoader().load(
      url,
      (tex) => {
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.anisotropy = 4;
        threeTextureCache.set(url, tex);
        threeTextureInFlight.delete(url);
        resolve(tex);
      },
      undefined,
      (err) => {
        threeTextureInFlight.delete(url);
        reject(err);
      }
    );
  });

  threeTextureInFlight.set(url, promise);
  return promise;
}

export function isImagePreloaded(url: string): boolean {
  return imageLoadedSet.has(url);
}

export function preloadImageOnce(
  url: string,
  priority: 'high' | 'low' = 'low'
): Promise<void> {
  if (!url || url.startsWith('data:') || typeof window === 'undefined') {
    return Promise.resolve();
  }
  if (imageLoadedSet.has(url)) return Promise.resolve();

  const existing = imagePreloadCache.get(url);
  if (existing) return existing;

  const p = new Promise<void>((resolve) => {
    const img = new window.Image();
    img.decoding = 'async';
    if ('fetchPriority' in img) {
      (img as HTMLImageElement & { fetchPriority?: string }).fetchPriority = priority;
    }
    img.onload = () => {
      imageLoadedSet.add(url);
      resolve();
    };
    img.onerror = () => {
      imagePreloadCache.delete(url);
      resolve();
    };
    img.src = url;
  });

  imagePreloadCache.set(url, p);
  return p;
}

export function preloadImages(urls: string[], priority: 'high' | 'low' = 'low'): void {
  urls.forEach((u) => {
    if (u) void preloadImageOnce(u, priority);
  });
}

export function disposeTextureCache(): void {
  threeTextureCache.forEach((tex) => tex.dispose());
  threeTextureCache.clear();
  threeTextureInFlight.clear();
}
