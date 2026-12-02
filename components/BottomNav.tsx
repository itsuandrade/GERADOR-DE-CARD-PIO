"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const ABAS = [
  { href: "/", rotulo: "Semana", icone: "📅" },
  { href: "/compras", rotulo: "Compras", icone: "🛒" },
  { href: "/ingredientes", rotulo: "Ingredientes", icone: "🥩" },
  { href: "/config", rotulo: "Config", icone: "⚙️" },
] as const;

export function BottomNav() {
  const pathname = usePathname();
  return (
    <nav className="fixed inset-x-0 bottom-0 z-30 border-t border-stone-200 bg-white/95 backdrop-blur pb-[env(safe-area-inset-bottom)]">
      <ul className="mx-auto grid max-w-2xl grid-cols-4">
        {ABAS.map((aba) => {
          const ativa = aba.href === "/" ? pathname === "/" : pathname.startsWith(aba.href);
          return (
            <li key={aba.href}>
              <Link
                href={aba.href}
                className={`flex flex-col items-center gap-0.5 py-2.5 text-xs font-medium ${
                  ativa ? "text-orange-700" : "text-stone-500"
                }`}
                aria-current={ativa ? "page" : undefined}
              >
                <span className="text-xl leading-none" aria-hidden>
                  {aba.icone}
                </span>
                {aba.rotulo}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
