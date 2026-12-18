"use client";

import { REDUCED, SPRING } from "@/components/wallet/motion";
import { cn } from "@/lib/cn";
import { haptic } from "@/lib/haptics";
import {
  PHONE_COUNTRIES,
  composePhoneValue,
  formatLocalPhone,
  parsePhoneValue,
  phoneCountryById,
  type PhoneCountryId,
} from "@/lib/phone";
import { CheckIcon, ChevronDownIcon } from "@heroicons/react/24/outline";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useEffect, useId, useRef, useState } from "react";
import { useBusinessCopy } from "./use-business-copy";

export function PhoneInput({
  id,
  value,
  onChange,
  defaultCountry = "mx",
  size = "lg",
  enterKeyHint,
  className,
}: {
  id: string;
  value: string;
  onChange: (nextValue: string) => void;
  defaultCountry?: PhoneCountryId;
  size?: "md" | "lg";
  enterKeyHint?: "enter" | "done" | "go" | "next" | "previous" | "search" | "send";
  className?: string;
}) {
  const { b } = useBusinessCopy();
  const reduce = useReducedMotion();
  const listboxId = useId();
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const [pickedCountry, setPickedCountry] = useState<PhoneCountryId | null>(null);
  const [open, setOpen] = useState(false);

  const fallbackCountry = pickedCountry ?? defaultCountry;
  const parsed = parsePhoneValue(value, fallbackCountry);
  const activeCountry = phoneCountryById(parsed.country);
  const formattedLocal = formatLocalPhone(activeCountry.id, parsed.localDigits);

  useEffect(() => {
    if (!open) return;
    const handlePointerDown = (event: PointerEvent) => {
      if (!containerRef.current?.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.stopPropagation();
        setOpen(false);
      }
    };
    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  const selectCountry = (nextId: PhoneCountryId) => {
    haptic("selection");
    setPickedCountry(nextId);
    setOpen(false);
    if (parsed.localDigits) {
      onChange(composePhoneValue(nextId, parsed.localDigits));
    }
    window.requestAnimationFrame(() => inputRef.current?.focus());
  };

  const handleLocalChange = (rawInput: string) => {
    const trimmed = rawInput.trim();
    const digitsOnly = trimmed.replace(/\D+/g, "");
    const hasExplicitPrefix =
      trimmed.startsWith("+") ||
      (digitsOnly.length === 12 && digitsOnly.startsWith("52")) ||
      (digitsOnly.length === 11 && digitsOnly.startsWith("1"));

    if (hasExplicitPrefix) {
      const detected = parsePhoneValue(trimmed, activeCountry.id);
      setPickedCountry(detected.country);
      onChange(composePhoneValue(detected.country, detected.localDigits));
      return;
    }

    onChange(composePhoneValue(activeCountry.id, rawInput));
  };

  return (
    <div ref={containerRef} className={cn("relative", className)}>
      <div
        className={cn(
          "flex w-full items-center rounded-2xl border border-line bg-background transition-colors",
          "focus-within:border-accent focus-within:ring-4 focus-within:ring-accent/15",
          size === "lg" ? "h-12" : "h-10",
        )}
      >
        <button
          type="button"
          aria-label={`${b.phoneCountry}: ${b.phoneCountries[activeCountry.id]} (${activeCountry.dial})`}
          aria-haspopup="listbox"
          aria-expanded={open}
          aria-controls={open ? listboxId : undefined}
          onClick={() => {
            haptic("light");
            setOpen((prev) => !prev);
          }}
          className={cn(
            "inline-flex h-full shrink-0 items-center gap-1.5 rounded-l-2xl pr-2.5 pl-3 text-foreground transition-colors hover:bg-surface-strong/45 active:bg-surface-strong/70",
            "focus-visible:z-10 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent",
            size === "lg" ? "text-[14px]" : "text-[13px]",
          )}
        >
          <span aria-hidden className="text-[16px] leading-none">
            {activeCountry.flag}
          </span>
          <span className="font-medium tabular-nums">{activeCountry.dial}</span>
          <ChevronDownIcon
            aria-hidden
            className={cn(
              "size-3.5 text-muted transition-transform duration-150 ease-out",
              open && "rotate-180 text-foreground",
            )}
          />
        </button>

        <span aria-hidden className="h-5 w-px shrink-0 bg-line" />

        <input
          ref={inputRef}
          id={id}
          type="tel"
          inputMode="tel"
          autoComplete="tel-national"
          enterKeyHint={enterKeyHint}
          maxLength={24}
          value={formattedLocal}
          onChange={(event) => handleLocalChange(event.target.value)}
          placeholder={activeCountry.placeholder}
          className={cn(
            "h-full min-w-0 flex-1 rounded-r-2xl bg-transparent pr-3.5 pl-3 text-foreground tabular-nums outline-none placeholder:text-muted/75 focus-visible:outline-none",
            size === "lg" ? "text-[15px]" : "text-[14px]",
          )}
        />
      </div>

      <AnimatePresence>
        {open && (
          <motion.ul
            id={listboxId}
            role="listbox"
            aria-label={b.phoneCountry}
            initial={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.96, y: -4 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.96, y: -4 }}
            transition={reduce ? REDUCED : SPRING.snap}
            style={{ transformOrigin: "top left" }}
            className={cn(
              "absolute top-full left-0 z-40 mt-1.5 w-60 overflow-hidden rounded-2xl border border-line p-1.5 shadow-lg",
              "bg-surface/96 backdrop-blur-xl backdrop-saturate-150",
              "[@media(prefers-reduced-transparency:reduce)]:bg-surface [@media(prefers-reduced-transparency:reduce)]:backdrop-blur-none",
            )}
          >
            {PHONE_COUNTRIES.map((country) => {
              const selected = country.id === activeCountry.id;
              return (
                <li key={country.id} role="presentation">
                  <button
                    type="button"
                    role="option"
                    aria-selected={selected}
                    onClick={() => selectCountry(country.id)}
                    className={cn(
                      "flex w-full items-center justify-between gap-2.5 rounded-xl px-2.5 py-2 text-left text-[13px] transition-colors",
                      selected
                        ? "bg-accent/12 font-semibold text-foreground"
                        : "font-medium text-foreground hover:bg-surface-strong/60",
                    )}
                  >
                    <span className="inline-flex min-w-0 items-center gap-2.5">
                      <span aria-hidden className="text-[16px] leading-none">
                        {country.flag}
                      </span>
                      <span className="truncate">{b.phoneCountries[country.id]}</span>
                    </span>
                    <span className="inline-flex shrink-0 items-center gap-1.5 text-[12px] text-muted tabular-nums">
                      <span>{country.dial}</span>
                      {selected ? (
                        <CheckIcon className="size-3.5 stroke-[2.5] text-accent" aria-hidden />
                      ) : (
                        <span className="size-3.5" aria-hidden />
                      )}
                    </span>
                  </button>
                </li>
              );
            })}
          </motion.ul>
        )}
      </AnimatePresence>
    </div>
  );
}
