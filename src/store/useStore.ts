import { create } from 'zustand';
import { Currency, Language, GoldPurity, Alert, NewsItem } from '../types';

interface AppState {
  currency: Currency;
  setCurrency: (currency: Currency) => void;
  
  language: Language;
  setLanguage: (language: Language) => void;
  
  watchlist: string[];
  addToWatchlist: (id: string) => void;
  removeFromWatchlist: (id: string) => void;
  
  alerts: Alert[];
  addAlert: (alert: Omit<Alert, 'id' | 'createdAt' | 'status' | 'userId'>) => void;
  removeAlert: (id: string) => void;
  toggleAlertStatus: (id: string) => void;
  editAlert: (id: string, price: number) => void;
  
  isAuthenticated: boolean;
  login: () => void;
  logout: () => void;
}

// Simple cookie helpers
export const getCookie = (name: string): string | null => {
  try {
    const value = `; ${document.cookie}`;
    const parts = value.split(`; ${name}=`);
    if (parts.length === 2) return parts.pop()?.split(';').shift() || null;
  } catch (e) {
    // SSR or iframe sandbox safeguard
  }
  return null;
};

export const setCookie = (name: string, value: string, days = 365) => {
  try {
    const date = new Date();
    date.setTime(date.getTime() + (days * 24 * 60 * 60 * 1000));
    const expires = `; expires=${date.toUTCString()}`;
    document.cookie = `${name}=${value}${expires}; path=/; SameSite=Lax`;
  } catch (e) {
    // SSR or iframe sandbox safeguard
  }
};

// Auto browser language detection
export const detectBrowserLanguage = (): Language => {
  try {
    const navLang = navigator.language || (navigator as any).userLanguage || 'en';
    const short = navLang.substring(0, 2).toLowerCase();
    if (short === 'ar') return 'ar';
    if (short === 'tr') return 'tr';
  } catch (e) {}
  return 'en';
};

// Initial state language setup
const getInitialLanguage = (): Language => {
  const cookieLang = getCookie('NEXT_LOCALE') as Language;
  if (cookieLang && ['en', 'ar', 'tr'].includes(cookieLang)) {
    try {
      document.documentElement.dir = cookieLang === 'ar' ? 'rtl' : 'ltr';
      document.documentElement.lang = cookieLang;
    } catch (e) {}
    return cookieLang;
  }
  
  const detected = detectBrowserLanguage();
  try {
    document.documentElement.dir = detected === 'ar' ? 'rtl' : 'ltr';
    document.documentElement.lang = detected;
  } catch (e) {}
  return detected;
};

export const useStore = create<AppState>((set) => ({
  currency: 'TRY',
  setCurrency: (currency) => set({ currency }),
  
  language: getInitialLanguage(),
  setLanguage: (language) => {
    setCookie('NEXT_LOCALE', language);
    try {
      document.documentElement.dir = language === 'ar' ? 'rtl' : 'ltr';
      document.documentElement.lang = language;
    } catch (e) {}
    set({ language });
  },
  
  watchlist: ['GOLD_24K', 'BTC', 'SILVER'],
  addToWatchlist: (id) => set((state) => ({ 
    watchlist: state.watchlist.includes(id) ? state.watchlist : [...state.watchlist, id] 
  })),
  removeFromWatchlist: (id) => set((state) => ({ 
    watchlist: state.watchlist.filter((item) => item !== id) 
  })),
  
  alerts: [
    {
      id: '1',
      userId: 'user1',
      purity: '24K',
      targetPrice: 2500,
      condition: 'above',
      currency: 'USD',
      status: 'active',
      method: 'push',
      createdAt: Date.now()
    }
  ],
  addAlert: (alert) => set((state) => ({
    alerts: [
      ...state.alerts,
      {
        ...alert,
        id: Math.random().toString(36).substring(7),
        userId: 'user1',
        status: 'active',
        createdAt: Date.now()
      }
    ]
  })),
  removeAlert: (id) => set((state) => ({
    alerts: state.alerts.filter((a) => a.id !== id)
  })),
  toggleAlertStatus: (id) => set((state) => ({
    alerts: state.alerts.map((a) => 
      a.id === id 
        ? { ...a, status: a.status === 'active' ? 'disabled' : 'active' } 
        : a
    )
  })),
  editAlert: (id, price) => set((state) => ({
    alerts: state.alerts.map((a) => 
      a.id === id 
        ? { ...a, targetPrice: price, status: 'active' } 
        : a
    )
  })),
  
  isAuthenticated: true,
  login: () => set({ isAuthenticated: true }),
  logout: () => set({ isAuthenticated: false }),
}));
