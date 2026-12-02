import { createContext, ReactNode, useContext, useEffect } from "react";

export type GuideChromeContextValue = {
  setHeaderAction: (node: ReactNode | null) => void;
};

export const GuideChromeContext = createContext<GuideChromeContextValue>({
  setHeaderAction: () => {},
});

export function useGuideHeaderAction(action: ReactNode | null, deps: unknown[] = []) {
  const { setHeaderAction } = useContext(GuideChromeContext);

  useEffect(() => {
    setHeaderAction(action);
    return () => setHeaderAction(null);
    // Action is rebuilt when the caller-supplied deps change.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
}
