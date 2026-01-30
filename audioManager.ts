import { AUDIO_ASSETS, AUDIO_VOLUMES } from './constants';

// Store pre-loaded Audio elements to avoid creating new HTMLAudioElement on every click
const audioCache: Map<string, HTMLAudioElement> = new Map();

/**
 * Preloads all audio assets defined in constants.
 * @param onProgress Callback function triggered when an asset finishes loading (success or fail).
 */
export const preloadAudioAssets = async (onProgress: () => void) => {
  const promises = Object.entries(AUDIO_ASSETS).map(([key, url]) => {
    return new Promise<void>((resolve) => {
      const audio = new Audio();
      audio.src = url;
      audio.preload = 'auto';
      
      const handleLoad = () => {
        // Only cache if successful
        audioCache.set(key, audio);
        onProgress();
        resolve();
      };

      // Modern browsers usually fire 'canplaythrough' for fully buffered audio
      audio.addEventListener('canplaythrough', handleLoad, { once: true });
      
      // Handle errors gracefully so the game still loads
      audio.addEventListener('error', () => {
          console.warn(`Failed to load audio: ${key}`);
          onProgress(); 
          resolve(); 
      }, { once: true });
      
      // Force load trigger
      audio.load();

      // Safety timeout: if browser doesn't fire events (e.g. mobile data saver), proceed anyway
      setTimeout(() => {
          if (!audioCache.has(key)) {
              // Still consider it "processed" for the progress bar
              onProgress();
              resolve();
          }
      }, 2000);
    });
  });

  await Promise.all(promises);
};

/**
 * Plays a sound using the cached Audio element.
 * Uses cloneNode() to allow overlapping sounds (e.g. rapid fire).
 */
export const playGlobalSound = (key: keyof typeof AUDIO_ASSETS, masterVolume: number) => {
  // Normalize master volume (0-100) to (0.0-1.0)
  const normMaster = Math.max(0, Math.min(100, masterVolume)) / 100;
  const itemVol = AUDIO_VOLUMES[key] ?? 1.0;
  const finalVol = normMaster * itemVol;

  if (finalVol <= 0) return;

  const cached = audioCache.get(key);
  
  if (cached) {
    try {
        // Clone the node to allow multiple instances of the same sound to play simultaneously
        // This is crucial for game feel (e.g. pinball bumpers, rapid typing) without cutting off the previous sound
        const sound = cached.cloneNode() as HTMLAudioElement;
        sound.volume = finalVol;
        
        // Fire and forget
        const playPromise = sound.play();
        if (playPromise !== undefined) {
            playPromise.catch((error) => {
                // Auto-play policy errors are common, we silence them here
                // console.debug('Audio play prevented:', error);
            });
        }
    } catch (e) {
        console.error("Audio playback error", e);
    }
  } else {
    // Fallback: If somehow not in cache (e.g. failed load), try creating a fresh one
    const url = AUDIO_ASSETS[key];
    if (url) {
        const temp = new Audio(url);
        temp.volume = finalVol;
        temp.play().catch(() => {});
    }
  }
};
