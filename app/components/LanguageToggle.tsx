"use client";

import { useLanguage } from "../contexts/LanguageContext";

export default function LanguageToggle() {
  const { language, setLanguage } = useLanguage();

  return (
    <div className="flex items-center rounded-full bg-soft p-0.5 ml-1" role="group" aria-label="Language">
      {(["en", "fi"] as const).map((lang) => (
        <button
          key={lang}
          onClick={() => setLanguage(lang)}
          aria-pressed={language === lang}
          className={`h-8 w-8 sm:w-9 text-xs font-semibold uppercase rounded-full transition-colors ${
            language === lang ? "bg-ink text-bg" : "text-muted hover:text-ink"
          }`}
        >
          {lang}
        </button>
      ))}
    </div>
  );
}
