"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Home as HomeIcon, LineChart, User as UserIcon, Wallet as WalletIcon, History as HistoryIcon } from "lucide-react";
import { api, login, tg } from "../lib/api";
import { setLang } from "../lib/i18n";
import { play } from "../lib/sound";
import { haptic } from "../lib/haptic";
import Toaster from "./Toaster";
import Loader from "./Loader";
import { ReceiveSheet, SendSheet, SwapSheet } from "./screens";
import { EASE, SPRING } from "./ui";
import { Activity, AssetSheet, Home, Markets, NotificationsSheet, Profile, TxSheet, WalletScreen } from "./views";

const TABS: [string, string, any][] = [["home", "Home", HomeIcon], ["markets", "Markets", LineChart], ["wallet", "Wallet", WalletIcon], ["activity", "History", HistoryIcon], ["profile", "Profile", UserIcon]];
type Theme = "light" | "dark";
const MIN_SPLASH_MS = 2400; // let the launch animation play out even on fast connections
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

// Only opacity + transform: both run on the GPU, so tab switches stay at 60 fps even on older phones.
const pageVariants = {
  enter: (d: number) => ({ opacity: 0, x: d * 16 }),
  center: { opacity: 1, x: 0, transition: { duration: 0.32, ease: EASE } },
  exit: (d: number) => ({ opacity: 0, x: d * -10, transition: { duration: 0.14, ease: EASE } }),
};

