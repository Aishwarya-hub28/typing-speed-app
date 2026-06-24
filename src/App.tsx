import { useCallback, useEffect, useMemo, useRef, useState } from "react";

type Duration = 15 | 30 | 60 | 120;

const SAMPLE_TEXTS: string[] = [
  "the quick brown fox jumps over the lazy dog while a curious cat watches from the windowsill with bright amber eyes and a flicking tail",
  "code is poetry written for machines but read by humans so write it with care clarity and a touch of rhythm that makes the logic feel inevitable",
  "she opened the heavy wooden door and stepped into a quiet garden where the air smelled of lavender and the only sound was the soft hum of bees",
  "a great city is not built of stone and glass but of the small daily kindnesses that pass between strangers who will never meet again",
  "the waves crashed against the rocks as the sun dipped below the horizon painting the sky in shades of orange pink and deep violet",
  "every expert was once a beginner who refused to give up when the work felt slow and the progress was invisible to everyone but themselves",
];

function pickText(exclude?: string): string {
  let t = SAMPLE_TEXTS[Math.floor(Math.random() * SAMPLE_TEXTS.length)];
  if (exclude && SAMPLE_TEXTS.length > 1) {
    while (t === exclude) {
      t = SAMPLE_TEXTS[Math.floor(Math.random() * SAMPLE_TEXTS.length)];
    }
  }
  return t;
}

interface CharState {
  char: string;
  status: "pending" | "correct" | "incorrect";
}

