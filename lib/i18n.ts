import {
  portName,
  readLane,
  type Mode,
  type PortName,
  type Reading,
  type StatusKey,
  type Tone,
} from "@/lib/ports";
import { REFERRAL_LABEL, type Referral } from "@/lib/referral";
import type { PortWaitTime } from "@/lib/border-wait-times";
import { BUSINESS_COPY, type BusinessCopy } from "@/lib/business-copy";
import { PACKET_COPY, type TramitesPacketCopy } from "@/lib/tramites-packet-copy";

export type Locale = "en" | "es";

export const LOCALE_COOKIE = "usbordertime.lang";
export const LOCALE_STORAGE_KEY = "usbordertime.lang.v1";

/** Public address for questions and for deleting an account. */
export const CONTACT_EMAIL = "privacy@usbordertime.com";

export function isLocale(value: unknown): value is Locale {
  return value === "en" || value === "es";
}

type ModeCopy = Record<Exclude<Mode, "sentri">, string>;

export type Copy = {
  metaTitle: string;
  metaDescription: string;
  guidesTitle: string;
  /** Short label for a link to the public guides. */
  guidesLink: string;
  guidesDescription: string;
  guidesLead: string;
  guideStartHere: string;
  guideRelated: string;
  guideLiveHeading: string;
  guideLiveBody: string;
  guideOpenApp: string;
  guideSourceNote: string;
  guideOtherLanguage: string;
  guideAllGuides: string;
  guideLangName: string;
  guideBadge: string;
  guideRead: string;
  guideOpenShort: string;
  wallet: string;
  crossings: string;
  browse: string;
  nothingSaved: string;
  done: string;
  refresh: string;
  emptyTitle: string;
  emptyBody: string;
  browseCrossings: string;
  addCrossing: string;
  startWithBrownsville: string;
  loading: string;
  searchLabel: string;
  searchPlaceholder: string;
  clearSearch: string;
  border: string;
  mexico: string;
  canada: string;
  all: string;
  add: string;
  added: string;
  showDetails: (name: string) => string;
  hideDetails: (name: string) => string;
  addToWallet: (name: string) => string;
  removeFromWalletNamed: (name: string) => string;
  noMatch: (query: string) => string;
  noCrossings: string;
  noMatchHint: string;
  loadErrorTitle: string;
  loadErrorBody: string;
  tryAgain: string;
  laneType: string;
  live: string;
  cameraLabel: (name: string) => string;
  cameraUnavailable: string;
  cameraViews: string;
  cameraRetry: string;
  cameraLoading: string;
  cameraUpdated: (ago: string) => string;
  cameraStale: (ago: string) => string;
  cameraOffline: string;
  cameraSource: string;
  cameraOfficial: string;
  cameraThirdParty: string;
  hourUnit: string;
  minuteUnit: string;
  notPublished: string;
  status: string;
  hours: string;
  reported: string;
  unknown: string;
  unavailable: string;
  open: string;
  hoursUnavailable: string;
  localTime: (time: string) => string;
  removeFromWallet: string;
  sections: string;
  languageToSpanish: string;
  languageToEnglish: string;
  themeToLight: string;
  themeToDark: string;
  brandName: string;
  signInTitle: string;
  signInBody: string;
  signInWithGoogle: string;
  signInSwipe: string;
  /** The suggestion shown to someone using the app without an account. */
  nudgeTitle: string;
  nudgeBody: string;
  nudgeDismiss: string;
  /** Alerts, alarms, and Ask need an account. */
  alertSignIn: string;
  schedulesSignInTitle: string;
  schedulesSignInBody: string;
  askSignInTitle: string;
  askSignInBody: string;
  signInRedirecting: string;
  signInHeadline: string;
  signInSample: string;
  inAppTitle: (app: string) => string;
  inAppBody: string;
  inAppOpen: string;
  inAppCopy: string;
  inAppCopied: string;
  inAppHintIos: string;
  referralTitle: string;
  referralBody: string;
  referralContinue: string;
  referralSaving: string;
  referralFailed: string;
  referralOption: Record<Referral, string>;
  locationTitle: string;
  locationBody: string;
  locationShareOption: string;
  locationManualOption: string;
  locationFinding: string;
  locationDenied: string;
  locationNoMatch: string;
  locationFoundTitle: (city: string) => string;
  locationFoundBody: (count: number) => string;
  locationContinue: string;
  privacyPolicy: string;
  termsOfUse: string;
  admin: string;
  privacyTitle: string;
  privacyUpdated: string;
  privacyLead: string;
  privacySections: readonly { heading: string; body: string }[];
  termsTitle: string;
  termsUpdated: string;
  termsLead: string;
  termsSections: readonly { heading: string; body: string }[];
  back: string;
  signOut: string;
  streakDays: (days: number) => string;
  /** One name per level, lowest first. */
  streakLevels: readonly string[];
  streakStart: string;
  streakDetail: (best: number, total: number) => string;
  streakNext: (days: number, goal: number) => string;
  signedInAs: (name: string) => string;
  signInFailed: string;
  profileError: string;
  canadianBorder: string;
  mexicanBorder: string;
  cbpNotice: string;
  undo: string;
  view: string;
  announcementDismiss: string;
  notFoundTitle: string;
  notFoundCard: string;
  notFoundCrossing: string;
  notFoundRoute: string;
  notFoundLanes: string;
  notFoundHeadline: string;
  notFoundBody: string;
  backToWallet: string;
  closed: string;
  pageTitle: (title: string) => string;
  share: string;
  shareNamed: (name: string) => string;
  shareCopied: string;
  shareFailed: string;
  /** The line after a shared wait, above the link. Says what the link is and that it costs nothing. */
  shareInvite: string;
  /** Under the brand on a shared preview image, so a screenshot still says where it came from. */
  shareTagline: string;
  shareTitle: (name: string, wait: string) => string;
  shareWait: (
    name: string,
    minutes: number,
    lane: string,
    place: string,
  ) => string;
  shareStatus: (
    name: string,
    status: string,
    lane: string,
    place: string,
  ) => string;
  savedSummary: (count: number, updatedAt: string | null) => string;
  reportedCount: (count: number) => string;
  minutes: (count: number) => string;
  minuteWait: (count: number) => string;
  averageShort: (count: number) => string;
  averageRangeShort: (low: number, high: number) => string;
  averageLabel: (count: number) => string;
  averageRangeLabel: (low: number, high: number) => string;
  /** The live wait, under the expected one. */
  outlookNow: (count: number) => string;
  /** One line for a tile: the horizon and the live wait. */
  outlookCaption: (count: number) => string;
  /** What the arrow says to a screen reader. */
  trendLabel: Record<"up" | "down" | "steady", string>;
  outlookRightNow: string;
  outlookRowIn30: string;
  outlookRowIn60: string;
  outlookUsualRow: string;
  usualFlat: (count: number) => string;
  usualQuietAt: (time: string, count: number) => string;
  usualQuietFrom: (start: string, end: string, count: number) => string;
  usualNow: (count: number) => string;
  usualNowUpTo: (count: number, high: number) => string;
  usualAt: (time: string, count: number) => string;
  usualAtUpTo: (time: string, count: number, high: number) => string;
  usualNowNone: string;
  usualNone: (time: string) => string;
  usualEmpty: string;
  usualUnavailable: string;
  usualLoading: string;
  usualChart: string;
  usualTick: (hour: number) => string;
  lanesOpen: (open: number, max: number | null) => string;
  bookmark: (city: string) => string;
  removeBookmark: (city: string) => string;
  bookmarkedToast: (city: string) => string;
  removedBookmarkToast: (city: string) => string;
  addedToast: (name: string) => string;
  removedToast: (name: string) => string;
  reorderHint: string;
  sendBackHint: string;
  sentToBack: (name: string) => string;
  movedTo: (name: string, position: number, total: number) => string;
  alertTitle: string;
  alertOff: string;
  alertGroup: string;
  alertHintOff: string;
  alertHintOn: (lane: string, minutes: number) => string;
  alertOnToast: (name: string, lane: string, minutes: number) => string;
  alertOffToast: (name: string) => string;
  alertDenied: string;
  alertUnsupported: string;
  alertNeedsInstall: string;
  alertFailed: string;
  alertSchedule: string;
  schedules: string;
  schedulesSummary: (count: number) => string;
  ask: string;
  askSubtitle: string;
  askEmptyTitle: string;
  askEmptyBody: string;
  askSuggestions: readonly string[];
  askPlaceholder: string;
  askSend: string;
  askMic: string;
  askStop: string;
  askRecording: string;
  askThinking: string;
  askClear: string;
  askNote: string;
  askError: string;
  askBusy: string;
  askVoiceFailed: string;
  askNoSpeech: string;
  exchange: string;
  exchangeSeoTitle: string;
  exchangeSeoDescription: string;
  exchangeSeoUpdatedTitle: string;
  exchangeSeoUpdatedBody: string;
  exchangeSeoMoveTitle: string;
  exchangeSeoMoveBody: string;
  exchangeSubtitle: string;
  exchangeHave: string;
  exchangeGet: string;
  exchangeSwap: string;
  exchangeDaily: (date: string) => string;
  exchangeDisclaimer: string;
  exchangeStale: string;
  exchangeError: string;
  exchangeNote: string;
  exchangeCredit: string;
  exchangeTrend: string;
  exchangeTrendHint: string;
  exchangeTrendChart: string;
  exchangeTrendAt: (day: string, value: string) => string;
  exchangeTrendError: string;
  exchangeSpan7: string;
  exchangeSpan30: string;
  exchangeSpanLabel: string;
  askMicDenied: string;
  askMicUnsupported: string;
  scheduleEmptyTitle: string;
  scheduleEmptyBody: string;
  scheduleNeedBridge: string;
  scheduleNew: string;
  scheduleNewTitle: string;
  scheduleEditTitle: string;
  scheduleStepBridge: string;
  scheduleStepTime: string;
  scheduleStepDays: string;
  scheduleStepBridgeLabel: string;
  scheduleStepTimeLabel: string;
  scheduleStepDaysLabel: string;
  scheduleNext: string;
  scheduleBack: string;
  scheduleTime: string;
  scheduleHour: string;
  scheduleMinute: string;
  schedulePeriod: string;
  scheduleDays: string;
  scheduleEveryDay: string;
  scheduleWeekdays: string;
  scheduleLane: string;
  scheduleBridges: string;
  scheduleBridgesHint: (selected: number, max: number) => string;
  scheduleNoBridges: string;
  scheduleZone: (zone: string) => string;
  scheduleName: string;
  scheduleNamePlaceholder: string;
  scheduleNameHint: string;
  scheduleSave: string;
  scheduleSaving: string;
  scheduleDelete: string;
  scheduleClose: string;
  schedulePause: (time: string) => string;
  scheduleResume: (time: string) => string;
  schedulePauseName: (name: string) => string;
  scheduleResumeName: (name: string) => string;
  schedulePaused: string;
  scheduleLimit: string;
  scheduleFailed: string;
  scheduleMissing: string;
  checkIn: string;
  checkInHint: string;
  checkInOpen: (bridge: string) => string;
  /** The chat button's second line when there is something new. */
  /** Title of the profile menu row that jumps to the chat with something new. */
  chatUnreadMenu: string;
  chatUnreadHint: (messages: number, replies: number) => string;
  /** Screen-reader text for the unread badge on a card or the chat button. */
  chatUnreadLabel: (messages: number, replies: number) => string;
  checkInClose: string;
  checkInSheetTitle: string;
  checkInAt: (bridge: string) => string;
  checkInSignInTitle: string;
  checkInSignInBody: string;
  checkInNote: string;
  checkInNotePlaceholder: string;
  checkInNoteCount: (used: number, max: number) => string;
  checkInAddPhoto: string;
  checkInReplacePhoto: string;
  checkInTakePhoto: string;
  checkInCapture: string;
  checkInCameraCancel: string;
  checkInCameraUnavailable: string;
  checkInChoosePhoto: string;  checkInRemovePhoto: string;
  checkInPhotoAlt: string;
  checkInLocating: string;
  checkInSending: string;
  checkInPrivacy: string;
  checkInRecent: string;
  checkInEmpty: string;
  checkInYou: string;
  checkInRemove: string;
  checkInDeleteTitle: string;
  checkInDeleteBody: string;
  checkInDeleteBodyPhoto: string;
  checkInDeleteConfirm: string;
  checkInDeleteCancel: string;
  checkInLoadFailed: string;
  checkInDenied: string;
  checkInUnsupported: string;
  checkInImprecise: string;
  checkInFar: (miles: number, bridge: string) => string;
  checkInUnknown: string;
  checkInEmptyPost: string;
  checkInLanguage: string;
  checkInMuted: string;
  checkInClosed: string;
  checkInClosedHint: string;
  checkInReport: string;
  checkInReportTitle: string;
  checkInReportBody: string;
  checkInReportAbuse: string;
  checkInReportSpam: string;
  checkInReportPhoto: string;
  checkInReportOther: string;
  checkInReportConfirm: string;
  checkInReported: string;
  checkInLike: string;
  checkInOpenPhoto: (name: string) => string;
  checkInClosePhoto: string;
  checkInHelpful: string;
  checkInComposer: string;
  checkInSendLabel: string;
  checkInGuest: string;
  checkInReactFailed: string;
  checkInPhotoOf: (name: string) => string;
  checkInPhotoFailed: string;
  checkInFailed: string;
  checkInReply: (name: string) => string;
  checkInReplyingTo: (name: string) => string;
  checkInReplyCancel: string;
  checkInReplyPhoto: string;
  checkInNotifyReplies: string;
  checkInNotifyRepliesOn: string;
  checkInNotifyPromptTitle: string;
  checkInNotifyPromptBody: string;
  checkInNotifyPromptEnable: string;
  checkInNotifyPromptLater: string;
  checkInNotifyDeniedTitle: string;
  checkInNotifyDeniedBody: string;
  checkInNotifyInstallBody: string;
  checkInNotifyFailed: string;
  checkInReplyPushTitle: (name: string) => string;
  scheduleTitle: (time: string, lane: string) => string;
  scheduleWait: (name: string, minutes: number) => string;
  scheduleStatus: (name: string, status: string) => string;
  routesLead: string;
  routesSummary: (count: number) => string;
  routesMissing: string;
  scheduleTest: string;
  scheduleTestSending: string;
  scheduleTestSent: string;
  scheduleTestBody: string;
  alertTestTitle: string;
  alertTestBody: string;
  alertPushBody: (lane: string, minutes: number, threshold: number) => string;
  installTitle: string;
  installBody: string;
  installAdd: string;
  installDismiss: string;
  installMenu: string;
  installSheetTitle: string;
  installStepsIos: readonly string[];
  installStepsOther: readonly string[];
  installDone: string;
  tourReplay: string;
  tourSkip: string;
  tourBack: string;
  tourNext: string;
  tourDone: string;
  tourProgress: (step: number, total: number) => string;
  tourWelcomeTitle: string;
  tourWelcomeBody: string;
  tourFindTitle: string;
  tourFindBody: string;
  tourPickTitle: string;
  tourPickBody: string;
  tourOpenTitle: string;
  tourOpenBody: string;
  tourCameraTitle: string;
  tourCameraBody: string;
  tourLanesTitle: string;
  tourLanesBody: string;
  tourUsualTitle: string;
  tourUsualBody: string;
  tourCloseTitle: string;
  tourCloseBody: string;
  tourSchedulesTitle: string;
  tourSchedulesBody: string;
  tourAskTitle: string;
  tourAskBody: string;
  tourAccountTitle: string;
  tourAccountBody: string;
  tourDoneTitle: string;
  tourDoneBody: string;
  scheduleTourWelcomeTitle: string;
  scheduleTourWelcomeBody: string;
  scheduleTourBridgesTitle: string;
  scheduleTourBridgesBody: string;
  scheduleTourAddTitle: string;
  scheduleTourAddBody: string;
  scheduleTourCardTitle: string;
  scheduleTourCardBody: string;
  scheduleTourToggleTitle: string;
  scheduleTourToggleBody: string;
  scheduleTourDoneTitle: string;
  scheduleTourDoneBody: string;
  scheduleTourReplay: string;
  scheduleTourSheetBridges: string;
  scheduleTourSheetTime: string;
  scheduleTourSheetDays: string;
  tramites: TramitesCopy;
  mode: ModeCopy;
  tone: Record<Tone, string>;
  laneStatus: Record<StatusKey, string>;
  business: BusinessCopy;
};

