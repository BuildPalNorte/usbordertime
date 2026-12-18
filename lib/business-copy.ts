import type {
  BorderSide,
  BusinessCategory,
  BusinessStatus,
  EffectiveCouponState,
  LaunchIntent,
  OfferTipId,
  OfferType,
} from "@/lib/business";
import type { BusinessSection } from "@/lib/business-routes";

/** Words for the business partner portal, in both languages. `COPY.business` points here. */

export type BusinessCopy = {
  metaTitle: string;
  metaDescription: string;
  metaBrand: string;
  sectionTitle: (section: string) => string;
  brand: string;
  staffCounter: string;
  riderApp: string;
  footerHeadline: string;
  footerHeadlineMuted: string;
  footerNote: string;
  signOut: string;
  signingOut: string;
  openNavigation: string;
  newCoupon: string;
  validateCode: string;
  activeCount: (n: number) => string;
  staffCounterMode: string;
  continueGoogle: string;
  openingGoogle: string;
  googleFailed: string;
  save: string;
  saving: string;
  saved: string;
  cancel: string;
  close: string;
  copy: string;
  copied: string;
  phoneCountry: string;
  phoneCountries: Record<"mx" | "us" | "ca", string>;
  nav: Record<"workspace" | "account", string>;
  sections: Record<BusinessSection, { label: string; subtitle: string }>;
  categories: Record<BusinessCategory, string>;
  sides: Record<BorderSide, { label: string; detail: string }>;
  intents: Record<LaunchIntent, { label: string; detail: string }>;
  offerTypes: Record<OfferType, string>;
  templates: Record<string, string>;
  status: Record<BusinessStatus, { label: string; summary: string }>;
  couponState: Record<EffectiveCouponState, string>;
  tips: Record<OfferTipId, string>;
  quality: { title: string; strong: string; good: string; needsPolish: string; clear: string };
  ago: {
    justNow: string;
    minutes: (n: number) => string;
    hours: (n: number) => string;
    days: (n: number) => string;
  };
  errors: {
    generic: string;
    network: string;
    name: string;
    city: string;
    code: string;
    title: string;
    value: string;
    dates: string;
    taken: string;
    notFound: string;
    onboarding: string;
    pin: string;
    pinChanged: string;
    tooMany: string;
  };
  signIn: {
    headline: string;
    body: string;
    staffLink: string;
    waitlistTitle: string;
    waitlistBody: string;
    registerTitle: string;
    registerBody: string;
    sample: string;
    riderView: string;
    counterView: string;
    previewLabel: string;
    counterCode: string;
    valid: string;
    counterDetail: string;
    counterFoot: string;
    ready: string;
    openRider: string;
    sampleTitle: string;
    sampleBody: string;
    sampleTerms: string;
    sampleExpires: string;
  };
  onboarding: {
    step: string;
    duration: string;
    stepOf: (current: number, total: number) => string;
    stepLabels: Record<"name" | "category" | "location" | "contact" | "launch" | "review", string>;
    optional: string;
    back: string;
    continue: string;
    skip: string;
    returnToReview: string;
    edit: string;
    notAdded: string;
    headline: string;
    body: string;
    nameTitle: (firstName: string | null) => string;
    nameBody: string;
    nameHint: string;
    slugLabel: string;
    categoryTitle: (bizName: string) => string;
    categoryBody: string;
    locationTitle: (bizName: string) => string;
    locationBody: string;
    cityQuickPick: string;
    corridorQuickPick: string;
    bridgeTitle: string;
    bridgeBody: string;
    name: string;
    namePlaceholder: string;
    category: string;
    side: string;
    city: string;
    cityPlaceholder: string;
    corridor: string;
    corridorPlaceholder: string;
    contactTitle: string;
    contactBody: string;
    whatsapp: string;
    whatsappPlaceholder: string;
    hours: string;
    hoursPlaceholder: string;
    hoursPresets: readonly string[];
    address: string;
    addressPlaceholder: string;
    launchTitle: string;
    launchBody: string;
    when: string;
    idea: string;
    ideaPlaceholder: string;
    ideaStarters: string;
    offerIdeas: Record<BusinessCategory, readonly string[]>;
    previewBadges: Record<BusinessCategory, string>;
    repToggle: string;
    rep: string;
    repPlaceholder: string;
    reviewTitle: string;
    reviewBody: string;
    reviewPreviewLabel: string;
    reviewSummaryTitle: string;
    reviewBusiness: string;
    reviewLocation: string;
    reviewContact: string;
    reviewLaunch: string;
    footnote: string;
    submit: string;
    submitting: string;
    doneTitle: (bizName: string) => string;
    doneBody: string;
    sidebarFallback: string;
    sidebarSetup: (current: number, total: number) => string;
    unlockHint: string;
  };
  overview: {
    welcome: (name: string) => string;
    liveTitle: (name: string) => string;
    priority: string;
    firstCoupon: string;
    testValidation: string;
    activeCoupons: string;
    activeDetail: string;
    activateHint: string;
    redemptions: string;
    lastValidated: (ago: string) => string;
    noneYet: string;
    draftPaused: string;
    offersCreated: (n: number) => string;
    readiness: string;
    checklistTitle: string;
    checklistHint: string;
    steps: {
      profile: string;
      coupon: string;
      validate: string;
      launch: string;
    };
    profileDetail: (name: string, city: string) => string;
    couponReady: (n: number) => string;
    couponDraft: string;
    couponEmpty: string;
    validated: (n: number) => string;
    validateEmpty: string;
    launchLive: string;
    launchApproved: string;
    launchWaiting: string;
    create: string;
    test: string;
    previewTitle: string;
    previewHint: string;
    manage: string;
    createOne: string;
    previewEmptyTitle: string;
    previewEmptyDetail: string;
    staffTitle: string;
    staffHint: string;
    businessCode: string;
    storePin: string;
    copyPin: string;
    pinCopied: string;
    copyLink: string;
    linkCopied: string;
    openCounter: string;
    recentTitle: string;
    recentHint: string;
    openValidator: string;
    recentEmptyTitle: string;
    recentEmptyDetail: string;
    note: (text: string) => string;
    staffBadge: string;
    ownerBadge: string;
  };
  coupons: {
    editTitle: string;
    createTitle: string;
    hint: string;
    closeBuilder: string;
    templates: string;
    offerType: string;
    code: string;
    codePlaceholder: string;
    auto: string;
    badge: string;
    badgePlaceholder: string;
    headlineEn: string;
    headlineEnPlaceholder: string;
    headlineEs: string;
    headlineEsPlaceholder: string;
    description: string;
    descriptionPlaceholder: string;
    terms: string;
    termsPlaceholder: string;
    expires: string;
    max: string;
    unlimited: string;
    initialState: string;
    stateActive: string;
    stateDraft: string;
    statePaused: string;
    update: string;
    saveCoupon: string;
    saving: string;
    preview: string;
    listTitle: string;
    listHint: string;
    filterLabel: string;
    filters: Record<"all" | "active" | "draft" | "paused" | "expired", string>;
    searchPlaceholder: string;
    searchLabel: string;
    emptyTitle: string;
    emptyDetail: string;
    noMatchTitle: string;
    noMatchDetail: string;
    redeemed: (count: number, max: number | null) => string;
    ends: (date: string) => string;
    copyCode: string;
    pause: string;
    activate: string;
    edit: string;
    confirmDelete: string;
    delete: (code: string) => string;
    editNamed: (code: string) => string;
  };
  preview: {
    fallbackTitle: string;
    showAtCounter: string;
    codeFallback: string;
    ends: (date: string) => string;
    noExpiry: string;
  };
  validate: {
    title: string;
    hint: string;
    code: string;
    placeholder: string;
    check: string;
    checking: string;
    quickTest: string;
    note: string;
    notePlaceholder: string;
    enterCode: string;
    redeemedTitle: string;
    validTitle: string;
    invalidTitle: string;
    validLeft: (n: number) => string;
    validReady: string;
    redeemedLog: string;
    reasons: Record<"not_found" | "draft" | "paused" | "not_started" | "expired" | "limit_reached", string>;
    confirm: string;
    confirming: string;
    total: (count: number, max: number | null) => string;
    staffTitle: string;
    staffHint: string;
    businessCode: string;
    storePin: string;
    newPin: string;
    rotating: string;
    copyPin: string;
    pinCopied: string;
    copyLink: string;
    linkCopied: string;
    openCounter: string;
    staffBody: string;
    logTitle: string;
    logHint: string;
    logEmptyTitle: string;
    logEmptyDetail: string;
    staffBadge: string;
    ownerBadge: string;
  };
  profile: {
    joined: (when: string) => string;
    code: (slug: string) => string;
    rep: (name: string) => string;
    storeTitle: string;
    storeHint: string;
    name: string;
    category: string;
    side: string;
    city: string;
    corridor: string;
    address: string;
    whatsapp: string;
    phone: string;
    hours: string;
    website: string;
    websitePlaceholder: string;
    prefsTitle: string;
    prefsHint: string;
    readiness: string;
    idea: string;
    repLabel: string;
  };
  staff: {
    badge: string;
    lock: string;
    ownerLogin: string;
    unlockTitle: string;
    unlockBody: string;
    businessCode: string;
    codePlaceholder: string;
    storePin: string;
    pinPlaceholder: string;
    unlock: string;
    unlocking: string;
    unlocked: string;
    customerCode: string;
    codeFieldPlaceholder: string;
    note: string;
    notePlaceholder: string;
    check: string;
    checking: string;
    redeemed: string;
    valid: string;
    invalid: string;
    confirm: string;
    confirming: string;
    shift: (n: number) => string;
  };
};

