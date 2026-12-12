"use client";

import { REDUCED, SPRING } from "@/components/wallet/motion";
import { cn } from "@/lib/cn";
import { haptic } from "@/lib/haptics";
import { ChevronDownIcon } from "@heroicons-animated/react/chevron-down";
import { MagnifyingGlassIcon } from "@heroicons-animated/react/magnifying-glass";
import { XMarkIcon } from "@heroicons-animated/react/x-mark";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useId, useRef, type KeyboardEvent, type ReactNode } from "react";

export type SegmentedOption<T extends string> = {
  id: T;
  label: string;
  count?: number;
};

/**
 * Critically damped sliding-pill segmented control.
 * Instant pointer feedback, arrow-key navigation, and shared `layoutId` thumb.
 */
export function AdminSegmentedControl<T extends string>({
  label,
  options,
  value,
  onChange,
  size = "md",
  className,
}: {
  label: string;
  options: readonly SegmentedOption<T>[];
  value: T;
  onChange: (next: T) => void;
  size?: "sm" | "md";
  className?: string;
}) {
  const layoutId = useId();
  const reduce = useReducedMotion();
  const buttons = useRef<Partial<Record<T, HTMLButtonElement | null>>>({});

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const index = options.findIndex((item) => item.id === value);
    let next = index;
    if (event.key === "ArrowRight") next = (index + 1) % options.length;
    else if (event.key === "ArrowLeft") next = (index - 1 + options.length) % options.length;
    else if (event.key === "Home") next = 0;
    else if (event.key === "End") next = options.length - 1;
    else return;
    event.preventDefault();
    const target = options[next].id;
    if (target !== value) {
      haptic("selection");
      onChange(target);
    }
    buttons.current[target]?.focus();
  };

  return (
    <div
      role="radiogroup"
      aria-label={label}
      onKeyDown={onKeyDown}
      className={cn(
        "no-scrollbar inline-flex max-w-full items-center gap-0.5 overflow-x-auto rounded-full bg-surface-strong p-1",
        className,
      )}
    >
      {options.map((option) => {
        const active = option.id === value;
        return (
          <button
            key={option.id}
            ref={(node) => {
              buttons.current[option.id] = node;
            }}
            type="button"
            role="radio"
            aria-checked={active}
            tabIndex={active ? 0 : -1}
            onClick={() => {
              if (active) return;
              haptic("selection");
              onChange(option.id);
            }}
            className={cn(
              "relative inline-flex shrink-0 items-center justify-center gap-1.5 rounded-full font-medium whitespace-nowrap transition-transform duration-100 ease-out active:scale-[0.97]",
              "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent",
              size === "sm" ? "h-8 px-3 text-[12px]" : "h-9 px-3.5 text-[13px]",
              active ? "text-foreground" : "text-muted hover:text-foreground",
            )}
          >
            {active && (
              <motion.span
                layoutId={`segment-${layoutId}`}
                aria-hidden
                className="absolute inset-0 rounded-full bg-surface shadow-sm"
                transition={reduce ? REDUCED : SPRING.snap}
              />
            )}
            <span className="relative">{option.label}</span>
            {option.count !== undefined && (
              <span className={cn("relative text-[11px] tabular-nums", active ? "text-muted" : "opacity-70")}>
                {option.count.toLocaleString("en-US")}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}

/** Clean search input aligned to the admin surface language, with instant clear control. */
export function AdminSearchInput({
  value,
  onChange,
  placeholder,
  ariaLabel,
  className,
}: {
  value: string;
  onChange: (next: string) => void;
  placeholder: string;
  ariaLabel: string;
  className?: string;
}) {
  return (
    <div className={cn("relative flex min-w-0 items-center", className)}>
      <MagnifyingGlassIcon
        size={16}
        aria-hidden
        className="pointer-events-none absolute left-3.5 flex items-center text-muted"
      />
      <input
        type="search"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        aria-label={ariaLabel}
        className={cn(
          "h-10 w-full min-w-0 rounded-2xl border border-line bg-background pl-9 pr-9 text-[14px] text-foreground outline-none transition-colors",
          "placeholder:text-muted focus-visible:border-accent focus-visible:ring-2 focus-visible:ring-accent/25",
          "[&::-webkit-search-cancel-button]:hidden",
        )}
      />
      {value.length > 0 && (
        <button
          type="button"
          aria-label="Clear search"
          onClick={() => {
            haptic("light");
            onChange("");
          }}
          className="absolute right-2 flex size-7 items-center justify-center rounded-full text-muted transition-colors hover:bg-surface-strong hover:text-foreground active:scale-95"
        >
          <XMarkIcon size={16} className="flex items-center" aria-hidden />
        </button>
      )}
    </div>
  );
}

/** Progressive disclosure footer for long admin lists. */
export function AdminExpandButton({
  expanded,
  total,
  noun,
  onToggle,
}: {
  expanded: boolean;
  total: number;
  noun: string;
  onToggle: () => void;
}) {
  return (
    <div className="border-t border-line">
      <button
        type="button"
        aria-expanded={expanded}
        onClick={() => {
          haptic("light");
          onToggle();
        }}
        className="inline-flex min-h-11 w-full items-center justify-center gap-1.5 px-4 text-[13px] font-medium text-foreground transition-colors hover:bg-surface-strong/40 active:bg-surface-strong"
      >
        <span>{expanded ? "Show fewer" : `Show all ${total.toLocaleString("en-US")} ${noun}`}</span>
        <ChevronDownIcon
          size={16}
          aria-hidden
          className={cn(
            "flex items-center text-muted transition-transform duration-200 ease-out motion-reduce:transition-none",
            expanded && "rotate-180",
          )}
        />
      </button>
    </div>
  );
}

/** Smoothly height-animated disclosure region (critically damped, fades under reduced motion). */
export function AdminDisclosure({
  open,
  children,
  className,
}: {
  open: boolean;
  children: ReactNode;
  className?: string;
}) {
  const reduce = useReducedMotion();

  return (
    <AnimatePresence initial={false}>
      {open && (
        <motion.div
          key="disclosure"
          initial={reduce ? { opacity: 0 } : { height: 0, opacity: 0 }}
          animate={reduce ? { opacity: 1 } : { height: "auto", opacity: 1 }}
          exit={reduce ? { opacity: 0 } : { height: 0, opacity: 0 }}
          transition={reduce ? REDUCED : { type: "spring", bounce: 0, duration: 0.34 }}
          className={cn("overflow-hidden", className)}
        >
          {children}
        </motion.div>
      )}
    </AnimatePresence>
  );
}
