import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AccountModal } from './components/AccountModal';
import { AdminPanelModal } from './components/AdminPanelModal';
import { AvatarModal } from './components/AvatarModal';
import { ControllerKeyboardModal } from './components/ControllerKeyboardModal';
import { CratesCodesModal } from './components/CratesCodesModal';
import { GameHud } from './components/GameHud';
import { GameOverModal } from './components/GameOverModal';
import { IntroSplash } from './components/IntroSplash';
import { KitSelectModal } from './components/KitSelectModal';
import { LobbyHud } from './components/LobbyHud';
import { OnlineLobbyModal } from './components/OnlineLobbyModal';
import { PauseModal } from './components/PauseModal';
import { RankModal } from './components/RankBadge';
import { SettingsModal } from './components/SettingsPanel';
import { ShopModal } from './components/ShopModal';
import { TitleScreen } from './components/TitleScreen';
import {
  loadCloudPlayerProfile,
  saveCloudPlayerProfile,
  signInWithGooglePopup,
  signOutGoogleAccount,
  subscribeToAuthState,
} from './firebase';
import {
  type AuthUserSummary,
  type CloudPlayerSnapshot,
  formatFirebaseAuthError,
  type FormattedAuthError,
  loadAccountSnapshotCache,
  mergeCloudAndLocalSnapshot,
  sanitizeDisplayNameForGame,
  saveAccountSnapshotCache,
} from './game/account';
import { useControllerUiNavigation, useGamepadStatus } from './game/useControllerNavigation';
import {
  type BannedPlayerRecord,
  banPlayerInList,
  canRoleAdminBan,
  isOwnerEmail,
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
import {
  type AvatarConfig,
  loadAvatarConfig,
  loadUnlockedCosmetics,
  sanitizeAvatarWithOwnership,
  saveAvatarConfig,
  saveUnlockedCosmetics,
  unlockCosmeticWithCoins,
  unlockCosmeticWithGems,
} from './game/avatar';
import { BedWarsEngine3D } from './game/engine3d';
import { GAME_MODES, getNextMapChoice, MAP_THEMES, resolveMapTheme } from './game/map';
import {
  applyMatchToRankProfile,
  isRankedUnlocked,
  loadRankProfile,
  type RankMatchResult,
  type RankProfile,
  saveRankProfile,
} from './game/rank';
import {
  applyXpToSeasonProfile,
  computeMatchXpReward,
  getSeasonLevelProgress,
  loadSeasonProfile,
  type MatchXpBreakdown,
  saveSeasonProfile,
  type SeasonLevelProfile,
  type SeasonXpGrantResult,
  XP_SOURCE_BONUSES,
} from './game/levels';
import {
  applyServerRedeemedCode,
  claimDailyCrate,
  type CrateRollResult,
  createOwnerSecretCode,
  deleteOwnerSecretCode,
  loadOwnerSecretCodes,
  loadRewardsState,
  openCrateRoll,
  type PromoCodeDef,
  redeemPromoCode,
  type RewardsState,
  saveOwnerSecretCodes,
  saveRewardsState,
} from './game/rewards';
import { type GameSettings, loadSettings, saveSettings } from './game/settings';
import {
  computeMatchCoinReward,
  loadCoins,
  loadGems,
  saveCoins,
  saveGems,
  STANDARD_KIT,
} from './game/kits';
import { BedWarsNetClient, loadPlayerName, savePlayerName } from './game/net';
import type {
  LobbyPlayerState,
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
  MapChoice,
  MapThemeId,
  TeamId,
  TeamUpgradeId,
  TrapId,
} from './game/types';

export default function App() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<BedWarsEngine3D | null>(null);
  const netClientRef = useRef<BedWarsNetClient | null>(null);

  const [coins, setCoins] = useState<number>(() => loadCoins());
  const [gems, setGems] = useState<number>(() => loadGems());
  const [unlockedCosmetics, setUnlockedCosmetics] = useState<string[]>(() =>
    loadUnlockedCosmetics(),
  );
  const [selectedMode, setSelectedMode] = useState<GameMode>('solo');
  const [selectedMapChoice, setSelectedMapChoice] = useState<MapChoice>('random');
  const [onlineMode, setOnlineMode] = useState<GameMode>('solo');
  const [onlineMapChoice, setOnlineMapChoice] = useState<MapChoice>('random');
  const lastPlayedMapRef = useRef<MapThemeId | undefined>(undefined);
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
  const [accountOpen, setAccountOpen] = useState(false);
  const [onlineOpen, setOnlineOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [rankOpen, setRankOpen] = useState(false);
  const [adminOpen, setAdminOpen] = useState(false);
  const [authUser, setAuthUser] = useState<AuthUserSummary | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState<FormattedAuthError | null>(null);
  const [cloudSynced, setCloudSynced] = useState(false);
  const [kitSelectIntent, setKitSelectIntent] = useState<'play' | 'armory' | null>(null);
  const [vaultTab, setVaultTab] = useState<'crates' | 'codes' | null>(null);
  const [rewardsState, setRewardsState] = useState<RewardsState>(() => loadRewardsState());
  const [ownerCodes, setOwnerCodes] = useState<PromoCodeDef[]>(() => loadOwnerSecretCodes());
  const [lastCrateRoll, setLastCrateRoll] = useState<CrateRollResult | null>(null);
  const [codeFeedback, setCodeFeedback] = useState<{ ok: boolean; message: string } | null>(null);
  const [ownerPreviewRole, setOwnerPreviewRole] = useState<PrivilegeRole>(() => loadPrivilegeRole());
  const [bannedPlayers, setBannedPlayers] = useState<BannedPlayerRecord[]>(() => loadBannedPlayers());
  const [ownerRankedOverride, setOwnerRankedOverride] = useState<boolean>(() =>
    loadOwnerRankedOverride(),
  );
  const [avatar, setAvatar] = useState<AvatarConfig>(() =>
    sanitizeAvatarWithOwnership(loadAvatarConfig(), loadUnlockedCosmetics()),
  );
  const [playerName, setPlayerName] = useState<string>(() => loadPlayerName());
  const [settings, setSettings] = useState<GameSettings>(() => loadSettings());
  const [rankProfile, setRankProfile] = useState<RankProfile>(() => loadRankProfile());
  const [seasonProfile, setSeasonProfile] = useState<SeasonLevelProfile>(() =>
    loadSeasonProfile(),
  );
  const [isRanked, setIsRanked] = useState(false);
  const [activeMatchRanked, setActiveMatchRanked] = useState(false);
  const [hud, setHud] = useState<HudSnapshot | null>(null);
  const [lastReward, setLastReward] = useState<CoinRewardBreakdown | null>(null);
  const [lastRankResult, setLastRankResult] = useState<RankMatchResult | null>(null);
  const [lastXpResult, setLastXpResult] = useState<SeasonXpGrantResult | null>(null);
  const [lastXpBreakdown, setLastXpBreakdown] = useState<MatchXpBreakdown | null>(null);
  const [virtualKeyboard, setVirtualKeyboard] = useState<{
    target: HTMLInputElement;
    label: string;
    initialValue: string;
    maxLength: number;
    uppercase: boolean;
  } | null>(null);
  const rewardGrantedRef = useRef(false);
  const startupLoginPromptedRef = useRef(false);

  const [onlineConnected, setOnlineConnected] = useState(false);
  const [onlinePing, setOnlinePing] = useState(0);
  const [onlineRoom, setOnlineRoom] = useState<RoomStatePayload | null>(null);
  const [onlineChat, setOnlineChat] = useState<RoomChatMessage[]>([]);
  const [publicRooms, setPublicRooms] = useState<RoomSummary[]>([]);
  const [onlineError, setOnlineError] = useState<string | null>(null);
  const [lobbyPlayers, setLobbyPlayers] = useState<LobbyPlayerState[]>([]);
  const [lobbySelfId, setLobbySelfId] = useState<string | null>(null);

  const isOwner = isOwnerEmail(authUser?.email);
  const serverPromotedRole = useMemo(() => {
    if (!lobbySelfId) return undefined;
    return lobbyPlayers.find((lp) => lp.id === lobbySelfId)?.role;
  }, [lobbyPlayers, lobbySelfId]);

  const privilegeRole: PrivilegeRole = isOwner
    ? ownerPreviewRole
    : serverPromotedRole === 'admin' || serverPromotedRole === 'builder'
      ? serverPromotedRole
      : 'player';

  const selectedModeRef = useRef(selectedMode);
  selectedModeRef.current = selectedMode;
  const selectedMapChoiceRef = useRef(selectedMapChoice);
  selectedMapChoiceRef.current = selectedMapChoice;
  const avatarRef = useRef(avatar);
  avatarRef.current = avatar;
  const playerNameRef = useRef(playerName);
  playerNameRef.current = playerName;
  const isRankedRef = useRef(isRanked);
  isRankedRef.current = isRanked;
  const rankProfileRef = useRef(rankProfile);
  rankProfileRef.current = rankProfile;
  const seasonProfileRef = useRef(seasonProfile);
  seasonProfileRef.current = seasonProfile;
  const activeMatchRankedRef = useRef(activeMatchRanked);
  activeMatchRankedRef.current = activeMatchRanked;
  const isOwnerRef = useRef(isOwner);
  isOwnerRef.current = isOwner;
  const authUserRef = useRef(authUser);
  authUserRef.current = authUser;
  const privilegeRoleRef = useRef(privilegeRole);
  privilegeRoleRef.current = privilegeRole;
  const ownerCodesRef = useRef(ownerCodes);
  ownerCodesRef.current = ownerCodes;
  const onlineOpenRef = useRef(onlineOpen);
  onlineOpenRef.current = onlineOpen;
  const ownerPreviewRoleRef = useRef(ownerPreviewRole);
  ownerPreviewRoleRef.current = ownerPreviewRole;
  const ownerInitialSyncedRef = useRef(false);
  const ownerRankedOverrideRef = useRef(ownerRankedOverride);
  ownerRankedOverrideRef.current = ownerRankedOverride;
  const hasRankedAccess =
    isRankedUnlocked(rankProfile) || (isOwner && ownerRankedOverride);

  const showLobbyBanner = useCallback((title: string, subtitle: string, accent: string) => {
    window.clearTimeout(lobbyBannerTimerRef.current);
    setLobbyBanner({ title, subtitle, accent });
    lobbyBannerTimerRef.current = window.setTimeout(() => setLobbyBanner(null), 2800);
  }, []);

  const grantSeasonXp = useCallback(
    (xpAmount: number, options: { announceLevelUp?: boolean } = {}): SeasonXpGrantResult => {
      const result = applyXpToSeasonProfile(seasonProfileRef.current, xpAmount);
      const saved = saveSeasonProfile(result.profile);
      seasonProfileRef.current = saved;
      setSeasonProfile(saved);
      if (result.coinsAwarded > 0) {
        setCoins((prev) => {
          const next = prev + result.coinsAwarded;
          saveCoins(next);
          return next;
        });
      }
      if (result.gemsAwarded > 0) {
        setGems((prev) => {
          const next = prev + result.gemsAwarded;
          saveGems(next);
          return next;
        });
      }
      if (result.crateTicketsAwarded > 0) {
        setRewardsState((prev) => {
          const next = saveRewardsState({
            ...prev,
            crateTickets: prev.crateTickets + result.crateTicketsAwarded,
          });
          rewardsStateRef.current = next;
          return next;
        });
      }
      if (options.announceLevelUp && result.levelsGained > 0 && engineRef.current?.getHudSnapshot().phase === 'lobby') {
        showLobbyBanner(
          `LEVEL UP! LVL ${result.newProgress.level}`,
          `${result.newProgress.band.label} · +${result.coinsAwarded}c & +${result.gemsAwarded}g${
            result.crateTicketsAwarded > 0 ? ` & +${result.crateTicketsAwarded} Crate!` : ''
          }`,
          result.newProgress.band.accentHex,
        );
      }
      return result;
    },
    [showLobbyBanner],
  );
  const grantSeasonXpRef = useRef(grantSeasonXp);
  grantSeasonXpRef.current = grantSeasonXp;

  const ensureNetClient = useCallback(() => {
    if (!netClientRef.current) {
      const client = new BedWarsNetClient();
      client.setListeners({
        onConnectionChange: (c) => setOnlineConnected(c),
        onReconnected: () => {
          const auth = authUserRef.current;
          const owner = isOwnerEmail(auth?.email);
          client
            .identifyAuth({
              name: playerNameRef.current,
              email: auth?.email ?? null,
              uid: auth?.uid ?? null,
              role: owner ? ownerPreviewRoleRef.current : 'player',
            })
            .catch(() => {});
          if (engineRef.current?.getHudSnapshot().phase === 'lobby') {
            const pose = engineRef.current.getLocalLobbyPose() ?? {
              x: 17.5,
              y: 6,
              z: 26.5,
              yaw: 0,
              pitch: -0.04,
              sprinting: false,
              sneaking: false,
            };
            client
              .joinLobbyHub({
                name: playerNameRef.current,
                email: auth?.email ?? null,
                uid: auth?.uid ?? null,
                role: owner ? ownerPreviewRoleRef.current : 'player',
                kitName: 'Standard',
                avatar: avatarRef.current,
                pose,
              })
              .catch(() => {});
          }
          if (onlineOpenRef.current) {
            client.listRooms().catch(() => {});
          }
        },
        onPingUpdate: (ms) => setOnlinePing(ms),
        onLobbyState: (selfId, players) => {
          setLobbySelfId(selfId);
          setLobbyPlayers(players);
        },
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
        onStaffKicked: (reason) => {
          setAdminOpen(false);
          setOnlineOpen(false);
          setLobbyMenuOpen(false);
          showLobbyBanner('REMOVED FROM LOBBY', reason, '#ef4444');
        },
        onStaffBanList: (bans) => {
          const saved = saveBannedPlayers(bans);
          setBannedPlayers(saved);
          engineRef.current?.setBannedPlayers(saved);
        },
        onOwnerCodesList: (codes) => {
          if (!isOwnerRef.current) return;
          if (!ownerInitialSyncedRef.current) {
            ownerInitialSyncedRef.current = true;
            if (codes.length === 0 && ownerCodesRef.current.length > 0) {
              client.syncOwnerSecretCodes(ownerCodesRef.current).catch(() => {});
              return;
            }
          }
          setOwnerCodes(saveOwnerSecretCodes(codes));
        },
        onCodeRedeemResult: (res) => {
          setCodeFeedback({ ok: res.ok, message: res.message });
          if (!res.ok) {
            engineRef.current?.sound.playError();
            return;
          }
          if (res.coinsGranted > 0 || res.gemsGranted > 0 || res.cratesGranted > 0) {
            const { state: nextState, applied } = applyServerRedeemedCode(
              rewardsStateRef.current,
              res.code,
              res.cratesGranted,
            );
            if (applied) {
              const saved = saveRewardsState(nextState);
              rewardsStateRef.current = saved;
              setRewardsState(saved);
              if (res.coinsGranted > 0) {
                setCoins((prev) => {
                  const next = prev + res.coinsGranted;
                  saveCoins(next);
                  return next;
                });
              }
              if (res.gemsGranted > 0) {
                setGems((prev) => {
                  const next = prev + res.gemsGranted;
                  saveGems(next);
                  return next;
                });
              }
              grantSeasonXpRef.current(XP_SOURCE_BONUSES.promoCode, { announceLevelUp: true });
            }
          }
          engineRef.current?.sound.playPurchase();
        },
        onMatchMessage: (msg) => {
          if (msg.type === 'match:started') {
            setIntroOpen(false);
            setLobbyMenuOpen(false);
            setAccountOpen(false);
            setAvatarOpen(false);
            setOnlineOpen(false);
            setSettingsOpen(false);
            setRankOpen(false);
            setAdminOpen(false);
            setKitSelectIntent(null);
            setLastReward(null);
            setLastRankResult(null);
            setLastXpResult(null);
            setLastXpBreakdown(null);
            const rankedActive =
              isRankedRef.current &&
              (isRankedUnlocked(rankProfileRef.current) ||
                (isOwnerRef.current && ownerRankedOverrideRef.current));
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
  }, [showLobbyBanner]);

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
    engine.setPrivilegeRole(privilegeRoleRef.current);
    engineRef.current = engine;

    const params = new URLSearchParams(window.location.search);
    const modeParam = params.get('mode');
    const initialMode: GameMode =
      modeParam === '1v1' || modeParam === '2v2' || modeParam === '3v3' || modeParam === '4v4'
        ? modeParam
        : 'solo';
    const mapParam = params.get('map');
    const initialMapChoice: MapChoice =
      mapParam && mapParam in MAP_THEMES
        ? (mapParam as MapThemeId)
        : 'random';
    const initialVisualMap: MapThemeId =
      initialMapChoice === 'random' ? 'skyforge' : initialMapChoice;
    if (initialMode !== 'solo') {
      setSelectedMode(initialMode);
      setOnlineMode(initialMode);
    }
    setSelectedMapChoice(initialMapChoice);
    setOnlineMapChoice(initialMapChoice);
    const roomCodeParam = normalizeRoomCode(params.get('room') || '');
    if (params.get('autostart') === '1') {
      rewardGrantedRef.current = false;
      const chosenMap = resolveMapTheme(initialMapChoice);
      lastPlayedMapRef.current = chosenMap;
      engine.startMatch(STANDARD_KIT, initialMode, chosenMap);
    } else {
      if (initialMode !== 'solo' || initialVisualMap !== 'skyforge') {
        engine.initLobby(STANDARD_KIT, initialMode, initialVisualMap);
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
            email: authUserRef.current?.email ?? null,
            uid: authUserRef.current?.uid ?? null,
            kit: STANDARD_KIT,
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

  // Prompt players to sign in right when the game loads (with Continue as Guest option)
  useEffect(() => {
    if (introOpen || !authReady || startupLoginPromptedRef.current) return;
    startupLoginPromptedRef.current = true;
    const params = new URLSearchParams(window.location.search);
    const autostart = params.get('autostart') === '1';
    const roomCode = normalizeRoomCode(params.get('room') || '');
    if (!authUser && !autostart && roomCode.length < 4) {
      setAccountOpen(true);
    }
  }, [introOpen, authReady, authUser]);

  // Sync effective privilege role into 3D engine (strictly 'player' unless Owner or promoted)
  useEffect(() => {
    engineRef.current?.setPrivilegeRole(privilegeRole);
  }, [privilegeRole]);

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
      if (reward.gemsEarned > 0) {
        setGems((prev) => {
          const next = prev + reward.gemsEarned;
          saveGems(next);
          return next;
        });
      }
      const wasRanked =
        activeMatchRankedRef.current &&
        (isRankedUnlocked(rankProfileRef.current) ||
          (isOwnerRef.current && ownerRankedOverrideRef.current));
      setRankProfile((prev) => {
        const { profile, result } = applyMatchToRankProfile(prev, hud.stats, hud.outcome, {
          ranked: wasRanked,
        });
        setLastRankResult(wasRanked ? result : null);
        return saveRankProfile(profile);
      });
      const xpBreakdown = computeMatchXpReward(hud.stats, hud.outcome, { ranked: wasRanked });
      setLastXpBreakdown(xpBreakdown);
      const xpRes = grantSeasonXpRef.current(xpBreakdown.totalXp);
      setLastXpResult(xpRes);
    }
  }, [hud?.phase, hud?.stats, hud?.outcome]);

  useEffect(() => {
    engineRef.current?.setModalCoverOpen(
      introOpen ||
        accountOpen ||
        avatarOpen ||
        onlineOpen ||
        settingsOpen ||
        rankOpen ||
        adminOpen ||
        kitSelectIntent !== null ||
        vaultTab !== null ||
        virtualKeyboard !== null,
    );
  }, [introOpen, accountOpen, avatarOpen, onlineOpen, settingsOpen, rankOpen, adminOpen, kitSelectIntent, vaultTab, virtualKeyboard]);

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
    accountOpen ||
    avatarOpen ||
    onlineOpen ||
    settingsOpen ||
    rankOpen ||
    adminOpen ||
    kitSelectIntent !== null ||
    vaultTab !== null ||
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

  const coinsRef = useRef(coins);
  coinsRef.current = coins;
  const gemsRef = useRef(gems);
  gemsRef.current = gems;
  const unlockedCosmeticsRef = useRef(unlockedCosmetics);
  unlockedCosmeticsRef.current = unlockedCosmetics;
  const rewardsStateRef = useRef(rewardsState);
  rewardsStateRef.current = rewardsState;
  const lastSyncedUidRef = useRef<string | null>(null);

  const buildCurrentSnapshot = useCallback(
    (): CloudPlayerSnapshot => ({
      playerName: playerNameRef.current,
      coins: coinsRef.current,
      gems: gemsRef.current,
      unlockedCosmetics: unlockedCosmeticsRef.current,
      rankProfile: rankProfileRef.current,
      seasonProfile: seasonProfileRef.current,
      rewardsState: rewardsStateRef.current,
      avatar: avatarRef.current,
      updatedAt: Date.now(),
    }),
    [],
  );

  // Listen for Firebase Auth state & restore/sync Google account progress
  useEffect(() => {
    let active = true;
    const unsubscribe = subscribeToAuthState((user) => {
      if (!active) return;
      setAuthReady(true);
      setAuthUser(user);
      if (!user) {
        lastSyncedUidRef.current = null;
        setCloudSynced(false);
        return;
      }
      if (!isOwnerEmail(user.email)) {
        savePrivilegeRole('player');
      }
      if (lastSyncedUidRef.current === user.uid) return;
      lastSyncedUidRef.current = user.uid;

      const googleGameName = sanitizeDisplayNameForGame(user.displayName, user.email);
      const localSnap = buildCurrentSnapshot();
      if (localSnap.playerName === 'SkyPlayer' || !localSnap.playerName.trim()) {
        localSnap.playerName = googleGameName;
      }
      const cached = loadAccountSnapshotCache(user.uid);
      const localWithCache = cached ? mergeCloudAndLocalSnapshot(localSnap, cached) : localSnap;

      const applySnapshot = (snap: CloudPlayerSnapshot) => {
        if (!active) return;
        setPlayerName(snap.playerName);
        savePlayerName(snap.playerName);
        setCoins(snap.coins);
        saveCoins(snap.coins);
        setGems(snap.gems);
        saveGems(snap.gems);
        const cleanCosmetics = saveUnlockedCosmetics(snap.unlockedCosmetics);
        setUnlockedCosmetics(cleanCosmetics);
        setRankProfile(saveRankProfile(snap.rankProfile));
        if (snap.seasonProfile) {
          const savedSeason = saveSeasonProfile(snap.seasonProfile);
          seasonProfileRef.current = savedSeason;
          setSeasonProfile(savedSeason);
        }
        setRewardsState(saveRewardsState(snap.rewardsState));
        const safeAvatar = sanitizeAvatarWithOwnership(snap.avatar, cleanCosmetics);
        setAvatar(safeAvatar);
        saveAvatarConfig(safeAvatar);
        engineRef.current?.setPlayerAvatar(safeAvatar);
        saveAccountSnapshotCache(user.uid, snap);
      };

      applySnapshot(localWithCache);

      loadCloudPlayerProfile(user.uid)
        .then((remote) => {
          if (!active) return;
          if (remote) {
            const merged = mergeCloudAndLocalSnapshot(localWithCache, remote);
            applySnapshot(merged);
            saveCloudPlayerProfile(user.uid, merged).then((ok) => {
              if (active) setCloudSynced(ok);
            });
          } else {
            saveCloudPlayerProfile(user.uid, localWithCache).then((ok) => {
              if (active) setCloudSynced(ok);
            });
          }
        })
        .catch(() => {
          if (active) setCloudSynced(false);
        });
    });

    return () => {
      active = false;
      unsubscribe();
    };
  }, [buildCurrentSnapshot]);

  // Debounced sync of signed-in player progression to Firebase + local account cache
  useEffect(() => {
    if (!authUser) return;
    const snap: CloudPlayerSnapshot = {
      playerName,
      coins,
      gems,
      unlockedCosmetics,
      rankProfile,
      seasonProfile,
      rewardsState,
      avatar,
      updatedAt: Date.now(),
    };
    saveAccountSnapshotCache(authUser.uid, snap);
    const timer = window.setTimeout(() => {
      saveCloudPlayerProfile(authUser.uid, snap)
        .then((ok) => {
          if (ok) setCloudSynced(true);
        })
        .catch(() => {});
    }, 1400);
    return () => window.clearTimeout(timer);
  }, [
    authUser,
    playerName,
    coins,
    gems,
    unlockedCosmetics,
    rankProfile,
    seasonProfile,
    rewardsState,
    avatar,
  ]);

  const handleGoogleSignIn = useCallback(async () => {
    setAuthError(null);
    setAuthBusy(true);
    try {
      const user = await signInWithGooglePopup();
      engineRef.current?.sound.playPurchase();
      if (engineRef.current?.getHudSnapshot().phase === 'lobby') {
        showLobbyBanner(
          `WELCOME, ${sanitizeDisplayNameForGame(user.displayName, user.email).toUpperCase()}`,
          'Signed in with Google — profile progress synced.',
          '#34d399',
        );
      }
    } catch (err) {
      const formatted = formatFirebaseAuthError(err, window.location.hostname);
      setAuthError(formatted);
      if (
        formatted.code !== 'auth/popup-closed-by-user' &&
        formatted.code !== 'auth/cancelled-popup-request'
      ) {
        engineRef.current?.sound.playError();
      }
    } finally {
      setAuthBusy(false);
    }
  }, [showLobbyBanner]);

  const handleGoogleSignOut = useCallback(async () => {
    setAuthError(null);
    setAuthBusy(true);
    try {
      if (authUser) {
        const snap = buildCurrentSnapshot();
        saveAccountSnapshotCache(authUser.uid, snap);
        await saveCloudPlayerProfile(authUser.uid, snap).catch(() => false);
      }
      await signOutGoogleAccount();
      setCloudSynced(false);
      engineRef.current?.sound.playHotbarClick();
      if (engineRef.current?.getHudSnapshot().phase === 'lobby') {
        showLobbyBanner('SIGNED OUT', 'Returned to guest profile on this device.', '#94a3b8');
      }
    } catch (err) {
      setAuthError(formatFirebaseAuthError(err, window.location.hostname));
      engineRef.current?.sound.playError();
    } finally {
      setAuthBusy(false);
    }
  }, [authUser, buildCurrentSnapshot, showLobbyBanner]);

  const handleSelectMode = (mode: GameMode, keepMapOnSame = false) => {
    const nextChoice: MapChoice =
      mode === selectedMode && !keepMapOnSame
        ? getNextMapChoice(selectedMapChoice)
        : selectedMapChoice;
    setSelectedMode(mode);
    setSelectedMapChoice(nextChoice);
    setOnlineMode(mode);
    setOnlineMapChoice(nextChoice);
    engineRef.current?.sound.playHotbarClick();
    const lobbyVisualMap: MapThemeId = nextChoice === 'random' ? 'skyforge' : nextChoice;
    const curPhase = engineRef.current?.getHudSnapshot().phase;
    if (curPhase === 'lobby') {
      engineRef.current?.setLobbySelection(mode, lobbyVisualMap);
    } else if (curPhase === 'title') {
      engineRef.current?.initArena(STANDARD_KIT, mode, resolveMapTheme(nextChoice));
    }
    return nextChoice;
  };

  const handleCycleMapTheme = () => {
    const nextChoice = getNextMapChoice(selectedMapChoice);
    setSelectedMapChoice(nextChoice);
    setOnlineMapChoice(nextChoice);
    engineRef.current?.sound.playHotbarClick();
    const lobbyVisualMap: MapThemeId = nextChoice === 'random' ? 'skyforge' : nextChoice;
    const curPhase = engineRef.current?.getHudSnapshot().phase;
    if (curPhase === 'lobby') {
      engineRef.current?.setLobbySelection(selectedMode, lobbyVisualMap);
    } else if (curPhase === 'title') {
      engineRef.current?.initArena(STANDARD_KIT, selectedMode, resolveMapTheme(nextChoice));
    }
    return nextChoice;
  };

  const handleSelectRanked = useCallback(
    (nextRanked: boolean) => {
      const unlocked =
        isRankedUnlocked(rankProfileRef.current) ||
        (isOwnerRef.current && ownerRankedOverrideRef.current);
      if (nextRanked && !unlocked) {
        engineRef.current?.sound.playError();
        setIsRanked(false);
        if (engineRef.current?.getHudSnapshot().phase === 'lobby') {
          showLobbyBanner(
            'RANKED LOCKED',
            'Win 10 Casual matches (or enable Owner Ranked Override in Staff [F4]) to unlock Ranked.',
            '#38bdf8',
          );
        }
        return;
      }
      setIsRanked(nextRanked);
      engineRef.current?.sound.playHotbarClick();
    },
    [showLobbyBanner],
  );

  const handleChangePrivilegeRole = useCallback(
    (nextRole: PrivilegeRole) => {
      if (!isOwnerRef.current) return;
      const saved = savePrivilegeRole(nextRole);
      setOwnerPreviewRole(saved);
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

  const handlePromotePlayer = useCallback(
    (targetId: string, nextRole: 'admin' | 'builder' | 'player') => {
      if (!isOwnerRef.current) return;
      netClientRef.current?.setPlayerRole(targetId, nextRole);
      engineRef.current?.sound.playPurchase();
    },
    [],
  );

  const handleKickLobbyPlayer = useCallback((targetId: string) => {
    if (!isOwnerRef.current && !canRoleAdminBan(privilegeRoleRef.current)) return;
    netClientRef.current?.kickLobbyPlayer(targetId);
    engineRef.current?.sound.playBedBreak();
  }, []);

  const handleBanLobbyPlayer = useCallback(
    (lp: LobbyPlayerState, reason: string) => {
      if (!isOwnerRef.current && !canRoleAdminBan(privilegeRoleRef.current)) return;
      if (isOwnerEmail(lp.email)) return;
      const actorRoleLabel = isOwnerRef.current
        ? 'Owner'
        : PRIVILEGE_ROLES[privilegeRoleRef.current].label;
      setBannedPlayers((prev) => {
        const next = saveBannedPlayers(
          banPlayerInList(prev, lp.name, reason, actorRoleLabel, Date.now(), lp.email ?? null),
        );
        engineRef.current?.setBannedPlayers(next);
        return next;
      });
      if (netClientRef.current?.isConnected()) {
        netClientRef.current.banLobbyPlayer({
          targetId: lp.id,
          name: lp.name,
          email: lp.email ?? null,
          reason,
        });
      }
      engineRef.current?.sound.playBedBreak();
      if (engineRef.current?.getHudSnapshot().phase === 'lobby') {
        showLobbyBanner(`BANNED: ${lp.name}`, reason, '#ef4444');
      }
    },
    [showLobbyBanner],
  );

  const handleBanPlayer = useCallback(
    (name: string, reason: string) => {
      if (!isOwnerRef.current && !canRoleAdminBan(privilegeRoleRef.current)) return;
      const actorRoleLabel = isOwnerRef.current
        ? 'Owner'
        : PRIVILEGE_ROLES[privilegeRoleRef.current].label;
      setBannedPlayers((prev) => {
        const next = saveBannedPlayers(banPlayerInList(prev, name, reason, actorRoleLabel));
        engineRef.current?.setBannedPlayers(next);
        return next;
      });
      if (netClientRef.current?.isConnected()) {
        netClientRef.current.banLobbyPlayer({ name, reason });
      }
      engineRef.current?.sound.playBedBreak();
      if (engineRef.current?.getHudSnapshot().phase === 'lobby') {
        showLobbyBanner(`BANNED: ${name.trim()}`, reason, '#ef4444');
      }
    },
    [showLobbyBanner],
  );

  const handleUnbanPlayer = useCallback((name: string) => {
    if (!isOwnerRef.current && !canRoleAdminBan(privilegeRoleRef.current)) return;
    setBannedPlayers((prev) => {
      const next = saveBannedPlayers(unbanPlayerInList(prev, name));
      engineRef.current?.setBannedPlayers(next);
      return next;
    });
    if (netClientRef.current?.isConnected()) {
      netClientRef.current.unbanLobbyPlayer(name);
    }
    engineRef.current?.sound.playHotbarClick();
  }, []);

  const handleToggleOwnerRankedOverride = useCallback(() => {
    if (!isOwnerRef.current) return;
    setOwnerRankedOverride((prev) => saveOwnerRankedOverride(!prev));
    engineRef.current?.sound.playPurchase();
  }, []);

  const handleGrantOwnerCoins = useCallback(() => {
    if (!isOwnerRef.current) return;
    setCoins((prev) => {
      const next = prev + 500;
      saveCoins(next);
      return next;
    });
    engineRef.current?.sound.playPurchase();
  }, []);

  const handleGrantOwnerGems = useCallback(() => {
    if (!isOwnerRef.current) return;
    setGems((prev) => {
      const next = prev + 100;
      saveGems(next);
      return next;
    });
    engineRef.current?.sound.playPurchase();
  }, []);

  const handleUnlockCosmeticWithCoins = (cosmeticId: string) => {
    const res = unlockCosmeticWithCoins(cosmeticId, coins, unlockedCosmetics);
    if (!res.ok) {
      engineRef.current?.sound.playError();
      return { ok: false, reason: res.reason };
    }
    setCoins(res.coins);
    saveCoins(res.coins);
    setUnlockedCosmetics(saveUnlockedCosmetics(res.unlockedIds));
    engineRef.current?.sound.playPurchase();
    return { ok: true };
  };

  const handleUnlockCosmeticWithGems = (cosmeticId: string) => {
    const res = unlockCosmeticWithGems(cosmeticId, gems, unlockedCosmetics);
    if (!res.ok) {
      engineRef.current?.sound.playError();
      return { ok: false, reason: res.reason };
    }
    setGems(res.gems);
    saveGems(res.gems);
    setUnlockedCosmetics(saveUnlockedCosmetics(res.unlockedIds));
    engineRef.current?.sound.playPurchase();
    return { ok: true };
  };

  const handleCreateOwnerCode = (
    rawCode: string,
    coinsAmount: number,
    gemsAmount: number,
    cratesAmount: number,
  ) => {
    if (!isOwnerRef.current) return;
    const client = ensureNetClient();
    if (client.isConnected()) {
      client
        .createSecretCode({
          code: rawCode,
          coins: coinsAmount,
          gems: gemsAmount,
          crates: cratesAmount,
        })
        .catch(() => {
          setCodeFeedback({ ok: false, message: 'Could not sync secret code to server.' });
        });
      return;
    }
    const res = createOwnerSecretCode(
      ownerCodes,
      rawCode,
      coinsAmount,
      gemsAmount,
      cratesAmount,
    );
    setCodeFeedback({ ok: res.ok, message: res.message });
    if (!res.ok) {
      engineRef.current?.sound.playError();
      return;
    }
    setOwnerCodes(res.codes);
    engineRef.current?.sound.playPurchase();
  };

  const handleDeleteOwnerCode = (code: string) => {
    if (!isOwnerRef.current) return;
    const client = ensureNetClient();
    if (client.isConnected()) {
      client.deleteSecretCode(code).catch(() => {});
    }
    setOwnerCodes((prev) => deleteOwnerSecretCode(prev, code));
    engineRef.current?.sound.playHotbarClick();
  };

  const handleRedeemCode = (rawCode: string) => {
    const client = ensureNetClient();
    const redeemLocalFallback = () => {
      const res = redeemPromoCode(
        rewardsStateRef.current,
        rawCode,
        isOwnerRef.current ? ownerCodesRef.current : [],
      );
      setCodeFeedback({ ok: res.ok, message: res.message });
      if (!res.ok) {
        engineRef.current?.sound.playError();
        return;
      }
      const nextRewards = saveRewardsState(res.state);
      rewardsStateRef.current = nextRewards;
      setRewardsState(nextRewards);
      if (res.coinsGranted > 0) {
        setCoins((prev) => {
          const next = prev + res.coinsGranted;
          saveCoins(next);
          return next;
        });
      }
      if (res.gemsGranted > 0) {
        setGems((prev) => {
          const next = prev + res.gemsGranted;
          saveGems(next);
          return next;
        });
      }
      grantSeasonXp(XP_SOURCE_BONUSES.promoCode, { announceLevelUp: true });
      engineRef.current?.sound.playPurchase();
    };

    if (client.isConnected()) {
      client
        .redeemSecretCode(rawCode, rewardsStateRef.current.redeemedCodes)
        .catch(() => redeemLocalFallback());
      return;
    }
    client
      .connect()
      .then(() => client.redeemSecretCode(rawCode, rewardsStateRef.current.redeemedCodes))
      .catch(() => redeemLocalFallback());
  };

  const handleClaimDailyCrate = () => {
    const res = claimDailyCrate(rewardsState);
    if (!res.ok) {
      engineRef.current?.sound.playError();
      return;
    }
    setRewardsState(saveRewardsState(res.state));
    setCoins((prev) => {
      const next = prev + res.coinsGranted;
      saveCoins(next);
      return next;
    });
    if (res.gemsGranted > 0) {
      setGems((prev) => {
        const next = prev + res.gemsGranted;
        saveGems(next);
        return next;
      });
    }
    grantSeasonXp(XP_SOURCE_BONUSES.dailyChest, { announceLevelUp: true });
    engineRef.current?.sound.playPurchase();
  };

  const handleOpenCrate = (tier: 'lucky' | 'mythic', payWith: 'coins' | 'gems' = 'coins') => {
    const res = openCrateRoll(
      tier,
      coins,
      unlockedCosmetics,
      rewardsState,
      undefined,
      Math.random,
      { gems, payWith },
    );
    if (!res.ok) {
      engineRef.current?.sound.playError();
      return;
    }
    setLastCrateRoll(res);
    setRewardsState(saveRewardsState(res.nextState));
    setCoins(res.nextCoins);
    saveCoins(res.nextCoins);
    setGems(res.nextGems);
    saveGems(res.nextGems);
    if (res.unlockedCosmetic) {
      setUnlockedCosmetics(saveUnlockedCosmetics(res.nextUnlockedIds));
    }
    grantSeasonXp(
      tier === 'mythic' ? XP_SOURCE_BONUSES.mythicCrate : XP_SOURCE_BONUSES.luckyCrate,
      { announceLevelUp: true },
    );
    engineRef.current?.sound.playPurchase();
  };

  const handleSaveAvatar = (nextAvatar: AvatarConfig) => {
    const safeAvatar = sanitizeAvatarWithOwnership(nextAvatar, unlockedCosmetics);
    setAvatar(safeAvatar);
    saveAvatarConfig(safeAvatar);
    engineRef.current?.setPlayerAvatar(safeAvatar);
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
    const mapToUse = onlineMapChoice;
    if (modeOverride) {
      setOnlineMode(modeOverride);
    }
    const client = ensureNetClient();
    client
      .createRoom({
        name: playerName,
        email: authUser?.email ?? null,
        uid: authUser?.uid ?? null,
        visibility,
        mode: modeToUse,
        mapTheme: mapToUse,
        fillWithBots: modeToUse === '1v1' ? false : fillWithBots,
        kit: STANDARD_KIT,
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
        email: authUser?.email ?? null,
        uid: authUser?.uid ?? null,
        kit: STANDARD_KIT,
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
        email: authUser?.email ?? null,
        uid: authUser?.uid ?? null,
        mode: onlineMode,
        mapTheme: onlineMapChoice,
        kit: STANDARD_KIT,
        avatar,
      })
      .catch(() => setOnlineError('Quick match failed.'));
  };

  const handleStartMatch = useCallback(() => {
    const eng = engineRef.current;
    if (!eng) return;
    const rankedActive = isRanked && hasRankedAccess;
    activeMatchRankedRef.current = rankedActive;
    setActiveMatchRanked(rankedActive);
    setIntroOpen(false);
    setLobbyMenuOpen(false);
    setAccountOpen(false);
    setAvatarOpen(false);
    setOnlineOpen(false);
    setSettingsOpen(false);
    setRankOpen(false);
    setAdminOpen(false);
    setKitSelectIntent(null);
    setVaultTab(null);
    setLastReward(null);
    setLastRankResult(null);
    setLastXpResult(null);
    setLastXpBreakdown(null);
    rewardGrantedRef.current = false;
    netClientRef.current?.leaveLobbyHub();
    eng.setPlayerAvatar(avatar);
    const chosenMap = resolveMapTheme(
      selectedMapChoiceRef.current,
      Math.random,
      lastPlayedMapRef.current,
    );
    lastPlayedMapRef.current = chosenMap;
    eng.startMatch(STANDARD_KIT, selectedMode, chosenMap);
  }, [selectedMode, avatar, isRanked, hasRankedAccess]);

  const handleOpenPlayKitSelect = useCallback(() => {
    engineRef.current?.sound.playUiClick();
    setLobbyMenuOpen(false);
    setKitSelectIntent('play');
  }, []);

  const handleLobbyInteract = useCallback(
    (action: LobbyInteractKind) => {
      switch (action.kind) {
        case 'mode': {
          const mapChoice = handleSelectMode(action.mode, action.mode !== selectedModeRef.current);
          const spec = GAME_MODES[action.mode];
          const mapDisp =
            mapChoice === 'random'
              ? { name: 'Random Arena', accentHex: '#38bdf8' }
              : MAP_THEMES[mapChoice];
          showLobbyBanner(
            `${spec.shortLabel.toUpperCase()} SELECTED`,
            `${spec.description} · ${mapDisp.name} — Click PLAY or step into North Portal!`,
            mapDisp.accentHex,
          );
          break;
        }
        case 'map_cycle': {
          const nextChoice = handleCycleMapTheme();
          const mapDisp =
            nextChoice === 'random'
              ? { name: 'Random (All 8)', accentHex: '#38bdf8' }
              : MAP_THEMES[nextChoice];
          showLobbyBanner(
            `MAP: ${mapDisp.name.toUpperCase()}`,
            nextChoice === 'random'
              ? 'Each match picks a surprise map! Click PLAY to drop in.'
              : 'Arena biome pinned — click PLAY to drop in!',
            mapDisp.accentHex,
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
          if (isOwnerRef.current || canRoleAdminBan(privilegeRoleRef.current)) {
            setAdminOpen(true);
          }
          break;
        }
        case 'crates': {
          setLastCrateRoll(null);
          setVaultTab('crates');
          break;
        }
        case 'codes': {
          setCodeFeedback(null);
          setVaultTab('codes');
          break;
        }
        case 'portal': {
          handleOpenPlayKitSelect();
          break;
        }
      }
    },
    [handleOpenPlayKitSelect, handleOpenOnline, showLobbyBanner],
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
    setKitSelectIntent(null);
    const lobbyVisualMap: MapThemeId =
      selectedMapChoiceRef.current === 'random' ? 'skyforge' : selectedMapChoiceRef.current;
    eng.initLobby(STANDARD_KIT, selectedModeRef.current, lobbyVisualMap);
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

  // Keep authenticated identity (and Owner secret vault sync) active across devices in every phase
  useEffect(() => {
    const client = ensureNetClient();
    client
      .identifyAuth({
        name: playerName,
        email: authUser?.email ?? null,
        uid: authUser?.uid ?? null,
        role: isOwner ? ownerPreviewRole : 'player',
      })
      .catch(() => {});
  }, [playerName, authUser?.email, authUser?.uid, isOwner, ownerPreviewRole, ensureNetClient]);

  // Stream local pose & sync remote players across devices in the 3D Castle Lobby
  useEffect(() => {
    if (phase !== 'lobby') {
      netClientRef.current?.leaveLobbyHub();
      return;
    }
    let cancelled = false;
    const client = ensureNetClient();
    const joinHub = () => {
      if (cancelled) return;
      const pose = engineRef.current?.getLocalLobbyPose() ?? {
        x: 17.5,
        y: 6,
        z: 26.5,
        yaw: 0,
        pitch: -0.04,
        sprinting: false,
        sneaking: false,
      };
      client
        .joinLobbyHub({
          name: playerName,
          email: authUser?.email ?? null,
          uid: authUser?.uid ?? null,
          role: isOwner ? ownerPreviewRole : 'player',
          level: getSeasonLevelProgress(seasonProfile.xp).level,
          kitName: 'Standard',
          avatar,
          pose,
        })
        .catch(() => {});
    };

    joinHub();
    const poseTimer = window.setInterval(() => {
      if (!client.isConnected()) return;
      const pose = engineRef.current?.getLocalLobbyPose();
      if (pose) {
        client.sendLobbyPose(pose);
      }
    }, 90);

    return () => {
      cancelled = true;
      window.clearInterval(poseTimer);
    };
  }, [
    phase,
    playerName,
    authUser?.email,
    authUser?.uid,
    isOwner,
    ownerPreviewRole,
    seasonProfile.xp,
    avatar,
    onlineConnected,
    ensureNetClient,
  ]);

  useEffect(() => {
    if (phase === 'lobby') {
      engineRef.current?.syncLobbyRemotePlayers(lobbySelfId, lobbyPlayers);
    }
  }, [phase, lobbySelfId, lobbyPlayers]);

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
          coins={coins}
          gems={gems}
          avatar={avatar}
          authUser={authUser}
          isOwner={isOwner}
          settings={settings}
          rankProfile={rankProfile}
          seasonProfile={seasonProfile}
          privilegeRole={privilegeRole}
          crateTickets={rewardsState.crateTickets}
          lobbyPlayers={lobbyPlayers}
          lobbyConnected={onlineConnected}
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
          onOpenAccountModal={() => {
            engineRef.current?.sound.playUiClick();
            setAuthError(null);
            setAccountOpen(true);
          }}
          onOpenCrates={() => {
            engineRef.current?.sound.playUiClick();
            setLastCrateRoll(null);
            setVaultTab('crates');
          }}
          onOpenCodes={() => {
            engineRef.current?.sound.playUiClick();
            setCodeFeedback(null);
            setVaultTab('codes');
          }}
          onChangeRole={handleChangePrivilegeRole}
          onSelectSlot={(idx) => engineRef.current?.selectHotbarSlot(idx)}
          onToggleFly={() => engineRef.current?.setLobbyFlyMode(!hud.lobbyFlyMode)}
          onPlayClick={handleOpenPlayKitSelect}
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
          selectedMode={selectedMode}
          selectedMapChoice={selectedMapChoice}
          coins={coins}
          gems={gems}
          avatar={avatar}
          settings={settings}
          rankProfile={rankProfile}
          isRanked={isRanked && hasRankedAccess}
          controllerStatus={controllerStatus}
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

      {accountOpen && (
        <AccountModal
          user={authUser}
          authReady={authReady}
          authBusy={authBusy}
          authError={authError}
          cloudSynced={cloudSynced}
          playerName={playerName}
          avatar={avatar}
          coins={coins}
          gems={gems}
          wins={rankProfile.wins}
          onChangePlayerName={handleChangePlayerName}
          onGoogleSignIn={handleGoogleSignIn}
          onSignOut={handleGoogleSignOut}
          onClearError={() => setAuthError(null)}
          onClose={() => setAccountOpen(false)}
        />
      )}

      {avatarOpen && (
        <AvatarModal
          initialAvatar={avatar}
          coins={coins}
          gems={gems}
          unlockedCosmetics={unlockedCosmetics}
          onUnlockWithCoins={handleUnlockCosmeticWithCoins}
          onUnlockWithGems={handleUnlockCosmeticWithGems}
          onClose={() => setAvatarOpen(false)}
          onSave={handleSaveAvatar}
        />
      )}

      {onlineOpen && (
        <OnlineLobbyModal
          playerName={playerName}
          onChangePlayerName={handleChangePlayerName}
          authUser={authUser}
          onOpenAccountModal={() => {
            engineRef.current?.sound.playUiClick();
            setAuthError(null);
            setAccountOpen(true);
          }}
          selectedMode={onlineMode}
          selectedMapChoice={onlineMapChoice}
          rankProfile={rankProfile}
          isRanked={isRanked && hasRankedAccess}
          onSelectMode={(m: GameMode) => {
            const nextChoice =
              m === onlineMode
                ? getNextMapChoice(onlineMapChoice)
                : onlineMapChoice;
            setOnlineMode(m);
            setOnlineMapChoice(nextChoice);
          }}
          onSelectMapTheme={(choice: MapChoice) => setOnlineMapChoice(choice)}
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
          onSetMode={(mode: GameMode) => netClientRef.current?.setMode(mode, onlineRoom?.mapTheme ?? onlineMapChoice)}
          onSetMapTheme={(choice: MapChoice) => netClientRef.current?.setMapTheme(choice)}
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
          canOpenAdmin={isOwner || canRoleAdminBan(privilegeRole)}
          onResume={() => engineRef.current?.setPhase('playing')}
          onOpenAdmin={() => setAdminOpen(true)}
          onOpenSettings={() => setSettingsOpen(true)}
          onRestart={() => {
            rewardGrantedRef.current = false;
            setLastReward(null);
            setLastRankResult(null);
            setLastXpResult(null);
            setLastXpBreakdown(null);
            const rankedActive = isRanked && hasRankedAccess;
            activeMatchRankedRef.current = rankedActive;
            setActiveMatchRanked(rankedActive);
            const chosenMap = resolveMapTheme(
              selectedMapChoiceRef.current,
              Math.random,
              lastPlayedMapRef.current,
            );
            lastPlayedMapRef.current = chosenMap;
            engineRef.current?.startMatch(
              STANDARD_KIT,
              selectedModeRef.current,
              chosenMap,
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
          seasonProfile={seasonProfile}
          playerName={playerName}
          onClose={() => setRankOpen(false)}
        />
      )}

      {vaultTab && (
        <CratesCodesModal
          initialTab={vaultTab}
          coins={coins}
          gems={gems}
          isOwner={isOwner}
          onlineConnected={onlineConnected}
          ownerCodes={ownerCodes}
          rewards={rewardsState}
          lastRoll={lastCrateRoll}
          codeFeedback={codeFeedback}
          onClaimDaily={handleClaimDailyCrate}
          onOpenCrate={handleOpenCrate}
          onRedeemCode={handleRedeemCode}
          onCreateOwnerCode={handleCreateOwnerCode}
          onDeleteOwnerCode={handleDeleteOwnerCode}
          onClose={() => setVaultTab(null)}
        />
      )}

      {adminOpen && hud && (
        <AdminPanelModal
          hud={hud}
          role={privilegeRole}
          isOwner={isOwner}
          lobbyPlayers={lobbyPlayers}
          lobbySelfId={lobbySelfId}
          bannedPlayers={bannedPlayers}
          ownerRankedOverride={ownerRankedOverride}
          onChangeRole={handleChangePrivilegeRole}
          onPromotePlayer={handlePromotePlayer}
          onKickLobbyPlayer={handleKickLobbyPlayer}
          onBanLobbyPlayer={handleBanLobbyPlayer}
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
          onGrantOwnerGems={handleGrantOwnerGems}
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

      {kitSelectIntent && (
        <KitSelectModal
          coins={coins}
          gems={gems}
          selectedMode={selectedMode}
          selectedMapChoice={selectedMapChoice}
          rankProfile={rankProfile}
          isRanked={isRanked && hasRankedAccess}
          hasRankedAccess={hasRankedAccess}
          onSelectMode={(mode) => {
            engineRef.current?.sound.playUiClick();
            handleSelectMode(mode, mode !== selectedMode);
          }}
          onCycleMapTheme={() => {
            engineRef.current?.sound.playUiClick();
            handleCycleMapTheme();
          }}
          onSelectRanked={handleSelectRanked}
          onOpenCosmetics={() => {
            setKitSelectIntent(null);
            setAvatarOpen(true);
          }}
          onConfirmPlay={handleStartMatch}
          onClose={() => setKitSelectIntent(null)}
        />
      )}

      {phase === 'gameover' && hud && (
        <GameOverModal
          hud={hud}
          coins={coins}
          gems={gems}
          reward={lastReward}
          xpResult={lastXpResult}
          xpBreakdown={lastXpBreakdown}
          seasonProfile={seasonProfile}
          rankResult={lastRankResult}
          rankProfile={rankProfile}
          isRanked={activeMatchRanked}
          onPlayAgain={() => {
            rewardGrantedRef.current = false;
            setLastReward(null);
            setLastRankResult(null);
            setLastXpResult(null);
            setLastXpBreakdown(null);
            if (isOnlineMatch) {
              handleReturnTitle(true);
            } else {
              handleReturnTitle(false);
              setKitSelectIntent('play');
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
