import Link from "next/link";
import type { ReactNode } from "react";

type Props = { href: string; tone?: "metal" | "ember"; children: ReactNode };

/** The site's button: a key with real thickness that goes down when pressed. */
export default function Keycap({ href, tone = "metal", children }: Props) {
  if (/^https?:/.test(href)) {
    return (
      <a href={href} target="_blank" rel="noopener noreferrer" className="keycap" data-tone={tone}>
        {children}
      </a>
    );
  }
  return (
    <Link href={href} className="keycap" data-tone={tone}>
      {children}
    </Link>
  );
}
