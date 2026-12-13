"use client";

import { useState } from "react";
import type { SupportedLanguage } from "@/lib/language";
import { pickText } from "@/data/learningGames/catalog";
import type {
  GameActivity,
  MissingLetterActivity,
  NumberOrderActivity,
  PairMatchActivity,
  QuizCardActivity,
  VisualSelectActivity,
} from "@/types/learningGames";
import { GameArtwork, VisualChoiceIcon } from "./GameArtwork";

export type ActivityAnswerState = {
  selectedOptionId: string | null;
  orderedIds: string[];
  matchedPairs: Record<string, string>; // leftId -> rightId
  slotValues: (string | null)[];
  selectedVisualId: string | null;
};

export function createInitialAnswerState(
  activity: GameActivity
): ActivityAnswerState {
  return {
    selectedOptionId: null,
    orderedIds:
      activity.interactionType === "number-order"
        ? activity.items.map((item) => item.id)
        : [],
    matchedPairs: {},
    slotValues:
      activity.interactionType === "missing-letter"
        ? [...activity.templateSlots]
        : [],
    selectedVisualId: null,
  };
}

export function isAnswerReady(
  activity: GameActivity,
  state: ActivityAnswerState
): boolean {
  switch (activity.interactionType) {
    case "quiz-card":
      return state.selectedOptionId !== null;
    case "number-order":
      return state.orderedIds.length === activity.items.length;
    case "pair-match":
      return (
        Object.keys(state.matchedPairs).length === activity.pairs.length
      );
    case "missing-letter":
      return state.slotValues.every(
        (val) => typeof val === "string" && val.trim().length > 0
      );
    case "visual-select":
      return state.selectedVisualId !== null;
  }
}

export function evaluateActivityAnswer(
  activity: GameActivity,
  state: ActivityAnswerState
): boolean {
  switch (activity.interactionType) {
    case "quiz-card":
      return state.selectedOptionId === activity.correctOptionId;
    case "number-order":
      return (
        state.orderedIds.length === activity.correctOrderIds.length &&
        state.orderedIds.every(
          (id, idx) => id === activity.correctOrderIds[idx]
        )
      );
    case "pair-match":
      return activity.pairs.every(
        (pair) => state.matchedPairs[pair.id] === pair.id
      );
    case "missing-letter":
      return activity.expectedSlots.every(
        (expected, idx) => state.slotValues[idx] === expected
      );
    case "visual-select":
      return state.selectedVisualId === activity.correctChoiceId;
  }
}

type RendererProps = {
  activity: GameActivity;
  answerState: ActivityAnswerState;
  onChange: (next: ActivityAnswerState) => void;
  language: SupportedLanguage;
  disabled: boolean;
};

export function ActivityRenderer({
  activity,
  answerState,
  onChange,
  language,
  disabled,
}: RendererProps) {
  return (
    <div className="games-activity-body">
      {activity.artwork && (
        <GameArtwork
          kind={activity.artwork}
          count={activity.artworkCount}
        />
      )}

      {activity.interactionType === "quiz-card" && (
        <QuizCardRenderer
          activity={activity}
          answerState={answerState}
          onChange={onChange}
          language={language}
          disabled={disabled}
        />
      )}

      {activity.interactionType === "number-order" && (
        <NumberOrderRenderer
          activity={activity}
          answerState={answerState}
          onChange={onChange}
          language={language}
          disabled={disabled}
        />
      )}

      {activity.interactionType === "pair-match" && (
        <PairMatchRenderer
          activity={activity}
          answerState={answerState}
          onChange={onChange}
          language={language}
          disabled={disabled}
        />
      )}

      {activity.interactionType === "missing-letter" && (
        <MissingLetterRenderer
          activity={activity}
          answerState={answerState}
          onChange={onChange}
          language={language}
          disabled={disabled}
        />
      )}

      {activity.interactionType === "visual-select" && (
        <VisualSelectRenderer
          activity={activity}
          answerState={answerState}
          onChange={onChange}
          language={language}
          disabled={disabled}
        />
      )}
    </div>
  );
}

function QuizCardRenderer({
  activity,
  answerState,
  onChange,
  language,
  disabled,
}: {
  activity: QuizCardActivity;
  answerState: ActivityAnswerState;
  onChange: (next: ActivityAnswerState) => void;
  language: SupportedLanguage;
  disabled: boolean;
}) {
  return (
    <div
      className={`games-options-grid ${
        activity.format === "true-false" ? "two-col" : ""
      }`}
      role="radiogroup"
      aria-label={pickText(activity.prompt, language)}
    >
      {activity.options.map((opt, idx) => {
        const selected = answerState.selectedOptionId === opt.id;
        return (
          <button
            key={opt.id}
            type="button"
            role="radio"
            aria-checked={selected}
            disabled={disabled}
            className={`games-option-btn ${selected ? "selected" : ""}`}
            onClick={() =>
              onChange({ ...answerState, selectedOptionId: opt.id })
            }
          >
            <span className="games-option-badge">
              {String.fromCharCode(65 + idx)}
            </span>
            <span className="games-option-text">
              {opt.emoji ? `${opt.emoji} ` : ""}
              {pickText(opt.label, language)}
            </span>
          </button>
        );
      })}
    </div>
  );
}