export type TramitesPathCopy = {
  label: string;
  blurb: string;
  what: string;
  docs: readonly string[];
};

export type TramitesLinkCopy = { title: string; body: string };

export type TramitesCopy = {
  metaTitle: string;
  metaDescription: string;
  title: string;
  lead: string;
  navServices: string;
  navHow: string;
  navFaq: string;
  ctaPrimary: string;
  ctaSecondary: string;
  trust: readonly string[];
  previewLabel: string;
  previewItems: string;
  previewMore: (n: number) => string;
  servicesTitle: string;
  servicesLead: string;
  serviceCta: string;
  paths: Record<"first" | "card" | "renewal" | "lost", TramitesPathCopy>;
  howTitle: string;
  steps: readonly { title: string; body: string }[];
  checklistLead: string;
  chooseTitle: string;
  docsTitle: string;
  docsNote: string;
  stopTitle: string;
  stopBody: string;
  stopItems: readonly string[];
  nextTitle: string;
  ds160: TramitesLinkCopy;
  appointment: TramitesLinkCopy;
  embassy: TramitesLinkCopy;
  opensNewTab: string;
  faqTitle: string;
  faq: readonly { q: string; a: string; link?: { label: string; to: "fees" | "waitTimes" } }[];
  finalTitle: string;
  finalBody: string;
  footerHeadline: string;
  footerHeadlineMuted: string;
  fineprint: string;
  backToWaits: string;
  packet: TramitesPacketCopy;
  ask: {
    label: string;
    placeholder: string;
    thinking: string;
    disclaimer: string;
    suggestions: readonly string[];
  };
};

export type DurationParts = {
  hours: number;
  minutes: number;
};

/** Whole hours and the minutes left over. 90 becomes 1 hour and 30 minutes. */
export function durationParts(totalMinutes: number): DurationParts {
  const total = Math.max(0, Math.round(totalMinutes));
  return { hours: Math.floor(total / 60), minutes: total % 60 };
}

/** Compact label: "45 min", "1 hr", "1 hr 30 min". */
export function formatDuration(
  totalMinutes: number,
  hourUnit: string,
  minuteUnit: string,
): string {
  const { hours, minutes } = durationParts(totalMinutes);
  if (hours === 0) return `${minutes} ${minuteUnit}`;
  if (minutes === 0) return `${hours} ${hourUnit}`;
  return `${hours} ${hourUnit} ${minutes} ${minuteUnit}`;
}

/** Compact span: "20–45 min", "1–2 hr", "45 min–1 hr 15 min". */
function formatDurationRange(
  lowMinutes: number,
  highMinutes: number,
  hourUnit: string,
  minuteUnit: string,
): string {
  const low = durationParts(lowMinutes);
  const high = durationParts(highMinutes);
  if (low.hours === 0 && high.hours === 0) return `${low.minutes}–${high.minutes} ${minuteUnit}`;
  if (low.minutes === 0 && high.minutes === 0) return `${low.hours}–${high.hours} ${hourUnit}`;
  return `${formatDuration(lowMinutes, hourUnit, minuteUnit)}–${formatDuration(highMinutes, hourUnit, minuteUnit)}`;
}

/** Sentence form: "45 minutes", "1 hour", "1 hour 30 minutes". */
function durationSpoken(
  totalMinutes: number,
  hourOne: string,
  hourMany: string,
  minuteOne: string,
  minuteMany: string,
): string {
  const { hours, minutes } = durationParts(totalMinutes);
  const hourLabel = hours === 1 ? hourOne : hourMany;
  const minuteLabel = minutes === 1 ? minuteOne : minuteMany;
  if (hours === 0) return `${minutes} ${minuteLabel}`;
  if (minutes === 0) return `${hours} ${hourLabel}`;
  return `${hours} ${hourLabel} ${minutes} ${minuteLabel}`;
}

