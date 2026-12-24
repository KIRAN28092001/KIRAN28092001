// Cinematic workspace transitions.
//
// Navigations inside the app go through here: link clicks are picked up before Next.js
// handles them, and router.push / router.replace are wrapped, so links, buttons that navigate
// after saving, and redirects all get the same treatment without touching each page. It uses
// the browser's View Transitions API: the old screen is captured, React renders the new one,
// and CSS animates between the two (see "workspace transitions" in theme.css).
//
// What it decides here:
//  - the direction: deeper (into a project, tool, request, person and so on), back out,
//    sideways between sections, or a tab or filter change on the same screen;
//  - the shared element: the row the user clicked grows into the new page header;
//  - when to reveal: it waits briefly for the new screen's data so the header lands with
//    its real title instead of placeholder bars.
//  - what to wait for: the next screen is loaded in the background from the moment a link is
//    hovered or pressed. The current screen stays live until that data is in, and only then
//    does the transition start, so nothing freezes while the server answers.
// Nothing here changes where a navigation goes. With reduced motion, or in a browser without
// view transitions, navigation happens exactly as before with no animation.

// Order of the sections in the side bar, for sideways movement.
const SECTIONS = ["dashboard", "catalog", "scanner", "my-tools", "requests", "pick-tickets", "transfers", "projects",
  "people", "inventory", "labels", "reports", "audit", "notifications", "users", "settings"];
const DETAIL = /^\/(projects|inventory|units|requests|transfers|people|catalog|pick-tickets|users)\/(?!new$|import$)[^/]+$/;

export const reducedMotion = () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const supported = () => typeof document !== "undefined" && typeof document.startViewTransition === "function" && !reducedMotion();

type Loc = { pathname: string; search: string };
const parts = (p: string) => p.split("/").filter(Boolean);

type Kind = "deeper" | "back" | "left" | "right" | "tab" | null;
function kindOf(from: Loc, to: Loc): Kind {
  const a = from.pathname || "/", b = to.pathname || "/";
  if (a === b) {
    if (from.search === to.search) return null; // hash or state only
    // Filters typed into a box update the URL as you type: no transition for those.
    const el = document.activeElement;
    if (el && (el.tagName === "INPUT" || el.tagName === "SELECT" || el.tagName === "TEXTAREA")) return null;
    return "tab";
  }
  const pa = parts(a), pb = parts(b);
  if (pa[0] === pb[0]) return pb.length > pa.length ? "deeper" : pb.length < pa.length ? "back" : "right";
  if (pb.length > 1 && pb.length > pa.length) return "deeper";
  if (pa.length > 1 && pb.length < pa.length && SECTIONS.indexOf(pb[0] ?? "") < 0) return "back";
  const ia = SECTIONS.indexOf(pa[0] ?? ""), ib = SECTIONS.indexOf(pb[0] ?? "");
  return ib >= ia ? "right" : "left";
}

// The last thing the user pressed, to find the row that should grow into the next header.
let lastPress: { el: Element; at: number } | null = null;
function heroSource(to: Loc): HTMLElement | null {
  if (!DETAIL.test(to.pathname) || !lastPress || Date.now() - lastPress.at > 1500) return null;
  const el = lastPress.el.closest("tr, .list li, .nlist li, .pick, .hero-src");
  return el instanceof HTMLElement && el.isConnected && el.closest(".page") && !el.closest(".modal, .drawer, .notif, .menu, dialog") ? el : null;
}

// Wait until the new screen has its data, or give up after a short cap and show it loading.
function settled(cap: number) {
  return new Promise<void>((resolve) => {
    const t0 = performance.now();
    const check = () => {
      const main = document.querySelector(".app .main");
      if (!main || !main.querySelector(".loading") || performance.now() - t0 > cap) resolve();
      else window.setTimeout(check, 20);
    };
    check();
  });
}

