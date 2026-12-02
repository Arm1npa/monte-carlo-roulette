import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  CHIP_DENOMINATIONS,
  ChipDenomination,
  RouletteState,
  WinningSpotPayout,
  clearBets,
  createInitialState,
  doubleBets,
  formatCurrency,
  getColorLabel,
  getPotentialMaxPayout,
  getTotalBet,
  pickRandomWinningNumber,
  placeBatchBets,
  placeBet,
  rebetLastRound,
  refillBalance,
  removeSpotBet,
  resolveSpin,
  undoLastBet,
} from './game/rouletteEngine';
import { soundEngine } from './game/soundEngine';
import {
  AudioSettings,
  loadAudioSettings,
  saveAudioSettings,
} from './game/audioSettings';
import {
  StrategyId,
  StrategyState,
  StrategyTargetSpot,
  advanceStrategyAfterSpin,
  changeStrategy,
  changeStrategyBaseUnit,
  changeStrategyTarget,
  createInitialStrategyState,
} from './game/strategyEngine';
import { computeSessionStatistics } from './game/statisticsEngine';
import { computeWinningStreak } from './game/streakEngine';
import { buildBankrollTrendSeries } from './game/bankrollChartEngine';
import { usePersistedGameState } from './game/usePersistedGameState';
import { RouletteWheel, SpinRequest } from './components/RouletteWheel';
import { BettingBoard } from './components/BettingBoard';
import { TopRail } from './components/TopRail';
import { ChipActionDock } from './components/ChipActionDock';
import { StrategyHelperBar } from './components/StrategyHelperBar';
import { TitleOverlay } from './components/TitleOverlay';
import { OutOfFundsModal, PauseModal } from './components/GameModals';
import { SettingsModal } from './components/SettingsModal';
import { SpinInsightsDrawer } from './components/SpinInsightsDrawer';
import { StatisticsModal } from './components/StatisticsModal';
import { HowToPlayModal } from './components/HowToPlayModal';
import { GuideBoardHighlight } from './game/guideEngine';
import { evaluateWinCelebration } from './game/confettiEngine';
import {
  CelebrationBurstRequest,
  ConfettiOverlay,
} from './components/ConfettiOverlay';

type GamePhase = 'title' | 'playing' | 'paused' | 'gameover';

interface BannerMessage {
  title: string;
  detail: string;
  tone: 'neutral' | 'warning' | 'win' | 'spinning';
}

const DEFAULT_BANNER: BannerMessage = {
  title: 'Place your bets',
  detail: 'Click numbers, borders (splits), corners, or outside bets to stack chips.',
  tone: 'neutral',
};

function hasAutostartFlag(): boolean {
  if (typeof window === 'undefined') return false;
  const params = new URLSearchParams(window.location.search);
  return params.get('autostart') === '1';
}

