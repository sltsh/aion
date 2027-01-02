/* SLT brand motion. Generated copy: change the source, not this file. */

type Change = () => unknown;

/** Join in a button: two slabs move while `task` runs and become a tick when it succeeds. Gives back what the task gives back.
 * `running` and `done` are for screen readers, and stand in the button only with reduced motion. */
export function work<T>(button: HTMLElement, task: () => T | Promise<T>, labels?: { running?: string; done?: string }): Promise<T>;
/** Roll: call it when the new number is in the element, with the text that was there before. */
export function roll(element: HTMLElement, before: string): Promise<void>;
/** Slice: `remove` takes the row out of the page. It may give back a promise, and the row stays until that is done. */
export function slice(row: HTMLElement, remove: Change): Promise<void>;
/** Rewrite: `change` puts the new words in. */
export function rewrite(elements: Iterable<HTMLElement>, change: Change): Promise<void>;
/** Fold: `change` puts the new page in. */
export function fold(change: Change): Promise<void>;
/** Coupling: `way` is 1 for the next page and -1 for the one before. */
export function couple(view: HTMLElement, change: Change, way?: 1 | -1): Promise<void>;
/** Carry: `key` is the value of data-carry on the words that travel, in the list and on the page. Every row of the list has data-carry-row.
 * What fades in around them is the element with data-carry-view, or else the main element. */
export function carry(key: string, change: Change): Promise<void>;
/** The HTML of a large word for slt-grow. */
export function letters(text: string): string;
/** A first visit of your own. Gives back whether it ran. */
export function firstVisit(play: (signal: AbortSignal) => unknown, options?: { name?: string }): Promise<boolean>;
