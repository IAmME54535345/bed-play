import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AvatarModal } from './components/AvatarModal';
import { CustomKitModal } from './components/CustomKitModal';
import { GameHud } from './components/GameHud';
import { GameOverModal } from './components/GameOverModal';
import { OnlineLobbyModal } from './components/OnlineLobbyModal';
import { PauseModal } from './components/PauseModal';
import { ShopModal } from './components/ShopModal';
import { TitleScreen } from './components/TitleScreen';
import { type AvatarConfig, loadAvatarConfig, saveAvatarConfig } from './game/avatar';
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
import { BedWarsNetClient, loadPlayerName, savePlayerName } from './game/net';
import type {
  RoomChatMessage,
  RoomStatePayload,
  RoomSummary,
} from './game/netProtocol';
import { normalizeRoomCode } from './game/netProtocol';
import type {
  CoinRewardBreakdown,
  HudSnapshot,
  KitConfig,
  TeamId,
  TeamUpgradeId,
  TrapId,
} from './game/types';

export default function App() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<BedWarsEngine3D | null>(null);
  const netClientRef = useRef<BedWarsNetClient | null>(null);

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
  const [avatarOpen, setAvatarOpen] = useState(false);
  const [onlineOpen, setOnlineOpen] = useState(false);
  const [avatar, setAvatar] = useState<AvatarConfig>(() => loadAvatarConfig());
  const [playerName, setPlayerName] = useState<string>(() => loadPlayerName());
  const [muted, setMuted] = useState(false);
  const [hud, setHud] = useState<HudSnapshot | null>(null);
  const [lastReward, setLastReward] = useState<CoinRewardBreakdown | null>(null);
  const rewardGrantedRef = useRef(false);

  const [onlineConnected, setOnlineConnected] = useState(false);
  const [onlinePing, setOnlinePing] = useState(0);
  const [onlineRoom, setOnlineRoom] = useState<RoomStatePayload | null>(null);
  const [onlineChat, setOnlineChat] = useState<RoomChatMessage[]>([]);
  const [publicRooms, setPublicRooms] = useState<RoomSummary[]>([]);
  const [onlineError, setOnlineError] = useState<string | null>(null);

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
  const avatarRef = useRef(avatar);
  avatarRef.current = avatar;
  const playerNameRef = useRef(playerName);
  playerNameRef.current = playerName;

  const ensureNetClient = useCallback(() => {
    if (!netClientRef.current) {
      const client = new BedWarsNetClient();
      client.setListeners({
        onConnectionChange: (c) => setOnlineConnected(c),
        onPingUpdate: (ms) => setOnlinePing(ms),
        onRoomState: (room) => {
          setOnlineRoom(room);
          setOnlineChat(room?.chat ?? []);
          setOnlineError(null);
        },
        onRoomChat: (msg) => {
          setOnlineChat((prev) => [...prev, msg].slice(-30));
        },
        onRoomsListed: (rooms) => setPublicRooms(rooms),
        onError: (err) => setOnlineError(err),
        onMatchMessage: (msg) => {
          if (msg.type === 'match:started') {
            setForgeOpen(false);
            setAvatarOpen(false);
            setOnlineOpen(false);
            setLastReward(null);
            rewardGrantedRef.current = false;
            engineRef.current?.startOnlineMatch(msg.init, client, avatarRef.current);
          } else {
            engineRef.current?.handleOnlineMessage(msg);
          }
        },
      });
      netClientRef.current = client;
    }
    return netClientRef.current;
  }, []);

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
    const roomCodeParam = normalizeRoomCode(params.get('room') || '');
    if (params.get('autostart') === '1') {
      rewardGrantedRef.current = false;
      engine.startMatch(activeKitRef.current);
    } else {
      document.body.dataset.state = 'title';
      setHud(engine.getHudSnapshot());
      if (roomCodeParam.length >= 4) {
        setOnlineOpen(true);
        const client = ensureNetClient();
        client
          .joinRoom({
            code: roomCodeParam,
            name: playerNameRef.current,
            kit: activeKitRef.current,
            avatar: avatarRef.current,
          })
          .catch(() => setOnlineError('Could not join room from invite link.'));
      }
    }

    return () => {
      engine.destroy();
      engineRef.current = null;
      netClientRef.current?.close();
      netClientRef.current = null;
    };
  }, [ensureNetClient]);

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
    engineRef.current?.setModalCoverOpen(forgeOpen || avatarOpen || onlineOpen);
  }, [forgeOpen, avatarOpen, onlineOpen]);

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

  const handleSaveAvatar = (nextAvatar: AvatarConfig) => {
    setAvatar(nextAvatar);
    saveAvatarConfig(nextAvatar);
    engineRef.current?.setPlayerAvatar(nextAvatar);
    engineRef.current?.sound.playPurchase();
    setAvatarOpen(false);
  };

  const handleChangePlayerName = (name: string) => {
    setPlayerName(name);
    savePlayerName(name);
  };

  const handleOpenOnline = useCallback(() => {
    setForgeOpen(false);
    setAvatarOpen(false);
    setOnlineOpen(true);
    const client = ensureNetClient();
    client.connect().catch(() => setOnlineError('Failed to connect to multiplayer server.'));
  }, [ensureNetClient]);

  const handleRefreshRooms = useCallback(() => {
    const client = ensureNetClient();
    client.listRooms().catch(() => {});
  }, [ensureNetClient]);

  const handleCreateRoom = (visibility: 'private' | 'public', fillWithBots: boolean) => {
    setOnlineError(null);
    const client = ensureNetClient();
    client
      .createRoom({
        name: playerName,
        visibility,
        fillWithBots,
        kit: activeUnlockedKit,
        avatar,
      })
      .catch(() => setOnlineError('Could not create room.'));
  };

  const handleJoinRoom = (code: string) => {
    setOnlineError(null);
    const client = ensureNetClient();
    client
      .joinRoom({
        code,
        name: playerName,
        kit: activeUnlockedKit,
        avatar,
      })
      .catch(() => setOnlineError('Could not join room.'));
  };

  const handleQuickMatch = () => {
    setOnlineError(null);
    const client = ensureNetClient();
    client
      .quickMatch({
        name: playerName,
        kit: activeUnlockedKit,
        avatar,
      })
      .catch(() => setOnlineError('Quick match failed.'));
  };

  const handleStartMatch = useCallback(() => {
    const eng = engineRef.current;
    if (!eng) return;
    if (!isKitUnlocked(selectedKit, unlockedKitIds)) return;
    setForgeOpen(false);
    setAvatarOpen(false);
    setOnlineOpen(false);
    setLastReward(null);
    rewardGrantedRef.current = false;
    eng.setPlayerAvatar(avatar);
    eng.startMatch(selectedKit);
  }, [selectedKit, unlockedKitIds, avatar]);

  const handleReturnTitle = (reopenOnlineLobby = false) => {
    const eng = engineRef.current;
    if (!eng) return;
    const wasOnline = Boolean(eng.getHudSnapshot().onlineRoomCode);
    eng.disconnectOnline();
    if (wasOnline && !reopenOnlineLobby) {
      netClientRef.current?.leaveRoom();
    }
    eng.initArena(activeKitRef.current);
    eng.setShopMode('none');
    eng.setPhase('title');
    if (reopenOnlineLobby) {
      setOnlineOpen(true);
    }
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
  const isOnlineMatch = Boolean(hud?.onlineRoomCode);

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
          avatar={avatar}
          onSelectKit={handleSelectKit}
          onUnlockKit={handleUnlockKit}
          onDeleteCustomKit={handleDeleteCustomKit}
          onOpenKitForge={() => setForgeOpen(true)}
          onOpenAvatarModal={() => setAvatarOpen(true)}
          onOpenOnlineModal={handleOpenOnline}
          onStartMatch={handleStartMatch}
          forgeOpen={forgeOpen}
          avatarOpen={avatarOpen}
          onlineOpen={onlineOpen}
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

      {avatarOpen && (
        <AvatarModal
          initialAvatar={avatar}
          onClose={() => setAvatarOpen(false)}
          onSave={handleSaveAvatar}
        />
      )}

      {onlineOpen && (
        <OnlineLobbyModal
          playerName={playerName}
          onChangePlayerName={handleChangePlayerName}
          selectedKit={activeUnlockedKit}
          avatar={avatar}
          connected={onlineConnected}
          pingMs={onlinePing}
          room={onlineRoom}
          chatMessages={onlineChat}
          publicRooms={publicRooms}
          errorMsg={onlineError}
          onClearError={() => setOnlineError(null)}
          onCreateRoom={handleCreateRoom}
          onJoinRoom={handleJoinRoom}
          onQuickMatch={handleQuickMatch}
          onRefreshRooms={handleRefreshRooms}
          onLeaveRoom={() => netClientRef.current?.leaveRoom()}
          onSetTeam={(team: TeamId) => netClientRef.current?.setTeam(team)}
          onToggleFillBots={(fill: boolean) => netClientRef.current?.setFillBots(fill)}
          onSendChat={(txt: string) => netClientRef.current?.sendChat(txt)}
          onStartOnlineMatch={() => netClientRef.current?.startMatch()}
          onClose={() => setOnlineOpen(false)}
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
          isOnline={isOnlineMatch}
          onResume={() => engineRef.current?.setPhase('playing')}
          onRestart={() => {
            rewardGrantedRef.current = false;
            setLastReward(null);
            engineRef.current?.startMatch(activeKitRef.current);
          }}
          onTitle={() => handleReturnTitle(false)}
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
            if (isOnlineMatch) {
              handleReturnTitle(true);
            } else {
              engineRef.current?.startMatch(activeKitRef.current);
            }
          }}
          onTitle={() => handleReturnTitle(false)}
        />
      )}
    </main>
  );
}
