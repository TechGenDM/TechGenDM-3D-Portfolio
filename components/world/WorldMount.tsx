"use client";

import dynamic from "next/dynamic";

/** three.js needs a browser, and loading it separately keeps the first paint light. */
export const BlueprintMount = dynamic(() => import("./BlueprintHud"), { ssr: false, loading: () => null });

const WorldMount = dynamic(() => import("./World"), { ssr: false, loading: () => null });

export default WorldMount;
