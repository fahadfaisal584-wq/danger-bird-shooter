export type AppScreen = 'HOME' | 'PLAYING';

export type PlayState = 'PLAYING' | 'PAUSED' | 'GAME_OVER';

export type BirdKind = 'finch' | 'cardinal' | 'owl' | 'sunbird';

export interface PlayerProfile {
  name: string;
  bestScore: number;
  bestWave: number;
  totalCoins: number;
  totalBirdsBlasted: number;
  gamesPlayed: number;
}

export interface GameSettings {
  soundEnabled: boolean;
  screenShake: boolean;
  aimReticle: boolean;
  darkMode: boolean;
}

export interface RunRecord {
  id: string;
  playerName: string;
  score: number;
  wave: number;
  coins: number;
  birdsBlasted: number;
  accuracy: number;
  playedAt: string;
}

export interface ActiveBird {
  id: number;
  kind: BirdKind;
  x: number;
  y: number;
  vx: number;
  vy: number;
  baseY: number;
  radius: number;
  hp: number;
  maxHp: number;
  points: number;
  coinDrop: number;
  wingPhase: number;
  swoopAmp: number;
  swoopFreq: number;
  hitFlash: number;
  dropCooldown: number;
}

export interface Projectile {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  trail: Array<{ x: number; y: number }>;
}

export interface CoinParticle {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  age: number;
  collected: boolean;
  spinPhase: number;
}

export interface FeatherParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  color: string;
  size: number;
  alpha: number;
  rotation: number;
  vRot: number;
}

export interface FloatingText {
  x: number;
  y: number;
  vy: number;
  text: string;
  color: string;
  alpha: number;
  scale: number;
}

export interface HazardEgg {
  id: number;
  x: number;
  y: number;
  vy: number;
  radius: number;
  wobble: number;
}

export interface HeartPickup {
  id: number;
  x: number;
  y: number;
  vy: number;
  radius: number;
  bobPhase: number;
}