export const COPY: Record<Locale, Copy> = {
  en: {
    metaTitle: "Border Time",
    metaDescription:
      "Border Time is an independent app by BuildPalNorte that shows live U.S. land-port wait times from the public CBP feed, in English and Spanish.",
    guidesTitle: "Border crossing guides",
    guidesLink: "Guides",
    guidesDescription:
      "Border Time guides to U.S. land ports on the Mexican and Canadian borders: which crossing, which lane, how to read the wait CBP posts, and how that wait eases congestion.",
    guidesLead:
      "Which bridge to take, which lane to use, what a posted wait means, and how the usual wait is estimated. For the live number, open Border Time.",
    guideStartHere: "Start here",
    guideRelated: "Keep reading",
    guideLiveHeading: "See the wait right now",
    guideLiveBody:
      "Waits change every few minutes. Sign in to Border Time to see the live number for these crossings and save the ones you use.",
    guideOpenApp: "Open Border Time",
    guideSourceNote:
      "Wait times come from U.S. Customs and Border Protection. Which lanes a crossing offers can change, so CBP is the final word. Border Time is not CBP, the Department of Homeland Security, or customs on the other side of the border, and these guides are not official advice.",
    guideOtherLanguage: "Leer en español",
    guideAllGuides: "All guides",
    guideLangName: "English",
    guideBadge: "Crossing guide",
    guideRead: "Read guide",
    guideOpenShort: "Open app",
    wallet: "Bridges",
    crossings: "Crossings",
    browse: "Browse",
    nothingSaved: "Nothing saved yet",
    done: "Done",
    refresh: "Refresh wait times",
    emptyTitle: "No bridges saved",
    emptyBody:
      "Add the bridges you cross and see their live wait times in one stack.",
    browseCrossings: "Browse crossings",
    addCrossing: "Add bridge",
    startWithBrownsville: "Start with Brownsville",
    loading: "Loading live data",
    searchLabel: "Search crossings",
    searchPlaceholder: "Search a bridge or city",
    clearSearch: "Clear search",
    border: "Border",
    mexico: "Mexico",
    canada: "Canada",
    all: "All",
    add: "Add",
    added: "Added",
    showDetails: (name) => `Show details for ${name}`,
    hideDetails: (name) => `Hide details for ${name}`,
    addToWallet: (name) => `Add ${name} to bridges`,
    removeFromWalletNamed: (name) => `Remove ${name} from bridges`,
    noMatch: (query) => `No crossings match "${query}"`,
    noCrossings: "No crossings here",
    noMatchHint: "Try a city name or switch borders.",
    loadErrorTitle: "Could not load wait times",
    loadErrorBody:
      "The CBP feed did not respond. Check your connection and try again.",
    tryAgain: "Try again",
    laneType: "Lane type",
    live: "Live",
    cameraLabel: (name) => `Live camera at ${name}`,
    cameraUnavailable: "Camera unavailable",
    cameraViews: "Camera views",
    cameraRetry: "Try again",
    cameraLoading: "Connecting…",
    cameraUpdated: (ago) => `Updated ${ago}`,
    cameraStale: (ago) => `No new picture since ${ago}`,
    cameraOffline: "Offline",
    cameraSource: "Camera source",
    cameraOfficial: "Official camera",
    cameraThirdParty: "Third-party camera",
    hourUnit: "hr",
    minuteUnit: "min",
    notPublished: "Not published here",
    status: "Status",
    hours: "Hours",
    reported: "Reported",
    unknown: "Unknown",
    unavailable: "Unavailable",
    open: "Open",
    hoursUnavailable: "Hours unavailable",
    localTime: (time) => `${time} local`,
    removeFromWallet: "Remove from bridges",
    sections: "Sections",
    languageToSpanish: "Cambiar a español",
    languageToEnglish: "Switch to English",
    themeToLight: "Switch to light mode",
    themeToDark: "Switch to dark mode",
    brandName: "US Border Time",
    signInTitle: "Border Time",
    signInBody: "Sign in with Google to see the bridges you cross.",
    signInWithGoogle: "Sign in with Google",
    signInSwipe: "Tap, or swipe up",
    nudgeTitle: "Keep your bridges",
    nudgeBody:
      "Your bridges stay on this device for now. Sign in with Google to keep them on every phone and get a notification when a wait drops.",
    nudgeDismiss: "Not now",
    alertSignIn: "Sign in to get a notification when this lane drops.",
    schedulesSignInTitle: "Sign in to set an alarm",
    schedulesSignInBody:
      "An alarm sends you the wait at your bridges at the time you pick. It needs an account so we know where to send it.",
    askSignInTitle: "Sign in to ask a question",
    askSignInBody: "The assistant answers with the waits right now. Sign in with Google to use it.",
    signInRedirecting: "Signing in…",
    signInHeadline: "Know before you cross.",
    signInSample: "Sample",
    inAppTitle: (app) => `You're in ${app}`,
    inAppBody:
      "Sign in here, or open this page in your browser. Alerts and the Home Screen app work there.",
    inAppOpen: "Open in browser",
    inAppCopy: "Copy link",
    inAppCopied: "Link copied",
    inAppHintIos: "Tap •••, then choose Open in Safari.",
    referralTitle: "How did you find us?",
    referralBody: "Pick one. It stays with your account.",
    referralContinue: "Continue",
    referralSaving: "Saving…",
    referralFailed: "Could not save that. Try again.",
    referralOption: REFERRAL_LABEL,
    locationTitle: "Find your closest bridges?",
    locationBody: "Share your location and we'll add the crossings nearest you. Or pick them yourself.",
    locationShareOption: "Share my location",
    locationManualOption: "I'll choose manually",
    locationFinding: "Finding your closest bridges…",
    locationDenied: "We couldn't get your location. Choose your bridges manually below.",
    locationNoMatch: "We couldn't find bridges near you. Choose manually below.",
    locationFoundTitle: (city) => `Added your bridges near ${city}`,
    locationFoundBody: (count) => (count === 1 ? "1 crossing saved to your wallet." : `${count} crossings saved to your wallet.`),
    locationContinue: "Continue",
    privacyPolicy: "Privacy policy",
    termsOfUse: "Terms of use",
    admin: "Admin",
    privacyTitle: "Privacy policy",
    privacyUpdated: "Updated November 10, 2026",
    privacyLead:
      "Border Time shows live wait times at U.S. land ports. This page is what we keep.",
    privacySections: [
      {
        heading: "Who runs it",
        body: `Border Time is an independent app published by BuildPalNorte at usbordertime.com. It is not U.S. Customs and Border Protection, the Department of Homeland Security, or Mexican customs. Questions, and requests to delete an account, go to ${CONTACT_EMAIL}.`,
      },
      {
        heading: "Your account",
        body: "Signing in uses Google. Each visit saves a profile: the account id, your email, your name, and the address of your Google profile photo. A later visit refreshes those fields. The first time you sign in, we also ask how you found Border Time and save the option you pick. If you share your location so we can add the crossings nearest you, we save that latitude and longitude on your profile. The people who run Border Time can see it with your name and email. Choosing the crossings yourself does not save a location. When you share a crossing, the link includes your account id. If someone new signs in from that link, we save your id on their profile, so we can see who brought them here. Their browser keeps that id in a cookie for 30 days, or until they sign in. A link for a campaign we run can include a short code. If someone new signs in from that link, we save the code on their profile, so we can see how many people that campaign brought here. Their browser keeps that code in a cookie for 30 days, or until they sign in. We use the profile to keep you signed in and to show your name and photo, and the option to see what brings people here. We do not sell them, and we do not use them for advertising. Signing in also sets a session cookie in this browser so you stay signed in. Signing out removes that cookie.",
      },
      {
        heading: "Saved with your account",
        body: "The bridges you save, the cities you bookmark, your language, and light or dark mode are saved with your account. This browser keeps a copy so the page can show them right away. Language and appearance are also stored as cookies so the next visit can render that way. Signing out leaves the copy in this browser. The next sign-in on this browser brings the account copy back.",
      },
      {
        heading: "Wait times and cameras",
        body: "Wait times come from the public CBP feed. Those requests ask for ports and hours, not for anything about you. Nuevo and Viejo play a live camera from IPCamLive in the browser. We do not record that video. Your browser loads the picture from IPCamLive, so IPCamLive sees the network address of the device playing it. When a camera address stops working, we look up the new one and save it for the next visit. That address is not part of your account.",
      },
      {
        heading: "Wait alerts",
        body: "If you turn on a wait alert, we save the crossing, the lane, and the wait you picked with your account. To reach you, your browser gives us a private push address for that device. We check the public wait times about every 15 minutes and send one notification when a lane drops under your number. The notification passes through the push service your browser uses: Apple, Google, or Mozilla. Turning an alert off deletes it. If you make an alarm, we also save its time, days, time zone, lane, bridges, and any name you gave it with your account, and send one notification with the current waits around that time. If you named it, that name is the notification's title. Deleting an alarm deletes it. If you allow notifications from the bridge chat, we also send you one when someone replies to your message; it shows their first name and the start of their reply. Signing out removes this device's push address.",
      },
      {
        heading: "Visit streak",
        body: "To count a streak, the first time you open the app each day we save that day's date in your time zone with your account, along with your current streak, your longest streak, and how many days you have opened the app. That streak does not record what you looked at. The next section covers what is counted.",
      },
      {
        heading: "How the app is used",
        body: "We keep a short log on your account: the first time you open the app each day, each question you send in Ask, each wait alert you save, each alarm you save, and each time your bridges, bookmarks, language, or appearance are saved. The log counts those actions. It does not include the words you asked. We also count how many times you open each crossing's details, per crossing, with your account. Before you sign in, this browser gets a random id in a cookie, kept for a year, so we can count visits that never create an account. That same cookie counts each time this browser opens the app and each crossing it opens. Those counts stay with the cookie, not with a name. To stop automated floods, we also count requests per network address for a day. We keep that address only as a one-way scrambled value, never as the address itself. Signing in attaches that id to your account. When that visit came from a campaign link, we also save the campaign's code with that id. The people who run Border Time can see these counts with your name and email. We do not sell them, and we do not use them for advertising.",
      },
      {
        heading: "Other services",
        body: "Google supplies your name, email, and photo at sign-in, and hosts the photo. Our database stores the account, the profile, the location you shared, your saved bridges, bookmarks, language, and appearance, your wait alerts, your alarms, your visit streak, the activity log, how often you open each crossing, the visitor id, a campaign code when a visit or a new account arrived from a campaign link, and device push addresses, and the current camera addresses. IPCamLive serves the two cameras. OpenAI receives the questions you type in Ask, and the text of a question you speak. We do not store the chat. If you speak a question in Chrome, Google receives the audio and returns the words. We receive only those words, not the recording. CBP publishes the wait times. What each of them does on its own side is covered by its own policy.",
      },
      {
        heading: "How long it stays",
        body: `Signing out ends the session in this browser and removes this device's push address. The profile, how you found us, who shared the link you signed up from, the campaign code you arrived with, the location you shared, saved bridges, bookmarks, language, appearance, the streak, the activity log, and the crossing counts stay until you ask us to delete the account. Write to ${CONTACT_EMAIL} and we delete the account and everything saved with it. Wait alerts stay until you turn them off. Alarms stay until you delete them. This browser keeps its copy until you clear the site's data.`,
      },
      {
        heading: "Children",
        body: `Border Time is not meant for children under 13, and we do not knowingly keep their information. If you believe we have, write to ${CONTACT_EMAIL} and we will delete it.`,
      },
      {
        heading: "Changes",
        body: "When this policy changes, the date at the top of this page changes with it.",
      },
    ],
    termsTitle: "Terms of use",
    termsUpdated: "Updated October 12, 2026",
    termsLead:
      "These terms cover Border Time at usbordertime.com. The privacy policy says what an account stores.",
    termsSections: [
      {
        heading: "What this is",
        body: "Border Time shows live wait times at U.S. land ports, from the public CBP feed, along with guides and Ask. It is an independent app published by BuildPalNorte. It is not U.S. Customs and Border Protection, the Department of Homeland Security, or Mexican customs.",
      },
      {
        heading: "Wait times",
        body: "The number is the one CBP published. It can be late, missing, or wrong. It is the wait to enter the United States, not the drive to the bridge. Border Time does not measure the line. A number is not a promise of how long you will wait.",
      },
      {
        heading: "Ask and the guides",
        body: "Ask is an AI, and it can be wrong. An answer about documents, duty, what you can bring, or a tourist permit is not legal, immigration, or customs advice. The guides are not official advice either. Confirm a rule with CBP or Mexican customs before you rely on it.",
      },
      {
        heading: "Cameras",
        body: "Nuevo and Viejo play a live camera from IPCamLive in your browser. We do not record it. The picture can be down or delayed. It is not a promise of the conditions at the bridge.",
      },
      {
        heading: "Alerts",
        body: "A wait alert or an alarm sends the number we had at that moment. It can arrive late, or not at all. It is not a promise that a lane is open or that the wait is still the one in the notification.",
      },
      {
        heading: "Your account",
        body: `You sign in with Google. The privacy policy says what we store. To delete the account and everything saved with it, write to ${CONTACT_EMAIL}.`,
      },
      {
        heading: "Use of the app",
        body: "Use Border Time for your own crossing. Do not use Ask to hide goods, skip inspection, or break the law.",
      },
      {
        heading: "No promise of an outcome",
        body: "Border Time is offered as it is. We are not responsible for a missed appointment, a fine, or a decision you made from a wait, a guide, a camera, or an Ask answer.",
      },
      {
        heading: "Changes",
        body: "When these terms change, the date at the top of this page changes with it.",
      },
    ],
    back: "Back",
    signOut: "Sign out",
    streakDays: (days) => `${days}-day streak`,
    streakLevels: ["Spark", "Flame", "Blaze", "Rocket", "Star", "Legend"],
    streakStart: "Come back tomorrow to start a streak",
    streakDetail: (best, total) =>
      `Best ${best} · ${total} ${total === 1 ? "day" : "days"} here`,
    streakNext: (days, goal) =>
      `${days} ${days === 1 ? "day" : "days"} to ${goal}`,
    signedInAs: (name) => `Signed in as ${name}`,
    signInFailed: "Could not sign in with Google",
    profileError: "Your profile could not be saved. Try again.",
    canadianBorder: "Canadian border",
    mexicanBorder: "Mexican border",
    cbpNotice: "CBP notice, in English",
    undo: "Undo",
    view: "View",
    announcementDismiss: "Dismiss",
    notFoundTitle: "Page not found",
    notFoundCard: "Page not found",
    notFoundCrossing: "No such crossing",
    notFoundRoute: "Route",
    notFoundLanes: "0 lanes open",
    notFoundHeadline: "This page isn't one of your bridges",
    notFoundBody:
      "The link may be old or mistyped. Your saved crossings are right where you left them.",
    backToWallet: "Back to bridges",
    closed: "Closed",
    pageTitle: (title) => `${title} | Border Time`,
    share: "Share",
    shareNamed: (name) => `Share ${name}`,
    shareCopied: "Link copied",
    shareFailed: "Could not share",
    shareInvite: "Live waits for every crossing, free, no sign-in:",
    shareTagline: "usbordertime.com · Live from CBP",
    shareTitle: (name, wait) => `${name} · ${wait}`,
    shareWait: (name, minutes, lane, place) =>
      `${name} is ${formatDuration(minutes, "hr", "min")} to cross right now. ${lane}, ${place}.`,
    shareStatus: (name, status, lane, place) =>
      `${name} — ${status}. ${lane}, ${place}.`,
    savedSummary: (count, updatedAt) => {
      const noun = count === 1 ? "crossing" : "crossings";
      return updatedAt
        ? `${count} ${noun}, updated ${updatedAt}`
        : `${count} ${noun}`;
    },
    reportedCount: (count) => `${count} crossings reported by CBP`,
    minutes: (count) => formatDuration(count, "hr", "min"),
    minuteWait: (count) => {
      const { hours, minutes } = durationParts(count);
      if (hours === 0) return `${minutes} minute wait`;
      if (minutes === 0) return `${hours} hour wait`;
      return `${hours} hour ${minutes} minute wait`;
    },
    averageShort: (count) => `avg ${formatDuration(count, "hr", "min")}`,
    averageRangeShort: (low, high) =>
      `avg ${formatDurationRange(low, high, "hr", "min")}`,
    averageLabel: (count) =>
      `Average wait at this hour, ${durationSpoken(count, "hour", "hours", "minute", "minutes")}`,
    averageRangeLabel: (low, high) =>
      `Average wait at this hour, ${durationSpoken(low, "hour", "hours", "minute", "minutes")} to ${durationSpoken(high, "hour", "hours", "minute", "minutes")}`,
    outlookNow: (count) => `now ${formatDuration(count, "hr", "min")}`,
    outlookCaption: (count) => `in 30 min · now ${formatDuration(count, "hr", "min")}`,
    trendLabel: {
      up: "Expected to rise in the next hour",
      down: "Expected to fall in the next hour",
      steady: "Expected to stay about the same in the next hour",
    },
    outlookRightNow: "Right now",
    outlookRowIn30: "In 30 min",
    outlookRowIn60: "In 1 hr",
    outlookUsualRow: "Usual this hour",
    usualFlat: (count) =>
      `About the same all day, ${formatDuration(count, "hr", "min")}`,
    usualQuietAt: (time, count) =>
      `Quietest at ${time}, ${formatDuration(count, "hr", "min")}`,
    usualQuietFrom: (start, end, count) =>
      `Quietest from ${start} to ${end}, ${formatDuration(count, "hr", "min")}`,
    usualNow: (count) =>
      `Right now, usually ${formatDuration(count, "hr", "min")}`,
    usualNowUpTo: (count, high) =>
      `Right now, usually ${formatDuration(count, "hr", "min")}, up to ${formatDuration(high, "hr", "min")}`,
    usualAt: (time, count) =>
      `${time}, usually ${formatDuration(count, "hr", "min")}`,
    usualAtUpTo: (time, count, high) =>
      `${time}, usually ${formatDuration(count, "hr", "min")}, up to ${formatDuration(high, "hr", "min")}`,
    usualNowNone: "Right now, no usual wait",
    usualNone: (time) => `${time}, no usual wait`,
    usualEmpty: "CBP has not published a usual day for this lane.",
    usualUnavailable: "Usual waits are unavailable right now.",
    usualLoading: "Loading usual waits",
    usualChart: "Usual wait by hour",
    usualTick: (hour) => {
      const face = hour % 12 || 12;
      return `${face}${hour < 12 ? "a" : "p"}`;
    },
    lanesOpen: (open, max) => {
      const base = `${open} ${open === 1 ? "lane" : "lanes"} open`;
      return max ? `${base} of ${max}` : base;
    },
    bookmark: (city) => `Bookmark ${city}`,
    removeBookmark: (city) => `Remove bookmark for ${city}`,
    bookmarkedToast: (city) => `Bookmarked ${city}`,
    removedBookmarkToast: (city) => `Removed bookmark for ${city}`,
    addedToast: (name) => `Added ${name}`,
    removedToast: (name) => `Removed ${name}`,
    reorderHint: "Hold and drag to rearrange",
    sendBackHint: "Swipe left or right to send it back",
    sentToBack: (name) => `${name} sent to the back`,
    movedTo: (name, position, total) =>
      `${name} moved to ${position} of ${total}`,
    alertTitle: "Wait alert",
    alertOff: "Off",
    alertGroup: "Notify me when the wait is under",
    alertHintOff:
      "Pick a wait and we'll notify you when this lane drops under it.",
    alertHintOn: (lane, minutes) =>
      `We'll notify you when ${lane} drops under ${formatDuration(minutes, "hr", "min")}.`,
    alertOnToast: (name, lane, minutes) =>
      `Alert on: ${name}, ${lane}, under ${formatDuration(minutes, "hr", "min")}`,
    alertOffToast: (name) => `Alert off for ${name}`,
    alertDenied:
      "Notifications are blocked. Allow them for this site in your browser settings.",
    alertUnsupported: "This browser can't send notifications.",
    alertNeedsInstall:
      "On iPhone, alerts need Border Time on your Home Screen. Add it, then open it from there.",
    alertFailed: "Could not save the alert. Try again.",
    alertSchedule: "Set a wait alert",
    schedules: "Alarms",
    schedulesSummary: (count) =>
      count === 0 ? "No alarms" : count === 1 ? "1 alarm" : `${count} alarms`,
    ask: "Ask",
    askSubtitle: "Crossings, customs, and ETAs",
    askEmptyTitle: "Ask about the border",
    askEmptyBody:
      "Live waits, which bridge is fastest, when to go, and what you can bring across. Type it or say it.",
    askSuggestions: [
      "Which Brownsville bridge is fastest right now?",
      "When is the best time to cross tomorrow morning?",
      "What can I bring back from Mexico duty-free?",
      "Do I need an FMM to go to Matamoros?",
    ],
    askPlaceholder: "Ask about a crossing or customs",
    askSend: "Send",
    askMic: "Ask with your voice",
    askStop: "Stop",
    askRecording: "Listening…",
    askThinking: "Checking the bridges…",
    askClear: "New chat",
    askNote: "AI can be wrong. For rules, confirm with CBP or Mexican customs.",
    askError: "Could not get an answer. Try again.",
    askBusy: "Too many questions. Wait a minute and try again.",
    askVoiceFailed: "Could not hear that. Try again or type it.",
    askNoSpeech: "No voice came through. Try again.",
    exchange: "Exchange",
    exchangeSeoTitle: "Dollar to peso exchange",
    exchangeSeoDescription:
      "Convert US dollars to Mexican pesos and pesos back to dollars. See the rate, when it was updated, and how it has moved. A reference rate for the border.",
    exchangeSeoUpdatedTitle: "When the rate was updated",
    exchangeSeoUpdatedBody:
      "The converter shows the date, the time, and the time zone of the rate it is using. On a weekend that line names the daily rate instead of a clock time.",
    exchangeSeoMoveTitle: "How the peso has moved",
    exchangeSeoMoveBody:
      "A chart shows pesos per dollar over the last 7 and 30 days. One point per business day. Higher means a dollar buys more pesos.",
    exchangeSubtitle: "Dollars and pesos",
    exchangeHave: "You have",
    exchangeGet: "You get",
    exchangeSwap: "Swap dollars and pesos",
    exchangeDaily: (date) => `Daily rate for ${date}`,
    exchangeDisclaimer: "Disclaimer",
    exchangeStale: "Can't refresh right now. Showing the last rate.",
    exchangeError: "Couldn't load the exchange rate.",
    exchangeNote:
      "Reference rate. Exchange houses and banks give you less.",
    exchangeCredit: "Rates by Exchangerate.dev",
    exchangeTrend: "Pesos per dollar",
    exchangeTrendHint: "Higher means your dollars buy more pesos. One rate per business day.",
    exchangeTrendChart: "Pesos per dollar over time",
    exchangeTrendAt: (day, value) => `${day}: ${value} pesos per dollar`,
    exchangeTrendError: "Couldn't load the price history.",
    exchangeSpan7: "7 days",
    exchangeSpan30: "30 days",
    exchangeSpanLabel: "Time span",
    askMicDenied:
      "Microphone is blocked. Allow it for this site in your browser settings.",
    askMicUnsupported:
      "This browser can't turn speech into text. Type your question.",
    scheduleEmptyTitle: "A wait report, on time",
    scheduleEmptyBody:
      "Choose a bridge you saved, a time, and the days. We send the current wait to your phone, right then.",
    scheduleNeedBridge:
      "Save a bridge first. Alarms report on the bridges in your wallet.",
    scheduleNew: "New alarm",
    scheduleNewTitle: "New alarm",
    scheduleEditTitle: "Edit alarm",
    scheduleStepBridge: "Which bridge?",
    scheduleStepTime: "What time?",
    scheduleStepDays: "Which days?",
    scheduleStepBridgeLabel: "Bridge",
    scheduleStepTimeLabel: "Time",
    scheduleStepDaysLabel: "Days",
    scheduleNext: "Continue",
    scheduleBack: "Back",
    scheduleTime: "Send at",
    scheduleHour: "Hour",
    scheduleMinute: "Minute",
    schedulePeriod: "AM or PM",
    scheduleDays: "On",
    scheduleEveryDay: "Every day",
    scheduleWeekdays: "Weekdays",
    scheduleLane: "Lane",
    scheduleBridges: "Bridges",
    scheduleBridgesHint: (selected, max) => `${selected} of ${max} chosen`,
    scheduleNoBridges: "Choose at least one bridge.",
    scheduleZone: (zone) => `Times follow ${zone.replaceAll("_", " ")}`,
    scheduleName: "Name",
    scheduleNamePlaceholder: "Morning",
    scheduleNameHint: "Optional. This becomes the notification title.",
    scheduleSave: "Save alarm",
    scheduleSaving: "Saving…",
    scheduleDelete: "Delete",
    scheduleClose: "Close",
    schedulePause: (time) => `Pause the ${time} alarm`,
    scheduleResume: (time) => `Resume the ${time} alarm`,
    schedulePauseName: (name) => `Pause ${name}`,
    scheduleResumeName: (name) => `Resume ${name}`,
    schedulePaused: "Paused",
    scheduleLimit: "You can keep up to 8 alarms. Delete one to add another.",
    scheduleFailed: "Could not save the alarm. Try again.",
    scheduleMissing: "That alarm no longer exists.",
    checkIn: "Bridge chat",
    checkInHint: "See what riders at the bridge are saying",
    checkInOpen: (bridge) => `Open the chat at ${bridge}`,
    chatUnreadMenu: "New in the chat",
    chatUnreadHint: (messages, replies) =>
      replies > 0
        ? `${messages} new · ${replies} ${replies === 1 ? "reply" : "replies"} to you`
        : `${messages} new ${messages === 1 ? "message" : "messages"}`,
    chatUnreadLabel: (messages, replies) =>
      `${messages} new chat ${messages === 1 ? "message" : "messages"}${
        replies > 0 ? `, ${replies} ${replies === 1 ? "reply" : "replies"} to you` : ""
      }`,
    checkInClose: "Close chat",
    checkInSheetTitle: "Bridge chat",
    checkInAt: (bridge) => `At ${bridge}`,
    checkInSignInTitle: "Sign in to check in",
    checkInSignInBody:
      "Check-ins belong to an account, so riders can trust what they read at the bridge.",
    checkInNote: "Note",
    checkInNotePlaceholder: "How does the line look from where you are?",
    checkInNoteCount: (used, max) => `${used} of ${max}`,
    checkInAddPhoto: "Add a photo",
    checkInReplacePhoto: "Change photo",
    checkInTakePhoto: "Take a photo",
    checkInCapture: "Capture",
    checkInCameraCancel: "Cancel",
    checkInCameraUnavailable: "The camera isn't available. Allow camera access, or upload a photo instead.",
    checkInChoosePhoto: "Upload a photo",    checkInRemovePhoto: "Remove photo",
    checkInPhotoAlt: "Your photo from the bridge",
      checkInLocating: "Confirming where you are",
    checkInSending: "Checking in",
    checkInPrivacy:
      "Posting confirms you are near this bridge, then discards your location. Messages show your first name until the chat resets at 4am.",
          checkInRecent: "Recent messages",
    checkInEmpty: "No one has posted yet. Be the first to say how the line looks.",
    checkInYou: "You",
    checkInRemove: "Delete your message",
    checkInDeleteTitle: "Delete this message?",
    checkInDeleteBody: "It will be removed for everyone, and reactions on it will be lost.",
    checkInDeleteBodyPhoto:
      "The message and its photo will be removed for everyone, and reactions on it will be lost.",
    checkInDeleteConfirm: "Delete",
    checkInDeleteCancel: "Cancel",
    checkInLoadFailed: "Could not load check-ins.",
    checkInDenied:
      "Location is off for this site. Turn it on in your browser settings to check in.",
    checkInUnsupported: "This browser cannot share a location, so it cannot check in.",
    checkInImprecise:
      "Your location is too rough to confirm. Step outside or turn on precise location, then try again.",
    checkInFar: (miles, bridge) =>
      `You look about ${miles} mi from ${bridge}. Check in when you are at the bridge.`,
    checkInUnknown: "We cannot confirm the location of this crossing yet.",
    checkInPhotoFailed: "That photo could not be used. Try another one.",
    checkInFailed: "Could not check you in. Try again.",
    checkInEmptyPost: "Write a message or add a photo first.",
    checkInLanguage: "That message has language we do not allow in the chat. Please reword it.",
    checkInMuted: "Posting is paused for a while because several riders reported your messages.",
    checkInClosed: "Chat is closed",
    checkInClosedHint: "Open from 4 AM to 10 PM Central",
    checkInReport: "Report this message",
    checkInReportTitle: "Report this message",
    checkInReportBody:
      "What is wrong with it? It is hidden for you now, and for everyone once enough riders report it.",
    checkInReportAbuse: "Harassment, hate, or bad language",
    checkInReportSpam: "Spam or an ad",
    checkInReportPhoto: "Inappropriate photo",
    checkInReportOther: "Something else",
    checkInReportConfirm: "Report",
    checkInReported: "Reported. It is hidden for you, and we will take it down if others report it too.",
    checkInLike: "Like",
    checkInOpenPhoto: (name) => `View photo from ${name} full screen`,
    checkInClosePhoto: "Close photo",
    checkInHelpful: "Helpful",
    checkInComposer: "Message riders at this bridge",
    checkInSendLabel: "Send",
    checkInGuest: "Sign in to leave a message. You can still like and react.",
    checkInReactFailed: "Could not save that reaction.",
    checkInPhotoOf: (name) => `Photo from ${name}`,
    checkInReply: (name) => `Reply to ${name}`,
    checkInReplyingTo: (name) => `Replying to ${name}`,
    checkInReplyCancel: "Cancel reply",
    checkInReplyPhoto: "Photo",
    checkInNotifyReplies: "Notify me when someone replies",
    checkInNotifyRepliesOn: "Done. We'll notify you when someone replies to you.",
    checkInNotifyPromptTitle: "Know when someone answers?",
    checkInNotifyPromptBody:
      "Turn on notifications so you see right away when someone replies to your message.",
    checkInNotifyPromptEnable: "Turn on notifications",
    checkInNotifyPromptLater: "Not now",
    checkInNotifyDeniedTitle: "Notifications are off",
    checkInNotifyDeniedBody:
      "Notifications are blocked for this site. Allow them in your browser settings, then tap Turn on again.",
    checkInNotifyInstallBody:
      "On iPhone, reply notifications need Border Time on your Home Screen. Add it, then open it from there.",
    checkInNotifyFailed: "Could not turn on notifications. Try again.",
    checkInReplyPushTitle: (name) => `${name} replied to you`,
    scheduleTitle: (time, lane) => `${time} · ${lane}`,
    scheduleWait: (name, minutes) =>
      `${name}: ${formatDuration(minutes, "hr", "min")}`,
    scheduleStatus: (name, status) => `${name}: ${status}`,
    routesLead: "From your notification",
    routesSummary: (count) =>
      count === 1
        ? "1 bridge from your notification"
        : `${count} bridges from your notification`,
    routesMissing: "Those bridges aren't in the latest report.",
    scheduleTest: "Send a test",
    scheduleTestSending: "Sending…",
    scheduleTestSent: "Sent. Tap the notification.",
    scheduleTestBody: "This is a test. Tap it to see these bridges.",
    alertTestTitle: "Border Time",
    alertTestBody:
      "This is a test. A real alert names the bridge and the wait.",
    alertPushBody: (lane, minutes, threshold) =>
      `${lane} is ${formatDuration(minutes, "hr", "min")}, under your ${formatDuration(threshold, "hr", "min")} alert.`,
    installTitle: "Add Border Time to your Home Screen",
    installBody: "Open it like an app and get wait alerts.",
    installAdd: "Add",
    installDismiss: "Not now",
    installMenu: "Add to Home Screen",
    installSheetTitle: "Add to Home Screen",
    installStepsIos: [
      "Tap the Share button in Safari's toolbar, or under the ••• menu.",
      "Scroll down and tap Add to Home Screen.",
      "Tap Add. Then open Border Time from your Home Screen and sign in there. It keeps its own sign-in.",
    ],
    installStepsOther: [
      "Open your browser's menu.",
      "Tap Install app, or Add to Home screen.",
      "Confirm. Border Time opens from your Home Screen.",
    ],
    installDone: "Got it",
    tourReplay: "Take the tour",
    tourSkip: "Skip",
    tourBack: "Back",
    tourNext: "Next",
    tourDone: "Done",
    tourProgress: (step, total) => `${step} of ${total}`,
    tourWelcomeTitle: "Welcome to Border Time",
    tourWelcomeBody:
      "Let's add Puente Viejo and learn to read it. Takes about twenty seconds.",
    tourFindTitle: "Find a bridge",
    tourFindBody:
      "Tap + to find Puente Viejo, the bridge with the live camera.",
    tourPickTitle: "Add Puente Viejo",
    tourPickBody: "Tap the plus next to it to save it to your wallet.",
    tourOpenTitle: "This is your card",
    tourOpenBody: "Tap it to see the camera, the lane, and the usual wait.",
    tourCameraTitle: "Watch it live",
    tourCameraBody:
      "Puente Viejo and Puente Nuevo both carry a live camera, right at the top of the card.",
    tourLanesTitle: "Live, by lane",
    tourLanesBody: "Each lane shows its own wait. Tap one to switch.",
    tourUsualTitle: "What's normal",
    tourUsualBody:
      "The usual wait by hour, so a bad one stands out from a normal one.",
    tourCloseTitle: "Head back",
    tourCloseBody: "Tap Done to close the card.",
    tourSchedulesTitle: "Alarmas",
    tourSchedulesBody:
      "Set a time and day, and Border Time sends the wait for your bridge before you need to leave.",
    tourAskTitle: "Ask",
    tourAskBody:
      "Ask about hours, construction, or which lane is moving. It answers with the live wait in hand.",
    tourAccountTitle: "Your account",
    tourAccountBody: "Switch language or appearance, and find sign out here.",
    tourDoneTitle: "That's it",
    tourDoneBody:
      "Safe travels. You can replay this tour anytime from the account menu.",
    scheduleTourWelcomeTitle: "Welcome to Alarmas",
    scheduleTourWelcomeBody:
      "Pick a time and days, and Border Time sends the wait for your bridge before you need to leave.",
    scheduleTourBridgesTitle: "Save a bridge first",
    scheduleTourBridgesBody:
      "A schedule reports on your saved bridges. Browse crossings to add one.",
    scheduleTourAddTitle: "Create a schedule",
    scheduleTourAddBody:
      "Tap + to pick a time, days, and a bridge to hear about.",
    scheduleTourCardTitle: "Your schedule",
    scheduleTourCardBody:
      "The time, the lane, and the wait on each bridge right now. Tap it to make changes.",
    scheduleTourToggleTitle: "Pause anytime",
    scheduleTourToggleBody:
      "Flip this off to stop the notifications without deleting the schedule.",
    scheduleTourDoneTitle: "That's it",
    scheduleTourDoneBody: "Border Time will send the wait right on time.",
    scheduleTourReplay: "Replay the Alarmas tour",
    scheduleTourSheetBridges:
      "Pick up to six bridges and the lane you want to hear about.",
    scheduleTourSheetTime: "Choose when you want the alert.",
    scheduleTourSheetDays: "Pick the days, then tap Save.",
    mode: {
      car: "Car",
      ready: "Ready lane",
      walk: "Walking",
      truck: "Truck",
      fast: "FAST truck",
    },
    tone: {
      clear: "Clear",
      busy: "Moderate",
      slow: "Long wait",
      closed: "Closed",
      unknown: "No data",
    },
    tramites: {
      metaTitle: "US B1/B2 visa & border crossing card checklist for Mexicans",
      metaDescription:
        "Free checklist for a first B1/B2 visa, border crossing card (laser visa), renewal, or lost card. Documents to bring, DS-160, and official State Department links. No account needed.",
      title: "Show up to your visa appointment with everything ready.",
      lead: "A free checklist for your US visitor visa or border crossing card. Know what to bring before you book, and go straight to the official sites.",
      navServices: "Errands",
      navHow: "How it works",
      navFaq: "Questions",
      ctaPrimary: "Get my free checklist",
      ctaSecondary: "How it works",
      trust: ["Free", "No account needed", "Official sites only"],
      previewLabel: "Your checklist",
      previewItems: "items",
      previewMore: (n) => `+${n} more`,
      servicesTitle: "What do you need to do?",
      servicesLead: "Pick your errand and get the list of documents for it.",
      serviceCta: "See checklist",
      howTitle: "Ready in three steps",
      steps: [
        { title: "Pick your errand", body: "First visa, border crossing card, renewal, or a lost card." },
        { title: "Gather your documents", body: "The list people are usually asked for, in plain words." },
        { title: "Finish on the official sites", body: "Fill out the DS-160, book, and pay on government pages." },
      ],
      checklistLead: "Switch errands anytime. Nothing about you is saved.",
      chooseTitle: "What do you need?",
      docsTitle: "What to bring",
      docsNote: "The consulate can ask for more, or for less. Its instructions on the day win over this list.",
      stopTitle: "Not for every case",
      stopBody: "If any of these applies to you, this checklist does not. Talk to someone who can review your whole file.",
      stopItems: [
        "A past US visa refusal",
        "A deportation or removal",
        "A canceled visa",
        "An entry without inspection",
        "A stay past an authorized admission",
      ],
      nextTitle: "Then, on the official sites",
      faqTitle: "Questions people ask",
      faq: [
        {
          q: "Is this free?",
          a: "Yes. The checklist is free, and you don't need an account. You only pay the government fee, on the government's own site.",
        },
        {
          q: "How much is the visa fee?",
          a: "The State Department sets the amount and can change it, so we don't show one. Confirm the current fee before you pay.",
          link: { label: "Current government fee", to: "fees" },
        },
        {
          q: "Can you get me a sooner appointment?",
          a: "No. The consulate sets appointment dates, and nobody outside it can move them. The State Department publishes typical waits for each consulate.",
          link: { label: "Appointment wait times", to: "waitTimes" },
        },
        {
          q: "Is Border Time part of the government?",
          a: "No. Border Time is independent help, and this is not legal or immigration advice. The consulate decides every application.",
        },
      ],
      finalTitle: "Your checklist is one tap away.",
      finalBody: "Free, no account, and every step ends on an official site.",
      footerHeadline: "The border is confusing enough.",
      footerHeadlineMuted: "We keep the first step clear, and point you to the official places for the rest.",
      fineprint: "Independent help from the people behind Border Time. Not a government office.",
      paths: {
        first: {
          label: "First visa",
          blurb: "First B1/B2 visitor visa",
          what: "The B1/B2 is a visitor visa for tourism, family visits, or business trips. This is the path if you have never held a US visa. Most of it is done online with the State Department, then an interview at a US consulate.",
          docs: [
            "A passport that is valid for your trip",
            "The DS-160 confirmation page with its barcode",
            "Your visa appointment confirmation",
            "Proof that the government fee was paid",
            "A photo that meets the State Department photo rules",
            "Anything the consulate asks you to bring for your trip, such as proof of your plans or your ties to Mexico",
          ],
        },
        card: {
          label: "Border crossing card",
          blurb: "Card for Mexican citizens",
          what: "The border crossing card is a card version of the B1/B2 visa for Mexican citizens, made for frequent short visits near the border. The limits on where you can go and how long you can stay are on the embassy visa page. Confirm them there.",
          docs: [
            "A Mexican passport that is valid",
            "The DS-160 confirmation page with its barcode",
            "Your visa appointment confirmation",
            "Proof that the government fee was paid",
            "A photo that meets the State Department photo rules",
            "For a child, the documents the consulate lists for minors, and the parent or guardian details it asks for",
          ],
        },
        renewal: {
          label: "Renewal",
          blurb: "Visa or card that is expiring",
          what: "A renewal is for a visa or card that is close to expiring or has expired. Some renewals may not need an interview. The embassy visa page says who qualifies. Do not assume you do.",
          docs: [
            "Your current or expired visa or border crossing card",
            "A passport that is valid, and the older passport that holds the visa if you have one",
            "The DS-160 confirmation page with its barcode",
            "Your visa appointment confirmation, if you are asked to book one",
            "Proof that the government fee was paid",
            "A photo that meets the State Department photo rules",
          ],
        },
        lost: {
          label: "Lost card",
          blurb: "Replace a lost or stolen card",
          what: "If your card or visa was lost or stolen, you apply again for a new one. The consulate will ask what happened. Tell it plainly and exactly as it was.",
          docs: [
            "A passport that is valid",
            "A copy or photo of the lost card or visa, if you still have one",
            "Any report you made about the loss, if you made one",
            "The DS-160 confirmation page with its barcode",
            "Your visa appointment confirmation",
            "Proof that the government fee was paid",
            "A photo that meets the State Department photo rules",
          ],
        },
      },
      ds160: {
        title: "Fill out the DS-160",
        body: "The form every applicant completes. Free.",
      },
      appointment: {
        title: "Book your appointment",
        body: "Schedule the interview and pay the fee.",
      },
      embassy: {
        title: "Embassy instructions",
        body: "Who can renew, and what to bring.",
      },
      opensNewTab: "Opens in a new tab",
      backToWaits: "Back to bridge waits",
      packet: PACKET_COPY.en,
      ask: {
        label: "Ask what you need for your visa",
        placeholder: "Ask what you need for your visa",
        thinking: "Looking that up…",
        disclaimer: "AI can be wrong. Confirm on official sites. Not legal advice.",
        suggestions: [
          "First B1/B2 — what do I bring?",
          "I need a border crossing card",
          "My card is lost",
          "Where do I fill the DS-160?",
        ],
      },
    },
    laneStatus: {
      closed: "Closed",
      notOffered: "Not offered",
      lanesClosed: "Lanes closed",
      pending: "Update pending",
    },
    business: BUSINESS_COPY.en,
  },
  es: {
    metaTitle: "Border Time",
    metaDescription:
      "Border Time es una app independiente de BuildPalNorte que muestra en vivo los tiempos de espera de los puertos terrestres de EE. UU., tomados del feed público de CBP, en inglés y en español.",
    guidesTitle: "Guías para cruzar la frontera",
    guidesLink: "Guías",
    guidesDescription:
      "Guías de Border Time de los puertos terrestres de EE. UU. en las fronteras con México y con Canadá: qué cruce, qué carril, cómo leer el tiempo que publica CBP y cómo esa espera baja la congestión.",
    guidesLead:
      "Qué puente tomar, qué carril usar, qué significa el tiempo publicado y cómo se estima la espera usual. Para el número en vivo, abre Border Time.",
    guideStartHere: "Empieza aquí",
    guideRelated: "Sigue leyendo",
    guideLiveHeading: "Mira la espera ahora mismo",
    guideLiveBody:
      "Las esperas cambian cada pocos minutos. Inicia sesión en Border Time para ver el número en vivo de estos cruces y guardar los que usas.",
    guideOpenApp: "Abrir Border Time",
    guideSourceNote:
      "Los tiempos vienen de la Oficina de Aduanas y Protección Fronteriza de EE. UU. (CBP). Los carriles de cada cruce pueden cambiar, así que CBP tiene la última palabra. Border Time no es CBP, el Departamento de Seguridad Nacional ni la aduana del otro lado, y estas guías no son un aviso oficial.",
    guideOtherLanguage: "Read in English",
    guideAllGuides: "Todas las guías",
    guideLangName: "Español",
    guideBadge: "Guía de cruce",
    guideRead: "Leer guía",
    guideOpenShort: "Abrir app",
    wallet: "Puentes",
    crossings: "Cruces",
    browse: "Explorar",
    nothingSaved: "Nada guardado",
    done: "Listo",
    refresh: "Actualizar tiempos de espera",
    emptyTitle: "Aún no hay puentes",
    emptyBody:
      "Agrega los puentes que cruzas y mira la espera en vivo, en un solo montón.",
    browseCrossings: "Ver cruces",
    addCrossing: "Agregar puente",
    startWithBrownsville: "Empezar con Brownsville",
    loading: "Cargando datos en vivo",
    searchLabel: "Buscar cruces",
    searchPlaceholder: "Busca un puente o una ciudad",
    clearSearch: "Borrar búsqueda",
    border: "Frontera",
    mexico: "México",
    canada: "Canadá",
    all: "Todos",
    add: "Agregar",
    added: "Agregado",
    showDetails: (name) => `Ver detalles de ${name}`,
    hideDetails: (name) => `Ocultar detalles de ${name}`,
    addToWallet: (name) => `Agregar ${name} a tus puentes`,
    removeFromWalletNamed: (name) => `Quitar ${name} de tus puentes`,
    noMatch: (query) => `Ningún cruce coincide con "${query}"`,
    noCrossings: "No hay cruces aquí",
    noMatchHint: "Prueba con una ciudad o cambia de frontera.",
    loadErrorTitle: "No se pudieron cargar los tiempos",
    loadErrorBody: "CBP no respondió. Revisa tu conexión e intenta de nuevo.",
    tryAgain: "Intentar de nuevo",
    laneType: "Tipo de carril",
    live: "En vivo",
    cameraLabel: (name) => `Cámara en vivo de ${name}`,
    cameraUnavailable: "Cámara no disponible",
    cameraViews: "Vistas de la cámara",
    cameraRetry: "Reintentar",
    cameraLoading: "Conectando…",
    cameraUpdated: (ago) => `Actualizada ${ago}`,
    cameraStale: (ago) => `Sin imagen nueva desde ${ago}`,
    cameraOffline: "Sin señal",
    cameraSource: "Origen de la cámara",
    cameraOfficial: "Cámara oficial",
    cameraThirdParty: "Cámara de terceros",
    hourUnit: "h",
    minuteUnit: "min",
    notPublished: "Aquí no se publica",
    status: "Estado",
    hours: "Horario",
    reported: "Reportado",
    unknown: "Desconocido",
    unavailable: "No disponible",
    open: "Abierto",
    hoursUnavailable: "Horario no disponible",
    localTime: (time) => `${time} hora local`,
    removeFromWallet: "Quitar de tus puentes",
    sections: "Secciones",
    languageToSpanish: "Cambiar a español",
    languageToEnglish: "Switch to English",
    themeToLight: "Cambiar a modo claro",
    themeToDark: "Cambiar a modo oscuro",
    brandName: "US Border Time",
    signInTitle: "Border Time",
    signInBody: "Inicia sesión con Google para ver los puentes que cruzas.",
    signInWithGoogle: "Iniciar sesión con Google",
    signInSwipe: "Toca o desliza hacia arriba",
    nudgeTitle: "Guarda tus puentes",
    nudgeBody:
      "Por ahora tus puentes se quedan en este dispositivo. Inicia sesión con Google para tenerlos en todos tus teléfonos y recibir un aviso cuando baje una espera.",
    nudgeDismiss: "Ahora no",
    alertSignIn: "Inicia sesión para recibir un aviso cuando este carril baje.",
    schedulesSignInTitle: "Inicia sesión para poner una alarma",
    schedulesSignInBody:
      "Una alarma te manda la espera de tus puentes a la hora que elijas. Necesita una cuenta para saber a dónde enviarla.",
    askSignInTitle: "Inicia sesión para hacer una pregunta",
    askSignInBody: "El asistente responde con las esperas de ahora. Inicia sesión con Google para usarlo.",
    signInRedirecting: "Iniciando sesión…",
    signInHeadline: "Conoce antes de cruzar.",
    signInSample: "Ejemplo",
    inAppTitle: (app) => `Estás en ${app}`,
    inAppBody:
      "Inicia sesión aquí, o abre esta página en tu navegador. Las alertas y la app en tu pantalla de inicio funcionan ahí.",
    inAppOpen: "Abrir en el navegador",
    inAppCopy: "Copiar enlace",
    inAppCopied: "Enlace copiado",
    inAppHintIos: "Toca ••• y elige Abrir en Safari.",
    referralTitle: "¿Cómo nos encontraste?",
    referralBody: "Elige una. Se queda en tu cuenta.",
    referralContinue: "Continuar",
    referralSaving: "Guardando…",
    referralFailed: "No se pudo guardar. Intenta de nuevo.",
    referralOption: {
      friend: "Un amigo o familiar",
      whatsapp: "WhatsApp",
      instagram: "Instagram",
      tiktok: "TikTok",
      facebook: "Facebook",
      google: "Google",
      other: "En otro lugar",
    },
    locationTitle: "¿Buscamos tus puentes más cercanos?",
    locationBody:
      "Comparte tu ubicación y agregamos los cruces más cercanos a ti. O elígelos tú mismo.",
    locationShareOption: "Compartir mi ubicación",
    locationManualOption: "Elegiré manualmente",
    locationFinding: "Buscando tus puentes más cercanos…",
    locationDenied: "No pudimos obtener tu ubicación. Elige tus puentes manualmente abajo.",
    locationNoMatch: "No encontramos puentes cerca de ti. Elige manualmente abajo.",
    locationFoundTitle: (city) => `Agregamos tus puentes cerca de ${city}`,
    locationFoundBody: (count) =>
      count === 1 ? "1 cruce guardado en tu monedero." : `${count} cruces guardados en tu monedero.`,
    locationContinue: "Continuar",
    privacyPolicy: "Política de privacidad",
    termsOfUse: "Términos de uso",
    admin: "Admin",
    privacyTitle: "Política de privacidad",
    privacyUpdated: "Actualizada el 10 de noviembre de 2026",
    privacyLead:
      "Border Time muestra los tiempos de espera en vivo de los puertos terrestres de Estados Unidos. Esta página dice qué guardamos.",
    privacySections: [
      {
        heading: "Quién lo opera",
        body: `Border Time es una app independiente publicada por BuildPalNorte en usbordertime.com. No es la Oficina de Aduanas y Protección Fronteriza de EE. UU. (CBP), ni el Departamento de Seguridad Nacional, ni la aduana mexicana. Las preguntas, y las solicitudes para borrar una cuenta, van a ${CONTACT_EMAIL}.`,
      },
      {
        heading: "Tu cuenta",
        body: "El inicio de sesión usa Google. Cada visita guarda un perfil: el id de la cuenta, tu correo, tu nombre y la dirección de tu foto de perfil de Google. Una visita posterior actualiza esos datos. La primera vez que inicias sesión, también preguntamos cómo encontraste Border Time y guardamos la opción que eliges. Si compartes tu ubicación para que agreguemos los cruces más cercanos, guardamos esa latitud y longitud en tu perfil. Quienes operan Border Time pueden verla junto con tu nombre y tu correo. Elegir los cruces tú mismo no guarda una ubicación. Cuando compartes un cruce, el enlace incluye el id de tu cuenta. Si alguien nuevo inicia sesión desde ese enlace, guardamos tu id en su perfil, para saber quién lo trajo. Su navegador guarda ese id en una cookie durante 30 días, o hasta que inicie sesión. Un enlace de una campaña que corremos puede incluir un código corto. Si alguien nuevo inicia sesión desde ese enlace, guardamos el código en su perfil, para ver cuántas personas trajo esa campaña. Su navegador guarda ese código en una cookie durante 30 días, o hasta que inicie sesión. Usamos el perfil para mantener tu sesión y para mostrar tu nombre y tu foto, y la opción para ver qué trae a la gente aquí. No los vendemos y no los usamos para publicidad. Al iniciar sesión también se guarda una cookie de sesión en este navegador para que sigas dentro. Al cerrar sesión, esa cookie se quita.",
      },
      {
        heading: "Guardado en tu cuenta",
        body: "Los puentes que guardas, las ciudades que fijas, tu idioma y el modo claro u oscuro se guardan con tu cuenta. Este navegador guarda una copia para mostrarlos de inmediato. El idioma y la apariencia también se guardan como cookies para que la siguiente visita se vea igual. Cerrar sesión deja la copia en este navegador. El siguiente inicio de sesión en este navegador trae de nuevo la copia de la cuenta.",
      },
      {
        heading: "Tiempos y cámaras",
        body: "Los tiempos de espera vienen del feed público de CBP. Esas consultas piden puertos y horarios, no datos sobre ti. Nuevo y Viejo reproducen una cámara en vivo de IPCamLive en el navegador. No grabamos ese video. Tu navegador carga la imagen desde IPCamLive, así que IPCamLive ve la dirección de red del dispositivo que la reproduce. Cuando una dirección de cámara deja de funcionar, buscamos la nueva y la guardamos para la siguiente visita. Esa dirección no forma parte de tu cuenta.",
      },
      {
        heading: "Alertas de espera",
        body: "Si activas una alerta de espera, guardamos con tu cuenta el cruce, el carril y la espera que elegiste. Para avisarte, tu navegador nos da una dirección push privada de ese dispositivo. Revisamos los tiempos públicos más o menos cada 15 minutos y enviamos una notificación cuando un carril baja de tu número. La notificación pasa por el servicio push que usa tu navegador: Apple, Google o Mozilla. Al apagar una alerta, se borra. Si creas una alarma, también guardamos con tu cuenta su hora, días, zona horaria, carril, puentes y el nombre que le hayas puesto, y enviamos una notificación con las esperas actuales alrededor de esa hora. Si le pusiste nombre, ese nombre es el título de la notificación. Al eliminar una alarma, se borra. Si permites las notificaciones desde el chat del puente, también te enviamos una cuando alguien responda a tu mensaje; muestra su nombre de pila y el inicio de su respuesta. Al cerrar sesión, se quita la dirección push de este dispositivo.",
      },
      {
        heading: "Racha de visitas",
        body: "Para contar una racha, la primera vez que abres la app cada día guardamos con tu cuenta la fecha de ese día en tu zona horaria, junto con tu racha actual, tu racha más larga y cuántos días has abierto la app. La racha no registra qué viste. La siguiente sección explica qué se cuenta.",
      },
      {
        heading: "Cómo se usa",
        body: "Guardamos un registro corto en tu cuenta: la primera vez que abres la app cada día, cada pregunta que envías en Preguntar, cada alerta de espera que guardas, cada alarma que guardas, y cada vez que se guardan tus puentes, ciudades, idioma o apariencia. El registro cuenta esas acciones. No incluye las palabras que preguntaste. También contamos cuántas veces abres los detalles de cada cruce, por cruce, junto con tu cuenta. Antes de iniciar sesión, este navegador recibe un identificador aleatorio en una cookie, que dura un año, para poder contar las visitas que nunca crean una cuenta. Esa misma cookie cuenta cada vez que este navegador abre la app y cada cruce que abre. Esos conteos quedan con la cookie, no con un nombre. Para frenar ataques automatizados, también contamos las solicitudes por dirección de red durante un día. Esa dirección solo se guarda como un valor revuelto de un solo sentido, nunca como la dirección misma. Al iniciar sesión, ese identificador se vincula a tu cuenta. Cuando esa visita llegó desde un enlace de campaña, también guardamos el código de la campaña junto con ese identificador. Quienes operan Border Time pueden ver esos conteos junto con tu nombre y tu correo. No los vendemos ni los usamos para publicidad.",
      },
      {
        heading: "Otros servicios",
        body: "Google aporta tu nombre, correo y foto al iniciar sesión, y aloja la foto. Nuestra base de datos guarda la cuenta, el perfil, la ubicación que compartiste, tus puentes guardados, ciudades fijadas, idioma y apariencia, tus alertas de espera, tus alarmas, tu racha de visitas, el registro de uso, cuántas veces abres cada cruce, el identificador de visitante, un código de campaña cuando la visita o una cuenta nueva llegó desde un enlace de campaña, y las direcciones push de tus dispositivos, y las direcciones actuales de las cámaras. IPCamLive sirve las dos cámaras. OpenAI recibe las preguntas que escribes en Preguntar, y el texto de una pregunta que dices. No guardamos el chat. Si dices una pregunta en Chrome, Google recibe el audio y devuelve las palabras. Nosotros recibimos solo esas palabras, no la grabación. CBP publica los tiempos de espera. Lo que cada uno hace por su cuenta lo cubre su propia política.",
      },
      {
        heading: "Cuánto tiempo permanece",
        body: `Cerrar sesión termina la sesión en este navegador y quita la dirección push de este dispositivo. El perfil, cómo nos encontraste, quién compartió el enlace con el que creaste la cuenta, el código de campaña con el que llegaste, la ubicación que compartiste, los puentes guardados, las ciudades fijadas, el idioma, la apariencia, la racha, el registro de uso y los conteos por cruce permanecen hasta que pidas borrar la cuenta. Escribe a ${CONTACT_EMAIL} y borramos la cuenta y todo lo que está guardado con ella. Las alertas de espera permanecen hasta que las apagues. Las alarmas permanecen hasta que las elimines. Este navegador guarda su copia hasta que borres los datos del sitio.`,
      },
      {
        heading: "Menores",
        body: `Border Time no está pensado para menores de 13 años, y no guardamos su información a sabiendas. Si crees que sí la tenemos, escribe a ${CONTACT_EMAIL} y la borramos.`,
      },
      {
        heading: "Cambios",
        body: "Cuando esta política cambie, cambia también la fecha al inicio de esta página.",
      },
    ],
    termsTitle: "Términos de uso",
    termsUpdated: "Actualizados el 12 de octubre de 2026",
    termsLead:
      "Estos términos cubren Border Time en usbordertime.com. La política de privacidad dice qué guarda una cuenta.",
    termsSections: [
      {
        heading: "Qué es esto",
        body: "Border Time muestra los tiempos de espera en vivo de los puertos terrestres de Estados Unidos, a partir del feed público de CBP, junto con guías y Preguntar. Es una app independiente publicada por BuildPalNorte. No es la Oficina de Aduanas y Protección Fronteriza de EE. UU. (CBP), ni el Departamento de Seguridad Nacional, ni la aduana mexicana.",
      },
      {
        heading: "Tiempos de espera",
        body: "El número es el que publicó CBP. Puede llegar tarde, faltar o estar mal. Es la espera para entrar a Estados Unidos, no el camino hasta el puente. Border Time no mide la fila. Un número no es una promesa de cuánto vas a esperar.",
      },
      {
        heading: "Preguntar y las guías",
        body: "Preguntar es una IA y puede equivocarse. Una respuesta sobre documentos, impuestos, lo que puedes traer o un permiso de turista no es asesoría legal, migratoria ni aduanera. Las guías tampoco son un aviso oficial. Confirma una regla con CBP o con la aduana mexicana antes de confiar en ella.",
      },
      {
        heading: "Cámaras",
        body: "Nuevo y Viejo reproducen una cámara en vivo de IPCamLive en tu navegador. No la grabamos. La imagen puede estar caída o retrasada. No es una promesa de cómo está el puente.",
      },
      {
        heading: "Alertas",
        body: "Una alerta de espera o una alarma envía el número que teníamos en ese momento. Puede llegar tarde, o no llegar. No es una promesa de que el carril esté abierto ni de que la espera siga siendo la de la notificación.",
      },
      {
        heading: "Tu cuenta",
        body: `Inicias sesión con Google. La política de privacidad dice qué guardamos. Para borrar la cuenta y todo lo que está guardado con ella, escribe a ${CONTACT_EMAIL}.`,
      },
      {
        heading: "Uso de la app",
        body: "Usa Border Time para tu propio cruce. No uses Preguntar para esconder mercancía, saltarte la inspección o romper la ley.",
      },
      {
        heading: "Sin promesa de un resultado",
        body: "Border Time se ofrece tal como está. No respondemos por una cita perdida, una multa o una decisión que hayas tomado a partir de una espera, una guía, una cámara o una respuesta de Preguntar.",
      },
      {
        heading: "Cambios",
        body: "Cuando estos términos cambien, cambia también la fecha al inicio de esta página.",
      },
    ],
    back: "Volver",
    signOut: "Cerrar sesión",
    streakDays: (days) => `Racha de ${days} ${days === 1 ? "día" : "días"}`,
    streakLevels: [
      "Chispa",
      "Llama",
      "Hoguera",
      "Cohete",
      "Estrella",
      "Leyenda",
    ],
    streakStart: "Vuelve mañana para empezar una racha",
    streakDetail: (best, total) =>
      `Mejor ${best} · ${total} ${total === 1 ? "día" : "días"} aquí`,
    streakNext: (days, goal) =>
      `${days} ${days === 1 ? "día" : "días"} para llegar a ${goal}`,
    signedInAs: (name) => `Sesión de ${name}`,
    signInFailed: "No se pudo iniciar sesión con Google",
    profileError: "No se pudo guardar tu perfil. Intenta de nuevo.",
    canadianBorder: "Frontera con Canadá",
    mexicanBorder: "Frontera con México",
    cbpNotice: "Aviso de CBP, en inglés",
    undo: "Deshacer",
    view: "Ver",
    announcementDismiss: "Descartar",
    notFoundTitle: "Página no encontrada",
    notFoundCard: "Página no encontrada",
    notFoundCrossing: "Este cruce no existe",
    notFoundRoute: "Ruta",
    notFoundLanes: "0 carriles abiertos",
    notFoundHeadline: "Esta página no está entre tus puentes",
    notFoundBody:
      "El enlace puede estar viejo o mal escrito. Tus cruces guardados siguen donde los dejaste.",
    backToWallet: "Volver a puentes",
    closed: "Cerrado",
    pageTitle: (title) => `${title} | Border Time`,
    share: "Compartir",
    shareNamed: (name) => `Compartir ${name}`,
    shareCopied: "Enlace copiado",
    shareFailed: "No se pudo compartir",
    shareInvite: "Esperas en vivo de cada cruce, gratis y sin registrarte:",
    shareTagline: "usbordertime.com · En vivo desde CBP",
    shareTitle: (name, wait) => `${name} · ${wait}`,
    shareWait: (name, minutes, lane, place) =>
      `${name} está a ${formatDuration(minutes, "h", "min")} para cruzar. ${lane}, ${place}.`,
    shareStatus: (name, status, lane, place) =>
      `${name} — ${status}. ${lane}, ${place}.`,
    savedSummary: (count, updatedAt) => {
      const noun = count === 1 ? "cruce" : "cruces";
      return updatedAt
        ? `${count} ${noun}, actualizado ${updatedAt}`
        : `${count} ${noun}`;
    },
    reportedCount: (count) => `${count} cruces reportados por CBP`,
    minutes: (count) => formatDuration(count, "h", "min"),
    minuteWait: (count) =>
      `espera de ${durationSpoken(count, "hora", "horas", "minuto", "minutos")}`,
    averageShort: (count) => `promedio ${formatDuration(count, "h", "min")}`,
    averageRangeShort: (low, high) =>
      `promedio ${formatDurationRange(low, high, "h", "min")}`,
    averageLabel: (count) =>
      `Espera promedio a esta hora, ${durationSpoken(count, "hora", "horas", "minuto", "minutos")}`,
    averageRangeLabel: (low, high) =>
      `Espera promedio a esta hora, de ${durationSpoken(low, "hora", "horas", "minuto", "minutos")} a ${durationSpoken(high, "hora", "horas", "minuto", "minutos")}`,
    outlookNow: (count) => `ahora ${formatDuration(count, "h", "min")}`,
    outlookCaption: (count) => `en 30 min · ahora ${formatDuration(count, "h", "min")}`,
    trendLabel: {
      up: "Se espera que suba en la próxima hora",
      down: "Se espera que baje en la próxima hora",
      steady: "Se espera que siga más o menos igual en la próxima hora",
    },
    outlookRightNow: "Ahora mismo",
    outlookRowIn30: "En 30 min",
    outlookRowIn60: "En 1 h",
    outlookUsualRow: "Usual a esta hora",
    usualFlat: (count) =>
      `Casi igual todo el día, ${formatDuration(count, "h", "min")}`,
    usualQuietAt: (time, count) =>
      `Más tranquilo a las ${time}, ${formatDuration(count, "h", "min")}`,
    usualQuietFrom: (start, end, count) =>
      `Más tranquilo de ${start} a ${end}, ${formatDuration(count, "h", "min")}`,
    usualNow: (count) =>
      `A esta hora, suele ser ${formatDuration(count, "h", "min")}`,
    usualNowUpTo: (count, high) =>
      `A esta hora, suele ser ${formatDuration(count, "h", "min")}, hasta ${formatDuration(high, "h", "min")}`,
    usualAt: (time, count) =>
      `${time}, suele ser ${formatDuration(count, "h", "min")}`,
    usualAtUpTo: (time, count, high) =>
      `${time}, suele ser ${formatDuration(count, "h", "min")}, hasta ${formatDuration(high, "h", "min")}`,
    usualNowNone: "A esta hora no hay promedio",
    usualNone: (time) => `${time}, sin promedio`,
    usualEmpty: "CBP no publicó un día habitual para este carril.",
    usualUnavailable: "Las esperas habituales no están disponibles.",
    usualLoading: "Cargando esperas habituales",
    usualChart: "Espera habitual por hora",
    usualTick: (hour) => `${hour}h`,
    lanesOpen: (open, max) => {
      const unit = open === 1 ? "carril abierto" : "carriles abiertos";
      const base = `${open} ${unit}`;
      return max ? `${base} de ${max}` : base;
    },
    bookmark: (city) => `Marcar ${city}`,
    removeBookmark: (city) => `Quitar marcador de ${city}`,
    bookmarkedToast: (city) => `${city} marcada`,
    removedBookmarkToast: (city) => `Se quitó el marcador de ${city}`,
    addedToast: (name) => `Se agregó ${name}`,
    removedToast: (name) => `Se quitó ${name}`,
    reorderHint: "Mantén pulsado y arrastra para reordenar",
    sendBackHint: "Desliza a la izquierda o a la derecha para enviarla atrás",
    sentToBack: (name) => `${name} pasó atrás`,
    movedTo: (name, position, total) =>
      `${name} pasó al puesto ${position} de ${total}`,
    alertTitle: "Alerta de espera",
    alertOff: "Apagada",
    alertGroup: "Avísame cuando la espera sea menor a",
    alertHintOff:
      "Elige una espera y te avisamos cuando este carril baje de ella.",
    alertHintOn: (lane, minutes) =>
      `Te avisamos cuando ${lane} baje de ${formatDuration(minutes, "h", "min")}.`,
    alertOnToast: (name, lane, minutes) =>
      `Alerta activa: ${name}, ${lane}, menos de ${formatDuration(minutes, "h", "min")}`,
    alertOffToast: (name) => `Alerta apagada para ${name}`,
    alertDenied:
      "Las notificaciones están bloqueadas. Permítelas para este sitio en los ajustes del navegador.",
    alertUnsupported: "Este navegador no puede enviar notificaciones.",
    alertNeedsInstall:
      "En iPhone, las alertas necesitan Border Time en tu pantalla de inicio. Agrégala y ábrela desde ahí.",
    alertFailed: "No se pudo guardar la alerta. Intenta de nuevo.",
    alertSchedule: "Poner una alerta de espera",
    schedules: "Alarmas",
    schedulesSummary: (count) =>
      count === 0
        ? "Ninguna alarma"
        : count === 1
          ? "1 alarma"
          : `${count} alarmas`,
    ask: "Preguntar",
    askSubtitle: "Puentes, aduana y tu tiempo estimado",
    askEmptyTitle: "Pregunta sobre la frontera",
    askEmptyBody:
      "Esperas en vivo, qué puente es más rápido, cuándo ir y qué puedes pasar. Escríbelo o dilo con tu voz.",
    askSuggestions: [
      "¿Qué puente de Brownsville está más rápido ahora?",
      "¿A qué hora conviene cruzar mañana en la mañana?",
      "¿Qué puedo traer de México sin pagar impuestos?",
      "¿Necesito FMM para ir a Matamoros?",
    ],
    askPlaceholder: "Pregunta sobre un puente o la aduana",
    askSend: "Enviar",
    askMic: "Preguntar con tu voz",
    askStop: "Detener",
    askRecording: "Escuchando…",
    askThinking: "Revisando los puentes…",
    askClear: "Nuevo chat",
    askNote:
      "La IA puede equivocarse. Confirma las reglas con CBP o la aduana de México.",
    askError: "No se pudo obtener una respuesta. Intenta de nuevo.",
    askBusy: "Demasiadas preguntas. Espera un minuto e intenta de nuevo.",
    askVoiceFailed: "No se pudo escuchar. Intenta de nuevo o escríbelo.",
    askNoSpeech: "No se oyó tu voz. Intenta de nuevo.",
    exchange: "Cambio",
    exchangeSeoTitle: "Tipo de cambio de dólar a peso",
    exchangeSeoDescription:
      "Convierte dólares de EE. UU. a pesos mexicanos y pesos a dólares. Mira el tipo de cambio, cuándo se actualizó y cómo se ha movido. Un tipo de cambio de referencia para la frontera.",
    exchangeSeoUpdatedTitle: "Cuándo se actualizó",
    exchangeSeoUpdatedBody:
      "El convertidor muestra la fecha, la hora y la zona horaria del tipo de cambio que está usando. En fin de semana esa línea nombra el tipo de cambio del día, no una hora.",
    exchangeSeoMoveTitle: "Cómo se ha movido el peso",
    exchangeSeoMoveBody:
      "Una gráfica muestra los pesos por dólar en los últimos 7 y 30 días. Un punto por día hábil. Más alto significa que un dólar compra más pesos.",
    exchangeSubtitle: "Dólares y pesos",
    exchangeHave: "Tienes",
    exchangeGet: "Recibes",
    exchangeSwap: "Invertir dólares y pesos",
    exchangeDaily: (date) => `Tipo de cambio del ${date}`,
    exchangeDisclaimer: "Aviso",
    exchangeStale: "No se pudo actualizar. Se muestra el último tipo de cambio.",
    exchangeError: "No se pudo cargar el tipo de cambio.",
    exchangeNote:
      "Tipo de cambio de referencia. Las casas de cambio y los bancos te dan menos.",
    exchangeCredit: "Rates by Exchangerate.dev",
    exchangeTrend: "Pesos por dólar",
    exchangeTrendHint:
      "Más alto significa que tus dólares rinden más pesos. Un tipo de cambio por día hábil.",
    exchangeTrendChart: "Pesos por dólar a lo largo del tiempo",
    exchangeTrendAt: (day, value) => `${day}: ${value} pesos por dólar`,
    exchangeTrendError: "No se pudo cargar el historial de precios.",
    exchangeSpan7: "7 días",
    exchangeSpan30: "30 días",
    exchangeSpanLabel: "Periodo",
    askMicDenied:
      "El micrófono está bloqueado. Permítelo para este sitio en los ajustes del navegador.",
    askMicUnsupported:
      "Este navegador no puede convertir la voz en texto. Escribe tu pregunta.",
    scheduleEmptyTitle: "Tu reporte de espera, a tiempo",
    scheduleEmptyBody:
      "Elige un puente que guardaste, una hora y los días. Te mandamos la espera actual al teléfono, justo entonces.",
    scheduleNeedBridge:
      "Guarda un puente primero. Las alarmas reportan los puentes de tu cartera.",
    scheduleNew: "Nueva alarma",
    scheduleNewTitle: "Nueva alarma",
    scheduleEditTitle: "Editar alarma",
    scheduleStepBridge: "¿Qué puente?",
    scheduleStepTime: "¿A qué hora?",
    scheduleStepDays: "¿Qué días?",
    scheduleStepBridgeLabel: "Puente",
    scheduleStepTimeLabel: "Hora",
    scheduleStepDaysLabel: "Días",
    scheduleNext: "Continuar",
    scheduleBack: "Atrás",
    scheduleTime: "Enviar a las",
    scheduleHour: "Hora",
    scheduleMinute: "Minuto",
    schedulePeriod: "a. m. o p. m.",
    scheduleDays: "Los días",
    scheduleEveryDay: "Todos los días",
    scheduleWeekdays: "Entre semana",
    scheduleLane: "Carril",
    scheduleBridges: "Puentes",
    scheduleBridgesHint: (selected, max) => `${selected} de ${max} elegidos`,
    scheduleNoBridges: "Elige al menos un puente.",
    scheduleZone: (zone) => `Las horas siguen ${zone.replaceAll("_", " ")}`,
    scheduleName: "Nombre",
    scheduleNamePlaceholder: "Mañana",
    scheduleNameHint: "Opcional. Pasa a ser el título de la notificación.",
    scheduleSave: "Guardar alarma",
    scheduleSaving: "Guardando…",
    scheduleDelete: "Eliminar",
    scheduleClose: "Cerrar",
    schedulePause: (time) => `Pausar la alarma de las ${time}`,
    scheduleResume: (time) => `Reanudar la alarma de las ${time}`,
    schedulePauseName: (name) => `Pausar ${name}`,
    scheduleResumeName: (name) => `Reanudar ${name}`,
    schedulePaused: "En pausa",
    scheduleLimit:
      "Puedes tener hasta 8 alarmas. Elimina una para agregar otra.",
    scheduleFailed: "No se pudo guardar la alarma. Intenta de nuevo.",
    scheduleMissing: "Esa alarma ya no existe.",
    checkIn: "Chat del puente",
    checkInHint: "Mira lo que dicen quienes están en el puente",
    checkInOpen: (bridge) => `Abrir el chat en ${bridge}`,
    chatUnreadMenu: "Nuevo en el chat",
    chatUnreadHint: (messages, replies) =>
      replies > 0
        ? `${messages} ${messages === 1 ? "nuevo" : "nuevos"} · ${replies} ${replies === 1 ? "respuesta" : "respuestas"} para ti`
        : `${messages} ${messages === 1 ? "mensaje nuevo" : "mensajes nuevos"}`,
    chatUnreadLabel: (messages, replies) =>
      `${messages} ${messages === 1 ? "mensaje nuevo" : "mensajes nuevos"} en el chat${
        replies > 0 ? `, ${replies} ${replies === 1 ? "respuesta" : "respuestas"} para ti` : ""
      }`,
    checkInClose: "Cerrar chat",
    checkInSheetTitle: "Chat del puente",
    checkInAt: (bridge) => `En ${bridge}`,
    checkInSignInTitle: "Inicia sesión para registrarte",
    checkInSignInBody:
      "Los registros pertenecen a una cuenta, para que quien cruza pueda confiar en lo que lee del puente.",
    checkInNote: "Nota",
    checkInNotePlaceholder: "¿Cómo se ve la fila desde donde estás?",
    checkInNoteCount: (used, max) => `${used} de ${max}`,
    checkInAddPhoto: "Agregar foto",
    checkInReplacePhoto: "Cambiar foto",
    checkInTakePhoto: "Tomar una foto",
    checkInCapture: "Capturar",
    checkInCameraCancel: "Cancelar",
    checkInCameraUnavailable: "La cámara no está disponible. Permite el acceso a la cámara o sube una foto.",
    checkInChoosePhoto: "Subir una foto",    checkInRemovePhoto: "Quitar foto",
    checkInPhotoAlt: "Tu foto desde el puente",
      checkInLocating: "Confirmando dónde estás",
    checkInSending: "Registrando",
    checkInPrivacy:
      "Al publicar confirmamos que estás cerca de este puente y descartamos tu ubicación. Los mensajes muestran tu primer nombre hasta que el chat se reinicia a las 4am.",
          checkInRecent: "Mensajes recientes",
    checkInEmpty: "Nadie ha escrito todavía. Cuenta cómo se ve la fila.",
    checkInYou: "Tú",
    checkInRemove: "Eliminar tu mensaje",
    checkInDeleteTitle: "¿Eliminar este mensaje?",
    checkInDeleteBody: "Se quitará para todos y se perderán las reacciones.",
    checkInDeleteBodyPhoto:
      "El mensaje y su foto se quitarán para todos y se perderán las reacciones.",
    checkInDeleteConfirm: "Eliminar",
    checkInDeleteCancel: "Cancelar",
    checkInLoadFailed: "No se pudieron cargar los registros.",
    checkInDenied:
      "La ubicación está apagada para este sitio. Actívala en los ajustes del navegador para registrarte.",
    checkInUnsupported: "Este navegador no puede compartir la ubicación, así que no puede registrarte.",
    checkInImprecise:
      "Tu ubicación es muy imprecisa para confirmarla. Sal al aire libre o activa la ubicación precisa e intenta de nuevo.",
    checkInFar: (miles, bridge) =>
      `Pareces estar a unas ${miles} mi de ${bridge}. Regístrate cuando estés en el puente.`,
    checkInUnknown: "Todavía no podemos confirmar la ubicación de este cruce.",
    checkInPhotoFailed: "No se pudo usar esa foto. Prueba con otra.",
    checkInFailed: "No se pudo registrar tu llegada. Intenta de nuevo.",
    checkInEmptyPost: "Escribe un mensaje o agrega una foto primero.",
    checkInLanguage: "Ese mensaje tiene lenguaje que no permitimos en el chat. Por favor reescríbelo.",
    checkInMuted: "Publicar está en pausa por un tiempo porque varias personas reportaron tus mensajes.",
    checkInClosed: "El chat está cerrado",
    checkInClosedHint: "Abierto de 4 a. m. a 10 p. m. (hora central)",
    checkInReport: "Reportar este mensaje",
    checkInReportTitle: "Reportar este mensaje",
    checkInReportBody:
      "¿Qué tiene de malo? Se oculta para ti ahora, y para todos cuando suficientes personas lo reporten.",
    checkInReportAbuse: "Acoso, odio o lenguaje ofensivo",
    checkInReportSpam: "Spam o publicidad",
    checkInReportPhoto: "Foto inapropiada",
    checkInReportOther: "Otra cosa",
    checkInReportConfirm: "Reportar",
    checkInReported: "Reportado. Se oculta para ti, y lo quitaremos si otras personas también lo reportan.",
    checkInLike: "Me gusta",
    checkInOpenPhoto: (name) => `Ver foto de ${name} en pantalla completa`,
    checkInClosePhoto: "Cerrar foto",
    checkInHelpful: "Útil",
    checkInComposer: "Escribe a quienes están en este puente",
    checkInSendLabel: "Enviar",
    checkInGuest: "Inicia sesión para dejar un mensaje. Aun así puedes reaccionar.",
    checkInReactFailed: "No se pudo guardar esa reacción.",
    checkInPhotoOf: (name) => `Foto de ${name}`,
    checkInReply: (name) => `Responder a ${name}`,
    checkInReplyingTo: (name) => `Respondiendo a ${name}`,
    checkInReplyCancel: "Cancelar respuesta",
    checkInReplyPhoto: "Foto",
    checkInNotifyReplies: "Avísame cuando alguien me responda",
    checkInNotifyRepliesOn: "Listo. Te avisaremos cuando alguien te responda.",
    checkInNotifyPromptTitle: "¿Quieres saber cuando respondan?",
    checkInNotifyPromptBody:
      "Activa las notificaciones para ver al instante cuando alguien responda a tu mensaje.",
    checkInNotifyPromptEnable: "Activar notificaciones",
    checkInNotifyPromptLater: "Ahora no",
    checkInNotifyDeniedTitle: "Las notificaciones están apagadas",
    checkInNotifyDeniedBody:
      "Las notificaciones están bloqueadas para este sitio. Permítelas en los ajustes de tu navegador y vuelve a tocar Activar.",
    checkInNotifyInstallBody:
      "En iPhone, las notificaciones de respuesta necesitan Border Time en tu pantalla de inicio. Agrégala y ábrela desde ahí.",
    checkInNotifyFailed: "No se pudieron activar las notificaciones. Intenta de nuevo.",
    checkInReplyPushTitle: (name) => `${name} te respondió`,
    scheduleTitle: (time, lane) => `${time} · ${lane}`,
    scheduleWait: (name, minutes) =>
      `${name}: ${formatDuration(minutes, "h", "min")}`,
    scheduleStatus: (name, status) => `${name}: ${status}`,
    routesLead: "De tu notificación",
    routesSummary: (count) =>
      count === 1
        ? "1 puente de tu notificación"
        : `${count} puentes de tu notificación`,
    routesMissing: "Esos puentes no están en el reporte más reciente.",
    scheduleTest: "Enviar una prueba",
    scheduleTestSending: "Enviando…",
    scheduleTestSent: "Enviada. Toca la notificación.",
    scheduleTestBody: "Esto es una prueba. Tócala para ver estos puentes.",
    alertTestTitle: "Border Time",
    alertTestBody:
      "Esto es una prueba. Una alerta real dice el puente y la espera.",
    alertPushBody: (lane, minutes, threshold) =>
      `${lane} está a ${formatDuration(minutes, "h", "min")}, menos de tu alerta de ${formatDuration(threshold, "h", "min")}.`,
    installTitle: "Agrega Border Time a tu pantalla de inicio",
    installBody: "Ábrela como una app y recibe alertas de espera.",
    installAdd: "Agregar",
    installDismiss: "Ahora no",
    installMenu: "Agregar a pantalla de inicio",
    installSheetTitle: "Agregar a pantalla de inicio",
    installStepsIos: [
      "Toca el botón Compartir en la barra de Safari, o en el menú •••.",
      "Baja y toca Agregar a pantalla de inicio.",
      "Toca Agregar. Luego abre Border Time desde tu pantalla de inicio e inicia sesión ahí. Guarda su propia sesión.",
    ],
    installStepsOther: [
      "Abre el menú de tu navegador.",
      "Toca Instalar app, o Agregar a pantalla de inicio.",
      "Confirma. Border Time se abre desde tu pantalla de inicio.",
    ],
    installDone: "Entendido",
    tourReplay: "Hacer el recorrido",
    tourSkip: "Omitir",
    tourBack: "Atrás",
    tourNext: "Siguiente",
    tourDone: "Listo",
    tourProgress: (step, total) => `${step} de ${total}`,
    tourWelcomeTitle: "Bienvenido a Border Time",
    tourWelcomeBody:
      "Agreguemos Puente Viejo y aprendamos a leerlo. Toma unos veinte segundos.",
    tourFindTitle: "Encuentra un puente",
    tourFindBody:
      "Toca + para encontrar Puente Viejo, el puente con cámara en vivo.",
    tourPickTitle: "Agrega Puente Viejo",
    tourPickBody: "Toca el más junto a él para guardarlo en tus puentes.",
    tourOpenTitle: "Esta es tu tarjeta",
    tourOpenBody: "Tócala para ver la cámara, el carril y la espera habitual.",
    tourCameraTitle: "Míralo en vivo",
    tourCameraBody:
      "Puente Viejo y Puente Nuevo tienen cámara en vivo, justo arriba de la tarjeta.",
    tourLanesTitle: "En vivo, por carril",
    tourLanesBody:
      "Cada carril muestra su propia espera. Toca uno para cambiar.",
    tourUsualTitle: "Lo normal",
    tourUsualBody:
      "La espera habitual por hora, para que una mala espera resalte frente a una normal.",
    tourCloseTitle: "Regresa",
    tourCloseBody: "Toca Listo para cerrar la tarjeta.",
    tourSchedulesTitle: "Alarmas",
    tourSchedulesBody:
      "Elige una hora y días, y Border Time te manda la espera de tu puente antes de que tengas que salir.",
    tourAskTitle: "Preguntar",
    tourAskBody:
      "Pregunta sobre horarios, construcción o qué carril avanza. Responde con la espera en vivo a la mano.",
    tourAccountTitle: "Tu cuenta",
    tourAccountBody:
      "Cambia el idioma o la apariencia, y encuentra cerrar sesión aquí.",
    tourDoneTitle: "Eso es todo",
    tourDoneBody:
      "Buen viaje. Puedes repetir este recorrido cuando quieras desde el menú de la cuenta.",
    scheduleTourWelcomeTitle: "Bienvenido a Alarmas",
    scheduleTourWelcomeBody:
      "Elige una hora y días, y Border Time te manda la espera de tu puente antes de que tengas que salir.",
    scheduleTourBridgesTitle: "Primero guarda un puente",
    scheduleTourBridgesBody:
      "Una alarma avisa sobre tus puentes guardados. Explora los cruces para agregar uno.",
    scheduleTourAddTitle: "Crea una alarma",
    scheduleTourAddBody:
      "Toca + para elegir una hora, días y un puente del que quieras saber.",
    scheduleTourCardTitle: "Tu alarma",
    scheduleTourCardBody:
      "La hora, el carril y la espera de cada puente en este momento. Tócala para hacer cambios.",
    scheduleTourToggleTitle: "Pausa cuando quieras",
    scheduleTourToggleBody:
      "Apaga esto para detener los avisos sin borrar la alarma.",
    scheduleTourDoneTitle: "Eso es todo",
    scheduleTourDoneBody: "Border Time te mandará la espera justo a tiempo.",
    scheduleTourReplay: "Repetir el recorrido de Alarmas",
    scheduleTourSheetBridges:
      "Elige hasta seis puentes y el carril del que quieras saber.",
    scheduleTourSheetTime: "Elige a qué hora quieres el aviso.",
    scheduleTourSheetDays: "Elige los días y toca Guardar.",
    mode: {
      car: "Auto",
      ready: "Carril Ready",
      walk: "A pie",
      truck: "Camión",
      fast: "Camión FAST",
    },
    tone: {
      clear: "Despejado",
      busy: "Moderado",
      slow: "Larga espera",
      closed: "Cerrado",
      unknown: "Sin datos",
    },
    tramites: {
      metaTitle: "Lista B1/B2 y tarjeta de cruce fronterizo para mexicanos",
      metaDescription:
        "Lista gratis para la primera visa B1/B2, tarjeta de cruce (visa láser), renovación o tarjeta perdida. Qué llevar, DS-160 y enlaces oficiales del Departamento de Estado. Sin cuenta.",
      title: "Llega a tu cita de visa con todo listo.",
      lead: "Una lista gratis para tu visa de visitante o tu tarjeta de cruce. Sabe qué llevar antes de agendar y ve directo a los sitios oficiales.",
      navServices: "Trámites",
      navHow: "Cómo funciona",
      navFaq: "Preguntas",
      ctaPrimary: "Obtener mi lista gratis",
      ctaSecondary: "Cómo funciona",
      trust: ["Gratis", "Sin cuenta", "Solo sitios oficiales"],
      previewLabel: "Tu lista",
      previewItems: "puntos",
      previewMore: (n) => `+${n} más`,
      servicesTitle: "¿Qué trámite necesitas?",
      servicesLead: "Elige tu trámite y recibe la lista de documentos que le corresponde.",
      serviceCta: "Ver lista",
      howTitle: "Listo en tres pasos",
      steps: [
        { title: "Elige tu trámite", body: "Primera visa, tarjeta de cruce, renovación o tarjeta perdida." },
        { title: "Reúne tus documentos", body: "La lista que suelen pedir, en palabras sencillas." },
        { title: "Termina en los sitios oficiales", body: "Llena el DS-160, agenda y paga en páginas del gobierno." },
      ],
      checklistLead: "Cambia de trámite cuando quieras. No se guarda nada sobre ti.",
      chooseTitle: "¿Qué necesitas?",
      docsTitle: "Qué llevar",
      docsNote: "El consulado puede pedir más o menos. Sus instrucciones el día de la cita valen más que esta lista.",
      stopTitle: "No aplica a todos los casos",
      stopBody: "Si alguna de estas es tu caso, esta lista no te aplica. Habla con alguien que pueda revisar tu expediente completo.",
      stopItems: [
        "Una negativa de visa de EE. UU. en el pasado",
        "Una deportación o remoción",
        "Una visa cancelada",
        "Una entrada sin inspección",
        "Una estancia más allá de la admisión autorizada",
      ],
      nextTitle: "Después, en los sitios oficiales",
      faqTitle: "Preguntas frecuentes",
      faq: [
        {
          q: "¿Es gratis?",
          a: "Sí. La lista es gratis y no necesitas cuenta. Solo pagas la tarifa del gobierno, en el sitio del propio gobierno.",
        },
        {
          q: "¿Cuánto cuesta la visa?",
          a: "El Departamento de Estado fija el monto y puede cambiarlo, así que no mostramos uno. Confirma la tarifa vigente antes de pagar.",
          link: { label: "Tarifa vigente del gobierno", to: "fees" },
        },
        {
          q: "¿Me pueden conseguir una cita más pronto?",
          a: "No. El consulado fija las fechas de las citas y nadie fuera de él puede moverlas. El Departamento de Estado publica las esperas típicas de cada consulado.",
          link: { label: "Espera para citas de visa", to: "waitTimes" },
        },
        {
          q: "¿Border Time es parte del gobierno?",
          a: "No. Border Time es una ayuda independiente y esto no es asesoría legal ni migratoria. El consulado decide cada solicitud.",
        },
      ],
      finalTitle: "Tu lista está a un toque.",
      finalBody: "Gratis, sin cuenta, y cada paso termina en un sitio oficial.",
      footerHeadline: "La frontera ya es bastante confusa.",
      footerHeadlineMuted: "Mantenemos claro el primer paso y te llevamos a los lugares oficiales para lo demás.",
      fineprint: "Ayuda independiente de quienes hacen Border Time. No es una oficina de gobierno.",
      paths: {
        first: {
          label: "Primera visa",
          blurb: "Primera visa de visitante B1/B2",
          what: "La B1/B2 es una visa de visitante para turismo, visitas familiares o viajes de negocios. Es el camino si nunca has tenido una visa de EE. UU. Casi todo se hace en línea con el Departamento de Estado y después hay una entrevista en un consulado de EE. UU.",
          docs: [
            "Un pasaporte vigente para tu viaje",
            "La hoja de confirmación del DS-160 con su código de barras",
            "La confirmación de tu cita de visa",
            "Comprobante de que se pagó la tarifa del gobierno",
            "Una foto que cumpla las reglas de fotos del Departamento de Estado",
            "Lo que el consulado te pida para tu viaje, como pruebas de tus planes o de tus vínculos con México",
          ],
        },
        card: {
          label: "Tarjeta de cruce",
          blurb: "Tarjeta para ciudadanos mexicanos",
          what: "La tarjeta de cruce fronterizo es la versión en tarjeta de la visa B1/B2 para ciudadanos mexicanos, pensada para visitas cortas y frecuentes cerca de la frontera. Los límites de hasta dónde puedes ir y cuánto tiempo quedarte están en la página de visas de la embajada. Confírmalos ahí.",
          docs: [
            "Un pasaporte mexicano vigente",
            "La hoja de confirmación del DS-160 con su código de barras",
            "La confirmación de tu cita de visa",
            "Comprobante de que se pagó la tarifa del gobierno",
            "Una foto que cumpla las reglas de fotos del Departamento de Estado",
            "Para un menor, los documentos que el consulado indica para menores y los datos del padre, madre o tutor que pide",
          ],
        },
        renewal: {
          label: "Renovación",
          blurb: "Visa o tarjeta por vencer",
          what: "La renovación es para una visa o tarjeta que está por vencer o ya venció. Algunas renovaciones quizá no necesiten entrevista. La página de visas de la embajada dice quién califica. No lo des por hecho.",
          docs: [
            "Tu visa o tarjeta de cruce actual o vencida",
            "Un pasaporte vigente y, si lo tienes, el pasaporte anterior que lleva la visa",
            "La hoja de confirmación del DS-160 con su código de barras",
            "La confirmación de tu cita de visa, si te piden agendar una",
            "Comprobante de que se pagó la tarifa del gobierno",
            "Una foto que cumpla las reglas de fotos del Departamento de Estado",
          ],
        },
        lost: {
          label: "Tarjeta perdida",
          blurb: "Reponer una tarjeta perdida o robada",
          what: "Si tu tarjeta o visa se perdió o te la robaron, vuelves a solicitar una nueva. El consulado te preguntará qué pasó. Cuéntalo con claridad y tal como fue.",
          docs: [
            "Un pasaporte vigente",
            "Una copia o foto de la tarjeta o visa perdida, si todavía la tienes",
            "Cualquier reporte que hayas hecho de la pérdida, si lo hiciste",
            "La hoja de confirmación del DS-160 con su código de barras",
            "La confirmación de tu cita de visa",
            "Comprobante de que se pagó la tarifa del gobierno",
            "Una foto que cumpla las reglas de fotos del Departamento de Estado",
          ],
        },
      },
      ds160: {
        title: "Llena el DS-160",
        body: "El formulario que llena todo solicitante. Gratis.",
      },
      appointment: {
        title: "Agenda tu cita",
        body: "Programa la entrevista y paga la tarifa.",
      },
      embassy: {
        title: "Instrucciones de la embajada",
        body: "Quién puede renovar y qué llevar.",
      },
      opensNewTab: "Se abre en una pestaña nueva",
      backToWaits: "Volver a las esperas de los puentes",
      packet: PACKET_COPY.es,
      ask: {
        label: "Pregunta qué necesitas para tu visa",
        placeholder: "Pregunta qué necesitas para tu visa",
        thinking: "Buscando…",
        disclaimer: "La IA puede equivocarse. Confirma en sitios oficiales. No es asesoría legal.",
        suggestions: [
          "Primera B1/B2 — ¿qué llevo?",
          "Necesito tarjeta de cruce",
          "Perdí mi tarjeta",
          "¿Dónde lleno el DS-160?",
        ],
      },
    },
    laneStatus: {
      closed: "Cerrado",
      notOffered: "No se ofrece",
      lanesClosed: "Carriles cerrados",
      pending: "Pendiente",
    },
    business: BUSINESS_COPY.es,
  },
};

