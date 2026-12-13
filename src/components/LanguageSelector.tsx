"use client";

import type { CSSProperties } from "react";
import { normalizeLanguage, type SupportedLanguage } from "@/lib/language";

type LanguageSelectorProps = {
  value: SupportedLanguage;
  onChange: (language: SupportedLanguage) => void;
  disabled?: boolean;
  variant?: "light" | "dark";
  ariaLabel?: string;
  style?: CSSProperties;
};

export default function LanguageSelector({
  value,
  onChange,
  disabled = false,
  variant = "light",
  ariaLabel = "Select language / ಭಾಷೆಯನ್ನು ಆಯ್ಕೆಮಾಡಿ",
  style,
}: LanguageSelectorProps) {
  const isDark = variant === "dark";

  return (
    <div
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: "6px",
        padding: "4px 10px",
        borderRadius: "10px",
        border: isDark
          ? "1px solid rgba(255, 255, 255, 0.25)"
          : "1px solid #d5e2da",
        background: isDark ? "rgba(7, 21, 46, 0.72)" : "#ffffff",
        color: isDark ? "#ffffff" : "#173b30",
        ...style,
      }}
    >
      <span aria-hidden="true" style={{ fontSize: "14px", lineHeight: 1 }}>
        🌐
      </span>
      <select
        aria-label={ariaLabel}
        value={value}
        disabled={disabled}
        onChange={(e) => onChange(normalizeLanguage(e.target.value))}
        style={{
          border: "none",
          outline: "none",
          background: "transparent",
          color: isDark ? "#ffffff" : "#173b30",
          fontWeight: 700,
          fontSize: "13px",
          cursor: disabled ? "not-allowed" : "pointer",
          padding: "4px 2px",
        }}
      >
        <option
          value="English"
          style={{ color: "#173b30", background: "#ffffff" }}
        >
          English
        </option>
        <option
          value="Kannada"
          style={{ color: "#173b30", background: "#ffffff" }}
        >
          ಕನ್ನಡ (Kannada)
        </option>
      </select>
    </div>
  );
}
