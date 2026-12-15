"use client";
// Верхнє меню. На широких екранах — посилання в рядок, на телефоні — бургер-кнопка.
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { logout } from "@/actions/auth";
import Logo from "./Logo";

const links = [
  { href: "/dashboard", label: "Дашборд" },
  { href: "/cars", label: "Авто" },
  { href: "/analytics", label: "Аналітика" },
  { href: "/calculators", label: "Калькулятори" },
];

export default function Navbar({ userName }: { userName: string }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  const linkClass = (href: string) =>
    `rounded-lg px-3 py-2 text-sm font-medium transition ${
      pathname.startsWith(href) ? "bg-white/10 text-white" : "text-white/70 hover:text-white"
    }`;

  return (
    <header className="bg-brand">
      <nav className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
        <Logo href="/dashboard" light />

        {/* Десктоп */}
        <div className="hidden items-center gap-1 md:flex">
          {links.map((l) => (
            <Link key={l.href} href={l.href} className={linkClass(l.href)}>
              {l.label}
            </Link>
          ))}
          <Link href="/profile" className="ml-4 text-sm text-white/60 hover:text-white" title="Профіль">
            {userName}
          </Link>
          <form action={logout}>
            <button className="ml-2 rounded-lg px-3 py-2 text-sm text-white/70 hover:text-white">Вийти</button>
          </form>
        </div>

        {/* Мобільний: бургер */}
        <button
          className="rounded-lg p-2 text-white md:hidden"
          onClick={() => setOpen(!open)}
          aria-label="Меню"
          aria-expanded={open}
        >
          <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="2">
            {open ? <path d="M6 6l12 12M18 6L6 18" /> : <path d="M4 7h16M4 12h16M4 17h16" />}
          </svg>
        </button>
      </nav>

      {open && (
        <div className="space-y-1 border-t border-white/10 px-4 pb-4 pt-2 md:hidden">
          {links.map((l) => (
            <Link key={l.href} href={l.href} className={`block ${linkClass(l.href)}`} onClick={() => setOpen(false)}>
              {l.label}
            </Link>
          ))}
          <div className="flex items-center justify-between px-3 pt-2 text-sm text-white/60">
            <Link href="/profile" onClick={() => setOpen(false)} className="hover:text-white">
              {userName} · профіль
            </Link>
            <form action={logout}>
              <button className="text-white/80 hover:text-white">Вийти</button>
            </form>
          </div>
        </div>
      )}
    </header>
  );
}
