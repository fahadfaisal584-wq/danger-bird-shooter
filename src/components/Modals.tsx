import { useEffect, useState, type ReactNode } from 'react';
import type { GameSettings, PlayerProfile, RunRecord } from '../types/game';

interface ModalShellProps {
  title: string;
  icon: string;
  onClose: () => void;
  children: ReactNode;
}

function ModalShell({ title, icon, onClose, children }: ModalShellProps) {
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div
        className="w-full max-w-[358px] rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container-low text-light-on-surface dark:text-dark-on-surface border-2 border-b-4 border-ink-border p-4 flex flex-col gap-4 max-h-[85vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-2 pb-2 border-b-2 border-light-outline-variant dark:border-dark-outline-variant">
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center justify-center w-9 h-9 rounded-md bg-light-surface-container dark:bg-dark-surface-container border-2 border-ink-border">
              <span className="material-symbols-outlined icon-filled text-[20px] text-light-primary dark:text-dark-primary" aria-hidden="true">
                {icon}
              </span>
            </span>
            <h2 className="font-headline text-headline-md">{title}</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={`Close ${title}`}
            className="inline-flex items-center justify-center w-10 h-10 rounded-md bg-light-surface-container-low dark:bg-dark-surface-container border-2 border-b-4 border-ink-border hover:bg-light-surface-container active:translate-y-0.5 active:border-b-2 cursor-pointer"
          >
            <span className="material-symbols-outlined text-[20px]" aria-hidden="true">close</span>
          </button>
        </div>

        {children}
      </div>
    </div>
  );
}

interface RanksModalProps {
  runs: RunRecord[];
  profile: PlayerProfile;
  onClose: () => void;
}

export function RanksModal({ runs, profile, onClose }: RanksModalProps) {
  return (
    <ModalShell title="Top Runs" icon="leaderboard" onClose={onClose}>
      <div className="grid grid-cols-3 gap-2 text-center">
        <div className="rounded-md bg-light-surface-container-low dark:bg-dark-surface-container border-2 border-ink-border p-2">
          <p className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">Best</p>
          <p className="font-headline text-title-md text-light-primary dark:text-dark-primary tabular-nums">
            {profile.bestScore.toLocaleString()}
          </p>
        </div>
        <div className="rounded-md bg-light-surface-container-low dark:bg-dark-surface-container border-2 border-ink-border p-2">
          <p className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">Birds</p>
          <p className="font-headline text-title-md tabular-nums">
            {profile.totalBirdsBlasted.toLocaleString()}
          </p>
        </div>
        <div className="rounded-md bg-light-surface-container-low dark:bg-dark-surface-container border-2 border-ink-border p-2">
          <p className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">Coins</p>
          <p className="font-headline text-title-md text-coin-gold tabular-nums">
            {profile.totalCoins.toLocaleString()}
          </p>
        </div>
      </div>

      {runs.length === 0 ? (
        <div className="rounded-md bg-light-surface-container-low dark:bg-dark-surface-container border-2 border-dashed border-ink-border p-4 text-center flex flex-col items-center gap-1">
          <span className="material-symbols-outlined text-[28px] text-light-secondary dark:text-dark-secondary" aria-hidden="true">
            emoji_events
          </span>
          <p className="font-title text-title-md">No Runs Yet</p>
          <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Tap PLAY and blast your first flock to record a high score.
          </p>
        </div>
      ) : (
        <ul className="flex flex-col gap-2">
          {runs.slice(0, 8).map((run, index) => (
            <li
              key={run.id}
              className="flex items-center justify-between gap-2 rounded-md bg-light-surface-container-low dark:bg-dark-surface-container border-2 border-ink-border px-3 py-2"
            >
              <div className="flex items-center gap-2 min-w-0">
                <span
                  className={`inline-flex items-center justify-center w-7 h-7 rounded-sm border-2 border-ink-border font-label text-label-sm tabular-nums shrink-0 ${
                    index === 0
                      ? 'bg-coin-gold text-on-coin-gold'
                      : 'bg-light-surface-container-lowest dark:bg-dark-surface-container-high'
                  }`}
                >
                  {index + 1}
                </span>
                <div className="min-w-0">
                  <p className="font-label text-label-sm truncate">{run.playerName}</p>
                  <p className="font-label text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
                    Wave {run.wave} · {run.accuracy}% acc · {run.coins} coins
                  </p>
                </div>
              </div>
              <span className="font-headline text-title-md text-light-primary dark:text-dark-primary tabular-nums shrink-0">
                {run.score.toLocaleString()}
              </span>
            </li>
          ))}
        </ul>
      )}
    </ModalShell>
  );
}

