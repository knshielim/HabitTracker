import { del, get, set } from 'idb-keyval';
import type { StateStorage } from 'zustand/middleware';

/**
 * IndexedDB-backed storage for zustand/persist, falling back to localStorage
 * (and finally memory) when IndexedDB is unavailable (e.g. some private modes).
 */
const memory = new Map<string, string>();

function hasIDB() {
  try {
    return typeof indexedDB !== 'undefined' && indexedDB !== null;
  } catch {
    return false;
  }
}

export const idbStorage: StateStorage = {
  async getItem(name) {
    try {
      if (hasIDB()) return ((await get<string>(name)) ?? null);
    } catch {
      /* fall through */
    }
    try {
      return localStorage.getItem(name);
    } catch {
      return memory.get(name) ?? null;
    }
  },
  async setItem(name, value) {
    try {
      if (hasIDB()) return void (await set(name, value));
    } catch {
      /* fall through */
    }
    try {
      localStorage.setItem(name, value);
    } catch {
      memory.set(name, value);
    }
  },
  async removeItem(name) {
    try {
      if (hasIDB()) await del(name);
    } catch {
      /* ignore */
    }
    try {
      localStorage.removeItem(name);
    } catch {
      memory.delete(name);
    }
  },
};
