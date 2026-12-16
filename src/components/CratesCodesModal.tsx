import React, { useEffect, useState } from 'react';
import {
  canClaimDailyCrate,
  type CrateRollResult,
  getAllSecretCodes,
  getDailyCrateRemainingMs,
  LUCKY_CRATE_COST,
  LUCKY_CRATE_GEM_COST,
  MYTHIC_CRATE_COST,
  MYTHIC_CRATE_GEM_COST,
  type PromoCodeDef,
  type RewardsState,
} from '../game/rewards';

interface Props {
  initialTab: 'crates' | 'codes';
  coins: number;
  gems: number;
  isOwner: boolean;
  onlineConnected: boolean;
  ownerCodes: PromoCodeDef[];
  rewards: RewardsState;
  lastRoll: CrateRollResult | null;
  codeFeedback: { ok: boolean; message: string } | null;
  onClaimDaily: () => void;
  onOpenCrate: (tier: 'lucky' | 'mythic', payWith: 'coins' | 'gems') => void;
  onRedeemCode: (code: string) => void;
  onCreateOwnerCode: (code: string, coins: number, gems: number, crates: number) => void;
  onDeleteOwnerCode: (code: string) => void;
  onClose: () => void;
}

export const CratesCodesModal: React.FC<Props> = ({
  initialTab,
  coins,
  gems,
  isOwner,
  onlineConnected,
  ownerCodes,
  rewards,
  lastRoll,
  codeFeedback,
  onClaimDaily,
  onOpenCrate,
  onRedeemCode,
  onCreateOwnerCode,
  onDeleteOwnerCode,
  onClose,
}) => {
  const [tab, setTab] = useState<'crates' | 'codes'>(initialTab);
  const [codeInput, setCodeInput] = useState('');
  const [newCode, setNewCode] = useState('');
  const [newCodeCoins, setNewCodeCoins] = useState(250);
  const [newCodeGems, setNewCodeGems] = useState(25);
  const [newCodeCrates, setNewCodeCrates] = useState(1);
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  useEffect(() => {
    setTab(initialTab);
  }, [initialTab]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [onClose]);

  const dailyReady = canClaimDailyCrate(rewards);
  const dailyRemMin = Math.ceil(getDailyCrateRemainingMs(rewards) / 60000);
  const dailyRemHours = Math.floor(dailyRemMin / 60);
  const dailyRemMinsPart = dailyRemMin % 60;
  const ownerVisibleCodes = isOwner ? getAllSecretCodes(ownerCodes) : [];

  const handleCopyCode = (code: string) => {
    setCodeInput(code);
    setCopiedCode(code);
    try {
      navigator.clipboard?.writeText(code).catch(() => {});
    } catch {
      // Ignore clipboard failures
    }
    window.setTimeout(() => setCopiedCode((prev) => (prev === code ? null : prev)), 1500);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ backgroundColor: 'rgba(6, 10, 20, 0.84)' }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="crates-codes-title"
    >
      <div className="w-full max-w-2xl overflow-hidden rounded-xl border border-slate-700 bg-slate-900 p-4 sm:p-5 text-slate-100 shadow-2xl max-h-[90vh] flex flex-col">
        {/* Header */}
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-3.5">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 id="crates-codes-title" className="font-display text-2xl font-extrabold text-white">
                Bed Brawl Vault &amp; Codes
              </h2>
              <span className="rounded border border-amber-400/50 bg-amber-500/20 px-2 py-0.5 font-mono-num text-xs font-bold text-amber-300">
                {coins}c
              </span>
              <span className="rounded border border-cyan-400/50 bg-cyan-500/20 px-2 py-0.5 font-mono-num text-xs font-bold text-cyan-200">
                {gems} Gems
              </span>
              <span className="rounded border border-sky-400/50 bg-sky-500/20 px-2 py-0.5 font-mono-num text-xs font-bold text-sky-300">
                {rewards.crateTickets} Ticket{rewards.crateTickets === 1 ? '' : 's'}
              </span>
            </div>
            <p className="text-xs text-slate-400">
              Spend Coins or Gems on Crates, or enter a secret code from the Owner
            </p>
          </div>
          <button
            type="button"
            data-controller-back="true"
            onClick={onClose}
            className="rounded-lg border border-slate-700 bg-slate-800 px-3.5 py-1.5 text-xs font-bold text-white hover:bg-slate-700"
          >
            Close [Esc]
          </button>
        </div>

        {/* Tab Switcher */}
        <div className="mb-4 flex items-center gap-2">
          <button
            type="button"
            data-vault-tab="crates"
            onClick={() => setTab('crates')}
            className={`rounded-lg border px-4 py-2 text-xs font-extrabold transition-colors ${
              tab === 'crates'
                ? 'border-amber-400 bg-amber-500 text-slate-950'
                : 'border-slate-700 bg-slate-950 text-slate-300 hover:border-amber-400/60'
            }`}
          >
            Lucky Crates ({rewards.crateTickets} Free)
          </button>
          <button
            type="button"
            data-vault-tab="codes"
            onClick={() => setTab('codes')}
            className={`rounded-lg border px-4 py-2 text-xs font-extrabold transition-colors ${
              tab === 'codes'
                ? 'border-rose-400 bg-rose-500 text-white'
                : 'border-slate-700 bg-slate-950 text-slate-300 hover:border-rose-400/60'
            }`}
          >
            Secret Codes ({rewards.redeemedCodes.length} Redeemed)
          </button>
        </div>

        <div className="min-w-0 space-y-4 overflow-y-auto overflow-x-hidden pr-1">
          {tab === 'crates' ? (
            <>
              {/* Daily Free Chest */}
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-500/40 bg-emerald-950/25 p-3.5">
                <div>
                  <div className="font-display text-base font-extrabold text-emerald-300">
                    Daily Royal Chest
                  </div>
                  <div className="text-xs text-slate-300">
                    Claim +100 Coins, +10 Gems &amp; +1 Lucky Ticket every 12 hours
                  </div>
                </div>
                <button
                  type="button"
                  data-claim-daily-btn="true"
                  disabled={!dailyReady}
                  onClick={onClaimDaily}
                  className={`rounded-lg px-4 py-2 font-display text-xs font-extrabold transition-colors ${
                    dailyReady
                      ? 'bg-emerald-500 text-slate-950 hover:bg-emerald-400'
                      : 'border border-slate-700 bg-slate-900 text-slate-500 cursor-not-allowed'
                  }`}
                >
                  {dailyReady
                    ? 'Claim Free Chest'
                    : `Ready in ${dailyRemHours}h ${dailyRemMinsPart}m`}
                </button>
              </div>

              {/* Crate Cards */}
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="flex flex-col justify-between gap-3 rounded-xl border border-amber-500/40 bg-slate-950/90 p-4">
                  <div>
                    <div className="flex items-center justify-between">
                      <span className="font-display text-lg font-extrabold text-amber-300">
                        Lucky Crate
                      </span>
                      <span className="rounded bg-amber-500/20 px-2 py-0.5 font-mono-num text-[11px] font-bold text-amber-200">
                        {rewards.crateTickets > 0
                          ? '1 Ticket'
                          : `${LUCKY_CRATE_COST}c / ${LUCKY_CRATE_GEM_COST}g`}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-slate-400">
                      Win Coins + bonus Gems or a 28% chance to unlock a Rare Cosmetic!
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      data-open-lucky-crate="true"
                      disabled={rewards.crateTickets <= 0 && coins < LUCKY_CRATE_COST}
                      onClick={() => onOpenCrate('lucky', 'coins')}
                      className={`flex-1 rounded-lg py-2 font-display text-xs font-extrabold transition-colors ${
                        rewards.crateTickets > 0 || coins >= LUCKY_CRATE_COST
                          ? 'bg-amber-500 text-slate-950 hover:bg-amber-400'
                          : 'border border-slate-800 bg-slate-900 text-slate-500 cursor-not-allowed'
                      }`}
                    >
                      {rewards.crateTickets > 0
                        ? 'Use Free Ticket'
                        : `${LUCKY_CRATE_COST} Coins`}
                    </button>
                    {rewards.crateTickets <= 0 && (
                      <button
                        type="button"
                        data-open-lucky-gem-crate="true"
                        disabled={gems < LUCKY_CRATE_GEM_COST}
                        onClick={() => onOpenCrate('lucky', 'gems')}
                        className={`rounded-lg px-3 py-2 font-display text-xs font-extrabold transition-colors ${
                          gems >= LUCKY_CRATE_GEM_COST
                            ? 'bg-cyan-400 text-slate-950 hover:bg-cyan-300'
                            : 'border border-slate-800 bg-slate-900 text-slate-500 cursor-not-allowed'
                        }`}
                      >
                        {LUCKY_CRATE_GEM_COST} Gems
                      </button>
                    )}
                  </div>
                </div>

                <div className="flex flex-col justify-between gap-3 rounded-xl border border-violet-500/40 bg-slate-950/90 p-4">
                  <div>
                    <div className="flex items-center justify-between">
                      <span className="font-display text-lg font-extrabold text-violet-300">
                        Mythic Crate
                      </span>
                      <span className="rounded bg-violet-500/20 px-2 py-0.5 font-mono-num text-[11px] font-bold text-violet-200">
                        {MYTHIC_CRATE_COST}c / {MYTHIC_CRATE_GEM_COST}g
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-slate-400">
                      Win 200–600 Coins + 18 Gems or a 55% chance to unlock a Rare Cosmetic!
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      data-open-mythic-crate="true"
                      disabled={coins < MYTHIC_CRATE_COST}
                      onClick={() => onOpenCrate('mythic', 'coins')}
                      className={`flex-1 rounded-lg py-2 font-display text-xs font-extrabold transition-colors ${
                        coins >= MYTHIC_CRATE_COST
                          ? 'bg-violet-500 text-white hover:bg-violet-400'
                          : 'border border-slate-800 bg-slate-900 text-slate-500 cursor-not-allowed'
                      }`}
                    >
                      {MYTHIC_CRATE_COST} Coins
                    </button>
                    <button
                      type="button"
                      data-open-mythic-gem-crate="true"
                      disabled={gems < MYTHIC_CRATE_GEM_COST}
                      onClick={() => onOpenCrate('mythic', 'gems')}
                      className={`rounded-lg px-3 py-2 font-display text-xs font-extrabold transition-colors ${
                        gems >= MYTHIC_CRATE_GEM_COST
                          ? 'bg-cyan-400 text-slate-950 hover:bg-cyan-300'
                          : 'border border-slate-800 bg-slate-900 text-slate-500 cursor-not-allowed'
                      }`}
                    >
                      {MYTHIC_CRATE_GEM_COST} Gems
                    </button>
                  </div>
                </div>
              </div>

              {lastRoll && lastRoll.ok && (
                <div
                  data-crate-result="true"
                  className="rounded-xl border border-amber-400/70 bg-slate-950 p-4 text-center shadow-lg"
                >
                  <div className="font-display text-lg font-extrabold text-amber-300">
                    {lastRoll.headline}
                  </div>
                  <div className="mt-1 text-xs text-slate-200">{lastRoll.detail}</div>
                </div>
              )}
            </>
          ) : (
            <>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  onRedeemCode(codeInput);
                }}
                className="space-y-3 rounded-xl border border-slate-800 bg-slate-950/90 p-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label htmlFor="promo-code-input" className="block text-xs font-bold text-slate-300">
                    Enter Secret Code from Owner
                  </label>
                  <span
                    data-code-sync-status={onlineConnected ? 'online' : 'offline'}
                    className={`font-mono-num text-[11px] font-bold ${
                      onlineConnected ? 'text-emerald-400' : 'text-amber-300'
                    }`}
                  >
                    {onlineConnected ? 'Online Vault Synced' : 'Local Vault'}
                  </span>
                </div>
                <div className="flex min-w-0 gap-2">
                  <input
                    id="promo-code-input"
                    data-code-input="true"
                    type="text"
                    value={codeInput}
                    onChange={(e) => setCodeInput(e.target.value.toUpperCase())}
                    placeholder="Ask the Owner for a secret code..."
                    maxLength={24}
                    className="min-w-0 flex-1 rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 font-mono-num text-sm font-bold uppercase text-white placeholder:text-slate-500 focus:border-rose-400 focus:outline-none"
                  />
                  <button
                    type="submit"
                    data-redeem-code-btn="true"
                    className="shrink-0 rounded-lg bg-rose-500 px-4 sm:px-5 py-2 font-display text-xs font-extrabold text-white hover:bg-rose-400"
                  >
                    Redeem
                  </button>
                </div>

                {codeFeedback && (
                  <div
                    data-code-feedback={codeFeedback.ok ? 'ok' : 'err'}
                    className={`rounded-lg border px-3 py-2 text-xs font-bold ${
                      codeFeedback.ok
                        ? 'border-emerald-500/50 bg-emerald-950/50 text-emerald-300'
                        : 'border-rose-500/50 bg-rose-950/50 text-rose-300'
                    }`}
                  >
                    {codeFeedback.message}
                  </div>
                )}
              </form>

              {isOwner ? (
                <div
                  data-owner-secret-vault="true"
                  className="space-y-3 rounded-xl border border-amber-400/50 bg-slate-950/90 p-4"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <div className="text-xs font-extrabold uppercase tracking-wider text-amber-300">
                        Owner Secret Vault (Hidden from Players)
                      </div>
                      <div className="text-[11px] text-slate-400">
                        Only you can view or create these codes. Tell players a code to let them redeem it!
                      </div>
                    </div>
                  </div>

                  {/* Create Custom Secret Code */}
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      onCreateOwnerCode(newCode, newCodeCoins, newCodeGems, newCodeCrates);
                      setNewCode('');
                    }}
                    className="grid grid-cols-2 gap-2 rounded-lg border border-slate-800 bg-slate-900/70 p-2.5 sm:grid-cols-5"
                  >
                    <input
                      type="text"
                      data-owner-new-code="true"
                      value={newCode}
                      onChange={(e) => setNewCode(e.target.value.toUpperCase())}
                      placeholder="NEWCODE"
                      maxLength={20}
                      aria-label="New secret code name"
                      className="col-span-2 rounded-md border border-slate-700 bg-slate-950 px-2.5 py-1.5 font-mono-num text-xs font-bold uppercase text-white placeholder:text-slate-500 focus:border-amber-400 focus:outline-none sm:col-span-1"
                    />
                    <input
                      type="number"
                      min={0}
                      max={10000}
                      value={newCodeCoins}
                      onChange={(e) => setNewCodeCoins(Number(e.target.value) || 0)}
                      aria-label="Coins reward"
                      title="Coins"
                      className="rounded-md border border-slate-700 bg-slate-950 px-2 py-1.5 font-mono-num text-xs text-amber-300"
                    />
                    <input
                      type="number"
                      min={0}
                      max={2000}
                      value={newCodeGems}
                      onChange={(e) => setNewCodeGems(Number(e.target.value) || 0)}
                      aria-label="Gems reward"
                      title="Gems"
                      className="rounded-md border border-slate-700 bg-slate-950 px-2 py-1.5 font-mono-num text-xs text-cyan-300"
                    />
                    <input
                      type="number"
                      min={0}
                      max={20}
                      value={newCodeCrates}
                      onChange={(e) => setNewCodeCrates(Number(e.target.value) || 0)}
                      aria-label="Crates reward"
                      title="Crates"
                      className="rounded-md border border-slate-700 bg-slate-950 px-2 py-1.5 font-mono-num text-xs text-sky-300"
                    />
                    <button
                      type="submit"
                      data-owner-create-code="true"
                      className="rounded-md bg-amber-400 px-3 py-1.5 text-xs font-extrabold text-slate-950 hover:bg-amber-300"
                    >
                      Create Code
                    </button>
                  </form>

                  <div className="grid max-h-48 gap-2 overflow-y-auto pr-1 sm:grid-cols-2">
                    {ownerVisibleCodes.map((def) => {
                      const used = rewards.redeemedCodes.includes(def.code);
                      return (
                        <div
                          key={def.code}
                          className="flex items-center justify-between gap-2 rounded-lg border border-slate-800 bg-slate-900 px-3 py-2 text-xs"
                        >
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              <span className="font-mono-num font-extrabold text-amber-300">
                                {def.code}
                              </span>
                              {used && (
                                <span className="text-[10px] font-bold text-emerald-400">
                                  Claimed
                                </span>
                              )}
                            </div>
                            <div className="truncate text-[11px] text-slate-400">
                              +{def.coins}c · +{def.gems}g
                              {def.crates > 0 ? ` · +${def.crates} Crate` : ''}
                            </div>
                          </div>
                          <div className="flex shrink-0 items-center gap-1">
                            <button
                              type="button"
                              onClick={() => handleCopyCode(def.code)}
                              className="rounded border border-slate-700 bg-slate-800 px-2 py-1 text-[10px] font-bold text-slate-200 hover:border-amber-400"
                            >
                              {copiedCode === def.code ? 'Copied' : 'Copy'}
                            </button>
                            {def.isCustom && (
                              <button
                                type="button"
                                onClick={() => onDeleteOwnerCode(def.code)}
                                className="rounded border border-rose-500/40 bg-rose-950/60 px-2 py-1 text-[10px] font-bold text-rose-300 hover:bg-rose-900/70"
                              >
                                Del
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ) : (
                <div
                  data-player-codes-hint="true"
                  className="rounded-xl border border-dashed border-slate-800 bg-slate-950/80 p-4 text-center text-xs text-slate-400"
                >
                  Secret codes are known only to the <strong className="text-amber-300">Owner</strong>. Ask the Owner to announce a code to claim free Coins, Gems &amp; Crates!
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
};
