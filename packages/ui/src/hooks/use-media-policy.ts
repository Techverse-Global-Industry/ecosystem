"use client";
import { useEffect, useState } from "react";

export interface MediaPolicy {
  /** User asked the OS for less motion. */
  reducedMotion: boolean;
  /** Browser reports Save-Data or a slow (2G/3G) connection. */
  constrainedNetwork: boolean;
  /** Autoplaying video is allowed (neither of the above). */
  allowVideo: boolean;
  /** Decorative, continuous motion is allowed. */
  allowAmbientMotion: boolean;
}

interface NetworkInformationLike {
  saveData?: boolean;
  effectiveType?: string;
  addEventListener?: (type: "change", cb: () => void) => void;
  removeEventListener?: (type: "change", cb: () => void) => void;
}

const SAFE_DEFAULT: MediaPolicy = {
  reducedMotion: false,
  constrainedNetwork: true, // until we know, don't start heavy media (SSR + first paint)
  allowVideo: false,
  allowAmbientMotion: false,
};

function read(): MediaPolicy {
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const conn = (navigator as Navigator & { connection?: NetworkInformationLike }).connection;
  const constrainedNetwork =
    Boolean(conn?.saveData) || /(^|-)2g$|^3g$/.test(conn?.effectiveType ?? "");
  return {
    reducedMotion,
    constrainedNetwork,
    allowVideo: !reducedMotion && !constrainedNetwork,
    allowAmbientMotion: !reducedMotion,
  };
}

/**
 * Decides whether heavy or decorative media may run: hero videos are swapped for
 * a still image on reduced motion, Save-Data or slow connections (CLAUDE.md §3c).
 */
export function useMediaPolicy(): MediaPolicy {
  const [policy, setPolicy] = useState<MediaPolicy>(SAFE_DEFAULT);
  useEffect(() => {
    const update = () => setPolicy(read());
    update();
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    mq.addEventListener("change", update);
    const conn = (navigator as Navigator & { connection?: NetworkInformationLike }).connection;
    conn?.addEventListener?.("change", update);
    return () => {
      mq.removeEventListener("change", update);
      conn?.removeEventListener?.("change", update);
    };
  }, []);
  return policy;
}
