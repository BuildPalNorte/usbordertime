"use client";

import { UsbtFooter } from "@/components/usbt-footer";
import { useLocale } from "@/components/locale-provider";
import { GUIDE_INDEX_PATH } from "@/lib/guide-paths";
import { usePublicHref } from "./use-public-href";

/** Partner closer. Words are the business copy. Links follow the host in the address bar. */
export function BusinessFooter({ host, className }: { host: string; className?: string }) {
  const { locale, copy } = useLocale();
  const b = copy.business;
  const riderHref = usePublicHref("/", host);
  const guidesHref = usePublicHref(GUIDE_INDEX_PATH[locale], host);
  const privacyHref = usePublicHref("/privacy", host);
  const termsHref = usePublicHref("/terms", host);

  return (
    <UsbtFooter
      className={className}
      brandName={b.metaBrand}
      headline={b.footerHeadline}
      headlineMuted={b.footerHeadlineMuted}
      fineprint={b.footerNote}
      links={[
        { href: riderHref, label: b.riderApp },
        { href: guidesHref, label: copy.guidesLink },
        { href: privacyHref, label: copy.privacyPolicy },
        { href: termsHref, label: copy.termsOfUse },
      ]}
    />
  );
}
