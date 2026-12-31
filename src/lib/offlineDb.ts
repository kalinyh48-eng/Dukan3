import type { QuestionItem, SyncQueueAction } from '../types';

const DB_NAME = 'dukan_thalith_offline_v1';
const DB_VERSION = 1;
const STORE_QUESTIONS = 'external_questions';
const STORE_QUEUE = 'sync_queue';
const STORE_KV = 'kv_cache';

function openDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_QUESTIONS)) {
        db.createObjectStore(STORE_QUESTIONS, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(STORE_QUEUE)) {
        db.createObjectStore(STORE_QUEUE, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(STORE_KV)) {
        db.createObjectStore(STORE_KV);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function cacheExternalQuestions(questions: QuestionItem[]): Promise<void> {
  try {
    const db = await openDB();
    const tx = db.transaction(STORE_QUESTIONS, 'readwrite');
    const store = tx.objectStore(STORE_QUESTIONS);
    store.clear();
    for (const q of questions) {
      store.put(q);
    }
    await new Promise<void>((res, rej) => {
      tx.oncomplete = () => res();
      tx.onerror = () => rej(tx.error);
    });
  } catch {
    // Fallback gracefully to localStorage for small caches
    try {
      localStorage.setItem('dukan_ext_questions_fallback', JSON.stringify(questions.slice(0, 500)));
    } catch {
      // Ignore storage quota
    }
  }
}

export async function loadCachedExternalQuestions(): Promise<QuestionItem[]> {
  try {
    const db = await openDB();
    return await new Promise<QuestionItem[]>((resolve, reject) => {
      const tx = db.transaction(STORE_QUESTIONS, 'readonly');
      const req = tx.objectStore(STORE_QUESTIONS).getAll();
      req.onsuccess = () => resolve((req.result as QuestionItem[]) || []);
      req.onerror = () => reject(req.error);
    });
  } catch {
    try {
      const raw = localStorage.getItem('dukan_ext_questions_fallback');
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  }
}

export async function enqueueSyncAction(action: SyncQueueAction): Promise<void> {
  try {
    const db = await openDB();
    const tx = db.transaction(STORE_QUEUE, 'readwrite');
    tx.objectStore(STORE_QUEUE).put(action);
    await new Promise<void>((res, rej) => {
      tx.oncomplete = () => res();
      tx.onerror = () => rej(tx.error);
    });
  } catch {
    try {
      const current: SyncQueueAction[] = JSON.parse(localStorage.getItem('dukan_sync_queue') || '[]');
      current.push(action);
      localStorage.setItem('dukan_sync_queue', JSON.stringify(current.slice(-200)));
    } catch {
      // Ignore
    }
  }
}

export async function readSyncQueue(): Promise<SyncQueueAction[]> {
  try {
    const db = await openDB();
    return await new Promise<SyncQueueAction[]>((resolve, reject) => {
      const tx = db.transaction(STORE_QUEUE, 'readonly');
      const req = tx.objectStore(STORE_QUEUE).getAll();
      req.onsuccess = () => resolve((req.result as SyncQueueAction[]) || []);
      req.onerror = () => reject(req.error);
    });
  } catch {
    try {
      return JSON.parse(localStorage.getItem('dukan_sync_queue') || '[]');
    } catch {
      return [];
    }
  }
}

export async function removeSyncAction(id: string): Promise<void> {
  try {
    const db = await openDB();
    const tx = db.transaction(STORE_QUEUE, 'readwrite');
    tx.objectStore(STORE_QUEUE).delete(id);
    await new Promise<void>((res, rej) => {
      tx.oncomplete = () => res();
      tx.onerror = () => rej(tx.error);
    });
  } catch {
    try {
      const current: SyncQueueAction[] = JSON.parse(localStorage.getItem('dukan_sync_queue') || '[]');
      localStorage.setItem('dukan_sync_queue', JSON.stringify(current.filter((a) => a.id !== id)));
    } catch {
      // Ignore
    }
  }
}

export async function setOfflineKV<T>(key: string, value: T): Promise<void> {
  try {
    localStorage.setItem(`dukan_kv_${key}`, JSON.stringify(value));
  } catch {
    // Ignore localStorage quota
  }
  try {
    const db = await openDB();
    const tx = db.transaction(STORE_KV, 'readwrite');
    tx.objectStore(STORE_KV).put(value, key);
  } catch {
    // Ignore
  }
}

export function getLocalKV<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(`dukan_kv_${key}`);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

export function loadAnsweredKeysLocal(uid: string): Record<string, boolean> {
  return getLocalKV<Record<string, boolean>>(`answered_${uid}`, {});
}

export function saveAnsweredKeyLocal(uid: string, key: string, isCorrect: boolean): void {
  const current = loadAnsweredKeysLocal(uid);
  current[key] = isCorrect;
  void setOfflineKV(`answered_${uid}`, current);
}
