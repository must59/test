export type Currency =
  | 'USD'
  | 'TRY'
  | 'EUR'
  | 'AED'
  | 'SAR'
  | 'EGP'
  | 'KWD'
  | 'QAR'
  | 'OMR'
  | 'BHD'
  | 'JOD'
  | 'IQD'
  | 'LBP'
  | 'LYD'
  | 'DZD'
  | 'MAD'
  | 'TND'
  | 'YER'
  | 'SDG'
  | 'SYP'
  | 'MRU'
  | 'SOS'
  | 'DJF'
  | 'KMF';

export type Language = 'en' | 'ar' | 'tr';

export type GoldPurity = '24K' | '22K' | '21K' | '18K' | 'Ounce' | 'Pound';

export interface GoldPrice {
  purity: GoldPurity;
  price: number;
  change: number;
}

export interface GoldMarketPrice {
  purity: GoldPurity;
  buyPrice: number;
  sellPrice: number;
  change: number;
}

export interface MarketStats {
  gold: number;
  silver: number;
  bitcoin: number;
  usdIndex: number;
  oil: number;
  euro: number;
  changes: {
    [key: string]: number;
  };
}

export interface ChartDataPoint {
  time: string;
  value: number;
}

export interface Alert {
  id: string;
  userId: string;
  purity: GoldPurity;
  targetPrice: number;
  condition: 'above' | 'below';
  currency: Currency;
  status: 'active' | 'triggered' | 'disabled';
  method: 'email' | 'telegram' | 'push';
  createdAt: number;
}

export interface NewsItem {
  id: string;
  title: string;
  excerpt: string;
  category: string;
  image: string;
  publishedAt: string;
  author: string;
  titleAr?: string;
  excerptAr?: string;
  categoryAr?: string;
  authorAr?: string;
  publishedAtAr?: string;
  titleTr?: string;
  excerptTr?: string;
  categoryTr?: string;
  authorTr?: string;
  publishedAtTr?: string;
}

export interface MarketInsight {
  id: string;
  type: 'bullish' | 'bearish' | 'neutral';
  title: string;
  description: string;
  icon: string;
  titleAr?: string;
  descriptionAr?: string;
  titleTr?: string;
  descriptionTr?: string;
  typeAr?: string;
  typeTr?: string;
}