interface ProfileModalProps {
  profile: PlayerProfile;
  onSaveName: (name: string) => void;
  onClose: () => void;
}

export function ProfileModal({ profile, onSaveName, onClose }: ProfileModalProps) {
  const [nameInput, setNameInput] = useState(profile.name);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = nameInput.trim() || 'Guest';
    onSaveName(cleaned.slice(0, 18));
    onClose();
  };

  return (
    <ModalShell title="Player Profile" icon="person" onClose={onClose}>
      <form onSubmit={handleSubmit} className="flex flex-col gap-3">
        <label className="flex flex-col gap-1">
          <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Nickname (Saved Locally)
          </span>
          <input
            type="text"
            maxLength={18}
            value={nameInput}
            onChange={(e) => setNameInput(e.target.value)}
            placeholder="Guest"
            className="w-full rounded-md bg-light-surface-container-low dark:bg-dark-surface-container border-2 border-ink-border px-3 py-2 font-body text-body-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary"
          />
        </label>

        <div className="grid grid-cols-2 gap-2">
          <div className="rounded-md bg-light-surface-container-low dark:bg-dark-surface-container border-2 border-ink-border p-3">
            <p className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">Games Played</p>
            <p className="font-headline text-headline-md tabular-nums">{profile.gamesPlayed}</p>
          </div>
          <div className="rounded-md bg-light-surface-container-low dark:bg-dark-surface-container border-2 border-ink-border p-3">
            <p className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">Best Wave</p>
            <p className="font-headline text-headline-md text-light-secondary dark:text-dark-secondary tabular-nums">
              {profile.bestWave}
            </p>
          </div>
          <div className="rounded-md bg-light-surface-container-low dark:bg-dark-surface-container border-2 border-ink-border p-3">
            <p className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">Total Coins</p>
            <p className="font-headline text-headline-md text-coin-gold tabular-nums">
              {profile.totalCoins.toLocaleString()}
            </p>
          </div>
          <div className="rounded-md bg-light-surface-container-low dark:bg-dark-surface-container border-2 border-ink-border p-3">
            <p className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">Birds Blasted</p>
            <p className="font-headline text-headline-md tabular-nums">
              {profile.totalBirdsBlasted.toLocaleString()}
            </p>
          </div>
        </div>

        <button
          type="submit"
          className="w-full min-h-[48px] rounded-full bg-light-primary text-light-on-primary border-2 border-b-4 border-ink-border font-label text-label-lg hover:bg-light-primary-container active:translate-y-0.5 active:border-b-2 cursor-pointer"
        >
          Save Profile
        </button>
      </form>
    </ModalShell>
  );
}

interface SettingsModalProps {
  settings: GameSettings;
  onUpdateSettings: (patch: Partial<GameSettings>) => void;
  onResetRecords: () => void;
  onClose: () => void;
}

