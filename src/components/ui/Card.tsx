import type { HTMLAttributes } from "react";

export interface CardProps extends HTMLAttributes<HTMLDivElement> {
  interactive?: boolean;
}

export function Card({
  interactive = false,
  className = "",
  ...props
}: CardProps) {
  return (
    <div
      className={`rounded-2xl border border-white/[0.08] bg-surface ${
        interactive
          ? "transition-all duration-200 hover:-translate-y-0.5 hover:border-white/[0.14] hover:bg-surface-hover hover:shadow-[0_12px_40px_rgba(0,0,0,0.24)]"
          : ""
      } ${className}`}
      {...props}
    />
  );
}