export default function App() {
  const [selectedStartingBankroll, setSelectedStartingBankroll] = useState<number>(1000);
  const {
    gameState,
    setGameState,
    hasSavedSession,
    resetPersistedSession,
  } = usePersistedGameState(selectedStartingBankroll);
  const [phase, setPhase] = useState<GamePhase>(() =>
    hasAutostartFlag() || hasSavedSession ? 'playing' : 'title'
  );
  const [selectedChip, setSelectedChip] = useState<ChipDenomination>(25);
  const [isSpinning, setIsSpinning] = useState<boolean>(false);
  const [fastMode, setFastMode] = useState<boolean>(false);
  const [audioSettings, setAudioSettings] = useState<AudioSettings>(() =>
    loadAudioSettings()
  );
  const [settingsOpen, setSettingsOpen] = useState<boolean>(false);
  const [spinRequest, setSpinRequest] = useState<SpinRequest | null>(null);
  const [celebrationTrigger, setCelebrationTrigger] = useState<number>(0);
  const [banner, setBanner] = useState<BannerMessage>(DEFAULT_BANNER);
  const [hoverCallNumbers, setHoverCallNumbers] = useState<readonly number[] | undefined>(
    undefined
  );
  const [strategyState, setStrategyState] = useState<StrategyState>(() =>
    createInitialStrategyState('none', 25, 'out_red')
  );
  const [statsOpen, setStatsOpen] = useState<boolean>(false);
  const [insightsOpen, setInsightsOpen] = useState<boolean>(false);
  const [guideOpen, setGuideOpen] = useState<boolean>(false);
  const [guideHighlight, setGuideHighlight] = useState<GuideBoardHighlight | null>(null);
  const [activePayoutToasts, setActivePayoutToasts] = useState<
    Record<string, WinningSpotPayout>
  >({});
  const [payoutToastKey, setPayoutToastKey] = useState<number>(0);
  const [celebrationBurst, setCelebrationBurst] =
    useState<CelebrationBurstRequest | null>(null);

  const spinCounterRef = useRef<number>(0);
  const burstCounterRef = useRef<number>(0);
  const payoutTimerRef = useRef<number | null>(null);
  const stateRef = useRef<RouletteState>(gameState);
  stateRef.current = gameState;

  const clearPayoutToasts = useCallback(() => {
    if (payoutTimerRef.current !== null) {
      window.clearTimeout(payoutTimerRef.current);
      payoutTimerRef.current = null;
    }
    setActivePayoutToasts({});
    setCelebrationBurst(null);
  }, []);

  useEffect(() => {
    return () => {
      if (payoutTimerRef.current !== null) {
        window.clearTimeout(payoutTimerRef.current);
      }
    };
  }, []);

  // Apply & persist audio settings whenever they change
  useEffect(() => {
    soundEngine.applySettings(audioSettings);
    saveAudioSettings(audioSettings);
  }, [audioSettings]);

  // Mirror game state machine onto document.body.dataset.state immediately
  useEffect(() => {
    document.body.dataset.state = phase;
  }, [phase]);

  const currentBet = useMemo(
    () => getTotalBet(gameState.activeBets),
    [gameState.activeBets]
  );

  const potentialMaxPayout = useMemo(
    () => getPotentialMaxPayout(gameState.activeBets),
    [gameState.activeBets]
  );

  const sessionStats = useMemo(
    () => computeSessionStatistics(gameState.allSpinNumbers),
    [gameState.allSpinNumbers]
  );

  const streakSummary = useMemo(
    () => computeWinningStreak(gameState.allSpinNumbers),
    [gameState.allSpinNumbers]
  );

  const bankrollTrend = useMemo(
    () => buildBankrollTrendSeries(gameState),
    [gameState]
  );

  const lastWinningNumber = gameState.lastResult?.winningNumber ?? null;

  const handleStartFromTitle = useCallback(() => {
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
    resetPersistedSession(selectedStartingBankroll);
    setStrategyState((prev) =>
      createInitialStrategyState(prev.strategyId, prev.baseUnit, prev.targetSpot)
    );
    setStatsOpen(false);
    setInsightsOpen(false);
    setGuideOpen(false);
    setGuideHighlight(null);
    clearPayoutToasts();
    setBanner(DEFAULT_BANNER);
    setIsSpinning(false);
    setSpinRequest(null);
    document.body.dataset.state = 'playing';
    setPhase('playing');
    soundEngine.playChipClick();
  }, [clearPayoutToasts, resetPersistedSession, selectedStartingBankroll]);

  const handleResumeSavedSession = useCallback(() => {
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
    setStatsOpen(false);
    setInsightsOpen(false);
    setGuideOpen(false);
    setGuideHighlight(null);
    clearPayoutToasts();
    setIsSpinning(false);
    setSpinRequest(null);
    document.body.dataset.state = 'playing';
    setPhase('playing');
    soundEngine.playChipClick();
  }, [clearPayoutToasts]);

  const handlePlaceBet = useCallback(
    (betId: string) => {
      if (isSpinning || phase !== 'playing') return;
      const res = placeBet(stateRef.current, betId, selectedChip);
      if (res.changed) {
        setGameState(res.state);
        soundEngine.playChipClick();
        setBanner({
          title: `Wager ${formatCurrency(getTotalBet(res.state.activeBets))}`,
          detail: 'Add more chips or press Spin when ready.',
          tone: 'neutral',
        });
      } else if (res.notice) {
        setBanner(res.notice);
      }
    },
    [isSpinning, phase, selectedChip]
  );

  const handlePlaceCallBet = useCallback(
    (betIds: string[]) => {
      if (isSpinning || phase !== 'playing') return;
      const res = placeBatchBets(stateRef.current, betIds, selectedChip);
      if (res.changed) {
        setGameState(res.state);
        soundEngine.playChipClick();
        setBanner({
          title: `Call bet placed · ${formatCurrency(getTotalBet(res.state.activeBets))} on felt`,
          detail: 'Add more chips or press Spin when ready.',
          tone: 'neutral',
        });
      } else if (res.notice) {
        setBanner(res.notice);
      }
    },
    [isSpinning, phase, selectedChip]
  );

  const handleRemoveSpot = useCallback(
    (betId: string) => {
      if (isSpinning || phase !== 'playing') return;
      const res = removeSpotBet(stateRef.current, betId);
      if (res.changed) {
        setGameState(res.state);
        soundEngine.playChipSweep();
        const nextTotal = getTotalBet(res.state.activeBets);
        setBanner(
          nextTotal > 0
            ? {
                title: `Wager ${formatCurrency(nextTotal)}`,
                detail: 'Add more chips or press Spin when ready.',
                tone: 'neutral',
              }
            : DEFAULT_BANNER
        );
      }
    },
    [isSpinning, phase]
  );

  const handleUndo = useCallback(() => {
    if (isSpinning || phase !== 'playing') return;
    const res = undoLastBet(stateRef.current);
    if (res.changed) {
      setGameState(res.state);
      soundEngine.playChipSweep();
      const nextTotal = getTotalBet(res.state.activeBets);
      setBanner(
        nextTotal > 0
          ? {
              title: `Wager ${formatCurrency(nextTotal)}`,
              detail: 'Add more chips or press Spin when ready.',
              tone: 'neutral',
            }
          : DEFAULT_BANNER
      );
    }
  }, [isSpinning, phase]);

  const handleClear = useCallback(() => {
    if (isSpinning || phase !== 'playing') return;
    const res = clearBets(stateRef.current);
    if (res.changed) {
      setGameState(res.state);
      soundEngine.playChipSweep();
      setBanner(DEFAULT_BANNER);
    }
  }, [isSpinning, phase]);

  const handleDouble = useCallback(() => {
    if (isSpinning || phase !== 'playing') return;
    const res = doubleBets(stateRef.current);
    if (res.changed) {
      setGameState(res.state);
      soundEngine.playChipClick();
      setBanner({
        title: `Doubled wager to ${formatCurrency(getTotalBet(res.state.activeBets))}`,
        detail: 'Press Spin to launch the ball.',
        tone: 'neutral',
      });
    } else if (res.notice) {
      setBanner(res.notice);
    }
  }, [isSpinning, phase]);

  const handleRebet = useCallback(() => {
    if (isSpinning || phase !== 'playing') return;
    const res = rebetLastRound(stateRef.current);
    if (res.changed) {
      setGameState(res.state);
      soundEngine.playChipClick();
      setBanner({
        title: `Repeated wager · ${formatCurrency(getTotalBet(res.state.activeBets))}`,
        detail: 'Press Spin or adjust chips on the felt.',
        tone: 'neutral',
      });
    } else if (res.notice) {
      setBanner(res.notice);
    }
  }, [isSpinning, phase]);

  const handleRefill = useCallback(() => {
    if (isSpinning) return;
    const res = refillBalance(stateRef.current, 1000);
    if (res.changed) {
      setGameState(res.state);
      soundEngine.playChipClick();
      if (res.notice) setBanner(res.notice);
    }
  }, [isSpinning]);

  const handleSpin = useCallback(() => {
    if (isSpinning || phase !== 'playing') return;
    const total = getTotalBet(stateRef.current.activeBets);
    if (total === 0) {
      setBanner({
        title: 'Place at least one chip to spin',
        detail: 'Click any number, border, or outside section on the felt.',
        tone: 'warning',
      });
      return;
    }

    const winningNumber = pickRandomWinningNumber();
    spinCounterRef.current += 1;
    clearPayoutToasts();
    setStatsOpen(false);
    setInsightsOpen(false);
    setGuideOpen(false);
    setGuideHighlight(null);
    setSettingsOpen(false);
    setHoverCallNumbers(undefined);
    setIsSpinning(true);
    setBanner({
      title: 'No more bets',
      detail: `Ball is in play · ${formatCurrency(total)} wagered on this spin.`,
      tone: 'spinning',
    });
    setSpinRequest({
      spinId: spinCounterRef.current,
      winningNumber,
      fastMode,
    });
  }, [clearPayoutToasts, fastMode, isSpinning, phase]);

  const handleTryGuideBet = useCallback(
    (betId: string, label: string) => {
      if (isSpinning) return;
      let baseState = stateRef.current;
      if (phase === 'title') {
        baseState = createInitialState(selectedStartingBankroll);
        document.body.dataset.state = 'playing';
        setPhase('playing');
      } else if (phase === 'paused') {
        document.body.dataset.state = 'playing';
        setPhase('playing');
      }
      const res = placeBet(baseState, betId, selectedChip);
      setGuideOpen(false);
      if (res.changed) {
        setGameState(res.state);
        soundEngine.playChipClick();
        setBanner({
          title: `Guide Bet Placed · ${label}`,
          detail: `${formatCurrency(getTotalBet(res.state.activeBets))} on felt · Press Spin when ready.`,
          tone: 'neutral',
        });
      } else if (res.notice) {
        setBanner(res.notice);
      }
    },
    [isSpinning, phase, selectedChip, selectedStartingBankroll]
  );

  const handleTryGuideCallBet = useCallback(
    (betIds: string[], label: string) => {
      if (isSpinning) return;
      let baseState = stateRef.current;
      if (phase === 'title') {
        baseState = createInitialState(selectedStartingBankroll);
        document.body.dataset.state = 'playing';
        setPhase('playing');
      } else if (phase === 'paused') {
        document.body.dataset.state = 'playing';
        setPhase('playing');
      }
      const res = placeBatchBets(baseState, betIds, selectedChip);
      setGuideOpen(false);
      if (res.changed) {
        setGameState(res.state);
        soundEngine.playChipClick();
        setBanner({
          title: `Guide Call Bet Placed · ${label}`,
          detail: `${formatCurrency(getTotalBet(res.state.activeBets))} on felt · Press Spin when ready.`,
          tone: 'neutral',
        });
      } else if (res.notice) {
        setBanner(res.notice);
      }
    },
    [isSpinning, phase, selectedChip, selectedStartingBankroll]
  );

  const handleApplyStrategyBet = useCallback(
    (spotId: StrategyTargetSpot, amount: number) => {
      if (isSpinning || phase !== 'playing' || amount <= 0) return;
      // Refund any existing bets so the exact strategy amount is placed cleanly on the target spot
      const cleared = clearBets(stateRef.current).state;
      const placed = placeBet(cleared, spotId, amount);
      if (placed.changed) {
        setGameState(placed.state);
        soundEngine.playChipClick();
        setBanner({
          title: `Strategy bet applied · ${formatCurrency(getTotalBet(placed.state.activeBets))}`,
          detail: 'Press Spin to execute this step in your betting progression.',
          tone: 'neutral',
        });
      } else if (placed.notice) {
        setBanner(placed.notice);
      }
    },
    [isSpinning, phase]
  );

  const handleSpinComplete = useCallback((winningNumber: number) => {
    const { state: nextState, record } = resolveSpin(stateRef.current, winningNumber);
    setGameState(nextState);
    setStrategyState((prev) =>
      advanceStrategyAfterSpin(prev, record.netProfit, record.totalBet > 0)
    );
    setIsSpinning(false);

    const colorWord = getColorLabel(record.color);
    const winCelebration = evaluateWinCelebration(record);
    if (record.totalReturn > 0) {
      const isBigWin =
        winCelebration.isLargePayout ||
        record.totalReturn >= record.totalBet * 6 ||
        record.totalReturn >= 250;
      soundEngine.playWinChime(isBigWin);
      setCelebrationTrigger((c) => c + 1);

      if (winCelebration.isLargePayout) {
        burstCounterRef.current += 1;
        setCelebrationBurst({
          burstId: burstCounterRef.current,
          evaluation: winCelebration,
          winningNumber: record.winningNumber,
        });
      }

      // Show per-stack animated Payout Toasts on each winning spot briefly
      if (record.winningPayouts.length > 0) {
        const toastMap: Record<string, WinningSpotPayout> = {};
        for (const spot of record.winningPayouts) {
          toastMap[spot.betId] = spot;
        }
        if (payoutTimerRef.current !== null) {
          window.clearTimeout(payoutTimerRef.current);
        }
        setActivePayoutToasts(toastMap);
        setPayoutToastKey((k) => k + 1);
        payoutTimerRef.current = window.setTimeout(() => {
          setActivePayoutToasts({});
          payoutTimerRef.current = null;
        }, 3150);
      }

      setBanner({
        title: `${record.winningNumber} ${colorWord} — Won ${formatCurrency(record.totalReturn)}`,
        detail:
          record.netProfit >= 0
            ? `Net +${formatCurrency(record.netProfit)} · Click Rebet or place new chips.`
            : `Returned ${formatCurrency(record.totalReturn)} of ${formatCurrency(record.totalBet)} wagered.`,
        tone: 'win',
      });
    } else {
      setBanner({
        title: `${record.winningNumber} ${colorWord}`,
        detail:
          nextState.balance > 0
            ? 'No winning bets this spin · Click Rebet or place new chips.'
            : 'Simulated bankroll depleted · Refill free chips to keep playing.',
        tone: 'neutral',
      });
    }

    // Transition cleanly to gameover refill modal if bankroll hits $0
    if (nextState.balance <= 0) {
      setTimeout(() => {
        setPhase('gameover');
      }, 550);
    }
  }, []);

  const handleUpdateAudioSettings = useCallback((next: AudioSettings) => {
    setAudioSettings(next);
    soundEngine.unlockAndSync();
  }, []);

  const handleToggleAllMute = useCallback(() => {
    setAudioSettings((prev) => {
      const bothMuted =
        (prev.musicMuted || prev.musicVolume === 0) &&
        (prev.sfxMuted || prev.sfxVolume === 0);
      return {
        ...prev,
        musicMuted: !bothMuted,
        sfxMuted: !bothMuted,
      };
    });
  }, []);

  const handleToggleFast = useCallback(() => {
    setFastMode((prev) => !prev);
  }, []);

  const handleResetSession = useCallback(() => {
    resetPersistedSession(selectedStartingBankroll);
    setStrategyState((prev) =>
      createInitialStrategyState(prev.strategyId, prev.baseUnit, prev.targetSpot)
    );
    setStatsOpen(false);
    clearPayoutToasts();
    setBanner(DEFAULT_BANNER);
    setIsSpinning(false);
    setSpinRequest(null);
    setPhase('playing');
  }, [clearPayoutToasts, resetPersistedSession, selectedStartingBankroll]);

  // Global Keyboard Shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT')
      ) {
        if (e.key === 'Escape' && (settingsOpen || guideOpen)) {
          e.preventDefault();
          setSettingsOpen(false);
          setGuideOpen(false);
        }
        return;
      }

      if (guideOpen) {
        if (e.key === 'Escape' || e.key.toLowerCase() === 'g') {
          e.preventDefault();
          setGuideHighlight(null);
          setGuideOpen(false);
        }
        return;
      }

      if (settingsOpen) {
        if (e.key === 'Escape' || e.key.toLowerCase() === 's') {
          e.preventDefault();
          setSettingsOpen(false);
        }
        return;
      }

      if (phase === 'title') {
        if (e.key.toLowerCase() === 'g') {
          e.preventDefault();
          setGuideOpen(true);
          return;
        }
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          handleStartFromTitle();
        }
        return;
      }

      if (phase === 'paused') {
        if (e.key.toLowerCase() === 'g') {
          e.preventDefault();
          setPhase('playing');
          setGuideOpen(true);
          return;
        }
        if (e.key === 'Escape' || e.key.toLowerCase() === 'p') {
          e.preventDefault();
          setPhase('playing');
        }
        return;
      }

      if (phase === 'gameover') {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          const res = refillBalance(stateRef.current, 1000);
          setGameState(res.state);
          setBanner(DEFAULT_BANNER);
          setPhase('playing');
        }
        return;
      }

      // Active 'playing' shortcuts
      const key = e.key.toLowerCase();
      if (key === 'escape' && insightsOpen) {
        e.preventDefault();
        setInsightsOpen(false);
        return;
      }
      if (key === 'escape' && statsOpen) {
        e.preventDefault();
        setStatsOpen(false);
        return;
      }
      if (key === 'g') {
        e.preventDefault();
        setStatsOpen(false);
        setInsightsOpen(false);
        setSettingsOpen(false);
        setGuideHighlight(null);
        setGuideOpen((open) => !open);
        return;
      }
      if (key === 'i') {
        e.preventDefault();
        setStatsOpen(false);
        setSettingsOpen(false);
        setGuideOpen(false);
        setInsightsOpen((open) => !open);
        return;
      }
      if (key === 's') {
        e.preventDefault();
        setStatsOpen(false);
        setInsightsOpen(false);
        setGuideOpen(false);
        setSettingsOpen(true);
      } else if (key === 'escape' || key === 'p') {
        e.preventDefault();
        if (!isSpinning) setPhase('paused');
      } else if (e.key === ' ') {
        e.preventDefault();
        handleSpin();
      } else if (key === 'm') {
        e.preventDefault();
        handleToggleAllMute();
      } else if (key === 'f') {
        e.preventDefault();
        handleToggleFast();
      } else if (key === 'z') {
        e.preventDefault();
        handleUndo();
      } else if (key === 'r') {
        e.preventDefault();
        handleRebet();
      } else if (key === 'd') {
        e.preventDefault();
        handleDouble();
      } else if (['1', '2', '3', '4', '5'].includes(key)) {
        const chipIdx = Number(key) - 1;
        const chip = CHIP_DENOMINATIONS[chipIdx];
        if (chip && !isSpinning) {
          setSelectedChip(chip);
          soundEngine.playChipClick();
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    phase,
    isSpinning,
    handleStartFromTitle,
    handleSpin,
    handleToggleAllMute,
    handleToggleFast,
    handleUndo,
    handleRebet,
    handleDouble,
    statsOpen,
    insightsOpen,
    guideOpen,
    settingsOpen,
  ]);

  // TITLE SCREEN (Interactive Centerpiece / Hero Showcase)
  if (phase === 'title') {
    return (
      <div className="relative flex min-h-screen w-full flex-col items-center overflow-hidden bg-[#09110E]">
        {/* Warm Radial Spotlight Behind Wheel */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              'radial-gradient(circle at 74% 50%, rgba(16, 77, 54, 0.34) 0%, rgba(9, 17, 14, 0.96) 62%)',
          }}
        />

        {/* Live Rotating Roulette Wheel Showcase Positioned on Right Half */}
        <div className="pointer-events-none absolute right-[-120px] top-1/2 hidden -translate-y-1/2 lg:flex xl:right-[4%]">
          <RouletteWheel
            spinRequest={null}
            lastWinningNumber={null}
            celebrationTrigger={0}
            idleShowcase
            onSpinComplete={handleSpinComplete}
            sizeClassName="w-[500px] h-[500px] xl:w-[560px] xl:h-[560px]"
          />
        </div>

        <TitleOverlay
          selectedBankroll={selectedStartingBankroll}
          savedSessionInfo={
            hasSavedSession
              ? {
                  balance: gameState.balance,
                  activeBetTotal: currentBet,
                  totalSpins: gameState.totalSpins,
                }
              : null
          }
          onSelectBankroll={setSelectedStartingBankroll}
          onStart={handleStartFromTitle}
          onResumeSaved={handleResumeSavedSession}
          onOpenGuide={() => setGuideOpen(true)}
        />

        {guideOpen && (
          <HowToPlayModal
            selectedChip={selectedChip}
            isSpinning={false}
            isOnTable={false}
            activeHighlight={guideHighlight}
            onHoverRule={setGuideHighlight}
            onTryBet={handleTryGuideBet}
            onTryCallBet={handleTryGuideCallBet}
            onClose={() => {
              setGuideHighlight(null);
              setGuideOpen(false);
            }}
          />
        )}
      </div>
    );
  }

  const allAudioMuted =
    (audioSettings.musicMuted || audioSettings.musicVolume === 0) &&
    (audioSettings.sfxMuted || audioSettings.sfxVolume === 0);

  // PLAYING / PAUSED / GAMEOVER TABLE SHELL
  return (
    <div
      data-theatre-mode={isSpinning ? 'active' : 'inactive'}
      className="relative flex min-h-screen w-full flex-col bg-[#08100D] text-[#F4EFE6]"
    >
      {/* Screen-Wide Confetti & Glitter Celebration Overlay on Large Payouts */}
      <ConfettiOverlay burstRequest={celebrationBurst} />

      {/* Theatre Mode Dimming & Spotlight Overlay (active while ball is in play) */}
      <div
        aria-hidden="true"
        data-testid="theatre-mode-overlay"
        data-active={isSpinning ? 'true' : 'false'}
        className={`pointer-events-none fixed inset-0 z-20 theatre-transition ${
          isSpinning ? 'opacity-100' : 'opacity-0'
        }`}
        style={{
          background:
            'radial-gradient(circle at 26% 52%, rgba(212, 164, 75, 0.14) 0%, rgba(11, 44, 30, 0.55) 24%, rgba(3, 7, 5, 0.95) 56%)',
        }}
      />

      {/* Top Walnut Perimeter Rail (hidden during Theatre Mode spin) */}
      <div
        data-testid="top-rail-container"
        aria-hidden={isSpinning}
        className={`relative z-30 theatre-transition ${
          isSpinning
            ? 'pointer-events-none select-none opacity-0 -translate-y-3'
            : 'opacity-100 translate-y-0'
        }`}
      >
        <TopRail
          balance={gameState.balance}
          currentBet={currentBet}
          lastWin={gameState.lastResult?.totalReturn ?? 0}
          history={gameState.spinHistory}
          streakSummary={streakSummary}
          statsOpen={statsOpen}
          insightsOpen={insightsOpen}
          guideOpen={guideOpen}
          settingsOpen={settingsOpen}
          allAudioMuted={allAudioMuted}
          fastMode={fastMode}
          isSpinning={isSpinning}
          onToggleStats={() => {
            setSettingsOpen(false);
            setInsightsOpen(false);
            setGuideOpen(false);
            setStatsOpen((open) => !open);
          }}
          onToggleInsights={() => {
            setSettingsOpen(false);
            setStatsOpen(false);
            setGuideOpen(false);
            setInsightsOpen((open) => !open);
          }}
          onToggleGuide={() => {
            setSettingsOpen(false);
            setStatsOpen(false);
            setInsightsOpen(false);
            setGuideHighlight(null);
            setGuideOpen((open) => !open);
          }}
          onHoverStreakNumbers={setHoverCallNumbers}
          onRefill={handleRefill}
          onToggleFast={handleToggleFast}
          onOpenSettings={() => {
            setStatsOpen(false);
            setInsightsOpen(false);
            setGuideOpen(false);
            setSettingsOpen((open) => !open);
          }}
          onOpenPause={() => {
            setStatsOpen(false);
            setInsightsOpen(false);
            setGuideOpen(false);
            setSettingsOpen(false);
            if (!isSpinning) setPhase('paused');
          }}
        />
      </div>

      {/* Main Casino Floor & Felt Table */}
      <main className="mx-auto flex w-full max-w-[1440px] flex-1 flex-col justify-center px-3 py-4 sm:px-6 lg:py-6">
        <div className="grid grid-cols-1 items-center gap-6 lg:grid-cols-[360px_1fr] xl:grid-cols-[420px_1fr] xl:gap-8">
          {/* LEFT STAGE: European Roulette Wheel + Live Result Announcement (Elevated Spotlight in Theatre Mode) */}
          <section
            aria-label="Roulette Wheel Stage"
            data-testid="wheel-theatre-stage"
            className={`relative z-30 flex flex-col items-center justify-center theatre-transition ${
              isSpinning ? 'scale-[1.04]' : 'scale-100'
            }`}
          >
            {/* Subtle Halo Ring Behind Wheel in Theatre Mode */}
            <div
              aria-hidden="true"
              className={`pointer-events-none absolute -inset-6 rounded-full theatre-transition ${
                isSpinning ? 'opacity-100' : 'opacity-0'
              }`}
              style={{
                background:
                  'radial-gradient(circle, rgba(244, 210, 122, 0.16) 0%, rgba(16, 85, 58, 0.08) 52%, transparent 74%)',
              }}
            />

            <RouletteWheel
              spinRequest={spinRequest}
              lastWinningNumber={lastWinningNumber}
              celebrationTrigger={celebrationTrigger}
              onSpinComplete={handleSpinComplete}
              sizeClassName="w-[290px] h-[290px] sm:w-[348px] sm:h-[348px] xl:w-[404px] xl:h-[404px]"
            />

            {/* Compact Result Callout Directly Under Wheel */}
            <div
              className="mt-4 w-full max-w-[380px] text-center"
              aria-live="polite"
              data-testid="result-banner"
            >
              <div className="flex items-center justify-center gap-2.5">
                {gameState.lastResult && !isSpinning && (
                  <span
                    className={`inline-flex h-7 min-w-7 items-center justify-center rounded px-1.5 font-mono text-sm font-bold tabular-nums text-[#FAF7F0] ${
                      gameState.lastResult.color === 'green'
                        ? 'bg-[#077A52]'
                        : gameState.lastResult.color === 'red'
                        ? 'bg-[#B91C1C]'
                        : 'bg-[#161E28] border border-white/20'
                    }`}
                  >
                    {gameState.lastResult.winningNumber}
                  </span>
                )}
                <p
                  className={`text-base sm:text-lg font-semibold tracking-tight ${
                    banner.tone === 'win'
                      ? 'text-[#5CE1A4]'
                      : banner.tone === 'warning'
                      ? 'text-[#F59E0B]'
                      : banner.tone === 'spinning'
                      ? 'text-[#F4D27A]'
                      : 'text-[#FAF4E8]'
                  }`}
                >
                  {banner.title}
                </p>
              </div>
              <p className="mt-1 text-xs sm:text-sm text-[#9FB0A6]">{banner.detail}</p>

              {/* Session Distribution Micro-Summary (hidden while spinning in Theatre Mode) */}
              {gameState.totalSpins > 0 && (
                <div
                  className={`mt-2.5 flex items-center justify-center gap-2.5 text-xs text-[#8FA398] tabular-nums theatre-transition ${
                    isSpinning ? 'opacity-0' : 'opacity-100'
                  }`}
                >
                  <span>Spins {sessionStats.totalSpins}</span>
                  <span aria-hidden="true">·</span>
                  <span>Red {sessionStats.redCount}</span>
                  <span aria-hidden="true">·</span>
                  <span>Black {sessionStats.blackCount}</span>
                  <span aria-hidden="true">·</span>
                  <span>Zero {sessionStats.greenCount}</span>
                </div>
              )}
            </div>

            {/* Mobile-only Recent Spins Strip (hidden while spinning in Theatre Mode) */}
            {gameState.spinHistory.length > 0 && (
              <div
                className={`mt-3 flex md:hidden flex-wrap items-center justify-center gap-1.5 theatre-transition ${
                  isSpinning ? 'opacity-0 pointer-events-none' : 'opacity-100'
                }`}
              >
                {gameState.spinHistory.slice(0, 10).map((rec, idx) => (
                  <span
                    key={rec.id}
                    className={`inline-flex h-6 w-6 items-center justify-center rounded font-mono text-[11px] font-bold tabular-nums text-[#FAF7F0] ${
                      rec.color === 'green'
                        ? 'bg-[#077A52]'
                        : rec.color === 'red'
                        ? 'bg-[#B91C1C]'
                        : 'bg-[#161E28] border border-white/15'
                    } ${idx === 0 ? 'ring-2 ring-[#F4D27A]' : 'opacity-80'}`}
                  >
                    {rec.winningNumber}
                  </span>
                ))}
              </div>
            )}
          </section>

          {/* RIGHT STAGE: Recessed Baize Felt Betting Table, Strategy Helper & Unified Chip/Action Dock (Hidden during Theatre Mode spin) */}
          <section
            aria-label="Betting Felt and Controls"
            data-testid="betting-felt-section"
            aria-hidden={isSpinning}
            className={`felt-surface relative z-10 flex w-full flex-col gap-3.5 rounded-xl border-2 border-[#D4A44B]/35 p-4 sm:p-5 lg:p-6 shadow-[0_18px_48px_rgba(0,0,0,0.65),inset_0_0_32px_rgba(0,0,0,0.35)] theatre-transition ${
              isSpinning
                ? 'pointer-events-none select-none opacity-0 scale-[0.98]'
                : 'opacity-100 scale-100'
            }`}
          >
            <StrategyHelperBar
              strategy={strategyState}
              balance={gameState.balance + currentBet}
              isSpinning={isSpinning}
              onSelectStrategy={(id: StrategyId) =>
                setStrategyState((prev) => changeStrategy(prev, id))
              }
              onSelectBaseUnit={(unit: number) =>
                setStrategyState((prev) => changeStrategyBaseUnit(prev, unit))
              }
              onSelectTarget={(target: StrategyTargetSpot) =>
                setStrategyState((prev) => changeStrategyTarget(prev, target))
              }
              onApplySuggestion={handleApplyStrategyBet}
              onHoverTargetNumbers={setHoverCallNumbers}
              onResetStrategy={() =>
                setStrategyState((prev) =>
                  createInitialStrategyState(prev.strategyId, prev.baseUnit, prev.targetSpot)
                )
              }
            />

            <BettingBoard
              activeBets={gameState.activeBets}
              isSpinning={isSpinning}
              winningNumber={lastWinningNumber}
              externalHighlightedNumbers={
                guideHighlight ? guideHighlight.numbers : hoverCallNumbers
              }
              externalHighlightedSpotIds={guideHighlight?.spotIds}
              activeHighlightLabel={guideHighlight?.title ?? null}
              payoutToasts={activePayoutToasts}
              payoutToastKey={payoutToastKey}
              onPlaceBet={handlePlaceBet}
              onRemoveSpot={handleRemoveSpot}
            />

            <ChipActionDock
              selectedChip={selectedChip}
              balance={gameState.balance}
              currentBet={currentBet}
              potentialMaxPayout={potentialMaxPayout}
              canUndo={gameState.betHistoryStack.length > 0}
              canRebet={Object.keys(gameState.lastRoundBets).length > 0}
              isSpinning={isSpinning}
              onSelectChip={(chip) => {
                setSelectedChip(chip);
                soundEngine.playChipClick();
              }}
              onPlaceCallBet={handlePlaceCallBet}
              onHoverCallBetNumbers={setHoverCallNumbers}
              onUndo={handleUndo}
              onClear={handleClear}
              onRebet={handleRebet}
              onDouble={handleDouble}
              onSpin={handleSpin}
            />
          </section>
        </div>
      </main>

      {/* Modals */}
      {phase === 'paused' && (
        <PauseModal
          state={gameState}
          onResume={() => setPhase('playing')}
          onOpenGuide={() => {
            setPhase('playing');
            setGuideOpen(true);
          }}
          onRefill={() => {
            handleRefill();
            setPhase('playing');
          }}
          onResetSession={handleResetSession}
          onReturnTitle={() => setPhase('title')}
        />
      )}

      {phase === 'gameover' && (
        <OutOfFundsModal
          state={gameState}
          onRefillAndContinue={() => {
            const res = refillBalance(stateRef.current, 1000);
            setGameState(res.state);
            setBanner(DEFAULT_BANNER);
            setPhase('playing');
          }}
          onStartFresh={handleResetSession}
        />
      )}

      {settingsOpen && (
        <SettingsModal
          settings={audioSettings}
          onChange={handleUpdateAudioSettings}
          onTestSfx={() => soundEngine.playChipClick()}
          onClose={() => setSettingsOpen(false)}
        />
      )}

      {statsOpen && (
        <StatisticsModal
          stats={sessionStats}
          bankrollTrend={bankrollTrend}
          isSpinning={isSpinning}
          onQuickBet={(betId) => handlePlaceBet(betId)}
          onClose={() => setStatsOpen(false)}
        />
      )}

      {guideOpen && (
        <HowToPlayModal
          selectedChip={selectedChip}
          isSpinning={isSpinning}
          isOnTable
          activeHighlight={guideHighlight}
          onHoverRule={setGuideHighlight}
          onTryBet={handleTryGuideBet}
          onTryCallBet={handleTryGuideCallBet}
          onClose={() => {
            setGuideHighlight(null);
            setGuideOpen(false);
          }}
        />
      )}

      <SpinInsightsDrawer
        isOpen={insightsOpen}
        allSpinNumbers={gameState.allSpinNumbers}
        isSpinning={isSpinning}
        onQuickBetNumber={(num) => handlePlaceBet(`num_${num}`)}
        onHoverNumber={(num) =>
          setHoverCallNumbers(num !== null ? [num] : undefined)
        }
        onClose={() => {
          setHoverCallNumbers(undefined);
          setInsightsOpen(false);
        }}
      />
    </div>
  );
}
