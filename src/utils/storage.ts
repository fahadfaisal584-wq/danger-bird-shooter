import type { GameSettings, PlayerProfile, RunRecord } from '../types/game';

const PROFILE_KEY = 'bird_blaster_profile_v1';
const SETTINGS_KEY = 'bird_blaster_settings_v1';
const RUNS_KEY = 'bird_blaster_runs_v1';

export const DEFAULT_PROFILE: PlayerProfile = {
  name: 'Guest',
  bestScore: 0,
  bestWave: 0,
  totalCoins: 0,
  totalBirdsBlasted: 0,
  gamesPlayed: 0,
};

export const DEFAULT_SETTINGS: GameSettings = {
  soundEnabled: true,
  screenShake: true,
  aimReticle: true,
  darkMode: false,
};

export function loadProfile(): PlayerProfile {
  try {
    const raw = localStorage.getItem(PROFILE_KEY);
    if (!raw) return DEFAULT_PROFILE;
    const parsed = JSON.parse(raw) as Partial<PlayerProfile>;
    return {
      name: typeof parsed.name === 'string' && parsed.name.trim() ? parsed.name.trim().slice(0, 18) : 'Guest',
      bestScore: typeof parsed.bestScore === 'number' && parsed.bestScore >= 0 ? parsed.bestScore : 0,
      bestWave: typeof parsed.bestWave === 'number' && parsed.bestWave >= 0 ? parsed.bestWave : 0,
      totalCoins: typeof parsed.totalCoins === 'number' && parsed.totalCoins >= 0 ? parsed.totalCoins : 0,
      totalBirdsBlasted: typeof parsed.totalBirdsBlasted === 'number' && parsed.totalBirdsBlasted >= 0 ? parsed.totalBirdsBlasted : 0,
      gamesPlayed: typeof parsed.gamesPlayed === 'number' && parsed.gamesPlayed >= 0 ? parsed.gamesPlayed : 0,
    };
  } catch {
    return DEFAULT_PROFILE;
  }
}

export function saveProfile(profile: PlayerProfile): void {
  try {
    localStorage.setItem(PROFILE_KEY, JSON.stringify(profile));
  } catch {
    // Ignore storage quota errors in restricted environments
  }
}

export function loadSettings(): GameSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<GameSettings>;
    return {
      soundEnabled: typeof parsed.soundEnabled === 'boolean' ? parsed.soundEnabled : true,
      screenShake: typeof parsed.screenShake === 'boolean' ? parsed.screenShake : true,
      aimReticle: typeof parsed.aimReticle === 'boolean' ? parsed.aimReticle : true,
      darkMode: typeof parsed.darkMode === 'boolean' ? parsed.darkMode : false,
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function saveSettings(settings: GameSettings): void {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // Ignore storage errors
  }
}

export function loadRuns(): RunRecord[] {
  try {
    const raw = localStorage.getItem(RUNS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.slice(0, 15);
  } catch {
    return [];
  }
}

export function saveRuns(runs: RunRecord[]): void {
  try {
    localStorage.setItem(RUNS_KEY, JSON.stringify(runs.slice(0, 15)));
  } catch {
    // Ignore storage errors
  }
}

export function clearAllGameData(): { profile: PlayerProfile; runs: RunRecord[] } {
  try {
    localStorage.removeItem(PROFILE_KEY);
    localStorage.removeItem(RUNS_KEY);
  } catch {
    // Ignore storage errors
  }
  return {
    profile: DEFAULT_PROFILE,
    runs: [],
  };
}
