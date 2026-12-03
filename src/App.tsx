import { useCallback, useEffect, useState } from 'react';
import { GameScreen } from './components/GameScreen';
import { HomeScreen } from './components/HomeScreen';
import {
  InstallGuideModal,
  ProfileModal,
  RanksModal,
  SettingsModal,
} from './components/Modals';
import type { AppScreen, GameSettings, PlayerProfile, RunRecord } from './types/game';
import { soundEngine } from './utils/sound';
import {
  clearAllGameData,
  loadProfile,
  loadRuns,
  loadSettings,
  saveProfile,
  saveRuns,
  saveSettings,
} from './utils/storage';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

type ActiveModal = 'ranks' | 'profile' | 'settings' | 'install' | null;

export default function App() {
  const [screen, setScreen] = useState<AppScreen>('HOME');
  const [activeModal, setActiveModal] = useState<ActiveModal>(null);
  const [profile, setProfile] = useState<PlayerProfile>(() => loadProfile());
  const [settings, setSettings] = useState<GameSettings>(() => loadSettings());
  const [runs, setRuns] = useState<RunRecord[]>(() => loadRuns());
  const [isOnline, setIsOnline] = useState<boolean>(() =>
    typeof navigator !== 'undefined' ? navigator.onLine : true,
  );
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isInstalled, setIsInstalled] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return window.matchMedia?.('(display-mode: standalone)').matches ?? false;
  });

  // Sync sound engine and dark theme class
  useEffect(() => {
    soundEngine.setEnabled(settings.soundEnabled);
  }, [settings.soundEnabled]);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', settings.darkMode);
  }, [settings.darkMode]);

  // Listen for online/offline & PWA install events
  useEffect(() => {
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    const onBeforeInstall = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };
    const onAppInstalled = () => {
      setIsInstalled(true);
      setDeferredPrompt(null);
    };

    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    window.addEventListener('beforeinstallprompt', onBeforeInstall);
    window.addEventListener('appinstalled', onAppInstalled);

    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
      window.removeEventListener('beforeinstallprompt', onBeforeInstall);
      window.removeEventListener('appinstalled', onAppInstalled);
    };
  }, []);

  const updateSettings = useCallback((patch: Partial<GameSettings>) => {
    soundEngine.playUiClick();
    setSettings((prev) => {
      const next = { ...prev, ...patch };
      saveSettings(next);
      return next;
    });
  }, []);

  const handleToggleSound = useCallback(() => {
    setSettings((prev) => {
      const next = { ...prev, soundEnabled: !prev.soundEnabled };
      soundEngine.setEnabled(next.soundEnabled);
      if (next.soundEnabled) soundEngine.playUiClick();
      saveSettings(next);
      return next;
    });
  }, []);

  const handleSaveName = useCallback((name: string) => {
    soundEngine.playUiClick();
    setProfile((prev) => {
      const next = { ...prev, name };
      saveProfile(next);
      return next;
    });
  }, []);

  const handleRunFinished = useCallback((record: RunRecord) => {
    setProfile((prev) => {
      const next: PlayerProfile = {
        ...prev,
        bestScore: Math.max(prev.bestScore, record.score),
        bestWave: Math.max(prev.bestWave, record.wave),
        totalCoins: prev.totalCoins + record.coins,
        totalBirdsBlasted: prev.totalBirdsBlasted + record.birdsBlasted,
        gamesPlayed: prev.gamesPlayed + 1,
      };
      saveProfile(next);
      return next;
    });

    setRuns((prev) => {
      const next = [...prev, record]
        .sort((a, b) => b.score - a.score)
        .slice(0, 15);
      saveRuns(next);
      return next;
    });
  }, []);

  const handleResetRecords = useCallback(() => {
    soundEngine.playUiClick();
    const cleared = clearAllGameData();
    setProfile(cleared.profile);
    setRuns(cleared.runs);
  }, []);

  const handleInstallClick = useCallback(async () => {
    soundEngine.playUiClick();
    if (deferredPrompt) {
      await deferredPrompt.prompt();
      const choice = await deferredPrompt.userChoice;
      if (choice.outcome === 'accepted') {
        setIsInstalled(true);
      }
      setDeferredPrompt(null);
    } else {
      setActiveModal('install');
    }
  }, [deferredPrompt]);

  return (
    <div className="min-h-screen w-full bg-light-background dark:bg-dark-background sm:bg-light-surface-container dark:sm:bg-dark-surface flex flex-col items-center justify-center sm:py-6">
      <div className="w-full max-w-[390px] bg-light-background dark:bg-dark-background sm:rounded-2xl sm:border-2 sm:border-ink-border sm:shadow-[0_10px_0_#261813] sm:overflow-hidden">
        {screen === 'HOME' ? (
          <HomeScreen
            profile={profile}
            settings={settings}
            isOnline={isOnline}
            installPromptAvailable={Boolean(deferredPrompt)}
            isInstalled={isInstalled}
            onPlay={() => {
              soundEngine.playUiClick();
              setScreen('PLAYING');
            }}
            onToggleSound={handleToggleSound}
            onOpenProfile={() => {
              soundEngine.playUiClick();
              setActiveModal('profile');
            }}
            onOpenRanks={() => {
              soundEngine.playUiClick();
              setActiveModal('ranks');
            }}
            onOpenSettings={() => {
              soundEngine.playUiClick();
              setActiveModal('settings');
            }}
            onInstallClick={() => {
              void handleInstallClick();
            }}
          />
        ) : (
          <GameScreen
            playerName={profile.name}
            bestScore={profile.bestScore}
            settings={settings}
            onToggleSound={handleToggleSound}
            onRunFinished={handleRunFinished}
            onExitHome={() => {
              soundEngine.playUiClick();
              setScreen('HOME');
            }}
          />
        )}
      </div>

      {screen === 'PLAYING' && (
        <p className="hidden sm:block mt-4 font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
          Click or tap to shoot · Space to fire · P to pause · M to mute
        </p>
      )}

      {activeModal === 'ranks' && (
        <RanksModal
          runs={runs}
          profile={profile}
          onClose={() => {
            soundEngine.playUiClick();
            setActiveModal(null);
          }}
        />
      )}

      {activeModal === 'profile' && (
        <ProfileModal
          profile={profile}
          onSaveName={handleSaveName}
          onClose={() => {
            soundEngine.playUiClick();
            setActiveModal(null);
          }}
        />
      )}

      {activeModal === 'settings' && (
        <SettingsModal
          settings={settings}
          onUpdateSettings={updateSettings}
          onResetRecords={handleResetRecords}
          onClose={() => {
            soundEngine.playUiClick();
            setActiveModal(null);
          }}
        />
      )}

      {activeModal === 'install' && (
        <InstallGuideModal
          onClose={() => {
            soundEngine.playUiClick();
            setActiveModal(null);
          }}
        />
      )}
    </div>
  );
}
