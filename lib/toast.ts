export type Toast = { id: number; msg: string; kind: "ok" | "err" | "info" };
const subs = new Set<(t: Toast) => void>();
let counter = 0;

export function toast(msg: string, kind: Toast["kind"] = "info") {
  counter += 1;
  const t: Toast = { id: counter, msg, kind };
  subs.forEach((f) => f(t));
}

export function onToast(fn: (t: Toast) => void): () => void {
  subs.add(fn);
  return () => { subs.delete(fn); };
}
