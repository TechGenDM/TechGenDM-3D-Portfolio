"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import { motion } from "framer-motion";

/**
 * The camera flight is the transition. The new page's text waits for it, except
 * on the very first load, where text must be readable straight away.
 */
export default function PageTransition({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const first = useRef(true);
  useEffect(() => { first.current = false; }, []);

  return (
    <motion.div
      key={pathname}
      className="relative z-10"
      initial={first.current ? false : { opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.5, delay: 0.45 }}
    >
      {children}
    </motion.div>
  );
}
