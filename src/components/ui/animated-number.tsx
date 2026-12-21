import * as React from "react";

/**
 * A figure whose digits roll when it changes after it was drawn: 1,284 becomes 1,317 and the 8, the
 * 2 and the 4 turn. It is the visual of a count (a `StatTile` or `NumberTile` value, a `CountBadge`, the count on a
 * filter pill, a tab or a board lane), not a widget of its own.
 *
 * Each digit is a cell one line high with a strip of 0 to 9 in it, and the strip is moved by a CSS
 * transition on `translate` (the rules are in `motion.css`): no timer,
 * no animation frame, no state. That is what makes the rest hold.
 *
 * - **It never moves on first paint.** A digit is drawn with its strip already at its figure; only a
 *   figure that changes while it is on the page transitions (the browser retargets from where the
 *   strip is, so a second change in the middle of a roll never jumps). A figure that is not drawn
 *   yet (a dash while loading) and then is has no digits to roll from: it simply appears.
 * - **The text is the value, and it is where the figure is.** The exact figure is real text in the
 *   line, so a person can point at it, select it and copy it, a test reads it, a screen reader says
 *   it once, and the accessible name of a button or link that holds it is the same as before. Its
 *   ink is clear and the rolling digits are drawn under it. Those are `aria-hidden` and made of
 *   generated content, so they add no text to the page, nothing to a selection and no live region.
 * - **Digits roll only when nothing but digits changed.** A figure that gains or loses a digit (99 to
 *   100, 9 to 10) or any other character (99 to `99+`, another unit) is drawn anew, at once, as plain
 *   text is. A digit that arrived while the others were still rolling would show a number that is
 *   neither the old one nor the new one: 199 on the way from 99 to 100.
 * - **The roll** is 200 ms (`--motion-base`) on the snap easing. The three digits at the right wait one
 *   more step (`--motion-stagger`, 20 ms) each, so counted from the right a digit starts after 0, 20,
 *   40 or 60 ms and none later: the whole of it is 260 ms at most. Under reduced motion the durations
 *   are 1 ms and the step is 0.
 * - **A count is drawn in tabular figures**, as the counts of a badge, a tab and a tile always were: a
 *   count in a filter pill, which was drawn in proportional ones, is now a little wider (a "1" is as
 *   wide as a "0") and keeps its width when 10 becomes 11, so the pill does not move while it rolls.
 * - **A line breaks where it would break the plain text**, at an ordinary space and never inside a
 *   word with a digit, so "128 of 340" wraps in a narrow tile. A no-break space holds. The real text
 *   sets the lines; the digits of a word are drawn where that word is.
 * - **Everything that is not a digit stays still**: a separator, `kr`, `%`, a sign, a dash. A value
 *   with no digit, or a long one (over 16 characters: a sentence with a number in it), is returned as
 *   the plain text it is and gets none of this.
 *
 * Digits are the ASCII 0 to 9: a number a locale writes in other digits is plain text.
 */
export interface AnimatedNumberProps {
  /** The figure the page already formats: a number, or a string such as "1,284", "35 %" or "12 d". */
  value: string | number;
}

/** Longer than this is text with a number in it, not a figure. */
const LONGEST = 16;
/** How many digits from the right wait for the one before them. */
const STAGGERED = 3;

/** Custom properties set inline: React's `CSSProperties` does not know them. */
type RollVars = React.CSSProperties & Record<`--${string}`, number>;

/** The figure with every digit written as a 0: two figures of one shape differ in their digits only. */
const shapeOf = (text: string) => text.replace(/[0-9]/g, "0");

/**
 * The figure, word by word, left to right. A word with a digit in it is a box that a line never breaks:
 * the digits drawn for it, and over them the word itself, as text. What has no digit, the ordinary
 * spaces included, is the text it is. Figures of one shape have the same pieces in the same order, so
 * the place of a piece is its identity.
 */
function piecesOf(text: string): React.ReactNode[] {
  // The digits to the right of the one being drawn: the stagger counts from the right.
  let after = text.replace(/[^0-9]/g, "").length;
  return text.split(/( +)/).map((word, at) => {
    if (!/[0-9]/.test(word)) return word;
    return (
      <span key={at} className="number-roll-word">
        <span className="number-roll-ink" aria-hidden="true">
          {(word.match(/[0-9]|[^0-9]+/g) ?? []).map((part, place) => {
            if (!/^[0-9]/.test(part)) {
              return <span key={place} className="number-roll-text" data-text={part} />;
            }
            after -= 1;
            const vars: RollVars = { "--n": Number(part), "--i": Math.min(after, STAGGERED) };
            return (
              <span key={place} className="number-roll-digit">
                <span className="number-roll-strip" style={vars} />
              </span>
            );
          })}
        </span>
        {/* After the drawing, so it is painted over it: a selection or a find shows on top. */}
        <span className="number-roll-value">{word}</span>
      </span>
    );
  });
}

/**
 * A figure in the room of the most it can be: a count that a search or a filter narrows keeps the
 * width of the full one (tabular figures: by its number of digits), so nothing beside it moves. The
 * room is generated content, so it adds no text for a reader, a selection or a test. With no `room`
 * the figure stands as it is. A `wideRoom` is the room from 640px (`sm`) up, where `room` is the room
 * below it: a count that must not make a phone's row scroll can still keep more room where there is some.
 */
export function FigureRoom({
  room,
  wideRoom,
  children,
}: {
  room: string | number | undefined;
  wideRoom?: string | number | undefined;
  children: React.ReactNode;
}) {
  if (room === undefined) return <>{children}</>;
  const held = "invisible col-start-1 row-start-1 number-roll-text";
  return (
    <span className="inline-grid justify-items-center tabular-nums">
      <span
        aria-hidden="true"
        className={wideRoom === undefined ? held : `${held} sm:hidden`}
        data-text={room}
      />
      {wideRoom === undefined ? null : (
        <span aria-hidden="true" className={`${held} max-sm:hidden`} data-text={wideRoom} />
      )}
      <span className="col-start-1 row-start-1">{children}</span>
    </span>
  );
}

/** A count whose digits roll to the new figure; see the comment above for what holds. */
export function AnimatedNumber({ value }: AnimatedNumberProps) {
  const text = String(value);
  if (text.length > LONGEST || !/[0-9]/.test(text)) return <>{text}</>;
  // One element, as the text it replaces: a parent's child selectors see one child.
  return (
    <span className="number-roll">
      {/* Keyed by the shape: a new shape is new elements, with nothing to roll from. */}
      <React.Fragment key={shapeOf(text)}>{piecesOf(text)}</React.Fragment>
    </span>
  );
}
