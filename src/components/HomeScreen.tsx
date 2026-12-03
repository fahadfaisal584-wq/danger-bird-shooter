import { useState } from 'react';
import type { GameSettings, PlayerProfile } from '../types/game';

interface HomeScreenProps {
  profile: PlayerProfile;
  settings: GameSettings;
  isOnline: boolean;
  installPromptAvailable: boolean;
  isInstalled: boolean;
  onPlay: () => void;
  onToggleSound: () => void;
  onOpenProfile: () => void;
  onOpenRanks: () => void;
  onOpenSettings: () => void;
  onInstallClick: () => void;
}

const HOME_HERO_IMAGE = '/src/assets/images/home_meadow_hero_1796298270763.jpg';

export function HomeScreen({
  profile,
  settings,
  isOnline,
  installPromptAvailable,
  isInstalled,
  onPlay,
  onToggleSound,
  onOpenProfile,
  onOpenRanks,
  onOpenSettings,
  onInstallClick,
}: HomeScreenProps) {
  const [heroImgFailed, setHeroImgFailed] = useState(false);

  return (
    <div className="min-h-screen sm:min-h-[780px] w-full max-w-[390px] mx-auto px-4 py-4 flex flex-col justify-between gap-4">
      {/* Top Utility Bar */}
      <header className="flex items-center justify-between gap-2">
        <span
          role="status"
          className="inline-flex items-center gap-1 px-2 py-1 rounded-full bg-meadow-tint text-light-tertiary border-2 border-ink-border font-label text-label-sm whitespace-nowrap shrink-0"
        >
          <span className="material-symbols-outlined text-[14px]" aria-hidden="true">
            {isOnline ? 'offline_pin' : 'cloud_off'}
          </span>
          <span>{isOnline ? 'Offline Ready' : 'Offline Mode'}</span>
        </span>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onToggleSound}
            aria-label={settings.soundEnabled ? 'Mute sound' : 'Unmute sound'}
            aria-pressed={settings.soundEnabled}
            className="inline-flex items-center justify-center w-[48px] h-[48px] rounded-md bg-light-surface-container-lowest dark:bg-dark-surface-container-low text-light-on-surface dark:text-dark-on-surface border-2 border-b-4 border-ink-border transition-transform duration-100 ease-out hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container active:translate-y-0.5 active:border-b-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-border cursor-pointer"
          >
            <span className="material-symbols-outlined text-[24px]" aria-hidden="true">
              {settings.soundEnabled ? 'volume_up' : 'volume_off'}
            </span>
          </button>

          <button
            type="button"
            onClick={onOpenProfile}
            aria-label="Player profile"
            className="inline-flex items-center justify-center w-[48px] h-[48px] rounded-md bg-light-surface-container-lowest dark:bg-dark-surface-container-low text-light-on-surface dark:text-dark-on-surface border-2 border-b-4 border-ink-border transition-transform duration-100 ease-out hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container active:translate-y-0.5 active:border-b-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-border cursor-pointer"
          >
            <span className="material-symbols-outlined icon-filled text-[24px]" aria-hidden="true">
              person
            </span>
          </button>
        </div>
      </header>

      {/* Main Hero & Play Trigger */}
      <main className="flex flex-col items-center gap-4 flex-1 justify-center">
        <div className="w-full rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container-low border-2 border-b-4 border-ink-border overflow-hidden">
          {!heroImgFailed ? (
            <img
              src={HOME_HERO_IMAGE}
              alt="Bird Blaster cartoon meadow and orange cannon"
              referrerPolicy="no-referrer"
              onError={() => setHeroImgFailed(true)}
              className="w-full h-44 object-cover border-b-2 border-ink-border block"
            />
          ) : (
            <div className="w-full h-44 bg-gradient-to-b from-sky-tint to-meadow-tint border-b-2 border-ink-border flex items-center justify-center">
              <svg width="120" height="96" viewBox="0 0 96 84" fill="none" aria-hidden="true">
                <g transform="rotate(14 48 56)">
                  <rect x="36" y="8" width="24" height="48" rx="10" fill="#CC4900" stroke="#261813" strokeWidth="4" />
                  <rect x="32" y="4" width="32" height="12" rx="6" fill="#F59E0B" stroke="#261813" strokeWidth="4" />
                </g>
                <path d="M22 72C22 57.6406 33.6406 46 48 46C62.3594 46 74 57.6406 74 72V76H22V72Z" fill="#006398" stroke="#261813" strokeWidth="4" />
                <circle cx="48" cy="60" r="8" fill="#F59E0B" stroke="#261813" strokeWidth="3" />
              </svg>
            </div>
          )}

          <div className="p-4 text-center flex flex-col items-center gap-1">
            <h1 className="font-headline text-display-lg-mobile text-light-on-surface dark:text-dark-on-surface tracking-tight text-balance">
              BIRD BLASTER
            </h1>
            <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant text-pretty">
              Tap to shoot endless waves. Collect coins and beat your best.
            </p>
          </div>
        </div>

        {/* Personal Best Summary */}
        <article className="w-full rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container-low border-2 border-b-4 border-ink-border px-4 py-2 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <span className="inline-flex items-center justify-center w-10 h-10 rounded-md bg-coin-gold border-2 border-ink-border text-on-coin-gold shrink-0">
              <span className="material-symbols-outlined icon-filled text-[22px]" aria-hidden="true">
                emoji_events
              </span>
            </span>
            <div className="min-w-0">
              <p className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Personal Best
              </p>
              <p className="font-headline text-headline-md text-light-primary dark:text-dark-primary tabular-nums truncate">
                {profile.bestScore.toLocaleString()}
              </p>
            </div>
          </div>

          <span className="font-label text-label-sm px-2 py-1 rounded-full bg-light-surface-container-high dark:bg-dark-surface-container-high text-light-on-surface dark:text-dark-on-surface border border-ink-border tabular-nums whitespace-nowrap shrink-0">
            {profile.bestWave > 0 ? `Wave ${profile.bestWave}` : 'Ready'}
          </span>
        </article>

        {/* Primary PLAY CTA */}
        <div className="w-full flex flex-col items-center gap-1">
          <button
            type="button"
            onClick={onPlay}
            className="w-full inline-flex items-center justify-center gap-2 min-h-[56px] px-6 py-2 rounded-full bg-light-primary text-light-on-primary border-2 border-b-4 border-ink-border font-headline text-headline-md transition-transform duration-100 ease-out hover:bg-light-primary-container active:translate-y-0.5 active:border-b-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-border cursor-pointer whitespace-nowrap"
          >
            <span className="material-symbols-outlined icon-filled text-[26px]" aria-hidden="true">
              play_arrow
            </span>
            <span>PLAY</span>
          </button>
          <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant text-center">
            Playing as {profile.name} · No sign-up required
          </span>
        </div>
      </main>

      {/* Bottom Navigation Row & PWA Footer */}
      <footer className="flex flex-col gap-2">
        <nav aria-label="Game menus" className="grid grid-cols-3 gap-2 items-stretch">
          <button
            type="button"
            onClick={onOpenRanks}
            className="h-full min-h-[64px] rounded-md bg-light-surface-container-lowest dark:bg-dark-surface-container-low text-light-on-surface dark:text-dark-on-surface border-2 border-b-4 border-ink-border p-2 flex flex-col items-center justify-center gap-1 transition-transform duration-100 ease-out hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container active:translate-y-0.5 active:border-b-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-border cursor-pointer"
          >
            <span className="material-symbols-outlined icon-filled text-[22px] text-light-secondary dark:text-dark-secondary" aria-hidden="true">
              leaderboard
            </span>
            <span className="font-label text-label-sm whitespace-nowrap">Ranks</span>
          </button>

          <button
            type="button"
            disabled
            title="Cannon upgrades arrive in Release 2"
            className="h-full min-h-[64px] rounded-md bg-light-surface-container-low dark:bg-dark-surface-container text-light-on-surface-variant dark:text-dark-on-surface-variant border-2 border-b-4 border-light-outline dark:border-dark-outline p-2 flex flex-col items-center justify-center gap-1 cursor-not-allowed opacity-85"
          >
            <span className="material-symbols-outlined text-[22px]" aria-hidden="true">
              storefront
            </span>
            <span className="font-label text-label-sm whitespace-nowrap">Shop (R2)</span>
          </button>

          <button
            type="button"
            onClick={onOpenSettings}
            className="h-full min-h-[64px] rounded-md bg-light-surface-container-lowest dark:bg-dark-surface-container-low text-light-on-surface dark:text-dark-on-surface border-2 border-b-4 border-ink-border p-2 flex flex-col items-center justify-center gap-1 transition-transform duration-100 ease-out hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container active:translate-y-0.5 active:border-b-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-border cursor-pointer"
          >
            <span className="material-symbols-outlined text-[22px] text-light-on-surface dark:text-dark-on-surface" aria-hidden="true">
              settings
            </span>
            <span className="font-label text-label-sm whitespace-nowrap">Settings</span>
          </button>
        </nav>

        {/* PWA Install Prompt */}
        {!isInstalled && (
          <div className="flex items-center justify-between gap-2 px-4 py-2 rounded-md bg-sky-tint border-2 border-ink-border">
            <div className="flex items-center gap-2 min-w-0">
              <span className="material-symbols-outlined text-[20px] text-light-secondary shrink-0" aria-hidden="true">
                install_mobile
              </span>
              <span className="font-label text-label-sm text-light-on-surface truncate">
                Install Bird Blaster for offline play
              </span>
            </div>
            <button
              type="button"
              onClick={onInstallClick}
              className="font-label text-label-sm text-light-secondary underline whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-border"
            >
              {installPromptAvailable ? 'Install' : 'Install'}
            </button>
          </div>
        )}
      </footer>
    </div>
  );
}
