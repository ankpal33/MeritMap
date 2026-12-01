export interface StoredCVDocument {
  id: string;
  candidateId: string;
  filename: string;
  fileType: string;
  fileSize: number;
  extractedText: string;
  uploadedAt: string;
  binaryDiscarded: boolean;
  binaryDiscardedAt?: string;
}

const DB_NAME = 'meritmap_cv_docs_db';
const DB_VERSION = 2;
const STORE_NAME = 'cv_documents';

/**
 * Privacy-First Document Storage Service
 *
 * CRITICAL PRIVACY SAFEGUARD:
 * Original CV binary files (PDF/DOCX) are NEVER permanently stored in IndexedDB or localStorage.
 * Only the structured plaintext extraction is retained for recruiter calibration & audit.
 * File binaries are strictly processed in-memory during extraction and immediately discarded.
 */
class DocumentStorageService {
  private dbPromise: Promise<IDBDatabase> | null = null;

  private getDB(): Promise<IDBDatabase> {
    if (this.dbPromise) return this.dbPromise;

    this.dbPromise = new Promise((resolve, reject) => {
      if (typeof window === 'undefined' || !window.indexedDB) {
        reject(new Error('IndexedDB is not supported in this environment'));
        return;
      }

      const request = window.indexedDB.open(DB_NAME, DB_VERSION);

      request.onupgradeneeded = (event) => {
        const db = (event.target as IDBOpenDBRequest).result;
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          const store = db.createObjectStore(STORE_NAME, { keyPath: 'id' });
          store.createIndex('candidateId', 'candidateId', { unique: false });
        }
      };

      request.onsuccess = () => {
        resolve(request.result);
      };

      request.onerror = () => {
        reject(request.error || new Error('Failed to open IndexedDB'));
      };
    });

    return this.dbPromise;
  }

  /**
   * Persists extracted document plaintext and metadata.
   * Explicitly ensures NO fileBlob binary is stored.
   */
  public async saveDocument(doc: {
    id: string;
    candidateId: string;
    filename: string;
    fileType: string;
    fileSize: number;
    extractedText: string;
    uploadedAt: string;
    fileBlob?: Blob; // Will be ignored / discarded
  }): Promise<void> {
    const db = await this.getDB();

    // Sanitize: strictly omit binary blob to enforce privacy
    const sanitizedDoc: StoredCVDocument = {
      id: doc.id,
      candidateId: doc.candidateId,
      filename: doc.filename,
      fileType: doc.fileType,
      fileSize: doc.fileSize,
      extractedText: doc.extractedText || '',
      uploadedAt: doc.uploadedAt,
      binaryDiscarded: true,
      binaryDiscardedAt: new Date().toISOString()
    };

    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      const request = store.put(sanitizedDoc);

      request.onsuccess = () => resolve();
      request.onerror = () => reject(request.error);
    });
  }

  public async getDocument(id: string): Promise<StoredCVDocument | null> {
    const db = await this.getDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const request = store.get(id);

      request.onsuccess = () => {
        resolve(request.result || null);
      };
      request.onerror = () => reject(request.error);
    });
  }

  public async getDocumentByCandidateId(candidateId: string): Promise<StoredCVDocument | null> {
    const db = await this.getDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const index = store.index('candidateId');
      const request = index.get(candidateId);

      request.onsuccess = () => {
        resolve(request.result || null);
      };
      request.onerror = () => reject(request.error);
    });
  }

  public async deleteDocument(id: string): Promise<boolean> {
    const db = await this.getDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      const request = store.delete(id);

      request.onsuccess = () => resolve(true);
      request.onerror = () => reject(request.error);
    });
  }

  public async deleteDocumentByCandidateId(candidateId: string): Promise<boolean> {
    const doc = await this.getDocumentByCandidateId(candidateId);
    if (doc) {
      return this.deleteDocument(doc.id);
    }
    return false;
  }
}

export const documentStorageService = new DocumentStorageService();
