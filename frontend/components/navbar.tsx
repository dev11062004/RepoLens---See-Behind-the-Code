"use client";

import { AnimatedThemeToggler } from "@/components/ui/animated-theme-toggler";
import { Button } from "@/components/ui/button";
import { getHealth, getStatus } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import type { RateLimitStatus } from "@/lib/types";
import { cn } from "@/lib/utils";
import { GitBranch, LogOut, Menu, Terminal, X } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import React from "react";

const menuItems = [
  { name: "Workspace", href: "/workspace" },
  { name: "Features", href: "/#features" },
  { name: "FAQ", href: "/#faq" },
];

export const Navbar = () => {
  const [menuState, setMenuState] = React.useState(false);
  const [isScrolled, setIsScrolled] = React.useState(false);
  const [backendOnline, setBackendOnline] = React.useState<boolean | null>(null);
  const [rateLimit, setRateLimit] = React.useState<RateLimitStatus | null>(null);
  const { user, logout } = useAuth();
  const pathname = usePathname();
  const router = useRouter();

  React.useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 50);
    };
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  React.useEffect(() => {
    let mounted = true;
    async function checkBackend() {
      try {
        await getHealth();
        if (!mounted) return;
        setBackendOnline(true);
        const statusRes = await getStatus();
        if (mounted) setRateLimit(statusRes.rateLimit);
      } catch {
        if (mounted) setBackendOnline(false);
      }
    }
    checkBackend();
    const interval = setInterval(checkBackend, 60000);
    return () => {
      mounted = false;
      clearInterval(interval);
    };
  }, []);

  const handleLogout = async () => {
    await logout();
    setMenuState(false);
    if (pathname.startsWith("/workspace")) {
      router.push("/login");
    }
  };

  return (
    <nav
      data-state={menuState ? "active" : undefined}
      className="fixed top-0 left-0 right-0 z-30 w-full px-2"
    >
      <div
        className={cn(
          "mx-auto mt-2 max-w-6xl px-4 transition-all duration-300 lg:px-10",
          isScrolled &&
            "bg-background/75 max-w-5xl rounded-full border border-border backdrop-blur-lg shadow-sm lg:px-6",
        )}
      >
        <div className="relative flex flex-wrap items-center justify-between gap-4 py-2 lg:gap-0 lg:py-2.5">
          <div className="flex w-full items-center justify-between lg:w-auto">
            <Link
              href="/"
              aria-label="RepoLens home"
              className="flex items-center space-x-2.5"
            >
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary text-primary-foreground">
                <GitBranch className="h-5 w-5" />
              </div>
              <div className="flex items-center gap-2">
                <span className="text-lg font-semibold tracking-tight text-foreground">
                  RepoLens
                </span>
                <span
                  title={
                    backendOnline === null
                      ? "Checking backend status..."
                      : backendOnline
                        ? rateLimit
                          ? `API online • GitHub quota ${rateLimit.remaining}/${rateLimit.limit}`
                          : "API online"
                        : "Backend offline"
                  }
                  className={cn(
                    "hidden sm:inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[11px] font-medium",
                    backendOnline === true
                      ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400"
                      : backendOnline === false
                        ? "border-destructive/30 bg-destructive/10 text-destructive"
                        : "border-border bg-muted text-muted-foreground",
                  )}
                >
                  <span
                    className={cn(
                      "size-1.5 rounded-full",
                      backendOnline === true
                        ? "bg-emerald-500"
                        : backendOnline === false
                          ? "bg-destructive"
                          : "bg-muted-foreground animate-pulse",
                    )}
                  />
                  {backendOnline === true
                    ? rateLimit
                      ? `${rateLimit.remaining} GH`
                      : "API Online"
                    : backendOnline === false
                      ? "Offline"
                      : "Checking"}
                </span>
              </div>
            </Link>

            <button
              type="button"
              onClick={() => setMenuState(!menuState)}
              aria-label={menuState ? "Close Menu" : "Open Menu"}
              className="relative z-20 -m-2.5 -mr-1 block cursor-pointer p-2.5 lg:hidden"
            >
              <Menu className="in-data-[state=active]:rotate-180 in-data-[state=active]:scale-0 in-data-[state=active]:opacity-0 m-auto size-6 duration-200" />
              <X className="in-data-[state=active]:rotate-0 in-data-[state=active]:scale-100 in-data-[state=active]:opacity-100 absolute inset-0 m-auto size-6 -rotate-180 scale-0 opacity-0 duration-200" />
            </button>
          </div>

          <div className="absolute inset-0 m-auto hidden size-fit lg:block">
            <ul className="flex gap-8 text-sm">
              {menuItems.map((item) => (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    className={cn(
                      "text-muted-foreground hover:text-foreground text-sm font-medium block duration-150",
                      pathname === item.href && "text-foreground",
                    )}
                  >
                    {item.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div className="bg-background in-data-[state=active]:block lg:in-data-[state=active]:flex mb-6 hidden w-full flex-wrap items-center justify-end space-y-6 rounded-3xl border p-6 shadow-2xl shadow-zinc-300/20 md:flex-nowrap lg:m-0 lg:flex lg:w-fit lg:gap-3 lg:space-y-0 lg:border-transparent lg:bg-transparent lg:p-0 lg:shadow-none dark:shadow-none dark:lg:bg-transparent">
            <div className="lg:hidden">
              <ul className="space-y-4 text-base">
                {menuItems.map((item) => (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      onClick={() => setMenuState(false)}
                      className="text-muted-foreground hover:text-foreground block duration-150"
                    >
                      {item.name}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            <div className="flex w-full flex-col gap-2.5 sm:flex-row sm:items-center md:w-fit">
              <AnimatedThemeToggler />
              {user ? (
                <>
                  <span className="hidden xl:inline-block max-w-44 truncate rounded-full border border-border bg-muted/60 px-2.5 py-1 text-xs text-muted-foreground">
                    {user.email}
                  </span>
                  <Button
                    size="sm"
                    variant="outline"
                    className="rounded-full h-8 px-3 text-xs"
                    render={<Link href="/workspace" />}
                    nativeButton={false}
                    onClick={() => setMenuState(false)}
                  >
                    <Terminal className="size-3.5" />
                    <span>Workspace</span>
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    className="rounded-full h-8 px-2.5 text-xs text-muted-foreground hover:text-foreground"
                    onClick={handleLogout}
                  >
                    <LogOut className="size-3.5" />
                    <span>Sign Out</span>
                  </Button>
                </>
              ) : (
                <>
                  <Button
                    size="sm"
                    variant="ghost"
                    className="rounded-full h-8 px-3 text-sm"
                    render={<Link href="/login" />}
                    nativeButton={false}
                    onClick={() => setMenuState(false)}
                  >
                    <span>Sign In</span>
                  </Button>
                  <Button
                    size="sm"
                    className="rounded-full h-8 px-3.5 text-sm"
                    render={<Link href="/signup" />}
                    nativeButton={false}
                    onClick={() => setMenuState(false)}
                  >
                    <span>Get Started</span>
                  </Button>
                </>
              )}
            </div>
          </div>
        </div>
      </div>
    </nav>
  );
};