function NumberOrderRenderer({
  activity,
  answerState,
  onChange,
  language,
  disabled,
}: {
  activity: NumberOrderActivity;
  answerState: ActivityAnswerState;
  onChange: (next: ActivityAnswerState) => void;
  language: SupportedLanguage;
  disabled: boolean;
}) {
  const [draggedIndex, setDraggedIndex] = useState<number | null>(null);
  const itemMap = new Map(activity.items.map((item) => [item.id, item]));

  const moveItem = (fromIndex: number, toIndex: number) => {
    if (
      disabled ||
      toIndex < 0 ||
      toIndex >= answerState.orderedIds.length ||
      fromIndex === toIndex
    ) {
      return;
    }
    const nextOrder = [...answerState.orderedIds];
    const [moved] = nextOrder.splice(fromIndex, 1);
    nextOrder.splice(toIndex, 0, moved);
    onChange({ ...answerState, orderedIds: nextOrder });
  };

  return (
    <div>
      <p className="games-interaction-tip">
        {language === "Kannada"
          ? "ಕಾರ್ಡ್‌ಗಳನ್ನು ಎಳೆದು ಬಿಡಿ ಅಥವಾ ◀ ▶ ಬಟನ್‌ಗಳನ್ನು ಒತ್ತಿ ಕ್ರಮವನ್ನು ಬದಲಾಯಿಸಿ."
          : "Drag tiles or tap ◀ / ▶ buttons to place them in the right order."}
      </p>

      <div className="games-order-list">
        {answerState.orderedIds.map((id, idx) => {
          const item = itemMap.get(id);
          if (!item) return null;
          return (
            <div
              key={id}
              draggable={!disabled}
              onDragStart={() => setDraggedIndex(idx)}
              onDragOver={(e) => {
                e.preventDefault();
              }}
              onDrop={() => {
                if (draggedIndex !== null) {
                  moveItem(draggedIndex, idx);
                }
                setDraggedIndex(null);
              }}
              onDragEnd={() => setDraggedIndex(null)}
              className={`games-order-card ${
                draggedIndex === idx ? "dragging" : ""
              }`}
            >
              <span className="games-order-step">{idx + 1}</span>
              <strong className="games-order-label">
                {pickText(item.label, language)}
              </strong>
              <div className="games-order-controls">
                <button
                  type="button"
                  disabled={disabled || idx === 0}
                  aria-label={
                    language === "Kannada"
                      ? "ಎಡಕ್ಕೆ ಸರಿಸಿ"
                      : "Move earlier"
                  }
                  onClick={() => moveItem(idx, idx - 1)}
                >
                  ◀
                </button>
                <button
                  type="button"
                  disabled={
                    disabled || idx === answerState.orderedIds.length - 1
                  }
                  aria-label={
                    language === "Kannada"
                      ? "ಬಲಕ್ಕೆ ಸರಿಸಿ"
                      : "Move later"
                  }
                  onClick={() => moveItem(idx, idx + 1)}
                >
                  ▶
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function PairMatchRenderer({
  activity,
  answerState,
  onChange,
  language,
  disabled,
}: {
  activity: PairMatchActivity;
  answerState: ActivityAnswerState;
  onChange: (next: ActivityAnswerState) => void;
  language: SupportedLanguage;
  disabled: boolean;
}) {
  const [activeLeftId, setActiveLeftId] = useState<string | null>(null);
  const [draggedLeftId, setDraggedLeftId] = useState<string | null>(null);

  // Deterministic shuffled right column order so pairs are never aligned trivially
  const rightItems = (() => {
    const list = [...activity.pairs];
    if (list.length >= 3) {
      return [list[1], list[2], list[0], ...list.slice(3)];
    }
    if (list.length === 2) {
      return [list[1], list[0]];
    }
    return list;
  })();

  const assignPair = (leftId: string, rightId: string) => {
    if (disabled) return;
    const nextPairs = { ...answerState.matchedPairs };
    // Ensure 1-to-1 matching by removing any previous left item pointing to rightId
    for (const [k, v] of Object.entries(nextPairs)) {
      if (v === rightId) {
        delete nextPairs[k];
      }
    }
    nextPairs[leftId] = rightId;
    onChange({ ...answerState, matchedPairs: nextPairs });
    setActiveLeftId(null);
  };

  const getPairNumberForLeft = (leftId: string): number | null => {
    const idx = activity.pairs.findIndex((p) => p.id === leftId);
    return answerState.matchedPairs[leftId] ? idx + 1 : null;
  };

  const getPairNumberForRight = (rightId: string): number | null => {
    const entry = Object.entries(answerState.matchedPairs).find(
      ([, v]) => v === rightId
    );
    if (!entry) return null;
    const idx = activity.pairs.findIndex((p) => p.id === entry[0]);
    return idx >= 0 ? idx + 1 : null;
  };

  return (
    <div>
      <p className="games-interaction-tip">
        {language === "Kannada"
          ? "ಮೊದಲು ಎಡಭಾಗದ ಕಾರ್ಡ್ ಒತ್ತಿ (ಅಥವಾ ಎಳೆಯಿರಿ), ನಂತರ ಬಲಭಾಗದ ಹೊಂದಾಣಿಕೆ ಕಾರ್ಡ್ ಒತ್ತಿ."
          : "Tap (or drag) a card on the left, then tap its matching partner on the right."}
      </p>

      <div className="games-match-board">
        <div className="games-match-col">
          {activity.pairs.map((pair) => {
            const isSelected = activeLeftId === pair.id;
            const pairNum = getPairNumberForLeft(pair.id);
            return (
              <button
                key={pair.id}
                type="button"
                disabled={disabled}
                draggable={!disabled}
                onDragStart={() => setDraggedLeftId(pair.id)}
                onDragEnd={() => setDraggedLeftId(null)}
                onClick={() =>
                  setActiveLeftId((cur) => (cur === pair.id ? null : pair.id))
                }
                className={`games-match-card ${isSelected ? "active" : ""} ${
                  pairNum ? "paired" : ""
                }`}
              >
                <span className="games-match-content">
                  {pair.leftEmoji ? `${pair.leftEmoji} ` : ""}
                  {pickText(pair.left, language)}
                </span>
                {pairNum !== null && (
                  <span className="games-pair-pill">{pairNum}</span>
                )}
              </button>
            );
          })}
        </div>

        <div className="games-match-col">
          {rightItems.map((pair) => {
            const pairNum = getPairNumberForRight(pair.id);
            return (
              <button
                key={pair.id}
                type="button"
                disabled={disabled}
                onDragOver={(e) => e.preventDefault()}
                onDrop={() => {
                  if (draggedLeftId) {
                    assignPair(draggedLeftId, pair.id);
                    setDraggedLeftId(null);
                  }
                }}
                onClick={() => {
                  if (activeLeftId) {
                    assignPair(activeLeftId, pair.id);
                  } else if (pairNum !== null) {
                    // Unpair if tapped without active left selection
                    const nextPairs = { ...answerState.matchedPairs };
                    for (const [k, v] of Object.entries(nextPairs)) {
                      if (v === pair.id) delete nextPairs[k];
                    }
                    onChange({ ...answerState, matchedPairs: nextPairs });
                  }
                }}
                className={`games-match-card right ${
                  pairNum ? "paired" : ""
                } ${activeLeftId ? "awaiting" : ""}`}
              >
                <span className="games-match-content">
                  {pair.rightEmoji ? `${pair.rightEmoji} ` : ""}
                  {pickText(pair.right, language)}
                </span>
                {pairNum !== null && (
                  <span className="games-pair-pill">{pairNum}</span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {Object.keys(answerState.matchedPairs).length > 0 && !disabled && (
        <button
          type="button"
          className="games-clear-link"
          onClick={() => onChange({ ...answerState, matchedPairs: {} })}
        >
          ↺ {language === "Kannada" ? "ಜೋಡಿಗಳನ್ನು ಮರುಹೊಂದಿಸಿ" : "Reset matches"}
        </button>
      )}
    </div>
  );
}

function MissingLetterRenderer({
  activity,
  answerState,
  onChange,
  language,
  disabled,
}: {
  activity: MissingLetterActivity;
  answerState: ActivityAnswerState;
  onChange: (next: ActivityAnswerState) => void;
  language: SupportedLanguage;
  disabled: boolean;
}) {
  const [draggedTile, setDraggedTile] = useState<string | null>(null);

  // Compute remaining available pool occurrences based on placed editable slots
  const placedCountMap = new Map<string, number>();
  answerState.slotValues.forEach((val, idx) => {
    if (activity.templateSlots[idx] === null && val !== null) {
      placedCountMap.set(val, (placedCountMap.get(val) || 0) + 1);
    }
  });

  const usedPoolIndices = new Set<number>();
  placedCountMap.forEach((neededCount, token) => {
    let remaining = neededCount;
    activity.tilePool.forEach((poolToken, idx) => {
      if (remaining > 0 && poolToken === token && !usedPoolIndices.has(idx)) {
        usedPoolIndices.add(idx);
        remaining -= 1;
      }
    });
  });

  const placeInFirstEmptySlot = (tile: string) => {
    if (disabled) return;
    const emptyIdx = answerState.slotValues.findIndex(
      (val, idx) => activity.templateSlots[idx] === null && val === null
    );
    if (emptyIdx === -1) return;
    const nextSlots = [...answerState.slotValues];
    nextSlots[emptyIdx] = tile;
    onChange({ ...answerState, slotValues: nextSlots });
  };

  const placeInSlot = (slotIdx: number, tile: string) => {
    if (disabled || activity.templateSlots[slotIdx] !== null) return;
    const nextSlots = [...answerState.slotValues];
    nextSlots[slotIdx] = tile;
    onChange({ ...answerState, slotValues: nextSlots });
  };

  const clearSlot = (slotIdx: number) => {
    if (disabled || activity.templateSlots[slotIdx] !== null) return;
    const nextSlots = [...answerState.slotValues];
    nextSlots[slotIdx] = null;
    onChange({ ...answerState, slotValues: nextSlots });
  };

  return (
    <div>
      {activity.meaningHint && (
        <p className="games-meaning-pill">
          💡 {pickText(activity.meaningHint, language)}
        </p>
      )}

      <p className="games-interaction-tip">
        {language === "Kannada"
          ? "ಕೆಳಗಿನ ಅಕ್ಷರ/ಪದ ಕಾರ್ಡ್‌ಗಳನ್ನು ಒತ್ತಿ (ಅಥವಾ ಎಳೆದು) ಖಾಲಿ ಜಾಗಗಳನ್ನು ತುಂಬಿ. ತೆಗೆಯಲು ತುಂಬಿದ ಜಾಗವನ್ನು ಒತ್ತಿ."
          : "Tap (or drag) tiles below to fill the blank slots. Tap a filled slot to remove it."}
      </p>

      <div
        className={`games-slots-row ${
          activity.mode === "sentence-builder" ? "sentence" : ""
        }`}
      >
        {answerState.slotValues.map((val, idx) => {
          const isFixed = activity.templateSlots[idx] !== null;
          return (
            <button
              key={idx}
              type="button"
              disabled={disabled || isFixed || val === null}
              onDragOver={(e) => {
                if (!isFixed) e.preventDefault();
              }}
              onDrop={() => {
                if (!isFixed && draggedTile) {
                  placeInSlot(idx, draggedTile);
                  setDraggedTile(null);
                }
              }}
              onClick={() => clearSlot(idx)}
              className={`games-slot-box ${isFixed ? "fixed" : ""} ${
                val ? "filled" : "empty"
              }`}
              aria-label={
                isFixed
                  ? val || ""
                  : val
                    ? `${val} (${language === "Kannada" ? "ತೆಗೆಯಲು ಒತ್ತಿ" : "tap to remove"})`
                    : language === "Kannada"
                      ? `ಖಾಲಿ ಸ್ಥಾನ ${idx + 1}`
                      : `Blank slot ${idx + 1}`
              }
            >
              {val ?? "_"}
            </button>
          );
        })}
      </div>

      <div className="games-tile-pool">
        {activity.tilePool.map((tile, idx) => {
          const isUsed = usedPoolIndices.has(idx);
          return (
            <button
              key={`${tile}-${idx}`}
              type="button"
              disabled={disabled || isUsed}
              draggable={!disabled && !isUsed}
              onDragStart={() => setDraggedTile(tile)}
              onDragEnd={() => setDraggedTile(null)}
              onClick={() => placeInFirstEmptySlot(tile)}
              className={`games-tile-btn ${isUsed ? "used" : ""}`}
            >
              {tile}
            </button>
          );
        })}
      </div>
    </div>
  );
}

function VisualSelectRenderer({
  activity,
  answerState,
  onChange,
  language,
  disabled,
}: {
  activity: VisualSelectActivity;
  answerState: ActivityAnswerState;
  onChange: (next: ActivityAnswerState) => void;
  language: SupportedLanguage;
  disabled: boolean;
}) {
  return (
    <div
      className="games-visual-grid"
      role="radiogroup"
      aria-label={pickText(activity.prompt, language)}
    >
      {activity.choices.map((choice) => {
        const selected = answerState.selectedVisualId === choice.id;
        return (
          <button
            key={choice.id}
            type="button"
            role="radio"
            aria-checked={selected}
            disabled={disabled}
            onClick={() =>
              onChange({ ...answerState, selectedVisualId: choice.id })
            }
            className={`games-visual-card ${selected ? "selected" : ""}`}
          >
            <div className="games-visual-icon-wrap">
              <VisualChoiceIcon visualType={choice.visualType} />
            </div>
            <strong>{pickText(choice.label, language)}</strong>
          </button>
        );
      })}
    </div>
  );
}
