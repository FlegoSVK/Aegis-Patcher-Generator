export interface StoredBannerCrop {
  unit: '%';
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface StoredBannerPosition {
  x: number; // 0..100 (%)
  y: number; // 0..100 (%)
}

export interface StoredBannerAsset {
  id: string;
  sourcePath: string;
  originalDataUrl: string;
  croppedDataUrl: string;
  crop?: StoredBannerCrop;
  cropAspectMode?: 'full' | 'header';
  position?: StoredBannerPosition;
  fullWindowBackground: boolean;
  updatedAt: number;
}

const DB_NAME = 'aegis_banner_db';
const DB_VERSION = 1;
const STORE_NAME = 'banners';

const openBannerDB = (): Promise<IDBDatabase | null> => {
  return new Promise((resolve) => {
    if (typeof window === 'undefined' || !('indexedDB' in window)) {
      resolve(null);
      return;
    }
    try {
      const request = window.indexedDB.open(DB_NAME, DB_VERSION);
      request.onupgradeneeded = () => {
        const db = request.result;
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          db.createObjectStore(STORE_NAME, { keyPath: 'id' });
        }
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => {
        console.error('Failed to open banner IndexedDB:', request.error);
        resolve(null);
      };
    } catch (err) {
      console.error('IndexedDB error:', err);
      resolve(null);
    }
  });
};

export const saveBannerAsset = async (asset: StoredBannerAsset): Promise<void> => {
  const db = await openBannerDB();
  if (!db) return;
  return new Promise<void>((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      store.put(asset);
      tx.oncomplete = () => {
        db.close();
        resolve();
      };
      tx.onerror = () => {
        console.error('Failed to save banner asset:', tx.error);
        db.close();
        resolve();
      };
    } catch (err) {
      console.error('Error saving banner asset:', err);
      db.close();
      resolve();
    }
  });
};

export const loadBannerAsset = async (id: string): Promise<StoredBannerAsset | null> => {
  const db = await openBannerDB();
  if (!db) return null;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.get(id);
      req.onsuccess = () => {
        const result = req.result as StoredBannerAsset | undefined;
        db.close();
        resolve(result || null);
      };
      req.onerror = () => {
        console.error('Failed to load banner asset:', req.error);
        db.close();
        resolve(null);
      };
    } catch (err) {
      console.error('Error loading banner asset:', err);
      db.close();
      resolve(null);
    }
  });
};

export const deleteBannerAsset = async (id: string): Promise<void> => {
  const db = await openBannerDB();
  if (!db) return;
  return new Promise<void>((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      store.delete(id);
      tx.oncomplete = () => {
        db.close();
        resolve();
      };
      tx.onerror = () => {
        console.error('Failed to delete banner asset:', tx.error);
        db.close();
        resolve();
      };
    } catch (err) {
      console.error('Error deleting banner asset:', err);
      db.close();
      resolve();
    }
  });
};
