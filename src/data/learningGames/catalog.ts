import type {
  BilingualText,
  ClassLevel,
  GameBadgeDefinition,
  GameCategoryId,
  GameCategoryMeta,
} from "@/types/learningGames";
import type { SupportedLanguage } from "@/lib/language";

export const GAME_CATEGORIES: GameCategoryMeta[] = [
  {
    id: "math-adventure",
    icon: "🧮",
    accentBg: "#eaf4ee",
    accentColor: "#26765b",
    subject: "Mathematics",
    title: {
      en: "Math Adventure",
      kn: "ಗಣಿತ ಸಾಹಸ",
    },
    description: {
      en: "Count, add, order numbers, explore shapes, fractions and patterns.",
      kn: "ಎಣಿಕೆ, ಸಂಕಲನ, ಸಂಖ್ಯೆಗಳ ಕ್ರಮ, ಆಕಾರಗಳು, ಭಿನ್ನರಾಶಿ ಮತ್ತು ವಿನ್ಯಾಸಗಳನ್ನು ಕಲಿಯಿರಿ.",
    },
    instructions: {
      en: "Solve each math puzzle step by step. Use hints anytime if you get stuck!",
      kn: "ಪ್ರತಿ ಗಣಿತ ಒಗಟನ್ನು ಹಂತ ಹಂತವಾಗಿ ಬಿಡಿಸಿ. ಅಗತ್ಯವಿದ್ದಾಗ ಸುಳಿವು ಬಳಸಿ!",
    },
  },
  {
    id: "word-explorer",
    icon: "🔤",
    accentBg: "#fff4e5",
    accentColor: "#9c5718",
    subject: "English",
    title: {
      en: "Word Explorer",
      kn: "ಪದ ಅನ್ವೇಷಕ",
    },
    description: {
      en: "Match pictures and meanings, fill missing letters and build sentences.",
      kn: "ಚಿತ್ರಗಳು ಮತ್ತು ಅರ್ಥಗಳನ್ನು ಹೊಂದಿಸಿ, ಬಿಟ್ಟ ಅಕ್ಷರಗಳನ್ನು ತುಂಬಿ ಮತ್ತು ವಾಕ್ಯಗಳನ್ನು ರಚಿಸಿ.",
    },
    instructions: {
      en: "Match words with pictures or arrange letter tiles to build correct words.",
      kn: "ಚಿತ್ರಗಳೊಂದಿಗೆ ಪದಗಳನ್ನು ಹೊಂದಿಸಿ ಅಥವಾ ಸರಿಯಾದ ಪದಗಳನ್ನು ರಚಿಸಲು ಅಕ್ಷರಗಳನ್ನು ಜೋಡಿಸಿ.",
    },
  },
  {
    id: "kannada-akshara",
    icon: "ಕ",
    accentBg: "#f2ecfa",
    accentColor: "#5c3c92",
    subject: "Kannada",
    title: {
      en: "Kannada Akshara",
      kn: "ಕನ್ನಡ ಅಕ್ಷರ",
    },
    description: {
      en: "Practice Kannada vowels, consonants, word matching and akshara puzzles.",
      kn: "ಕನ್ನಡ ಸ್ವರಗಳು, ವ್ಯಂಜನಗಳು, ಪದ ಹೊಂದಾಣಿಕೆ ಮತ್ತು ಅಕ್ಷರ ಒಗಟುಗಳನ್ನು ಅಭ್ಯಾಸ ಮಾಡಿ.",
    },
    instructions: {
      en: "Explore Kannada letters and match them with pictures and simple words.",
      kn: "ಕನ್ನಡ ಅಕ್ಷರಗಳನ್ನು ಅನ್ವೇಷಿಸಿ ಮತ್ತು ಅವುಗಳನ್ನು ಚಿತ್ರಗಳು ಹಾಗೂ ಸರಳ ಪದಗಳೊಂದಿಗೆ ಹೊಂದಿಸಿ.",
    },
  },
  {
    id: "science-explorer",
    icon: "🌱",
    accentBg: "#e9f4fa",
    accentColor: "#1d5d7a",
    subject: "Science",
    title: {
      en: "Science Explorer",
      kn: "ವಿಜ್ಞಾನ ಅನ್ವೇಷಕ",
    },
    description: {
      en: "Discover animals, plants, human body, weather, water cycle and nature.",
      kn: "ಪ್ರಾಣಿಗಳು, ಸಸ್ಯಗಳು, ಮಾನವ ದೇಹ, ಹವಾಮಾನ, ಜಲಚಕ್ರ ಮತ್ತು ಪರಿಸರವನ್ನು ಅರಿಯಿರಿ.",
    },
    instructions: {
      en: "Observe the science cards carefully, match habitats or pick the right concept.",
      kn: "ವಿಜ್ಞಾನ ಕಾರ್ಡ್‌ಗಳನ್ನು ಗಮನಿಸಿ, ಆವಾಸಸ್ಥಾನಗಳನ್ನು ಹೊಂದಿಸಿ ಅಥವಾ ಸರಿಯಾದ ಉತ್ತರವನ್ನು ಆರಿಸಿ.",
    },
  },
  {
    id: "quick-quiz",
    icon: "⚡",
    accentBg: "#fff8df",
    accentColor: "#8a6210",
    subject: "Mathematics",
    title: {
      en: "Quick Quiz Challenge",
      kn: "ತ್ವರಿತ ರಸಪ್ರಶ್ನೆ ಸವಾಲು",
    },
    description: {
      en: "Fun MCQ, True/False and picture quizzes across your class subjects.",
      kn: "ನಿಮ್ಮ ತರಗತಿಯ ವಿಷಯಗಳ ಮೇಲೆ MCQ, ಸರಿ/ತಪ್ಪು ಮತ್ತು ಚಿತ್ರ ಆಧಾರಿತ ರಸಪ್ರಶ್ನೆಗಳು.",
    },
    instructions: {
      en: "Answer mixed subject questions! Play calmly or turn on the optional timer.",
      kn: "ವಿವಿಧ ವಿಷಯಗಳ ಪ್ರಶ್ನೆಗಳಿಗೆ ಉತ್ತರಿಸಿ! ನಿಧಾನವಾಗಿ ಆಡಿ ಅಥವಾ ಐಚ್ಛಿಕ ಟೈಮರ್ ಬಳಸಿ.",
    },
  },
];

