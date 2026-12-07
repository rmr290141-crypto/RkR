import React, {useState} from 'react';
import {
  Apple,
  ArrowLeft,
  CircleDot,
  Coins,
  Crown,
  Fish,
  Gamepad2,
  Gem,
  Lock,
  Play,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Star,
  Trophy,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import type {Language} from '../../types/app.ts';

export type GamePlayMode = 'offline' | 'online';

export interface LobbyGame {
  id: string;
  name: string;
  bn: string;
  subtitleEn: string;
  subtitleBn: string;
  emoji: string;
  mode: GamePlayMode;
  enabled: boolean;
  rounds?: string;
  badge: 'NEW' | 'HOT';
  color: string;
  choicesEn: string[];
  choicesBn: string[];
  actionLabelEn: string;
  actionLabelBn: string;
}

export const LOBBY_GAMES: LobbyGame[] = [
  {
    id: 'delicious',
    name: 'Delicious',
    bn: 'সুস্বাদু খাবার',
    subtitleEn: '100 Round',
    subtitleBn: '১০০ রাউন্ড চ্যালেঞ্জ',
    emoji: '🍔',
    mode: 'offline',
    enabled: true,
    rounds: '100 Round',
    badge: 'HOT',
    color: 'from-pink-500 to-rose-600',
    choicesEn: ['Burger Combo', 'Biryani Platter', 'Dessert Box'],
    choicesBn: ['বার্গার কম্বো', 'বিরিয়ানি প্লেটার', 'ডেজার্ট বক্স'],
    actionLabelEn: 'Serve Dish',
    actionLabelBn: 'খাবার পরিবেশন করুন',
  },
  {
    id: 'fisher',
    name: 'Fisher',
    bn: 'মাছ ধরার খেলা',
    subtitleEn: 'Fishing Game',
    subtitleBn: 'মাছ ধরার খেলা',
    emoji: '🦈',
    mode: 'offline',
    enabled: true,
    badge: 'HOT',
    color: 'from-cyan-500 to-blue-600',
    choicesEn: ['Shallow Net', 'Deep Reef', 'Golden Tide'],
    choicesBn: ['অগভীর জাল', 'গভীর সমুদ্র', 'সোনালি ঢেউ'],
    actionLabelEn: 'Cast Fishing Net',
    actionLabelBn: 'জাল ফেলুন',
  },
  {
    id: 'fruit-carnival',
    name: 'Fruit Carnival',
    bn: 'ফ্রুট কার্নিভাল',
    subtitleEn: 'Fruit Challenge',
    subtitleBn: 'ফ্রুট চ্যালেঞ্জ',
    emoji: '🍉',
    mode: 'offline',
    enabled: true,
    badge: 'NEW',
    color: 'from-orange-400 to-red-500',
    choicesEn: ['Watermelon', 'Mango Twist', 'Berry Crown'],
    choicesBn: ['তরমুজ', 'আম টুইস্ট', 'বেরি ক্রাউন'],
    actionLabelEn: 'Spin Fruit Reel',
    actionLabelBn: 'ফ্রুট রিল ঘোরান',
  },
  {
    id: 'sultans-grace',
    name: "Sultan's Grace",
    bn: 'সুলতানের খেলা',
    subtitleEn: 'Royal Challenge',
    subtitleBn: 'রয়্যাল চ্যালেঞ্জ',
    emoji: '👑',
    mode: 'offline',
    enabled: true,
    badge: 'HOT',
    color: 'from-amber-400 to-yellow-600',
    choicesEn: ['Royal Seal', 'Emerald Sword', 'Crown Jewel'],
    choicesBn: ['রাজকীয় সীল', 'পান্না তলোয়ার', 'মুকুট রত্ন'],
    actionLabelEn: 'Draw Royal Card',
    actionLabelBn: 'রয়্যাল কার্ড তুলুন',
  },
  {
    id: 'crazy-football',
    name: 'Crazy Football',
    bn: 'ফুটবল',
    subtitleEn: 'Football Challenge',
    subtitleBn: 'ফুটবল চ্যালেঞ্জ',
    emoji: '⚽',
    mode: 'offline',
    enabled: true,
    badge: 'HOT',
    color: 'from-green-500 to-emerald-700',
    choicesEn: ['Left Corner', 'Top Center', 'Right Corner'],
    choicesBn: ['বাম কোণা', 'মাঝ বরাবর', 'ডান কোণা'],
    actionLabelEn: 'Take Penalty Kick',
    actionLabelBn: 'পেনাল্টি কিক নিন',
  },
  {
    id: 'lucky-spin',
    name: 'Lucky Spin',
    bn: 'লাকি স্পিন',
    subtitleEn: 'Spin & Win',
    subtitleBn: 'স্পিন ও পুরস্কার',
    emoji: '🎡',
    mode: 'online',
    enabled: true,
    badge: 'HOT',
    color: 'from-purple-500 to-indigo-700',
    choicesEn: ['Pink Slice', 'Gold Slice', 'Violet Slice'],
    choicesBn: ['গোলাপি স্লাইস', 'সোনালি স্লাইস', 'বেগুনি স্লাইস'],
    actionLabelEn: 'Spin the Wheel',
    actionLabelBn: 'চাকা ঘোরান',
  },
  {
    id: 'bubble-shooter',
    name: 'Bubble Shooter',
    bn: 'বাবল শুটার',
    subtitleEn: 'Arcade Match',
    subtitleBn: 'বাবল ম্যাচ',
    emoji: '🫧',
    mode: 'online',
    enabled: true,
    badge: 'HOT',
    color: 'from-blue-500 to-purple-600',
    choicesEn: ['Pink Cluster', 'Aqua Chain', 'Star Burst'],
    choicesBn: ['পিংক ক্লাস্টার', 'অ্যাকুয়া চেইন', 'স্টার বার্স্ট'],
    actionLabelEn: 'Shoot Bubble',
    actionLabelBn: 'বাবল শুট করুন',
  },
  {
    id: 'treasure-hunt',
    name: 'Treasure Hunt',
    bn: 'ট্রেজার হান্ট',
    subtitleEn: 'Mystery Chests',
    subtitleBn: 'রহস্যময় সিন্দুক',
    emoji: '💎',
    mode: 'online',
    enabled: true,
    badge: 'NEW',
    color: 'from-teal-500 to-cyan-700',
    choicesEn: ['Chest #1', 'Chest #2', 'Chest #3'],
    choicesBn: ['সিন্দুক ১', 'সিন্দুক ২', 'সিন্দুক ৩'],
    actionLabelEn: 'Open Treasure Chest',
    actionLabelBn: 'সিন্দুক খুলুন',
  },
];

function renderGameIcon(gameId: string) {
  switch (gameId) {
    case 'delicious':
      return <Star size={28} />;
    case 'fisher':
      return <Fish size={28} />;
    case 'fruit-carnival':
      return <Apple size={28} />;
    case 'sultans-grace':
      return <Crown size={28} />;
    case 'crazy-football':
      return <Trophy size={28} />;
    case 'lucky-spin':
      return <Sparkles size={28} />;
    case 'bubble-shooter':
      return <CircleDot size={28} />;
    case 'treasure-hunt':
    default:
      return <Gem size={28} />;
  }
}

function playTone(kind: 'win' | 'play') {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as {webkitAudioContext?: typeof AudioContext}).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = kind === 'win' ? 'triangle' : 'sine';
    osc.frequency.setValueAtTime(kind === 'win' ? 587.33 : 440, ctx.currentTime);
    if (kind === 'win') {
      osc.frequency.exponentialRampToValueAtTime(880, ctx.currentTime + 0.16);
    }
    gain.gain.setValueAtTime(0.08, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.22);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.24);
  } catch {
    // Ignore audio context restriction errors
  }
}

