"use client";
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";

/**
 * Minimal launch screen: monochrome monospace wordmark only.
 *  1. letters appear one by one as random "cipher" glyphs and lock into CRYPTONOVA
 *  2. a hairline progress line + zero-padded counter follow the real loading stages
 *  3. on completion the letters part and lift away, the screen fades into the app
 */
type Props = { progress: number; stage: string; error?: string; onRetry?: () => void; theme?: "light" | "dark" };

const WORD = "CRYPTONOVA";
const GLYPHS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789#$%&*+=<>/";
const EASE = [0.22, 1, 0.36, 1] as const;

function reducedMotion() {
  try { return window.matchMedia("(prefers-reduced-motion: reduce)").matches; } catch { return false; }
}

/** Cipher reveal: each letter scrambles for a moment, then locks. */
function useDecode(word: string) {
  const [state, setState] = useState(() => word.split("").map(() => ({ ch: " ", lock: false, on: false })));
  useEffect(() => {
    if (reducedMotion()) { setState(word.split("").map((ch) => ({ ch, lock: true, on: true }))); return; }
    const t0 = performance.now();
    let raf = 0, last = 0;
    const tick = (t: number) => {
      const e = t - t0;
      if (t - last > 45) { // ~22 glyph changes per second feels like a terminal, not a flicker
        last = t;
        let all = true;
        setState(word.split("").map((ch, i) => {
          const appear = 150 + i * 55, lock = 650 + i * 85;
          if (e < appear) { all = false; return { ch: " ", lock: false, on: false }; }
          if (e >= lock) return { ch, lock: true, on: true };
          all = false;
          return { ch: GLYPHS[(Math.random() * GLYPHS.length) | 0], lock: false, on: true };
        }));
        if (all) return;
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [word]);
  return state;
}

/** Follows the real progress and trickles forward a little so it never looks frozen. */
function useSmooth(target: number) {
  const [v, setV] = useState(0);
  const cur = useRef(0); const tgt = useRef(target); const since = useRef(0);
  useEffect(() => { tgt.current = target; since.current = performance.now(); }, [target]);
  useEffect(() => {
    let raf = 0;
    const tick = () => {
      const t = tgt.current;
      const goal = t >= 1 ? 1 : Math.min(0.96, t + 0.12 * (1 - Math.exp(-(performance.now() - since.current) / 2000)));
      cur.current += (goal - cur.current) * (t >= 1 ? 0.18 : 0.07);
      if (t >= 1 && 1 - cur.current < 0.003) cur.current = 1;
      setV(cur.current);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);
  return v;
}

export default function Loader({ progress, stage, error, onRetry, theme = "dark" }: Props) {
  const letters = useDecode(WORD);
  const p = useSmooth(progress);
  const done = progress >= 1 && !error;
  const dark = theme === "dark";
  const bg = dark ? "#0A0A0B" : "#FAFAFA", ink = dark ? "#F5F5F5" : "#0A0A0B";
  const mid = (WORD.length - 1) / 2;

  return (
    <motion.div className="fixed inset-0 z-[80] select-none font-mono" style={{ background: bg, color: ink }}
      exit={{ opacity: 0, transition: { duration: 0.5, ease: EASE } }}>
      <div className="h-full flex flex-col items-center justify-center px-6" style={{ paddingBottom: "6vh" }}>

        {/* wordmark */}
        <div className="relative flex items-center" aria-label="CryptoNOVA">
          {letters.map((l, i) => {
            const fromCenter = i - mid;
            return (
              <motion.span key={i} className="inline-block text-center text-[26px] sm:text-[30px] font-medium"
                style={{ width: "1.05em" }}
                initial={{ opacity: 0, y: 10, filter: "blur(4px)" }}
                animate={done
                  ? { opacity: 0, y: -14, x: fromCenter * 6, filter: "blur(3px)" }
                  : { opacity: l.on ? (l.lock ? 1 : 0.32) : 0, y: 0, x: 0, filter: "blur(0px)" }}
                transition={done
                  ? { duration: 0.55, ease: EASE, delay: Math.abs(fromCenter) * 0.035 }
                  : { duration: 0.35, ease: EASE }}>
                {l.ch === " " ? "\u00A0" : l.ch}
              </motion.span>
            );
          })}
          {/* terminal caret, blinks until the word is decoded */}
          <motion.span className="absolute -right-4 top-1/2 -translate-y-1/2 w-[2px] h-[26px]" style={{ background: ink }}
            animate={letters.every((l) => l.lock) ? { opacity: 0 } : { opacity: [1, 1, 0, 0] }}
            transition={letters.every((l) => l.lock) ? { duration: 0.3 } : { duration: 0.9, repeat: Infinity, times: [0, 0.5, 0.5, 1] }} />
        </div>

        <motion.div className="mt-4 text-[10px] tracking-[0.42em] uppercase" style={{ color: ink, opacity: 0.4 }}
          initial={{ opacity: 0, letterSpacing: "0.2em" }} animate={done ? { opacity: 0 } : { opacity: 0.4, letterSpacing: "0.42em" }}
          transition={{ delay: done ? 0 : 1.3, duration: 0.9, ease: EASE }}>
          Digital assets · Demo
        </motion.div>

        {error ? (
          <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, ease: EASE }} className="mt-12 text-center max-w-xs">
            <div className="text-[12px] leading-relaxed" style={{ opacity: 0.75 }}>{error}</div>
            {onRetry && (
              <button onClick={onRetry} className="mt-5 px-5 py-2 text-[12px] tracking-[0.2em] uppercase rounded-full press" style={{ border: `1px solid ${ink}33` }}>Try again</button>
            )}
          </motion.div>
        ) : (
          <motion.div className="mt-12 w-[168px]" initial={{ opacity: 0 }} animate={done ? { opacity: 0, y: 6 } : { opacity: 1 }} transition={{ delay: done ? 0.1 : 0.9, duration: 0.5, ease: EASE }}>
            <div className="relative h-px overflow-hidden" style={{ background: `${ink}1f` }}>
              <div className="absolute inset-0 origin-left" style={{ background: ink, transform: `scaleX(${p})` }} />
            </div>
            <div className="mt-3 flex items-center justify-between text-[10px] tracking-[0.12em]" style={{ opacity: 0.5 }}>
              <div className="relative h-3.5 flex-1 overflow-hidden">
                <AnimatePresence mode="wait" initial={false}>
                  <motion.span key={stage} className="absolute left-0 lowercase whitespace-nowrap" initial={{ y: 8, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: -8, opacity: 0 }} transition={{ duration: 0.22, ease: EASE }}>{stage}</motion.span>
                </AnimatePresence>
              </div>
              <span className="tabular-nums">{String(Math.round(p * 100)).padStart(3, "0")}</span>
            </div>
          </motion.div>
        )}
      </div>
    </motion.div>
  );
}
