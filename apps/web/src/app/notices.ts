import type { Mutation } from '@tanstack/react-query';
import { useSyncExternalStore } from 'react';

// The short "Saved" message after a change goes through (T-205). Every mutation shows one, so
// no form can save without saying so; a screen opts out with `meta: { notice: false }` when
// nothing was changed (a search, a download, a draft) or when it shows its own message.

export type NoticeKind = 'saved' | 'sent' | 'approval';

declare module '@tanstack/react-query' {
  interface Register {
    mutationMeta: { notice?: false | 'sent' } & Record<string, unknown>;
  }
}

export interface Notice {
  id: number;
  kind: NoticeKind;
}

let current: Notice | null = null;
let nextId = 1;
const listeners = new Set<() => void>();

function set(notice: Notice | null) {
  current = notice;
  for (const listener of listeners) listener();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0) current = null;
  };
}

export const useNotice = () => useSyncExternalStore(subscribe, () => current);
export const dismissNotice = () => set(null);

/** Shown only while the app shell is on screen: sign-in pages have their own messages. */
export function showNotice(kind: NoticeKind) {
  if (listeners.size > 0) set({ id: nextId++, kind });
}

/** Which message a finished mutation gets, if any. */
export function noticeFor(meta: Mutation['meta'], data: unknown): NoticeKind | null {
  if (meta?.notice === false) return null;
  if (data === null) return null; // Kept on this device until the connection is back.
  if (typeof data === 'object') {
    if ('queued' in data && data.queued === true) return null;
    if ('approvalRequestId' in data) return 'approval';
  }
  return meta?.notice ?? 'saved';
}
