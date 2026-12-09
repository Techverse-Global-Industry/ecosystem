import {
  forwardRef,
  type AnchorHTMLAttributes,
  type ButtonHTMLAttributes,
  type ReactNode,
} from "react";
import { cn } from "../cn.ts";
import { Spinner } from "./feedback.tsx";

export type ButtonVariant = "primary" | "secondary" | "ghost" | "danger" | "glass";
export type ButtonSize = "sm" | "md" | "lg";

const variants: Record<ButtonVariant, string> = {
  primary:
    "bg-accent text-accent-contrast hover:bg-accent-strong shadow-[0_1px_0_rgb(255_255_255/0.2)_inset,0_8px_24px_-12px_var(--tv-accent)]",
  secondary: "bg-surface-2 text-text border border-border hover:border-border-strong",
  ghost: "text-text hover:bg-surface-2",
  danger: "bg-danger text-white hover:opacity-90",
  glass: "bg-white/10 text-white border border-white/25 backdrop-blur-md hover:bg-white/20",
};
// md and lg meet the 44px touch target; sm is for dense desktop tables only.
const sizes: Record<ButtonSize, string> = {
  sm: "h-9 px-3 text-sm gap-1.5 rounded-md",
  md: "h-11 px-5 text-sm gap-2 rounded-lg",
  lg: "h-13 px-7 text-base gap-2.5 rounded-xl",
};

const base =
  "inline-flex select-none items-center justify-center font-medium whitespace-nowrap transition-[background-color,border-color,opacity,transform] duration-[var(--duration-fast)] ease-[var(--ease-standard)] active:scale-[0.98] disabled:pointer-events-none disabled:opacity-50";

/** Classes for anything that should look like a button (e.g. links). */
export const buttonClasses = (
  variant: ButtonVariant = "primary",
  size: ButtonSize = "md",
  className?: string,
) => cn(base, variants[variant], sizes[size], className);

/** A link styled as a button — use this instead of nesting a <button> in an <a>. */
export function ButtonLink({
  variant = "primary",
  size = "md",
  icon,
  iconRight,
  className,
  children,
  ...rest
}: AnchorHTMLAttributes<HTMLAnchorElement> & {
  variant?: ButtonVariant;
  size?: ButtonSize;
  icon?: ReactNode;
  iconRight?: ReactNode;
}) {
  return (
    <a className={buttonClasses(variant, size, className)} {...rest}>
      {icon}
      {children}
      {iconRight}
    </a>
  );
}

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  icon?: ReactNode;
  iconRight?: ReactNode;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  {
    variant = "primary",
    size = "md",
    loading = false,
    icon,
    iconRight,
    className,
    children,
    disabled,
    type = "button",
    ...rest
  },
  ref,
) {
  return (
    <button
      ref={ref}
      type={type}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={cn(
        "inline-flex select-none items-center justify-center font-medium whitespace-nowrap transition-[background-color,border-color,opacity,transform] duration-[var(--duration-fast)] ease-[var(--ease-standard)] active:scale-[0.98] disabled:pointer-events-none disabled:opacity-50",
        variants[variant],
        sizes[size],
        className,
      )}
      {...rest}
    >
      {loading ? <Spinner className="size-4" /> : icon}
      {children}
      {!loading && iconRight}
    </button>
  );
});

export function IconButton({
  label,
  className,
  size = "md",
  ...rest
}: Omit<ButtonProps, "children" | "icon"> & { label: string; children: ReactNode }) {
  const box = size === "sm" ? "size-9" : size === "lg" ? "size-13" : "size-11";
  return (
    <Button
      aria-label={label}
      title={label}
      size={size}
      className={cn(box, "px-0", className)}
      {...rest}
    />
  );
}
