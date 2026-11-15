// Tiny WebAudio sound effects (off by default; toggled in Profile -> Sound effects).
let ctx: any = null;

export const soundOn = (): boolean => { try { return localStorage.getItem("nova_sound") === "1"; } catch { return false; } };
export const setSound = (v: boolean) => { try { localStorage.setItem("nova_sound", v ? "1" : "0"); } catch { /* ignore */ } };

export function play(kind: "tap" | "ok" | "err") {
  if (typeof window === "undefined" || !soundOn()) return;
  try {
    const AC = (window as any).AudioContext || (window as any).webkitAudioContext;
    if (!AC) return;
    ctx = ctx || new AC();
    const seq: number[][] = kind === "ok" ? [[660, 0], [880, 0.09]] : kind === "err" ? [[220, 0]] : [[520, 0]];
    for (const [f, d] of seq) {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = "sine"; o.frequency.value = f;
      g.gain.setValueAtTime(0.0001, ctx.currentTime + d);
      g.gain.exponentialRampToValueAtTime(0.07, ctx.currentTime + d + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + d + 0.14);
      o.connect(g); g.connect(ctx.destination);
      o.start(ctx.currentTime + d); o.stop(ctx.currentTime + d + 0.16);
    }
  } catch { /* ignore */ }
}