const sharedCategories = {
  en: {
    food_drink: "Food and coffee",
    pharmacy_health: "Pharmacy and health",
    currency_exchange: "Currency exchange",
    fuel_auto: "Gas, wash, and auto",
    retail_shopping: "Retail and grocery",
    parking_transport: "Parking and shuttle",
    services: "Local services",
    other: "Other",
  },
  es: {
    food_drink: "Comida y café",
    pharmacy_health: "Farmacia y salud",
    currency_exchange: "Casa de cambio",
    fuel_auto: "Gasolina y auto",
    retail_shopping: "Tiendas y súper",
    parking_transport: "Estacionamiento y transporte",
    services: "Servicios locales",
    other: "Otro",
  },
} as const;

export const BUSINESS_COPY: Record<"en" | "es", BusinessCopy> = {
  en: {
    metaTitle: "Border Time Business",
    metaDescription:
      "Partner waitlist, coupon builder, and counter validation for businesses near U.S. land ports.",
    metaBrand: "Border Time Business",
    sectionTitle: (section) => `${section} · Border Time Business`,
    brand: "Business",
    staffCounter: "Staff counter",
    riderApp: "Rider app",
    footerHeadline: "They check the wait before they cross.",
    footerHeadlineMuted: "Give them a reason to stop.",
    footerNote:
      "Wait times come from U.S. Customs and Border Protection. Border Time is an independent app, not CBP, the Department of Homeland Security, or customs on the other side of the border.",
    signOut: "Sign out",
    signingOut: "Signing out...",
    openNavigation: "Open navigation",
    newCoupon: "New coupon",
    validateCode: "Validate code",
    activeCount: (n) => `${n} active`,
    staffCounterMode: "Staff counter mode",
    continueGoogle: "Continue with Google",
    openingGoogle: "Opening Google...",
    googleFailed: "Google sign-in could not be completed. Please try again.",
    save: "Save changes",
    saving: "Saving...",
    saved: "Profile saved.",
    cancel: "Cancel",
    close: "Close builder",
    copy: "Copy",
    copied: "Copied",
    phoneCountry: "Country code",
    phoneCountries: {
      mx: "Mexico",
      us: "United States",
      ca: "Canada",
    },
    nav: { workspace: "Coupons and counter", account: "Business" },
    sections: {
      overview: {
        label: "Overview",
        subtitle: "Waitlist progress, active offers, and whether the counter is ready.",
      },
      coupons: {
        label: "Coupons",
        subtitle: "Draft, preview, and manage the coupons riders redeem at your counter.",
      },
      validate: {
        label: "Validate",
        subtitle: "Check a code in seconds, or hand the store PIN to the register.",
      },
      profile: {
        label: "Profile",
        subtitle: "Hours, corridor, WhatsApp, and when you want to launch.",
      },
    },
    categories: sharedCategories.en,
    sides: {
      mx: { label: "Mexico side", detail: "Matamoros, Reynosa, Nuevo Laredo, and nearby." },
      us: { label: "U.S. side", detail: "Brownsville, McAllen, Laredo, El Paso, and nearby." },
      both: { label: "Both sides", detail: "A location on each side of the border." },
    },
    intents: {
      ready_now: { label: "Ready to run a coupon now", detail: "We have an offer we can test with customers." },
      soon: { label: "Launching within 30 days", detail: "Hold our founding partner spot." },
      exploring: { label: "Exploring Border Time", detail: "Keep us posted as deals open." },
    },
    offerTypes: {
      percent_off: "% off",
      amount_off: "$ off",
      free_item: "Free item",
      bogo: "2x1",
      fixed_price: "Special price",
    },
    templates: {
      "wait-coffee": "Coffee while waiting",
      "percent-meal": "Meal discount",
      "free-perk": "Free add-on",
      "dollar-off": "Dollar savings",
      "exchange-rate": "Exchange bonus",
    },
    status: {
      waitlisted: {
        label: "Waitlisted",
        summary:
          "Your spot is reserved. Build and test coupons with your staff now. Rider placement opens with your corridor.",
      },
      approved: {
        label: "Approved",
        summary: "Your business is verified. Activate a coupon and test the counter so we can switch you live.",
      },
      live: {
        label: "Live",
        summary: "Approved for riders. Active coupons can be redeemed at the counter.",
      },
      paused: {
        label: "Paused",
        summary: "This listing is paused. Update your profile or contact your Border Time rep to resume.",
      },
    },
    couponState: {
      active: "Active",
      draft: "Draft",
      paused: "Paused",
      scheduled: "Scheduled",
      expired: "Expired",
      limit_reached: "Limit reached",
    },
    tips: {
      title_short: "Write a headline that names what the rider gets.",
      value_short: "Add a short badge, like 15% off, 2x1, or $5 off.",
      percent_weak: "Discounts under 10% rarely convert. Try 10–20% off, or a free add-on.",
      needs_expiry: "Set an end date so staff and riders know when it stops.",
      needs_terms: "Add one line of rules, such as one per person per day.",
    },
    quality: {
      title: "Offer check",
      strong: "Strong",
      good: "Good",
      needsPolish: "Needs work",
      clear: "Headline, value, rules, and end date are set.",
    },
    ago: {
      justNow: "Just now",
      minutes: (n) => `${n}m ago`,
      hours: (n) => `${n}h ago`,
      days: (n) => `${n}d ago`,
    },
    errors: {
      generic: "Something went wrong. Try again.",
      network: "Network error. Try again.",
      name: "Enter a business name of at least 2 characters.",
      city: "Enter the city where you operate.",
      code: "Use 3 to 20 letters, numbers, or hyphens.",
      title: "Give the coupon a short headline.",
      value: "Add a short badge, like 15% off or 2x1.",
      dates: "The end date has to be after the start date.",
      taken: "That code is already in use. Pick another.",
      notFound: "That coupon was not found.",
      onboarding: "Finish the business profile first.",
      pin: "That business code or store PIN is not right.",
      pinChanged: "The store PIN changed. Ask the owner for the new one.",
      tooMany: "Too many tries. Wait a minute and try again.",
    },
    signIn: {
      headline: "Reach crossers while they wait.",
      body: "Join the partner waitlist. Draft coupons now, test the counter, and launch when your corridor opens.",
      staffLink: "Validate with store PIN",
      waitlistTitle: "Waitlist, then your corridor",
      waitlistBody: "Share the nearest bridge and a first offer. Your rep moves you live as that crossing opens.",
      registerTitle: "Built for the register",
      registerBody: "Bilingual coupons with clear rules and an end date. Staff confirm a code with a store PIN.",
      sample: "Sample offer",
      riderView: "Rider view",
      counterView: "Counter check",
      previewLabel: "Preview",
      counterCode: "Counter code",
      valid: "Valid",
      counterDetail: "One per customer per day. 38 redemptions left.",
      counterFoot: "No owner login on the register phone",
      ready: "Ready to redeem",
      openRider: "Open rider app",
      sampleTitle: "2x1 iced coffee or agua fresca",
      sampleBody: "Two blocks from Nuevo Bridge. Show it before you pay.",
      sampleTerms: "One per customer per day. Medium or large drinks.",
      sampleExpires: "Jan 31",
    },
    onboarding: {
      step: "Founding partner",
      duration: "~1 min",
      stepOf: (current, total) => `Step ${current} of ${total}`,
      stepLabels: {
        name: "Business",
        category: "Category",
        location: "Location",
        contact: "Details",
        launch: "First offer",
        review: "Review",
      },
      optional: "Optional",
      back: "Back",
      continue: "Continue",
      skip: "Skip for now",
      returnToReview: "Save and return to review",
      edit: "Edit",
      notAdded: "Not added yet",
      headline: "Tell us about your business",
      body: "After this, the dashboard opens. You can create coupons, preview them, and test the counter while your corridor rolls out.",
      nameTitle: (firstName) =>
        firstName ? `Hi ${firstName} — what's your business called?` : "What's your business called?",
      nameBody: "Use the name customers look for on your sign. You can change it anytime.",
      nameHint: "Press Enter to continue",
      slugLabel: "Counter code",
      categoryTitle: (bizName) => `What kind of business is ${bizName}?`,
      categoryBody: "This helps riders spot your offer alongside nearby stops at the crossing.",
      locationTitle: (bizName) => `Where can riders find ${bizName}?`,
      locationBody: "Offers are grouped by bridge so people see shops right along their route.",
      cityQuickPick: "Popular border cities",
      corridorQuickPick: "Common crossings",
      bridgeTitle: "Business and bridge",
      bridgeBody: "Offers are grouped by crossing, so riders see shops along their route.",
      name: "Business name",
      namePlaceholder: "Café del Puente",
      category: "Category",
      side: "Which side of the border?",
      city: "City",
      cityPlaceholder: "Matamoros or Brownsville",
      corridor: "Nearest bridge",
      corridorPlaceholder: "Brownsville / Matamoros",
      contactTitle: "How can we reach you & guide riders in?",
      contactBody: "Everything here is optional — you can add or edit these anytime in Profile.",
      whatsapp: "WhatsApp or phone",
      whatsappPlaceholder: "+52 868 000 0000",
      hours: "Typical hours",
      hoursPlaceholder: "Mon–Sat 7:00 AM – 8:00 PM",
      hoursPresets: [
        "Mon–Sat 8:00 AM – 8:00 PM",
        "Daily 7:00 AM – 9:00 PM",
        "Mon–Fri 9:00 AM – 6:00 PM",
        "Open 24 hours",
      ],
      address: "Street or landmark near the bridge",
      addressPlaceholder: "2 blocks from Nuevo Bridge",
      launchTitle: "When do you want to run your first coupon?",
      launchBody: "Your dashboard opens right away either way so you can test with your team.",
      when: "Launch timing",
      idea: "First offer idea",
      ideaPlaceholder: "2x1 iced coffee for people waiting at the bridge",
      ideaStarters: "Tap an idea to start",
      offerIdeas: {
        food_drink: [
          "2x1 iced coffee or agua fresca while waiting",
          "Free drink with any breakfast plate",
          "15% off your order after crossing",
        ],
        pharmacy_health: [
          "15% off your pharmacy order",
          "Free consultation with prescription fill",
          "$5 off purchases of $30 or more",
        ],
        currency_exchange: [
          "Preferential USD/MXN exchange rate on $100+",
          "Zero commission on border-crosser exchanges",
          "VIP daily spread when you show Border Time",
        ],
        fuel_auto: [
          "$5 off a full car wash after the bridge",
          "Free tire check & air with oil change",
          "15% off detailing or express wash",
        ],
        retail_shopping: [
          "15% off your first cross-border visit",
          "$5 off purchases of $25 or more",
          "Free gift with purchases over $40",
        ],
        parking_transport: [
          "First hour of bridge parking free",
          "20% off daily cross-border parking",
          "$5 off round-trip bridge shuttle",
        ],
        services: [
          "15% off your first appointment",
          "Priority service for Border Time riders",
          "$10 off any service over $50",
        ],
        other: [
          "15% off for Border Time riders",
          "$5 off purchases of $25 or more",
          "Free welcome perk when you show this code",
        ],
      },
      previewBadges: {
        food_drink: "2x1",
        pharmacy_health: "15% off",
        currency_exchange: "VIP Rate",
        fuel_auto: "$5 off",
        retail_shopping: "15% off",
        parking_transport: "20% off",
        services: "15% off",
        other: "15% off",
      },
      repToggle: "Invited by a Border Time partner rep?",
      rep: "Partner rep name",
      repPlaceholder: "Name, if someone invited you",
      reviewTitle: "Everything look right?",
      reviewBody: "Here is a quick preview of your business. You can edit any detail before opening your dashboard.",
      reviewPreviewLabel: "Preview in the rider app",
      reviewSummaryTitle: "Your partner profile",
      reviewBusiness: "Business",
      reviewLocation: "Location & bridge",
      reviewContact: "Contact & hours",
      reviewLaunch: "Launch plan",
      footnote: "No card required. Founding partners create and validate coupons at no charge during rollout.",
      submit: "Join and open the dashboard",
      submitting: "Creating your dashboard...",
      doneTitle: (bizName) => `You're in, ${bizName}`,
      doneBody: "Opening your partner dashboard now...",
      sidebarFallback: "New business",
      sidebarSetup: (current, total) => `Setup · Step ${current} of ${total}`,
      unlockHint: "Finish setup to unlock",
    },
    overview: {
      welcome: (name) => `Welcome, ${name}. Your tools are ready.`,
      liveTitle: (name) => `${name} is ready for Border Time riders`,
      priority: "Founding partner",
      firstCoupon: "Create first coupon",
      testValidation: "Test validation",
      activeCoupons: "Active coupons",
      activeDetail: "Ready at the counter",
      activateHint: "Activate one to test",
      redemptions: "Redemptions",
      lastValidated: (ago) => `Last one ${ago}`,
      noneYet: "None redeemed yet",
      draftPaused: "Draft and paused",
      offersCreated: (n) => `${n} offer${n === 1 ? "" : "s"} created`,
      readiness: "Launch readiness",
      checklistTitle: "Launch checklist",
      checklistHint: "Finish these so you are first when coupons open to riders.",
      steps: {
        profile: "Application submitted",
        coupon: "Create the first coupon",
        validate: "Test the counter once",
        launch: "Approval and rider distribution",
      },
      profileDetail: (name, city) => `${name} · ${city}`,
      couponReady: (n) => `${n} coupon${n === 1 ? "" : "s"} ready to validate`,
      couponDraft: "Draft saved. Activate it when you want to test.",
      couponEmpty: "A template takes under a minute.",
      validated: (n) => `${n} validation${n === 1 ? "" : "s"} logged`,
      validateEmpty: "Try a code from Validate, or the staff counter link.",
      launchLive: "Approved and live for riders",
      launchApproved: "Approved, queued for your corridor",
      launchWaiting: "Reviewed in the order applications are completed",
      create: "Create",
      test: "Test",
      previewTitle: "Rider preview",
      previewHint: "How the offer looks to someone crossing.",
      manage: "Manage coupons",
      createOne: "Create one",
      previewEmptyTitle: "No coupon yet",
      previewEmptyDetail: "Start from a template so the team can preview and test it.",
      staffTitle: "Counter access",
      staffHint: "Cashiers use these. They do not need your Google account.",
      businessCode: "Business code",
      storePin: "Store PIN",
      copyPin: "Copy PIN",
      pinCopied: "PIN copied",
      copyLink: "Copy staff link",
      linkCopied: "Link copied",
      openCounter: "Open counter",
      recentTitle: "Recent validations",
      recentHint: "Every redemption you or the counter confirmed.",
      openValidator: "Open validator",
      recentEmptyTitle: "No redemptions yet",
      recentEmptyDetail: "Activate a coupon, then run a test from Validate.",
      note: (text) => `Note: ${text}`,
      staffBadge: "Staff PIN",
      ownerBadge: "Owner",
    },
    coupons: {
      editTitle: "Edit coupon",
      createTitle: "Create a coupon",
      hint: "Start from a template or write your own. Active coupons can be validated right away.",
      closeBuilder: "Close builder",
      templates: "Templates",
      offerType: "Offer type",
      code: "Counter code",
      codePlaceholder: "CAFE-2X1",
      auto: "Auto",
      badge: "Badge",
      badgePlaceholder: "15% off, 2x1, free drink",
      headlineEn: "Headline in English",
      headlineEnPlaceholder: "2x1 iced coffee while you wait",
      headlineEs: "Headline in Spanish",
      headlineEsPlaceholder: "2x1 en café helado mientras esperas",
      description: "Short description",
      descriptionPlaceholder: "Two blocks from the bridge. Show this before you pay.",
      terms: "Rules",
      termsPlaceholder: "One per customer per day.",
      expires: "End date",
      max: "Max redemptions",
      unlimited: "Unlimited",
      initialState: "Starts as",
      stateActive: "Active",
      stateDraft: "Draft",
      statePaused: "Paused",
      update: "Update coupon",
      saveCoupon: "Save coupon",
      saving: "Saving...",
      preview: "Preview",
      listTitle: "Your coupons",
      listHint: "Active coupons work in Validate and on the staff counter.",
      filterLabel: "Filter coupons",
      filters: { all: "All", active: "Active", draft: "Draft", paused: "Paused", expired: "Expired" },
      searchPlaceholder: "Search code or headline",
      searchLabel: "Search coupons",
      emptyTitle: "No coupons yet",
      emptyDetail: "Create one above so the counter can practice.",
      noMatchTitle: "Nothing matches",
      noMatchDetail: "Clear the search or switch the filter.",
      redeemed: (count, max) =>
        max === null
          ? `${count.toLocaleString("en-US")} redeemed`
          : `${count.toLocaleString("en-US")} / ${max.toLocaleString("en-US")} redeemed`,
      ends: (date) => `Ends ${date}`,
      copyCode: "Code",
      pause: "Pause",
      activate: "Activate",
      edit: "Edit",
      confirmDelete: "Confirm delete",
      delete: (code) => `Delete ${code}`,
      editNamed: (code) => `Edit ${code}`,
    },
    preview: {
      fallbackTitle: "Your coupon headline",
      showAtCounter: "Show at counter",
      codeFallback: "CODE-001",
      ends: (date) => `Ends ${date}`,
      noExpiry: "No end date",
    },
    validate: {
      title: "Counter check",
      hint: "Type the code a customer shows, then confirm the redemption.",
      code: "Coupon code",
      placeholder: "CAFE-2X1",
      check: "Check",
      checking: "Checking...",
      quickTest: "Try an active code",
      note: "Note for the register",
      notePlaceholder: "Receipt or table, optional",
      enterCode: "Enter a coupon code first.",
      redeemedTitle: "Redeemed",
      validTitle: "Valid coupon",
      invalidTitle: "Cannot redeem",
      validLeft: (n) =>
        n === 1 ? "Valid. 1 redemption left." : `Valid. ${n.toLocaleString("en-US")} redemptions left.`,
      validReady: "Valid. Ready to redeem.",
      redeemedLog: "Redeemed and logged.",
      reasons: {
        not_found: "No coupon matches that code.",
        draft: "This coupon is still a draft. Activate it first.",
        paused: "This coupon is paused.",
        not_started: "This coupon has not started yet.",
        expired: "This coupon has expired.",
        limit_reached: "This coupon has reached its limit.",
      },
      confirm: "Confirm and redeem",
      confirming: "Confirming...",
      total: (count, max) =>
        max === null
          ? `${count.toLocaleString("en-US")} redeemed`
          : `${count.toLocaleString("en-US")} / ${max.toLocaleString("en-US")} redeemed`,
      staffTitle: "Staff counter",
      staffHint: "A register screen that does not use your Google account.",
      businessCode: "Business code",
      storePin: "Store PIN",
      newPin: "New PIN",
      rotating: "Rotating...",
      copyPin: "Copy PIN",
      pinCopied: "PIN copied",
      copyLink: "Copy staff link",
      linkCopied: "Link copied",
      openCounter: "Open counter",
      staffBody: "Staff open the link, enter the PIN once per shift, and validate in one tap. A new PIN locks out the old one.",
      logTitle: "Validation log",
      logHint: "Newest redemption first.",
      logEmptyTitle: "No redemptions yet",
      logEmptyDetail: "Check a code above to test the counter.",
      staffBadge: "Staff PIN",
      ownerBadge: "Owner",
    },
    profile: {
      joined: (when) => `Joined ${when}`,
      code: (slug) => `Code: ${slug}`,
      rep: (name) => `Rep: ${name}`,
      storeTitle: "Store",
      storeHint: "Shown to the partner team, and to riders when coupons go live.",
      name: "Business name",
      category: "Category",
      side: "Border side",
      city: "City",
      corridor: "Crossing",
      address: "Address or landmark",
      whatsapp: "WhatsApp",
      phone: "Store phone",
      hours: "Hours",
      website: "Instagram or website",
      websitePlaceholder: "https://instagram.com/...",
      prefsTitle: "Launch",
      prefsHint: "Helps the partner team schedule you.",
      readiness: "Readiness",
      idea: "First offer note",
      repLabel: "Partner rep",
    },
    staff: {
      badge: "Staff counter",
      lock: "Lock",
      ownerLogin: "Owner login",
      unlockTitle: "Unlock the counter",
      unlockBody: "Enter the business code and the 6-character store PIN from the owner dashboard.",
      businessCode: "Business code",
      codePlaceholder: "cafe-del-puente",
      storePin: "Store PIN",
      pinPlaceholder: "6-character PIN",
      unlock: "Unlock counter",
      unlocking: "Unlocking...",
      unlocked: "Counter unlocked",
      customerCode: "Customer coupon code",
      codeFieldPlaceholder: "Enter code",
      note: "Note",
      notePlaceholder: "Optional",
      check: "Check coupon",
      checking: "Checking...",
      redeemed: "Coupon redeemed",
      valid: "Valid",
      invalid: "Not valid",
      confirm: "Confirm and redeem",
      confirming: "Confirming...",
      shift: (n) => `This shift (${n})`,
    },
  },
  es: {
    metaTitle: "Border Time Negocios",
    metaDescription:
      "Lista de espera, cupones y validación en caja para negocios junto a los puertos terrestres.",
    metaBrand: "Border Time Negocios",
    sectionTitle: (section) => `${section} · Border Time Negocios`,
    brand: "Negocios",
    staffCounter: "Caja",
    riderApp: "App de cruces",
    footerHeadline: "Revisan la espera antes de cruzar.",
    footerHeadlineMuted: "Dales una razón para detenerse.",
    footerNote:
      "Los tiempos vienen de la Oficina de Aduanas y Protección Fronteriza de EE. UU. (CBP). Border Time es una app independiente. No es CBP, el Departamento de Seguridad Nacional ni la aduana del otro lado.",
    signOut: "Cerrar sesión",
    signingOut: "Cerrando sesión...",
    openNavigation: "Abrir menú",
    newCoupon: "Nuevo cupón",
    validateCode: "Validar código",
    activeCount: (n) => (n === 1 ? "1 activo" : `${n} activos`),
    staffCounterMode: "Modo caja",
    continueGoogle: "Continuar con Google",
    openingGoogle: "Abriendo Google...",
    googleFailed: "No se pudo iniciar sesión con Google. Intenta de nuevo.",
    save: "Guardar cambios",
    saving: "Guardando...",
    saved: "Perfil guardado.",
    cancel: "Cancelar",
    close: "Cerrar editor",
    copy: "Copiar",
    copied: "Copiado",
    phoneCountry: "Código de país",
    phoneCountries: {
      mx: "México",
      us: "Estados Unidos",
      ca: "Canadá",
    },
    nav: { workspace: "Cupones y caja", account: "Negocio" },
    sections: {
      overview: {
        label: "Resumen",
        subtitle: "Lista de espera, ofertas activas y si la caja ya puede validar.",
      },
      coupons: {
        label: "Cupones",
        subtitle: "Redacta, previsualiza y administra los cupones que se canjean en caja.",
      },
      validate: {
        label: "Validar",
        subtitle: "Revisa un código en segundos, o pasa el PIN de tienda a la caja.",
      },
      profile: {
        label: "Perfil",
        subtitle: "Horario, cruce, WhatsApp y cuándo quieres salir en vivo.",
      },
    },
    categories: sharedCategories.es,
    sides: {
      mx: { label: "Lado México", detail: "Matamoros, Reynosa, Nuevo Laredo y cerca." },
      us: { label: "Lado EE. UU.", detail: "Brownsville, McAllen, Laredo, El Paso y cerca." },
      both: { label: "Ambos lados", detail: "Un local en cada lado de la frontera." },
    },
    intents: {
      ready_now: { label: "Listo para un cupón ahora", detail: "Ya tenemos una oferta para probar con clientes." },
      soon: { label: "Salimos en 30 días", detail: "Reserva nuestro lugar de socio fundador." },
      exploring: { label: "Conociendo Border Time", detail: "Avísennos cuando abran las ofertas." },
    },
    offerTypes: {
      percent_off: "% de descuento",
      amount_off: "$ de descuento",
      free_item: "Producto gratis",
      bogo: "2x1",
      fixed_price: "Precio especial",
    },
    templates: {
      "wait-coffee": "Café mientras espera",
      "percent-meal": "Descuento en comida",
      "free-perk": "Extra gratis",
      "dollar-off": "Ahorro en pesos o dólares",
      "exchange-rate": "Bono de cambio",
    },
    status: {
      waitlisted: {
        label: "En lista",
        summary:
          "Tu lugar está reservado. Arma y prueba cupones con tu equipo. La colocación para cruces abre con tu corredor.",
      },
      approved: {
        label: "Aprobado",
        summary: "El negocio ya está verificado. Activa un cupón y prueba la caja para salir en vivo.",
      },
      live: {
        label: "En vivo",
        summary: "Aprobado para quienes cruzan. Los cupones activos se canjean en caja.",
      },
      paused: {
        label: "En pausa",
        summary: "Este perfil está en pausa. Actualízalo o habla con tu contacto de Border Time para reanudar.",
      },
    },
    couponState: {
      active: "Activo",
      draft: "Borrador",
      paused: "En pausa",
      scheduled: "Programado",
      expired: "Vencido",
      limit_reached: "Límite alcanzado",
    },
    tips: {
      title_short: "Escribe un título que diga qué se lleva quien cruza.",
      value_short: "Agrega una insignia corta: 15% de descuento, 2x1 o $5 menos.",
      percent_weak: "Menos de 10% casi no convierte. Prueba 10–20%, o un extra gratis.",
      needs_expiry: "Pon una fecha de fin para que caja y clientes sepan cuándo termina.",
      needs_terms: "Agrega una regla, por ejemplo uno por persona al día.",
    },
    quality: {
      title: "Revisión de la oferta",
      strong: "Sólida",
      good: "Bien",
      needsPolish: "Hay que pulir",
      clear: "Título, valor, reglas y fecha de fin están listos.",
    },
    ago: {
      justNow: "Ahora",
      minutes: (n) => `hace ${n} min`,
      hours: (n) => `hace ${n} h`,
      days: (n) => `hace ${n} d`,
    },
    errors: {
      generic: "Algo salió mal. Intenta de nuevo.",
      network: "Error de red. Intenta de nuevo.",
      name: "Escribe el nombre del negocio, al menos 2 caracteres.",
      city: "Escribe la ciudad donde operas.",
      code: "Usa de 3 a 20 letras, números o guiones.",
      title: "Pon un título corto al cupón.",
      value: "Agrega una insignia corta, como 15% o 2x1.",
      dates: "La fecha de fin tiene que ser después de la de inicio.",
      taken: "Ese código ya se usa. Elige otro.",
      notFound: "No se encontró ese cupón.",
      onboarding: "Termina el perfil del negocio primero.",
      pin: "El código del negocio o el PIN de tienda no coincide.",
      pinChanged: "El PIN de tienda cambió. Pide el nuevo al dueño.",
      tooMany: "Demasiados intentos. Espera un minuto.",
    },
    signIn: {
      headline: "Llega a quien cruza mientras espera.",
      body: "Entra a la lista de socios. Arma cupones, prueba la caja y sal en vivo cuando abra tu corredor.",
      staffLink: "Validar con PIN de tienda",
      waitlistTitle: "Lista, luego tu corredor",
      waitlistBody: "Comparte el puente más cercano y una primera oferta. Tu contacto te pone en vivo cuando abra ese cruce.",
      registerTitle: "Hecho para la caja",
      registerBody: "Cupones en los dos idiomas, con reglas claras y fecha de fin. La caja confirma con un PIN.",
      sample: "Oferta de ejemplo",
      riderView: "Vista del cruce",
      counterView: "Revisión en caja",
      previewLabel: "Vista previa",
      counterCode: "Código en caja",
      valid: "Válido",
      counterDetail: "Uno por cliente al día. Quedan 38 canjes.",
      counterFoot: "Sin sesión del dueño en el teléfono de caja",
      ready: "Listo para canjear",
      openRider: "Abrir la app de cruces",
      sampleTitle: "2x1 café helado o agua fresca",
      sampleBody: "A dos cuadras del Puente Nuevo. Muéstralo antes de pagar.",
      sampleTerms: "Uno por cliente al día. Vaso mediano o grande.",
      sampleExpires: "31 ene",
    },
    onboarding: {
      step: "Socio fundador",
      duration: "~1 min",
      stepOf: (current, total) => `Paso ${current} de ${total}`,
      stepLabels: {
        name: "Negocio",
        category: "Categoría",
        location: "Ubicación",
        contact: "Contacto",
        launch: "Oferta",
        review: "Revisar",
      },
      optional: "Opcional",
      back: "Atrás",
      continue: "Continuar",
      skip: "Omitir por ahora",
      returnToReview: "Guardar y volver a revisar",
      edit: "Editar",
      notAdded: "Sin agregar aún",
      headline: "Cuéntanos de tu negocio",
      body: "Después se abre el panel. Puedes crear cupones, ver cómo se ven y probar la caja mientras sale tu corredor.",
      nameTitle: (firstName) =>
        firstName ? `Hola, ${firstName} — ¿cómo se llama tu negocio?` : "¿Cómo se llama tu negocio?",
      nameBody: "Usa el nombre con el que te ubican tus clientes. Puedes cambiarlo después.",
      nameHint: "Presiona Enter para continuar",
      slugLabel: "Código de negocio",
      categoryTitle: (bizName) => `¿Qué tipo de negocio es ${bizName}?`,
      categoryBody: "Así quienes cruzan ubican rápido tu oferta junto a su puente.",
      locationTitle: (bizName) => `¿Dónde encuentran a ${bizName}?`,
      locationBody: "Agrupamos las ofertas por puente para mostrarte justo en su ruta.",
      cityQuickPick: "Ciudades fronterizas frecuentes",
      corridorQuickPick: "Cruces frecuentes",
      bridgeTitle: "Negocio y puente",
      bridgeBody: "Las ofertas se agrupan por cruce, para que se vean en la ruta.",
      name: "Nombre del negocio",
      namePlaceholder: "Café del Puente",
      category: "Categoría",
      side: "¿De qué lado de la frontera?",
      city: "Ciudad",
      cityPlaceholder: "Matamoros o Brownsville",
      corridor: "Puente más cercano",
      corridorPlaceholder: "Brownsville / Matamoros",
      contactTitle: "¿Cómo te contactamos y dónde llegan?",
      contactBody: "Todo aquí es opcional — puedes agregarlo o cambiarlo luego en Perfil.",
      whatsapp: "WhatsApp o teléfono",
      whatsappPlaceholder: "+52 868 000 0000",
      hours: "Horario habitual",
      hoursPlaceholder: "Lun–sáb 7:00 – 20:00",
      hoursPresets: [
        "Lun–sáb 8:00 – 20:00",
        "Todos los días 7:00 – 21:00",
        "Lun–vie 9:00 – 18:00",
        "Abierto 24 horas",
      ],
      address: "Calle o referencia cerca del puente",
      addressPlaceholder: "A 2 cuadras del Puente Nuevo",
      launchTitle: "¿Cuándo quieres lanzar tu primer cupón?",
      launchBody: "Tu panel se abre de inmediato para que armes y pruebes cupones con tu equipo.",
      when: "Ritmo de salida",
      idea: "Idea de primera oferta",
      ideaPlaceholder: "2x1 en café helado para quien espera en el puente",
      ideaStarters: "Toca una idea para empezar",
      offerIdeas: {
        food_drink: [
          "2x1 en café helado o agua fresca mientras esperas",
          "Bebida gratis en la compra de un desayuno",
          "15% de descuento en tu orden al cruzar",
        ],
        pharmacy_health: [
          "15% de descuento en tu compra de farmacia",
          "Consulta gratis al surtir tu receta",
          "$100 MXN menos en compras desde $500",
        ],
        currency_exchange: [
          "Tipo de cambio preferencial USD/MXN desde $100 USD",
          "Sin comisión para usuarios de Border Time",
          "Mejor margen del día al mostrar este cupón",
        ],
        fuel_auto: [
          "$5 USD menos en lavado completo cerca del puente",
          "Revisión de llantas gratis en cambio de aceite",
          "15% de descuento en autolavado exprés",
        ],
        retail_shopping: [
          "15% de descuento en tu primera visita",
          "$5 USD menos en compras de $25 o más",
          "Regalo sorpresa en compras desde $40 USD",
        ],
        parking_transport: [
          "Primera hora de estacionamiento gratis",
          "20% de descuento en tarifa del día",
          "$5 USD menos en traslado redondo al puente",
        ],
        services: [
          "15% de descuento en tu primera cita",
          "Atención preferente con Border Time",
          "$10 USD menos en servicios desde $50",
        ],
        other: [
          "15% de descuento para usuarios de Border Time",
          "$5 USD menos en compras de $25 o más",
          "Extra gratis al mostrar este código en caja",
        ],
      },
      previewBadges: {
        food_drink: "2x1",
        pharmacy_health: "15%",
        currency_exchange: "Tipo VIP",
        fuel_auto: "$5 menos",
        retail_shopping: "15%",
        parking_transport: "20%",
        services: "15%",
        other: "15%",
      },
      repToggle: "¿Te invitó alguien de Border Time?",
      rep: "Nombre del contacto",
      repPlaceholder: "Nombre, si alguien te invitó",
      reviewTitle: "¿Todo se ve bien?",
      reviewBody: "Así se verá tu negocio. Puedes editar cualquier paso antes de abrir tu panel.",
      reviewPreviewLabel: "Vista previa en la app de cruces",
      reviewSummaryTitle: "Tu perfil de socio",
      reviewBusiness: "Negocio",
      reviewLocation: "Ubicación y puente",
      reviewContact: "Contacto y horario",
      reviewLaunch: "Plan de salida",
      footnote: "Sin tarjeta. Los socios fundadores crean y validan cupones sin costo durante el arranque.",
      submit: "Unirme y abrir el panel",
      submitting: "Creando tu panel...",
      doneTitle: (bizName) => `Listo, ${bizName}`,
      doneBody: "Abriendo tu panel de socio...",
      sidebarFallback: "Nuevo negocio",
      sidebarSetup: (current, total) => `Configuración · Paso ${current} de ${total}`,
      unlockHint: "Termina el registro para abrir",
    },
    overview: {
      welcome: (name) => `Hola, ${name}. Tus herramientas ya están listas.`,
      liveTitle: (name) => `${name} ya puede verse en Border Time`,
      priority: "Socio fundador",
      firstCoupon: "Crear el primer cupón",
      testValidation: "Probar validación",
      activeCoupons: "Cupones activos",
      activeDetail: "Listos en caja",
      activateHint: "Activa uno para probar",
      redemptions: "Canjes",
      lastValidated: (ago) => `El último ${ago}`,
      noneYet: "Todavía no hay canjes",
      draftPaused: "Borrador y en pausa",
      offersCreated: (n) => (n === 1 ? "1 oferta creada" : `${n} ofertas creadas`),
      readiness: "Listo para salir",
      checklistTitle: "Lista para salir",
      checklistHint: "Completa esto para ir primero cuando los cupones se muestren a quien cruza.",
      steps: {
        profile: "Solicitud enviada",
        coupon: "Crea el primer cupón",
        validate: "Prueba la caja una vez",
        launch: "Aprobación y distribución",
      },
      profileDetail: (name, city) => `${name} · ${city}`,
      couponReady: (n) => (n === 1 ? "1 cupón listo para validar" : `${n} cupones listos para validar`),
      couponDraft: "Borrador guardado. Actívalo cuando quieras probar.",
      couponEmpty: "Una plantilla toma menos de un minuto.",
      validated: (n) => (n === 1 ? "1 validación registrada" : `${n} validaciones registradas`),
      validateEmpty: "Prueba un código en Validar, o con el enlace de caja.",
      launchLive: "Aprobado y en vivo para quien cruza",
      launchApproved: "Aprobado, en fila para tu corredor",
      launchWaiting: "Se revisan en el orden en que se completan",
      create: "Crear",
      test: "Probar",
      previewTitle: "Vista para quien cruza",
      previewHint: "Así se ve la oferta.",
      manage: "Administrar cupones",
      createOne: "Crear uno",
      previewEmptyTitle: "Aún no hay cupón",
      previewEmptyDetail: "Empieza con una plantilla para previsualizar y probar.",
      staffTitle: "Acceso de caja",
      staffHint: "La caja usa esto. No necesita tu cuenta de Google.",
      businessCode: "Código del negocio",
      storePin: "PIN de tienda",
      copyPin: "Copiar PIN",
      pinCopied: "PIN copiado",
      copyLink: "Copiar enlace de caja",
      linkCopied: "Enlace copiado",
      openCounter: "Abrir caja",
      recentTitle: "Validaciones recientes",
      recentHint: "Cada canje que confirmaste tú o la caja.",
      openValidator: "Abrir validador",
      recentEmptyTitle: "Aún no hay canjes",
      recentEmptyDetail: "Activa un cupón y haz una prueba en Validar.",
      note: (text) => `Nota: ${text}`,
      staffBadge: "PIN de caja",
      ownerBadge: "Dueño",
    },
    coupons: {
      editTitle: "Editar cupón",
      createTitle: "Crear un cupón",
      hint: "Empieza con una plantilla o escribe el tuyo. Los activos se pueden validar de inmediato.",
      closeBuilder: "Cerrar editor",
      templates: "Plantillas",
      offerType: "Tipo de oferta",
      code: "Código en caja",
      codePlaceholder: "CAFE-2X1",
      auto: "Auto",
      badge: "Insignia",
      badgePlaceholder: "15%, 2x1, bebida gratis",
      headlineEn: "Título en inglés",
      headlineEnPlaceholder: "2x1 iced coffee while you wait",
      headlineEs: "Título en español",
      headlineEsPlaceholder: "2x1 en café helado mientras esperas",
      description: "Descripción corta",
      descriptionPlaceholder: "A dos cuadras del puente. Muéstralo antes de pagar.",
      terms: "Reglas",
      termsPlaceholder: "Uno por cliente al día.",
      expires: "Fecha de fin",
      max: "Máximo de canjes",
      unlimited: "Sin límite",
      initialState: "Empieza como",
      stateActive: "Activo",
      stateDraft: "Borrador",
      statePaused: "En pausa",
      update: "Actualizar cupón",
      saveCoupon: "Guardar cupón",
      saving: "Guardando...",
      preview: "Vista previa",
      listTitle: "Tus cupones",
      listHint: "Los activos funcionan en Validar y en la caja.",
      filterLabel: "Filtrar cupones",
      filters: { all: "Todos", active: "Activos", draft: "Borrador", paused: "En pausa", expired: "Vencidos" },
      searchPlaceholder: "Buscar código o título",
      searchLabel: "Buscar cupones",
      emptyTitle: "Aún no hay cupones",
      emptyDetail: "Crea uno arriba para que la caja practique.",
      noMatchTitle: "Nada coincide",
      noMatchDetail: "Borra la búsqueda o cambia el filtro.",
      redeemed: (count, max) =>
        max === null
          ? `${count.toLocaleString("es-MX")} canjeados`
          : `${count.toLocaleString("es-MX")} / ${max.toLocaleString("es-MX")} canjeados`,
      ends: (date) => `Termina ${date}`,
      copyCode: "Código",
      pause: "Pausar",
      activate: "Activar",
      edit: "Editar",
      confirmDelete: "Confirmar borrado",
      delete: (code) => `Borrar ${code}`,
      editNamed: (code) => `Editar ${code}`,
    },
    preview: {
      fallbackTitle: "Título del cupón",
      showAtCounter: "Mostrar en caja",
      codeFallback: "CODIGO-001",
      ends: (date) => `Termina ${date}`,
      noExpiry: "Sin fecha de fin",
    },
    validate: {
      title: "Revisión en caja",
      hint: "Escribe el código que muestra el cliente y confirma el canje.",
      code: "Código del cupón",
      placeholder: "CAFE-2X1",
      check: "Revisar",
      checking: "Revisando...",
      quickTest: "Prueba un código activo",
      note: "Nota de caja",
      notePlaceholder: "Ticket o mesa, opcional",
      enterCode: "Primero escribe un código.",
      redeemedTitle: "Canjeado",
      validTitle: "Cupón válido",
      invalidTitle: "No se puede canjear",
      validLeft: (n) => (n === 1 ? "Válido. Queda 1 canje." : `Válido. Quedan ${n.toLocaleString("es-MX")} canjes.`),
      validReady: "Válido. Listo para canjear.",
      redeemedLog: "Canjeado y registrado.",
      reasons: {
        not_found: "Ningún cupón coincide con ese código.",
        draft: "Este cupón sigue en borrador. Actívalo primero.",
        paused: "Este cupón está en pausa.",
        not_started: "Este cupón todavía no empieza.",
        expired: "Este cupón ya venció.",
        limit_reached: "Este cupón ya llegó a su límite.",
      },
      confirm: "Confirmar y canjear",
      confirming: "Confirmando...",
      total: (count, max) =>
        max === null
          ? `${count.toLocaleString("es-MX")} canjeados`
          : `${count.toLocaleString("es-MX")} / ${max.toLocaleString("es-MX")} canjeados`,
      staffTitle: "Caja del personal",
      staffHint: "Una pantalla de caja que no usa tu cuenta de Google.",
      businessCode: "Código del negocio",
      storePin: "PIN de tienda",
      newPin: "PIN nuevo",
      rotating: "Cambiando...",
      copyPin: "Copiar PIN",
      pinCopied: "PIN copiado",
      copyLink: "Copiar enlace de caja",
      linkCopied: "Enlace copiado",
      openCounter: "Abrir caja",
      staffBody:
        "El personal abre el enlace, escribe el PIN una vez por turno y valida con un toque. Un PIN nuevo bloquea el anterior.",
      logTitle: "Registro de validaciones",
      logHint: "El canje más reciente primero.",
      logEmptyTitle: "Aún no hay canjes",
      logEmptyDetail: "Revisa un código arriba para probar la caja.",
      staffBadge: "PIN de caja",
      ownerBadge: "Dueño",
    },
    profile: {
      joined: (when) => `Desde ${when}`,
      code: (slug) => `Código: ${slug}`,
      rep: (name) => `Contacto: ${name}`,
      storeTitle: "Local",
      storeHint: "Lo ve el equipo de socios y, cuando salgas en vivo, quien cruza.",
      name: "Nombre del negocio",
      category: "Categoría",
      side: "Lado de la frontera",
      city: "Ciudad",
      corridor: "Cruce",
      address: "Dirección o referencia",
      whatsapp: "WhatsApp",
      phone: "Teléfono del local",
      hours: "Horario",
      website: "Instagram o sitio",
      websitePlaceholder: "https://instagram.com/...",
      prefsTitle: "Salida",
      prefsHint: "Ayuda al equipo a programarte.",
      readiness: "Listo para",
      idea: "Nota de la primera oferta",
      repLabel: "Contacto de Border Time",
    },
    staff: {
      badge: "Caja",
      lock: "Bloquear",
      ownerLogin: "Entrar como dueño",
      unlockTitle: "Abrir la caja",
      unlockBody: "Escribe el código del negocio y el PIN de 6 caracteres del panel del dueño.",
      businessCode: "Código del negocio",
      codePlaceholder: "cafe-del-puente",
      storePin: "PIN de tienda",
      pinPlaceholder: "PIN de 6 caracteres",
      unlock: "Abrir caja",
      unlocking: "Abriendo...",
      unlocked: "Caja abierta",
      customerCode: "Código del cliente",
      codeFieldPlaceholder: "Escribe el código",
      note: "Nota",
      notePlaceholder: "Opcional",
      check: "Revisar cupón",
      checking: "Revisando...",
      redeemed: "Cupón canjeado",
      valid: "Válido",
      invalid: "No válido",
      confirm: "Confirmar y canjear",
      confirming: "Confirmando...",
      shift: (n) => `Este turno (${n})`,
    },
  },
};

