"use client";

import { useEffect, useRef, useState } from "react";
import Script from "next/script";
import { contact } from "@/content/contact";

/** Loads the Visme form once the visitor gets close to it. */
export default function ContactForm() {
  const box = useRef<HTMLDivElement>(null);
  const [near, setNear] = useState(false);

  useEffect(() => {
    const seen = new IntersectionObserver(([e]) => { if (e.isIntersecting) setNear(true); }, { rootMargin: "60% 0px" });
    if (box.current) seen.observe(box.current);
    return () => seen.disconnect();
  }, []);

  return (
    <div ref={box} style={{ minHeight: 700 }}>
      {near && (
        <>
          <div
            className="visme_d"
            data-title={contact.visme.title}
            data-url={contact.visme.url}
            data-domain="forms"
            data-full-page="false"
            data-min-height="700px"
            data-form-id={contact.visme.id}
          />
          <Script src="https://static-bundles.visme.co/forms/vismeforms-embed.js" />
        </>
      )}
    </div>
  );
}