export interface GameRoundOutcome {
  ok: boolean;
  error?: string;
  gameId?: string;
  roundNumber?: number;
  won?: boolean;
  entryCoins?: number;
  rewardCoins?: number;
  netDelta?: number;
  xpEarned?: number;
  coinsAfter?: number;
  outcomeEn?: string;
  outcomeBn?: string;
}

interface GameLobbyScreenProps {
  language: Language;
  coinBalance: number;
  onBack: () => void;
  onPlayRound: (payload: {
    gameId: string;
    entryCoins: number;
    choice?: string;
  }) => Promise<GameRoundOutcome>;
}

export const GameLobbyScreen: React.FC<GameLobbyScreenProps> = ({
  language,
  coinBalance,
  onBack,
  onPlayRound,
}) => {
  const [selectedMode, setSelectedMode] = useState<'all' | GamePlayMode>('all');
  const [selectedGame, setSelectedGame] = useState<LobbyGame | null>(null);
  const [stake, setStake] = useState<0 | 10 | 25 | 50>(0);
  const [selectedChoiceIdx, setSelectedChoiceIdx] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [roundMap, setRoundMap] = useState<Record<string, number>>({});
  const [lastResult, setLastResult] = useState<GameRoundOutcome | null>(null);

  const visibleGames = LOBBY_GAMES.filter(
    (game) => selectedMode === 'all' || game.mode === selectedMode
  );

  const openGame = (game: LobbyGame) => {
    if (!game.enabled) return;
    setSelectedGame(game);
    setSelectedChoiceIdx(0);
    setLastResult(null);
  };

  const handlePlay = async () => {
    if (!selectedGame || playing) return;
    setPlaying(true);
    setLastResult(null);
    const choice =
      language === 'bn'
        ? selectedGame.choicesBn[selectedChoiceIdx]
        : selectedGame.choicesEn[selectedChoiceIdx];

    if (soundEnabled) playTone('play');

    await new Promise((r) => setTimeout(r, 260));
    const result = await onPlayRound({
      gameId: selectedGame.id,
      entryCoins: stake,
      choice,
    });
    setPlaying(false);
    setLastResult(result);

    if (result.ok && result.roundNumber) {
      setRoundMap((prev) => ({...prev, [selectedGame.id]: result.roundNumber!}));
      if (result.won && soundEnabled) {
        playTone('win');
      }
    }
  };

  return (
    <div className="rounded-3xl bg-[#fff7fc] p-4 sm:p-5 space-y-5 border border-pink-100">
      {/* Header Banner */}
      <div className="rounded-3xl bg-gradient-to-r from-purple-700 to-pink-600 p-5 text-white shadow-lg">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-2.5 min-w-0">
            <button
              type="button"
              onClick={onBack}
              className="min-h-[40px] min-w-[40px] -ml-1.5 rounded-xl flex items-center justify-center text-white hover:bg-white/15 shrink-0"
              aria-label="Back"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <p className="text-xs sm:text-sm opacity-90">
                {language === 'bn' ? 'সবার জান গেম জোন' : 'Sobar Jan Game Zone'}
              </p>
              <h1 className="font-display text-2xl font-black mt-0.5 leading-tight">
                Game Lobby
              </h1>
              <p className="text-xs mt-1.5 opacity-90">
                {language === 'bn'
                  ? 'খেলো, আনন্দ করো, নতুন চ্যালেঞ্জ নাও'
                  : 'Play, enjoy, and take on new challenges'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setSoundEnabled((v) => !v)}
              className="min-h-[40px] min-w-[40px] rounded-xl bg-white/15 hover:bg-white/25 flex items-center justify-center"
              aria-label={soundEnabled ? 'Mute sound' : 'Unmute sound'}
            >
              {soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
            </button>
            <div className="hidden sm:flex items-center justify-center w-12 h-12 rounded-2xl bg-white/15">
              <Gamepad2 size={30} />
            </div>
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-white/15 p-3">
          <div className="flex items-center gap-2">
            <Coins size={20} />
            <span className="font-bold text-sm font-mono-num">
              {language === 'bn' ? 'আমার কয়েন:' : 'My Coins:'}{' '}
              {coinBalance.toLocaleString()}
            </span>
          </div>
          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-pink-100">
            <ShieldCheck size={14} />
            <span>
              {language === 'bn' ? 'সার্ভার পুরস্কার সক্রিয়' : 'Server Rewards Active'}
            </span>
          </span>
        </div>
      </div>

      {/* Mode Filter Tabs */}
      <div className="flex gap-2">
        {(
          [
            ['all', language === 'bn' ? 'সব গেম' : 'All Games'],
            ['offline', language === 'bn' ? 'অফলাইন' : 'Offline'],
            ['online', language === 'bn' ? 'অনলাইন' : 'Online'],
          ] as const
        ).map(([mode, label]) => (
          <button
            key={mode}
            type="button"
            onClick={() => setSelectedMode(mode)}
            className={`flex-1 min-h-[42px] rounded-xl py-2.5 text-sm font-bold transition-colors ${
              selectedMode === mode
                ? 'bg-purple-700 text-white shadow-sm'
                : 'bg-white text-purple-800 border border-purple-100 hover:bg-purple-50'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* Game Cards Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4">
        {visibleGames.map((game) => {
          const playedRounds = roundMap[game.id] || 0;
          return (
            <button
              key={game.id}
              type="button"
              disabled={!game.enabled}
              onClick={() => openGame(game)}
              className="overflow-hidden rounded-2xl bg-white text-left shadow-sm border border-pink-100 hover:border-pink-300 hover:shadow-md active:scale-[0.98] transition-all disabled:opacity-50"
            >
              <div
                className={`h-28 bg-gradient-to-br ${game.color} relative flex items-center justify-center gap-2 text-white`}
              >
                <span className="opacity-95">{renderGameIcon(game.id)}</span>
                <span className="text-3xl select-none" aria-hidden="true">
                  {game.emoji}
                </span>

                <span
                  className={`absolute top-2.5 left-2.5 text-[10px] font-black rounded-md px-2 py-0.5 tracking-wide ${
                    game.badge === 'NEW'
                      ? 'bg-pink-600 text-white'
                      : 'bg-black/30 text-white'
                  }`}
                >
                  {game.badge}
                </span>

                {playedRounds > 0 && (
                  <span className="absolute top-2.5 right-2.5 text-[10px] font-mono-num font-bold bg-black/30 text-white px-2 py-0.5 rounded-md">
                    R#{playedRounds}
                  </span>
                )}
              </div>

              <div className="p-3">
                <h3 className="font-extrabold text-[#241333] text-sm truncate">
                  {game.name}
                </h3>
                <p className="text-xs text-gray-500 mt-0.5 truncate">
                  {language === 'bn' ? game.subtitleBn : game.subtitleEn}
                </p>

                <div className="mt-3 flex items-center justify-between gap-2">
                  <span
                    className={`text-[10px] font-bold rounded-md px-2 py-1 ${
                      game.mode === 'online'
                        ? 'bg-purple-50 text-purple-700'
                        : 'bg-emerald-50 text-emerald-700'
                    }`}
                  >
                    {game.mode === 'offline'
                      ? language === 'bn'
                        ? 'অফলাইন'
                        : 'Offline'
                      : language === 'bn'
                        ? 'অনলাইন'
                        : 'Online'}
                  </span>
                  {game.enabled ? (
                    <Play size={17} className="text-pink-600 shrink-0" />
                  ) : (
                    <Lock size={16} className="text-gray-400 shrink-0" />
                  )}
                </div>
              </div>
            </button>
          );
        })}
      </div>

      {/* Server Verification Note */}
      <div className="rounded-2xl border border-purple-200 bg-white p-3.5 text-xs text-purple-950/80 flex items-start gap-2.5">
        <ShieldCheck className="w-4 h-4 text-pink-600 shrink-0 mt-0.5" />
        <p className="leading-relaxed">
          {language === 'bn' ? (
            <>
              <strong>সার্ভার সুরক্ষা:</strong> প্রতিটি গেমে ফ্রি প্র্যাকটিস ও কয়েন রাউন্ড খেলা যাবে। কয়েন পুরস্কার ও ব্যালেন্স আপডেট সার্ভার-সাইড অ্যান্টি-চিট যাচাইয়ের মাধ্যমে সম্পন্ন হয়।
            </>
          ) : (
            <>
              <strong>Server Verified:</strong> All games support free practice and coin rounds. Coin rewards and balance updates are validated server-side with anti-cheat cooldown checks.
            </>
          )}
        </p>
      </div>

      {/* Interactive Playable Game Modal */}
      {selectedGame && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white text-[#1E1128] rounded-3xl w-full max-w-md overflow-hidden shadow-2xl border border-purple-200">
            <div
              className={`bg-gradient-to-br ${selectedGame.color} text-white p-5 flex items-center justify-between gap-3`}
            >
              <div className="flex items-center gap-3">
                <span className="text-4xl" aria-hidden="true">
                  {selectedGame.emoji}
                </span>
                <div>
                  <h2 className="font-display text-xl font-black leading-tight">
                    {selectedGame.name}
                  </h2>
                  <p className="text-xs text-white/90">
                    {selectedGame.bn} ·{' '}
                    {selectedGame.mode === 'offline'
                      ? language === 'bn'
                        ? 'অফলাইন চ্যালেঞ্জ'
                        : 'Offline Mode'
                      : language === 'bn'
                        ? 'অনলাইন আর্কেড'
                        : 'Online Mode'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedGame(null)}
                className="min-h-[40px] min-w-[40px] rounded-xl bg-black/20 hover:bg-black/30 flex items-center justify-center text-white"
                aria-label="Close"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 space-y-4">
              {/* Stake / Entry Selector */}
              <div>
                <p className="text-xs font-bold text-purple-950 mb-2">
                  {language === 'bn' ? 'রাউন্ড এন্ট্রি বেছে নিন' : 'Select Round Entry'}
                </p>
                <div className="grid grid-cols-4 gap-2">
                  {([0, 10, 25, 50] as const).map((amt) => (
                    <button
                      key={amt}
                      type="button"
                      disabled={playing}
                      onClick={() => setStake(amt)}
                      className={`min-h-[40px] rounded-xl text-xs font-bold font-mono-num border transition-colors ${
                        stake === amt
                          ? 'bg-gradient-to-r from-purple-700 to-pink-600 text-white border-transparent'
                          : 'bg-[#FAF6FD] text-purple-950 border-purple-200 hover:bg-purple-100'
                      }`}
                    >
                      {amt === 0
                        ? language === 'bn'
                          ? 'ফ্রি'
                          : 'Free'
                        : `${amt} C`}
                    </button>
                  ))}
                </div>
              </div>

              {/* Interactive Choice / Move */}
              <div>
                <p className="text-xs font-bold text-purple-950 mb-2">
                  {language === 'bn' ? 'আপনার চাল নির্বাচন করুন' : 'Pick Your Move'}
                </p>
                <div className="grid grid-cols-3 gap-2">
                  {(language === 'bn' ? selectedGame.choicesBn : selectedGame.choicesEn).map(
                    (label, idx) => (
                      <button
                        key={label}
                        type="button"
                        disabled={playing}
                        onClick={() => setSelectedChoiceIdx(idx)}
                        className={`min-h-[44px] px-2 rounded-xl text-xs font-semibold border transition-colors ${
                          selectedChoiceIdx === idx
                            ? 'bg-[#241333] text-white border-[#241333]'
                            : 'bg-white text-purple-950 border-purple-200 hover:bg-[#FAF6FD]'
                        }`}
                      >
                        {label}
                      </button>
                    )
                  )}
                </div>
              </div>

              {/* Server Outcome Card */}
              {lastResult && (
                <div
                  className={`rounded-2xl border p-3.5 text-xs space-y-1 ${
                    !lastResult.ok
                      ? 'border-rose-200 bg-rose-50 text-rose-900'
                      : lastResult.won
                        ? 'border-emerald-200 bg-emerald-50 text-emerald-950'
                        : 'border-purple-200 bg-[#FAF6FD] text-purple-950'
                  }`}
                >
                  <div className="flex items-center justify-between font-bold">
                    <span className="inline-flex items-center gap-1.5">
                      {lastResult.won ? (
                        <Trophy className="w-4 h-4 text-amber-500" />
                      ) : (
                        <Sparkles className="w-4 h-4 text-pink-600" />
                      )}
                      <span>
                        {!lastResult.ok
                          ? language === 'bn'
                            ? 'খেলা শুরু করা যায়নি'
                            : 'Could Not Start Round'
                          : lastResult.won
                            ? language === 'bn'
                              ? 'দারুণ জয়!'
                              : 'Round Won!'
                            : language === 'bn'
                              ? 'রাউন্ড সম্পন্ন'
                              : 'Round Complete'}
                      </span>
                    </span>
                    {typeof lastResult.coinsAfter === 'number' && (
                      <span className="font-mono-num">
                        {lastResult.coinsAfter.toLocaleString()} Coins
                      </span>
                    )}
                  </div>
                  <p>
                    {!lastResult.ok
                      ? lastResult.error
                      : language === 'bn'
                        ? lastResult.outcomeBn
                        : lastResult.outcomeEn}
                  </p>
                </div>
              )}

              <div className="flex items-center gap-2.5 pt-1">
                <button
                  type="button"
                  disabled={playing}
                  onClick={handlePlay}
                  className="flex-1 min-h-[46px] rounded-xl bg-gradient-to-r from-purple-700 to-pink-600 text-white text-sm font-bold flex items-center justify-center gap-2 hover:opacity-95 disabled:opacity-60"
                >
                  {lastResult ? <RotateCcw className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                  <span>
                    {playing
                      ? language === 'bn'
                        ? 'খেলা চলছে...'
                        : 'Playing...'
                      : lastResult
                        ? language === 'bn'
                          ? 'আবার খেলুন'
                          : 'Play Again'
                        : language === 'bn'
                          ? selectedGame.actionLabelBn
                          : selectedGame.actionLabelEn}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedGame(null)}
                  className="min-h-[46px] px-5 rounded-xl border border-purple-200 bg-[#FAF6FD] text-xs font-bold text-purple-950"
                >
                  {language === 'bn' ? 'বন্ধ করুন' : 'Close'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
