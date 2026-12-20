"use client";

import React from "react";
import { cn } from "@/lib/utils";

export function Card({
  className,
  children,
}: {
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div
      className={cn(
        "rounded-2xl border border-slate-200/80 bg-white shadow-soft transition-shadow hover:shadow-card",
        className
      )}
    >
      {children}
    </div>
  );
}

export function Badge({
  children,
  variant = "default",
  className,
}: {
  children: React.ReactNode;
  variant?: "default" | "primary" | "success" | "warning" | "danger" | "navy";
  className?: string;
}) {
  const styles = {
    default: "bg-slate-100 text-slate-700 border-slate-200",
    primary: "bg-[#EBF2FF] text-[#1E6FFF] border-[#1E6FFF]/20",
    success: "bg-emerald-50 text-emerald-700 border-emerald-200",
    warning: "bg-[#FFF7DF] text-[#9A6B00] border-[#FFC93C]/50",
    danger: "bg-rose-50 text-rose-700 border-rose-200",
    navy: "bg-[#0B1F3A] text-white border-[#0B1F3A]",
  };
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-semibold",
        styles[variant],
        className
      )}
    >
      {children}
    </span>
  );
}

export function Button({
  children,
  variant = "primary",
  size = "md",
  className,
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "secondary" | "outline" | "ghost" | "danger" | "accent";
  size?: "sm" | "md" | "lg";
}) {
  const variants = {
    primary: "bg-[#1E6FFF] text-white hover:bg-[#155CE0] shadow-sm",
    secondary: "bg-[#0B1F3A] text-white hover:bg-[#122C50]",
    accent: "bg-[#FFC93C] text-[#0B1F3A] hover:bg-[#E5AD1B] font-semibold",
    outline: "border border-slate-200 bg-white text-[#0B1F3A] hover:bg-slate-50",
    ghost: "text-slate-600 hover:bg-slate-100 hover:text-[#0B1F3A]",
    danger: "bg-rose-600 text-white hover:bg-rose-700",
  };
  const sizes = {
    sm: "h-9 px-3 text-xs",
    md: "h-10 px-4 text-sm",
    lg: "h-12 px-6 text-base",
  };
  return (
    <button
      className={cn(
        "inline-flex items-center justify-center gap-2 rounded-xl font-medium transition-all disabled:cursor-not-allowed disabled:opacity-50",
        variants[variant],
        sizes[size],
        className
      )}
      {...props}
    >
      {children}
    </button>
  );
}

export function SectionHeader({
  title,
  subtitle,
  action,
}: {
  title: string;
  subtitle?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-[#0B1F3A]">{title}</h1>
        {subtitle && <p className="mt-1 text-sm text-slate-600">{subtitle}</p>}
      </div>
      {action && <div className="flex items-center gap-2">{action}</div>}
    </div>
  );
}

export function ScoreBar({
  label,
  value,
  color = "#1E6FFF",
}: {
  label: string;
  value: number;
  color?: string;
}) {
  const clamped = Math.max(0, Math.min(100, value));
  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between text-xs font-medium">
        <span className="text-slate-700">{label}</span>
        <span className="font-bold text-[#0B1F3A]">{clamped}/100</span>
      </div>
      <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
        <div
          className="h-full rounded-full transition-all duration-500"
          style={{ width: `${clamped}%`, backgroundColor: color }}
        />
      </div>
    </div>
  );
}
