import { Accertamento, FotoAccertamento, ImpostazioniApp } from '../types/accertamento';

const DB_NAME = 'rilievo_cds_private_db';
const DB_VERSION = 1;
const STORE_ACCERTAMENTI = 'accertamenti';
const STORE_FOTO = 'foto';
const SETTINGS_KEY = 'rilievo_cds_impostazioni_v1';

export const DEFAULT_SETTINGS: ImpostazioniApp = {
  ente: 'Comune di',
  comando: 'Corpo di Polizia Locale',
  operatoreDefault: '',
  matricolaDefault: '',
  richiediPinAvvio: false,
  biometriaAbilitata: false,
  ultimoProgressivoAnno: {},
};

let dbPromise: Promise<IDBDatabase> | null = null;

function openDb(): Promise<IDBDatabase> {
  if (dbPromise) return dbPromise;
  dbPromise = new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_ACCERTAMENTI)) {
        const s = db.createObjectStore(STORE_ACCERTAMENTI, { keyPath: 'id' });
        s.createIndex('dataOra', 'dataOra', { unique: false });
        s.createIndex('stato', 'stato', { unique: false });
      }
      if (!db.objectStoreNames.contains(STORE_FOTO)) {
        const f = db.createObjectStore(STORE_FOTO, { keyPath: 'id' });
        f.createIndex('accertamentoId', 'accertamentoId', { unique: false });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
  return dbPromise;
}

export function loadSettings(): ImpostazioniApp {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return { ...DEFAULT_SETTINGS };
    const parsed = JSON.parse(raw) as Partial<ImpostazioniApp>;
    return {
      ...DEFAULT_SETTINGS,
      ...parsed,
      ultimoProgressivoAnno: parsed.ultimoProgressivoAnno ?? {},
    };
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

export function saveSettings(settings: ImpostazioniApp): void {
  localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
}

export function getNextProgressive(anno: number): {
  numeroProgressivo: number;
  codiceProgressivo: string;
} {
  const settings = loadSettings();
  const prev = settings.ultimoProgressivoAnno[anno] ?? 0;
  const next = prev + 1;
  return {
    numeroProgressivo: next,
    codiceProgressivo: `${anno}/${String(next).padStart(4, '0')}`,
  };
}

export function commitProgressive(anno: number, numeroProgressivo: number): void {
  const settings = loadSettings();
  const prev = settings.ultimoProgressivoAnno[anno] ?? 0;
  if (numeroProgressivo > prev) {
    settings.ultimoProgressivoAnno = {
      ...settings.ultimoProgressivoAnno,
      [anno]: numeroProgressivo,
    };
    saveSettings(settings);
  }
}

export function formatOperatoreDefault(s: ImpostazioniApp): string {
  const nome = s.operatoreDefault.trim();
  const mat = s.matricolaDefault.trim();
  if (nome && mat) return `${nome} (Matr. ${mat})`;
  if (nome) return nome;
  if (mat) return `Matr. ${mat}`;
  return '';
}

export async function listAccertamenti(): Promise<Accertamento[]> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_ACCERTAMENTI, 'readonly');
    const req = tx.objectStore(STORE_ACCERTAMENTI).getAll();
    req.onsuccess = () => {
      const items = (req.result as Accertamento[]).sort((a, b) =>
        b.dataOra.localeCompare(a.dataOra) || b.numeroProgressivo - a.numeroProgressivo
      );
      resolve(items);
    };
    req.onerror = () => reject(req.error);
  });
}

export async function getAccertamento(id: string): Promise<Accertamento | undefined> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_ACCERTAMENTI, 'readonly');
    const req = tx.objectStore(STORE_ACCERTAMENTI).get(id);
    req.onsuccess = () => resolve(req.result as Accertamento | undefined);
    req.onerror = () => reject(req.error);
  });
}

export async function saveAccertamento(item: Accertamento): Promise<void> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_ACCERTAMENTI, 'readwrite');
    tx.objectStore(STORE_ACCERTAMENTI).put(item);
    tx.oncomplete = () => {
      commitProgressive(item.anno, item.numeroProgressivo);
      resolve();
    };
    tx.onerror = () => reject(tx.error);
  });
}

export async function deleteAccertamento(id: string): Promise<void> {
  const db = await openDb();
  const photos = await getFotoByAccertamento(id);
  return new Promise((resolve, reject) => {
    const tx = db.transaction([STORE_ACCERTAMENTI, STORE_FOTO], 'readwrite');
    tx.objectStore(STORE_ACCERTAMENTI).delete(id);
    const fStore = tx.objectStore(STORE_FOTO);
    for (const p of photos) {
      fStore.delete(p.id);
    }
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function getFotoByAccertamento(accertamentoId: string): Promise<FotoAccertamento[]> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_FOTO, 'readonly');
    const idx = tx.objectStore(STORE_FOTO).index('accertamentoId');
    const req = idx.getAll(accertamentoId);
    req.onsuccess = () => {
      const list = (req.result as FotoAccertamento[]).sort((a, b) => a.ordine - b.ordine);
      resolve(list);
    };
    req.onerror = () => reject(req.error);
  });
}

export async function getAllFotoCounts(): Promise<Record<string, number>> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_FOTO, 'readonly');
    const req = tx.objectStore(STORE_FOTO).getAll();
    req.onsuccess = () => {
      const counts: Record<string, number> = {};
      for (const f of req.result as FotoAccertamento[]) {
        counts[f.accertamentoId] = (counts[f.accertamentoId] ?? 0) + 1;
      }
      resolve(counts);
    };
    req.onerror = () => reject(req.error);
  });
}

export async function saveFoto(foto: FotoAccertamento): Promise<void> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_FOTO, 'readwrite');
    tx.objectStore(STORE_FOTO).put(foto);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function deleteFoto(fotoId: string): Promise<void> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_FOTO, 'readwrite');
    tx.objectStore(STORE_FOTO).delete(fotoId);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function clearAllData(): Promise<void> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction([STORE_ACCERTAMENTI, STORE_FOTO], 'readwrite');
    tx.objectStore(STORE_ACCERTAMENTI).clear();
    tx.objectStore(STORE_FOTO).clear();
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function sha256Hex(value: string): Promise<string> {
  const encoder = new TextEncoder();
  const data = encoder.encode(`rilievo_cds_salt_v1:${value}`);
  const hashBuffer = await crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(hashBuffer))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export function getLocalDatetimeInputValue(date = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(
    date.getHours()
  )}:${pad(date.getMinutes())}`;
}

export function formatDataOraIt(value: string): string {
  if (!value) return '—';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return value;
  return d.toLocaleString('it-IT', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function formatDataIt(value: string): string {
  if (!value) return '—';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return value;
  return d.toLocaleDateString('it-IT', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function createId(prefix = 'id'): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}_${crypto.randomUUID()}`;
  }
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
}