export function placeSubtitle(name: PortName, copy: Copy): string {
  if (!name.subtitleIsRegion) return name.subtitle;
  return name.subtitle.toLowerCase().includes("canad")
    ? copy.canadianBorder
    : copy.mexicanBorder;
}

export function modeName(mode: Mode, port: PortWaitTime, copy: Copy): string {
  if (mode === "sentri") {
    return port.border.toLowerCase().includes("canad") ? "NEXUS" : "SENTRI";
  }
  return copy.mode[mode];
}

export function waitLabel(reading: Reading, copy: Copy): string {
  if (reading.minutes !== null) return copy.minutes(reading.minutes);
  return copy.laneStatus[reading.statusKey];
}

export function lanesLabel(reading: Reading, copy: Copy): string {
  if (reading.lanesOpen === null) return waitLabel(reading, copy);
  return copy.lanesOpen(reading.lanesOpen, reading.maxLanes);
}

export function presentClock(value: string, locale: Locale): string {
  if (locale === "en") return value;
  return value
    .replace(/24\s*hrs\/day/gi, "24 horas")
    .replace(/\bmidnight\b/gi, "medianoche")
    .replace(/\bnoon\b/gi, "mediodía")
    .replace(/\bhrs\b/gi, "h")
    .replace(/\bam\b/gi, "a. m.")
    .replace(/\bpm\b/gi, "p. m.");
}

export function presentHours(
  hours: string,
  locale: Locale,
  copy: Copy,
): string {
  if (!hours) return copy.hoursUnavailable;
  return presentClock(hours, locale);
}

export type ShareMessage = {
  title: string;
  text: string;
};

/** The sentence a share sheet sends, and the title and description on that link. */
export function shareMessage(
  port: PortWaitTime,
  mode: Mode,
  copy: Copy,
): ShareMessage {
  const name = portName(port);
  const reading = readLane(port, mode);
  const lane = modeName(mode, port, copy);
  const place = placeSubtitle(name, copy);

  if (reading.minutes !== null) {
    return {
      title: copy.shareTitle(name.title, copy.minutes(reading.minutes)),
      text: copy.shareWait(name.title, reading.minutes, lane, place),
    };
  }

  const status = waitLabel(reading, copy);
  return {
    title: copy.shareTitle(name.title, status),
    text: copy.shareStatus(name.title, status, lane, place),
  };
}

export function presentPortStatus(status: string, copy: Copy): string {
  const key = status.trim().toLowerCase();
  if (!key) return copy.unknown;
  if (key === "open") return copy.open;
  if (key === "closed") return copy.closed;
  return status;
}
