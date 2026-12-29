"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useId,
  useRef,
  useState,
  type ReactNode,
} from "react";

declare global {
  interface Window {
    ariaNotify?: (message: string) => void;
  }
}

const ToastContext = createContext<((message: string) => void) | null>(null);

export function useToast(): (message: string) => void {
  const showToast = useContext(ToastContext);
  if (showToast === null) {
    throw new Error("useToast must be used inside ToastProvider.");
  }
  return showToast;
}

const TOAST_TIMEOUT_MS = 5000;

type ToastMessage = {
  id: number;
  text: string;
};

// A manual popover stays in the top layer without light-dismiss; the explicit
// close button is the way out, and the hidden live region is the fallback for
// browsers without ariaNotify.
export function ToastProvider({ children }: { children: ReactNode }) {
  const [toast, setToast] = useState<ToastMessage | null>(null);
  const sequence = useRef(0);
  const popover = useRef<HTMLDivElement>(null);
  const closeAttempt = useRef(0);
  const closing = useRef(false);
  const popoverId = useId();

  const dismiss = useCallback(() => {
    const node = popover.current;
    if (node === null) {
      setToast(null);
      return;
    }
    if (closing.current) return;
    closing.current = true;

    const attempt = closeAttempt.current + 1;
    closeAttempt.current = attempt;
    node.setAttribute("data-closing", "");

    const finish = () => {
      if (closeAttempt.current !== attempt) return;
      closing.current = false;
      if (
        typeof node.hidePopover === "function" &&
        node.matches(":popover-open")
      ) {
        node.hidePopover();
      }
      node.removeAttribute("data-closing");
      setToast(null);
    };

    const animations = node.getAnimations({ subtree: true });
    if (animations.length === 0) {
      finish();
      return;
    }

    void Promise.race([
      Promise.allSettled(animations.map((animation) => animation.finished)),
      new Promise((resolve) => {
        window.setTimeout(resolve, 500);
      }),
    ]).then(finish);
  }, []);

  const showToast = useCallback((text: string) => {
    closeAttempt.current += 1;
    closing.current = false;
    sequence.current += 1;
    setToast({ id: sequence.current, text });
  }, []);

  useEffect(() => {
    if (toast === null) return;

    const node = popover.current;
    if (node !== null) {
      node.removeAttribute("data-closing");
      if (
        typeof node.showPopover === "function" &&
        !node.matches(":popover-open")
      ) {
        node.showPopover();
      }
    }

    if (typeof window.ariaNotify === "function") {
      window.ariaNotify(toast.text);
    }

    const timer = window.setTimeout(() => {
      // Keep the toast open while keyboard focus is on its close button.
      if (node?.contains(document.activeElement) !== true) {
        dismiss();
      }
    }, TOAST_TIMEOUT_MS);

    return () => window.clearTimeout(timer);
  }, [dismiss, toast]);

  return (
    <ToastContext.Provider value={showToast}>
      {children}
      <div aria-atomic="true" aria-live="polite" className="sr-only">
        {toast?.text ?? ""}
      </div>
      {toast === null ? null : (
        <div
          className="toast-popover bg-accent-strong border-accent-strong text-canvas fixed z-50 m-0 w-[calc(100vw_-_2rem)] max-w-sm rounded-lg border px-4 py-3 text-sm shadow-xl [inset:auto_1rem_1rem_auto]"
          id={popoverId}
          popover="manual"
          ref={popover}
        >
          <div className="flex items-start justify-between gap-4">
            <p className="text-pretty">{toast.text}</p>
            <button
              className="text-canvas/85 hover:text-canvas shrink-0 text-xs underline underline-offset-4"
              onClick={dismiss}
              type="button"
            >
              Cerrar
            </button>
          </div>
        </div>
      )}
    </ToastContext.Provider>
  );
}
