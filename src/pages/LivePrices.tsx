import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'motion/react';
import { 
  TrendingUp, 
  TrendingDown, 
  Search, 
  Filter, 
  ArrowUpDown, 
  ChevronRight, 
  RefreshCw, 
  Bell, 
  Calculator, 
  Globe, 
  Zap, 
  CheckCircle,
  Clock, 
  Sparkles, 
  Info,
  CalendarDays,
  X,
  Smartphone,
  ChevronUp,
  SlidersHorizontal,
  Activity,
  Award,
  BookOpen,
  ArrowRight
} from 'lucide-react';
import { useStore } from '../store/useStore';
import { translations } from '../lib/translations';
import { GoldPurity, Currency, GoldMarketPrice } from '../types';
import { formatCurrency, cn } from '../lib/utils';
import { marketService, SUPPORTED_CURRENCIES } from '../services/marketService';
import { useGoldPrices } from '../hooks/useGoldPrices';
import { GoldTicker } from '../components/GoldTicker';
import { MarketWidget } from '../components/MarketWidget';
import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts';

// Custom interface to track blinking trends
interface PriceTrendState {
  [key: string]: 'up' | 'down' | 'same';
}

// Sparkline Component - renders a lightweight SVG mini trendline
const Sparkline: React.FC<{ trend: number[] }> = ({ trend }) => {
  const min = Math.min(...trend);
  const max = Math.max(...trend);
  const range = max - min || 1;
  const points = trend.map((v, i) => `${(i / (trend.length - 1)) * 60},${18 - ((v - min) / range) * 14}`).join(' ');
  const isUp = trend[trend.length - 1] >= trend[0];
  const color = isUp ? '#22c55e' : '#ef4444';
  
  return (
    <svg className="w-16 h-6 overflow-visible" viewBox="0 0 60 20">
      <polyline
        fill="none"
        stroke={color}
        strokeWidth="1.5"
        points={points}
      />
    </svg>
  );
};

