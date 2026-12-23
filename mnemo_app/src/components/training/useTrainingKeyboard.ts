import { useIsFocused } from "expo-router";
import { useEffect, useRef, type ComponentRef, type RefObject } from "react";
import { Platform, type View } from "react-native";

import { trainingKey } from "../../services/training/trainingKeyboard";

type Focusable = { focus: () => void };
type KeyboardActions = {
  active: boolean;
  modal: boolean;
  mode: "choice" | "direct" | "code" | "other";
  focusKey: string;
  focusTarget: RefObject<Focusable | null>;
  options?: RefObject<(ComponentRef<typeof View> | null)[]>;
  primaryAction?: () => void;
  submit?: (option?: number) => void;
  exit: () => void;
  dismiss: () => void;
};

export function useTrainingKeyboard(actions: KeyboardActions) {
  const focused = useIsFocused();
  const current = useRef(actions);
  current.current = actions;
  const { active, modal, focusKey, focusTarget } = actions;
  useEffect(() => {
    if (!active || !focused || modal) return;
    const frame = requestAnimationFrame(() => focusTarget.current?.focus());
    return () => cancelAnimationFrame(frame);
  }, [active, focused, modal, focusKey, focusTarget]);

  useEffect(() => {
    if (!active || !focused || Platform.OS !== "web") return;
    const keydown = (event: KeyboardEvent) => {
      if (event.isComposing || event.keyCode === 229) return;
      const state = current.current;
      const options = state.options?.current;
      const target = event.target;
      const inInput = target instanceof HTMLElement && (target.isContentEditable || target.matches("input,textarea,select"));
      const option = options?.findIndex(node => (node as unknown) === target) ?? -1;
      if (state.primaryAction && !state.modal && event.key === "Enter" && !event.ctrlKey && !event.metaKey &&
          !event.altKey && !event.shiftKey && target === document.body) {
        event.preventDefault();
        event.stopImmediatePropagation();
        if (!event.repeat) state.primaryAction();
        return;
      }
      const command = trainingKey(event, state.mode, option, inInput, state.modal);
      // A held Enter must also be stopped if focus moved to another button.
      if (command === undefined && !(event.key === "Enter" && event.repeat && !state.modal && !inInput)) return;
      event.preventDefault();
      event.stopImmediatePropagation();
      if (command === "exit") state.exit();
      else if (command === "dismiss") state.dismiss();
      else if (command === "submit") state.submit?.();
      else if (typeof command === "number") {
        if (command >= 4) options?.[command - 4]?.focus();
        else state.submit?.(command);
      }
    };
    window.addEventListener("keydown", keydown, true);
    return () => window.removeEventListener("keydown", keydown, true);
  }, [active, focused]);
}
