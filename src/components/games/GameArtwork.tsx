"use client";

import type { ArtworkKind, VisualChoiceItem } from "@/types/learningGames";

export function GameArtwork({
  kind,
  count = 5,
}: {
  kind: ArtworkKind;
  count?: number;
}) {
  if (kind === "counting-stars") {
    const items = Array.from({ length: count });
    return (
      <div className="games-artwork-box" aria-hidden="true">
        <div className="games-counting-grid">
          {items.map((_, idx) => (
            <svg key={idx} width="48" height="48" viewBox="0 0 48 48">
              <polygon
                points="24,4 29.8,16.6 43.6,18.2 33.2,27.6 36,41.4 24,34.4 12,41.4 14.8,27.6 4.4,18.2 18.2,16.6"
                fill="#f4b942"
                stroke="#c58a18"
                strokeWidth="2"
                strokeLinejoin="round"
              />
            </svg>
          ))}
        </div>
      </div>
    );
  }

  if (kind === "counting-apples") {
    const items = Array.from({ length: count });
    return (
      <div className="games-artwork-box" aria-hidden="true">
        <div className="games-counting-grid">
          {items.map((_, idx) => (
            <svg key={idx} width="46" height="48" viewBox="0 0 48 48">
              <path
                d="M24 12 C14 10, 8 18, 10 29 C12 39, 19 43, 24 41 C29 43, 36 39, 38 29 C40 18, 34 10, 24 12 Z"
                fill="#d94f45"
                stroke="#9e2a2b"
                strokeWidth="2"
              />
              <path d="M24 12 C24 7, 27 5, 30 5" stroke="#5c3d2e" strokeWidth="2.5" fill="none" strokeLinecap="round" />
              <ellipse cx="29" cy="9" rx="5" ry="2.6" transform="rotate(-20 29 9)" fill="#26765b" />
            </svg>
          ))}
        </div>
      </div>
    );
  }

  if (kind === "shapes-basic") {
    return (
      <div className="games-artwork-box" aria-hidden="true">
        <svg width="160" height="100" viewBox="0 0 160 100">
          <rect x="42" y="14" width="72" height="72" rx="6" fill="#d9efe3" stroke="#26765b" strokeWidth="4" />
          <line x1="42" y1="50" x2="32" y2="50" stroke="#173b30" strokeWidth="2" />
          <line x1="114" y1="50" x2="124" y2="50" stroke="#173b30" strokeWidth="2" />
        </svg>
      </div>
    );
  }

  if (kind === "rectangle-area") {
    return (
      <div className="games-artwork-box" aria-hidden="true">
        <svg width="220" height="120" viewBox="0 0 220 120">
          <rect x="36" y="24" width="148" height="72" rx="6" fill="#d9efe3" stroke="#26765b" strokeWidth="3.5" />
          <text x="110" y="17" textAnchor="middle" fill="#173b30" fontSize="13" fontWeight="700">
            Length
          </text>
          <text x="198" y="64" textAnchor="middle" fill="#173b30" fontSize="12" fontWeight="700">
            Width
          </text>
        </svg>
      </div>
    );
  }

  if (kind === "triangle-angles") {
    return (
      <div className="games-artwork-box" aria-hidden="true">
        <svg width="190" height="120" viewBox="0 0 190 120">
          <polygon points="95,16 26,102 164,102" fill="#fff3d6" stroke="#26765b" strokeWidth="3.5" strokeLinejoin="round" />
          <text x="95" y="46" textAnchor="middle" fill="#173b30" fontSize="12" fontWeight="700">?</text>
          <text x="50" y="94" textAnchor="middle" fill="#173b30" fontSize="12" fontWeight="700">60°</text>
          <text x="140" y="94" textAnchor="middle" fill="#173b30" fontSize="12" fontWeight="700">70°</text>
        </svg>
      </div>
    );
  }

  if (kind === "fraction-half") {
    return (
      <div className="games-artwork-box" aria-hidden="true">
        <svg width="110" height="110" viewBox="0 0 110 110">
          <circle cx="55" cy="55" r="44" fill="#eef4f0" stroke="#173b30" strokeWidth="3" />
          <path d="M55 11 A44 44 0 0 1 55 99 Z" fill="#26765b" />
          <line x1="55" y1="11" x2="55" y2="99" stroke="#173b30" strokeWidth="2.5" />
        </svg>
      </div>
    );
  }

  if (kind === "clock-three") {
    return (
      <div className="games-artwork-box" aria-hidden="true">
        <svg width="120" height="120" viewBox="0 0 120 120">
          <circle cx="60" cy="60" r="48" fill="#ffffff" stroke="#26765b" strokeWidth="4" />
          <text x="60" y="25" textAnchor="middle" fontSize="12" fontWeight="800" fill="#173b30">12</text>
          <text x="95" y="64" textAnchor="middle" fontSize="12" fontWeight="800" fill="#173b30">3</text>
          <text x="60" y="102" textAnchor="middle" fontSize="12" fontWeight="800" fill="#173b30">6</text>
          <text x="24" y="64" textAnchor="middle" fontSize="12" fontWeight="800" fill="#173b30">9</text>
          <line x1="60" y1="60" x2="60" y2="30" stroke="#26765b" strokeWidth="3.5" strokeLinecap="round" />
          <line x1="60" y1="60" x2="84" y2="60" stroke="#173b30" strokeWidth="4.5" strokeLinecap="round" />
          <circle cx="60" cy="60" r="4" fill="#173b30" />
        </svg>
      </div>
    );
  }

  if (kind === "water-cycle") {
    return (
      <div className="games-artwork-box" aria-hidden="true">
        <svg width="240" height="120" viewBox="0 0 240 120">
          <rect x="0" y="90" width="240" height="30" rx="8" fill="#cbe7f7" />
          <circle cx="42" cy="30" r="18" fill="#f4b942" />
          <path d="M125 32 Q135 16 152 22 Q168 14 180 28 Q194 32 186 46 L122 46 Q112 40 125 32 Z" fill="#dbe9f4" stroke="#5b8db8" strokeWidth="2" />
          <path d="M75 82 L75 56" stroke="#26765b" strokeWidth="3" strokeDasharray="4 3" />
          <polygon points="75,50 70,58 80,58" fill="#26765b" />
          <line x1="142" y1="54" x2="138" y2="76" stroke="#3a86c8" strokeWidth="2.5" strokeLinecap="round" />
          <line x1="158" y1="54" x2="154" y2="76" stroke="#3a86c8" strokeWidth="2.5" strokeLinecap="round" />
          <line x1="174" y1="54" x2="170" y2="76" stroke="#3a86c8" strokeWidth="2.5" strokeLinecap="round" />
        </svg>
      </div>
    );
  }

  if (kind === "plant-parts" || kind === "living-tree") {
    return (
      <div className="games-artwork-box" aria-hidden="true">
        <svg width="140" height="120" viewBox="0 0 140 120">
          <rect x="20" y="96" width="100" height="14" rx="5" fill="#d9c6a5" />
          <rect x="64" y="54" width="12" height="44" rx="4" fill="#7c5434" />
          <circle cx="70" cy="40" r="28" fill="#26765b" />
          <circle cx="48" cy="48" r="18" fill="#328d6e" />
          <circle cx="92" cy="48" r="18" fill="#328d6e" />
          <circle cx="80" cy="30" r="6" fill="#f4b942" />
        </svg>
      </div>
    );
  }

  const emojiArtworkMap: Partial<Record<ArtworkKind, { emoji: string; bg: string }>> = {
    "animal-forest": { emoji: "🌿 🦌 🦁", bg: "#eaf4ee" },
    "animal-pond": { emoji: "🌊 🐟 🪷", bg: "#e7f3fa" },
    "weather-rain": { emoji: "🌧️ ☔ ☁️", bg: "#eaf2fa" },
    "weather-sun": { emoji: "☀️ 🌻 🌤️", bg: "#fff6dc" },
    "human-senses": { emoji: "👀 👂 👃 👅 ✋", bg: "#f2ecfa" },
    "nonliving-rock": { emoji: "🪨", bg: "#f1f2ee" },
    "word-cat": { emoji: "🐱", bg: "#fff4e5" },
    "word-sun": { emoji: "☀️", bg: "#fff6dc" },
    "word-tree": { emoji: "🌱", bg: "#eaf4ee" },
    "word-book": { emoji: "📘", bg: "#e9f3fa" },
    "word-house": { emoji: "🏠", bg: "#fff1e6" },
    "kannada-elephant": { emoji: "🐘", bg: "#f2ecfa" },
    "kannada-lotus": { emoji: "🪷", bg: "#fdeef4" },
    "kannada-mango": { emoji: "🥭", bg: "#fff5d9" },
    "kannada-sun": { emoji: "☀️", bg: "#fff6dc" },
    "kannada-water": { emoji: "💧", bg: "#e7f4fc" },
  };

  const entry = emojiArtworkMap[kind];
  if (entry) {
    return (
      <div
        className="games-artwork-box"
        style={{ background: entry.bg }}
        aria-hidden="true"
      >
        <span className="games-artwork-emoji">{entry.emoji}</span>
      </div>
    );
  }

  return null;
}

