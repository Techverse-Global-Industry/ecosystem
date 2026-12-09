"use client";
import {
  MotionConfig,
  motion,
  useInView,
  useMotionValue,
  useSpring,
  useTransform,
  type Variants,
} from "motion/react";
import { Children, useEffect, useRef, type ReactNode } from "react";
import { motionTokens } from "../tokens.ts";
import { cn } from "../cn.ts";

/** Wrap each app once: all motion respects the user's reduced-motion setting. */
export function MotionProvider({ children }: { children: ReactNode }) {
  return <MotionConfig reducedMotion="user">{children}</MotionConfig>;
}

const revealVariants: Variants = {
  hidden: { opacity: 0, y: 16 },
  shown: { opacity: 1, y: 0 },
};

/** Fades and lifts content in when it scrolls into view (once). */
export function Reveal({
  children,
  delay = 0,
  className,
  as = "div",
}: {
  children: ReactNode;
  delay?: number;
  className?: string;
  as?: "div" | "section" | "li";
}) {
  const Comp = motion[as];
  return (
    <Comp
      className={className}
      variants={revealVariants}
      initial="hidden"
      whileInView="shown"
      viewport={{ once: true, margin: "-60px" }}
      transition={{
        duration: motionTokens.duration.slow,
        ease: motionTokens.ease.emphasized,
        delay,
      }}
    >
      {children}
    </Comp>
  );
}

/** Reveals children one after another. */
export function Stagger({
  children,
  className,
  gap = 0.06,
}: {
  children: ReactNode;
  className?: string;
  gap?: number;
}) {
  return (
    <motion.div
      className={className}
      initial="hidden"
      whileInView="shown"
      viewport={{ once: true, margin: "-60px" }}
      transition={{ staggerChildren: gap }}
    >
      {Children.map(children, (child) => (
        <motion.div
          variants={revealVariants}
          transition={{ duration: motionTokens.duration.slow, ease: motionTokens.ease.emphasized }}
        >
          {child}
        </motion.div>
      ))}
    </motion.div>
  );
}

/** Slow cinematic push-in on a still image (used when video is not allowed). */
export function KenBurns({
  children,
  className,
  duration = 24,
}: {
  children: ReactNode;
  className?: string;
  duration?: number;
}) {
  return (
    <motion.div
      className={cn("h-full w-full will-change-transform", className)}
      initial={{ scale: 1.02 }}
      animate={{ scale: 1.12 }}
      transition={{ duration, ease: "linear", repeat: Infinity, repeatType: "mirror" }}
    >
      {children}
    </motion.div>
  );
}

/** Counts up to `value` when visible. Renders the final value for reduced motion and SSR. */
export function CountUp({
  value,
  format = (n) => Math.round(n).toLocaleString("fr-FR"),
  className,
}: {
  value: number;
  format?: (n: number) => string;
  className?: string;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true });
  const mv = useMotionValue(0);
  const spring = useSpring(mv, { stiffness: 90, damping: 24 });
  const text = useTransform(spring, (n) => format(n));
  useEffect(() => {
    if (inView) mv.set(value);
  }, [inView, mv, value]);
  return (
    <motion.span ref={ref} className={cn("tabular", className)} aria-label={format(value)}>
      {text}
    </motion.span>
  );
}

export { motion, AnimatePresence } from "motion/react";
