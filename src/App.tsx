import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AdminPanelModal } from './components/AdminPanelModal';
import { AvatarModal } from './components/AvatarModal';
import { ControllerKeyboardModal } from './components/ControllerKeyboardModal';
import { GameHud } from './components/GameHud';
import { GameOverModal } from './components/GameOverModal';
import { IntroSplash } from './components/IntroSplash';
import { LobbyHud } from './components/LobbyHud';
import { OnlineLobbyModal } from './components/OnlineLobbyModal';
import { PauseModal } from './components/PauseModal';
import { RankModal } from './components/RankBadge';
import { SettingsModal } from './components/SettingsPanel';
import { ShopModal } from './components/ShopModal';
import { TitleScreen } from './components/TitleScreen';
import { useControllerUiNavigation, useGamepadStatus } from './game/useControllerNavigation';
import {
  type BannedPlayerRecord,
  banPlayerInList,
  canRoleAdminBan,
  loadBannedPlayers,
  loadOwnerRankedOverride,
  loadPrivilegeRole,
  PRIVILEGE_ROLES,
  type PrivilegeRole,
  saveBannedPlayers,
  saveOwnerRankedOverride,
  savePrivilegeRole,
  unbanPlayerInList,
} from './game/admin';
import { type AvatarConfig, loadAvatarConfig, saveAvatarConfig } from './game/avatar';
import { BedWarsEngine3D } from './game/engine3d';
import { GAME_MODES, getNextMapTheme, MAP_THEMES } from './game/map';
import {
  applyMatchToRankProfile,
  isRankedUnlocked,
  loadRankProfile,
  type RankMatchResult,
  type RankProfile,
  saveRankProfile,
} from './game/rank';
import { type GameSettings, loadSettings, saveSettings } from './game/settings';
import {
  BUILTIN_KITS,
  computeMatchCoinReward,
  isKitUnlocked,
  loadCoins,
  loadSelectedKitId,
  loadUnlockedKitIds,
  saveCoins,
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
  GameMode,
  HudSnapshot,
  LobbyInteractKind,
  MapThemeId,
  TeamId,
  TeamUpgradeId,
  TrapId,
} from './game/types';

