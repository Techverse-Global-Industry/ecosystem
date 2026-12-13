/**
 * @techverse/ui — TechVerse design system. Only apps may import this package.
 * Shared language: styles.css. Product palettes: themes/{techverse,housing,management}.css.
 */
export * from "./tokens.ts";
export { cn } from "./cn.ts";
export { useMediaPolicy, type MediaPolicy } from "./hooks/use-media-policy.ts";
export { useInView } from "./hooks/use-in-view.ts";
export {
  MotionProvider,
  Reveal,
  Stagger,
  KenBurns,
  CountUp,
  motion,
  AnimatePresence,
} from "./motion/motion.tsx";
export {
  Button,
  IconButton,
  ButtonLink,
  buttonClasses,
  type ButtonProps,
  type ButtonVariant,
  type ButtonSize,
} from "./components/button.tsx";
export { Spinner, Skeleton, EmptyState, ErrorState } from "./components/feedback.tsx";
export { Badge, VerificationBadge, humanizeStatus, type Tone } from "./components/badge.tsx";
export { StatusBadge, STATUS_LABELS } from "./components/status-badge.tsx";
export { Card, CardHeader, CardBody } from "./components/card.tsx";
export { Field, Input, Select, Textarea, Checkbox } from "./components/form.tsx";
export { FilterChips, FilterBar, type ChipOption } from "./components/filters.tsx";
export { DataTable, type Column } from "./components/data-table.tsx";
export { Modal } from "./components/modal.tsx";
export { Tabs, type TabItem } from "./components/tabs.tsx";
export { Sparkline, StatTile, BarList, Timeline, Kbd } from "./components/dashboard.tsx";
export { CommandPalette, type Command } from "./components/command-palette.tsx";
export {
  HeroMedia,
  PropertyCard,
  type PropertyCardProps,
  type VideoSource,
} from "./components/media.tsx";
export { ComponentGallery } from "./showcase/component-gallery.tsx";
export { AuthShell } from "./auth/auth-shell.tsx";
export {
  SignInForm,
  SignUpForm,
  TwoFactorForm,
  ForgotPasswordForm,
  ResetPasswordForm,
  EnableTwoFactor,
  GoogleButton,
  type AuthResult,
  type EnrolmentData,
} from "./auth/forms.tsx";
export { ServiceWorkerRegistration } from "./pwa/service-worker.tsx";
export { TeamManager, type TeamMember, type TeamState } from "./staff/team-manager.tsx";
export {
  LOCALES,
  LOCALE_COOKIE,
  DEFAULT_LOCALE,
  isLocale,
  resolveLocale,
  fmt,
  intlLocale,
  type Locale,
} from "./i18n/locale.ts";
export { LocaleProvider, useLocale, useUiText } from "./i18n/provider.tsx";
export { LanguageToggle } from "./i18n/language-toggle.tsx";
export { UI_TEXT, type UiText } from "./i18n/ui-text.ts";