export function SettingsModal({ settings, onUpdateSettings, onResetRecords, onClose }: SettingsModalProps) {
  const [confirmReset, setConfirmReset] = useState(false);

  const toggleItems: Array<{
    key: keyof GameSettings;
    label: string;
    description: string;
    icon: string;
  }> = [
    {
      key: 'soundEnabled',
      label: 'Sound Effects',
      description: 'Synthesized cannon pops and coin chimes',
      icon: 'volume_up',
    },
    {
      key: 'screenShake',
      label: 'Impact Shake',
      description: 'Subtle punch when cannon takes a hit',
      icon: 'vibration',
    },
    {
      key: 'aimReticle',
      label: 'Aim Target Ring',
      description: 'Show aim reticle at pointer position',
      icon: 'gps_fixed',
    },
    {
      key: 'darkMode',
      label: 'Night Theme',
      description: 'Switch menus to cozy dusk palette',
      icon: 'dark_mode',
    },
  ];

  return (
    <ModalShell title="Settings" icon="settings" onClose={onClose}>
      <div className="flex flex-col gap-2">
        {toggleItems.map((item) => {
          const active = settings[item.key];
          return (
            <button
              key={item.key}
              type="button"
              role="switch"
              aria-checked={active}
              onClick={() => onUpdateSettings({ [item.key]: !active })}
              className="w-full flex items-center justify-between gap-3 rounded-md bg-light-surface-container-low dark:bg-dark-surface-container border-2 border-ink-border p-3 text-left hover:bg-light-surface-container dark:hover:bg-dark-surface-container-high cursor-pointer"
            >
              <div className="flex items-center gap-2 min-w-0">
                <span className="material-symbols-outlined text-[20px] text-light-secondary dark:text-dark-secondary shrink-0" aria-hidden="true">
                  {item.icon}
                </span>
                <div className="min-w-0">
                  <p className="font-label text-label-sm">{item.label}</p>
                  <p className="font-label text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    {item.description}
                  </p>
                </div>
              </div>
              <span
                className={`px-2.5 py-1 rounded-full border-2 border-ink-border font-label text-label-sm shrink-0 ${
                  active
                    ? 'bg-meadow-tint text-light-tertiary'
                    : 'bg-light-surface-container-highest dark:bg-dark-surface-container-highest text-light-on-surface-variant dark:text-dark-on-surface-variant'
                }`}
              >
                {active ? 'ON' : 'OFF'}
              </span>
            </button>
          );
        })}
      </div>

      <div className="pt-2 border-t-2 border-light-outline-variant dark:border-dark-outline-variant flex flex-col gap-2">
        {!confirmReset ? (
          <button
            type="button"
            onClick={() => setConfirmReset(true)}
            className="w-full min-h-[44px] rounded-md bg-light-error-container text-light-on-error-container border-2 border-ink-border font-label text-label-sm hover:opacity-90 cursor-pointer"
          >
            Reset High Scores & History
          </button>
        ) : (
          <div className="rounded-md bg-light-error-container text-light-on-error-container border-2 border-ink-border p-3 flex flex-col gap-2">
            <p className="font-label text-label-sm">Clear your personal best and all saved runs?</p>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="min-h-[40px] rounded-md bg-light-surface-container-lowest text-light-on-surface border-2 border-ink-border font-label text-label-sm cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  onResetRecords();
                  setConfirmReset(false);
                }}
                className="min-h-[40px] rounded-md bg-light-error text-light-on-error border-2 border-ink-border font-label text-label-sm cursor-pointer"
              >
                Confirm Reset
              </button>
            </div>
          </div>
        )}
      </div>
    </ModalShell>
  );
}

interface InstallGuideModalProps {
  onClose: () => void;
}

export function InstallGuideModal({ onClose }: InstallGuideModalProps) {
  return (
    <ModalShell title="Offline Play" icon="install_mobile" onClose={onClose}>
      <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
        Bird Blaster saves your high scores, settings, and run history directly on your device so you can play anytime without an account.
      </p>
      <div className="rounded-md bg-sky-tint text-light-on-surface border-2 border-ink-border p-3 flex flex-col gap-1.5">
        <p className="font-label text-label-sm">To install on your device:</p>
        <p className="font-body text-[13px]">1. Open your browser menu (Share on iOS or More on Android/Chrome).</p>
        <p className="font-body text-[13px]">2. Tap &ldquo;Add to Home Screen&rdquo; or &ldquo;Install App&rdquo;.</p>
      </div>
      <button
        type="button"
        onClick={onClose}
        className="w-full min-h-[48px] rounded-full bg-light-secondary text-light-on-secondary border-2 border-b-4 border-ink-border font-label text-label-lg cursor-pointer"
      >
        Got It
      </button>
    </ModalShell>
  );
}
