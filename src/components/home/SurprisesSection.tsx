import { useEffect, useMemo, useState, useSyncExternalStore } from 'react';
import {
  CalendarHeart,
  Check,
  Copy,
  Flame,
  MailOpen,
  MessageCircle,
  Music,
  PartyPopper,
  RotateCcw,
  Square,
  Wind,
} from 'lucide-react';
import { Section } from '@/src/components/layout';
import { Button, Card, Heading } from '@/src/components/ui';
import { surpriseFortunes } from '@/src/data/homepage';
import { cn } from '@/src/lib/cn';
import { launchConfetti, launchConfettiFromElement } from '@/src/lib/confetti';
import { buildWhatsAppShareUrl, copyToClipboard } from '@/src/lib/share';
import {
  isMelodyPlaying,
  playBirthdayMelody,
  playCandleBlow,
  playCandleRelight,
  playCandleWishFanfare,
  playSoftChime,
  playSurpriseChime,
  stopBirthdayMelody,
  subscribeMelody,
} from '@/src/lib/sound';

function getDefaultBirthdayInput(): string {
  const target = new Date();
  target.setDate(target.getDate() + 30);
  const year = target.getFullYear();
  const month = String(target.getMonth() + 1).padStart(2, '0');
  const day = String(target.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

interface CountdownParts {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  isToday: boolean;
}

function computeCountdown(dateString: string): CountdownParts {
  const [y, m, d] = dateString.split('-').map(Number);
  if (!y || !m || !d) {
    return { days: 0, hours: 0, minutes: 0, seconds: 0, isToday: false };
  }

  const now = new Date();
  const isToday = now.getMonth() + 1 === m && now.getDate() === d;
  if (isToday) {
    return { days: 0, hours: 0, minutes: 0, seconds: 0, isToday: true };
  }

  let target = new Date(now.getFullYear(), m - 1, d, 0, 0, 0, 0);
  if (target.getTime() <= now.getTime()) {
    target = new Date(now.getFullYear() + 1, m - 1, d, 0, 0, 0, 0);
  }

  const diffMs = Math.max(0, target.getTime() - now.getTime());
  const totalSeconds = Math.floor(diffMs / 1000);
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  return { days, hours, minutes, seconds, isToday: false };
}

function InteractiveCakeSvg({
  litCandles,
  onToggleCandle,
}: {
  litCandles: boolean[];
  onToggleCandle: (index: number) => void;
}) {
  const candlePositions = [78, 120, 162];
  const flameClasses = [
    'wb-candle-flame',
    'wb-candle-flame-delayed',
    'wb-candle-flame-slow',
  ];

  return (
    <svg
      viewBox="0 0 240 165"
      className="mx-auto w-full max-w-[260px] select-none"
      role="group"
      aria-label="Interactive birthday cake with three clickable candles"
    >
      <ellipse cx="120" cy="146" rx="88" ry="10" fill="rgba(53,40,58,0.08)" />
      <ellipse
        cx="120"
        cy="141"
        rx="82"
        ry="10"
        fill="#FFFFFF"
        stroke="rgba(53,40,58,0.12)"
        strokeWidth="1.5"
      />

      <rect x="48" y="92" width="144" height="48" rx="12" fill="#FCE4EC" />
      <rect
        x="48"
        y="92"
        width="144"
        height="48"
        rx="12"
        fill="none"
        stroke="rgba(53,40,58,0.08)"
        strokeWidth="1.2"
      />

      <path
        d="M48 104 Q60 116 72 104 Q84 116 96 104 Q108 116 120 104 Q132 116 144 104 Q156 116 168 104 Q180 116 192 104 L192 92 Q192 84 180 84 L60 84 Q48 84 48 92 Z"
        fill="#FFF9F0"
      />
      <path
        d="M52 104 Q60 112 72 104 Q84 112 96 104 Q108 112 120 104 Q132 112 144 104 Q156 112 168 104 Q180 112 188 104"
        fill="none"
        stroke="#E8A0BF"
        strokeWidth="2"
        strokeLinecap="round"
      />

      <circle cx="72" cy="126" r="3.5" fill="#E8A0BF" />
      <circle cx="96" cy="129" r="2.8" fill="#D6AD60" />
      <circle cx="120" cy="125" r="3.8" fill="#C8B6E2" />
      <circle cx="144" cy="129" r="2.8" fill="#D6AD60" />
      <circle cx="168" cy="126" r="3.5" fill="#E8A0BF" />

      {candlePositions.map((x, idx) => {
        const isLit = litCandles[idx];
        return (
          <g
            key={x}
            onClick={() => onToggleCandle(idx)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                onToggleCandle(idx);
              }
            }}
            tabIndex={0}
            role="button"
            aria-label={`Candle ${idx + 1}, ${isLit ? 'lit. Click to blow out' : 'blown out. Click to relight'}`}
            className="cursor-pointer focus:outline-none"
          >
            <rect x={x - 14} y="18" width="28" height="70" fill="transparent" />
            <rect
              x={x - 5}
              y="46"
              width="10"
              height="40"
              rx="4"
              fill={idx === 1 ? '#D6AD60' : '#E8A0BF'}
            />
            <line
              x1={x - 2}
              y1="52"
              x2={x - 2}
              y2="80"
              stroke="rgba(255,255,255,0.45)"
              strokeWidth="1.5"
              strokeLinecap="round"
            />
            <line
              x1={x}
              y1="46"
              x2={x}
              y2="39"
              stroke="#35283A"
              strokeWidth="1.8"
              strokeLinecap="round"
            />
            {isLit ? (
              <g className={flameClasses[idx]}>
                <circle cx={x} cy="29" r="11" fill="rgba(214,173,96,0.22)" />
                <path
                  d={`M${x} 16 C${x + 6} 24 ${x + 6} 35 ${x} 38 C${x - 6} 35 ${x - 6} 24 ${x} 16 Z`}
                  fill="#D6AD60"
                />
                <path
                  d={`M${x} 23 C${x + 3} 28 ${x + 3} 34 ${x} 36 C${x - 3} 34 ${x - 3} 28 ${x} 23 Z`}
                  fill="#FFF9F0"
                />
              </g>
            ) : (
              <path
                d={`M${x} 36 Q${x - 4} 28 ${x + 2} 22`}
                fill="none"
                stroke="rgba(53,40,58,0.28)"
                strokeWidth="1.5"
                strokeLinecap="round"
              />
            )}
          </g>
        );
      })}
    </svg>
  );
}