// The router tells us when the new location has rendered.
let arrived: (() => void) | null = null;
let current: Loc | null = null;
export function locationRendered(loc: Loc) {
  current = loc;
  const done = arrived;
  arrived = null;
  if (!done) seq++; // back, forward or a redirect: drop any navigation still waiting for its data
  done?.();
}

// ---- loading ahead ----
// Next.js keeps a full prefetch for `staleTimes.static` seconds (next.config.ts). Same number here.
const KEEP_MS = 30_000;
// Data older than this is shown at once, then refreshed in place after the transition.
const RECHECK_MS = 5_000;
type Load = { at: number; ready: Promise<void>; finish: () => void; done: boolean };
const loads = new Map<string, Load>();
let prefetchFull: ((href: string) => void) | null = null;
let refreshNow: (() => void) | null = null;
let seq = 0;

/** Load a screen in the background. Returns the load in progress, or the one already done. */
function preload(key: string): Load | null {
  if (!prefetchFull || typeof PerformanceObserver === "undefined") return null;
  const have = loads.get(key);
  if (have && performance.now() - have.at < KEEP_MS) return have;
  let resolve = () => {};
  const load: Load = { at: performance.now(), ready: new Promise<void>((r) => { resolve = r; }), finish: () => { load.done = true; resolve(); }, done: false };
  loads.set(key, load);
  prefetchFull(key);
  return load;
}

// The router doesn't say when a prefetch has arrived; the browser's resource timing does.
// Requests that started before ours are ignored: those are the router's own loading-shell prefetches.
function watchLoads() {
  if (typeof PerformanceObserver === "undefined") return () => {};
  const observer = new PerformanceObserver((list) => {
    for (const e of list.getEntries()) {
      if (!e.name.includes("_rsc=")) continue;
      const url = new URL(e.name);
      url.searchParams.delete("_rsc");
      const load = loads.get(url.pathname + url.search);
      if (load && !load.done && e.startTime >= load.at) load.finish();
    }
  });
  observer.observe({ type: "resource" });
  return () => observer.disconnect();
}

let running: ViewTransition | null = null;

function run(kind: Exclude<Kind, null>, apply: () => void, hero: HTMLElement | null, after: () => void) {
  const root = document.documentElement;
  running?.skipTransition();
  root.dataset.vt = kind;
  root.dataset.moved = "1"; // from now on the transition does the reveal, not the first-load stagger
  if (hero) hero.style.viewTransitionName = "hero";
  const vt = document.startViewTransition(async () => {
    if (hero) { hero.style.viewTransitionName = ""; root.dataset.hero = "1"; }
    // Wait for the router to render the new location. A slow server answer must not hold the
    // screen frozen, so after a cap the transition plays and the page finishes loading in view.
    await new Promise<void>((resolve) => {
      arrived = resolve;
      apply();
      window.setTimeout(resolve, 900);
    });
    window.scrollTo(0, 0);
    await settled(kind === "tab" ? 120 : 240);
  });
  running = vt;
  // A transition the browser cuts short (a resize, a newer navigation) rejects these
  // promises. The navigation itself has already happened, so there's nothing to report.
  vt.ready.catch(() => {});
  vt.finished.catch(() => {}).then(() => {
    if (running !== vt) return;
    running = null;
    delete root.dataset.vt;
    delete root.dataset.hero;
    after();
  });
}

/** Run a navigation to `href` with the right transition. `go` performs the navigation itself. */
export function navigate(href: string, go: () => void) {
  if (!supported() || !current) { go(); return; }
  let to: URL;
  try { to = new URL(href, window.location.href); } catch { go(); return; }
  if (to.origin !== window.location.origin) { go(); return; }
  const target = { pathname: to.pathname, search: to.search };
  const kind = kindOf(current, target);
  if (!kind) { go(); return; }
  const hero = kind === "deeper" ? heroSource(target) : null;
  const load = preload(target.pathname + target.search);
  const mine = ++seq;
  const start = () => {
    delete document.documentElement.dataset.busy;
    run(kind, go, hero?.isConnected ? hero : null, () => {
      if (mine === seq && load && performance.now() - load.at > RECHECK_MS) refreshNow?.();
    });
  };
  if (!load || load.done) { start(); return; }
  document.documentElement.dataset.busy = "1"; // the thin bar under the top bar
  Promise.race([load.ready, new Promise<void>((r) => window.setTimeout(r, 2500))]).then(() => {
    if (mine === seq) start();
    else if (current?.pathname === target.pathname) delete document.documentElement.dataset.busy;
  });
}

