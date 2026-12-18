"use client";

import { REDUCED } from "@/components/wallet/motion";
import { cn } from "@/lib/cn";
import { motion, useReducedMotion, useScroll, useSpring, useTransform, type Transition } from "motion/react";
import Image from "next/image";
import Link from "next/link";
import { useRef, type ReactNode } from "react";

/** Film grain over the navy closer, logo included, so the mark reads as printed. */
const GRAIN =
  "url(\"data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='220' height='220'><filter id='n' x='0' y='0' width='100%' height='100%'><feTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='3' stitchTiles='stitch'/><feColorMatrix values='2.4 0 0 0 -0.7  2.4 0 0 0 -0.7  2.4 0 0 0 -0.7  0 0 0 0 0.55'/></filter><rect width='100%' height='100%' filter='url(%23n)'/></svg>\")";

const INK = "#0b1b3f";

const hidden = { opacity: 0, y: 22 };
const shown = { opacity: 1, y: 0 };

export type UsbtFooterLink = {
  href: string;
  label: string;
};

/**
 * The rising USBT closer. Navy in both themes.
 * The first link is the white pill. The rest are ghost pills.
 * Pass hrefs already resolved for the current host.
 */
export function UsbtFooter({
  brandName,
  headline,
  headlineMuted,
  fineprint,
  links,
  className,
}: {
  brandName: string;
  headline: string;
  headlineMuted: string;
  fineprint: string;
  links: UsbtFooterLink[];
  className?: string;
}) {
  const reduce = useReducedMotion();
  const enter: Transition = reduce ? REDUCED : { duration: 0.55, ease: [0.23, 1, 0.32, 1] };
  const footerRef = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({
    target: footerRef,
    offset: ["start end", "end end"],
  });
  const progress = useSpring(scrollYProgress, { stiffness: 90, damping: 28, mass: 0.6 });
  const logoY = useTransform(progress, [0, 1], reduce ? [0, 0] : [120, 0]);
  const logoOpacity = useTransform(progress, [0, 0.35, 1], reduce ? [1, 1, 1] : [0.15, 0.55, 1]);
  const logoBlur = useTransform(progress, [0, 0.55, 1], reduce ? [0, 0, 0] : [12, 4, 0]);
  const logoFilter = useTransform(logoBlur, (blur) => `blur(${blur}px)`);
  const glowScale = useTransform(progress, [0, 1], reduce ? [1, 1] : [0.55, 1.2]);
  const glowOpacity = useTransform(progress, [0, 0.4, 1], reduce ? [0.4, 0.4, 0.4] : [0.15, 0.45, 0.7]);
  const gridOpacity = useTransform(progress, [0, 1], reduce ? [0.08, 0.08] : [0, 0.1]);

  return (
    <footer
      ref={footerRef}
      className={cn(
        "relative isolate mt-24 w-full shrink-0 overflow-hidden px-4 pt-20 pb-0 text-white sm:px-6 sm:pt-28",
        className,
      )}
      style={{ backgroundColor: INK }}
    >
      <motion.div
        aria-hidden
        className="absolute inset-0 -z-10"
        style={{
          opacity: glowOpacity,
          background:
            "radial-gradient(45% 60% at 20% 120%, rgba(43,100,240,0.6), transparent 60%), radial-gradient(45% 55% at 85% 110%, rgba(157,192,255,0.28), transparent 65%)",
        }}
      />
      <motion.div
        aria-hidden
        className="absolute inset-0 -z-10"
        style={{
          opacity: gridOpacity,
          backgroundImage:
            "linear-gradient(rgba(255,255,255,.6) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,.6) 1px, transparent 1px)",
          backgroundSize: "56px 56px",
          maskImage: "radial-gradient(80% 100% at 50% 100%, black, transparent)",
          WebkitMaskImage: "radial-gradient(80% 100% at 50% 100%, black, transparent)",
        }}
      />

      <div className="mx-auto max-w-6xl">
        <motion.div
          initial="hidden"
          whileInView="shown"
          viewport={{ once: true, margin: "-8% 0px" }}
          variants={{
            hidden: {},
            shown: { transition: { staggerChildren: reduce ? 0 : 0.07, delayChildren: reduce ? 0 : 0.05 } },
          }}
        >
          <motion.p
            className="max-w-3xl text-[28px] leading-[1.12] font-bold tracking-[-0.035em] text-balance sm:text-[44px]"
            variants={{
              hidden: reduce ? shown : { opacity: 0, y: 28, filter: "blur(8px)" },
              shown: { opacity: 1, y: 0, filter: "blur(0px)" },
            }}
            transition={enter}
          >
            {headline}
            <span className="text-white/45"> {headlineMuted}</span>
          </motion.p>

          <motion.div
            className="mt-12 flex flex-wrap items-end justify-between gap-8"
            variants={{
              hidden: reduce ? shown : hidden,
              shown,
            }}
            transition={enter}
          >
            <p className="max-w-xs text-[15px] leading-relaxed text-white/60">{fineprint}</p>
            <nav aria-label={brandName} className="flex flex-wrap gap-2.5 text-[15px] font-semibold">
              {links.map((link, index) => (
                <FooterLink
                  key={link.href}
                  href={link.href}
                  className={
                    index === 0
                      ? "inline-flex h-12 items-center gap-2 rounded-full bg-white px-5 text-[#0b1b3f] transition-transform active:scale-[0.97]"
                      : "inline-flex h-12 items-center rounded-full bg-white/10 px-5 text-white ring-1 ring-white/25 backdrop-blur transition-colors hover:bg-white/20 active:scale-[0.97]"
                  }
                >
                  {link.label}
                  {index === 0 && <ArrowIcon />}
                </FooterLink>
              ))}
            </nav>
          </motion.div>
        </motion.div>

        <div className="relative mt-14 sm:mt-20">
          <motion.div
            aria-hidden
            className="pointer-events-none absolute inset-x-[6%] -top-24 bottom-0 -z-10 rounded-full blur-[110px]"
            style={{ scale: glowScale, opacity: glowOpacity, backgroundColor: "rgba(43,100,240,0.4)" }}
          />
          <motion.div
            className="aspect-[2424/720] select-none overflow-hidden will-change-transform"
            style={{ y: logoY, opacity: logoOpacity, filter: logoFilter }}
          >
            <Image
              src="/usbt-logo.svg"
              alt={brandName}
              width={2424}
              height={1024}
              unoptimized
              className="h-auto w-full"
              style={{
                maskImage: "linear-gradient(to bottom, #000 25%, rgba(0,0,0,0) 100%)",
                WebkitMaskImage: "linear-gradient(to bottom, #000 25%, rgba(0,0,0,0) 100%)",
              }}
            />
          </motion.div>
        </div>
      </div>
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 z-10 opacity-[0.2]"
        style={{ backgroundImage: GRAIN, backgroundSize: "220px 220px" }}
      />
    </footer>
  );
}

function ArrowIcon() {
  return (
    <svg aria-hidden viewBox="0 0 16 16" className="size-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
      <path d="M3 8h10M9 4l4 4-4 4" />
    </svg>
  );
}

function FooterLink({ href, className, children }: { href: string; className?: string; children: ReactNode }) {
  if (href.startsWith("http")) {
    return (
      <a href={href} className={className}>
        {children}
      </a>
    );
  }
  return (
    <Link href={href} className={className}>
      {children}
    </Link>
  );
}
