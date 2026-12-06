import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type { ItemId } from '@/lib/survival/items';
import type { Stack } from '@/lib/survival/types';

export type PinnedGoalTarget = 'merc' | 'craft' | 'build' | 'era' | 'altar' | 'quest';

export interface PinnedGoal {
  id: string;
  title: string;
  target: PinnedGoalTarget;
  ingredients: Stack[];
}

interface TrackerContextValue {
  pinnedGoal: PinnedGoal | null;
  collapsed: boolean;
  inspectedItemId: ItemId | null;
  pinGoal: (goal: PinnedGoal) => void;
  togglePinGoal: (goal: PinnedGoal) => void;
  unpinGoal: () => void;
  setCollapsed: (v: boolean | ((prev: boolean) => boolean)) => void;
  isPinned: (goalId: string) => boolean;
  inspectMaterial: (itemId: ItemId) => void;
  closeInspector: () => void;
  getOwnedCount: (itemId: ItemId) => number;
  navigateToGoal: (target: PinnedGoalTarget) => void;
}

const PINNED_STORAGE_KEY = 'colonion_pinned_goal_v1';
const COLLAPSED_STORAGE_KEY = 'colonion_pinned_collapsed_v1';

const FALLBACK_CTX: TrackerContextValue = {
  pinnedGoal: null,
  collapsed: false,
  inspectedItemId: null,
  pinGoal: () => {},
  togglePinGoal: () => {},
  unpinGoal: () => {},
  setCollapsed: () => {},
  isPinned: () => false,
  inspectMaterial: () => {},
  closeInspector: () => {},
  getOwnedCount: () => 0,
  navigateToGoal: () => {},
};

const TrackerContext = createContext<TrackerContextValue>(FALLBACK_CTX);

function loadInitialPinned(): PinnedGoal | null {
  try {
    const raw = localStorage.getItem(PINNED_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as PinnedGoal;
    if (parsed && typeof parsed.id === 'string' && typeof parsed.title === 'string' && Array.isArray(parsed.ingredients)) {
      return parsed;
    }
  } catch {}
  return null;
}

function loadInitialCollapsed(): boolean {
  try {
    return localStorage.getItem(COLLAPSED_STORAGE_KEY) === '1';
  } catch {
    return false;
  }
}

export function TrackerProvider({
  children,
  getOwnedCount,
  onNavigateTarget,
}: {
  children: React.ReactNode;
  getOwnedCount: (itemId: ItemId) => number;
  onNavigateTarget: (target: PinnedGoalTarget) => void;
}) {
  const [pinnedGoal, setPinnedGoal] = useState<PinnedGoal | null>(loadInitialPinned);
  const [collapsed, setCollapsedState] = useState<boolean>(loadInitialCollapsed);
  const [inspectedItemId, setInspectedItemId] = useState<ItemId | null>(null);

  useEffect(() => {
    try {
      if (pinnedGoal) localStorage.setItem(PINNED_STORAGE_KEY, JSON.stringify(pinnedGoal));
      else localStorage.removeItem(PINNED_STORAGE_KEY);
    } catch {}
  }, [pinnedGoal]);

  useEffect(() => {
    try {
      localStorage.setItem(COLLAPSED_STORAGE_KEY, collapsed ? '1' : '0');
    } catch {}
  }, [collapsed]);

  const pinGoal = useCallback((goal: PinnedGoal) => {
    setPinnedGoal(goal);
    setCollapsedState(false);
  }, []);

  const togglePinGoal = useCallback((goal: PinnedGoal) => {
    setPinnedGoal((prev) => {
      if (prev?.id === goal.id) return null;
      setCollapsedState(false);
      return goal;
    });
  }, []);

  const unpinGoal = useCallback(() => {
    setPinnedGoal(null);
  }, []);

  const setCollapsed = useCallback((v: boolean | ((prev: boolean) => boolean)) => {
    setCollapsedState(v);
  }, []);

  const isPinned = useCallback((goalId: string) => pinnedGoal?.id === goalId, [pinnedGoal?.id]);

  const inspectMaterial = useCallback((itemId: ItemId) => {
    setInspectedItemId(itemId);
  }, []);

  const closeInspector = useCallback(() => {
    setInspectedItemId(null);
  }, []);

  const value = useMemo<TrackerContextValue>(
    () => ({
      pinnedGoal,
      collapsed,
      inspectedItemId,
      pinGoal,
      togglePinGoal,
      unpinGoal,
      setCollapsed,
      isPinned,
      inspectMaterial,
      closeInspector,
      getOwnedCount,
      navigateToGoal: onNavigateTarget,
    }),
    [
      pinnedGoal,
      collapsed,
      inspectedItemId,
      pinGoal,
      togglePinGoal,
      unpinGoal,
      setCollapsed,
      isPinned,
      inspectMaterial,
      closeInspector,
      getOwnedCount,
      onNavigateTarget,
    ],
  );

  return <TrackerContext.Provider value={value}>{children}</TrackerContext.Provider>;
}

export function useTracker(): TrackerContextValue {
  return useContext(TrackerContext);
}