export default function App() {
  const [ready, setReady] = useState(false); const [fatal, setFatal] = useState("");
  const [boot, setBoot] = useState({ p: 0.04, stage: "Connecting to Telegram…" });
  const [splash, setSplash] = useState(true);
  const [tab, setTabRaw] = useState<string>(() => { try { const p = new URLSearchParams(window.location.search).get("tab"); return p && TABS.some((x) => x[0] === p) ? p : "home"; } catch { return "home"; } });
  const dir = useRef(1);
  const tabRef = useRef(tab); tabRef.current = tab;
  const setTab = useCallback((k: string) => {
    const cur = tabRef.current;
    if (cur === k) return;
    dir.current = TABS.findIndex((x) => x[0] === k) >= TABS.findIndex((x) => x[0] === cur) ? 1 : -1;
    haptic.select();
    try { window.scrollTo({ top: 0, behavior: "smooth" }); } catch { /* ignore */ }
    setTabRaw(k);
  }, []);
  const [sheet, setSheet] = useState<any>(null); const [me, setMe] = useState<any>(null);
  const [pf, setPf] = useState<any>(null); const [txs, setTxs] = useState<any[] | null>(null); const [assets, setAssets] = useState<any[] | null>(null);
  const [notifs, setNotifs] = useState<any[]>([]); const [seen, setSeen] = useState(0);
  const [theme, setTheme] = useState<Theme>(() => {
    let t: Theme = tg()?.colorScheme === "light" ? "light" : "dark";
    try { const s = localStorage.getItem("nova_theme"); if (s === "light" || s === "dark") t = s; } catch { /* ignore */ }
    return t;
  });
  const changeTheme = (t: Theme) => { setTheme(t); try { localStorage.setItem("nova_theme", t); } catch { /* ignore */ } };

  useEffect(() => {
    const r = document.documentElement;
    r.classList.add("nova-app", "theme-fade");
    r.dataset.theme = theme;
    const c = theme === "dark" ? "#0A0A0B" : "#FAFAFA";
    try { tg()?.setHeaderColor?.(c); tg()?.setBackgroundColor?.(c); } catch { /* ignore */ }
    const id = setTimeout(() => r.classList.remove("theme-fade"), 500);
    return () => clearTimeout(id);
  }, [theme]);

  const reload = useCallback(async () => {
    const [p, t, a, m, n] = await Promise.all([api("/portfolio"), api("/transactions?limit=20"), api("/assets"), api("/users/me"), api("/notifications").catch(() => [])]);
    setPf(p); setTxs(t); setAssets(a); setMe(m); setNotifs(Array.isArray(n) ? n : []);
    if (m.language) setLang(m.language);
  }, []);

  useEffect(() => {
    (async () => {
      const t0 = performance.now();
      try {
        try { setSeen(Number(localStorage.getItem("nova_seen") || 0)); } catch { /* ignore */ }
        tg()?.ready(); tg()?.expand();
        await sleep(350);
        setBoot({ p: 0.22, stage: "Signing in securely…" });
        await login();
        setBoot({ p: 0.48, stage: "Loading your portfolio…" });
        await reload();
        setBoot({ p: 0.82, stage: "Syncing markets…" });
        await sleep(Math.max(0, MIN_SPLASH_MS - (performance.now() - t0)));
        setBoot({ p: 1, stage: "Welcome aboard!" });
        await sleep(650); // letters part and lift away
        haptic.ok();
        setReady(true); setSplash(false);
      } catch (e: any) {
        haptic.err();
        setFatal(e.message === "not_in_telegram" ? "Please open CryptoNOVA from Telegram." : "Could not sign in. Please reopen the app.");
      }
    })();
  }, [reload]);

  const unseen = notifs.filter((n: any) => new Date(n.created_at).getTime() > seen).length;
  const open = (s: any) => {
    if (s === "notifications") { const now = Date.now(); setSeen(now); try { localStorage.setItem("nova_seen", String(now)); } catch { /* ignore */ } }
    haptic.tap();
    setSheet(s);
  };

  return (
    <>
      {ready && (
        <motion.div className="max-w-xl mx-auto px-5 pt-5 safe-b" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.5, ease: EASE }}>
          <AnimatePresence mode="wait" custom={dir.current} initial={false}>
            <motion.div key={tab} custom={dir.current} variants={pageVariants} initial="enter" animate="center" exit="exit">
              {tab === "home" && <Home me={me} pf={pf} assets={assets} txs={txs} go={setTab} open={open} unseen={unseen} />}
              {tab === "markets" && <Markets open={open} />}
              {tab === "wallet" && <WalletScreen pf={pf} txs={txs} assets={assets} go={setTab} open={open} me={me} />}
              {tab === "activity" && <Activity open={open} />}
              {tab === "profile" && <Profile me={me} pf={pf} theme={theme} setTheme={changeTheme} />}
            </motion.div>
          </AnimatePresence>

          <motion.nav className="fixed bottom-0 inset-x-0 z-30 nav-island" style={{ paddingBottom: "env(safe-area-inset-bottom, 0px)" }}
            initial={{ y: 80 }} animate={{ y: 0 }} transition={{ ...SPRING, delay: 0.2 }}>
            <div className="max-w-xl mx-auto grid grid-cols-5 px-2">
              {TABS.map(([k, l, I]) => {
                const on = tab === k;
                return (
                  <button key={k} onClick={() => { setTab(k); play("tap"); }} aria-current={on ? "page" : undefined} className="relative h-[60px] flex flex-col items-center justify-center gap-1 text-[10px] press">
                    {on && <motion.span layoutId="navdot" className="absolute top-0 h-[2px] w-6 rounded-full bg-ink" transition={SPRING} />}
                    <I size={20} strokeWidth={on ? 2.2 : 1.7} className={`transition-colors duration-200 ${on ? "text-ink" : "text-mute"}`} />
                    <span className={`leading-none transition-colors duration-200 ${on ? "text-ink font-medium" : "text-mute"}`}>{l}</span>
                  </button>
                );
              })}
            </div>
          </motion.nav>

          <SendSheet show={sheet === "send"} onClose={() => setSheet(null)} pf={pf} me={me} onDone={reload} openTx={(x: any) => setSheet({ tx: x })} goWallet={() => setTab("wallet")} onReceive={() => setSheet("receive")} />
          <ReceiveSheet show={sheet === "receive"} onClose={() => setSheet(null)} me={me} pf={pf} />
          <SwapSheet show={sheet === "swap" || !!(sheet && sheet.swap)} preset={sheet && sheet.swap} onClose={() => setSheet(null)} pf={pf} assets={assets} onDone={reload} />
          <AssetSheet symbol={sheet && sheet.asset} pf={pf} onClose={() => setSheet(null)} open={open} />
          <TxSheet tx={sheet && sheet.tx} onClose={() => setSheet(null)} />
          <NotificationsSheet show={sheet === "notifications"} onClose={() => setSheet(null)} items={notifs} />
        </motion.div>
      )}
      <AnimatePresence>
        {(splash || fatal) && <Loader key="boot" theme={theme} progress={boot.p} stage={boot.stage} error={fatal} onRetry={() => window.location.reload()} />}
      </AnimatePresence>
      <Toaster />
    </>
  );
}