export function VisualChoiceIcon({
  visualType,
}: {
  visualType: VisualChoiceItem["visualType"];
}) {
  switch (visualType) {
    case "circle":
      return (
        <svg width="64" height="64" viewBox="0 0 64 64" aria-hidden="true">
          <circle cx="32" cy="32" r="24" fill="#d9efe3" stroke="#26765b" strokeWidth="3.5" />
        </svg>
      );
    case "square":
      return (
        <svg width="64" height="64" viewBox="0 0 64 64" aria-hidden="true">
          <rect x="10" y="10" width="44" height="44" rx="4" fill="#fff0d9" stroke="#c58124" strokeWidth="3.5" />
        </svg>
      );
    case "triangle":
      return (
        <svg width="64" height="64" viewBox="0 0 64 64" aria-hidden="true">
          <polygon points="32,8 56,54 8,54" fill="#e8e2fa" stroke="#5c3c92" strokeWidth="3.5" strokeLinejoin="round" />
        </svg>
      );
    case "rectangle":
      return (
        <svg width="74" height="64" viewBox="0 0 74 64" aria-hidden="true">
          <rect x="6" y="16" width="62" height="32" rx="4" fill="#dff0fa" stroke="#1d5d7a" strokeWidth="3.5" />
        </svg>
      );
    case "star":
      return (
        <svg width="64" height="64" viewBox="0 0 64 64" aria-hidden="true">
          <polygon
            points="32,6 39,23 57,25 43,37 47,55 32,46 17,55 21,37 7,25 25,23"
            fill="#fff3c4"
            stroke="#c58a18"
            strokeWidth="3"
          />
        </svg>
      );
    case "pentagon":
      return (
        <svg width="64" height="64" viewBox="0 0 64 64" aria-hidden="true">
          <polygon points="32,8 56,25 47,54 17,54 8,25" fill="#fff0d9" stroke="#c58124" strokeWidth="3.5" />
        </svg>
      );
    case "hexagon":
      return (
        <svg width="64" height="64" viewBox="0 0 64 64" aria-hidden="true">
          <polygon points="32,7 54,19 54,45 32,57 10,45 10,19" fill="#d9efe3" stroke="#26765b" strokeWidth="3.5" />
        </svg>
      );
    case "fraction-1-2":
      return (
        <svg width="64" height="64" viewBox="0 0 64 64" aria-hidden="true">
          <circle cx="32" cy="32" r="25" fill="#f2f5f3" stroke="#173b30" strokeWidth="2.5" />
          <path d="M32 7 A25 25 0 0 1 32 57 Z" fill="#26765b" />
          <line x1="32" y1="7" x2="32" y2="57" stroke="#173b30" strokeWidth="2" />
        </svg>
      );
    case "fraction-1-3":
      return (
        <svg width="64" height="64" viewBox="0 0 64 64" aria-hidden="true">
          <circle cx="32" cy="32" r="25" fill="#f2f5f3" stroke="#173b30" strokeWidth="2.5" />
          <path d="M32 32 L32 7 A25 25 0 0 1 53.6 44.5 Z" fill="#26765b" />
          <line x1="32" y1="32" x2="32" y2="7" stroke="#173b30" strokeWidth="2" />
          <line x1="32" y1="32" x2="53.6" y2="44.5" stroke="#173b30" strokeWidth="2" />
          <line x1="32" y1="32" x2="10.4" y2="44.5" stroke="#173b30" strokeWidth="2" />
        </svg>
      );
    case "fraction-1-4":
      return (
        <svg width="64" height="64" viewBox="0 0 64 64" aria-hidden="true">
          <circle cx="32" cy="32" r="25" fill="#f2f5f3" stroke="#173b30" strokeWidth="2.5" />
          <path d="M32 32 L32 7 A25 25 0 0 1 57 32 Z" fill="#26765b" />
          <line x1="32" y1="7" x2="32" y2="57" stroke="#173b30" strokeWidth="2" />
          <line x1="7" y1="32" x2="57" y2="32" stroke="#173b30" strokeWidth="2" />
        </svg>
      );
    case "fraction-3-4":
      return (
        <svg width="64" height="64" viewBox="0 0 64 64" aria-hidden="true">
          <circle cx="32" cy="32" r="25" fill="#26765b" stroke="#173b30" strokeWidth="2.5" />
          <path d="M32 32 L32 7 A25 25 0 0 1 57 32 Z" fill="#f2f5f3" />
          <line x1="32" y1="7" x2="32" y2="57" stroke="#173b30" strokeWidth="2" />
          <line x1="7" y1="32" x2="57" y2="32" stroke="#173b30" strokeWidth="2" />
        </svg>
      );
    case "living":
      return <span className="games-visual-emoji" aria-hidden="true">🪴</span>;
    case "nonliving":
      return <span className="games-visual-emoji" aria-hidden="true">🪨</span>;
    case "root":
      return <span className="games-visual-emoji" aria-hidden="true">🌱</span>;
    case "leaf":
      return <span className="games-visual-emoji" aria-hidden="true">🍃</span>;
    case "flower":
      return <span className="games-visual-emoji" aria-hidden="true">🌺</span>;
    case "stem":
      return <span className="games-visual-emoji" aria-hidden="true">🎋</span>;
    case "evaporation":
      return <span className="games-visual-emoji" aria-hidden="true">♨️</span>;
    case "condensation":
      return <span className="games-visual-emoji" aria-hidden="true">☁️</span>;
    case "precipitation":
      return <span className="games-visual-emoji" aria-hidden="true">🌧️</span>;
    case "collection":
      return <span className="games-visual-emoji" aria-hidden="true">🏞️</span>;
    default:
      return null;
  }
}