type Push = (href: string, options?: unknown) => void;
type RouterLike = { push: Push; replace: Push; refresh: () => void; prefetch: (href: string, options?: { kind: string }) => void; __vt?: boolean };

/** Wrap the app router once so programmatic navigations animate too. */
export function wrapRouter(router: RouterLike) {
  if (router.__vt) return;
  router.__vt = true;
  const push = router.push.bind(router), replace = router.replace.bind(router), refresh = router.refresh.bind(router);
  prefetchFull = (href) => router.prefetch(href, { kind: "full" });
  // A refresh means the data changed: the router forgets what it loaded ahead, and so do we.
  router.refresh = refreshNow = () => { loads.clear(); refresh(); };
  router.push = (href, options) => navigate(href, () => push(href, options));
  router.replace = (href, options) => {
    // A replace that only rewrites the query while someone types into a filter stays instant.
    navigate(href, () => replace(href, options));
  };
}

/** Pick up link clicks before Next.js does and route them through the transition. */
export function installLinkHandler(push: (href: string) => void) {
  const target = (el: EventTarget | null): URL | null => {
    const a = el instanceof Element ? el.closest("a[href]") : null;
    if (!(a instanceof HTMLAnchorElement) || !a.closest(".app")) return null;
    if ((a.target && a.target !== "_self") || a.hasAttribute("download") || a.dataset.noTransition !== undefined) return null;
    const url = new URL(a.href, window.location.href);
    if (url.origin !== window.location.origin || url.pathname.startsWith("/api/") || url.pathname.startsWith("/auth/")) return null;
    if (url.pathname === window.location.pathname && url.search === window.location.search) return null; // same screen or a #hash
    return url;
  };
  const ahead = (el: EventTarget | null) => { const url = target(el); if (url) preload(url.pathname + url.search); };
  const onPress = (e: PointerEvent) => {
    if (!(e.target instanceof Element)) return;
    lastPress = { el: e.target, at: Date.now() };
    if (e.button === 0) ahead(e.target);
  };
  // Resting the pointer on a link loads it; sweeping across a menu doesn't.
  let rest = 0;
  const onOver = (e: PointerEvent) => {
    window.clearTimeout(rest);
    if (e.pointerType !== "mouse" || (navigator as { connection?: { saveData?: boolean } }).connection?.saveData) return;
    rest = window.setTimeout(() => ahead(e.target), 80);
  };
  const onKey = (e: KeyboardEvent) => {
    if ((e.key === "Enter" || e.key === " ") && document.activeElement) lastPress = { el: document.activeElement, at: Date.now() };
  };
  const onClick = (e: MouseEvent) => {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const url = target(e.target);
    if (!url || !supported()) return; // Next.js handles it as before
    e.preventDefault();
    push(url.pathname + url.search + url.hash);
  };
  const unwatch = watchLoads();
  window.addEventListener("pointerdown", onPress, true);
  window.addEventListener("pointerover", onOver, true);
  window.addEventListener("keydown", onKey, true);
  window.addEventListener("click", onClick, true);
  return () => {
    unwatch();
    window.clearTimeout(rest);
    window.removeEventListener("pointerdown", onPress, true);
    window.removeEventListener("pointerover", onOver, true);
    window.removeEventListener("keydown", onKey, true);
    window.removeEventListener("click", onClick, true);
  };
}
