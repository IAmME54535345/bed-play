import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { CustomKitModal } from './components/CustomKitModal';
import { GameHud } from './components/GameHud';
import { GameOverModal } from './components/GameOverModal';
import { PauseModal } from './components/PauseModal';
import { ShopModal } from './components/ShopModal';
import { TitleScreen } from './components/TitleScreen';
import { BedWarsEngine3D } from './game/engine3d';
import {
  BUILTIN_KITS,
  computeMatchCoinReward,
  CUSTOM_KIT_FORGE_COST,
  isKitUnlocked,
  loadCoins,
  loadCustomKits,
  loadSelectedKitId,
  loadUnlockedKitIds,
  saveCoins,
  saveCustomKits,
  saveSelectedKitId,
  saveUnlockedKitIds,
  unlockKitWithCoins,
} from './game/kits';
import type {
  CoinRewardBreakdown,
  HudSnapshot,
  KitConfig,
  TeamUpgradeId,
  TrapId,
} from './game/types';

export default function App() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<BedWarsEngine3D | null>(null);

  const [customKits, setCustomKits] = useState<KitConfig[]>(() => loadCustomKits());
  const allKits = useMemo(() => [...BUILTIN_KITS, ...customKits], [customKits]);
  const [coins, setCoins] = useState<number>(() => loadCoins());
  const [unlockedKitIds, setUnlockedKitIds] = useState<string[]>(() => loadUnlockedKitIds());
  const [selectedKitId, setSelectedKitId] = useState<string>(() => {
    const saved = loadSelectedKitId();
    const unlocked = loadUnlockedKitIds();
    const custom = loadCustomKits();
    const match = [...BUILTIN_KITS, ...custom].find((k) => k.id === saved);
    if (match && isKitUnlocked(match, unlocked)) return saved;
    return BUILTIN_KITS[0].id;
  });
  const [forgeOpen, setForgeOpen] = useState(false);
  const [muted, setMuted] = useState(false);
  const [hud, setHud] = useState<HudSnapshot | null>(null);
  const [lastReward, setLastReward] = useState<CoinRewardBreakdown | null>(null);
  const rewardGrantedRef = useRef(false);

  const selectedKit = useMemo(
    () => allKits.find((k) => k.id === selectedKitId) ?? BUILTIN_KITS[0],
    [allKits, selectedKitId],
  );

  const activeUnlockedKit = useMemo(() => {
    if (isKitUnlocked(selectedKit, unlockedKitIds)) return selectedKit;
    return (
      allKits.find((k) => isKitUnlocked(k, unlockedKitIds)) ?? BUILTIN_KITS[0]
    );
  }, [selectedKit, unlockedKitIds, allKits]);

  const activeKitRef = useRef(activeUnlockedKit);
  activeKitRef.current = activeUnlockedKit;

  const handleOpenShop = useCallback((mode: 'items' | 'upgrades' | 'toggle') => {
    const eng = engineRef.current;
    if (!eng) return;
    const snap = eng.getHudSnapshot();
    if (snap.phase !== 'playing') return;
    if (mode === 'toggle') {
      eng.setShopMode('none');
    } else if (snap.shopMode === mode) {
      eng.setShopMode('none');
    } else {
      eng.setShopMode(mode);
    }
  }, []);

  const handleTogglePause = useCallback(() => {
    const eng = engineRef.current;
    if (!eng) return;
    const snap = eng.getHudSnapshot();
    if (snap.phase === 'playing') {
      eng.setPhase('paused');
    } else if (snap.phase === 'paused') {
      eng.setPhase('playing');
    }
  }, []);

  const openShopRef = useRef(handleOpenShop);
  openShopRef.current = handleOpenShop;
  const togglePauseRef = useRef(handleTogglePause);
  togglePauseRef.current = handleTogglePause;

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const engine = new BedWarsEngine3D(container, {
      onHudUpdate: (snap) => setHud(snap),
      onOpenShop: (mode) => openShopRef.current(mode),
      onTogglePause: () => togglePauseRef.current(),
    });
    engineRef.current = engine;

    const params = new URLSearchParams(window.location.search);
    if (params.get('autostart') === '1') {
      rewardGrantedRef.current = false;
      engine.startMatch(activeKitRef.current);
    } else {
      document.body.dataset.state = 'title';
      setHud(engine.getHudSnapshot());
    }

    return () => {
      engine.destroy();
      engineRef.current = null;
    };
  }, []);

  // Grant Bed Wars Coins once per match completion
  useEffect(() => {
    if (hud?.phase === 'gameover' && !rewardGrantedRef.current) {
      rewardGrantedRef.current = true;
      const reward = computeMatchCoinReward(hud.stats, hud.outcome);
      setLastReward(reward);
      setCoins((prev) => {
        const next = prev + reward.total;
        saveCoins(next);
        return next;
      });
    }
  }, [hud?.phase, hud?.stats, hud?.outcome]);

  useEffect(() => {
    engineRef.current?.setModalCoverOpen(forgeOpen);
  }, [forgeOpen]);

  const handleSelectKit = (id: string) => {
    setSelectedKitId(id);
    engineRef.current?.sound.playHotbarClick();
    const kit = allKits.find((k) => k.id === id);
    if (kit && isKitUnlocked(kit, unlockedKitIds)) {
      saveSelectedKitId(id);
    }
  };

  const handleUnlockKit = (kitId: string) => {
    const kit = allKits.find((k) => k.id === kitId);
    if (!kit) return;
    const res = unlockKitWithCoins(kit, coins, unlockedKitIds);
    if (!res.ok) {
      engineRef.current?.sound.playError();
      return;
    }
    setCoins(res.coins);
    saveCoins(res.coins);
    setUnlockedKitIds(res.unlockedIds);
    saveUnlockedKitIds(res.unlockedIds);
    setSelectedKitId(kit.id);
    saveSelectedKitId(kit.id);
    engineRef.current?.sound.playPurchase();
  };

  const handleSaveCustomKit = (kit: KitConfig) => {
    if (coins < CUSTOM_KIT_FORGE_COST) return;
    const nextCoins = coins - CUSTOM_KIT_FORGE_COST;
    setCoins(nextCoins);
    saveCoins(nextCoins);

    const next = [...customKits, kit];
    setCustomKits(next);
    saveCustomKits(next);
    setSelectedKitId(kit.id);
    saveSelectedKitId(kit.id);
    setForgeOpen(false);
    engineRef.current?.sound.playPurchase();
  };

  const handleDeleteCustomKit = (id: string) => {
    const next = customKits.filter((k) => k.id !== id);
    setCustomKits(next);
    saveCustomKits(next);
    if (selectedKitId === id) {
      setSelectedKitId(BUILTIN_KITS[0].id);
      saveSelectedKitId(BUILTIN_KITS[0].id);
    }
  };

  const handleStartMatch = useCallback(() => {
    const eng = engineRef.current;
    if (!eng) return;
    if (!isKitUnlocked(selectedKit, unlockedKitIds)) return;
    setForgeOpen(false);
    setLastReward(null);
    rewardGrantedRef.current = false;
    eng.startMatch(selectedKit);
  }, [selectedKit, unlockedKitIds]);

  const handleReturnTitle = () => {
    const eng = engineRef.current;
    if (!eng) return;
    eng.initArena(activeKitRef.current);
    eng.setShopMode('none');
    eng.setPhase('title');
  };

  const handleToggleMute = () => {
    const eng = engineRef.current;
    if (!eng) return;
    eng.sound.setMuted(!eng.sound.muted);
    setMuted(eng.sound.muted);
  };

  const handleBuyItem = (itemId: string) => {
    const eng = engineRef.current;
    if (!eng) return { ok: false, reason: 'Engine not ready' };
    return eng.buyShopItem(itemId);
  };

  const handleBuyUpgrade = (upgradeId: TeamUpgradeId) => {
    const eng = engineRef.current;
    if (!eng) return { ok: false, reason: 'Engine not ready' };
    return eng.buyTeamUpgrade(upgradeId);
  };

  const handleBuyTrap = (trapId: TrapId) => {
    const eng = engineRef.current;
    if (!eng) return { ok: false, reason: 'Engine not ready' };
    return eng.buyTeamTrap(trapId);
  };

  const phase = hud?.phase ?? 'title';

  return (
    <main className="relative h-screen w-screen overflow-hidden bg-[#0c1b38]">
      {/* Isolated WebGL Viewport Mount */}
      <div ref={mountRef} className="h-full w-full" />

      {phase === 'title' && (
        <TitleScreen
          kits={allKits}
          selectedKitId={selectedKit.id}
          unlockedKitIds={unlockedKitIds}
          coins={coins}
          onSelectKit={handleSelectKit}
          onUnlockKit={handleUnlockKit}
          onDeleteCustomKit={handleDeleteCustomKit}
          onOpenKitForge={() => setForgeOpen(true)}
          onStartMatch={handleStartMatch}
          forgeOpen={forgeOpen}
        />
      )}

      {forgeOpen && (
        <CustomKitModal
          coins={coins}
          forgeCost={CUSTOM_KIT_FORGE_COST}
          onClose={() => setForgeOpen(false)}
          onSave={handleSaveCustomKit}
        />
      )}

      {phase === 'playing' && hud && (
        <GameHud
          hud={hud}
          muted={muted}
          onSelectSlot={(idx) => engineRef.current?.selectHotbarSlot(idx)}
          onTriggerAbility={() => engineRef.current?.triggerKitActive()}
          onOpenShop={(mode) => handleOpenShop(mode)}
          onToggleCamera={() => engineRef.current?.toggleCameraMode()}
          onToggleMute={handleToggleMute}
          onTogglePause={handleTogglePause}
        />
      )}

      {phase === 'playing' && hud && hud.shopMode !== 'none' && (
        <ShopModal
          hud={hud}
          onBuyItem={handleBuyItem}
          onBuyUpgrade={handleBuyUpgrade}
          onBuyTrap={handleBuyTrap}
          onSwitchMode={(mode) => engineRef.current?.setShopMode(mode)}
          onClose={() => engineRef.current?.setShopMode('none')}
        />
      )}

      {phase === 'paused' && (
        <PauseModal
          onResume={() => engineRef.current?.setPhase('playing')}
          onRestart={() => {
            rewardGrantedRef.current = false;
            setLastReward(null);
            engineRef.current?.startMatch(activeKitRef.current);
          }}
          onTitle={handleReturnTitle}
        />
      )}

      {phase === 'gameover' && hud && (
        <GameOverModal
          hud={hud}
          coins={coins}
          reward={lastReward}
          onPlayAgain={() => {
            rewardGrantedRef.current = false;
            setLastReward(null);
            engineRef.current?.startMatch(activeKitRef.current);
          }}
          onTitle={handleReturnTitle}
        />
      )}
    </main>
  );
}
