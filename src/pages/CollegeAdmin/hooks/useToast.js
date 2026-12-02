import { useCallback, useEffect, useState } from "react";

export function useToast() {
  const [toast, setToast] = useState(null);

  useEffect(() => {
    if (!toast) return undefined;
    const timer = window.setTimeout(() => setToast(null), 4000);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const showToast = useCallback((message) => setToast({ message }), []);
  return [toast?.message || "", showToast];
}