export const GAME_BADGES: GameBadgeDefinition[] = [
  {
    id: "math-explorer",
    icon: "🧮",
    title: { en: "Math Explorer", kn: "ಗಣಿತ ಅನ್ವೇಷಕ" },
    description: {
      en: "Complete at least 1 Math Adventure activity set",
      kn: "ಕನಿಷ್ಠ 1 ಗಣಿತ ಸಾಹಸ ಚಟುವಟಿಕೆಯನ್ನು ಪೂರ್ಣಗೊಳಿಸಿ",
    },
  },
  {
    id: "word-master",
    icon: "📖",
    title: { en: "Word Master", kn: "ಪದ ಪಂಡಿತ" },
    description: {
      en: "Complete at least 1 Word Explorer activity set",
      kn: "ಕನಿಷ್ಠ 1 ಪದ ಅನ್ವೇಷಕ ಚಟುವಟಿಕೆಯನ್ನು ಪೂರ್ಣಗೊಳಿಸಿ",
    },
  },
  {
    id: "kannada-star",
    icon: "🌟",
    title: { en: "Kannada Star", kn: "ಕನ್ನಡ ತಾರೆ" },
    description: {
      en: "Complete at least 1 Kannada Akshara activity set",
      kn: "ಕನಿಷ್ಠ 1 ಕನ್ನಡ ಅಕ್ಷರ ಚಟುವಟಿಕೆಯನ್ನು ಪೂರ್ಣಗೊಳಿಸಿ",
    },
  },
  {
    id: "science-explorer",
    icon: "🔬",
    title: { en: "Science Explorer", kn: "ವಿಜ್ಞಾನ ಅನ್ವೇಷಕ" },
    description: {
      en: "Complete at least 1 Science Explorer activity set",
      kn: "ಕನಿಷ್ಠ 1 ವಿಜ್ಞಾನ ಅನ್ವೇಷಕ ಚಟುವಟಿಕೆಯನ್ನು ಪೂರ್ಣಗೊಳಿಸಿ",
    },
  },
  {
    id: "quiz-champion",
    icon: "🏅",
    title: { en: "Quiz Champion", kn: "ರಸಪ್ರಶ್ನೆ ಚಾಂಪಿಯನ್" },
    description: {
      en: "Score 80% or higher in Quick Quiz Challenge",
      kn: "ತ್ವರಿತ ರಸಪ್ರಶ್ನೆ ಸವಾಲಿನಲ್ಲಿ 80% ಅಥವಾ ಹೆಚ್ಚಿನ ಅಂಕ ಪಡೆಯಿರಿ",
    },
  },
  {
    id: "learning-champion",
    icon: "🏆",
    title: { en: "Learning Champion", kn: "ಕಲಿಕಾ ಚಾಂಪಿಯನ್" },
    description: {
      en: "Complete all 5 game categories or earn 200+ game points",
      kn: "ಎಲ್ಲಾ 5 ಕಲಿಕಾ ಆಟಗಳನ್ನು ಪೂರ್ಣಗೊಳಿಸಿ ಅಥವಾ 200+ ಅಂಕ ಗಳಿಸಿ",
    },
  },
];

export function getCategoryMeta(id: GameCategoryId): GameCategoryMeta {
  return (
    GAME_CATEGORIES.find((cat) => cat.id === id) ?? GAME_CATEGORIES[0]
  );
}

export function pickText(
  text: BilingualText,
  language: SupportedLanguage
): string {
  return language === "Kannada" ? text.kn : text.en;
}

export function getClassLabel(
  classLevel: ClassLevel,
  language: SupportedLanguage
): string {
  return language === "Kannada"
    ? `ತರಗತಿ ${classLevel}`
    : `Class ${classLevel}`;
}