export function businessAgo(value: string | null | undefined, now: number, copy: BusinessCopy): string {
  if (!value) return copy.overview.noneYet;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return copy.overview.noneYet;
  const seconds = Math.max(0, Math.round((now - date.getTime()) / 1000));
  if (seconds < 60) return copy.ago.justNow;
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return copy.ago.minutes(minutes);
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return copy.ago.hours(hours);
  const days = Math.floor(hours / 24);
  if (days < 31) return copy.ago.days(days);
  return new Intl.DateTimeFormat(copy === BUSINESS_COPY.es ? "es-MX" : "en-US", {
    month: "short",
    day: "numeric",
    timeZone: "America/Chicago",
  }).format(date);
}

export function businessMoment(value: string, locale: "en" | "es"): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat(locale === "es" ? "es-MX" : "en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    timeZone: "America/Chicago",
    timeZoneName: "short",
  }).format(date);
}

export function businessDay(value: string, locale: "en" | "es"): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat(locale === "es" ? "es-MX" : "en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "America/Chicago",
  }).format(date);
}

/** Maps an API `code` onto partner copy. Unknown codes use the generic line. */
export function businessError(code: string | undefined, copy: BusinessCopy): string {
  switch (code) {
    case "name":
      return copy.errors.name;
    case "city":
      return copy.errors.city;
    case "code":
      return copy.errors.code;
    case "title":
      return copy.errors.title;
    case "value":
      return copy.errors.value;
    case "dates":
      return copy.errors.dates;
    case "taken":
      return copy.errors.taken;
    case "not_found":
      return copy.errors.notFound;
    case "onboarding":
      return copy.errors.onboarding;
    case "pin":
      return copy.errors.pin;
    case "pin_changed":
      return copy.errors.pinChanged;
    case "too_many":
      return copy.errors.tooMany;
    case "network":
      return copy.errors.network;
    default:
      return copy.errors.generic;
  }
}
