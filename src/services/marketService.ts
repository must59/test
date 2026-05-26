import { GoldPurity, Currency, MarketStats, ChartDataPoint, NewsItem, MarketInsight, GoldMarketPrice } from '../types';

// Hardcoded base BUY prices in USD
const BASE_PRICES: Record<GoldPurity, number> = {
  '24K': 144.97,    // per gram
  '22K': 132.79,    // per gram
  '21K': 126.85,    // per gram
  '18K': 108.73,    // per gram
  'Ounce': 4509.04,// per ounce
  'Pound': 1062.32, // per 8g (English Pound)
};

export const CURRENCY_RATES: Record<Currency, number> = {
  USD: 1,
  TRY: 45.88,
  EUR: 0.92,
  AED: 3.67,
  SAR: 3.75,
  EGP: 47.50,
  KWD: 0.31,
  QAR: 3.64,
  OMR: 0.385,
  BHD: 0.376,
  JOD: 0.709,
  IQD: 1310.00,
  LBP: 89500.00,
  LYD: 4.82,
  DZD: 134.40,
  MAD: 10.05,
  TND: 3.12,
  YER: 250.35,
  SDG: 601.50,
  SYP: 13000.00,
  MRU: 39.75,
  SOS: 571.20,
  DJF: 177.72,
  KMF: 452.80,
};

export interface SupportedCurrencyInfo {
  code: Currency;
  label: string;
  labelAr: string;
  flag: string;
}

export const SUPPORTED_CURRENCIES: SupportedCurrencyInfo[] = [
  { code: 'USD', label: 'US Dollar', labelAr: 'دولار أمريكي', flag: '🇺🇸' },
  { code: 'EUR', label: 'Euro', labelAr: 'يورو', flag: '🇪🇺' },
  { code: 'TRY', label: 'Turkish Lira', labelAr: 'ليرة تركية', flag: '🇹🇷' },
  { code: 'AED', label: 'UAE Dirham', labelAr: 'درهم إماراتي', flag: '🇦🇪' },
  { code: 'SAR', label: 'Saudi Riyal', labelAr: 'ريال سعودي', flag: '🇸🇦' },
  { code: 'EGP', label: 'Egyptian Pound', labelAr: 'جنيه مصري', flag: '🇪🇬' },
  { code: 'KWD', label: 'Kuwaiti Dinar', labelAr: 'دينار كويتي', flag: '🇰🇼' },
  { code: 'QAR', label: 'Qatari Riyal', labelAr: 'ريال قطري', flag: '🇶🇦' },
  { code: 'OMR', label: 'Omani Rial', labelAr: 'ريال عماني', flag: '🇴🇲' },
  { code: 'BHD', label: 'Bahraini Dinar', labelAr: 'دينار بحريني', flag: '🇧🇭' },
  { code: 'JOD', label: 'Jordanian Dinar', labelAr: 'دينار أردني', flag: '🇯🇴' },
  { code: 'IQD', label: 'Iraqi Dinar', labelAr: 'دينار عراقي', flag: '🇮🇶' },
  { code: 'LBP', label: 'Lebanese Pound', labelAr: 'ليرة لبنانية', flag: '🇱🇧' },
  { code: 'LYD', label: 'Libyan Dinar', labelAr: 'دينار ليبي', flag: '🇱🇾' },
  { code: 'DZD', label: 'Algerian Dinar', labelAr: 'دينار جزائري', flag: '🇩🇿' },
  { code: 'MAD', label: 'Moroccan Dirham', labelAr: 'درهم مغربي', flag: '🇲🇦' },
  { code: 'TND', label: 'Tunisian Dinar', labelAr: 'دينار تونسي', flag: '🇹🇳' },
  { code: 'YER', label: 'Yemeni Rial', labelAr: 'ريال يمني', flag: '🇾🇪' },
  { code: 'SDG', label: 'Sudanese Pound', labelAr: 'جنيه سوداني', flag: '🇸🇩' },
  { code: 'SYP', label: 'Syrian Pound', labelAr: 'ليرة سورية', flag: '🇸🇾' },
  { code: 'MRU', label: 'Mauritanian Ouguiya', labelAr: 'أوقية موريتانية', flag: '🇲🇷' },
  { code: 'SOS', label: 'Somali Shilling', labelAr: 'شلن صومالي', flag: '🇸🇴' },
  { code: 'DJF', label: 'Djiboutian Franc', labelAr: 'فرنك جيبوتي', flag: '🇩🇯' },
  { code: 'KMF', label: 'Comorian Franc', labelAr: 'فرنك قمري', flag: '🇰🇲' },
];

