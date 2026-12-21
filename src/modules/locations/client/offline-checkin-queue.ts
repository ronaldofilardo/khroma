'use client';

import type { RecordLocationCheckinInput } from '../location-schemas';
import type { PendingOfflineCheckin } from './offline-checkin-types';

const DB_NAME = 'khroma-location-queue';
const DB_VERSION = 1;
const STORE_NAME = 'checkins';

function openQueueDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const database = request.result;
      if (!database.objectStoreNames.contains(STORE_NAME)) {
        database.createObjectStore(STORE_NAME, { keyPath: 'queueId' });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error('Falha ao abrir fila offline.'));
  });
}

function hasIndexedDb(): boolean {
  return typeof indexedDB !== 'undefined';
}

export async function enqueueOfflineCheckin(
  payload: RecordLocationCheckinInput,
  capturedAt = new Date().toISOString(),
): Promise<PendingOfflineCheckin> {
  const entry: PendingOfflineCheckin = {
    queueId: crypto.randomUUID(),
    capturedAt,
    payload: { ...payload, wasOffline: true, capturedAt },
    attempts: 0,
    lastError: null,
  };
  if (!hasIndexedDb()) return entry;
  const database = await openQueueDb();
  await new Promise<void>((resolve, reject) => {
    const tx = database.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).put(entry);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error ?? new Error('Falha ao salvar check-in offline.'));
  });
  database.close();
  return entry;
}

export async function listOfflineCheckins(): Promise<PendingOfflineCheckin[]> {
  if (!hasIndexedDb()) return [];
  const database = await openQueueDb();
  const rows = await new Promise<PendingOfflineCheckin[]>((resolve, reject) => {
    const tx = database.transaction(STORE_NAME, 'readonly');
    const request = tx.objectStore(STORE_NAME).getAll();
    request.onsuccess = () => resolve((request.result as PendingOfflineCheckin[]) ?? []);
    request.onerror = () => reject(request.error ?? new Error('Falha ao ler fila offline.'));
  });
  database.close();
  return rows.sort((left, right) => left.capturedAt.localeCompare(right.capturedAt));
}

export async function removeOfflineCheckin(queueId: string): Promise<void> {
  if (!hasIndexedDb()) return;
  const database = await openQueueDb();
  await new Promise<void>((resolve, reject) => {
    const tx = database.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).delete(queueId);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error ?? new Error('Falha ao remover item da fila offline.'));
  });
  database.close();
}

export async function clearOfflineCheckins(): Promise<void> {
  if (!hasIndexedDb()) return;
  const database = await openQueueDb();
  await new Promise<void>((resolve, reject) => {
    const tx = database.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).clear();
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error ?? new Error('Falha ao limpar fila offline.'));
  });
  database.close();
}

export async function markOfflineCheckinError(queueId: string, message: string): Promise<void> {
  if (!hasIndexedDb()) return;
  const database = await openQueueDb();
  await new Promise<void>((resolve, reject) => {
    const tx = database.transaction(STORE_NAME, 'readwrite');
    const store = tx.objectStore(STORE_NAME);
    const getReq = store.get(queueId);
    getReq.onsuccess = () => {
      const current = getReq.result as PendingOfflineCheckin | undefined;
      if (!current) return;
      store.put({ ...current, attempts: current.attempts + 1, lastError: message });
    };
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error ?? new Error('Falha ao atualizar erro da fila offline.'));
  });
  database.close();
}
