import { useCallback, useEffect, useRef, useState } from 'react';
import type {
  ActiveBird,
  BirdKind,
  CoinParticle,
  FeatherParticle,
  FloatingText,
  GameSettings,
  HazardEgg,
  HeartPickup,
  PlayState,
  Projectile,
  RunRecord,
} from '../types/game';
import { soundEngine } from '../utils/sound';

interface GameScreenProps {
  playerName: string;
  bestScore: number;
  settings: GameSettings;
  onToggleSound: () => void;
  onRunFinished: (record: RunRecord) => void;
  onExitHome: () => void;
}

const GAMEPLAY_BG_IMAGE = '/src/assets/images/gameplay_meadow_scene_1796298270863.jpg';
const MAX_HP = 5;
const FIRE_COOLDOWN_MS = 185;

const WAVE_TITLES = [
  'Meadow Flock',
  'Swift Sparrows',
  'Owl Patrol',
  'Golden Skyway',
  'Sunburst Swarm',
  'Cloud Raiders',
  'Feather Frenzy',
];

function getWaveTitle(wave: number): string {
  if (wave <= WAVE_TITLES.length) return WAVE_TITLES[wave - 1];
  return `Sky Storm ${wave}`;
}

interface BirdSpec {
  hp: number;
  radius: number;
  speedRange: [number, number];
  points: number;
  coinDrop: number;
  swoopAmp: number;
  swoopFreq: number;
}

const BIRD_SPECS: Record<BirdKind, BirdSpec> = {
  finch: {
    hp: 1,
    radius: 21,
    speedRange: [62, 92],
    points: 100,
    coinDrop: 2,
    swoopAmp: 12,
    swoopFreq: 2.4,
  },
  cardinal: {
    hp: 1,
    radius: 20,
    speedRange: [95, 132],
    points: 150,
    coinDrop: 3,
    swoopAmp: 24,
    swoopFreq: 3.3,
  },
  owl: {
    hp: 2,
    radius: 26,
    speedRange: [54, 78],
    points: 300,
    coinDrop: 5,
    swoopAmp: 10,
    swoopFreq: 1.8,
  },
  sunbird: {
    hp: 1,
    radius: 19,
    speedRange: [125, 160],
    points: 500,
    coinDrop: 7,
    swoopAmp: 28,
    swoopFreq: 4.1,
  },
};

