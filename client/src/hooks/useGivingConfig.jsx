import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { getGiving } from '../api.js';

const GivingConfigContext = createContext({
  config: null,
  error: null,
  loading: true,
  retry: () => {},
});
let configRequest;

function loadGivingConfig() {
  if (!configRequest) {
    configRequest = getGiving()
      .then((config) => ({ config, error: null }))
      .catch((error) => ({ config: null, error }));
  }
  return configRequest;
}

export function GivingConfigProvider({ children }) {
  const [state, setState] = useState({ config: null, error: null, loading: true });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    loadGivingConfig().then((result) => {
      if (active) setState({ ...result, loading: false });
    });
    return () => {
      active = false;
    };
  }, [attempt]);

  const retry = useCallback(() => {
    configRequest = null;
    setState({ config: null, error: null, loading: true });
    setAttempt((value) => value + 1);
  }, []);

  return (
    <GivingConfigContext.Provider value={{ ...state, retry }}>
      {children}
    </GivingConfigContext.Provider>
  );
}

export function useGivingConfig() {
  return useContext(GivingConfigContext);
}
