const DB_NAME = "lunexa-local-vault";
const DB_VERSION = 1;
const KEY_STORE = "keys";
const DRAFT_STORE = "drafts";

type EncryptedDraft = { userId: string; iv: ArrayBuffer; ciphertext: ArrayBuffer; updatedAt: number };

function openVault(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(KEY_STORE)) db.createObjectStore(KEY_STORE);
      if (!db.objectStoreNames.contains(DRAFT_STORE)) db.createObjectStore(DRAFT_STORE, { keyPath: "userId" });
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error("Nie można otworzyć lokalnego sejfu."));
  });
}

async function deviceKey(userId: string): Promise<CryptoKey> {
  const db = await openVault();
  try {
    const existing = await new Promise<CryptoKey | undefined>((resolve, reject) => {
      const request = db.transaction(KEY_STORE, "readonly").objectStore(KEY_STORE).get(userId);
      request.onsuccess = () => resolve(request.result as CryptoKey | undefined);
      request.onerror = () => reject(request.error);
    });
    if (existing) return existing;
    const created = await crypto.subtle.generateKey({ name: "AES-GCM", length: 256 }, false, ["encrypt", "decrypt"]);
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(KEY_STORE, "readwrite");
      tx.objectStore(KEY_STORE).put(created, userId);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
      tx.onabort = () => reject(tx.error);
    });
    return created;
  } finally {
    db.close();
  }
}

export async function saveEncryptedDraft(userId: string, value: string): Promise<void> {
  if (!userId || !("indexedDB" in window) || !crypto.subtle) return;
  const key = await deviceKey(userId);
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const plaintext = new TextEncoder().encode(value);
  const ciphertext = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, plaintext);
  const db = await openVault();
  try {
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(DRAFT_STORE, "readwrite");
      tx.objectStore(DRAFT_STORE).put({ userId, iv: iv.buffer as ArrayBuffer, ciphertext, updatedAt: Date.now() } satisfies EncryptedDraft);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
      tx.onabort = () => reject(tx.error);
    });
  } finally {
    db.close();
  }
}

export async function readEncryptedDraft(userId: string): Promise<string> {
  if (!userId || !("indexedDB" in window) || !crypto.subtle) return "";
  const db = await openVault();
  let record: EncryptedDraft | undefined;
  try {
    record = await new Promise<EncryptedDraft | undefined>((resolve, reject) => {
      const request = db.transaction(DRAFT_STORE, "readonly").objectStore(DRAFT_STORE).get(userId);
      request.onsuccess = () => resolve(request.result as EncryptedDraft | undefined);
      request.onerror = () => reject(request.error);
    });
  } finally {
    db.close();
  }
  if (!record) return "";
  try {
    const key = await deviceKey(userId);
    const plaintext = await crypto.subtle.decrypt({ name: "AES-GCM", iv: new Uint8Array(record.iv) }, key, record.ciphertext);
    return new TextDecoder().decode(plaintext);
  } catch {
    return "";
  }
}


export type QueuedPost = {
  clientId: string;
  caption: string;
  visibility: "public" | "followers" | "close_friends" | "private";
  queuedAt: number;
};

export async function readOfflinePostQueue(userId: string): Promise<QueuedPost[]> {
  const serialized = await readEncryptedDraft(userId + ":offline-post-queue");
  if (!serialized) return [];
  try {
    const value = JSON.parse(serialized) as QueuedPost[];
    return Array.isArray(value) ? value.filter(item =>
      typeof item.clientId === "string" &&
      typeof item.caption === "string" &&
      ["public", "followers", "close_friends", "private"].includes(item.visibility)
    ) : [];
  } catch {
    return [];
  }
}

export async function enqueueOfflinePost(userId: string, post: Omit<QueuedPost, "queuedAt">): Promise<void> {
  const queue = await readOfflinePostQueue(userId);
  if (queue.some(item => item.clientId === post.clientId)) return;
  queue.push({ ...post, queuedAt: Date.now() });
  await saveEncryptedDraft(userId + ":offline-post-queue", JSON.stringify(queue));
}

export async function removeOfflinePost(userId: string, clientId: string): Promise<void> {
  const queue = await readOfflinePostQueue(userId);
  await saveEncryptedDraft(userId + ":offline-post-queue", JSON.stringify(queue.filter(item => item.clientId !== clientId)));
}