export const LivePrices = () => {
  const navigate = useNavigate();
  const { currency, setCurrency, language } = useStore();
  const t = translations[language] || translations.en;
  
  // Real-time currency selector synched
  const [activeCurrency, setActiveCurrency] = useState<Currency>(currency);

  // Synchronize on currency change to/from global state
  useEffect(() => {
    setActiveCurrency(currency);
  }, [currency]);

  const [lastRefreshedAt, setLastRefreshedAt] = useState<string>(new Date().toLocaleTimeString());

  // Search and Category filters
  const [searchQuery, setSearchQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState<'all' | 'purities' | 'units'>('all');
  const [sortBy, setSortBy] = useState<'purity' | 'priceAsc' | 'priceDesc' | 'changeDesc'>('purity');

  // Trigger Action Modals state
  const [isCountryModalOpen, setIsCountryModalOpen] = useState(false);
  const [isReturnsModalOpen, setIsReturnsModalOpen] = useState(false);

  // Sparklines historical tracker
  const [sparklineData, setSparklineData] = useState<Record<string, number[]>>({
    '24K': [74.9, 75.1, 75.3, 75.0, 75.42],
    '22K': [68.5, 68.9, 69.2, 69.0, 69.15],
    '21K': [65.4, 65.8, 66.2, 65.9, 66.05],
    '18K': [55.9, 56.2, 56.8, 56.4, 56.62],
    'Ounce': [2330, 2345, 2355, 2340, 2345.5],
    'Pound': [598, 601, 605, 602, 603.20],
  });

  // Load prices using our secure, real-time backend-integrated Hook
  const { data, pricesList: prices, isLoading, error: apiError, isFallback, refetch } = useGoldPrices(activeCurrency);

  // Store previous prices for Up/Down trend detection visual flashes
  const [previousPrices, setPreviousPrices] = useState<Record<string, number>>({});
  const [priceFlashTrends, setPriceFlashTrends] = useState<PriceTrendState>({});

  // Sync pricing updates, generate sparkline data streams and trigger flashes on price movements
  useEffect(() => {
    if (prices.length === 0) return;

    // Detect positive/negative financial volatility shifts
    const trends: PriceTrendState = {};
    prices.forEach((newP) => {
      const prevBuyVal = previousPrices[newP.purity];
      if (prevBuyVal !== undefined) {
        if (newP.buyPrice > prevBuyVal) {
          trends[newP.purity] = 'up';
        } else if (newP.buyPrice < prevBuyVal) {
          trends[newP.purity] = 'down';
        } else {
          trends[newP.purity] = 'same';
        }
      } else {
        trends[newP.purity] = 'same';
      }
    });

    if (Object.keys(trends).length > 0) {
      setPriceFlashTrends(trends);
    }

    // Capture mapping for the next tick event-driven layout flash
    const prevMapping: Record<string, number> = {};
    prices.forEach((p) => {
      prevMapping[p.purity] = p.buyPrice;
    });
    setPreviousPrices(prevMapping);

    // Save running tick data history inside sparkline structures
    setSparklineData((prev) => {
      const next = { ...prev };
      prices.forEach((p) => {
        const arr = [...(next[p.purity] || [p.buyPrice])];
        arr.push(p.buyPrice);
        if (arr.length > 7) arr.shift(); // retain last 7 points
        next[p.purity] = arr;
      });
      return next;
    });

    setLastRefreshedAt(new Date().toLocaleTimeString());
  }, [prices]);

  // Pull initial is handled fully by useGoldPrices hook, removing old timers

  // Reset the red/green glowing flashes after 1.5 seconds back to normal
  useEffect(() => {
    const activeKeys = Object.keys(priceFlashTrends).filter(k => priceFlashTrends[k] !== 'same');
    if (activeKeys.length > 0) {
      const resetTimer = setTimeout(() => {
        const clearedTrends: PriceTrendState = {};
        Object.keys(priceFlashTrends).forEach((k) => {
          clearedTrends[k] = 'same';
        });
        setPriceFlashTrends(clearedTrends);
      }, 1500);
      return () => clearTimeout(resetTimer);
    }
  }, [priceFlashTrends]);


  // Historical interactive charts
  const [chartTimeframe, setChartTimeframe] = useState<'1D' | '1W' | '1M' | '1Y'>('1D');
  const historicalChartData = useMemo(() => {
    return marketService.getChartData(chartTimeframe).map((point) => ({
      ...point,
      // Adjust values for custom luxurious scale
      mockValue: point.value * (activeCurrency === 'USD' ? 1 : activeCategory === 'units' ? 1.05 : 1.02)
    }));
  }, [chartTimeframe, activeCategory, activeCurrency]);


  // Filter and Category Matching
  const filteredAndSortedPrices = useMemo(() => {
    let result = [...prices];

    // Search query match
    if (searchQuery.trim() !== '') {
      const q = searchQuery.toLowerCase();
      result = result.filter(p => p.purity.toLowerCase().includes(q));
    }

    // Category match
    if (activeCategory === 'purities') {
      result = result.filter(p => ['24K', '22K', '21K', '18K'].includes(p.purity));
    } else if (activeCategory === 'units') {
      result = result.filter(p => ['Ounce', 'Pound'].includes(p.purity));
    }

    // Sort matching
    if (sortBy === 'purity') {
      // Retain natural order
    } else if (sortBy === 'priceAsc') {
      result.sort((a, b) => a.buyPrice - b.buyPrice);
    } else if (sortBy === 'priceDesc') {
      result.sort((a, b) => b.buyPrice - a.buyPrice);
    } else if (sortBy === 'changeDesc') {
      result.sort((a, b) => Math.abs(b.change) - Math.abs(a.change));
    }

    return result;
  }, [prices, searchQuery, activeCategory, sortBy]);


  // Mini Market overview weights indices
  const statsOverview = useMemo(() => {
    const rates = marketService.getMarketStats(activeCurrency);
    return [
      { 
        name: language === 'ar' ? 'سعر الذهب الفوري المادي' : language === 'tr' ? 'Fiziki Altın Spotu' : 'Physical Gold Spot', 
        value: rates.gold, change: rates.changes.gold, unit: activeCurrency, isBull: rates.changes.gold >= 0 
      },
      { 
        name: language === 'ar' ? 'سعر الفضة الفوري' : language === 'tr' ? 'Gümüş Spot Külçe' : 'Silver Spot bullion', 
        value: rates.silver, change: rates.changes.silver, unit: activeCurrency, isBull: rates.changes.silver >= 0 
      },
      { 
        name: language === 'ar' ? 'البيتكوين (مباشر)' : language === 'tr' ? 'Bitcoin (BTC / Spot)' : 'Bitcoin (BTC / Spot)', 
        value: rates.bitcoin, change: rates.changes.bitcoin, unit: activeCurrency, isBull: rates.changes.bitcoin >= 0 
      },
      { 
        name: language === 'ar' ? 'خام برنت النفط' : language === 'tr' ? 'Brent Petrolü Spot' : 'Crude Brent Oil Spot', 
        value: rates.oil, change: rates.changes.oil, unit: activeCurrency, isBull: rates.changes.oil >= 0 
      },
      { 
        name: language === 'ar' ? 'مؤشر الدولار الأمريكي (DXY)' : language === 'tr' ? 'Sovereign USD Endeksi (DXY)' : 'Sovereign USD Index (DXY)', 
        value: rates.usdIndex, change: rates.changes.usdIndex, unit: 'Pts', isBull: rates.changes.usdIndex >= 0 
      }
    ];
  }, [activeCurrency, language]);


  // Country Comparison mock data
  const countryPricesList = useMemo(() => [
    { 
      country: language === 'ar' ? 'تركيا' : language === 'tr' ? 'Türkiye' : 'Turkey', 
      city: language === 'ar' ? 'البازار الكبير في اسطنبول' : language === 'tr' ? 'İstanbul Kapalıçarşı' : 'Istanbul Grand Bazaar', 
      price24K: 2465.10, flag: '🇹🇷', change: +0.68, market: 'Open' 
    },
    { 
      country: language === 'ar' ? 'الإمارات العربية المتحدة' : language === 'tr' ? 'Birleşik Arap Emirlikleri' : 'United Arab Emirates', 
      city: language === 'ar' ? 'سوق الذهب في دبي' : language === 'tr' ? 'Dubai Altın Çarşısı' : 'Dubai Gold Souk', 
      price24K: 2342.30, flag: '🇦🇪', change: +0.15, market: 'Open' 
    },
    { 
      country: language === 'ar' ? 'المملكة العربية السعودية' : language === 'tr' ? 'Suudi Arabistan' : 'Saudi Arabia', 
      city: language === 'ar' ? 'وسط الرياض المالي' : language === 'tr' ? 'Riyad Merkez' : 'Riyadh Central', 
      price24K: 2364.50, flag: '🇸🇦', change: -0.05, market: 'Open' 
    },
    { 
      country: language === 'ar' ? 'مصر' : language === 'tr' ? 'Mısır' : 'Egypt', 
      city: language === 'ar' ? 'سوق الصاغة بالقاهرة' : language === 'tr' ? 'Kahire Sayegh Çarşısı' : 'Cairo Sayegh Market', 
      price24K: 3085.00, flag: '🇪🇬', change: +2.10, market: 'Closed' 
    },
    { 
      country: language === 'ar' ? 'الولايات المتحدة' : language === 'tr' ? 'Amerika Birleşik Devletleri' : 'United States', 
      city: language === 'ar' ? 'بورصة نيويورك كومكس' : language === 'tr' ? 'New York Comex' : 'New York Comex', 
      price24K: 2345.50, flag: '🇺🇸', change: +0.02, market: 'Open' 
    },
    { 
      country: language === 'ar' ? 'المملكة المتحدة' : language === 'tr' ? 'Birleşik Krallık' : 'United Kingdom', 
      city: language === 'ar' ? 'رابطة سوق سبائك لندن' : language === 'tr' ? 'Londra Külçe Birliği' : 'London Bullion Association', 
      price24K: 2354.20, flag: '🇬🇧', change: -0.12, market: 'Closed' 
    },
  ], [language]);

  return (
    <div className="min-h-screen bg-[#030303] text-[#fbfbfb] selection:bg-gold-500 selection:text-black">
      
      {/* 24h Scrolling Ticker bar */}
      <GoldTicker currency={activeCurrency} />

      {/* Hero Section Container */}
      <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-10 max-w-7xl space-y-12 relative">
        
        {/* Luxury Glowing Orbs */}
        <div className="absolute top-0 left-1/4 -translate-y-1/2 w-[500px] h-[350px] bg-gold-500/5 blur-[125px] pointer-events-none rounded-full" />
        <div className="absolute top-1/3 right-1/4 w-96 h-96 bg-gold-400/5 blur-[120px] pointer-events-none rounded-full" />

        {/* 1. PAGE HEADER */}
        <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6 border-b border-white/5 pb-8 relative z-10">
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex items-center gap-2 px-3 py-1 bg-gold-500/10 border border-gold-500/20 text-gold-400 text-[10px] font-black uppercase tracking-[0.2em] rounded-full">
                <span className="w-1.5 h-1.5 rounded-full bg-green-500 animate-ping" />
                {language === 'ar' ? 'تغذية التحديث التلقائي متصلة' : language === 'tr' ? 'Canlı Güncelleme Akışı Bağlı' : 'Auto-refresh Feed Connected'}
              </div>
              <div className={cn(
                "inline-flex items-center gap-1.5 px-3 py-1 text-[10px] font-black uppercase tracking-wider rounded-full border",
                isFallback 
                  ? "bg-amber-500/10 border-amber-500/20 text-amber-400" 
                  : "bg-emerald-500/10 border-emerald-500/20 text-emerald-400"
              )}>
                {isFallback 
                  ? (language === 'ar' ? 'مزامنة تجريبية' : language === 'tr' ? 'Deneme Senkronize' : 'Simulated Sandbox') 
                  : (language === 'ar' ? 'اتصال مباشر نشط' : language === 'tr' ? 'Gerçek Zamanlı Bağlantı' : 'Real-time Live Feed')}
              </div>
            </div>
            <h1 className="text-4xl md:text-5xl lg:text-6xl font-black tracking-tight uppercase leading-none">
              {language === 'ar' ? 'أسعار الذهب' : language === 'tr' ? 'Canlı Altın Altın' : 'Live Gold'} <span className="gold-gradient-text">{language === 'ar' ? 'المباشرة' : language === 'tr' ? 'Fiyatları' : 'Prices'}</span>
            </h1>
            <p className="text-white/50 text-sm max-w-xl leading-relaxed">
              {t.hero_para}
            </p>

            {/* Error notifications if API goes down */}
            {apiError && (
              <p className="text-rose-400 text-xs font-bold bg-rose-500/10 border border-rose-500/20 px-3 py-1.5 rounded-lg inline-block">
                {language === 'ar' 
                  ? 'شبكة البث غير متصلة. تم الانتقال بسلاسة إلى مؤشر أسعار الذهب الافتراضي المحاكي.' 
                  : language === 'tr' 
                    ? 'Ağ Akışı Çevrimdışı. Standart sandbox fiyatlandırma indeksine sorunsuz bir şekilde geçiliyor.' 
                    : 'Network Stream Offline. Falling back smoothly to standard sandbox pricing index.'}
              </p>
            )}

            {/* Minor stats tags */}
            <div className="flex flex-wrap items-center gap-3 pt-1 text-[10px] font-bold text-white/40 uppercase tracking-widest">
              <span>{language === 'ar' ? 'مؤشر التغذية:' : language === 'tr' ? 'Veri Kaynağı:' : 'Feed Source:'} <span className="text-gold-400 font-extrabold">{data?.marketName || "Global Spot Index"}</span></span>
              <span>•</span>
              <span>{language === 'ar' ? 'حالة البث:' : language === 'tr' ? 'Yayın Durumu:' : 'Feed Status:'} <span className="text-emerald-400 font-extrabold">{data?.marketStatus || "LIVE"}</span></span>
              <span>•</span>
              <span>{language === 'ar' ? 'آخر تحديث:' : language === 'tr' ? 'Son Güncelleme:' : 'Updated:'} <span className="font-mono text-white/60">{lastRefreshedAt}</span></span>
            </div>

            {/* Bazaar Rate & Premium Details Panel */}
            {data && (
              <motion.div 
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                className="mt-4 p-4 rounded-2xl bg-gradient-to-r from-neutral-900 via-neutral-900/40 to-transparent border border-white/5 relative overflow-hidden"
              >
                <div className="absolute top-0 right-0 w-24 h-24 bg-gold-500/5 blur-xl rounded-full" />
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 font-sans text-xs">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                      <span className="font-black text-white uppercase tracking-wider">
                        {language === 'ar' ? 'تعديل الصاغة التقليدية' : language === 'tr' ? 'Geleneksel Piyasa Makası' : 'Traditional Bazaar Adjustments'}
                      </span>
                    </div>
                    <p className="text-white/45 text-[11px] leading-relaxed max-w-lg">
                      {language === 'ar' 
                        ? 'تخضع الأسعار لمعدلات ربط مخصصة، وفروقات فرق الشراء والبيع والصب (التقييم الفعلي للمصنوعات والصاغة) متطابقة مع أسواق البلد المحلية ومتاجر الذهب التقليدية.' 
                        : language === 'tr' 
                          ? 'Fiyatlar, Kapalıçarşı Harem Altın makas aralıkları ve kuyumculardaki işçilik farkları göz önünde bulundurularak yerelleştirilmiş formüllerle hesaplanır.' 
                          : 'Prices are calibrated dynamically using physical trade models, regional spot spreads, and jewelry assay charges matching regional markets.'}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 md:self-center shrink-0">
                    {data.adjustedExchangeRate && data.exchangeRate && (
                      <div className="bg-neutral-950 border border-white/10 px-3.5 py-2 rounded-xl text-left font-sans">
                        <div className="text-[9px] uppercase font-black text-white/40 tracking-wider">
                          {language === 'ar' ? 'سعر تداول الصاغة' : language === 'tr' ? 'Serbest Piyasa Döviz' : 'Bazaar Ex-Rate'}
                        </div>
                        <div className="text-sm font-black text-white font-mono mt-0.5">
                          1 USD = {data.adjustedExchangeRate} <span className="text-xs text-gold-500">{activeCurrency}</span>
                        </div>
                        <div className="text-[10px] text-white/30 font-medium">
                          ({language === 'ar' ? 'الرسمي:' : 'Official:'} {data.exchangeRate.toFixed(4)})
                        </div>
                      </div>
                    )}
                    {data.localPremiumPercent !== undefined && data.localPremiumPercent > 0 && (
                      <div className="bg-gold-500/10 border border-gold-500/20 px-3.5 py-2 rounded-xl text-left font-sans">
                        <div className="text-[9px] uppercase font-black text-gold-400 tracking-wider">
                          {language === 'ar' ? 'فرق السعر المحلي' : language === 'tr' ? 'Yerel Fiyat Farkı' : 'Bazaar Premium'}
                        </div>
                        <div className="text-sm font-black text-gold-400 mt-0.5">
                          +{data.localPremiumPercent.toFixed(2)}%
                        </div>
                        <div className="text-[10px] text-gold-400/50 font-medium">
                          {language === 'ar' ? 'محتسب على المعيار' : 'Calibrated markup'}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </motion.div>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-4 w-full lg:w-auto shrink-0">
            {/* Currency Selector (Bespoke Compact layout) */}
            <div className="flex items-center gap-1.5 bg-white/[0.03] border border-white/10 rounded-xl px-2.5 py-2">
              <span className="text-[9px] font-black uppercase text-white/40 tracking-wider">
                {language === 'ar' ? 'العملة:' : language === 'tr' ? 'BİRİM:' : 'UNIT:'}
              </span>
              <select 
                value={activeCurrency}
                onChange={(e) => {
                  const targetCurr = e.target.value as Currency;
                  setCurrency(targetCurr);
                  setActiveCurrency(targetCurr);
                }}
                className="bg-transparent text-gold-400 text-xs font-black uppercase tracking-widest outline-none cursor-pointer pr-1 max-w-[150px]"
              >
                {SUPPORTED_CURRENCIES.map((c) => (
                  <option key={c.code} value={c.code} className="bg-neutral-950 text-white">
                    {c.flag} {c.code}
                  </option>
                ))}
              </select>
            </div>

            {/* Manual Refresh Trigger button */}
            <button 
              onClick={() => refetch()}
              disabled={isLoading}
              className="px-4 py-3 bg-white/5 hover:bg-white/10 border border-white/10 rounded-xl text-xs font-extrabold uppercase tracking-widest text-[#fbfbfb] flex items-center justify-center gap-2 transition-all active:scale-95 disabled:opacity-50"
            >
              <RefreshCw size={12} className={cn("text-gold-400", isLoading && "animate-spin")} />
              {isLoading ? (language === 'ar' ? 'مزامنة...' : language === 'tr' ? 'Eşitleniyor...' : 'Syncing...') : (language === 'ar' ? 'تحديث الفوري' : language === 'tr' ? 'Yenile' : 'Refresh')}
            </button>

            {/* Link to Alert Creator */}
            <button 
              onClick={() => navigate('/alerts')}
              className="gold-gradient-bg text-black font-black uppercase tracking-widest text-xs px-6 py-3.5 rounded-xl flex items-center justify-center gap-1.5 hover:scale-[1.02] active:scale-95 transition-all shadow-xl shadow-gold-500/10"
            >
              <Bell size={13} className="stroke-[2.5]" />
              {t.setup_alerts}
            </button>
          </div>
        </div>

        {/* ===================== ADVANCED FILTER BAR ===================== */}
        <div className="bg-white/[0.02] border border-white/10 rounded-2xl p-4 md:p-5 flex flex-col md:flex-row gap-4 items-center justify-between relative z-10 backdrop-blur-xl">
          {/* Left search */}
          <div className="relative w-full md:max-w-xs">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-white/30" size={15} />
            <input 
              type="text" 
              placeholder={language === 'ar' ? 'البحث عن الأصول والعيارات...' : language === 'tr' ? 'Varlıkları ara (örn. 24K, ons)...' : 'Search assets (e.g. 24K, ounce)...'}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-black/40 border border-white/5 rounded-xl py-2.5 pl-10 pr-4 text-xs font-medium outline-none focus:border-gold-500 placeholder-white/25 transition-colors"
            />
          </div>

          {/* Center Category Selector Buttons */}
          <div className="flex overflow-x-auto scrollbar-none whitespace-nowrap bg-black/30 border border-white/5 p-1 rounded-xl w-full md:w-auto justify-start md:justify-start gap-1">
            {[
              { id: 'all', label: language === 'ar' ? 'جميع المؤشرات' : language === 'tr' ? 'Tüm Endeksler' : 'All Indices' },
              { id: 'purities', label: language === 'ar' ? 'العيارات والنقاء' : language === 'tr' ? 'Saflık Dereceleri' : 'Purity Grades' },
              { id: 'units', label: language === 'ar' ? 'السبائك والأوزان' : language === 'tr' ? 'Külçeler ve Ons/Lira' : 'Bullion (Oz/Pound)' }
            ].map(tab => (
              <button
                key={tab.id}
                onClick={() => setActiveCategory(tab.id as any)}
                className={cn(
                  "px-4 py-2 text-[10px] uppercase tracking-wider font-extrabold rounded-lg transition-all shrink-0",
                  activeCategory === tab.id 
                    ? "bg-gold-500/10 text-gold-400 border border-gold-500/15" 
                    : "text-white/40 hover:text-white"
                )}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* Right Sort selector */}
          <div className="flex items-center gap-2 w-full md:w-auto justify-end">
            <div className="flex items-center gap-1.5 bg-black/20 border border-white/5 px-3 py-2 rounded-xl text-xs">
              <ArrowUpDown size={12} className="text-white/45" />
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as any)}
                className="bg-transparent text-[10px] font-black uppercase text-gold-400 tracking-wider outline-none cursor-pointer"
              >
                <option value="purity">{language === 'ar' ? 'ترتيب حسب الفئة' : language === 'tr' ? 'Kategoriye Göre' : 'Sort by Category'}</option>
                <option value="priceDesc">{language === 'ar' ? 'السعر (الأعلى)' : language === 'tr' ? 'Fiyat (En Yüksek)' : 'Price (Highest)'}</option>
                <option value="priceAsc">{language === 'ar' ? 'السعر (الأقل)' : language === 'tr' ? 'Fiyat (En Düşük)' : 'Price (Lowest)'}</option>
                <option value="changeDesc">{language === 'ar' ? 'أكثر تطايراً' : language === 'tr' ? 'En Yüksek Volatilite' : 'Greatest Volatility'}</option>
              </select>
            </div>
          </div>
        </div>

        {/* Dual Main Content Grid: Table Area (LEFT) + Quick tools & Insights & Preview Charts (RIGHT) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start relative z-10">
          
          {/* LEFT 7 COLUMNS: THE MAIN LIVE PRICES TABLE */}
          <div className="lg:col-span-7 col-span-1 space-y-6">
            
            <div className="bg-gradient-to-br from-neutral-900/60 to-black/95 border border-white/10 rounded-2xl overflow-hidden shadow-2xl">
              
              {/* Header inside table */}
              <div className="p-5 border-b border-white/5 flex items-center justify-between bg-black/20">
                <div className="flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
                  <h3 className="text-sm font-black uppercase tracking-widest text-[#fbfbfb]">
                    {language === 'ar' ? 'أسعار الذهب الفورية المباشرة' : language === 'tr' ? 'Gerçek Zamanlı Altın Spot Matrisi' : 'Real-Time Gold spot matrix'}
                  </h3>
                </div>
                <div className="flex items-center gap-1.5 text-[8.5px] font-bold text-white/35 uppercase tracking-wider">
                  <Activity size={10} className="text-gold-500" />
                  {language === 'ar' ? 'الفارق المباشر: ~0.8%' : language === 'tr' ? 'Canlı Makas Aralığı: ~0.8%' : 'Live Spread: ~0.8%'}
                </div>
              </div>

              {/* Shimmer loading list when refreshing */}
              {isLoading ? (
                <div className="p-6 space-y-4">
                  {[...Array(6)].map((_, idx) => (
                    <div key={idx} className="h-16 bg-white/[0.01] border border-white/5 animate-pulse rounded-xl flex items-center justify-between px-4">
                      <div className="space-y-1 w-1/3">
                        <div className="h-3.5 bg-white/10 rounded w-1/2" />
                        <div className="h-2 bg-white/5 rounded w-1/3" />
                      </div>
                      <div className="h-4 bg-white/10 rounded w-1/4" />
                      <div className="h-4 bg-white/10 rounded w-1/4" />
                    </div>
                  ))}
                </div>
              ) : (
                /* RESPONSIVE TABLE (ENFORCING EXACTLY 3 VISIBLE COLUMNS ON SCREEN) */
                <div className="overflow-x-auto">
                  <table className="w-full text-start border-collapse table-fixed">
                    <thead>
                      <tr className="border-b border-white/5 text-[9.5px] font-black uppercase tracking-[0.25em] text-white/40 bg-black/40 sticky top-0 z-10">
                        <th className="text-start px-5 py-4 w-[38%] sm:w-[35%]">
                          {language === 'ar' ? 'نوع وحدة الذهب' : language === 'tr' ? 'Altın Birim Türü' : 'Gold Unit Type'}
                        </th>
                        <th className="px-5 py-4 w-[31%] text-right">
                          {language === 'ar' ? 'عرض الشراء' : language === 'tr' ? 'Alış Fiyatı' : 'Buy Offer'}
                        </th>
                        <th className="px-5 py-4 w-[31%] text-right">
                          {language === 'ar' ? 'طلب البيع' : language === 'tr' ? 'Satış Fiyatı' : 'Sell Bid'}
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/5">
                      {filteredAndSortedPrices.map((p) => {
                        const trend = priceFlashTrends[p.purity] || 'same';
                        const sparklineTrend = sparklineData[p.purity] || [p.buyPrice];
                        const isPos = p.change >= 0;

                        return (
                          <tr 
                            key={p.purity}
                            className={cn(
                              "group transition-all duration-300 relative",
                              trend === 'up' 
                                ? "bg-green-500/5" 
                                : trend === 'down' 
                                  ? "bg-red-500/5" 
                                  : "hover:bg-white/[0.02]"
                            )}
                          >
                            {/* Cell 1: Gold Type Grade */}
                            <td className="px-5 py-4 cursor-pointer">
                              <div className="flex flex-col gap-1">
                                <div className="flex items-center gap-2">
                                  <span className="text-xs font-black text-[#fbfbfb] tracking-tight transition-colors group-hover:text-gold-400 uppercase">
                                    {language === 'ar' 
                                      ? (p.purity === 'Ounce' ? 'أونصة الذهب' 
                                         : p.purity === 'Pound' ? 'جنيه الذهب' 
                                         : `ذهب عيار ${p.purity}`) 
                                      : language === 'tr' 
                                        ? (p.purity === 'Ounce' ? 'Ons Altın' 
                                           : p.purity === 'Pound' ? 'Altın Lira' 
                                           : `${p.purity} Altın`) 
                                        : `${p.purity} Gold`}
                                  </span>
                                  {/* Small indicator dot based on polarity */}
                                  <span className={cn(
                                    "w-1 h-1 rounded-full",
                                    isPos ? "bg-green-400" : "bg-red-400"
                                  )} />
                                </div>
                                
                                <div className="flex items-center gap-1">
                                  <span className="text-[8.5px] font-bold text-white/30 uppercase tracking-wider">
                                    {language === 'ar' ? 'مؤشرات الفارق' : language === 'tr' ? 'Makas Endeksleri' : 'Spread indices'}
                                  </span>
                                  <span className="hidden sm:inline-flex items-center gap-0.5 text-[7.5px] font-black text-white/45 uppercase bg-white/5 px-1.5 py-0.5 rounded ml-1 transition-all">
                                    {isPos ? "+" : ""}{p.change.toFixed(2)}%
                                  </span>
                                </div>
                              </div>
                            </td>

                            {/* Cell 2: BUY PRICE (Animated glow flash on fluctuate) */}
                            <td className="px-5 py-4 text-right">
                              <div className="inline-flex flex-col items-end">
                                <div className="flex items-center gap-1">
                                  {isPos ? (
                                    <TrendingUp size={10} className="text-green-400" />
                                  ) : (
                                    <TrendingDown size={10} className="text-red-400" />
                                  )}
                                  <span 
                                    className={cn(
                                      "text-xs md:text-sm font-black font-mono transition-all duration-500",
                                      trend === 'up' 
                                        ? "text-green-400 text-shadow-glow" 
                                        : trend === 'down' 
                                          ? "text-red-400 text-shadow-glow" 
                                          : "text-[#fbfbfb]"
                                    )}
                                  >
                                    {formatCurrency(p.buyPrice, activeCurrency)}
                                  </span>
                                </div>
                                <span className="text-[7.5px] font-black tracking-widest uppercase text-white/20">
                                  {language === 'ar' ? 'تسوية فورية' : language === 'tr' ? 'Anında Hesaplaşma' : 'Instant settlement'}
                                </span>
                              </div>
                            </td>

                            {/* Cell 3: SELL PRICE */}
                            <td className="px-5 py-4 text-right">
                              <div className="inline-flex flex-col items-end">
                                <span 
                                  className={cn(
                                    "text-xs md:text-sm font-black font-mono transition-all duration-500",
                                    trend === 'up' 
                                      ? "text-green-500" 
                                      : trend === 'down' 
                                        ? "text-red-500" 
                                        : "text-gold-400"
                                  )}
                                >
                                  {formatCurrency(p.sellPrice, activeCurrency)}
                                </span>
                                
                                <div className="flex items-center gap-1.5 mt-0.5 justify-end">
                                  {/* Render Sparkline trend indicators cleanly on tablets/desktops */}
                                  <div className="hidden md:block scale-90 origin-right">
                                    <Sparkline trend={sparklineTrend} />
                                  </div>
                                  <span className="text-[7.5px] font-black tracking-widest uppercase text-[#4ade80]/70 sm:hidden">
                                    {language === 'ar' ? 'سوق السيولة' : language === 'tr' ? 'Likidite Spotu' : 'Liquidity Spot'}
                                  </span>
                                </div>
                              </div>
                            </td>

                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}

              {/* Stale table check disclaimer */}
              <div className="p-4 border-t border-white/5 bg-black/40 flex flex-col sm:flex-row justify-between items-center gap-2 text-center sm:text-left">
                <p className="text-[9.5px] text-white/35 font-medium flex items-center gap-1.5">
                  <Clock size={11} className="text-gold-500" />
                  {language === 'ar' ? 'تقلب الأسعار بناءً على فروق أسعار بورصة لندن وكومكس المادية.' : language === 'tr' ? 'Fiyatlar Comex Londra fiziki spot makas aralığına göre dalgalanmaktadır.' : 'Prices fluctuated based on Comex London physical spot spreads.'}
                </p>
                <button 
                  onClick={() => setIsCountryModalOpen(true)}
                  className="text-[9.5px] text-gold-400 font-extrabold hover:underline uppercase tracking-wider flex items-center gap-1 focus:outline-none"
                >
                  <Globe size={11} /> {language === 'ar' ? 'مقارنة المراكز العالمية' : language === 'tr' ? 'Küresel Merkezleri Karşılaştır' : 'Compare Global Centers'}
                </button>
              </div>

            </div>

            {/* Smart Market Mini overview card row */}
            <div className="space-y-3 pt-2">
              <h4 className="text-[10px] font-black uppercase tracking-[0.25em] text-white/30 flex items-center gap-2">
                <span className="w-1.5 h-1.5 bg-gold-400 rounded-full" />
                {language === 'ar' ? 'مؤشرات السلع المتعددة' : language === 'tr' ? 'Çoklu Emtia Endeksleri' : 'Commodity Multi Indices'}
              </h4>
              <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
                {statsOverview.map((item) => (
                  <div key={item.name} className="bg-white/[0.01] border border-white/5 hover:border-gold-500/10 p-3 rounded-xl space-y-2 transition-all">
                    <p className="text-[7px] font-black text-white/40 uppercase tracking-widest line-clamp-1">{item.name}</p>
                    <p className="text-xs font-black font-mono text-white leading-none">
                      {item.value.toLocaleString(undefined, { maximumFractionDigits: 2 })}
                      <span className="text-[8px] text-white/30 ml-0.5">{item.unit}</span>
                    </p>
                    <div className={cn(
                      "text-[8.5px] font-black flex items-center gap-0.5",
                      item.isBull ? "text-green-400" : "text-red-400"
                    )}>
                      {item.isBull ? "▲" : "▼"}{item.change}%
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* QUICK ACTIONS ROW FOR A TRADINGVIEW COHESION */}
            <div className="bg-white/[0.02] border border-white/10 rounded-2xl p-4 space-y-3">
              <p className="text-[9px] font-black uppercase text-gold-400 tracking-[0.2em]">
                {language === 'ar' ? 'مجموعة أدوات التحليل السريع' : language === 'tr' ? 'Hızlı Analiz Araçları' : 'Quick analytical toolbelt'}
              </p>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                
                <button 
                  onClick={() => navigate('/alerts')}
                  className="bg-black/40 hover:bg-gold-500/15 border border-white/5 hover:border-gold-500/35 p-3 rounded-xl flex flex-col items-center justify-center text-center gap-1.5 transition-all text-white group"
                >
                  <Bell size={14} className="text-gold-500 transition-transform group-hover:scale-110" />
                  <span className="text-[9px] uppercase font-black tracking-widest">
                    {language === 'ar' ? 'إعداد التنبيهات' : language === 'tr' ? 'Alarm Kur' : 'Setup Alerts'}
                  </span>
                </button>

                <button 
                  onClick={() => navigate('/calculator')}
                  className="bg-black/40 hover:bg-gold-500/15 border border-white/5 hover:border-gold-500/35 p-3 rounded-xl flex flex-col items-center justify-center text-center gap-1.5 transition-all text-white group"
                >
                  <Calculator size={14} className="text-gold-500 transition-transform group-hover:scale-110" />
                  <span className="text-[9px] uppercase font-black tracking-widest font-sans">
                    {language === 'ar' ? 'حاسبة الذهب' : language === 'tr' ? 'Altın Hesaplayıcı' : 'Gold Calculator'}
                  </span>
                </button>

                <button 
                  onClick={() => setIsCountryModalOpen(true)}
                  className="bg-black/40 hover:bg-gold-500/15 border border-white/5 hover:border-gold-500/35 p-3 rounded-xl flex flex-col items-center justify-center text-center gap-1.5 transition-all text-white group"
                >
                  <Globe size={14} className="text-gold-500 transition-transform group-hover:scale-110" />
                  <span className="text-[9px] uppercase font-black tracking-widest">
                    {language === 'ar' ? 'مقارنة الدول' : language === 'tr' ? 'Ülkeleri Karşılaştır' : 'Compare Lands'}
                  </span>
                </button>

                <button 
                  onClick={() => setIsReturnsModalOpen(true)}
                  className="bg-black/40 hover:bg-gold-500/15 border border-white/5 hover:border-gold-500/35 p-3 rounded-xl flex flex-col items-center justify-center text-center gap-1.5 transition-all text-white group"
                >
                  <CalendarDays size={14} className="text-gold-500 transition-transform group-hover:scale-110" />
                  <span className="text-[9px] uppercase font-black tracking-widest">
                    {language === 'ar' ? 'العوائد التاريخية' : language === 'tr' ? 'Tarihsel Getiriler' : 'Historical Yields'}
                  </span>
                </button>

              </div>
            </div>

          </div>


          {/* RIGHT 5 COLUMNS: INTERACTIVE CHART PREVIEW + INSIGHTS */}
          <div className="lg:col-span-5 col-span-1 space-y-6">
            
            {/* HISTORICAL CHART CONTAINER */}
            <div className="bg-[#0c0c0c] border border-white/10 rounded-2xl p-5 md:p-6 space-y-5 shadow-2xl relative overflow-hidden">
              
              <div className="flex items-center justify-between border-b border-white/5 pb-4">
                <div>
                  <h4 className="text-xs font-black uppercase text-gold-400 tracking-widest flex items-center gap-2">
                    <Activity size={12} className="animate-pulse" />
                    {language === 'ar' ? 'مؤشر الذهب' : language === 'tr' ? 'Tarihsel Altın Endeksi' : 'Historic Bullion Index'}
                  </h4>
                  <p className="text-[9px] text-[#fbfbfb]/45 uppercase font-medium mt-0.5">
                    {language === 'ar' ? 'معيار رسم القيمة الفورية' : language === 'tr' ? 'Spot değer grafik kıyaslaması' : 'Spot value charting benchmark'}
                  </p>
                </div>

                {/* Timeframe selector pill */}
                <div className="flex bg-black border border-white/5 p-0.5 rounded-lg">
                  {['1D', '1W', '1M', '1Y'].map((tf) => (
                    <button
                      key={tf}
                      onClick={() => setChartTimeframe(tf as any)}
                      className={cn(
                        "px-2.5 py-1 text-[8px] font-black uppercase rounded tracking-wide transition-all",
                        chartTimeframe === tf 
                          ? "bg-gold-500 text-black font-extrabold" 
                          : "text-white/40 hover:text-white"
                      )}
                    >
                      {tf}
                    </button>
                  ))}
                </div>
              </div>

              {/* Recharts Area AreaChart */}
              <div className="h-[210px] w-full font-mono text-xs">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={historicalChartData}>
                    <defs>
                      <linearGradient id="goldIndexGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#ffe69c" stopOpacity={0.25} />
                        <stop offset="95%" stopColor="#d4af37" stopOpacity={0.0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.03)" />
                    <XAxis 
                      dataKey="time" 
                      axisLine={false}
                      tickLine={false}
                      tick={{ fill: 'rgba(255,255,255,0.3)', fontSize: 8, fontWeight: 'bold' }}
                    />
                    <YAxis 
                      domain={['auto', 'auto']}
                      axisLine={false}
                      tickLine={false}
                      tick={{ fill: 'rgba(255,255,255,0.3)', fontSize: 8, fontWeight: 'bold' }}
                    />
                    <Tooltip 
                      contentStyle={{
                        backgroundColor: '#0c0c0c',
                        border: '1px solid rgba(255,255,255,0.1)',
                        borderRadius: '10px',
                        fontSize: '10px',
                        fontWeight: 'bold',
                        color: '#fbfbfb'
                      }}
                      itemStyle={{ color: '#d4af37' }}
                      formatter={(val: number) => [
                        `${val.toFixed(2)} ${activeCurrency}`, 
                        language === 'ar' ? 'قيمة المؤشر' : language === 'tr' ? 'Endeks Değeri' : 'Index Value'
                      ]}
                    />
                    <Area 
                      type="monotone" 
                      dataKey="mockValue" 
                      stroke="#d4af37" 
                      strokeWidth={2}
                      fillOpacity={1} 
                      fill="url(#goldIndexGrad)" 
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>

              {/* Core analytics index points summary */}
              <div className="grid grid-cols-2 gap-3 pt-3 border-t border-white/5 text-center">
                <div className="bg-black/30 p-2.5 rounded-xl border border-white/5">
                  <span className="text-[7.5px] font-black uppercase text-white/35 tracking-wider block">
                    {language === 'ar' ? 'أدنى سعر تقديري' : language === 'tr' ? 'Tahmini Minimum Spot' : 'Estimated Min Spot'}
                  </span>
                  <span className="text-xs font-black font-mono text-white mt-0.5 inline-block">
                    {formatCurrency(historicalChartData.reduce((min, p) => p.mockValue < min ? p.mockValue : min, historicalChartData[0]?.mockValue || 0), activeCurrency)}
                  </span>
                </div>
                <div className="bg-black/30 p-2.5 rounded-xl border border-white/5">
                  <span className="text-[7.5px] font-black uppercase text-gold-400 tracking-wider block">
                    {language === 'ar' ? 'أقصى سعر تقديري' : language === 'tr' ? 'Tahmini Maksimum Spot' : 'Estimated Max Spot'}
                  </span>
                  <span className="text-xs font-black font-mono text-gold-400 mt-0.5 inline-block">
                    {formatCurrency(historicalChartData.reduce((max, p) => p.mockValue > max ? p.mockValue : max, 0), activeCurrency)}
                  </span>
                </div>
              </div>

            </div>

            {/* AI SMART MARKET INSIGHT COMMENTARY (FINTECH STYLED) */}
            <div className="space-y-4">
              <div className="flex items-center gap-1.5 font-black uppercase text-[#fbfbfb] text-xs tracking-widest pl-1">
                <Sparkles size={11} className="text-gold-500 animate-spin" />
                <span>
                  {language === 'ar' ? 'رؤى السوق الذكية الماكرو' : language === 'tr' ? 'Yapay Zeka Akıllı Makro Öngörüleri' : 'AI Smart Macro Insights'}
                </span>
              </div>

              <div className="space-y-3">
                
                {/* Insight 1 */}
                <div className="bg-white/[0.01] hover:bg-white/[0.02] border border-white/5 rounded-2xl p-4 flex gap-3.5 transition-all">
                  <div className="w-8 h-8 rounded-lg bg-green-500/10 border border-green-500/20 text-green-400 flex items-center justify-center shrink-0 mt-0.5 text-xs font-black font-mono">
                    ▲
                  </div>
                  <div className="space-y-1">
                    <h5 className="text-xs font-black uppercase tracking-tight text-white">
                      {language === 'ar' ? 'الذهب يحتفظ بنطاق صعودي قوي جداً' : language === 'tr' ? 'Altın aşırı yükseliş eğilimini koruyor' : 'Gold holds extremely bullish bounds'}
                    </h5>
                    <p className="text-[10px] text-white/40 leading-relaxed font-medium">
                      {language === 'ar' 
                        ? 'تدعم حدود اختبار التماسك العرضي بالقرب من المعايير الحاسمة استمرار الاهتمام بحجم التداول الفعلي.' 
                        : language === 'tr' 
                          ? 'Kritik parametrelerin yakınındaki yatay konsolide pazar sınırları, fiziki hacim ilgisini desteklemektedir.' 
                          : 'Sideway consolidation test boundaries near crucial parameters support sustained physical volume interest.'}
                    </p>
                  </div>
                </div>

                {/* Insight 2 */}
                <div className="bg-white/[0.01] hover:bg-white/[0.02] border border-white/5 rounded-2xl p-4 flex gap-3.5 transition-all">
                  <div className="w-8 h-8 rounded-lg bg-gold-400/10 border border-gold-400/20 text-gold-400 flex items-center justify-center shrink-0 mt-0.5 text-xs font-black">
                    ⚡
                  </div>
                  <div className="space-y-1">
                    <h5 className="text-xs font-black uppercase tracking-tight text-white">
                      {language === 'ar' ? 'تم الكشف عن مؤشر زخم قوي' : language === 'tr' ? 'Güçlü Momentum Göstergesi algılandı' : 'Strong Momentum Indicator detected'}
                    </h5>
                    <p className="text-[10px] text-white/40 leading-relaxed font-medium">
                      {language === 'ar' 
                        ? 'مؤشرات عقود الذهب الآجلة في كومكس تلمح إلى تسوية طلبات سيولة ضخمة ترقباً لإعلانات أسعار الفائدة الوشيكة.' 
                        : language === 'tr' 
                          ? 'Comex altın vadeli işlem parametreleri, yaklaşan merkez bankası faiz kararlarında büyük hacimli işlemlerin gerçekleşeceğine işaret ediyor.' 
                          : 'Comex gold futures parameters hint massive liquid order settlement flags on imminent central bank interest announcements.'}
                    </p>
                  </div>
                </div>

                {/* Insight 3 */}
                <div className="bg-white/[0.01] hover:bg-white/[0.02] border border-white/5 rounded-2xl p-4 flex gap-3.5 transition-all">
                  <div className="w-8 h-8 rounded-lg bg-red-400/10 border border-red-400/20 text-red-400 flex items-center justify-center shrink-0 mt-0.5 text-xs font-black">
                    ▼
                  </div>
                  <div className="space-y-1">
                    <h5 className="text-xs font-black uppercase tracking-tight text-white">
                      {language === 'ar' ? 'ضعف الدولار يعزز جاذبية أسعار الذهب' : language === 'tr' ? 'Zayıf Dolar altın fiyatlarını destekliyor' : 'USD Sovereign weakness boosts rates'}
                    </h5>
                    <p className="text-[10px] text-white/40 leading-relaxed font-medium">
                      {language === 'ar' 
                        ? 'تضع مؤشرات الديون السيادية ضغطاً مستمراً على العملات الاحتيارطية الرئيسية، مما يعزز جاذبية الذهب كأداة تحوط.' 
                        : language === 'tr' 
                          ? 'Sovereign borç endeksleri ana rezerv para birimleri üzerinde baskı oluşturarak altının cazibesini artırmaya devam ediyor.' 
                          : 'Sovereign debt indices put sustained strategic pressure on major reserve currencies, enhancing bullion appeal.'}
                    </p>
                  </div>
                </div>

              </div>
            </div>

          </div>

        </div>

      </div>

      {/* ===================== MODAL 1: COMPARE COUNTRIES POPUP ===================== */}
      <AnimatePresence>
        {isCountryModalOpen && (
          <>
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsCountryModalOpen(false)}
              className="fixed inset-0 bg-black/85 backdrop-blur-md z-[100]" 
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-full max-w-2xl z-[110] p-4 outline-none"
            >
              <div className="bg-[#0b0b0b] border border-gold-500/20 rounded-2xl p-6 md:p-8 space-y-6 shadow-2xl relative overflow-hidden">
                <div className="flex justify-between items-center border-b border-white/5 pb-4">
                  <div>
                    <h3 className="text-lg font-black uppercase tracking-tight text-white flex items-center gap-2">
                      <Globe className="text-gold-500 animate-pulse" size={18} />
                      {language === 'ar' ? 'مصفوفة مقارنة الذهب العالمية' : language === 'tr' ? 'Küresel Altın Karşılaştırma Matrisi' : 'Global Gold Comparison Matrix'}
                    </h3>
                    <p className="text-[9.5px] text-white/40 uppercase font-black tracking-widest">
                      {language === 'ar' ? 'فروق أسعار الذهب الكبرى عبر قطاعات التجارة العالمية الرئيسية' : language === 'tr' ? 'Birincil küresel ticaret sektörlerindeki büyük altın marjları' : 'Grand gold spreads across primary global trade sectors'}
                    </p>
                  </div>
                  <button 
                    onClick={() => setIsCountryModalOpen(false)} 
                    className="w-8 h-8 rounded-lg bg-white/5 flex items-center justify-center text-white/40 hover:text-white hover:bg-white/10 transition-all outline-none"
                  >
                    <X size={16} />
                  </button>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-start">
                    <thead>
                      <tr className="border-b border-white/5 text-[9px] font-black uppercase tracking-wider text-white/35">
                        <th className="text-start py-2.5">
                          {language === 'ar' ? 'وحدة المنطقة' : language === 'tr' ? 'Bölge Birimi' : 'Region Unit'}
                        </th>
                        <th className="py-2.5 text-right">
                          {language === 'ar' ? 'سعر غرام عيار 24 (USD) التقديري' : language === 'tr' ? 'Tahmini 24K Gram (USD)' : 'Est. 24K Gram (USD)'}
                        </th>
                        <th className="py-2.5 text-right">
                          {language === 'ar' ? 'مكاسب الفارق' : language === 'tr' ? 'Fark Kazancı' : 'Spread Gain'}
                        </th>
                        <th className="py-2.5 text-right">
                          {language === 'ar' ? 'ساعات العمل' : language === 'tr' ? 'Piyasa Saatleri' : 'Market Hours'}
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/5 font-medium text-xs">
                      {countryPricesList.map((c) => (
                        <tr key={c.country} className="hover:bg-white/[0.02]">
                          <td className="py-3.5 flex items-center gap-3">
                            <span className="text-xl leading-none">{c.flag}</span>
                            <div>
                              <p className="font-extrabold text-white uppercase text-[10px] tracking-tight">{c.country}</p>
                              <p className="text-[8px] text-white/30 uppercase font-bold">{c.city}</p>
                            </div>
                          </td>
                          <td className="py-3.5 text-right font-mono font-black text-white">
                            {formatCurrency(c.price24K, 'USD')}
                          </td>
                          <td className={cn(
                            "py-3.5 text-right font-bold text-[10px]",
                            c.change >= 0 ? "text-green-400" : "text-red-400"
                          )}>
                            {c.change >= 0 ? "+" : ""}{c.change}%
                          </td>
                          <td className="py-3.5 text-right">
                            <span className={cn(
                              "text-[8px] font-black px-1.5 py-0.5 rounded tracking-widest uppercase",
                              c.market === 'Open' ? "bg-green-500/10 text-green-400" : "bg-white/5 text-white/45"
                            )}>
                              {c.market === 'Open' ? (language === 'ar' ? 'مفتوح' : language === 'tr' ? 'Açık' : 'Open') : (language === 'ar' ? 'مغلق' : language === 'tr' ? 'Kapalı' : 'Closed')}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <div className="flex gap-3 pt-2">
                  <button 
                    onClick={() => setIsCountryModalOpen(false)}
                    className="w-full py-3 rounded-xl bg-white/5 border border-white/5 hover:bg-white/10 text-xs font-black uppercase text-white tracking-widest leading-none outline-none transition-all"
                  >
                    {language === 'ar' ? 'إغلاق المقارنة' : language === 'tr' ? 'Karşılaştırmayı Kapat' : 'Close Comparison'}
                  </button>
                </div>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* ===================== MODAL 2: HISTORICAL GOLD RETURNS SIMULATOR DIALOG ===================== */}
      <AnimatePresence>
        {isReturnsModalOpen && (
          <>
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsReturnsModalOpen(false)}
              className="fixed inset-0 bg-black/85 backdrop-blur-md z-[100]" 
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-full max-w-md z-[110] p-4 outline-none"
            >
              <div className="bg-[#0b0b0b] border border-gold-500/20 rounded-2xl p-6 md:p-8 space-y-6 shadow-2xl relative overflow-hidden">
                <div className="flex justify-between items-center border-b border-white/5 pb-4">
                  <div>
                    <h3 className="text-base font-black uppercase tracking-tight text-white flex items-center gap-2">
                      <CalendarDays className="text-gold-500 animate-pulse" size={16} />
                      {language === 'ar' ? 'تدقيق العوائد التاريخية' : language === 'tr' ? 'Tarihsel Getiri Denetimi' : 'Historical Returns Audit'}
                    </h3>
                    <p className="text-[9px] text-[#fbfbfb]/40 uppercase font-black tracking-widest">
                      {language === 'ar' ? 'مكاسب السبائك السنوية المركبة عبر جداول التضخم الفعلي' : language === 'tr' ? 'Enflasyon endeks zaman çizelgelerinde Külçe CAGR kazançları' : 'Bullion CAGR gains across inflation index timelines'}
                    </p>
                  </div>
                  <button 
                    onClick={() => setIsReturnsModalOpen(false)} 
                    className="w-8 h-8 rounded-lg bg-white/5 flex items-center justify-center text-white/40 hover:text-white hover:bg-white/10 transition-all outline-none"
                  >
                    <X size={16} />
                  </button>
                </div>

                <div className="space-y-4 text-xs">
                  <p className="text-white/40 leading-relaxed text-[10.5px] font-medium">
                    {language === 'ar' 
                      ? 'العوائد السنوية المركبة للسبائك المادية تتجاوز باستمرار معدلات طباعة الأوراق النقدية للبنوك المركزية.' 
                      : language === 'tr' 
                        ? 'Fiziki külçe altının yıllık birleşik getirisi, merkez bankalarının nakit basma ortalamalarını istikrarlı bir şekilde geride bıraktı.' 
                        : 'The compound annual returns of physical bullion consistently outpaced central bank cash printing averages.'}
                  </p>

                  <div className="space-y-3">
                    {/* Return Metric 1 */}
                    <div className="bg-black/30 p-3.5 rounded-xl border border-white/5 flex justify-between items-center">
                      <div>
                        <p className="font-extrabold text-white uppercase text-[10px]">
                          {language === 'ar' ? 'منذ عام 2024 (سنتان)' : language === 'tr' ? "2024'ten Beri (2 Yıl)" : 'Since 2024 (2 Years)'}
                        </p>
                        <p className="text-[8px] text-white/30 uppercase font-bold">
                          {language === 'ar' ? 'عائد المدى القصير' : language === 'tr' ? 'Kısa vadeli getiri' : 'Short range yield'}
                        </p>
                      </div>
                      <span className="text-sm font-black text-green-400 font-mono">+11.4% ROI</span>
                    </div>

                    {/* Return Metric 2 */}
                    <div className="bg-black/30 p-3.5 rounded-xl border border-white/5 flex justify-between items-center">
                      <div>
                        <p className="font-extrabold text-white uppercase text-[10px]">
                          {language === 'ar' ? 'منذ عام 2020 (6 سنوات)' : language === 'tr' ? "2020'den Beri (6 Yıl)" : 'Since 2020 (6 Years)'}
                        </p>
                        <p className="text-[8px] text-white/30 uppercase font-bold">
                          {language === 'ar' ? 'تحوط سيولة الجائحة' : language === 'tr' ? 'Pandemi likidite güvenli limanı' : 'Pandemic liquidity hedge'}
                        </p>
                      </div>
                      <span className="text-sm font-black text-green-400 font-mono">+53.8% ROI</span>
                    </div>

                    {/* Return Metric 3 */}
                    <div className="bg-black/30 p-3.5 rounded-xl border border-white/5 flex justify-between items-center">
                      <div>
                        <p className="font-extrabold text-white uppercase text-[10px]">
                          {language === 'ar' ? 'منذ عام 2015 (11 سنة)' : language === 'tr' ? "2015'ten Beri (11 Yıl)" : 'Since 2015 (11 Years)'}
                        </p>
                        <p className="text-[8px] text-white/30 uppercase font-bold">
                          {language === 'ar' ? 'مركب أصول طويل الأمد' : language === 'tr' ? 'Uzun vadeli birleşik varlık' : 'Long term asset compound'}
                        </p>
                      </div>
                      <span className="text-sm font-black text-green-400 font-mono">+104.1% ROI</span>
                    </div>
                  </div>

                  <div className="pt-3 border-t border-white/5 text-center">
                    <button 
                      onClick={() => {
                        setIsReturnsModalOpen(false);
                        navigate('/calculator');
                      }}
                      className="text-[9.5px] font-black uppercase text-gold-400 tracking-wider hover:underline flex items-center gap-1.5 mx-auto outline-none border-none bg-transparent"
                    >
                      {language === 'ar' ? 'ابدأ حاسبة محاكاة السفر عبر الزمن والمستقبل' : language === 'tr' ? 'Tarihsel Yolculuk Simülatörünü Başlat' : 'Launch History Travel Simulator'} <ArrowRight size={11} />
                    </button>
                  </div>
                </div>

                <div className="flex gap-3 pt-2">
                  <button 
                    onClick={() => setIsReturnsModalOpen(false)}
                    className="w-full py-3 rounded-xl bg-white/5 border border-white/5 hover:bg-white/10 text-xs font-black uppercase text-white tracking-widest leading-none outline-none transition-all"
                  >
                    {language === 'ar' ? 'إغلاق' : language === 'tr' ? 'Kapat' : 'Close'}
                  </button>
                </div>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

    </div>
  );
};