export default function App() {
  const [duration, setDuration] = useState<Duration>(30);
  const [text, setText] = useState<string>(() => pickText());
  const [typed, setTyped] = useState<string>("");
  const [startedAt, setStartedAt] = useState<number | null>(null);
  const [endedAt, setEndedAt] = useState<number | null>(null);
  const [now, setNow] = useState<number>(() => Date.now());
  const [shakeKey, setShakeKey] = useState(0);
  const [focused, setFocused] = useState(false);

  const inputRef = useRef<HTMLInputElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const activeCharRef = useRef<HTMLSpanElement | null>(null);

  const finished = endedAt !== null;
  const running = startedAt !== null && !finished;

  // Tick clock while running
  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => setNow(Date.now()), 100);
    return () => window.clearInterval(id);
  }, [running]);

  // Auto-finish when timer hits zero
  useEffect(() => {
    if (!running || startedAt === null) return;
    const elapsed = (now - startedAt) / 1000;
    if (elapsed >= duration) {
      setEndedAt(startedAt + duration * 1000);
    }
  }, [now, running, startedAt, duration]);

  // Auto-focus on mount and after reset
  useEffect(() => {
    inputRef.current?.focus();
  }, [text, finished]);

  // Build char states
  const charStates: CharState[] = useMemo(() => {
    return text.split("").map((char, i) => {
      let status: CharState["status"] = "pending";
      if (i < typed.length) {
        status = typed[i] === char ? "correct" : "incorrect";
      }
      return { char, status };
    });
  }, [text, typed]);

  const correctCount = useMemo(
    () => charStates.reduce((acc, c) => acc + (c.status === "correct" ? 1 : 0), 0),
    [charStates]
  );
  const incorrectCount = useMemo(
    () => charStates.reduce((acc, c) => acc + (c.status === "incorrect" ? 1 : 0), 0),
    [charStates]
  );

  const elapsedSec = startedAt ? Math.min(duration, (now - startedAt) / 1000) : 0;
  const wpm = elapsedSec > 0 ? Math.round((correctCount / 5) / (elapsedSec / 60)) : 0;
  const accuracy =
    typed.length === 0 ? 100 : Math.max(0, Math.round((correctCount / typed.length) * 100));

  const remaining = Math.max(0, Math.ceil(duration - elapsedSec));

  // Auto-scroll to keep active char in view
  useEffect(() => {
    if (activeCharRef.current && containerRef.current) {
      const el = activeCharRef.current;
      const container = containerRef.current;
      const elTop = el.offsetTop;
      // Keep caret on the second visible line
      const lineHeight = parseFloat(getComputedStyle(el).lineHeight || "32");
      const targetScroll = Math.max(0, elTop - lineHeight);
      container.scrollTo({ top: targetScroll, behavior: "smooth" });
    }
  }, [typed]);

  const handleChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      if (finished) return;
      const value = e.target.value;
      if (value.length > text.length) return;

      if (startedAt === null && value.length > 0) {
        setStartedAt(Date.now());
      }

      // Detect newly added incorrect char for shake
      if (value.length > typed.length) {
        const idx = value.length - 1;
        if (value[idx] !== text[idx]) {
          setShakeKey((k) => k + 1);
        }
      }

      setTyped(value);

      // Finish early if all chars correct
      if (value.length === text.length && value === text) {
        const end = startedAt ? Date.now() : Date.now();
        setEndedAt(end);
      }
    },
    [finished, startedAt, text, typed.length]
  );

  const reset = useCallback(
    (newDuration?: Duration, newText?: string) => {
      setTyped("");
      setStartedAt(null);
      setEndedAt(null);
      setNow(Date.now());
      setDuration(newDuration ?? duration);
      setText(newText ?? pickText(text));
      // refocus
      setTimeout(() => inputRef.current?.focus(), 0);
    },
    [duration, text]
  );

  const handleDurationChange = (d: Duration) => {
    if (d === duration && !finished) return;
    reset(d);
  };

  const handleContainerClick = () => {
    inputRef.current?.focus();
  };

  // Keyboard: Tab should not leave focus unless shift+tab on first control
  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Tab") {
      // allow normal tab behavior
    }
  };

  return (
    <div className="min-h-screen flex flex-col">
      {/* Header */}
      <header className="px-6 md:px-10 pt-8 pb-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#8b5cf6] to-[#ec4899] flex items-center justify-center shadow-lg shadow-[#8b5cf6]/25">
            <svg viewBox="0 0 24 24" className="w-5 h-5 text-[#0f1115]" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <path d="M13 2 3 14h7l-1 8 10-12h-7l1-8z" />
            </svg>
          </div>
          <div>
            <h1 className="text-lg md:text-xl font-bold tracking-tight">SwiftType</h1>
            <p className="text-xs text-[#8b85a8] -mt-0.5">Test your typing speed</p>
          </div>
        </div>

        {/* Duration selector */}
        <div className="flex items-center gap-1 bg-white/70 backdrop-blur border border-[#8b5cf6]/15 rounded-xl p-1 shadow-sm">
          {([15, 30, 60, 120] as Duration[]).map((d) => (
            <button
              key={d}
              onClick={() => handleDurationChange(d)}
              className={`px-3 md:px-4 py-1.5 text-sm font-medium rounded-lg transition-all ${
                duration === d
                  ? "bg-[#8b5cf6] text-white shadow-md shadow-[#8b5cf6]/35"
                  : "text-[#8b85a8] hover:text-[#2a2540] hover:bg-[#f3f0ff]"
              }`}
            >
              {d}s
            </button>
          ))}
        </div>
      </header>

      {/* Main */}
      <main className="flex-1 flex items-center justify-center px-4 md:px-6 pb-10">
        <div className="w-full max-w-4xl">
          {/* Live stats bar */}
          <div className="flex items-center justify-between mb-6 px-1">
            <div className="flex items-center gap-6">
              <Stat label="WPM" value={wpm} accent />
              <Stat label="Accuracy" value={`${accuracy}%`} />
              <Stat
                label="Time"
                value={running || finished ? `${remaining}s` : `${duration}s`}
              />
            </div>
            <div className="hidden md:flex items-center gap-4 text-xs text-[#8b85a8]">
              <span>
                <span className="inline-block w-2 h-2 rounded-full bg-[#10b981] mr-1.5 align-middle" />
                correct
              </span>
              <span>
                <span className="inline-block w-2 h-2 rounded-full bg-[#ef4444] mr-1.5 align-middle" />
                wrong
              </span>
              <span>
                <span className="inline-block w-2 h-2 rounded-full bg-[#8b85a8] mr-1.5 align-middle" />
                pending
              </span>
            </div>
          </div>

          {/* Typing area */}
          {!finished ? (
            <div
              ref={containerRef}
              onClick={handleContainerClick}
              className="focus-glow relative bg-white/70 backdrop-blur border border-[#8b5cf6]/15 rounded-2xl p-6 md:p-10 cursor-text transition-all shadow-xl shadow-[#8b5cf6]/5"
              style={{
                height: "11rem",
                overflowY: "hidden",
                lineHeight: "2.25rem",
                fontSize: "1.4rem",
                letterSpacing: "0.01em",
              }}
            >
              <div
                key={shakeKey}
                className={shakeKey > 0 ? "shake" : ""}
              >
                <p className="font-mono select-none whitespace-pre-wrap break-words">
                  {charStates.map((c, i) => {
                    const isActive = i === typed.length;
                    return (
                      <span
                        key={i}
                        ref={isActive ? activeCharRef : undefined}
                        className={`relative ${
                          c.status === "correct"
                            ? "text-[#2a2540]"
                            : c.status === "incorrect"
                            ? "text-[#ef4444] bg-[#ef4444]/15 rounded-sm"
                            : "text-[#8b85a8]"
                        }`}
                      >
                        {c.char === " " && c.status === "incorrect" ? "·" : c.char}
                        {isActive && (
                          <span
                            className={`absolute left-0 top-1/2 -translate-y-1/2 -translate-x-[2px] w-[2px] h-[1.6rem] rounded-full bg-[#8b5cf6] ${
                              running || typed.length > 0 ? "" : "caret-blink"
                            }`}
                            style={{
                              boxShadow: "0 0 12px rgba(139,92,246,0.7)",
                            }}
                          />
                        )}
                      </span>
                    );
                  })}
                </p>
              </div>

              {/* Hidden input */}
              <input
                ref={inputRef}
                type="text"
                value={typed}
                onChange={handleChange}
                onKeyDown={handleKeyDown}
                onFocus={() => setFocused(true)}
                onBlur={() => setFocused(false)}
                disabled={finished}
                autoComplete="off"
                autoCorrect="off"
                autoCapitalize="off"
                spellCheck={false}
                aria-label="Typing input"
                className="absolute opacity-0 pointer-events-none w-0 h-0"
              />

              {!focused && typed.length === 0 && (
                <div className="absolute inset-0 flex items-end justify-center pointer-events-none">
                  <span className="text-sm text-[#8b85a8] mb-3 fade-up">
                    Click here or start typing to begin
                  </span>
                </div>
              )}
            </div>
          ) : (
            <ResultsCard
              wpm={wpm}
              accuracy={accuracy}
              correct={correctCount}
              incorrect={incorrectCount}
              duration={duration}
              onRestart={() => reset()}
            />
          )}

          {/* Footer actions */}
          {!finished && (
            <div className="flex items-center justify-between mt-5 px-1">
              <p className="text-xs text-[#8b85a8]">
                Tip: just start typing — the timer begins on your first keystroke.
              </p>
              <button
                onClick={() => reset()}
                className="flex items-center gap-2 text-sm text-[#8b85a8] hover:text-[#2a2540] transition-colors group"
              >
                <svg
                  viewBox="0 0 24 24"
                  className="w-4 h-4 group-hover:rotate-180 transition-transform duration-500"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M3 12a9 9 0 1 0 3-6.7L3 8" />
                  <path d="M3 3v5h5" />
                </svg>
                New text
              </button>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}

function Stat({
  label,
  value,
  accent = false,
}: {
  label: string;
  value: string | number;
  accent?: boolean;
}) {
  return (
    <div className="flex flex-col">
      <span className="text-[10px] uppercase tracking-widest text-[#5a6275] font-semibold">
        {label}
      </span>
      <span
        className={`text-2xl md:text-3xl font-bold tabular-nums ${
          accent ? "text-[#8b5cf6]" : "text-[#2a2540]"
        }`}
      >
        {value}
      </span>
    </div>
  );
}

function ResultsCard({
  wpm,
  accuracy,
  correct,
  incorrect,
  duration,
  onRestart,
}: {
  wpm: number;
  accuracy: number;
  correct: number;
  incorrect: number;
  duration: number;
  onRestart: () => void;
}) {
  const grade =
    wpm >= 80 ? "Lightning" : wpm >= 60 ? "Fast" : wpm >= 40 ? "Steady" : wpm >= 20 ? "Warming up" : "Keep practicing";
  const gradeColor =
    wpm >= 60 ? "text-[#10b981]" : wpm >= 40 ? "text-[#8b5cf6]" : "text-[#2a2540]";

  return (
    <div className="fade-up bg-white/80 backdrop-blur border border-[#8b5cf6]/15 rounded-2xl p-8 md:p-10 shadow-xl shadow-[#8b5cf6]/5">
      <div className="text-center mb-8">
        <p className="text-xs uppercase tracking-widest text-[#5a6275] font-semibold mb-2">
          Test complete
        </p>
        <p className={`text-2xl font-bold ${gradeColor}`}>{grade}</p>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
        <ResultStat label="WPM" value={wpm} highlight />
        <ResultStat label="Accuracy" value={`${accuracy}%`} highlight />
        <ResultStat label="Correct" value={correct} />
        <ResultStat label="Errors" value={incorrect} />
      </div>

      {/* Accuracy bar */}
      <div className="mb-8">
        <div className="flex justify-between text-xs text-[#5a6275] mb-2">
          <span>Character breakdown</span>
          <span>
            {correct + incorrect} chars in {duration}s
          </span>
        </div>
        <div className="h-2 bg-[#f3f0ff] rounded-full overflow-hidden flex">
          <div
            className="bg-[#8b5cf6] transition-all"
            style={{
              width: `${correct + incorrect > 0 ? (correct / (correct + incorrect)) * 100 : 0}%`,
            }}
          />
          <div
            className="bg-[#ef4444] transition-all"
            style={{
              width: `${correct + incorrect > 0 ? (incorrect / (correct + incorrect)) * 100 : 0}%`,
            }}
          />
        </div>
      </div>

      <div className="flex flex-col sm:flex-row gap-3 justify-center">
        <button
          onClick={onRestart}
          className="px-6 py-3 bg-[#8b5cf6] hover:bg-[#7c3aed] text-white font-semibold rounded-xl transition-all shadow-lg shadow-[#8b5cf6]/35 hover:shadow-[#8b5cf6]/55 hover:-translate-y-0.5"
        >
          Try Again
        </button>
        <button
          onClick={onRestart}
          className="px-6 py-3 bg-[#f3f0ff] hover:bg-[#e9e3ff] text-[#2a2540] font-medium rounded-xl transition-all border border-[#8b5cf6]/15"
        >
          New Text
        </button>
      </div>
    </div>
  );
}

function ResultStat({
  label,
  value,
  highlight = false,
}: {
  label: string;
  value: string | number;
  highlight?: boolean;
}) {
  return (
    <div
      className={`rounded-xl p-4 text-center ${
        highlight
          ? "bg-gradient-to-br from-[#8b5cf6]/15 to-[#ec4899]/10 border border-[#8b5cf6]/25"
          : "bg-[#f3f0ff] border border-[#8b5cf6]/10"
      }`}
    >
      <div className="text-[10px] uppercase tracking-widest text-[#5a6275] font-semibold mb-1">
        {label}
      </div>
      <div
        className={`text-3xl font-bold tabular-nums ${
          highlight ? "text-[#8b5cf6]" : "text-[#2a2540]"
        }`}
      >
        {value}
      </div>
    </div>
  );
}