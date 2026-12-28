"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion } from "framer-motion";
import { useWorld } from "@/lib/world/store";

const CONTACT = "/about#contact";
const links = [
  { name: "Home", path: "/" },
  { name: "Work", path: "/work" },
  { name: "About", path: "/about" },
  { name: "Contact", path: CONTACT },
];

export default function Navbar() {
  const pathname = usePathname();
  const atContact = useWorld((s) => s.atContact);
  const current = atContact ? CONTACT : pathname;

  return (
    <nav
      aria-label="Main"
      className="fixed top-5 left-3 z-[100] md:left-auto md:right-[clamp(20px,4.5vw,72px)]"
    >
      <div className="flex rounded-xl border border-ice/15 bg-ink/60 p-1 backdrop-blur-md">
        {links.map((link) => {
          const active = current === link.path;
          return (
            <Link
              key={link.name}
              href={link.path}
              aria-current={active ? "page" : undefined}
              className={`relative flex min-h-10 items-center rounded-lg px-2.5 text-base sm:px-5 font-medium transition-colors ${
                active ? "text-ink" : "text-ice hover:text-white"
              }`}
            >
              {active && (
                <motion.span
                  layoutId="activeNav"
                  className="absolute inset-0 rounded-lg bg-ice"
                  transition={{ type: "spring", stiffness: 380, damping: 34 }}
                />
              )}
              <span className="relative">{link.name}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
