type KeyboardMode = "choice" | "direct" | "code" | "other";

export function trainingKey(event: Pick<KeyboardEvent, "key" | "repeat" | "isComposing" | "keyCode" | "ctrlKey" | "metaKey" | "altKey" | "shiftKey">,
  mode: KeyboardMode, option: number, inInput: boolean, modal: boolean,
): "exit" | "dismiss" | "submit" | "ignore" | number | undefined {
  if (event.isComposing || event.keyCode === 229) return;
  if (event.key === "Escape") return event.repeat ? "ignore" : modal ? "dismiss" : "exit";
  if (event.key === "Enter" && event.repeat && modal) return "ignore";
  if (modal || event.altKey) return;
  if (inInput && (mode === "direct" || mode === "code") && event.key === "Enter") {
    const submits = mode === "code" ? event.ctrlKey || event.metaKey : !event.ctrlKey && !event.metaKey && !event.shiftKey;
    if (submits) return event.repeat ? "ignore" : "submit";
  }
  if (mode !== "choice" || option < 0 || inInput || event.ctrlKey || event.metaKey) return;
  if (/^[abcd]$/i.test(event.key)) return event.repeat ? "ignore" : event.key.toLowerCase().charCodeAt(0) - 97;
  if (event.key === "Enter") return event.repeat ? "ignore" : option;
  if (event.key === "ArrowDown" || event.key === "ArrowRight") return (option + 1) % 4 + 4;
  if (event.key === "ArrowUp" || event.key === "ArrowLeft") return (option + 3) % 4 + 4;
}
