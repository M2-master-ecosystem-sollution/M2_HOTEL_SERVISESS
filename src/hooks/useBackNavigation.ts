import { useEffect, useRef } from 'react';
import { PortalType } from '../types';

export interface M2HistoryState {
  __m2: true;
  view: 'login' | 'app';
  portal?: PortalType;
  tab?: string;
  __m2OverlayId?: string;
  __m2RootGuard?: boolean;
}

interface OverlayEntry {
  id: string;
  key: string;
  onClose: () => void;
}

let overlayCounter = 1;
const overlayStack: OverlayEntry[] = [];
const closedByPopstateIds = new Set<string>();
let ignoreSyntheticPopCount = 0;

function nextOverlayId(key: string): string {
  overlayCounter += 1;
  return `ov-${key}-${Date.now()}-${overlayCounter}`;
}

export function buildAppHash(portal: PortalType, tab: string): string {
  return `#/${portal}/${tab}`;
}

export function parseAppHash(hash: string): { portal: PortalType; tab: string } | null {
  if (!hash || !hash.startsWith('#/')) return null;
  const parts = hash.slice(2).split('/').filter(Boolean);
  if (parts.length < 2) return null;
  const [portal, tab] = parts;
  if (
    portal === 'user' ||
    portal === 'reception' ||
    portal === 'manager' ||
    portal === 'super_admin'
  ) {
    return { portal, tab };
  }
  return null;
}

export function isM2HistoryState(state: unknown): state is M2HistoryState {
  return Boolean(state && typeof state === 'object' && (state as M2HistoryState).__m2 === true);
}

/**
 * Clears all tracked overlay entries (e.g. during login/logout transitions)
 * so closing a modal right before switching shells never triggers history.back().
 */
export function clearBackOverlayStack(): void {
  overlayStack.length = 0;
  closedByPopstateIds.clear();
}

/**
 * Handles a window `popstate` event for internal synthetic pops and open overlays.
 * Returns `true` if the event was consumed (overlay closed or synthetic pop ignored),
 * meaning the tab router should NOT change tabs.
 */
export function consumeBackNavigationEvent(): boolean {
  if (ignoreSyntheticPopCount > 0) {
    ignoreSyntheticPopCount -= 1;
    return true;
  }

  if (overlayStack.length > 0) {
    const top = overlayStack.pop()!;
    closedByPopstateIds.add(top.id);
    try {
      top.onClose();
    } catch {
      // ignore callback error
    }
    return true;
  }

  return false;
}

/**
 * Registers a modal, drawer, sheet, or preview overlay with the browser/phone
 * History API so pressing the hardware Back button or swiping back closes the
 * topmost overlay cleanly before navigating between tabs or exiting the app.
 */
export function useBackHandler(isOpen: boolean, onClose: () => void, key: string): void {
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  const activeEntryIdRef = useRef<string | null>(null);
  const wasOpenRef = useRef(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    if (isOpen && !wasOpenRef.current) {
      wasOpenRef.current = true;
      const id = nextOverlayId(key);
      activeEntryIdRef.current = id;

      overlayStack.push({
        id,
        key,
        onClose: () => onCloseRef.current()
      });

      const currentState =
        window.history.state && typeof window.history.state === 'object'
          ? window.history.state
          : { __m2: true, view: 'login' as const };

      try {
        window.history.pushState(
          { ...currentState, __m2: true, __m2OverlayId: id },
          '',
          window.location.href
        );
      } catch {
        // ignore sandboxed history errors
      }
      return;
    }

    if (!isOpen && wasOpenRef.current) {
      wasOpenRef.current = false;
      const entryId = activeEntryIdRef.current;
      activeEntryIdRef.current = null;
      if (!entryId) return;

      // If closed via hardware/browser Back button, history was already popped.
      if (closedByPopstateIds.has(entryId)) {
        closedByPopstateIds.delete(entryId);
        return;
      }

      const idx = overlayStack.findIndex(item => item.id === entryId);
      if (idx === -1) return;
      overlayStack.splice(idx, 1);

      // Pop the dummy overlay entry cleanly so the next phone Back goes straight
      // to the previous screen instead of requiring an extra tap.
      const historyOverlayId =
        window.history.state && typeof window.history.state === 'object'
          ? (window.history.state as M2HistoryState).__m2OverlayId
          : undefined;

      if (historyOverlayId === entryId) {
        ignoreSyntheticPopCount += 1;
        try {
          window.history.back();
        } catch {
          ignoreSyntheticPopCount = Math.max(0, ignoreSyntheticPopCount - 1);
        }
      }
    }
  }, [isOpen, key]);

  // On unmount, drop stale entry from stack without triggering history.back()
  // (critical when transitioning from LoginScreen modals straight into a dashboard).
  useEffect(() => {
    return () => {
      const entryId = activeEntryIdRef.current;
      activeEntryIdRef.current = null;
      wasOpenRef.current = false;
      if (!entryId) return;
      closedByPopstateIds.delete(entryId);
      const idx = overlayStack.findIndex(item => item.id === entryId);
      if (idx !== -1) {
        overlayStack.splice(idx, 1);
      }
    };
  }, []);
}