export function GameScreen({
  playerName,
  bestScore,
  settings,
  onToggleSound,
  onRunFinished,
  onExitHome,
}: GameScreenProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const [bgFailed, setBgFailed] = useState(false);
  const [playState, setPlayState] = useState<PlayState>('PLAYING');
  const [hp, setHp] = useState(MAX_HP);
  const [score, setScore] = useState(0);
  const [coins, setCoins] = useState(0);
  const [wave, setWave] = useState(1);
  const [waveBanner, setWaveBanner] = useState<{ wave: number; title: string } | null>({
    wave: 1,
    title: getWaveTitle(1),
  });
  const [shotsFired, setShotsFired] = useState(0);
  const [birdsBlasted, setBirdsBlasted] = useState(0);
  const [shotsHit, setShotsHit] = useState(0);
  const [aimDeg, setAimDeg] = useState(14);
  const [recoilActive, setRecoilActive] = useState(false);
  const [damageFlash, setDamageFlash] = useState(false);
  const [shakeOffset, setShakeOffset] = useState({ x: 0, y: 0 });
  const [isNewBest, setIsNewBest] = useState(false);

  // Mutable simulation state inside ref for smooth 60fps loop
  const simRef = useRef({
    width: 390,
    height: 760,
    playState: 'PLAYING' as PlayState,
    hp: MAX_HP,
    score: 0,
    coins: 0,
    wave: 1,
    shotsFired: 0,
    shotsHit: 0,
    birdsBlasted: 0,
    combo: 0,
    nextId: 1,
    aimAngleRad: (14 * Math.PI) / 180,
    aimTarget: null as { x: number; y: number } | null,
    pointerDown: false,
    lastFireTime: 0,
    invulnTimer: 0,
    birdsToSpawn: 8,
    spawnTimer: 0.45,
    waveClearDelay: 0,
    birds: [] as ActiveBird[],
    projectiles: [] as Projectile[],
    coinParticles: [] as CoinParticle[],
    feathers: [] as FeatherParticle[],
    floatingTexts: [] as FloatingText[],
    eggs: [] as HazardEgg[],
    hearts: [] as HeartPickup[],
    runRecorded: false,
  });

  const settingsRef = useRef(settings);
  useEffect(() => {
    settingsRef.current = settings;
  }, [settings]);

  const showWaveBanner = useCallback((waveNum: number) => {
    setWaveBanner({ wave: waveNum, title: getWaveTitle(waveNum) });
  }, []);

  useEffect(() => {
    if (!waveBanner) return;
    const timer = window.setTimeout(() => {
      setWaveBanner(null);
    }, 2100);
    return () => window.clearTimeout(timer);
  }, [waveBanner]);

  const triggerShake = useCallback(() => {
    if (!settingsRef.current.screenShake) return;
    const frames = [
      { x: -6, y: 4 },
      { x: 6, y: -4 },
      { x: -4, y: -3 },
      { x: 3, y: 2 },
      { x: 0, y: 0 },
    ];
    frames.forEach((pos, i) => {
      window.setTimeout(() => setShakeOffset(pos), i * 40);
    });
  }, []);

  const resetSimulation = useCallback(() => {
    const sim = simRef.current;
    sim.playState = 'PLAYING';
    sim.hp = MAX_HP;
    sim.score = 0;
    sim.coins = 0;
    sim.wave = 1;
    sim.shotsFired = 0;
    sim.shotsHit = 0;
    sim.birdsBlasted = 0;
    sim.combo = 0;
    sim.invulnTimer = 0;
    sim.birdsToSpawn = 8;
    sim.spawnTimer = 0.5;
    sim.waveClearDelay = 0;
    sim.birds = [];
    sim.projectiles = [];
    sim.coinParticles = [];
    sim.feathers = [];
    sim.floatingTexts = [];
    sim.eggs = [];
    sim.hearts = [];
    sim.runRecorded = false;
    sim.aimAngleRad = (14 * Math.PI) / 180;
    sim.aimTarget = null;
    sim.pointerDown = false;

    setPlayState('PLAYING');
    setHp(MAX_HP);
    setScore(0);
    setCoins(0);
    setWave(1);
    setShotsFired(0);
    setShotsHit(0);
    setBirdsBlasted(0);
    setAimDeg(14);
    setIsNewBest(false);
    setDamageFlash(false);
    showWaveBanner(1);
    soundEngine.playWaveStart();
  }, [showWaveBanner]);

  const finishRun = useCallback(() => {
    const sim = simRef.current;
    if (sim.runRecorded) return;
    sim.runRecorded = true;
    sim.playState = 'GAME_OVER';
    setPlayState('GAME_OVER');
    soundEngine.playGameOver();

    const accuracy =
      sim.shotsFired > 0
        ? Math.min(100, Math.round((sim.shotsHit / sim.shotsFired) * 100))
        : 0;

    if (sim.score > bestScore && sim.score > 0) {
      setIsNewBest(true);
    }

    onRunFinished({
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      playerName,
      score: sim.score,
      wave: sim.wave,
      coins: sim.coins,
      birdsBlasted: sim.birdsBlasted,
      accuracy,
      playedAt: new Date().toISOString(),
    });
  }, [bestScore, onRunFinished, playerName]);

  const getCannonOrigin = useCallback(() => {
    const sim = simRef.current;
    return {
      x: sim.width / 2,
      y: sim.height - 44,
    };
  }, []);

  const aimAtPoint = useCallback(
    (clientX: number, clientY: number) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const rect = canvas.getBoundingClientRect();
      const x = clientX - rect.left;
      const y = clientY - rect.top;
      const sim = simRef.current;
      const origin = getCannonOrigin();

      const dx = x - origin.x;
      const dy = Math.min(-24, y - origin.y);
      let angle = Math.atan2(dx, -dy);
      const maxAngle = (74 * Math.PI) / 180;
      angle = Math.max(-maxAngle, Math.min(maxAngle, angle));

      sim.aimAngleRad = angle;
      sim.aimTarget = { x, y: Math.min(y, origin.y - 36) };
      setAimDeg(Math.round((angle * 180) / Math.PI));
    },
    [getCannonOrigin],
  );

  const fireCannon = useCallback(() => {
    const sim = simRef.current;
    if (sim.playState !== 'PLAYING') return;

    const now = performance.now();
    if (now - sim.lastFireTime < FIRE_COOLDOWN_MS) return;
    sim.lastFireTime = now;

    const origin = getCannonOrigin();
    const angle = sim.aimAngleRad;
    const barrelLength = 42;
    const muzzleX = origin.x + Math.sin(angle) * barrelLength;
    const muzzleY = origin.y - Math.cos(angle) * barrelLength;
    const speed = 640;

    sim.projectiles.push({
      id: sim.nextId++,
      x: muzzleX,
      y: muzzleY,
      vx: Math.sin(angle) * speed,
      vy: -Math.cos(angle) * speed,
      radius: 8,
      trail: [],
    });

    // Muzzle puff particles
    for (let i = 0; i < 5; i++) {
      const spread = angle + (Math.random() - 0.5) * 0.7;
      const puffSpeed = 40 + Math.random() * 80;
      sim.feathers.push({
        x: muzzleX,
        y: muzzleY,
        vx: Math.sin(spread) * puffSpeed,
        vy: -Math.cos(spread) * puffSpeed,
        color: i % 2 === 0 ? '#FFF8F6' : '#F59E0B',
        size: 4 + Math.random() * 4,
        alpha: 0.9,
        rotation: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 6,
      });
    }

    sim.shotsFired += 1;
    setShotsFired(sim.shotsFired);
    soundEngine.playCannonFire();

    setRecoilActive(true);
    window.setTimeout(() => setRecoilActive(false), 95);
  }, [getCannonOrigin]);

  const togglePause = useCallback(() => {
    const sim = simRef.current;
    if (sim.playState === 'GAME_OVER') return;
    soundEngine.playUiClick();
    if (sim.playState === 'PLAYING') {
      sim.playState = 'PAUSED';
      sim.pointerDown = false;
      setPlayState('PAUSED');
    } else {
      sim.playState = 'PLAYING';
      setPlayState('PLAYING');
    }
  }, []);

  // Keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'p' || e.key === 'P' || e.key === 'Escape') {
        e.preventDefault();
        togglePause();
      } else if (e.key === 'm' || e.key === 'M') {
        onToggleSound();
      } else if (e.key === ' ' && simRef.current.playState === 'PLAYING') {
        e.preventDefault();
        fireCannon();
      } else if (e.key === 'ArrowLeft' && simRef.current.playState === 'PLAYING') {
        const next = Math.max((-74 * Math.PI) / 180, simRef.current.aimAngleRad - 0.12);
        simRef.current.aimAngleRad = next;
        setAimDeg(Math.round((next * 180) / Math.PI));
      } else if (e.key === 'ArrowRight' && simRef.current.playState === 'PLAYING') {
        const next = Math.min((74 * Math.PI) / 180, simRef.current.aimAngleRad + 0.12);
        simRef.current.aimAngleRad = next;
        setAimDeg(Math.round((next * 180) / Math.PI));
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [fireCannon, onToggleSound, togglePause]);

  // Resize observer to keep canvas sharp
  useEffect(() => {
    const el = containerRef.current;
    const canvas = canvasRef.current;
    if (!el || !canvas) return;

    const updateSize = () => {
      const rect = el.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.max(1, Math.floor(rect.width * dpr));
      canvas.height = Math.max(1, Math.floor(rect.height * dpr));
      simRef.current.width = rect.width;
      simRef.current.height = rect.height;
    };

    updateSize();
    const observer = new ResizeObserver(updateSize);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // Main 60fps simulation & render loop
  useEffect(() => {
    soundEngine.playWaveStart();
    let rafId = 0;
    let lastTs = performance.now();

    const pickBirdKind = (waveNum: number): BirdKind => {
      const roll = Math.random();
      if (waveNum >= 3 && roll < 0.12) return 'sunbird';
      if (waveNum >= 2 && roll < 0.34) return 'owl';
      if (waveNum >= 2 && roll < 0.66) return 'cardinal';
      if (waveNum === 1 && roll < 0.25) return 'cardinal';
      return 'finch';
    };

    const spawnBird = () => {
      const sim = simRef.current;
      const kind = pickBirdKind(sim.wave);
      const spec = BIRD_SPECS[kind];
      const fromLeft = Math.random() < 0.5;
      const speedScale = 1 + Math.min(0.85, (sim.wave - 1) * 0.08);
      const baseSpeed =
        (spec.speedRange[0] + Math.random() * (spec.speedRange[1] - spec.speedRange[0])) *
        speedScale;
      const minY = 108;
      const maxY = Math.max(180, sim.height - 245);
      const y = minY + Math.random() * (maxY - minY);

      sim.birds.push({
        id: sim.nextId++,
        kind,
        x: fromLeft ? -spec.radius - 10 : sim.width + spec.radius + 10,
        y,
        baseY: y,
        vx: fromLeft ? baseSpeed : -baseSpeed,
        vy: 0,
        radius: spec.radius,
        hp: spec.hp + (kind === 'owl' && sim.wave >= 5 ? 1 : 0),
        maxHp: spec.hp + (kind === 'owl' && sim.wave >= 5 ? 1 : 0),
        points: spec.points,
        coinDrop: spec.coinDrop,
        wingPhase: Math.random() * Math.PI * 2,
        swoopAmp: spec.swoopAmp,
        swoopFreq: spec.swoopFreq,
        hitFlash: 0,
        dropCooldown: sim.wave >= 2 ? 1.4 + Math.random() * 2.2 : 999,
      });
    };

    const applyDamage = (reasonText: string) => {
      const sim = simRef.current;
      if (sim.invulnTimer > 0 || sim.playState !== 'PLAYING') return;
      sim.hp = Math.max(0, sim.hp - 1);
      sim.invulnTimer = 0.85;
      sim.combo = 0;
      setHp(sim.hp);
      setDamageFlash(true);
      window.setTimeout(() => setDamageFlash(false), 220);
      triggerShake();
      soundEngine.playDamage();

      sim.floatingTexts.push({
        x: sim.width / 2,
        y: sim.height - 115,
        vy: -42,
        text: reasonText,
        color: '#BA1A1A',
        alpha: 1,
        scale: 1.05,
      });

      if (sim.hp <= 0) {
        finishRun();
      }
    };

    const spawnBurst = (x: number, y: number, color: string, count: number) => {
      const sim = simRef.current;
      for (let i = 0; i < count; i++) {
        const ang = (Math.PI * 2 * i) / count + Math.random() * 0.4;
        const spd = 70 + Math.random() * 140;
        sim.feathers.push({
          x,
          y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 30,
          color,
          size: 5 + Math.random() * 5,
          alpha: 1,
          rotation: Math.random() * Math.PI * 2,
          vRot: (Math.random() - 0.5) * 10,
        });
      }
    };

    const step = (ts: number) => {
      const dt = Math.min(0.05, (ts - lastTs) / 1000);
      lastTs = ts;
      const sim = simRef.current;

      if (sim.playState === 'PLAYING') {
        if (sim.pointerDown) {
          fireCannon();
        }
        if (sim.invulnTimer > 0) {
          sim.invulnTimer = Math.max(0, sim.invulnTimer - dt);
        }

        // Spawn birds for active wave
        const maxConcurrent = 3 + Math.min(5, Math.floor(sim.wave * 0.7));
        if (sim.birdsToSpawn > 0) {
          sim.spawnTimer -= dt;
          if (sim.spawnTimer <= 0 && sim.birds.length < maxConcurrent) {
            spawnBird();
            sim.birdsToSpawn -= 1;
            const intervalBase = Math.max(0.45, 1.25 - sim.wave * 0.08);
            sim.spawnTimer = intervalBase + Math.random() * 0.45;
          }
        } else if (sim.birds.length === 0 && sim.eggs.length === 0) {
          sim.waveClearDelay += dt;
          if (sim.waveClearDelay >= 0.85) {
            sim.wave += 1;
            sim.birdsToSpawn = 7 + sim.wave * 3;
            sim.spawnTimer = 0.7;
            sim.waveClearDelay = 0;
            const waveBonus = 200 + sim.wave * 50;
            sim.score += waveBonus;
            setWave(sim.wave);
            setScore(sim.score);
            showWaveBanner(sim.wave);
            soundEngine.playWaveStart();

            sim.floatingTexts.push({
              x: sim.width / 2,
              y: sim.height * 0.34,
              vy: -36,
              text: `Wave Clear +${waveBonus}`,
              color: '#006B2C',
              alpha: 1,
              scale: 1.15,
            });
          }
        }

        // Update projectiles
        for (let i = sim.projectiles.length - 1; i >= 0; i--) {
          const p = sim.projectiles[i];
          p.trail.push({ x: p.x, y: p.y });
          if (p.trail.length > 5) p.trail.shift();
          p.x += p.vx * dt;
          p.y += p.vy * dt;

          if (p.x < -30 || p.x > sim.width + 30 || p.y < -30 || p.y > sim.height + 30) {
            sim.combo = 0;
            sim.projectiles.splice(i, 1);
          }
        }

        // Update birds
        for (let i = sim.birds.length - 1; i >= 0; i--) {
          const b = sim.birds[i];
          b.wingPhase += dt * (b.kind === 'cardinal' || b.kind === 'sunbird' ? 16 : 11);
          b.x += b.vx * dt;
          b.y = b.baseY + Math.sin(b.wingPhase * 0.35) * b.swoopAmp;
          if (b.hitFlash > 0) b.hitFlash = Math.max(0, b.hitFlash - dt);

          // Drop hazard eggs in Wave 2+
          if (sim.wave >= 2 && b.x > 36 && b.x < sim.width - 36) {
            b.dropCooldown -= dt;
            if (b.dropCooldown <= 0) {
              b.dropCooldown = Math.max(1.8, 4.2 - sim.wave * 0.2) + Math.random() * 2;
              if (Math.random() < 0.45) {
                sim.eggs.push({
                  id: sim.nextId++,
                  x: b.x,
                  y: b.y + b.radius,
                  vy: 135 + Math.min(110, sim.wave * 12),
                  radius: 11,
                  wobble: Math.random() * Math.PI * 2,
                });
              }
            }
          }

          // Check projectile collisions
          let destroyed = false;
          for (let j = sim.projectiles.length - 1; j >= 0; j--) {
            const p = sim.projectiles[j];
            const dx = b.x - p.x;
            const dy = b.y - p.y;
            const hitDist = b.radius + p.radius + 7;
            if (dx * dx + dy * dy <= hitDist * hitDist) {
              sim.projectiles.splice(j, 1);
              sim.shotsHit += 1;
              setShotsHit(sim.shotsHit);
              b.hp -= 1;
              b.hitFlash = 0.14;

              if (b.hp <= 0) {
                destroyed = true;
                sim.combo += 1;
                const mult = sim.combo >= 6 ? 2 : sim.combo >= 3 ? 1.5 : 1;
                const gained = Math.round(b.points * mult);
                sim.score += gained;
                sim.birdsBlasted += 1;
                setScore(sim.score);
                setBirdsBlasted(sim.birdsBlasted);

                const featherColor =
                  b.kind === 'cardinal'
                    ? '#CC4900'
                    : b.kind === 'owl'
                      ? '#006B2C'
                      : b.kind === 'sunbird'
                        ? '#F59E0B'
                        : '#5BB8FE';
                spawnBurst(b.x, b.y, featherColor, b.kind === 'sunbird' ? 14 : 9);
                soundEngine.playBirdDefeat(b.kind === 'sunbird');

                sim.floatingTexts.push({
                  x: b.x,
                  y: b.y - 10,
                  vy: -48,
                  text: mult > 1 ? `+${gained} (${mult}x)` : `+${gained}`,
                  color: b.kind === 'sunbird' ? '#F59E0B' : '#261813',
                  alpha: 1,
                  scale: b.kind === 'sunbird' ? 1.2 : 1,
                });

                // Spawn collectible coins
                for (let c = 0; c < b.coinDrop; c++) {
                  sim.coinParticles.push({
                    id: sim.nextId++,
                    x: b.x + (Math.random() - 0.5) * 16,
                    y: b.y + (Math.random() - 0.5) * 16,
                    vx: (Math.random() - 0.5) * 110,
                    vy: -70 - Math.random() * 80,
                    age: 0,
                    collected: false,
                    spinPhase: Math.random() * Math.PI * 2,
                  });
                }

                // Rare heart pickup if below max HP
                if (sim.hp < MAX_HP && Math.random() < 0.14) {
                  sim.hearts.push({
                    id: sim.nextId++,
                    x: b.x,
                    y: b.y,
                    vy: 58,
                    radius: 15,
                    bobPhase: 0,
                  });
                }

                sim.birds.splice(i, 1);
                break;
              } else {
                soundEngine.playBirdHit();
                spawnBurst(p.x, p.y, '#FFE9E2', 4);
              }
            }
          }

          if (destroyed) continue;

          // Check if bird escaped past screen
          const escapedRight = b.vx > 0 && b.x > sim.width + b.radius + 18;
          const escapedLeft = b.vx < 0 && b.x < -b.radius - 18;
          if (escapedRight || escapedLeft) {
            sim.birds.splice(i, 1);
            applyDamage('-1 HP');
          }
        }

        // Update hazard eggs (shootable!)
        for (let i = sim.eggs.length - 1; i >= 0; i--) {
          const egg = sim.eggs[i];
          egg.y += egg.vy * dt;
          egg.wobble += dt * 8;

          let shotEgg = false;
          for (let j = sim.projectiles.length - 1; j >= 0; j--) {
            const p = sim.projectiles[j];
            const dx = egg.x - p.x;
            const dy = egg.y - p.y;
            if (dx * dx + dy * dy <= (egg.radius + p.radius + 6) ** 2) {
              sim.projectiles.splice(j, 1);
              sim.shotsHit += 1;
              setShotsHit(sim.shotsHit);
              sim.score += 50;
              setScore(sim.score);
              spawnBurst(egg.x, egg.y, '#FFF8F6', 6);
              soundEngine.playBirdHit();
              sim.floatingTexts.push({
                x: egg.x,
                y: egg.y,
                vy: -40,
                text: '+50',
                color: '#006398',
                alpha: 1,
                scale: 0.95,
              });
              sim.eggs.splice(i, 1);
              shotEgg = true;
              break;
            }
          }
          if (shotEgg) continue;

          if (egg.y >= sim.height - 56) {
            spawnBurst(egg.x, sim.height - 58, '#FFDAD6', 6);
            sim.eggs.splice(i, 1);
            applyDamage('-1 HP');
          }
        }

        // Update heart pickups (shoot to collect!)
        for (let i = sim.hearts.length - 1; i >= 0; i--) {
          const h = sim.hearts[i];
          h.y += h.vy * dt;
          h.bobPhase += dt * 5;
          let collected = false;
          for (let j = sim.projectiles.length - 1; j >= 0; j--) {
            const p = sim.projectiles[j];
            const dx = h.x - p.x;
            const dy = h.y - p.y;
            if (dx * dx + dy * dy <= (h.radius + p.radius + 8) ** 2) {
              sim.projectiles.splice(j, 1);
              sim.shotsHit += 1;
              setShotsHit(sim.shotsHit);
              sim.hp = Math.min(MAX_HP, sim.hp + 1);
              setHp(sim.hp);
              soundEngine.playHeal();
              sim.floatingTexts.push({
                x: h.x,
                y: h.y,
                vy: -42,
                text: '+1 HP',
                color: '#006B2C',
                alpha: 1,
                scale: 1.1,
              });
              sim.hearts.splice(i, 1);
              collected = true;
              break;
            }
          }
          if (!collected && h.y > sim.height + 20) {
            sim.hearts.splice(i, 1);
          }
        }

        // Update coin particles (arc then magnetize to top-right coin counter)
        const coinTargetX = sim.width - 42;
        const coinTargetY = 82;
        for (let i = sim.coinParticles.length - 1; i >= 0; i--) {
          const c = sim.coinParticles[i];
          c.age += dt;
          c.spinPhase += dt * 10;
          if (c.age < 0.28) {
            c.x += c.vx * dt;
            c.y += c.vy * dt;
            c.vy += 320 * dt;
          } else {
            const dx = coinTargetX - c.x;
            const dy = coinTargetY - c.y;
            const dist = Math.hypot(dx, dy);
            if (dist < 18) {
              sim.coins += 1;
              sim.score += 10;
              setCoins(sim.coins);
              setScore(sim.score);
              soundEngine.playCoinCollect();
              sim.coinParticles.splice(i, 1);
              continue;
            }
            const pull = 560;
            c.x += (dx / dist) * pull * dt;
            c.y += (dy / dist) * pull * dt;
          }
        }

        // Update feathers
        for (let i = sim.feathers.length - 1; i >= 0; i--) {
          const f = sim.feathers[i];
          f.x += f.vx * dt;
          f.y += f.vy * dt;
          f.vy += 180 * dt;
          f.rotation += f.vRot * dt;
          f.alpha -= dt * 1.65;
          if (f.alpha <= 0) sim.feathers.splice(i, 1);
        }

        // Update floating score texts
        for (let i = sim.floatingTexts.length - 1; i >= 0; i--) {
          const ft = sim.floatingTexts[i];
          ft.y += ft.vy * dt;
          ft.alpha -= dt * 1.15;
          if (ft.alpha <= 0) sim.floatingTexts.splice(i, 1);
        }
      }

      // Render Canvas
      const canvas = canvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext('2d');
        if (ctx) {
          const dpr = canvas.width / Math.max(1, sim.width);
          ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
          ctx.clearRect(0, 0, sim.width, sim.height);

          // Aim guide ring (if enabled & target set)
          if (settingsRef.current.aimReticle && sim.aimTarget && sim.playState === 'PLAYING') {
            ctx.save();
            ctx.strokeStyle = 'rgba(38, 24, 19, 0.42)';
            ctx.lineWidth = 2;
            ctx.setLineDash([5, 4]);
            ctx.beginPath();
            ctx.arc(sim.aimTarget.x, sim.aimTarget.y, 18, 0, Math.PI * 2);
            ctx.stroke();
            ctx.setLineDash([]);
            ctx.fillStyle = '#A33900';
            ctx.beginPath();
            ctx.arc(sim.aimTarget.x, sim.aimTarget.y, 3.5, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
          }

          // Projectile trails & cannonballs
          for (const p of sim.projectiles) {
            for (let t = 0; t < p.trail.length; t++) {
              const pt = p.trail[t];
              const ratio = (t + 1) / p.trail.length;
              ctx.fillStyle = `rgba(245, 158, 11, ${ratio * 0.45})`;
              ctx.beginPath();
              ctx.arc(pt.x, pt.y, p.radius * ratio * 0.75, 0, Math.PI * 2);
              ctx.fill();
            }
            ctx.fillStyle = '#CC4900';
            ctx.strokeStyle = '#261813';
            ctx.lineWidth = 2.5;
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();

            ctx.fillStyle = '#F59E0B';
            ctx.beginPath();
            ctx.arc(p.x - 2, p.y - 2, p.radius * 0.45, 0, Math.PI * 2);
            ctx.fill();
          }

          // Hazard eggs
          for (const egg of sim.eggs) {
            ctx.save();
            ctx.translate(egg.x, egg.y);
            ctx.rotate(Math.sin(egg.wobble) * 0.16);
            ctx.fillStyle = '#FFF8F6';
            ctx.strokeStyle = '#BA1A1A';
            ctx.lineWidth = 2.5;
            ctx.beginPath();
            ctx.ellipse(0, 0, 9, 12, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
            ctx.fillStyle = '#BA1A1A';
            ctx.beginPath();
            ctx.arc(-2, -2, 2, 0, Math.PI * 2);
            ctx.arc(3, 3, 2, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
          }

          // Heart pickups
          for (const h of sim.hearts) {
            ctx.save();
            ctx.translate(h.x, h.y + Math.sin(h.bobPhase) * 4);
            ctx.fillStyle = '#FFDAD6';
            ctx.strokeStyle = '#261813';
            ctx.lineWidth = 2.5;
            ctx.beginPath();
            ctx.arc(0, 0, h.radius, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();

            ctx.fillStyle = '#BA1A1A';
            ctx.beginPath();
            ctx.moveTo(0, 6);
            ctx.bezierCurveTo(-9, -1, -9, -8, -4, -8);
            ctx.bezierCurveTo(-1, -8, 0, -5, 0, -4);
            ctx.bezierCurveTo(0, -5, 1, -8, 4, -8);
            ctx.bezierCurveTo(9, -8, 9, -1, 0, 6);
            ctx.fill();
            ctx.restore();
          }

          // Cartoon birds
          for (const b of sim.birds) {
            const facingRight = b.vx >= 0;
            const wingOffset = Math.sin(b.wingPhase) * 8;
            ctx.save();
            ctx.translate(b.x, b.y);
            if (!facingRight) ctx.scale(-1, 1);

            const bodyColor =
              b.hitFlash > 0
                ? '#FFFFFF'
                : b.kind === 'cardinal'
                  ? '#CC4900'
                  : b.kind === 'owl'
                    ? '#006B2C'
                    : b.kind === 'sunbird'
                      ? '#F59E0B'
                      : '#006398';
            const bellyColor =
              b.kind === 'cardinal'
                ? '#FFE9E2'
                : b.kind === 'owl'
                  ? '#DCFCE7'
                  : b.kind === 'sunbird'
                    ? '#FFF8F6'
                    : '#E0F2FE';

            // Tail feathers
            ctx.fillStyle = bodyColor;
            ctx.strokeStyle = '#261813';
            ctx.lineWidth = 2.5;
            ctx.beginPath();
            ctx.moveTo(-b.radius + 4, -2);
            ctx.lineTo(-b.radius - 11, -8);
            ctx.lineTo(-b.radius - 8, 4);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();

            // Main rounded body
            ctx.fillStyle = bodyColor;
            ctx.beginPath();
            ctx.ellipse(0, 0, b.radius, b.radius * 0.82, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();

            // Belly patch
            ctx.fillStyle = bellyColor;
            ctx.beginPath();
            ctx.ellipse(4, 4, b.radius * 0.56, b.radius * 0.45, 0, 0, Math.PI * 2);
            ctx.fill();

            // Flapping wing
            ctx.fillStyle = bodyColor;
            ctx.beginPath();
            ctx.ellipse(-3, -2 + wingOffset * 0.45, b.radius * 0.55, b.radius * 0.34, -0.35 + wingOffset * 0.04, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();

            // Beak
            ctx.fillStyle = '#F59E0B';
            ctx.beginPath();
            ctx.moveTo(b.radius - 3, -3);
            ctx.lineTo(b.radius + 9, 1);
            ctx.lineTo(b.radius - 3, 5);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();

            // Eye
            ctx.fillStyle = '#FFFFFF';
            ctx.beginPath();
            ctx.arc(b.radius * 0.42, -b.radius * 0.25, 4.5, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#261813';
            ctx.beginPath();
            ctx.arc(b.radius * 0.48, -b.radius * 0.25, 2.3, 0, Math.PI * 2);
            ctx.fill();

            // Owl HP pips
            if (b.maxHp > 1) {
              if (!facingRight) ctx.scale(-1, 1);
              for (let p = 0; p < b.maxHp; p++) {
                ctx.fillStyle = p < b.hp ? '#006B2C' : '#F8DDD4';
                ctx.strokeStyle = '#261813';
                ctx.lineWidth = 1.5;
                const px = -((b.maxHp - 1) * 6) + p * 12;
                ctx.fillRect(px - 4, -b.radius - 10, 8, 5);
                ctx.strokeRect(px - 4, -b.radius - 10, 8, 5);
              }
            }

            ctx.restore();
          }

          // Collectible coins
          for (const c of sim.coinParticles) {
            const widthScale = Math.max(0.35, Math.abs(Math.cos(c.spinPhase)));
            ctx.save();
            ctx.translate(c.x, c.y);
            ctx.scale(widthScale, 1);
            ctx.fillStyle = '#F59E0B';
            ctx.strokeStyle = '#261813';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.arc(0, 0, 8.5, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
            ctx.fillStyle = '#FFF8F6';
            ctx.fillRect(-1.5, -4, 3, 8);
            ctx.restore();
          }

          // Feathers / muzzle smoke
          for (const f of sim.feathers) {
            ctx.save();
            ctx.globalAlpha = Math.max(0, f.alpha);
            ctx.translate(f.x, f.y);
            ctx.rotate(f.rotation);
            ctx.fillStyle = f.color;
            ctx.strokeStyle = '#261813';
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.ellipse(0, 0, f.size, f.size * 0.55, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
            ctx.restore();
          }

          // Floating texts
          for (const ft of sim.floatingTexts) {
            ctx.save();
            ctx.globalAlpha = Math.max(0, ft.alpha);
            ctx.font = `700 ${Math.round(15 * ft.scale)}px "Inter", sans-serif`;
            ctx.textAlign = 'center';
            ctx.lineWidth = 3.5;
            ctx.strokeStyle = '#FFF8F6';
            ctx.strokeText(ft.text, ft.x, ft.y);
            ctx.fillStyle = ft.color;
            ctx.fillText(ft.text, ft.x, ft.y);
            ctx.restore();
          }
        }
      }

      rafId = window.requestAnimationFrame(step);
    };

    rafId = window.requestAnimationFrame(step);
    return () => window.cancelAnimationFrame(rafId);
  }, [finishRun, fireCannon, showWaveBanner, triggerShake]);

  const accuracy =
    shotsFired > 0 ? Math.min(100, Math.round((shotsHit / shotsFired) * 100)) : 0;

  return (
    <div
      ref={containerRef}
      style={{
        transform: `translate(${shakeOffset.x}px, ${shakeOffset.y}px)`,
      }}
      className="relative min-h-screen sm:min-h-[780px] h-full w-full max-w-[390px] mx-auto flex flex-col justify-between overflow-hidden border-x-2 border-ink-border bg-gradient-to-b from-sky-tint via-[#CBEBFF] to-meadow-tint select-none transition-transform duration-75"
    >
      {/* Full-bleed Cartoon Playfield Background */}
      {!bgFailed && (
        <img
          src={GAMEPLAY_BG_IMAGE}
          alt="Sunlit countryside meadow playfield"
          referrerPolicy="no-referrer"
          onError={() => setBgFailed(true)}
          className="absolute inset-0 w-full h-full object-cover pointer-events-none select-none"
        />
      )}

      {/* Subtle damage vignette */}
      {damageFlash && (
        <div
          aria-hidden="true"
          className="absolute inset-0 z-20 bg-light-error/25 border-4 border-light-error pointer-events-none"
        />
      )}

      {/* Interactive Game Canvas */}
      <canvas
        ref={canvasRef}
        onPointerDown={(e) => {
          if (simRef.current.playState !== 'PLAYING') return;
          aimAtPoint(e.clientX, e.clientY);
          simRef.current.pointerDown = true;
          fireCannon();
        }}
        onPointerMove={(e) => {
          if (simRef.current.playState !== 'PLAYING') return;
          aimAtPoint(e.clientX, e.clientY);
        }}
        onPointerUp={() => {
          simRef.current.pointerDown = false;
        }}
        onPointerCancel={() => {
          simRef.current.pointerDown = false;
        }}
        onPointerLeave={() => {
          simRef.current.pointerDown = false;
        }}
        className="absolute inset-0 z-10 w-full h-full touch-none cursor-crosshair"
        aria-label="Bird Blaster playfield canvas. Tap or click anywhere in the sky to shoot."
      />

      {/* Top HUD Bar */}
      <header className="relative z-20 px-2 pt-4 flex items-start justify-between gap-1 min-w-0 pointer-events-none">
        {/* Top-Left: Health Bar */}
        <div className="flex flex-col gap-1 bg-light-surface-container-lowest/95 border-2 border-b-4 border-ink-border rounded-md px-2 py-1 shrink-0">
          <div className="flex items-center gap-1">
            <span className="material-symbols-outlined icon-filled text-[18px] text-light-error" aria-hidden="true">
              favorite
            </span>
            <span className="font-label text-label-sm text-light-on-surface tabular-nums">
              {hp}/{MAX_HP}
            </span>
          </div>
          <div
            className="flex items-center gap-1"
            role="progressbar"
            aria-valuenow={hp}
            aria-valuemin={0}
            aria-valuemax={MAX_HP}
            aria-label="Cannon health"
          >
            {Array.from({ length: MAX_HP }).map((_, idx) => (
              <span
                key={idx}
                className={`w-3.5 h-2.5 rounded-sm border border-ink-border transition-colors ${
                  idx < hp ? 'bg-light-tertiary' : 'bg-light-surface-container-highest'
                }`}
              />
            ))}
          </div>
        </div>

        {/* Top-Center: Wave Indicator */}
        <div className="px-2 py-1 rounded-full bg-light-surface-container-lowest border-2 border-b-4 border-ink-border shrink-0">
          <span className="font-label text-label-sm text-light-on-surface tabular-nums whitespace-nowrap">
            WAVE {String(wave).padStart(2, '0')}
          </span>
        </div>

        {/* Top-Right: Score + Pause + Coin Counter */}
        <div className="flex flex-col items-end gap-1 min-w-0 shrink-0">
          <div className="flex items-center gap-1">
            <div className="px-2 py-1 rounded-md bg-light-surface-container-lowest border-2 border-b-4 border-ink-border text-end">
              <span className="font-headline text-title-md text-light-on-surface tabular-nums">
                {score.toLocaleString()}
              </span>
            </div>

            <button
              type="button"
              onClick={togglePause}
              aria-label="Pause game"
              className="pointer-events-auto inline-flex items-center justify-center w-[48px] h-[48px] rounded-md bg-light-surface-container-lowest text-light-on-surface border-2 border-b-4 border-ink-border transition-transform duration-100 ease-out hover:bg-light-surface-container-low active:translate-y-0.5 active:border-b-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-border cursor-pointer"
            >
              <span className="material-symbols-outlined text-[24px]" aria-hidden="true">
                {playState === 'PAUSED' ? 'play_arrow' : 'pause'}
              </span>
            </button>
          </div>

          {/* Run Coin Counter directly under Score */}
          <span
            role="status"
            className="inline-flex items-center gap-1 px-2 py-1 rounded-full bg-coin-gold text-on-coin-gold border-2 border-ink-border font-label text-label-sm tabular-nums"
          >
            <span className="material-symbols-outlined icon-filled text-[16px]" aria-hidden="true">
              monetization_on
            </span>
            <span>{coins}</span>
          </span>
        </div>
      </header>

      {/* Mid-Screen Wave Banner & Initial Tap Aim Indicator */}
      <main className="relative z-20 flex-1 flex flex-col items-center justify-between py-6 px-4 pointer-events-none">
        {waveBanner ? (
          <div className="px-6 py-2 rounded-full bg-light-primary text-light-on-primary border-2 border-b-4 border-ink-border animate-wave-banner">
            <span className="font-title text-title-md tabular-nums whitespace-nowrap">
              Wave {waveBanner.wave} · {waveBanner.title}
            </span>
          </div>
        ) : (
          <div />
        )}

        {shotsFired === 0 && playState === 'PLAYING' ? (
          <div className="flex flex-col items-center gap-1 mb-12">
            <div className="w-12 h-12 rounded-full border-2 border-dashed border-ink-border bg-light-surface-container-lowest/75 flex items-center justify-center">
              <span className="w-3 h-3 rounded-full bg-light-primary border border-ink-border" />
            </div>
            <span className="font-label text-label-sm px-2 py-1 rounded-full bg-light-surface-container-lowest border-2 border-ink-border text-light-on-surface">
              Tap anywhere to shoot!
            </span>
          </div>
        ) : (
          <div />
        )}
      </main>

      {/* Bottom Center: Player Cannon */}
      <footer className="relative z-20 pb-4 flex flex-col items-center justify-end pointer-events-none">
        <svg
          width="96"
          height="84"
          viewBox="0 0 96 84"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          aria-label="Player cannon"
          className={`transition-transform duration-75 ${recoilActive ? 'translate-y-1.5 scale-y-95' : ''}`}
        >
          <g transform={`rotate(${aimDeg} 48 56)`}>
            <rect x="36" y="8" width="24" height="48" rx="10" fill="#CC4900" stroke="#261813" strokeWidth="4" />
            <rect x="32" y="4" width="32" height="12" rx="6" fill="#F59E0B" stroke="#261813" strokeWidth="4" />
          </g>
          <path
            d="M22 72C22 57.6406 33.6406 46 48 46C62.3594 46 74 57.6406 74 72V76H22V72Z"
            fill="#006398"
            stroke="#261813"
            strokeWidth="4"
          />
          <circle cx="48" cy="60" r="8" fill="#F59E0B" stroke="#261813" strokeWidth="3" />
        </svg>
      </footer>

      {/* Pause Overlay */}
      {playState === 'PAUSED' && (
        <div
          className="absolute inset-0 z-30 bg-black/55 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Game paused"
        >
          <div className="w-full max-w-[320px] rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container-low text-light-on-surface dark:text-dark-on-surface border-2 border-b-4 border-ink-border p-4 flex flex-col gap-3 text-center">
            <h2 className="font-headline text-headline-md">PAUSED</h2>
            <p className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
              Wave {wave} · {score.toLocaleString()} pts · {coins} coins
            </p>

            <button
              type="button"
              onClick={togglePause}
              className="w-full min-h-[50px] rounded-full bg-light-primary text-light-on-primary border-2 border-b-4 border-ink-border font-headline text-title-md hover:bg-light-primary-container active:translate-y-0.5 active:border-b-2 cursor-pointer"
            >
              Resume
            </button>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={onToggleSound}
                className="min-h-[44px] rounded-md bg-light-surface-container-low dark:bg-dark-surface-container border-2 border-b-4 border-ink-border font-label text-label-sm flex items-center justify-center gap-1 cursor-pointer"
              >
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                  {settings.soundEnabled ? 'volume_up' : 'volume_off'}
                </span>
                <span>{settings.soundEnabled ? 'Sound On' : 'Muted'}</span>
              </button>

              <button
                type="button"
                onClick={resetSimulation}
                className="min-h-[44px] rounded-md bg-light-surface-container-low dark:bg-dark-surface-container border-2 border-b-4 border-ink-border font-label text-label-sm flex items-center justify-center gap-1 cursor-pointer"
              >
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                  replay
                </span>
                <span>Restart</span>
              </button>
            </div>

            <button
              type="button"
              onClick={onExitHome}
              className="w-full min-h-[44px] rounded-md bg-light-surface-container-high dark:bg-dark-surface-container-high border-2 border-ink-border font-label text-label-sm cursor-pointer"
            >
              Back to Home
            </button>
          </div>
        </div>
      )}

      {/* Game Over Modal */}
      {playState === 'GAME_OVER' && (
        <div
          className="absolute inset-0 z-30 bg-black/60 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Game over summary"
        >
          <div className="w-full max-w-[330px] rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container-low text-light-on-surface dark:text-dark-on-surface border-2 border-b-4 border-ink-border p-4 flex flex-col gap-3 text-center">
            {isNewBest && (
              <div className="mx-auto inline-flex items-center gap-1 px-3 py-1 rounded-full bg-coin-gold text-on-coin-gold border-2 border-ink-border font-label text-label-sm">
                <span className="material-symbols-outlined icon-filled text-[16px]" aria-hidden="true">
                  emoji_events
                </span>
                <span>New Personal Best!</span>
              </div>
            )}

            <h2 className="font-headline text-display-lg-mobile text-light-primary dark:text-dark-primary">
              RUN OVER
            </h2>

            <div className="rounded-md bg-light-surface-container-low dark:bg-dark-surface-container border-2 border-ink-border p-3">
              <p className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Final Score
              </p>
              <p className="font-headline text-display-lg-mobile tabular-nums">
                {score.toLocaleString()}
              </p>
            </div>

            <div className="grid grid-cols-3 gap-2">
              <div className="rounded-md bg-light-surface-container-low dark:bg-dark-surface-container border-2 border-ink-border p-2">
                <p className="font-label text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Wave
                </p>
                <p className="font-headline text-title-md tabular-nums">{wave}</p>
              </div>
              <div className="rounded-md bg-light-surface-container-low dark:bg-dark-surface-container border-2 border-ink-border p-2">
                <p className="font-label text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Coins
                </p>
                <p className="font-headline text-title-md text-coin-gold tabular-nums">{coins}</p>
              </div>
              <div className="rounded-md bg-light-surface-container-low dark:bg-dark-surface-container border-2 border-ink-border p-2">
                <p className="font-label text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Accuracy
                </p>
                <p className="font-headline text-title-md text-light-secondary dark:text-dark-secondary tabular-nums">
                  {accuracy}%
                </p>
              </div>
            </div>

            <p className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
              {birdsBlasted} birds blasted
            </p>

            <button
              type="button"
              onClick={resetSimulation}
              className="w-full min-h-[52px] rounded-full bg-light-primary text-light-on-primary border-2 border-b-4 border-ink-border font-headline text-headline-md hover:bg-light-primary-container active:translate-y-0.5 active:border-b-2 cursor-pointer whitespace-nowrap"
            >
              Play Again
            </button>

            <button
              type="button"
              onClick={onExitHome}
              className="w-full min-h-[44px] rounded-md bg-light-surface-container-low dark:bg-dark-surface-container border-2 border-b-4 border-ink-border font-label text-label-sm cursor-pointer"
            >
              Back to Home
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
