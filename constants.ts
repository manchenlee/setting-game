export const AUDIO_ASSETS = {
  FX_language: "./assets/audio/language.mp3",
  FX_age: "./assets/audio/age.mp3",
  FX_buttonSize: "./assets/audio/buttonSize.mp3",
  FX_volume: "./assets/audio/volume.mp3",
  FX_complete: "./assets/audio/complete.mp3",
  FX_click: "./assets/audio/click.mp3",
  FX_confirm: "./assets/audio/confirm.mp3",
  FX_man: "./assets/audio/man.mp3",
  FX_warp: "./assets/audio/warp.mp3",
  FX_error: "./assets/audio/error.mp3",
  FX_spin: "./assets/audio/spin.mp3",
  FX_vivaldi: "./assets/audio/vivaldi2.mp3",
  FX_obstacle: "./assets/audio/obstacle.mp3",
  FX_777: "./assets/audio/777.mp3",
  FX_drumRoll: "./assets/audio/drumRoll.mp3",
  FX_bonk: "./assets/audio/bonk.mp3",
  FX_shy: "./assets/audio/shy.mp3",
  FX_whoosh: "./assets/audio/whoosh.mp3",
  FX_hitWall: "./assets/audio/hitwall.mp3"
};

// Individual volume multipliers (0.0 to 1.0)
// This allows balancing specific sounds relative to the master volume
export const AUDIO_VOLUMES: Record<keyof typeof AUDIO_ASSETS, number> = {
  FX_language: 1.0,
  FX_age: 1.0,
  FX_buttonSize: 1.0,
  FX_volume: 1.0,
  FX_complete: 0.6,
  FX_click: 0.4,    // Reduced click volume slightly
  FX_confirm: 0.6,
  FX_man: 0.6,
  FX_warp: 0.2,
  FX_error: 0.8,
  FX_spin: 1.6,
  FX_vivaldi: 1.2,  // Background music set lower
  FX_obstacle: 0.8,
  FX_777: 0.6,
  FX_drumRoll: 1.0,
  FX_bonk: 1.0,
  FX_shy: 0.4,
  FX_whoosh: 0.4,
  FX_hitWall: 0.6
};

export const AGE_GAME_ELEMENTS = [
  { label: 'El Niño', value: 1, image: './assets/images/elNino.png' },
  { label: 'handel', value: 1685, image: './assets/images/handel.jpg' },
  { label: 'haydn', value: 1732, image: './assets/images/haydn.jpg' },
  { label: 'mendelssohn', value: 1809, image: './assets/images/mendelssohn.jpg' },
  { label: 'saintsaens', value: 1835, image: './assets/images/saintsaens.jpg' },
];