import {
  createContext,
  type PropsWithChildren,
  useCallback,
  useContext,
  useMemo,
  useState,
} from "react";

/** H2: Screen-space position of the point that opened a help card. */
export type HelpPointRect = {
  x: number;
  y: number;
  width: number;
  height: number;
};

type HelpContextValue = {
  isHelpMode: boolean;
  selectedHelpId: string | null;
  selectedPointRect: HelpPointRect | null;
  toggleHelp: () => void;
  closeHelp: () => void;
  selectHelp: (id: string | null, rect?: HelpPointRect | null) => void;
};

const HelpContext = createContext<HelpContextValue | null>(null);

export function HelpProvider({ children }: PropsWithChildren) {
  const [isHelpMode, setIsHelpMode] = useState(false);
  const [selectedHelpId, setSelectedHelpId] = useState<string | null>(null);
  const [selectedPointRect, setSelectedPointRect] = useState<HelpPointRect | null>(null);

  const selectHelp = useCallback((id: string | null, rect: HelpPointRect | null = null) => {
    setSelectedHelpId(id);
    setSelectedPointRect(id ? rect : null);
  }, []);

  const toggleHelp = useCallback(() => {
    setIsHelpMode((current) => !current);
    selectHelp(null);
  }, [selectHelp]);

  const closeHelp = useCallback(() => {
    setIsHelpMode(false);
    setSelectedHelpId(null);
    setSelectedPointRect(null);
  }, []);

  const value = useMemo<HelpContextValue>(() => ({
    isHelpMode,
    selectedHelpId,
    selectedPointRect,
    toggleHelp,
    closeHelp,
    selectHelp,
  }), [isHelpMode, selectedHelpId, selectedPointRect, toggleHelp, closeHelp, selectHelp]);

  return <HelpContext.Provider value={value}>{children}</HelpContext.Provider>;
}

export function useHelp(): HelpContextValue {
  const context = useContext(HelpContext);
  if (!context) throw new Error("useHelp must be used inside HelpProvider.");
  return context;
}
