import React, { createContext, useContext, useState, useCallback } from 'react';

const MatchGuardContext = createContext(null);

export function MatchGuardProvider({ children }) {
  const [activeMatch, setActiveMatch] = useState(null);
  const [pendingAction, setPendingAction] = useState(null);

  const registerActiveMatch = useCallback((info) => {
    setActiveMatch(info);
  }, []);

  const clearActiveMatch = useCallback(() => {
    setActiveMatch(null);
    setPendingAction(null);
  }, []);

  /**
   * Attempts navigation. If a live match is active, stores the callback and asks
   * the match page to display the Exit Warning Modal instead.
   */
  const attemptLeaveMatch = useCallback((onConfirmCallback) => {
    if (activeMatch && activeMatch.inProgress) {
      if (typeof activeMatch.onRequestExit === 'function') {
        activeMatch.onRequestExit(onConfirmCallback);
        return false;
      }
      setPendingAction(() => onConfirmCallback);
      return false;
    }
    if (typeof onConfirmCallback === 'function') {
      onConfirmCallback();
    }
    return true;
  }, [activeMatch]);

  return (
    <MatchGuardContext.Provider value={{
      activeMatch,
      registerActiveMatch,
      clearActiveMatch,
      attemptLeaveMatch,
      pendingAction,
      setPendingAction
    }}>
      {children}
    </MatchGuardContext.Provider>
  );
}

export function useMatchGuard() {
  const ctx = useContext(MatchGuardContext);
  if (!ctx) {
    return {
      activeMatch: null,
      registerActiveMatch: () => {},
      clearActiveMatch: () => {},
      attemptLeaveMatch: (cb) => { if (cb) cb(); return true; },
    };
  }
  return ctx;
}
