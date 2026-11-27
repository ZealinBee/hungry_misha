"use client";

import { ReactNode, useEffect } from "react";
import { createPortal } from "react-dom";

// ---------- Icons (outlined, 2px stroke, inherit color) ----------

type IconProps = { className?: string; filled?: boolean };

function Svg({ className = "w-5 h-5", filled, children }: IconProps & { children: ReactNode }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill={filled ? "currentColor" : "none"}
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {children}
    </svg>
  );
}

export const HeartIcon = (props: IconProps) => (
  <Svg {...props}>
    <path d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
  </Svg>
);

export const BanIcon = (props: IconProps) => (
  <Svg {...props}>
    <circle cx="12" cy="12" r="9" />
    <path d="M5.6 5.6l12.8 12.8" />
  </Svg>
);

export const FilterIcon = (props: IconProps) => (
  <Svg {...props}>
    <path d="M4 7h16M7 12h10M10 17h4" />
  </Svg>
);

export const CloseIcon = (props: IconProps) => (
  <Svg {...props}>
    <path d="M6 6l12 12M18 6L6 18" />
  </Svg>
);

export const ChevronDownIcon = (props: IconProps) => (
  <Svg {...props}>
    <path d="M6 9l6 6 6-6" />
  </Svg>
);

export const CheckIcon = (props: IconProps) => (
  <Svg {...props}>
    <path d="M5 12.5l4.5 4.5L19 7.5" />
  </Svg>
);

export const BellIcon = (props: IconProps) => (
  <Svg {...props}>
    <path d="M15 17h5l-1.4-1.4a2 2 0 01-.6-1.4V11a6 6 0 00-4-5.7V5a2 2 0 10-4 0v.3A6 6 0 006 11v3.2a2 2 0 01-.6 1.4L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
  </Svg>
);

export const PinIcon = (props: IconProps) => (
  <Svg {...props}>
    <path d="M12 21s7-5.6 7-11a7 7 0 10-14 0c0 5.400 7 11 7 11z" />
    <circle cx="12" cy="10" r="2.5" />
  </Svg>
);

// ---------- Sheet: bottom sheet on phones, centered dialog on larger screens ----------

export function Sheet({
  title,
  subtitle,
  onClose,
  children,
  footer,
}: {
  title: string;
  subtitle?: ReactNode;
  onClose: () => void;
  children: ReactNode;
  footer?: ReactNode;
}) {
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKeyDown);

    // Keep the page behind from scrolling while the sheet is open
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = previousOverflow;
    };
  }, [onClose]);

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-6">
      <div className="absolute inset-0 bg-black/45 animate-fade-in" onClick={onClose} />
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className="relative flex flex-col w-full sm:max-w-md max-h-[88dvh] sm:max-h-[80dvh] bg-surface text-ink rounded-t-3xl sm:rounded-3xl shadow-2xl animate-sheet-up sm:animate-pop-in"
      >
        <div className="sm:hidden mx-auto mt-2.5 h-1 w-9 rounded-full bg-line" />
        <div className="flex items-start justify-between gap-4 px-5 pt-4 sm:pt-6 pb-3">
          <div className="min-w-0">
            <h2 className="font-serif text-xl font-bold tracking-tight">{title}</h2>
            {subtitle && <p className="text-sm text-muted mt-1">{subtitle}</p>}
          </div>
          <button
            onClick={onClose}
            aria-label="Close"
            className="shrink-0 -mr-1.5 w-9 h-9 grid place-items-center rounded-full text-muted hover:bg-soft hover:text-ink transition-colors"
          >
            <CloseIcon />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto overscroll-contain px-5 pb-5">{children}</div>
        {footer && (
          <div className="px-5 pt-3 pb-[max(1.25rem,env(safe-area-inset-bottom))] border-t border-line">
            {footer}
          </div>
        )}
      </div>
    </div>,
    document.body
  );
}

// ---------- Small shared controls ----------

// Round header action; shows its label next to the icon when there is room
export function HeaderButton({
  label,
  count,
  onClick,
  children,
}: {
  label: string;
  count?: number;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      onClick={onClick}
      aria-label={count ? `${label} (${count})` : label}
      title={label}
      className="relative h-9 min-w-9 px-2 md:px-3 inline-flex items-center justify-center gap-1.5 rounded-full text-sm font-medium text-ink hover:bg-soft transition-colors"
    >
      {children}
      <span className="hidden md:inline">{label}</span>
      {!!count && (
        <span className="absolute md:static -top-0.5 -right-0.5 min-w-4 h-4 px-1 grid place-items-center rounded-full bg-accent text-white text-[10px] font-bold leading-none">
          {count}
        </span>
      )}
    </button>
  );
}

export function Switch({
  checked,
  onChange,
  label,
}: {
  checked: boolean;
  onChange: () => void;
  label: string;
}) {
  return (
    <button
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={onChange}
      className={`relative shrink-0 w-11 h-6 rounded-full transition-colors ${checked ? "bg-accent" : "bg-line"}`}
    >
      <span
        className={`absolute top-1 left-1 w-4 h-4 rounded-full bg-white shadow-sm transition-transform ${
          checked ? "translate-x-5" : ""
        }`}
      />
    </button>
  );
}

const DAYS_OF_WEEK = [
  { value: 1, label: "Mon" },
  { value: 2, label: "Tue" },
  { value: 3, label: "Wed" },
  { value: 4, label: "Thu" },
  { value: 5, label: "Fri" },
  { value: 6, label: "Sat" },
  { value: 0, label: "Sun" },
];

// Time + weekday controls for a favorite's reminder
export function ReminderFields({
  time,
  days,
  onTimeChange,
  onDayToggle,
}: {
  time: string;
  days: number[];
  onTimeChange: (time: string) => void;
  onDayToggle: (day: number) => void;
}) {
  return (
    <div className="space-y-3">
      <label className="flex items-center justify-between gap-3 text-sm text-muted">
        Remind me at
        <input
          type="time"
          value={time}
          onChange={(e) => onTimeChange(e.target.value)}
          className="px-3 py-1.5 rounded-xl border border-line bg-surface text-ink text-sm focus:outline-none focus:border-accent"
        />
      </label>
      <div className="flex gap-1">
        {DAYS_OF_WEEK.map(({ value, label }) => {
          const active = days.includes(value);
          return (
            <button
              key={value}
              onClick={() => onDayToggle(value)}
              aria-pressed={active}
              className={`flex-1 py-1.5 text-xs font-medium rounded-full transition-colors ${
                active ? "bg-ink text-bg" : "bg-soft text-muted hover:text-ink"
              }`}
            >
              {label}
            </button>
          );
        })}
      </div>
    </div>
  );
}

export const primaryButton =
  "inline-flex items-center justify-center gap-2 h-11 px-6 rounded-full bg-ink text-bg text-sm font-medium transition-transform active:scale-[0.98] hover:opacity-90";
export const secondaryButton =
  "inline-flex items-center justify-center gap-2 h-11 px-6 rounded-full border border-line text-ink text-sm font-medium transition-colors hover:bg-soft";
