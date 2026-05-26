import { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'motion/react';
import { 
  ArrowRight, 
  ArrowUpRight, 
  Bell, 
  ShieldCheck, 
  Zap, 
  Globe,
  ChartBar,
  TrendingUp,
  TrendingDown,
  Activity
} from 'lucide-react';
import { NewsCard } from '../components/NewsCard';
import { InsightCard } from '../components/InsightCard';
import { marketService, SUPPORTED_CURRENCIES, CURRENCY_RATES } from '../services/marketService';
import { useStore } from '../store/useStore';
import { translations } from '../lib/translations';
import { formatCurrency, cn } from '../lib/utils';
import { useGoldPrices } from '../hooks/useGoldPrices';
import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts';

export const Home = () => {
  const { currency, setCurrency, language } = useStore();
  const t = translations[language] || translations.en;

  // Use consolidated real-time server computations
  const { pricesList: prices, isLoading, isFallback } = useGoldPrices(currency);

  const [activeTimeframe, setActiveTimeframe] = useState<'1D' | '1W' | '1M' | '1Y'>('1D');
  
  const currencyRate = useMemo(() => {
    return CURRENCY_RATES[currency] || 1;
  }, [currency]);

  const chartData = useMemo(() => {
    return marketService.getChartData(activeTimeframe).map((point) => ({
      ...point,
      value: point.value * currencyRate
    }));
  }, [activeTimeframe, currencyRate]);

  const [news, setNews] = useState(marketService.getNews());
  const [insights, setInsights] = useState(marketService.getInsights());
  const [lastUpdated, setLastUpdated] = useState(new Date());

  const ounceSpotPrice = useMemo(() => {
    return prices.find(p => p.purity === 'Ounce')?.buyPrice || 2345.50;
  }, [prices]);

  const minSpotVal = useMemo(() => {
    if (!chartData || chartData.length === 0) return 0;
    return Math.min(...chartData.map(d => d.value));
  }, [chartData]);

  const maxSpotVal = useMemo(() => {
    if (!chartData || chartData.length === 0) return 0;
    return Math.max(...chartData.map(d => d.value));
  }, [chartData]);

  // Sync lastUpdated whenever prices list changes
  useEffect(() => {
    if (prices.length > 0) {
      setLastUpdated(new Date());
    }
  }, [prices]);

  const container = {
    hidden: { opacity: 0 },
    show: {
      opacity: 1,
      transition: {
        staggerChildren: 0.1
      }
    }
  };

  const item = {
    hidden: { opacity: 0, y: 20 },
    show: { opacity: 1, y: 0 }
  };

  return (
    <div className="space-y-12">
      {/* Hero Section */}
      <section className="relative pt-20 pb-32 overflow-hidden border-b border-white/5">
        {/* Background Gradients */}
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full h-[600px] bg-gold-500/5 blur-[120px] pointer-events-none rounded-full" />
        <div className="absolute -top-32 -right-32 w-96 h-96 bg-gold-500/10 blur-[100px] pointer-events-none rounded-full" />

        <div className="container mx-auto px-8 relative">
          <div className="max-w-4xl mx-auto text-center space-y-10">
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/5 border border-white/10 text-gold-500 text-[10px] font-black uppercase tracking-[0.2em]"
            >
              <span className="w-2 h-2 bg-gold-500 rounded-full animate-pulse" />
              {t.hero_badge}
            </motion.div>
            
            <motion.h1 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="text-5xl md:text-7xl lg:text-8xl font-black tracking-tighter leading-[0.9] text-white uppercase"
            >
              {t.hero_title_part1} <br /> <span className="gold-gradient-text">{t.hero_title_part2}</span>
            </motion.h1>

            <motion.p 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 }}
              className="text-white/50 text-lg md:text-xl max-w-2xl mx-auto font-medium"
            >
              {t.hero_para}
            </motion.p>

            <motion.div 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
              className="flex flex-col sm:flex-row items-center justify-center gap-6 pt-6"
            >
              <Link to="/charts" className="gold-gradient-bg text-black px-10 py-4 rounded-xl font-black uppercase tracking-widest text-xs shadow-2xl shadow-gold-500/20 hover:scale-105 transition-all flex items-center gap-2 group">
                {t.view_analytics}
                <ArrowRight size={16} className="group-hover:translate-x-1 transition-transform" />
              </Link>
              <Link to="/alerts" className="bg-white/5 border border-white/10 px-10 py-4 rounded-xl font-black uppercase tracking-widest text-xs hover:bg-white/[0.08] transition-colors flex items-center gap-2 text-white/70">
                <Bell size={16} className="text-gold-500" />
                {t.setup_alerts}
              </Link>
            </motion.div>
          </div>
        </div>
      </section>

      {/* Spot Prices Table Section */}
      <section className="container mx-auto px-8 -mt-20 relative z-10">
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="bg-white/[0.03] backdrop-blur-2xl border border-white/10 rounded-3xl shadow-2xl overflow-hidden"
        >
          <div className="p-6 md:p-8 border-b border-white/5 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <h2 className="text-xl md:text-2xl font-black uppercase tracking-tight text-white flex items-center gap-3">
                <span className="w-1.5 h-6 bg-gold-500 rounded-full" />
                {t.purity_pricing_table}
              </h2>
              <div className="flex items-center gap-2 mt-1">
                <span className="w-2 h-2 bg-green-500 rounded-full animate-pulse" />
                <p className="text-white/40 text-[10px] font-bold uppercase tracking-[0.2em]">
                  {language === 'ar' ? 'تحديث حي ومباشر • تغذية السوق العالمية' : language === 'tr' ? 'Canlı Güncelleme • Küresel Piyasa Verisi' : 'Live Update • Global Market Feed'}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-3">
               <select 
                 value={currency}
                 onChange={(e) => setCurrency(e.target.value as any)}
                 className="px-3 py-1.5 bg-white/5 rounded-lg border border-white/10 text-gold-500 text-[10px] font-black uppercase tracking-widest outline-none focus:border-gold-500 transition-colors cursor-pointer max-w-[150px]"
               >
                 {SUPPORTED_CURRENCIES.map(c => (
                   <option key={c.code} value={c.code} className="bg-surface-950 text-white">
                     {c.flag} {c.code} {language === 'ar' ? `(${c.labelAr})` : ''}
                   </option>
                 ))}
               </select>
               <div className="text-[10px] font-bold text-white/30 uppercase tracking-widest hidden sm:block">
                 {lastUpdated.toLocaleTimeString()}
               </div>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-start border-collapse md:min-w-full">
              <thead className="sticky top-0 bg-surface-950/80 backdrop-blur-md z-10">
                <tr>
                  <th className="text-start px-3 md:px-8 py-4 md:py-5 text-[8px] md:text-[10px] font-black uppercase tracking-[0.1em] md:tracking-[0.3em] text-white/40 border-b border-white/5">{t.purity_grade}</th>
                  <th className="px-2 md:px-8 py-4 md:py-5 text-[8px] md:text-[10px] font-black uppercase tracking-[0.1em] md:tracking-[0.3em] text-white/40 border-b border-white/5 text-center">{t.buy_retail}</th>
                  <th className="px-2 md:px-8 py-4 md:py-5 text-[8px] md:text-[10px] font-black uppercase tracking-[0.1em] md:tracking-[0.3em] text-white/40 border-b border-white/5 text-center">{t.sell_retail}</th>
                  <th className="px-3 md:px-8 py-4 md:py-5 text-[8px] md:text-[10px] font-black uppercase tracking-[0.1em] md:tracking-[0.3em] text-white/40 border-b border-white/5 text-right">{language === 'ar' ? 'الاتجاه والنمو' : language === 'tr' ? 'Finansal Eğilim' : 'Trend'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {prices.map((p, idx) => (
                  <motion.tr 
                    key={p.purity}
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: idx * 0.05 }}
                    className="group hover:bg-white/[0.02] transition-colors cursor-pointer"
                  >
                    <td className="px-3 md:px-8 py-4 md:py-6 whitespace-nowrap">
                      <div className="flex items-center gap-1.5 md:gap-3">
                        <div className="w-7 h-7 md:w-10 md:h-10 rounded-lg md:rounded-xl bg-gold-500/10 border border-gold-500/20 flex items-center justify-center text-gold-500 font-black text-[9px] md:text-xs shrink-0">
                          {p.purity === 'Ounce' || p.purity === 'Pound' ? p.purity.charAt(0) : p.purity.replace('K', '')}
                        </div>
                        <div className="min-w-0">
                          <p className="text-[10px] md:text-sm font-black text-white uppercase tracking-tight truncate">
                            {p.purity === 'Ounce' ? (language === 'ar' ? 'أونصة الذهب' : language === 'tr' ? 'Altın Ons' : 'Gold Ounce') : p.purity === 'Pound' ? (language === 'ar' ? 'الليرة الذهبية / الرشادية' : language === 'tr' ? 'Tam Altın (Ata)' : 'Gold Pound') : (language === 'ar' ? `عيار ${p.purity}` : language === 'tr' ? `${p.purity} Altın` : `${p.purity} Gold`)}
                          </p>
                          <p className="text-[8px] md:text-[10px] text-white/30 font-bold uppercase tracking-tight hidden lg:block">
                            {p.purity === 'Ounce' ? '31.1035g' : p.purity === 'Pound' ? '8.00g' : (language === 'ar' ? 'السعر لكل غرام' : language === 'tr' ? 'Gram Fiyatı' : 'Price / Gram')}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-1 md:px-8 py-4 md:py-6 text-center">
                      <div className="text-[11px] md:text-lg font-black text-white font-mono leading-none">
                        {formatCurrency(p.buyPrice, currency)}
                      </div>
                    </td>
                    <td className="px-1 md:px-8 py-4 md:py-6 text-center">
                      <div className="text-[11px] md:text-lg font-black text-gold-500 font-mono leading-none">
                        {formatCurrency(p.sellPrice, currency)}
                      </div>
                    </td>
                    <td className="px-3 md:px-8 py-4 md:py-6 text-right whitespace-nowrap">
                      <div className={`inline-flex items-center gap-0.5 md:gap-1 px-1.5 md:px-3 py-1 rounded-md md:rounded-lg text-[8px] md:text-[10px] font-black uppercase tracking-tighter md:tracking-widest ${p.change >= 0 ? 'bg-green-400/10 text-green-400' : 'bg-red-400/10 text-red-400'}`}>
                        {p.change >= 0 ? <TrendingUp size={10} className="md:w-3 md:h-3" /> : <TrendingDown size={10} className="md:w-3 md:h-3" />}
                        {p.change >= 0 ? '+' : ''}{p.change.toFixed(1)}%
                      </div>
                    </td>
                  </motion.tr>
                ))}
              </tbody>
            </table>
          </div>
          
          <div className="p-4 bg-white/[0.01] border-t border-white/5 text-center">
            <Link to="/charts" className="text-[10px] font-black uppercase tracking-[0.3em] text-white/20 hover:text-gold-500 transition-colors">
              {t.view_analytics}
            </Link>
          </div>
        </motion.div>
      </section>

      {/* Main Analysis Section */}
      <section className="container mx-auto px-4 py-12 grid grid-cols-1 lg:grid-cols-3 gap-12">
        {/* Chart Area */}
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-[#0c0c0c] border border-white/10 rounded-2xl p-5 md:p-6 space-y-5 shadow-2xl relative overflow-hidden">
            
            <div className="flex items-center justify-between border-b border-white/5 pb-4">
              <div>
                <h4 className="text-xs font-black uppercase text-gold-400 tracking-widest flex items-center gap-2">
                  <Activity size={12} className="animate-pulse" />
                  {language === 'ar' ? 'مؤشر أسعار الذهب التاريخي' : language === 'tr' ? 'Geçmiş Altın Ons Endeksi' : 'Historic Bullion Index'}
                </h4>
                <p className="text-[9px] text-[#fbfbfb]/45 uppercase font-medium mt-0.5">
                  {language === 'ar' ? 'معيار قياس قيمة الذهب الفورية' : language === 'tr' ? 'Spot gösterge pazar analitiği' : 'Spot value charting benchmark'}
                </p>
              </div>

              {/* Timeframe selector pill */}
              <div className="flex bg-black border border-white/5 p-0.5 rounded-lg font-sans">
                {(['1D', '1W', '1M', '1Y'] as const).map((tf) => (
                  <button
                    key={tf}
                    onClick={() => {
                      setActiveTimeframe(tf);
                    }}
                    className={cn(
                      "px-2.5 py-1 text-[8px] font-black uppercase rounded tracking-wide transition-all",
                      activeTimeframe === tf 
                        ? "bg-gold-500 text-black font-extrabold" 
                        : "text-white/40 hover:text-white"
                    )}
                  >
                    {tf}
                  </button>
                ))}
              </div>
            </div>

            {/* Simulated Live Spot rate and Metadata */}
            <div className="flex items-center justify-between px-1">
              <div className="flex items-center gap-4 text-xs font-bold uppercase tracking-widest text-[#fbfbfb]/40">
                <span className="flex items-center gap-2">
                  <div className="w-2 h-2 rounded-full bg-gold-500 animate-ping" />
                  {t.live_spot}
                </span>
                <span className="flex items-center gap-2">
                  <div className="w-2 h-2 rounded-full bg-white/10" />
                  {t.volume}: {language === 'ar' ? '12.4 مليون' : '12.4M'}
                </span>
              </div>
              <div className="text-xl md:text-2xl font-black font-mono text-gold-500">
                {formatCurrency(ounceSpotPrice, currency)}
              </div>
            </div>

            {/* Recharts Area AreaChart */}
            <div className="h-[210px] w-full font-mono text-xs">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chartData}>
                  <defs>
                    <linearGradient id="homeGoldIndexGrad" x1="0" y1="0" x2="0" y2="1">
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
                    formatter={(val: number) => [`${val.toFixed(2)} ${currency}`, language === 'ar' ? 'قيمة المؤشر' : language === 'tr' ? 'Endeks Değeri' : 'Index Value']}
                  />
                  <Area 
                    type="monotone" 
                    dataKey="value" 
                    stroke="#d4af37" 
                    strokeWidth={2}
                    fillOpacity={1} 
                    fill="url(#homeGoldIndexGrad)" 
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>

            {/* Bottom ranges columns */}
            <div className="grid grid-cols-2 gap-3 pt-3 border-t border-white/5 text-center">
              <div className="bg-black/30 p-2.5 rounded-xl border border-white/5">
                <span className="text-[7.5px] font-black uppercase text-white/35 tracking-wider block">{t.period_min}</span>
                <span className="text-xs font-black font-mono text-white mt-0.5 inline-block">
                  {formatCurrency(minSpotVal, currency)}
                </span>
              </div>
              <div className="bg-black/30 p-2.5 rounded-xl border border-white/5">
                <span className="text-[7.5px] font-black uppercase text-gold-400 tracking-wider block">{t.period_max}</span>
                <span className="text-xs font-black font-mono text-gold-400 mt-0.5 inline-block">
                  {formatCurrency(maxSpotVal, currency)}
                </span>
              </div>
            </div>

          </div>
        </div>

        {/* Insights Area */}
        <div className="space-y-6">
          <div>
            <h2 className="text-3xl font-black tracking-tight flex items-center gap-2">
              {t.market_insights}
              <span className="text-[10px] bg-gold-500 text-surface-950 px-2 py-0.5 rounded-full uppercase font-black">AI</span>
            </h2>
            <p className="text-surface-500 text-sm font-medium">{t.insights_desc}</p>
          </div>
          <div className="space-y-4">
            {insights.map((insight) => (
              <InsightCard key={insight.id} insight={insight} />
            ))}
            <div className="p-6 rounded-2xl bg-gradient-to-br from-gold-500 to-gold-700 text-surface-950 relative overflow-hidden group">
              <div className="relative z-10">
                <h4 className="text-lg font-black uppercase mb-1">{language === 'ar' ? 'الترقية للممتاز' : language === 'tr' ? 'Premium Üyelik' : 'Go Premium'}</h4>
                <p className="text-sm font-bold opacity-80 mb-4">{language === 'ar' ? 'احصل على توقعات الأسعار الذكية وتنبيهات مخصصة غير محدودة.' : language === 'tr' ? 'Yapay zeka fiyat tahminleri ve sınırsız alarm özellikleri kazanın.' : 'Get AI price predictions and unlimited custom alerts.'}</p>
                <button className="bg-surface-950 text-white text-xs font-black uppercase tracking-widest px-4 py-2 rounded-full">
                  {language === 'ar' ? 'ترقية الآن' : language === 'tr' ? 'Şimdi Yükselt' : 'Upgrade Now'}
                </button>
              </div>
              <ChartBar size={120} className="absolute -bottom-4 -right-4 text-surface-950/10 rotate-12" />
            </div>
          </div>
        </div>
      </section>

      {/* News Section */}
      <section className="container mx-auto px-4 py-12">
        <div className="flex items-center justify-between mb-10">
          <div>
            <h2 className="text-3xl font-black tracking-tight">{t.financial_news}</h2>
            <p className="text-surface-500 text-sm font-medium">{t.news_excerpt}</p>
          </div>
          <button className="flex items-center gap-2 text-gold-500 font-bold uppercase tracking-widest text-xs">
            {language === 'ar' ? 'عرض جميع التقارير' : language === 'tr' ? 'Tüm Raporları Gör' : 'View All Reports'}
            <ArrowUpRight size={16} />
          </button>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {news.map((item) => (
            <NewsCard key={item.id} news={item} />
          ))}
        </div>
      </section>

      {/* Feature Grid */}
      <section className="container mx-auto px-4 py-24 border-t border-surface-900">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-12">
          <div className="space-y-4">
            <div className="w-16 h-16 rounded-2xl bg-surface-900 border border-surface-800 flex items-center justify-center text-gold-500">
              <ShieldCheck size={32} />
            </div>
            <h3 className="text-xl font-black uppercase tracking-tight">
              {language === 'ar' ? 'بيانات موثوقة' : language === 'tr' ? 'Güvenilir Borsa Verisi' : 'Trusted Data'}
            </h3>
            <p className="text-surface-500 text-sm font-medium leading-relaxed">
              {language === 'ar' ? 'نقوم بجمع الأسعار من البورصات العالمية الكبرى بما في ذلك COMEX و LBMA والأسواق الإقليمية المختلفة لأقصى قدر من الدقة.' : language === 'tr' ? 'Maksimum hassasiyet için COMEX, LBMA ve çeşitli bölgesel pazarlar dahil olmak üzere büyük küresel borsalardan fiyatları topluyoruz.' : 'We aggregate prices from major global exchanges including COMEX, LBMA, and various regional markets for maximum precision.'}
            </p>
          </div>
          <div className="space-y-4">
            <div className="w-16 h-16 rounded-2xl bg-surface-900 border border-surface-800 flex items-center justify-center text-gold-500">
              <Globe size={32} />
            </div>
            <h3 className="text-xl font-black uppercase tracking-tight">
              {language === 'ar' ? 'تغطية عالمية' : language === 'tr' ? 'Küresel Kapsam' : 'Global Coverage'}
            </h3>
            <p className="text-surface-500 text-sm font-medium leading-relaxed">
              {language === 'ar' ? 'قارن الأسعار عبر بلدان وعملات متعددة. تتبع الرسوم والضرائب المحلية تلقائيًا.' : language === 'tr' ? 'Fiyatları birden fazla ülke ve para birimi arasında karşılaştırın. Yerel primleri ve vergileri otomatik olarak izleyin.' : 'Compare prices across multiple countries and currencies. Track local premiums and taxes automatically.'}
            </p>
          </div>
          <div className="space-y-4">
            <div className="w-16 h-16 rounded-2xl bg-surface-900 border border-surface-800 flex items-center justify-center text-gold-500">
              <Zap size={32} />
            </div>
            <h3 className="text-xl font-black uppercase tracking-tight">
              {language === 'ar' ? 'مزامنة فورية' : language === 'tr' ? 'Anlık Senkronizasyon' : 'Real-time Sync'}
            </h3>
            <p className="text-surface-500 text-sm font-medium leading-relaxed">
              {language === 'ar' ? 'تضمن بنيتنا التحتية تحديث الأسعار بانتظام، مما يمنحك الأفضلية في ظروف السوق السريعة.' : language === 'tr' ? 'Altyapımız, hızlı hareket eden piyasa koşullarında size avantaj sağlayacak şekilde fiyatların düzenli olarak güncellenmesini sağlar.' : 'Our infrastructure ensures price updates regularly, giving you the edge in fast-moving market conditions.'}
            </p>
          </div>
        </div>
      </section>

      {/* Footer Disclaimer */}
      <footer className="container mx-auto px-4 py-12 border-t border-surface-900 pb-32">
        <div className="flex flex-col md:flex-row justify-between items-start gap-8 opacity-40 hover:opacity-100 transition-opacity">
          <div className="max-w-md">
            <span className="text-lg font-black tracking-tight gold-gradient-text uppercase">GoldPulse</span>
            <p className="text-xs font-medium mt-2 leading-relaxed">
              {language === 'ar' ? 'إخلاء مسؤولية: الأسعار والتحليلات المقدمة من GoldPulse هي للأغراض الإعلامية والتعليمية فقط. ينطوي تداول الذهب على مخاطر كبيرة وقد لا يكون مناسبًا لجميع المستثمرين. استشر دائمًا مستشارًا ماليًا قبل اتخاذ قرارات الاستثمار.' : language === 'tr' ? 'Sorumluluk Reddi: GoldPulse tarafından sağlanan fiyatlar ve analizler yalnızca bilgi amaçlıdır. Altın ticareti önemli riskler içerir ve tüm yatırımcılar için uygun olmayabilir. Yatırım kararları vermeden önce daima bir finansal danışmana danışın.' : 'Disclaimer: The prices and analysis provided by GoldPulse are for informational purposes only. Gold trading involve significant risk and may not be suitable for all investors. Always consult with a financial advisor before making investment decisions.'}
            </p>
          </div>
          <div className="flex gap-12">
            <div className="space-y-2">
              <span className="text-[10px] font-black uppercase tracking-widest text-gold-500">{language === 'ar' ? 'قانوني' : language === 'tr' ? 'Yasal' : 'Legal'}</span>
              <ul className="text-xs space-y-1 font-bold">
                <li>{language === 'ar' ? 'الشروط' : language === 'tr' ? 'Şartlar' : 'Terms'}</li>
                <li>{language === 'ar' ? 'الخصوصية' : language === 'tr' ? 'Gizlilik' : 'Privacy'}</li>
                <li>{language === 'ar' ? 'إتصال' : language === 'tr' ? 'İletişim' : 'Contact'}</li>
              </ul>
            </div>
            <div className="space-y-2">
              <span className="text-[10px] font-black uppercase tracking-widest text-gold-500">{language === 'ar' ? 'المنتجات' : language === 'tr' ? 'Ürünler' : 'Product'}</span>
              <ul className="text-xs space-y-1 font-bold">
                <li>API</li>
                <li>{language === 'ar' ? 'الأدوات البرمجية' : language === 'tr' ? 'Bileşenler' : 'Widgets'}</li>
                <li>Premium</li>
              </ul>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
};