/**
 * Interactive Birthday Surprises section featuring:
 * Birthday Countdown, Confetti Celebration, Surprise Messages,
 * and the interactive candle-blowing birthday cake.
 */
export function SurprisesSection() {
  const defaultDate = useMemo(() => getDefaultBirthdayInput(), []);
  const [birthdayDate, setBirthdayDate] = useState<string>(defaultDate);
  const [countdown, setCountdown] = useState<CountdownParts>(() =>
    computeCountdown(defaultDate)
  );
  const [litCandles, setLitCandles] = useState<boolean[]>([true, true, true]);
  const [fortuneIndex, setFortuneIndex] = useState<number | null>(null);
  const [copiedFortune, setCopiedFortune] = useState(false);
  const [confettiStatus, setConfettiStatus] = useState<string>(
    'Pick a confetti palette to brighten the page.'
  );

  const melodyPlaying = useSyncExternalStore(
    subscribeMelody,
    isMelodyPlaying,
    () => false
  );
  const allBlownOut = litCandles.every((c) => !c);
  const activeFortune = fortuneIndex !== null ? surpriseFortunes[fortuneIndex] : null;

  useEffect(() => {
    setCountdown(computeCountdown(birthdayDate));
    const timer = window.setInterval(() => {
      setCountdown(computeCountdown(birthdayDate));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [birthdayDate]);

  useEffect(() => {
    if (!copiedFortune) return;
    const timer = window.setTimeout(() => setCopiedFortune(false), 1800);
    return () => window.clearTimeout(timer);
  }, [copiedFortune]);

  const handleToggleCandle = (idx: number) => {
    setLitCandles((prev) => {
      const next = [...prev];
      const wasLit = next[idx];
      next[idx] = !wasLit;
      if (next.every((c) => !c)) {
        playCandleWishFanfare();
        launchConfetti({ count: 95, originY: 0.42, theme: 'bloom', silent: true });
      } else if (wasLit) {
        playCandleBlow();
      } else {
        playCandleRelight();
      }
      return next;
    });
  };

  const handleBlowAll = () => {
    setLitCandles([false, false, false]);
    playCandleWishFanfare();
    launchConfetti({ count: 105, originY: 0.42, theme: 'gold-rose', silent: true });
  };

  const handleRelight = () => {
    playCandleRelight();
    setLitCandles([true, true, true]);
  };

  const handleRevealFortune = (buttonEl: HTMLElement | null) => {
    setFortuneIndex((prev) => {
      let next = Math.floor(Math.random() * surpriseFortunes.length);
      if (surpriseFortunes.length > 1 && next === prev) {
        next = (next + 1) % surpriseFortunes.length;
      }
      return next;
    });
    playSurpriseChime();
    launchConfettiFromElement(buttonEl, 'lavender', 46, true);
  };

  const handleCopyFortune = async () => {
    if (!activeFortune) return;
    const ok = await copyToClipboard(activeFortune.message);
    if (ok) {
      playSoftChime();
      setCopiedFortune(true);
    }
  };

  const handleSetToday = () => {
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, '0');
    const d = String(now.getDate()).padStart(2, '0');
    setBirthdayDate(`${y}-${m}-${d}`);
    launchConfetti({ count: 100, originY: 0.4, theme: 'bloom' });
  };

  return (
    <Section id="surprises" tone="lavender" bordered>
      <Heading
        eyebrow="Birthday Surprises"
        title="Interactive moments made to spark joy"
        description="Count down to the next celebration, throw confetti on demand, reveal surprise notes, or blow out the birthday candles."
        className="mb-10"
      />

      {/* 3 Requested Interactive Surprise Cards */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3 items-stretch mb-8">
        {/* Card 1: Birthday Countdown */}
        <Card tone="default" className="flex flex-col justify-between gap-5 p-6 sm:p-7">
          <div className="flex flex-col gap-3">
            <div className="flex items-center gap-2.5 text-rose-deep">
              <CalendarHeart className="h-5 w-5" aria-hidden="true" />
              <span className="font-sans text-xs font-medium">Live Timer</span>
            </div>
            <h3 className="font-display text-xl font-semibold text-ink">
              Birthday Countdown
            </h3>

            <label className="flex flex-col gap-1.5 text-xs font-medium text-ink-muted">
              Choose a birthday date
              <input
                type="date"
                value={birthdayDate}
                onChange={(event) => {
                  if (event.target.value) setBirthdayDate(event.target.value);
                }}
                className="h-10 rounded-[var(--radius-sm)] border border-line-strong bg-cream px-3 font-sans text-sm text-ink focus:border-rose-deep focus:outline-none"
              />
            </label>

            {countdown.isToday ? (
              <div className="rounded-[var(--radius-md)] bg-soft-pink/70 border border-rose-petal/35 p-4 text-center">
                <p className="font-display text-lg font-semibold text-ink">
                  Happy Birthday Today!
                </p>
                <p className="mt-1 font-sans text-xs text-ink-muted">
                  It is time to celebrate and make a big wish.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-4 gap-2 pt-1 text-center">
                {[
                  { label: 'Days', value: countdown.days },
                  { label: 'Hrs', value: countdown.hours },
                  { label: 'Min', value: countdown.minutes },
                  { label: 'Sec', value: countdown.seconds },
                ].map((unit) => (
                  <div
                    key={unit.label}
                    className="rounded-[var(--radius-sm)] bg-cream border border-line py-2.5 px-1"
                  >
                    <p className="font-display text-lg sm:text-xl font-semibold text-ink tabular-nums leading-none">
                      {String(unit.value).padStart(2, '0')}
                    </p>
                    <p className="mt-1 font-sans text-[11px] text-ink-muted">
                      {unit.label}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="pt-3 border-t border-line">
            <Button
              variant="secondary"
              size="sm"
              className="w-full"
              onClick={handleSetToday}
            >
              Celebrate Today
            </Button>
          </div>
        </Card>

        {/* Card 2: Confetti Celebration */}
        <Card tone="warm" className="flex flex-col justify-between gap-5 p-6 sm:p-7">
          <div className="flex flex-col gap-3">
            <div className="flex items-center gap-2.5 text-gold-deep">
              <PartyPopper className="h-5 w-5" aria-hidden="true" />
              <span className="font-sans text-xs font-medium">Instant Joy</span>
            </div>
            <h3 className="font-display text-xl font-semibold text-ink">
              Confetti Celebration
            </h3>
            <p className="font-sans text-sm leading-relaxed text-ink-muted">
              Shower the screen with pastel ribbons, rose petals, and golden flecks whenever the mood strikes.
            </p>
            <p
              aria-live="polite"
              className="pt-1 font-sans text-[13px] font-medium text-rose-deep"
            >
              {confettiStatus}
            </p>
          </div>

          <div className="flex flex-col gap-2.5 pt-3 border-t border-line">
            <Button
              variant="primary"
              size="sm"
              leftIcon={<PartyPopper className="h-4 w-4 text-gold" />}
              onClick={() => {
                launchConfetti({ count: 95, theme: 'bloom' });
                setConfettiStatus('Bloom confetti shower launched!');
              }}
              className="w-full"
            >
              Throw Confetti
            </Button>
            <div className="grid grid-cols-2 gap-2">
              <Button
                variant="gold"
                size="sm"
                onClick={() => {
                  launchConfetti({ count: 80, theme: 'gold-rose' });
                  setConfettiStatus('Gold & rose shimmer launched!');
                }}
              >
                Gold &amp; Rose
              </Button>
              <Button
                variant="secondary"
                size="sm"
                onClick={() => {
                  launchConfetti({ count: 75, theme: 'lavender' });
                  setConfettiStatus('Lavender drift launched!');
                }}
              >
                Lavender Drift
              </Button>
            </div>
          </div>
        </Card>

        {/* Card 3: Surprise Messages */}
        <Card tone="default" className="flex flex-col justify-between gap-5 p-6 sm:p-7">
          <div className="flex flex-col gap-3">
            <div className="flex items-center gap-2.5 text-rose-deep">
              <MailOpen className="h-5 w-5" aria-hidden="true" />
              <span className="font-sans text-xs font-medium">Mystery Note</span>
            </div>
            <h3 className="font-display text-xl font-semibold text-ink">
              Surprise Messages
            </h3>

            {activeFortune ? (
              <div
                key={activeFortune.id}
                className="wb-reveal rounded-[var(--radius-md)] bg-soft-pink/50 border border-rose-petal/30 p-4 flex flex-col gap-1.5"
              >
                <p className="font-sans text-xs font-medium text-rose-deep">
                  {activeFortune.label}
                </p>
                <p className="font-sans text-sm leading-relaxed text-ink">
                  {activeFortune.message}
                </p>
              </div>
            ) : (
              <p className="font-sans text-sm leading-relaxed text-ink-muted">
                Open a sweet surprise message to brighten your day or tuck into a friend’s birthday card.
              </p>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-line">
            <Button
              variant="rose"
              size="sm"
              leftIcon={<MailOpen className="h-4 w-4" />}
              onClick={(event) => handleRevealFortune(event.currentTarget)}
              className={activeFortune ? 'flex-1' : 'w-full'}
            >
              {activeFortune ? 'Next Surprise' : 'Reveal Message'}
            </Button>

            {activeFortune && (
              <>
                <button
                  type="button"
                  onClick={handleCopyFortune}
                  aria-label="Copy surprise message"
                  className={cn(
                    'inline-flex min-h-10 items-center justify-center rounded-[var(--radius-sm)] px-3 py-2 font-sans text-[13px] font-medium cursor-pointer transition-colors',
                    copiedFortune
                      ? 'bg-ink text-cream'
                      : 'bg-surface border border-line-strong text-ink hover:bg-soft-pink/60'
                  )}
                >
                  {copiedFortune ? (
                    <Check className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    <Copy className="h-4 w-4" aria-hidden="true" />
                  )}
                </button>

                <a
                  href={buildWhatsAppShareUrl(
                    `${activeFortune.message}\n\n— Sent with WishBloom`
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Share surprise message on WhatsApp"
                  className="inline-flex min-h-10 items-center justify-center rounded-[var(--radius-sm)] px-3 py-2 bg-gold/25 border border-gold/55 text-ink hover:bg-gold/35 transition-colors"
                >
                  <MessageCircle className="h-4 w-4 text-gold-deep" aria-hidden="true" />
                </a>
              </>
            )}
          </div>
        </Card>
      </div>

      {/* Interactive Candle Cake Bonus Panel */}
      <Card tone="default" className="p-6 sm:p-8">
        <div className="grid grid-cols-1 gap-8 md:grid-cols-12 md:items-center">
          <div className="md:col-span-6 flex flex-col gap-4">
            <h3 className="font-display text-2xl font-semibold text-ink">
              Make a Wish &amp; Blow Out the Candles
            </h3>
            <p className="font-sans text-sm sm:text-[15px] leading-relaxed text-ink-muted max-w-[46ch]">
              Tap any glowing candle individually or blow all three out together to launch a celebratory confetti wish.
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-1">
              {allBlownOut ? (
                <Button
                  variant="primary"
                  leftIcon={<Flame className="h-4 w-4 text-gold" />}
                  onClick={handleRelight}
                >
                  Relight Candles
                </Button>
              ) : (
                <>
                  <Button
                    variant="primary"
                    leftIcon={<Wind className="h-4 w-4" />}
                    onClick={handleBlowAll}
                  >
                    Blow Out Candles
                  </Button>
                  <Button
                    variant="ghost"
                    leftIcon={<RotateCcw className="h-4 w-4" />}
                    onClick={handleRelight}
                  >
                    Relight All
                  </Button>
                </>
              )}

              <Button
                variant={melodyPlaying ? 'rose' : 'secondary'}
                leftIcon={
                  melodyPlaying ? (
                    <Square className="h-3.5 w-3.5" />
                  ) : (
                    <Music className="h-4 w-4 text-rose-deep" />
                  )
                }
                onClick={() => {
                  if (melodyPlaying) {
                    stopBirthdayMelody();
                  } else {
                    playBirthdayMelody();
                  }
                }}
              >
                {melodyPlaying ? 'Stop Tune' : 'Play Birthday Tune'}
              </Button>
            </div>
          </div>

          <div className="md:col-span-6 rounded-[var(--radius-lg)] bg-cream py-6 px-4 border border-line text-center">
            <InteractiveCakeSvg
              litCandles={litCandles}
              onToggleCandle={handleToggleCandle}
            />
            {allBlownOut ? (
              <p
                aria-live="polite"
                className="wb-reveal mt-3 font-display text-lg font-semibold text-rose-deep"
              >
                Your birthday wish is on its way!
              </p>
            ) : (
              <p
                aria-live="polite"
                className="mt-3 font-sans text-[13px] text-ink-muted tabular-nums"
              >
                {litCandles.filter(Boolean).length} of 3 candles glowing
              </p>
            )}
          </div>
        </div>
      </Card>
    </Section>
  );
}
