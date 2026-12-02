import { useCallback, useEffect, useRef, useState } from "react";
import { errorMessage } from "./client";

// Loads data from the API and exposes { data, loading, error, reload, setData }.
// `loader` returns a promise; it re-runs whenever `deps` change or reload() is called.
// reload() returns a promise that resolves once the new data has arrived.
export function useApi(loader, deps = [], { initial = null, enabled = true } = {}) {
  const [data, setData] = useState(initial);
  const [loading, setLoading] = useState(Boolean(enabled));
  const [error, setError] = useState("");
  const [tick, setTick] = useState(0);
  const loaderRef = useRef(loader);
  const waiters = useRef([]);

  useEffect(() => {
    loaderRef.current = loader;
  });

  const reload = useCallback(
    () =>
      new Promise((resolve) => {
        waiters.current.push(resolve);
        setTick((value) => value + 1);
      }),
    []
  );

  useEffect(() => {
    let cancelled = false;
    const release = () => waiters.current.splice(0).forEach((resolve) => resolve());
    if (!enabled) {
      Promise.resolve().then(() => {
        if (!cancelled) setLoading(false);
        release();
      });
      return () => {
        cancelled = true;
      };
    }
    Promise.resolve()
      .then(() => {
        if (cancelled) return undefined;
        setLoading(true);
        setError("");
        return loaderRef.current();
      })
      .then(
        (result) => {
          if (!cancelled && result !== undefined) setData(result);
        },
        (err) => {
          if (!cancelled) setError(errorMessage(err));
        }
      )
      .finally(() => {
        if (!cancelled) setLoading(false);
        release();
      });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enabled, tick, ...deps]);

  return { data, loading, error, reload, setData };
}

// Wraps a mutation: tracks a busy flag and the last error message.
export function useAction() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const run = useCallback(async (fn) => {
    setBusy(true);
    setError("");
    try {
      return await fn();
    } catch (err) {
      setError(errorMessage(err));
      throw err;
    } finally {
      setBusy(false);
    }
  }, []);

  return { busy, error, setError, run };
}