export default function App() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<BedWarsEngine3D | null>(null);
  const netClientRef = useRef<BedWarsNetClient | null>(null);

  const allKits = BUILTIN_KITS;
  const [coins, setCoins] = useState<number>(() => loadCoins());
  const [unlockedKitIds, setUnlockedKitIds] = useState<string[]>(() => loadUnlockedKitIds());
  const [selectedKitId, setSelectedKitId] = useState<string>(() => {
    const saved = loadSelectedKitId();
    const unlocked = loadUnlockedKitIds();
    const match = BUILTIN_KITS.find((k) => k.id === saved);
    if (match && isKitUnlocked(match, unlocked)) return saved;
    return BUILTIN_KITS[0].id;
  });
  const [selectedMode, setSelectedMode] = useState<GameMode>('solo');
  const [selectedMapTheme, setSelectedMapTheme] = useState<MapThemeId>(GAME_MODES.solo.defaultMap);
  const [onlineMode, setOnlineMode] = useState<GameMode>('solo');
  const [onlineMapTheme, setOnlineMapTheme] = useState<MapThemeId>(GAME_MODES.solo.defaultMap);
  const [introOpen, setIntroOpen] = useState<boolean>(() => {
    const params = new URLSearchParams(window.location.search);
    return (
      params.get('autostart') !== '1' &&
      params.get('skipintro') !== '1' &&
      normalizeRoomCode(params.get('room') || '').length < 4
    );
  });
  const [lobbyMenuOpen, setLobbyMenuOpen] = useState(false);
  const [lobbyBanner, setLobbyBanner] = useState<{
    title: string;
    subtitle: string;
    accent: string;
  } | null>(null);
  const lobbyBannerTimerRef = useRef<number>(0);
  const [avatarOpen, setAvatarOpen] = useState(false);
  const [onlineOpen, setOnlineOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [rankOpen, setRankOpen] = useState(false);
  const [adminOpen, setAdminOpen] = useState(false);
  const [privilegeRole, setPrivilegeRole] = useState<PrivilegeRole>(() => loadPrivilegeRole());
  const [bannedPlayers, setBannedPlayers] = useState<BannedPlayerRecord[]>(() => loadBannedPlayers());
  const [ownerRankedOverride, setOwnerRankedOverride] = useState<boolean>(() =>
    loadOwnerRankedOverride(),
  );
  const [avatar, setAvatar] = useState<AvatarConfig>(() => loadAvatarConfig());
  const [playerName, setPlayerName] = useState<string>(() => loadPlayerName());
  const [settings, setSettings] = useState<GameSettings>(() => loadSettings());
  const [rankProfile, setRankProfile] = useState<RankProfile>(() => loadRankProfile());
  const [isRanked, setIsRanked] = useState(false);
  const [activeMatchRanked, setActiveMatchRanked] = useState(false);
  const [hud, setHud] = useState<HudSnapshot | null>(null);
  const [lastReward, setLastReward] = useState<CoinRewardBreakdown | null>(null);
  const [lastRankResult, setLastRankResult] = useState<RankMatchResult | null>(null);
  const [virtualKeyboard, setVirtualKeyboard] = useState<{
    target: HTMLInputElement;
    label: string;
    initialValue: string;
    maxLength: number;
    uppercase: boolean;
  } | null>(null);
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
  const selectedModeRef = useRef(selectedMode);
  selectedModeRef.current = selectedMode;
  const selectedMapThemeRef = useRef(selectedMapTheme);
  selectedMapThemeRef.current = selectedMapTheme;
  const avatarRef = useRef(avatar);
  avatarRef.current = avatar;
  const playerNameRef = useRef(playerName);
  playerNameRef.current = playerName;
  const isRankedRef = useRef(isRanked);
  isRankedRef.current = isRanked;
  const rankProfileRef = useRef(rankProfile);
  rankProfileRef.current = rankProfile;
  const activeMatchRankedRef = useRef(activeMatchRanked);
  activeMatchRankedRef.current = activeMatchRanked;
  const privilegeRoleRef = useRef(privilegeRole);
  privilegeRoleRef.current = privilegeRole;
  const ownerRankedOverrideRef = useRef(ownerRankedOverride);
  ownerRankedOverrideRef.current = ownerRankedOverride;
  const hasRankedAccess =
    isRankedUnlocked(rankProfile) || (privilegeRole === 'owner' && ownerRankedOverride);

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
            setIntroOpen(false);
            setLobbyMenuOpen(false);
            setAvatarOpen(false);
            setOnlineOpen(false);
            setSettingsOpen(false);
            setRankOpen(false);
            setAdminOpen(false);
            setLastReward(null);
            setLastRankResult(null);
            const rankedActive =
              isRankedRef.current &&
              (isRankedUnlocked(rankProfileRef.current) ||
                (privilegeRoleRef.current === 'owner' && ownerRankedOverrideRef.current));
            activeMatchRankedRef.current = rankedActive;
            setActiveMatchRanked(rankedActive);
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

  const handleOpenShop = useCallback(
    (mode: 'items' | 'upgrades' | 'inventory' | 'settings' | 'toggle') => {
      const eng = engineRef.current;
      if (!eng) return;
      const snap = eng.getHudSnapshot();
      if (snap.phase !== 'playing') return;
      if (mode === 'toggle') {
        eng.setShopMode('none');
      } else if (snap.shopMode === mode) {
        eng.setShopMode('none');
      } else {
        if ((mode === 'items' || mode === 'upgrades') && !eng.isNearShop()) {
          eng.sound.playError();
          return;
        }
        eng.setShopMode(mode);
      }
    },
    [],
  );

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
  const lobbyInteractRef = useRef<(action: LobbyInteractKind) => void>(() => {});
  const toggleLobbyMenuRef = useRef<() => void>(() => {
    setLobbyMenuOpen((prev) => !prev);
  });
  const toggleAdminRef = useRef<() => void>(() => {
    setAdminOpen((prev) => !prev);
  });

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const engine = new BedWarsEngine3D(container, {
      onHudUpdate: (snap) => setHud(snap),
      onOpenShop: (mode) => openShopRef.current(mode),
      onTogglePause: () => togglePauseRef.current(),
      onLobbyInteract: (action) => lobbyInteractRef.current(action),
      onToggleLobbyMenu: () => toggleLobbyMenuRef.current(),
      onToggleAdmin: () => toggleAdminRef.current(),
    });
    engineRef.current = engine;

    const params = new URLSearchParams(window.location.search);
    const modeParam = params.get('mode');
    const initialMode: GameMode =
      modeParam === '1v1' || modeParam === '2v2' || modeParam === '3v3' || modeParam === '4v4'
        ? modeParam
        : 'solo';
    const mapParam = params.get('map');
    const initialMapTheme: MapThemeId =
      mapParam && mapParam in MAP_THEMES
        ? (mapParam as MapThemeId)
        : GAME_MODES[initialMode].defaultMap;
    if (initialMode !== 'solo') {
      setSelectedMode(initialMode);
      setOnlineMode(initialMode);
    }
    setSelectedMapTheme(initialMapTheme);
    setOnlineMapTheme(initialMapTheme);
    const roomCodeParam = normalizeRoomCode(params.get('room') || '');
    if (params.get('autostart') === '1') {
      rewardGrantedRef.current = false;
      engine.startMatch(activeKitRef.current, initialMode, initialMapTheme);
    } else {
      if (initialMode !== 'solo' || initialMapTheme !== GAME_MODES.solo.defaultMap) {
        engine.initLobby(activeKitRef.current, initialMode, initialMapTheme);
      }
      document.body.dataset.state = 'lobby';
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
      window.clearTimeout(lobbyBannerTimerRef.current);
      engine.destroy();
      engineRef.current = null;
      netClientRef.current?.close();
      netClientRef.current = null;
    };
  }, [ensureNetClient]);

  // Grant Bed Wars Coins & Ranked Progress once per match completion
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
      const wasRanked =
        activeMatchRankedRef.current &&
        (isRankedUnlocked(rankProfileRef.current) ||
          (privilegeRoleRef.current === 'owner' && ownerRankedOverrideRef.current));
      setRankProfile((prev) => {
        const { profile, result } = applyMatchToRankProfile(prev, hud.stats, hud.outcome, {
          ranked: wasRanked,
        });
        setLastRankResult(wasRanked ? result : null);
        return saveRankProfile(profile);
      });
    }
  }, [hud?.phase, hud?.stats, hud?.outcome]);

  useEffect(() => {
    engineRef.current?.setModalCoverOpen(
      introOpen ||
        avatarOpen ||
        onlineOpen ||
        settingsOpen ||
        rankOpen ||
        adminOpen ||
        virtualKeyboard !== null,
    );
  }, [introOpen, avatarOpen, onlineOpen, settingsOpen, rankOpen, adminOpen, virtualKeyboard]);

  useEffect(() => {
    engineRef.current?.setLobbyMenuOpen(lobbyMenuOpen);
  }, [lobbyMenuOpen]);

  useEffect(() => {
    const mode = hud?.cameraMode;
    if (mode && mode !== settings.cameraPerspective) {
      setSettings((prev) =>
        prev.cameraPerspective === mode ? prev : saveSettings({ ...prev, cameraPerspective: mode }),
      );
    }
  }, [hud?.cameraMode, settings.cameraPerspective]);

  const phaseForCtrl = hud?.phase ?? 'lobby';
  const shopOpenForCtrl = (hud?.shopMode ?? 'none') !== 'none';
  const controllerStatus = useGamepadStatus(settings.controllerPreference);
  const uiControllerActive =
    introOpen ||
    (phaseForCtrl !== 'playing' && phaseForCtrl !== 'lobby') ||
    (phaseForCtrl === 'lobby' && lobbyMenuOpen) ||
    shopOpenForCtrl ||
    avatarOpen ||
    onlineOpen ||
    settingsOpen ||
    rankOpen ||
    adminOpen ||
    virtualKeyboard !== null;

  useControllerUiNavigation({
    active: uiControllerActive,
    deadzone: settings.controllerDeadzone,
    onOpenTextEditor: (inputEl) => {
      const labelText =
        inputEl.labels?.[0]?.textContent?.trim() ||
        inputEl.getAttribute('aria-label') ||
        inputEl.placeholder ||
        'Enter Text';
      setVirtualKeyboard({
        target: inputEl,
        label: labelText,
        initialValue: inputEl.value,
        maxLength: inputEl.maxLength > 0 ? inputEl.maxLength : 24,
        uppercase: inputEl.id === 'join-room-code',
      });
    },
  });

  const handleSelectKit = (id: string) => {
    setSelectedKitId(id);
    engineRef.current?.sound.playHotbarClick();
    const kit = allKits.find((k) => k.id === id);
    if (kit && isKitUnlocked(kit, unlockedKitIds)) {
      saveSelectedKitId(id);
    }
  };

  const showLobbyBanner = useCallback((title: string, subtitle: string, accent: string) => {
    window.clearTimeout(lobbyBannerTimerRef.current);
    setLobbyBanner({ title, subtitle, accent });
    lobbyBannerTimerRef.current = window.setTimeout(() => setLobbyBanner(null), 2800);
  }, []);

  const handleSelectMode = (mode: GameMode, keepDefaultMapOnSame = false) => {
    const nextTheme =
      mode === selectedMode && !keepDefaultMapOnSame
        ? getNextMapTheme(selectedMapTheme)
        : GAME_MODES[mode].defaultMap;
    setSelectedMode(mode);
    setSelectedMapTheme(nextTheme);
    setOnlineMode(mode);
    setOnlineMapTheme(nextTheme);
    engineRef.current?.sound.playHotbarClick();
    const curPhase = engineRef.current?.getHudSnapshot().phase;
    if (curPhase === 'lobby') {
      engineRef.current?.setLobbySelection(mode, nextTheme);
    } else if (curPhase === 'title') {
      engineRef.current?.initArena(activeKitRef.current, mode, nextTheme);
    }
    return nextTheme;
  };

  const handleCycleMapTheme = () => {
    const nextTheme = getNextMapTheme(selectedMapTheme);
    setSelectedMapTheme(nextTheme);
    setOnlineMapTheme(nextTheme);
    engineRef.current?.sound.playHotbarClick();
    const curPhase = engineRef.current?.getHudSnapshot().phase;
    if (curPhase === 'lobby') {
      engineRef.current?.setLobbySelection(selectedMode, nextTheme);
    } else if (curPhase === 'title') {
      engineRef.current?.initArena(activeKitRef.current, selectedMode, nextTheme);
    }
    return nextTheme;
  };

  const handleSelectRanked = useCallback(
    (nextRanked: boolean) => {
      const unlocked =
        isRankedUnlocked(rankProfileRef.current) ||
        (privilegeRoleRef.current === 'owner' && ownerRankedOverrideRef.current);
      if (nextRanked && !unlocked) {
        engineRef.current?.sound.playError();
        setIsRanked(false);
        return;
      }
      setIsRanked(nextRanked);
      engineRef.current?.sound.playHotbarClick();
    },
    [],
  );

  const handleChangePrivilegeRole = useCallback(
    (nextRole: PrivilegeRole) => {
      const saved = savePrivilegeRole(nextRole);
      setPrivilegeRole(saved);
      engineRef.current?.setPrivilegeRole(saved);
      engineRef.current?.sound.playPurchase();
      const meta = PRIVILEGE_ROLES[saved];
      if (engineRef.current?.getHudSnapshot().phase === 'lobby') {
        showLobbyBanner(
          `${meta.label.toUpperCase()} MODE ACTIVE`,
          meta.description,
          meta.badgeColor,
        );
      }
    },
    [showLobbyBanner],
  );

  const handleBanPlayer = useCallback(
    (name: string, reason: string) => {
      if (!canRoleAdminBan(privilegeRoleRef.current)) return;
      const actorRoleLabel = PRIVILEGE_ROLES[privilegeRoleRef.current].label;
      setBannedPlayers((prev) => {
        const next = saveBannedPlayers(banPlayerInList(prev, name, reason, actorRoleLabel));
        engineRef.current?.setBannedPlayers(next);
        return next;
      });
      engineRef.current?.sound.playBedBreak();
      if (engineRef.current?.getHudSnapshot().phase === 'lobby') {
        showLobbyBanner(`BANNED: ${name.trim()}`, reason, '#ef4444');
      }
    },
    [showLobbyBanner],
  );

  const handleUnbanPlayer = useCallback((name: string) => {
    if (!canRoleAdminBan(privilegeRoleRef.current)) return;
    setBannedPlayers((prev) => {
      const next = saveBannedPlayers(unbanPlayerInList(prev, name));
      engineRef.current?.setBannedPlayers(next);
      return next;
    });
    engineRef.current?.sound.playHotbarClick();
  }, []);

  const handleToggleOwnerRankedOverride = useCallback(() => {
    if (privilegeRoleRef.current !== 'owner') return;
    setOwnerRankedOverride((prev) => saveOwnerRankedOverride(!prev));
    engineRef.current?.sound.playPurchase();
  }, []);

  const handleGrantOwnerCoins = useCallback(() => {
    if (privilegeRoleRef.current !== 'owner') return;
    setCoins((prev) => {
      const next = prev + 500;
      saveCoins(next);
      return next;
    });
    engineRef.current?.sound.playPurchase();
  }, []);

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
    setAvatarOpen(false);
    setSettingsOpen(false);
    setOnlineOpen(true);
    const client = ensureNetClient();
    client.connect().catch(() => setOnlineError('Failed to connect to multiplayer server.'));
  }, [ensureNetClient]);

  const handleRefreshRooms = useCallback(() => {
    const client = ensureNetClient();
    client.listRooms().catch(() => {});
  }, [ensureNetClient]);

  const handleCreateRoom = (
    visibility: 'private' | 'public',
    fillWithBots: boolean,
    modeOverride?: GameMode,
  ) => {
    setOnlineError(null);
    const modeToUse = modeOverride ?? onlineMode;
    const mapToUse = modeOverride ? GAME_MODES[modeOverride].defaultMap : onlineMapTheme;
    if (modeOverride) {
      setOnlineMode(modeOverride);
      setOnlineMapTheme(mapToUse);
    }
    const client = ensureNetClient();
    client
      .createRoom({
        name: playerName,
        visibility,
        mode: modeToUse,
        mapTheme: mapToUse,
        fillWithBots: modeToUse === '1v1' ? false : fillWithBots,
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
        mode: onlineMode,
        mapTheme: onlineMapTheme,
        kit: activeUnlockedKit,
        avatar,
      })
      .catch(() => setOnlineError('Quick match failed.'));
  };

  const handleStartMatch = useCallback(() => {
    const eng = engineRef.current;
    if (!eng) return;
    if (!isKitUnlocked(selectedKit, unlockedKitIds)) {
      setLobbyMenuOpen(true);
      showLobbyBanner(
        `${selectedKit.name} Locked`,
        'Unlock this kit with Coins or select a free kit first.',
        '#f59e0b',
      );
      return;
    }
    const rankedActive = isRanked && hasRankedAccess;
    activeMatchRankedRef.current = rankedActive;
    setActiveMatchRanked(rankedActive);
    setIntroOpen(false);
    setLobbyMenuOpen(false);
    setAvatarOpen(false);
    setOnlineOpen(false);
    setSettingsOpen(false);
    setRankOpen(false);
    setAdminOpen(false);
    setLastReward(null);
    setLastRankResult(null);
    rewardGrantedRef.current = false;
    eng.setPlayerAvatar(avatar);
    eng.startMatch(selectedKit, selectedMode, selectedMapTheme);
  }, [
    selectedKit,
    selectedMode,
    selectedMapTheme,
    unlockedKitIds,
    avatar,
    isRanked,
    hasRankedAccess,
    showLobbyBanner,
  ]);

  const handleLobbyInteract = useCallback(
    (action: LobbyInteractKind) => {
      switch (action.kind) {
        case 'mode': {
          const mapId = handleSelectMode(action.mode, action.mode !== selectedModeRef.current);
          const spec = GAME_MODES[action.mode];
          const theme = MAP_THEMES[mapId];
          showLobbyBanner(
            `${spec.shortLabel.toUpperCase()} SELECTED`,
            `${spec.description} · ${theme.name} — Step into North Play Portal to start!`,
            theme.accentHex,
          );
          break;
        }
        case 'kits': {
          setLobbyMenuOpen(true);
          break;
        }
        case 'map_cycle': {
          const next = handleCycleMapTheme();
          const theme = MAP_THEMES[next];
          showLobbyBanner(
            `MAP: ${theme.name.toUpperCase()}`,
            'Arena biome updated — step into North Portal or open Modes & Kits.',
            theme.accentHex,
          );
          break;
        }
        case 'online': {
          handleOpenOnline();
          break;
        }
        case 'avatar': {
          setAvatarOpen(true);
          break;
        }
        case 'rank': {
          setRankOpen(true);
          break;
        }
        case 'admin': {
          setAdminOpen(true);
          break;
        }
        case 'portal': {
          handleStartMatch();
          break;
        }
      }
    },
    [handleStartMatch, handleOpenOnline, showLobbyBanner],
  );
  lobbyInteractRef.current = handleLobbyInteract;

  const handleReturnTitle = (reopenOnlineLobby = false) => {
    const eng = engineRef.current;
    if (!eng) return;
    const wasOnline = Boolean(eng.getHudSnapshot().onlineRoomCode);
    eng.disconnectOnline();
    if (wasOnline && !reopenOnlineLobby) {
      netClientRef.current?.leaveRoom();
    }
    setLobbyMenuOpen(false);
    eng.initLobby(activeKitRef.current, selectedModeRef.current, selectedMapThemeRef.current);
    eng.setShopMode('none');
    if (reopenOnlineLobby) {
      setOnlineOpen(true);
    }
  };

  const handleUpdateSettings = useCallback((next: GameSettings) => {
    const clean = saveSettings(next);
    setSettings(clean);
    engineRef.current?.applySettings(clean);
  }, []);

  const handleToggleMute = () => {
    const eng = engineRef.current;
    const currentlyMuted = eng ? eng.sound.muted : settings.muted;
    const nextMuted = !currentlyMuted;
    handleUpdateSettings({ ...settings, muted: nextMuted });
    if (!nextMuted) {
      eng?.sound.unlock();
      eng?.sound.playUiClick();
    }
  };

  const handleToggleMusic = () => {
    const eng = engineRef.current;
    const nextMusic = !settings.musicEnabled;
    eng?.sound.unlock();
    handleUpdateSettings({ ...settings, musicEnabled: nextMusic });
    eng?.sound.playUiClick();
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

  const phase = hud?.phase ?? 'lobby';
  const isOnlineMatch = Boolean(hud?.onlineRoomCode);
  const showModesMenu = !introOpen && (phase === 'title' || (phase === 'lobby' && lobbyMenuOpen));

  return (
    <main className="relative h-screen w-screen overflow-hidden bg-[#0c1b38]">
      {/* Isolated WebGL Viewport Mount */}
      <div ref={mountRef} className="h-full w-full" />

      {introOpen && (
        <IntroSplash
          onUnlockAudio={() => engineRef.current?.sound.unlock()}
          onFinish={() => setIntroOpen(false)}
        />
      )}

      {phase === 'lobby' && !introOpen && !lobbyMenuOpen && hud && (
        <LobbyHud
          hud={hud}
          selectedMode={selectedMode}
          selectedMapTheme={selectedMapTheme}
          selectedKit={selectedKit}
          coins={coins}
          avatar={avatar}
          settings={settings}
          rankProfile={rankProfile}
          isRanked={isRanked && hasRankedAccess}
          privilegeRole={privilegeRole}
          controllerStatus={controllerStatus}
          lobbyBanner={lobbyBanner}
          onOpenLobbyMenu={() => {
            engineRef.current?.sound.playUiClick();
            setLobbyMenuOpen(true);
          }}
          onOpenAdminModal={() => {
            engineRef.current?.sound.playUiClick();
            setAdminOpen(true);
          }}
          onChangeRole={handleChangePrivilegeRole}
          onSelectSlot={(idx) => engineRef.current?.selectHotbarSlot(idx)}
          onToggleFly={() => engineRef.current?.setLobbyFlyMode(!hud.lobbyFlyMode)}
          onStartMatch={handleStartMatch}
          onOpenOnlineModal={() => {
            engineRef.current?.sound.playUiClick();
            handleOpenOnline();
          }}
          onOpenAvatarModal={() => {
            engineRef.current?.sound.playUiClick();
            setAvatarOpen(true);
          }}
          onOpenSettingsModal={() => {
            engineRef.current?.sound.playUiClick();
            setSettingsOpen(true);
          }}
          onOpenRankModal={() => {
            engineRef.current?.sound.playUiClick();
            setRankOpen(true);
          }}
          onToggleMusic={handleToggleMusic}
          onToggleMute={handleToggleMute}
          onReplayIntro={() => {
            engineRef.current?.sound.playUiClick();
            setIntroOpen(true);
          }}
          onInteractTarget={() => {
            engineRef.current?.triggerLobbyInteract();
          }}
        />
      )}

      {showModesMenu && (
        <TitleScreen
          kits={allKits}
          selectedKitId={selectedKit.id}
          selectedMode={selectedMode}
          selectedMapTheme={selectedMapTheme}
          unlockedKitIds={unlockedKitIds}
          coins={coins}
          avatar={avatar}
          settings={settings}
          rankProfile={rankProfile}
          isRanked={isRanked && hasRankedAccess}
          controllerStatus={controllerStatus}
          onSelectKit={(id) => {
            engineRef.current?.sound.playUiClick();
            handleSelectKit(id);
          }}
          onSelectMode={(mode) => {
            engineRef.current?.sound.playUiClick();
            handleSelectMode(mode);
          }}
          onSelectRanked={(ranked) => {
            engineRef.current?.sound.playUiClick();
            handleSelectRanked(ranked);
          }}
          onCycleMapTheme={() => {
            engineRef.current?.sound.playUiClick();
            handleCycleMapTheme();
          }}
          onUnlockKit={handleUnlockKit}
          onToggleMute={handleToggleMute}
          onToggleMusic={handleToggleMusic}
          onOpenAvatarModal={() => {
            engineRef.current?.sound.playUiClick();
            setAvatarOpen(true);
          }}
          onOpenOnlineModal={() => {
            engineRef.current?.sound.playUiClick();
            handleOpenOnline();
          }}
          onOpenSettingsModal={() => {
            engineRef.current?.sound.playUiClick();
            setSettingsOpen(true);
          }}
          onOpenRankModal={() => {
            engineRef.current?.sound.playUiClick();
            setRankOpen(true);
          }}
          onStartMatch={handleStartMatch}
          onClose={phase === 'lobby' ? () => setLobbyMenuOpen(false) : undefined}
          avatarOpen={avatarOpen}
          onlineOpen={onlineOpen}
          settingsOpen={settingsOpen}
          rankOpen={rankOpen}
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
          selectedMode={onlineMode}
          selectedMapTheme={onlineMapTheme}
          rankProfile={rankProfile}
          isRanked={isRanked && hasRankedAccess}
          onSelectMode={(m: GameMode) => {
            const nextTheme =
              m === onlineMode
                ? getNextMapTheme(onlineMapTheme)
                : GAME_MODES[m].defaultMap;
            setOnlineMode(m);
            setOnlineMapTheme(nextTheme);
          }}
          onSelectMapTheme={(mapId: MapThemeId) => setOnlineMapTheme(mapId)}
          onSelectRanked={handleSelectRanked}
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
          onSetMode={(mode: GameMode) => netClientRef.current?.setMode(mode, GAME_MODES[mode].defaultMap)}
          onSetMapTheme={(mapId: MapThemeId) => netClientRef.current?.setMapTheme(mapId)}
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
          settings={settings}
          rankProfile={rankProfile}
          isRanked={activeMatchRanked}
          privilegeRole={privilegeRole}
          controllerStatus={controllerStatus}
          muted={engineRef.current ? engineRef.current.sound.muted : settings.muted}
          musicEnabled={settings.musicEnabled}
          onSelectSlot={(idx) => engineRef.current?.selectHotbarSlot(idx)}
          onTriggerAbility={() => engineRef.current?.triggerKitActive()}
          onOpenShop={(mode) => handleOpenShop(mode)}
          onOpenAdmin={() => setAdminOpen(true)}
          onToggleCamera={() => engineRef.current?.toggleCameraMode()}
          onToggleMusic={handleToggleMusic}
          onToggleMute={handleToggleMute}
          onTogglePause={handleTogglePause}
        />
      )}

      {phase === 'playing' && hud && hud.shopMode !== 'none' && (
        <ShopModal
          hud={hud}
          settings={settings}
          onBuyItem={handleBuyItem}
          onBuyUpgrade={handleBuyUpgrade}
          onBuyTrap={handleBuyTrap}
          onSwapSlot={(from, to) => engineRef.current?.swapLocalHotbarSlot(from, to)}
          onOrganizeHotbar={() => engineRef.current?.organizeLocalHotbar()}
          onSelectSlot={(idx) => engineRef.current?.selectHotbarSlot(idx)}
          onUpdateSettings={handleUpdateSettings}
          onSwitchMode={(mode) => engineRef.current?.setShopMode(mode)}
          onClose={() => engineRef.current?.setShopMode('none')}
        />
      )}

      {phase === 'paused' && (
        <PauseModal
          isOnline={isOnlineMatch}
          canOpenAdmin={canRoleAdminBan(privilegeRole)}
          onResume={() => engineRef.current?.setPhase('playing')}
          onOpenAdmin={() => setAdminOpen(true)}
          onOpenSettings={() => setSettingsOpen(true)}
          onRestart={() => {
            rewardGrantedRef.current = false;
            setLastReward(null);
            setLastRankResult(null);
            const rankedActive = isRanked && hasRankedAccess;
            activeMatchRankedRef.current = rankedActive;
            setActiveMatchRanked(rankedActive);
            engineRef.current?.startMatch(
              activeKitRef.current,
              selectedModeRef.current,
              selectedMapThemeRef.current,
            );
          }}
          onTitle={() => handleReturnTitle(false)}
        />
      )}

      {settingsOpen && (
        <SettingsModal
          settings={settings}
          onChange={handleUpdateSettings}
          onClose={() => setSettingsOpen(false)}
        />
      )}

      {rankOpen && (
        <RankModal
          profile={rankProfile}
          onClose={() => setRankOpen(false)}
        />
      )}

      {adminOpen && hud && (
        <AdminPanelModal
          hud={hud}
          role={privilegeRole}
          bannedPlayers={bannedPlayers}
          ownerRankedOverride={ownerRankedOverride}
          onChangeRole={handleChangePrivilegeRole}
          onBanPlayer={handleBanPlayer}
          onUnbanPlayer={handleUnbanPlayer}
          onKickActor={(actorId) => engineRef.current?.kickActorById(actorId)}
          onSlayActor={(actorId) => engineRef.current?.slayActorById(actorId)}
          onHealActor={(actorId) => engineRef.current?.healActorById(actorId)}
          onToggleFly={() => engineRef.current?.setLobbyFlyMode(!hud.lobbyFlyMode)}
          onResetCastleBuild={() => engineRef.current?.resetCastleBuild()}
          onToggleGodMode={() => engineRef.current?.setGodMode(!hud.godMode)}
          onToggleFrozenBots={() => engineRef.current?.setFrozenBots(!hud.frozenBots)}
          onToggleOwnerRankedOverride={handleToggleOwnerRankedOverride}
          onGrantOwnerCoins={handleGrantOwnerCoins}
          onGrantMatchGear={() => engineRef.current?.adminGrantMatchGear()}
          onBreakEnemyBeds={() => engineRef.current?.adminBreakEnemyBeds()}
          onForceVictory={() => {
            setAdminOpen(false);
            engineRef.current?.adminForceVictory();
          }}
          onBroadcast={(msg) => engineRef.current?.adminBroadcast(msg)}
          onClose={() => setAdminOpen(false)}
        />
      )}

      {phase === 'gameover' && hud && (
        <GameOverModal
          hud={hud}
          coins={coins}
          reward={lastReward}
          rankResult={lastRankResult}
          rankProfile={rankProfile}
          isRanked={activeMatchRanked}
          onPlayAgain={() => {
            rewardGrantedRef.current = false;
            setLastReward(null);
            setLastRankResult(null);
            const rankedActive = isRanked && hasRankedAccess;
            activeMatchRankedRef.current = rankedActive;
            setActiveMatchRanked(rankedActive);
            if (isOnlineMatch) {
              handleReturnTitle(true);
            } else {
              engineRef.current?.startMatch(
                activeKitRef.current,
                selectedModeRef.current,
                selectedMapThemeRef.current,
              );
            }
          }}
          onTitle={() => handleReturnTitle(false)}
        />
      )}

      {virtualKeyboard && (
        <ControllerKeyboardModal
          label={virtualKeyboard.label}
          initialValue={virtualKeyboard.initialValue}
          maxLength={virtualKeyboard.maxLength}
          uppercase={virtualKeyboard.uppercase}
          brand={controllerStatus.brand}
          onCancel={() => setVirtualKeyboard(null)}
          onConfirm={(nextVal) => {
            const target = virtualKeyboard.target;
            if (document.contains(target)) {
              const setter = Object.getOwnPropertyDescriptor(
                HTMLInputElement.prototype,
                'value',
              )?.set;
              if (setter) setter.call(target, nextVal);
              else target.value = nextVal;
              target.dispatchEvent(new Event('input', { bubbles: true }));
              target.dispatchEvent(new Event('change', { bubbles: true }));
            }
            setVirtualKeyboard(null);
          }}
        />
      )}
    </main>
  );
}
