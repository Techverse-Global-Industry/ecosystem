"use client";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import {
  BarChart3,
  Building2,
  ClipboardCheck,
  History,
  KanbanSquare,
  LayoutDashboard,
  Menu,
  Moon,
  Plus,
  Receipt,
  Search,
  Sun,
  Wallet,
  UsersRound,
} from "lucide-react";
import {
  AnimatePresence,
  CommandPalette,
  Kbd,
  LanguageToggle,
  cn,
  fmt,
  motion,
  type Command,
} from "@techverse/ui";
import { useT } from "../../i18n/client.ts";

const NAV = [
  { href: "/", key: "overview", icon: LayoutDashboard },
  { href: "/verification", key: "verification", icon: ClipboardCheck, badge: true },
  { href: "/ledger", key: "ledger", icon: Wallet },
  { href: "/receipts", key: "receipts", icon: Receipt },
  { href: "/planning", key: "planning", icon: KanbanSquare },
  { href: "/reports", key: "reports", icon: BarChart3 },
  { href: "/audit", key: "audit", icon: History },
  { href: "/businesses", key: "businesses", icon: Building2 },
  { href: "/team", key: "team", icon: UsersRound },
] as const;

type Mode = "dark" | "light";

/** TG Management app frame: sidebar, top bar, ⌘K palette, light/dark mode (remembered per device). */
export function AppShell({
  children,
  pending,
  user,
}: {
  children: ReactNode;
  pending: number;
  user: { name: string; initials: string };
}) {
  const t = useT();
  const s = t.shell;
  const path = usePathname();
  const router = useRouter();
  const [mode, setMode] = useState<Mode>("dark");
  const [navOpen, setNavOpen] = useState(false);
  const [palette, setPalette] = useState(false);

  useEffect(() => {
    const saved = localStorage.getItem("tgm-mode");
    if (saved === "light" || saved === "dark") setMode(saved);
  }, []);
  useEffect(() => {
    document.documentElement.dataset.mode = mode;
    localStorage.setItem("tgm-mode", mode);
  }, [mode]);
  useEffect(() => setNavOpen(false), [path]);

  const active = (href: string) =>
    href === "/" ? path === "/" : path === href || path.startsWith(`${href}/`);
  const toggle = () => setMode((m) => (m === "dark" ? "light" : "dark"));

  const commands: Command[] = [
    ...NAV.map((n) => ({
      id: n.href,
      group: s.goTo,
      label: t.nav[n.key],
      icon: <n.icon className="size-4" />,
      run: () => router.push(n.href),
    })),
    {
      id: "new",
      group: s.actions,
      label: s.recordTxn,
      icon: <Plus className="size-4" />,
      keywords: ["income", "expense", "add"],
      run: () => router.push("/ledger/new"),
    },
    {
      id: "task",
      group: s.actions,
      label: s.addTask,
      icon: <KanbanSquare className="size-4" />,
      keywords: ["planning"],
      run: () => router.push("/planning?new=1"),
    },
    {
      id: "mode",
      group: s.actions,
      label: mode === "dark" ? s.toLight : s.toDark,
      icon: mode === "dark" ? <Sun className="size-4" /> : <Moon className="size-4" />,
      run: toggle,
    },
  ];

  const Sidebar = (
    <nav aria-label="TG Management" className="flex h-full flex-col gap-1 p-3">
      <Link href="/" className="mb-4 flex items-center gap-2.5 rounded-lg px-2 pt-1">
        <Image
          src="/assets/brand/techverse-emblem.png"
          alt=""
          width={480}
          height={428}
          className="h-7 w-auto"
          priority
        />
        <span className="leading-tight">
          <span className="block text-sm font-semibold">TG Management</span>
          <span className="block text-2xs text-text-subtle">TechVerse Global</span>
        </span>
      </Link>
      {NAV.map((n) => {
        const on = active(n.href);
        return (
          <Link
            key={n.href}
            href={n.href}
            aria-current={on ? "page" : undefined}
            className={cn(
              "relative flex h-10 items-center gap-2.5 rounded-lg px-2.5 text-sm transition-colors",
              on ? "text-text" : "text-text-muted hover:bg-surface-2/60 hover:text-text",
            )}
          >
            {on && (
              <motion.span
                layoutId="tgm-nav"
                className="absolute inset-0 rounded-lg bg-surface-2"
                transition={{ type: "spring", stiffness: 500, damping: 40 }}
              />
            )}
            <n.icon className="relative size-4" aria-hidden="true" />
            <span className="relative flex-1">{t.nav[n.key]}</span>
            {"badge" in n && pending > 0 && (
              <span
                className="tabular relative rounded-full bg-accent-soft px-1.5 text-xs font-medium text-accent"
                aria-label={fmt(s.pending, { n: pending })}
              >
                {pending}
              </span>
            )}
          </Link>
        );
      })}
      <LanguageToggle className="mt-auto mb-2 self-start sm:hidden" />
      <div className="rounded-lg border border-border p-3 text-xs text-text-muted sm:mt-auto">
        <p className="font-medium text-text">{s.equalAdmins}</p>
        <p className="mt-0.5">{s.everyAction}</p>
        <Link href="/account/security" className="mt-2 inline-block text-accent hover:underline">
          {s.account}
        </Link>
      </div>
    </nav>
  );

  return (
    <div className="flex min-h-dvh">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-lg focus:bg-surface focus:px-3 focus:py-2"
      >
        {s.skip}
      </a>
      <aside className="sticky top-0 hidden h-dvh w-60 shrink-0 border-r border-border bg-bg-elevated lg:block">
        {Sidebar}
      </aside>
      <AnimatePresence>
        {navOpen && (
          <motion.div
            className="fixed inset-0 z-50 lg:hidden"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <button
              aria-label={s.closeMenu}
              className="absolute inset-0 bg-[var(--tv-overlay)]"
              onClick={() => setNavOpen(false)}
            />
            <motion.div
              className="absolute inset-y-0 left-0 w-72 border-r border-border bg-bg-elevated"
              initial={{ x: -288 }}
              animate={{ x: 0 }}
              exit={{ x: -288 }}
              transition={{ type: "spring", stiffness: 420, damping: 40 }}
            >
              {Sidebar}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-14 shrink-0 items-center gap-2 border-b border-border bg-bg/85 px-3 backdrop-blur sm:px-4">
          <button
            className="grid size-11 place-items-center rounded-lg text-text-muted hover:bg-surface-2 lg:hidden"
            aria-label={s.openMenu}
            onClick={() => setNavOpen(true)}
          >
            <Menu className="size-5" />
          </button>
          <button
            onClick={() => setPalette(true)}
            className="ml-auto flex h-10 min-w-0 items-center gap-2 rounded-lg border border-border bg-surface px-3 text-sm text-text-subtle hover:border-border-strong sm:w-72"
            aria-label={s.search}
          >
            <Search className="size-4 shrink-0" aria-hidden="true" />
            <span className="hidden flex-1 truncate text-left sm:block">{s.search}</span>
            <Kbd className="hidden sm:inline-flex">⌘K</Kbd>
          </button>
          <LanguageToggle className="hidden sm:inline-flex" />
          <button
            onClick={toggle}
            aria-label={mode === "dark" ? s.toLight : s.toDark}
            className="grid size-10 place-items-center rounded-lg text-text-muted hover:bg-surface-2 hover:text-text"
          >
            {mode === "dark" ? <Sun className="size-4" /> : <Moon className="size-4" />}
          </button>
          <span
            title={fmt(s.verified2fa, { name: user.name })}
            className="grid size-9 place-items-center rounded-full bg-accent-soft text-xs font-semibold text-accent"
          >
            {user.initials}
          </span>
        </header>
        <main id="main" className="min-w-0 flex-1 p-4 sm:p-6">
          {children}
        </main>
      </div>
      <CommandPalette
        commands={commands}
        open={palette}
        onOpenChange={setPalette}
        placeholder={s.palettePlaceholder}
      />
    </div>
  );
}