export const marketService = {
  getLiveGoldPrices: (currency: Currency): GoldMarketPrice[] => {
    const rate = CURRENCY_RATES[currency];
    return Object.entries(BASE_PRICES).map(([purity, basePrice]) => {
      const buyPrice = basePrice * rate;
      // Sell price is usually slightly higher (spread around 0.5% - 1%)
      const sellPrice = buyPrice * (1 + 0.008); 
      return {
        purity: purity as GoldPurity,
        buyPrice,
        sellPrice,
        change: (Math.random() * 2 - 1) * 0.5, // -0.5% to +0.5%
      };
    });
  },

  getMarketStats: (currency: Currency): MarketStats => {
    const rate = CURRENCY_RATES[currency];
    return {
      gold: 4509.04 * rate,
      silver: 28.32 * rate,
      bitcoin: 65420 * rate,
      usdIndex: 105.2,
      oil: 78.45 * rate,
      euro: 1.08,
      changes: {
        gold: 0.45,
        silver: -1.2,
        bitcoin: 2.3,
        usdIndex: 0.1,
        oil: -0.5,
        euro: -0.2,
      },
    };
  },

  getChartData: (timeframe: string): ChartDataPoint[] => {
    const points = timeframe === '1D' ? 24 : timeframe === '1W' ? 7 : 30;
    const base = 4509.04;
    return Array.from({ length: points }).map((_, i) => ({
      time: timeframe === '1D' ? `${i}:00` : `Day ${i + 1}`,
      value: base + (Math.random() * 100 - 50),
    }));
  },

  getNews: (): NewsItem[] => [
    {
      id: '1',
      title: 'Gold Hits Record High as Inflation Fears Resurface',
      titleAr: 'الذهب يسجل مستوى تاريخياً جديداً مع تجدد مخاوف التضخم',
      titleTr: 'Enflasyon Endişelerinin Yeniden Baş Göstermesiyle Altın Rekor Seviyeye Ulaştı',
      excerpt: 'Markets are reacting to the latest CPI data, pushing precious metals to new heights...',
      excerptAr: 'تتفاعل الأسواق حالياً مع أحدث بيانات التضخم ومؤشر أسعار المستهلك (CPI)، مما يدفع المعادن الثمينة إلى مستويات قياسية...',
      excerptTr: 'Piyasalar en son tüketici fiyat endeksi (TÜFE) verilerine tepki vererek değerli metalleri yeni zirvelere taşıyor...',
      category: 'Gold',
      categoryAr: 'الذهب',
      categoryTr: 'Altın',
      image: 'https://images.unsplash.com/photo-1581091226825-a6a2a5aee158?auto=format&fit=crop&q=80&w=800',
      publishedAt: '2 hours ago',
      publishedAtAr: 'قبل ساعتين',
      publishedAtTr: '2 saat önce',
      author: 'Fintech Daily',
      authorAr: 'فينتك ديلي',
      authorTr: 'Fintech Daily'
    },
    {
      id: '2',
      title: 'Fed Signals Potential Interest Rate Hold',
      titleAr: 'الاحتياطي الفيدرالي يلمح إلى إمكانية تثبيت أسعار الفائدة',
      titleTr: 'Fed Faiz Oranlarının Sabit Tutulabileceğine İşaret Ediyor',
      excerpt: 'Central bank officials suggest that the current rate environment might persist longer than expected...',
      excerptAr: 'أشارت تصريحات مسؤولي البنك المركزي إلى احتمالية استمرار بيئة أسعار الفائدة الحالية المرتفعة لفترة أطول من المتوقع...',
      excerptTr: 'Merkez bankası yetkilileri, mevcut yüksek faiz ortamının beklenenden daha uzun süre devam edebileceğini öne sürüyor...',
      category: 'Interest rates',
      categoryAr: 'أسعار الفائدة',
      categoryTr: 'Faiz Oranları',
      image: 'https://images.unsplash.com/photo-1611974717482-982d6da6d628?auto=format&fit=crop&q=80&w=800',
      publishedAt: '5 hours ago',
      publishedAtAr: 'قبل 5 ساعات',
      publishedAtTr: '5 saat önce',
      author: 'Economic Times',
      authorAr: 'إيكونوميك تايمز',
      authorTr: 'Economic Times'
    },
    {
      id: '3',
      title: 'Global Markets Eye Middle East Tension',
      titleAr: 'الأسواق العالمية ترقب التوترات المتزايدة في الشرق الأوسط',
      titleTr: 'Küresel Piyasalar Orta Doğu Gerilimini Yakından İzliyor',
      excerpt: 'Precious metals seeing safe-haven demand as geopolitical shifts continue to dominate headlines...',
      excerptAr: 'تشهد المعادن الثمينة والسبائك طلباً متسارعاً كأصول ملاذ آمن مع استمرار التغيرات الجيوسياسية في تصدر واجهة الأخبار...',
      excerptTr: 'Jeopolitik değişimlerin manşetlerde yer almaya devam etmesiyle birlikte değerli metaller güvenli liman talebi görüyor...',
      category: 'Economy',
      categoryAr: 'الاقتصاد',
      categoryTr: 'Ekonomi',
      image: 'https://images.unsplash.com/photo-1579532537598-459ecdaf39cc?auto=format&fit=crop&q=80&w=800',
      publishedAt: '8 hours ago',
      publishedAtAr: 'قبل 8 ساعات',
      publishedAtTr: '8 saat önce',
      author: 'Global Finance',
      authorAr: 'غلوبال فاينانس',
      authorTr: 'Global Finance'
    }
  ],

  getInsights: (): MarketInsight[] => [
    {
      id: 'i1',
      type: 'bullish',
      typeAr: 'صعودي',
      typeTr: 'Boğa (Alıcı)',
      title: 'Support Found at $2,300',
      titleAr: 'العثور على دعم عند مستويات $2,300',
      titleTr: '2.300$`da Destek Bulundu',
      description: 'Gold has successfully tested the $2,300 level multiple times, showing strong buying interest.',
      descriptionAr: 'نجح الذهب في اختبار مستوى الدعم عند 2,300 دولار لعدة مرات، مما يعكس اهتماماً شرائياً قوياً من المستثمرين.',
      descriptionTr: 'Altın 2.300$ seviyesini birden fazla kez başarıyla test etti ve güçlü alıcı ilgisini ortaya koydu.',
      icon: 'TrendingUp'
    },
    {
      id: 'i2',
      type: 'neutral',
      typeAr: 'محايد',
      typeTr: 'Nötr (Bekle)',
      title: 'Consolidation Phase',
      titleAr: 'مرحلة التماسك والاستقرار العرضي',
      titleTr: 'Konsolidasyon (Dengeleme) Aşaması',
      description: 'The market is currently trading sideways as investors wait for next week\'s jobs report.',
      descriptionAr: 'يتداول السوق حالياً في اتجاه عرضي متماسك تزامناً مع ترقب المستثمرين لصدور تقرير الوظائف الهام في الأسبوع المقبل.',
      descriptionTr: 'Yatırımcılar önümüzdeki haftanın istihdam raporunu beklerken piyasada yatay bir seyir izleniyor.',
      icon: 'MoveHorizontal'
    },
    {
      id: 'i3',
      type: 'bearish',
      typeAr: 'هبوطي',
      typeTr: 'Ayı (Satıcı)',
      title: 'USD Index Strength',
      titleAr: 'قوة مؤشر الدولار الأمريكي (DXY)',
      titleTr: 'ABD Dolar Endeksi Gücü',
      description: 'A stronger dollar is putting temporary downward pressure on commodity prices globally.',
      descriptionAr: 'يتسبب صعود وقوة الدولار في فرض ضغوط هبوطية مؤقتة على أسعار السلع الأساسية والمعادن على مستوى العالم.',
      descriptionTr: 'Doların güçlenmesi, küresel olarak emtia fiyatları üzerinde geçici bir aşağı yönlü baskı oluşturuyor.',
      icon: 'TrendingDown'
    }
  ]
};
