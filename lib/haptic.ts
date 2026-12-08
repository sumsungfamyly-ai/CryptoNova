// Telegram haptic feedback helpers. Silently no-op outside Telegram.
const hf = () => (typeof window !== "undefined" ? (window as any).Telegram?.WebApp?.HapticFeedback : undefined);

export const haptic = {
  tap: (style: "light" | "medium" | "heavy" | "rigid" | "soft" = "light") => { try { hf()?.impactOccurred(style); } catch { /* ignore */ } },
  select: () => { try { hf()?.selectionChanged(); } catch { /* ignore */ } },
  ok: () => { try { hf()?.notificationOccurred("success"); } catch { /* ignore */ } },
  err: () => { try { hf()?.notificationOccurred("error"); } catch { /* ignore */ } },
};
