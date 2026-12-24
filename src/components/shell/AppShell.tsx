"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Bell, ChevronRight, Menu, Search, X } from "lucide-react";
import { navFor } from "@/lib/nav";
import { ROLE_LABEL, timeAgo, initialsOf } from "@/lib/utils";
import { createClient } from "@/lib/supabase/client";
import { installLinkHandler, locationRendered, wrapRouter } from "@/lib/motion";
import { useToast } from "@/components/ui/Toast";
import type { NotificationRow, Profile } from "@/lib/types";
import { ICONS } from "./icons";
import { LogoMark } from "./Logo";

// Words used in the breadcrumb for the second part of a path.
const SUB: Record<string, string> = { new: "New", import: "Import", print: "Print" };

export function AppShell({ profile, unread: initialUnread, children }: { profile: Profile; unread: number; children: React.ReactNode }) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const router = useRouter();
  const toast = useToast();
  const items = navFor(profile.role);
  const isActive = (href: string) => pathname === href || pathname.startsWith(href + "/");
  const initials = initialsOf(profile.full_name);

  const [open, setOpen] = useState<"n" | "u" | "more" | null>(null);
  const [search, setSearch] = useState("");
  const [unread, setUnread] = useState(initialUnread);
  const [notes, setNotes] = useState<NotificationRow[] | null>(null);
  const bar = useRef<HTMLElement>(null);
  const strip = useRef<HTMLDivElement>(null);

  // The app always uses the warm workshop theme; dark mode is for the sign-in pages only.
  useEffect(() => { document.documentElement.classList.remove("dark"); }, []);

  // Screen transitions: every navigation goes through lib/motion.
  useEffect(() => {
    wrapRouter(router as unknown as Parameters<typeof wrapRouter>[0]);
    return installLinkHandler((href) => router.push(href));
  }, [router]);
  const search_ = searchParams.toString();
  useEffect(() => {
    locationRendered({ pathname, search: search_ ? `?${search_}` : "" });
    setOpen(null);
  }, [pathname, search_]);

  // Phones: slide the bottom bar so the current section is in view.
  useEffect(() => {
    const el = strip.current, on = el?.querySelector<HTMLElement>("a.on");
    if (el && on) el.scrollTo({ left: on.offsetLeft - (el.clientWidth - on.offsetWidth) / 2, behavior: "smooth" });
  }, [pathname]);

  // Notifications: live unread count, and the latest few for the bell.
  useEffect(() => setUnread(initialUnread), [initialUnread]);
  const loadNotes = useCallback(async () => {
    const supabase = createClient();
    const [{ data }, { count }] = await Promise.all([
      supabase.from("notifications").select("id, type, title, body, link, is_read, created_at").eq("user_id", profile.id).order("created_at", { ascending: false }).limit(15),
      supabase.from("notifications").select("id", { count: "exact", head: true }).eq("user_id", profile.id).eq("is_read", false),
    ]);
    setNotes((data ?? []) as NotificationRow[]);
    setUnread(count ?? 0);
  }, [profile.id]);
  useEffect(() => {
    const supabase = createClient();
    const channel = supabase
      .channel(`notifications:${profile.id}`)
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "notifications", filter: `user_id=eq.${profile.id}` }, (payload: { new: NotificationRow }) => {
        setUnread((n) => n + 1);
        setNotes((cur) => (cur ? [payload.new, ...cur].slice(0, 15) : cur));
        toast("info", payload.new.title);
        router.refresh();
      })
      .on("postgres_changes", { event: "UPDATE", schema: "public", table: "notifications", filter: `user_id=eq.${profile.id}` }, () => { loadNotes(); })
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [profile.id, toast, router, loadNotes]);
  useEffect(() => { if (open === "n") loadNotes(); }, [open, loadNotes]);

  // Menus close on Escape or a press outside them.
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(null);
    const onDown = (e: PointerEvent) => {
      if (open === "more") return;
      if (!(e.target instanceof Element) || !e.target.closest(".top .rel")) setOpen(null);
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener("pointerdown", onDown);
    return () => { window.removeEventListener("keydown", onKey); window.removeEventListener("pointerdown", onDown); };
  }, [open]);

  const openNote = async (n: NotificationRow) => {
    setOpen(null);
    if (!n.is_read) {
      await createClient().rpc("mark_notifications_read", { p_ids: [n.id] });
      setNotes((cur) => cur?.map((x) => (x.id === n.id ? { ...x, is_read: true } : x)) ?? cur);
      setUnread((c) => Math.max(0, c - 1));
    }
    if (n.link) router.push(n.link);
  };
  const markAll = async () => {
    await createClient().rpc("mark_notifications_read", { p_ids: null });
    setNotes((cur) => cur?.map((x) => ({ ...x, is_read: true })) ?? cur);
    setUnread(0);
    router.refresh();
  };

  // Breadcrumb from the path: the section, then the record or sub-screen.
  const segs = pathname.split("/").filter(Boolean);
  const section = items.find((i) => isActive(i.href)) ?? (segs[0] === "units" ? items.find((i) => i.href === "/inventory") : undefined);
  const crumbs: [string, string?][] = [];
  if (section) crumbs.push([section.label, section.href]);
  if (segs.length > 1) crumbs.push([SUB[segs[segs.length - 1]] ?? (segs[0] === "units" ? "Tool unit" : "Details")]);
  if (!crumbs.length) crumbs.push(["Tool Connected"]);

  const NavList = ({ indicator }: { indicator: boolean }) => (
    <nav className="nav" aria-label="Main navigation">
      {items.map((item) => {
        const Icon = ICONS[item.icon];
        const on = isActive(item.href);
        return (
          <Link key={item.href} href={item.href} className={on ? "on" : ""} title={item.label} aria-current={on ? "page" : undefined}>
            {on && indicator && <i className="ind" aria-hidden="true" />}
            <Icon className="i" aria-hidden />
            <span>{item.label}</span>
            {item.href === "/notifications" && unread > 0 && <span className="cnt">{unread > 99 ? "99+" : unread}</span>}
          </Link>
        );
      })}
    </nav>
  );

  return (
    <div className="app">
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-[200] focus:rounded-lg focus:bg-white focus:px-4 focus:py-2 focus:font-semibold">
        Skip to content
      </a>
      <aside className="side no-print">
        <div className="brand">
          <LogoMark className="mark" />
          <div><b>Tool Connected</b><span>Inventory and tracking</span></div>
        </div>
        <NavList indicator />
        <div className="side-foot">{ROLE_LABEL[profile.role]} workspace</div>
      </aside>

      <div className="main">
        <header className="top no-print" ref={bar}>
          <div className="crumb">
            {crumbs.map(([t, to], i) =>
              i === crumbs.length - 1 ? (
                <b key={i}>{t}</b>
              ) : (
                <span key={i} style={{ display: "contents" }}>
                  <Link href={to || "/dashboard"} className="muted">{t}</Link>
                  <ChevronRight className="i" aria-hidden />
                </span>
              )
            )}
          </div>
          <form
            className="search"
            role="search"
            onSubmit={(e) => {
              e.preventDefault();
              if (search.trim()) router.push(`/catalog?q=${encodeURIComponent(search.trim())}`);
            }}
          >
            <Search className="i" aria-hidden />
            <input placeholder="Search tools by name, code or brand" aria-label="Search tools" value={search} onChange={(e) => setSearch(e.target.value)} />
          </form>
          <div className="rel">
            <button className="iconbtn" aria-label={unread ? `Notifications, ${unread} unread` : "Notifications"} aria-expanded={open === "n"} onClick={() => setOpen(open === "n" ? null : "n")}>
              <Bell className="i" aria-hidden />
              {unread > 0 && <span className="dot" />}
            </button>
            {open === "n" && (
              <div className="notif">
                <div className="card-h">
                  <h2>Notifications</h2>
                  {unread > 0 && <div className="acts"><button className="btn sm ghost" onClick={markAll}>Mark all read</button></div>}
                </div>
                {notes === null ? (
                  <div className="loading"><span className="spin" aria-label="Loading" /></div>
                ) : notes.length === 0 ? (
                  <div className="empty">No notifications yet.</div>
                ) : (
                  <ul className="list">
                    {notes.map((n) => (
                      <li key={n.id} className={n.is_read ? "" : "unread"} onClick={() => openNote(n)} onKeyDown={(e) => e.key === "Enter" && openNote(n)} tabIndex={0} role="link">
                        <div>
                          <div className="t1" style={{ whiteSpace: "normal" }}>{n.title}</div>
                          {n.body && <div className="t2">{n.body}</div>}
                          <div className="t2">{timeAgo(n.created_at)}</div>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
                <div className="notif-f">
                  <Link href="/notifications" onClick={() => setOpen(null)}>See all{unread ? ` (${unread} unread)` : ""}</Link>
                  <Link href="/settings" onClick={() => setOpen(null)}>Settings</Link>
                </div>
              </div>
            )}
          </div>
          <div className="rel">
            <button className="avatar" style={{ border: 0, cursor: "pointer" }} aria-label="Account" aria-expanded={open === "u"} onClick={() => setOpen(open === "u" ? null : "u")}>
              {initials}
            </button>
            {open === "u" && (
              <div className="menu">
                <div className="who">
                  <b>{profile.full_name}</b>
                  <div className="faint">{profile.email}</div>
                  <div className="faint" style={{ marginTop: 4 }}>{ROLE_LABEL[profile.role]}</div>
                </div>
                <Link className="mi" href="/my-tools" onClick={() => setOpen(null)}>My tools</Link>
                <Link className="mi" href="/settings" onClick={() => setOpen(null)}>Settings</Link>
                <form action="/auth/signout" method="post">
                  <button className="mi">Sign out</button>
                </form>
              </div>
            )}
          </div>
        </header>
        <main className="page" id="main">{children}</main>
      </div>

      <nav className="mbar no-print" aria-label="Quick navigation">
        <div className="mbar-strip" ref={strip}>
        {items.map((item) => {
          const Icon = ICONS[item.icon];
          const on = isActive(item.href);
          return (
            <Link key={item.href} href={item.href} className={on ? "on" : ""} aria-current={on ? "page" : undefined}>
              <Icon className="i" aria-hidden />
              <span>{item.short ?? item.label}</span>
              {item.href === "/notifications" && unread > 0 && <i className="dot" aria-hidden="true" />}
            </Link>
          );
        })}
        </div>
        <a href="#more" role="button" className={open === "more" ? "more on" : "more"} aria-expanded={open === "more"} onClick={(e) => { e.preventDefault(); setOpen(open === "more" ? null : "more"); }}>
          <Menu className="i" aria-hidden />
          <span>More</span>
        </a>
      </nav>

      {/* Stays mounted so it slides both in and out; inert keeps it out of reach while closed. */}
          <div className={open === "more" ? "scrim menu-scrim open" : "scrim menu-scrim"} onClick={() => setOpen(null)} />
          <div className={open === "more" ? "drawer dark open" : "drawer dark"} inert={open !== "more"} role="dialog" aria-modal="true" aria-label="Menu">
            <div className="dh">
              <div style={{ flex: 1 }}>
                <b style={{ display: "block" }}>{profile.full_name}</b>
                <span style={{ fontSize: 12, color: "var(--ink-text-3)" }}>{ROLE_LABEL[profile.role]}</span>
              </div>
              <button className="iconbtn" aria-label="Close menu" onClick={() => setOpen(null)}><X className="i" aria-hidden /></button>
            </div>
            <div className="db" style={{ padding: 0 }}>
              <NavList indicator={false} />
            </div>
            <div className="df">
              <form action="/auth/signout" method="post" style={{ width: "100%" }}>
                <button className="btn" style={{ width: "100%", background: "transparent", color: "var(--ink-text)", borderColor: "var(--ink-line-2)" }}>Sign out</button>
              </form>
            </div>
          </div>
    </div>
  );
}
