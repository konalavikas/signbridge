const API_URL_STORAGE_KEY = 'signbridge-api-base-url';

export function getApiBaseUrl(): string {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      const saved = window.localStorage.getItem(API_URL_STORAGE_KEY)?.trim();
      if (saved) return saved.replace(/\/+$/, '');
    }
  } catch {
    // Ignore storage access errors
  }
  const envBase = import.meta.env.VITE_API_BASE_URL;
  return (envBase || 'http://localhost:8000').replace(/\/+$/, '');
}

export function setApiBaseUrl(url: string): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    const cleaned = url.trim().replace(/\/+$/, '');
    if (cleaned) {
      window.localStorage.setItem(API_URL_STORAGE_KEY, cleaned);
    } else {
      window.localStorage.removeItem(API_URL_STORAGE_KEY);
    }
  } catch {
    // Ignore storage access errors
  }
}
