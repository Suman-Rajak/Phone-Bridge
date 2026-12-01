import { flushSync } from "react-dom";

type ViewTransition = {
  ready: Promise<void>;
  finished: Promise<void>;
  updateCallbackDone: Promise<void>;
};
type TransitionDocument = Document & {
  startViewTransition?: (update: () => void) => ViewTransition;
};

/**
 * Apply a state update inside a View Transition where the browser supports it,
 * so named elements (the pairing card, the active tool pill) glide to their new
 * place. Hidden tabs and reduced motion update at once.
 */
export function withViewTransition(update: () => void) {
  const start = (document as TransitionDocument).startViewTransition;
  const still =
    typeof matchMedia === "function" &&
    matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (typeof start !== "function" || still || document.hidden) {
    update();
    return;
  }
  // The transition runs the update at its next rendering opportunity, which a
  // background or occluded tab may not get soon; never hold the state back.
  let done = false;
  const run = () => {
    if (done) return;
    done = true;
    flushSync(update);
  };
  const transition = start.call(document, run);
  // A newer transition skips this one; that is expected, not an error.
  const ignore = () => undefined;
  transition.ready.catch(ignore);
  transition.finished.catch(ignore);
  transition.updateCallbackDone.catch(ignore);
  setTimeout(run, 250);
}
