import Link from "next/link";
import type { ButtonHTMLAttributes } from "react";

export type ButtonVariant = "primary" | "secondary" | "ghost";

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  href?: string;
}

const variantClasses: Record<ButtonVariant, string> = {
  primary:
    "bg-white text-zinc-950 shadow-[0_1px_0_rgba(255,255,255,0.4)] hover:bg-zinc-200 focus-visible:ring-white",
  secondary:
    "border border-white/10 bg-white/[0.03] text-zinc-100 hover:border-white/20 hover:bg-white/[0.07] focus-visible:ring-white/40",
  ghost:
    "text-zinc-400 hover:bg-white/[0.06] hover:text-white focus-visible:ring-white/40",
};

export function Button({
  variant = "primary",
  className = "",
  type = "button",
  href,
  ...props
}: ButtonProps) {
  const classes = `inline-flex min-h-10 items-center justify-center gap-2 rounded-lg px-4 text-sm font-medium transition-colors duration-200 outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:pointer-events-none disabled:opacity-40 ${variantClasses[variant]} ${className}`;

  if (href) {
    return <Link href={href} className={classes}>{props.children}</Link>;
  }

  return <button type={type} className={classes} {...props} />;
}
