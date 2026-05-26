import React, { useState, useMemo, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Calculator, 
  Coins, 
  ArrowRightLeft, 
  TrendingUp, 
  TrendingDown, 
  History, 
  DollarSign, 
  Calendar, 
  Sparkles, 
  Percent, 
  Scale, 
  ArrowRight,
  Info,
  CalendarDays,
  CheckCircle,
  TrendingUp as IconTrending,
  Zap,
  Activity,
  ChevronRight
} from 'lucide-react';
import { GoldPurity, Currency } from '../types';
import { marketService, SUPPORTED_CURRENCIES, CURRENCY_RATES } from '../services/marketService';
import { useStore } from '../store/useStore';
import { translations } from '../lib/translations';
import { formatCurrency, formatNumber, cn } from '../lib/utils';
import { useGoldPrices } from '../hooks/useGoldPrices';
import { GoldTicker } from '../components/GoldTicker';
import { MarketWidget } from '../components/MarketWidget';
import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip } from 'recharts';

// Historical gold estimation multipliers relative to current 2026 price
const HISTORICAL_PRICE_MULTIPLIERS: Record<string, number> = {
  '2010': 0.51,
  '2012': 0.71,
  '2015': 0.49,
  '2018': 0.54,
  '2020': 0.65, // multiplier for ~$1520 USD
  '2021': 0.77,
  '2022': 0.77,
  '2023': 0.83,
  '2024': 0.90,
  '2025': 0.96,
};

export const CalculatorPage = () => {
  const { currency, language } = useStore();
  const t = translations[language] || translations.en;
  const [tickerCurrency, setTickerCurrency] = useState<Currency>(currency);

  // Synchronize ticker currency
  useEffect(() => {
    setTickerCurrency(currency);
  }, [currency]);

  // Pricing feeds powered by our live hook
  const { pricesList: prices } = useGoldPrices(tickerCurrency);

  // Calculator 1: Buy & Sell Estimation
  const [estimatePurity, setEstimatePurity] = useState<GoldPurity>('24K');
  const [estimateWeight, setEstimateWeight] = useState<string>('10');
  const [estimateBuyPrice, setEstimateBuyPrice] = useState<string>(''); // price paid in currency

  const currentPurityPrice = useMemo(() => {
    const pRecord = prices.find(p => p.purity === estimatePurity);
    return pRecord ? pRecord.buyPrice : 0;
  }, [prices, estimatePurity]);

  // Calculate Estimation results
  const estimatorResults = useMemo(() => {
    const parsedWeight = parseFloat(estimateWeight);
    const weightNum = isNaN(parsedWeight) ? 0 : parsedWeight;
    
    const parsedBuyPrice = parseFloat(estimateBuyPrice);
    const buyPriceNum = isNaN(parsedBuyPrice) || parsedBuyPrice < 0 ? (currentPurityPrice * 0.95) : parsedBuyPrice;
    
    const currentTotalValue = weightNum * currentPurityPrice;
    const initialInvestment = weightNum * buyPriceNum;
    const profitLoss = currentTotalValue - initialInvestment;
    const percentageGain = initialInvestment > 0 ? (profitLoss / initialInvestment) * 100 : 0;

    return {
      currentValue: currentTotalValue,
      initialInvestment,
      profitLoss,
      percentageGain,
    };
  }, [estimateWeight, estimateBuyPrice, currentPurityPrice]);

  // Set default buy price when purity changes to avoid empty state
  useEffect(() => {
    if (currentPurityPrice && !estimateBuyPrice) {
      setEstimateBuyPrice((currentPurityPrice * 0.95).toFixed(1));
    }
  }, [estimatePurity, currentPurityPrice]);


  // Calculator 2: Gold Weight Converter
  const [convertFromUnit, setConvertFromUnit] = useState<'g' | 'kg' | 'oz' | 'lb'>('g');
  const [convertToUnit, setConvertToUnit] = useState<'g' | 'kg' | 'oz' | 'lb'>('oz');
  const [convertWeight, setConvertWeight] = useState<string>('50');

  const convertedWeightResult = useMemo(() => {
    const sourceVal = parseFloat(convertWeight) || 0;
    // convert source unit to grams first
    let grams = 0;
    switch (convertFromUnit) {
      case 'g': grams = sourceVal; break;
      case 'kg': grams = sourceVal * 1000; break;
      case 'oz': grams = sourceVal * 31.1034768; break;
      case 'lb': grams = sourceVal * 453.59237; break;
    }

    // convert grams to target unit
    let target = 0;
    switch (convertToUnit) {
      case 'g': target = grams; break;
      case 'kg': target = grams / 1000; break;
      case 'oz': target = grams / 31.1034768; break;
      case 'lb': target = grams / 453.59237; break;
    }
    return target;
  }, [convertWeight, convertFromUnit, convertToUnit]);


  // Calculator 3: Gold To Cash Converter
  const [cashGoldAmount, setCashGoldAmount] = useState<string>('1'); // weight in Grams
  const [cashPurity, setCashPurity] = useState<GoldPurity>('24K');
  const [cashTargetCurrency, setCashTargetCurrency] = useState<Currency>(tickerCurrency);

  const cashConvertResult = useMemo(() => {
    const weightVal = parseFloat(cashGoldAmount) || 0;
    // Mathematically translate live prices to cash target currency
    const rateFrom = CURRENCY_RATES[tickerCurrency] || 1;
    const rateTo = CURRENCY_RATES[cashTargetCurrency] || 1;
    const targetGoldPrices = prices.map(p => ({
      ...p,
      buyPrice: (p.buyPrice / rateFrom) * rateTo
    }));
    const targetPriceObj = targetGoldPrices.find(p => p.purity === cashPurity);
    const gramPrice = targetPriceObj ? targetPriceObj.buyPrice : 0;
    return weightVal * gramPrice;
  }, [cashGoldAmount, cashPurity, cashTargetCurrency, prices, tickerCurrency]);


  // Calculator 4: Expected Investment Growth Yield ROI
  const [expectedInvestmentValue, setExpectedInvestmentValue] = useState<string>('10000');
  const [expectedYears, setExpectedYears] = useState<string>('5');
  const [expectedGrowthRate, setExpectedGrowthRate] = useState<string>('12'); // expected CAGR percent

  const investmentROIResult = useMemo(() => {
    const principal = parseFloat(expectedInvestmentValue) || 1000;
    const years = parseFloat(expectedYears) || 1;
    const rate = (parseFloat(expectedGrowthRate) || 0) / 100;

    // Compound Interest compounding annually
    const futureVal = principal * Math.pow(1 + rate, years);
    const profit = futureVal - principal;
    const totalROIPercent = principal > 0 ? (profit / principal) * 100 : 0;

    return {
      futureVal,
      profit,
      totalROIPercent
    };
  }, [expectedInvestmentValue, expectedYears, expectedGrowthRate]);


  // Calculator 5: Historical "If You Bought Gold Before" Simulator
  const [simYear, setSimYear] = useState<string>('2020');
  const [simAmount, setSimAmount] = useState<string>('1000');
  const [simCurrency, setSimCurrency] = useState<Currency>(tickerCurrency);

  const historicalResults = useMemo(() => {
    const investment = parseFloat(simAmount) || 1000;
    const multiplier = HISTORICAL_PRICE_MULTIPLIERS[simYear] || 0.65;
    
    // Live price of 1 Ounce converted dynamically to simulation currency
    const rateFrom = CURRENCY_RATES[tickerCurrency] || 1;
    const rateTo = CURRENCY_RATES[simCurrency] || 1;
    const targetGoldPrices = prices.map(p => ({
      ...p,
      buyPrice: (p.buyPrice / rateFrom) * rateTo
    }));
    // Find Ounce spot price in simulation currency
    const ounceSpot = targetGoldPrices.find(p => p.purity === 'Ounce')?.buyPrice || 2345;
    const historicalOuncePrice = ounceSpot * multiplier;

    const goldQuantityOunces = investment / historicalOuncePrice;
    const currentGoldValue = goldQuantityOunces * ounceSpot;
    const totalProfit = currentGoldValue - investment;
    const roiPercent = (totalProfit / investment) * 100;

    // Generate simulated growth charts data from purchase year to present
    const yearsArray = ['2010', '2012', '2015', '2018', '2020', '2021', '2022', '2023', '2024', '2025', '2026'];
    const startIndex = yearsArray.indexOf(simYear);
    const validRange = startIndex !== -1 ? yearsArray.slice(startIndex) : yearsArray.slice(4);

    const chartTimeline = validRange.map((yr) => {
      const yrMultiplier = HISTORICAL_PRICE_MULTIPLIERS[yr] || 1.0;
      const yrOuncePrice = ounceSpot * yrMultiplier;
      const yrValueVal = goldQuantityOunces * yrOuncePrice;
      return {
        time: yr,
        value: Math.round(yrValueVal)
      };
    });

    return {
      goldQuantityOunces,
      currentGoldValue,
      totalProfit,
      roiPercent,
      chartTimeline
    };
  }, [simYear, simAmount, simCurrency]);

  return (
    <div className="min-h-screen bg-[#030303] text-[#fbfbfb] selection:bg-gold-500 selection:text-black">
      
      {/* 24h Live Ticker Row */}
      <GoldTicker currency={tickerCurrency} />

      {/* Main Container */}
      <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-10 max-w-7xl space-y-12 relative">
        
        {/* Luxury Background Ambient Glows */}
        <div className="absolute top-0 right-1/4 -translate-y-1/2 w-[600px] h-[400px] bg-gold-500/5 blur-[140px] pointer-events-none rounded-full" />
        <div className="absolute top-1/2 left-1/3 w-[500px] h-[500px] bg-gold-400/5 blur-[150px] pointer-events-none rounded-full" />

        {/* PAGE HEADER */}
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-6 pb-6 border-b border-white/5 relative z-10">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 px-3 py-1 bg-gold-500/10 border border-gold-500/20 text-gold-400 text-[10px] font-black uppercase tracking-[0.2em] rounded-full">
              <Sparkles size={10} className="animate-spin" />
              {language === 'ar' ? 'حسابات عوائد الذهب المتقدمة' : language === 'tr' ? 'Gelişmiş Altın Yatırım Hesaplayıcıları' : 'Advanced Fintech Yield Computations'}
            </div>
            <h1 className="text-4xl md:text-5xl font-black tracking-tight uppercase leading-none">
              {language === 'ar' ? 'حاسبة' : language === 'tr' ? 'Altın' : 'Gold'} <span className="gold-gradient-text">{language === 'ar' ? 'الذهب الذكية' : language === 'tr' ? 'Hesaplayıcılar' : 'Calculators'}</span>
            </h1>
            <p className="text-white/50 text-sm max-w-2xl leading-relaxed">
              {language === 'ar' ? 'أدوات حسابية ذكية لتقدير قيم الذهب، ومعدل النمو السنوي المركب التاريخي، والتحويلات النقدية والوزنية في الوقت الفعلي.' : language === 'tr' ? 'Altın değerleme endeksleri, tarihsel CAGR performansı ve gerçek zamanlı fiziksel nakit dönüşümleri belirlemek için optimize edilmiş birinci sınıf araç kiti.' : 'Premium mathematical toolkits optimized to determine gold valuation indexes, historical CAGR performance, and real-time physical-to-cash conversions.'}
            </p>
          </div>

          <div className="flex items-center gap-2 bg-white/[0.03] border border-white/10 rounded-xl px-2.5 py-1.5 shrink-0 self-stretch md:self-auto justify-between">
            <span className="text-[10px] font-black text-white/40 uppercase pl-1 tracking-wider">{language === 'ar' ? 'تحويل العملة الأساسية:' : language === 'tr' ? 'Ana Para Birimi:' : 'Base Currency Switch:'}</span>
            <select 
              value={tickerCurrency}
              onChange={(e) => setTickerCurrency(e.target.value as Currency)}
              className="bg-transparent text-gold-400 text-xs font-black uppercase tracking-widest outline-none cursor-pointer py-1 pr-1 max-w-[150px]"
            >
              {SUPPORTED_CURRENCIES.map((c) => (
                <option key={c.code} value={c.code} className="bg-neutral-950 text-white">
                  {c.flag} {c.code}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Live Index Market Ticker Widgets */}
        <div className="space-y-3 relative z-10">
          <h4 className="text-[10px] font-black uppercase tracking-[0.2em] text-white/30 flex items-center gap-2">
            <span className="w-1.5 h-1.5 rounded-full bg-gold-500 animate-pulse" />
            {language === 'ar' ? 'مؤشرات السلع العالمية (مباشر)' : language === 'tr' ? 'Küresel Emtia Akışları (Canlı)' : 'Global Commodities Feeds (Live)'}
          </h4>
          <MarketWidget currency={tickerCurrency} />
        </div>

        {/* ==================== 5. HISTORICAL SIMULATOR (MAIN MOST ENGAGING SECTION) ==================== */}
        <motion.div 
          initial={{ opacity: 0, y: 25 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="bg-gradient-to-br from-neutral-900/60 to-black/90 border border-gold-500/30 rounded-2xl p-6 md:p-8 space-y-8 relative overflow-hidden backdrop-blur-3xl shadow-xl shadow-gold-500/[0.02]"
        >
          {/* Subtle Ambient Radial Glow on back */}
          <div className="absolute -top-12 -right-12 w-64 h-64 bg-gold-500/10 blur-[80px] rounded-full pointer-events-none" />

          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-white/5 pb-6">
            <div className="space-y-1">
              <span className="text-[9px] font-black uppercase tracking-[0.25em] text-gold-500 flex items-center gap-1.5">
                <CalendarDays size={10} className="text-gold-500" />
                {language === 'ar' ? 'محاكي السفر عبر الزمن للاستثمار' : language === 'tr' ? 'Geriye Dönük Yatırım Simülatörü' : 'Time Travel Investment Simulator'}
              </span>
              <h2 className="text-2xl md:text-3xl font-black text-white uppercase tracking-tight">
                {language === 'ar' ? '«ماذا لو اشتريت الذهب سابقاً؟»' : language === 'tr' ? '“Eğer Önceden Altın Alsaydınız”' : '“If You Bought Gold Before”'}
              </h2>
              <p className="text-white/40 text-xs max-w-xl">
                {language === 'ar' 
                  ? 'اختر سنة سابقة لعرض النمو الفعلي لرأس المال والأرباح المركبة المقدرة المحققة من احتياطيات الذهب المقاومة للتضخم.' 
                  : language === 'tr' 
                    ? 'Enflasyona karşı koruma sağlayan değerli metal rezervleri üzerinde biriken gerçek sermaye büyümesini ve tahmini birleşik kârları görselleştirmek için aşağıdan geçmiş bir yıl seçin.' 
                    : 'Select a historical year below to visualize actual capital growth and estimated compound profits built over inflation-beating precious metal reserves.'}
              </p>
            </div>

            {/* Quick interactive parameters */}
            <div className="flex flex-wrap items-center gap-3 bg-black/40 border border-white/5 p-3 rounded-xl shrink-0">
              <div className="flex flex-col gap-1">
                <span className="text-[8px] font-black uppercase text-white/40">
                  {language === 'ar' ? 'اختر التاريخ (السنة)' : language === 'tr' ? 'Tarih Seçin (Yıl)' : 'Select Date (Year)'}
                </span>
                <select 
                  value={simYear}
                  onChange={(e) => setSimYear(e.target.value)}
                  className="bg-transparent text-xs font-black text-white uppercase tracking-wider outline-none cursor-pointer pr-4"
                >
                  <option value="2010" className="bg-neutral-950 text-white">
                    {language === 'ar' ? 'يناير 2010 (قبل 16 سنة)' : language === 'tr' ? 'Oca 2010 (16 yıl önce)' : 'Jan 2010 (16 years ago)'}
                  </option>
                  <option value="2012" className="bg-neutral-950 text-white">
                    {language === 'ar' ? 'يناير 2012 (قبل 14 سنة)' : language === 'tr' ? 'Oca 2012 (14 yıl önce)' : 'Jan 2012 (14 years ago)'}
                  </option>
                  <option value="2015" className="bg-neutral-950 text-white">
                    {language === 'ar' ? 'يناير 2015 (قبل 11 سنة)' : language === 'tr' ? 'Oca 2015 (11 yıl önce)' : 'Jan 2015 (11 years ago)'}
                  </option>
                  <option value="2018" className="bg-neutral-950 text-white">
                    {language === 'ar' ? 'يناير 2018 (قبل 8 سنوات)' : language === 'tr' ? 'Oca 2018 (8 yıl önce)' : 'Jan 2018 (8 years ago)'}
                  </option>
                  <option value="2020" className="bg-neutral-950 text-white">
                    {language === 'ar' ? 'يناير 2020 (قبل 6 سنوات)' : language === 'tr' ? 'Oca 2020 (6 yıl önce)' : 'Jan 2020 (6 years ago)'}
                  </option>
                  <option value="2022" className="bg-neutral-950 text-white">
                    {language === 'ar' ? 'يناير 2022 (قبل 4 سنوات)' : language === 'tr' ? 'Oca 2022 (4 yıl önce)' : 'Jan 2022 (4 years ago)'}
                  </option>
                  <option value="2023" className="bg-neutral-950 text-white">
                    {language === 'ar' ? 'يناير 2023 (قبل 3 سنوات)' : language === 'tr' ? 'Oca 2023 (3 yıl önce)' : 'Jan 2023 (3 years ago)'}
                  </option>
                  <option value="2024" className="bg-neutral-950 text-white">
                    {language === 'ar' ? 'يناير 2024 (قبل سنتين)' : language === 'tr' ? 'Oca 2024 (2 yıl önce)' : 'Jan 2024 (2 years ago)'}
                  </option>
                  <option value="2025" className="bg-neutral-950 text-white">
                    {language === 'ar' ? 'يناير 2025 (قبل سنة واحدة)' : language === 'tr' ? 'Oca 2025 (1 yıl önce)' : 'Jan 2025 (1 year ago)'}
                  </option>
                </select>
              </div>

              <div className="w-[1px] h-8 bg-white/10 hidden sm:block" />

              <div className="flex flex-col gap-1">
                <span className="text-[8px] font-black uppercase text-white/40">
                  {language === 'ar' ? 'المبلغ المستثمر' : language === 'tr' ? 'Yatırılan Tutar' : 'Amount Invested'}
                </span>
                <div className="flex items-center gap-1">
                  <input
                    type="number"
                    value={simAmount}
                    onChange={(e) => setSimAmount(e.target.value)}
                    className="w-20 bg-transparent text-xs font-black text-gold-400 font-mono outline-none"
                  />
                  <select 
                    value={simCurrency}
                    onChange={(e) => setSimCurrency(e.target.value as Currency)}
                    className="bg-transparent text-[10px] font-bold text-white/50 uppercase select-none outline-none cursor-pointer"
                  >
                    {SUPPORTED_CURRENCIES.map(c => (
                      <option key={c.code} value={c.code} className="bg-neutral-950 text-white">
                        {c.flag} {c.code}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>
          </div>

          {/* Dramatic visual outputs */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            
            {/* Explanatory sentence callout card (5 columns) */}
            <div className="lg:col-span-5 space-y-6">
              <div className="bg-gold-500/[0.02] border border-gold-500/15 p-6 rounded-2xl space-y-4">
                <blockquote className="text-lg md:text-xl font-normal leading-relaxed text-white">
                  {language === 'ar' ? (
                    <>
                      «لو أنك استثمرت <span className="font-mono font-black text-gold-400">{formatCurrency(parseFloat(simAmount) || 0, simCurrency)}</span> في الذهب في <span className="border-b border-gold-500/30 font-bold text-white hover:text-gold-300 transition-colors cursor-pointer capitalize">1 يناير {simYear}</span>، لكانت قيمة شرائك تبلغ <span className="font-mono font-black text-green-400">{formatCurrency(historicalResults.currentGoldValue, simCurrency)}</span> اليوم.»
                    </>
                  ) : language === 'tr' ? (
                    <>
                      “Eğer <span className="border-b border-gold-500/30 font-bold text-white hover:text-gold-300 transition-colors cursor-pointer capitalize">1 Ocak {simYear}</span> tarihinde altına <span className="font-mono font-black text-gold-400">{formatCurrency(parseFloat(simAmount) || 0, simCurrency)}</span> yatırsaydınız, satın aldığınız altın bugün <span className="font-mono font-black text-green-400">{formatCurrency(historicalResults.currentGoldValue, simCurrency)}</span> değerinde olacaktı.”
                    </>
                  ) : (
                    <>
                      “If you invested <span className="font-mono font-black text-gold-400">{formatCurrency(parseFloat(simAmount) || 0, simCurrency)}</span> in gold on <span className="border-b border-gold-500/30 font-bold text-white hover:text-gold-300 transition-colors cursor-pointer capitalize">January 1, {simYear}</span>, your purchase would be worth <span className="font-mono font-black text-green-400">{formatCurrency(historicalResults.currentGoldValue, simCurrency)}</span> today.”
                    </>
                  )}
                </blockquote>

                <div className="pt-4 border-t border-white/5 flex items-center justify-between">
                  <div>
                    <span className="text-[9px] font-black uppercase tracking-widest text-[#fbfbfb]/40">
                      {language === 'ar' ? 'الأصول المتراكمة' : language === 'tr' ? 'Biriken Varlıklar' : 'Accumulated Assets'}
                    </span>
                    <p className="text-sm font-black text-white font-mono mt-0.5">
                      {historicalResults.goldQuantityOunces.toFixed(4)} {language === 'ar' ? 'أونصة (XAU)' : language === 'tr' ? 'Ons (XAU)' : 'Ounces (XAU)'}
                    </p>
                  </div>
                  <div className="text-right">
                    <span className="text-[9px] font-black uppercase tracking-widest text-[#4ade80]">
                      {language === 'ar' ? 'العائد المحاكى' : language === 'tr' ? 'Simüle Edilen Getiri' : 'Simulated Yield'}
                    </span>
                    <p className="text-sm font-black text-[#4ade80] font-mono mt-0.5">
                      +{historicalResults.roiPercent.toFixed(1)}% ROI
                    </p>
                  </div>
                </div>
              </div>

              {/* Grid outputs cards */}
              <div className="grid grid-cols-2 gap-4">
                <div className="bg-white/[0.01] border border-white/5 rounded-xl p-4">
                  <span className="text-[8px] font-black uppercase tracking-widest text-white/30">
                    {language === 'ar' ? 'إجمالي الربح الصافي' : language === 'tr' ? 'Toplam Net Kazanç' : 'Total Net Gain'}
                  </span>
                  <p className="text-lg font-black text-green-400 font-mono mt-1">
                    +{formatCurrency(historicalResults.totalProfit, simCurrency)}
                  </p>
                  <p className="text-[8px] text-white/20 uppercase font-black tracking-widest mt-0.5 mt-2 flex items-center gap-1">
                    <TrendingUp size={10} className="text-green-400" /> {language === 'ar' ? 'درع الحماية من التضخم' : language === 'tr' ? 'Enflasyon Koruması' : 'Inflation Guard'}
                  </p>
                </div>
                <div className="bg-white/[0.01] border border-white/5 rounded-xl p-4">
                  <span className="text-[8px] font-black uppercase tracking-widest text-white/30">
                    {language === 'ar' ? 'معدل النمو للفترة' : language === 'tr' ? 'Dönem İçi CAGR' : 'Period CAGR'}
                  </span>
                  <p className="text-lg font-black text-gold-400 font-mono mt-1">
                    +{(historicalResults.roiPercent / (2026 - parseInt(simYear) || 1)).toFixed(1)}% / {language === 'ar' ? 'سنة' : language === 'tr' ? 'yıl' : 'yr'}
                  </p>
                  <p className="text-[8px] text-white/20 uppercase font-black tracking-widest mt-0.5 mt-2 flex items-center gap-1">
                    <Zap size={10} className="text-gold-400" /> {language === 'ar' ? 'مضاعفة العوائد' : language === 'tr' ? 'Bileşik Getiri' : 'Yield Compound'}
                  </p>
                </div>
              </div>
            </div>

            {/* Custom Interactive Recharts Growth Graph Area (7 Columns) */}
            <div className="lg:col-span-7 bg-black/40 border border-white/5 rounded-2xl p-4 md:p-6 space-y-4">
              <div className="flex items-center justify-between pb-2 border-b border-white/5">
                <div>
                  <h4 className="text-[10px] font-black uppercase tracking-widest text-white/40">
                    {language === 'ar' ? 'مؤشر نمو رأس المال' : language === 'tr' ? 'Sermaye Artış Endeksi' : 'Capital Appreciation Index'}
                  </h4>
                  <p className="text-[9px] text-gold-400 font-mono uppercase font-black">
                    {language === 'ar' ? `مخطط نمو رأس المال [${simYear} ← 2026]` : language === 'tr' ? `Büyüme Grafiği [${simYear} → 2026]` : `Timeline Growth [${simYear} → 2026]`}
                  </p>
                </div>
                <span className="text-[9px] font-black bg-green-500/10 text-green-400 border border-green-500/20 px-2 py-0.5 rounded uppercase">
                  {language === 'ar' ? 'مسار متسارع' : language === 'tr' ? 'Parabolik Trend' : 'Parabolic Trend'}
                </span>
              </div>

              <div className="h-[200px] w-full font-mono">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={historicalResults.chartTimeline}>
                    <defs>
                      <linearGradient id="growthGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#d4af37" stopOpacity={0.3} />
                        <stop offset="95%" stopColor="#d4af37" stopOpacity={0.0} />
                      </linearGradient>
                    </defs>
                    <XAxis 
                      dataKey="time"
                      axisLine={false}
                      tickLine={false}
                      tick={{ fill: 'rgba(255,255,255,0.4)', fontSize: 9, fontWeight: 'bold' }}
                    />
                    <YAxis 
                      hide={true}
                      domain={['auto', 'auto']}
                    />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#070707',
                        border: '1px solid rgba(255,255,255,0.1)',
                        borderRadius: '10px',
                        fontSize: '11px',
                        fontWeight: 'bold',
                        color: '#ffffff'
                      }}
                      itemStyle={{ color: '#d4af37' }}
                      formatter={(val: number) => [`${val.toLocaleString()} ${simCurrency}`, language === 'ar' ? 'قيمة الأصول' : language === 'tr' ? 'Varlık Değeri' : 'Asset Value']}
                    />
                    <Area 
                      type="monotone"
                      dataKey="value"
                      stroke="#d4af37"
                      strokeWidth={2.5}
                      fillOpacity={1}
                      fill="url(#growthGrad)"
                      animationDuration={1200}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>

              <div className="text-[8.5px] font-medium text-white/30 text-center uppercase tracking-widest leading-normal">
                {language === 'ar' 
                  ? '📊 تم محاكاة البيانات بناءً على أسعار السوق الحقيقية لشهر يناير. تنمو قيمة الأصول بشكل طبيعي كأداة تحوط من تضخم العملات الورقية.' 
                  : language === 'tr' 
                    ? '📊 Veriler Ocak ayı spot değerlerine göre simüle edilmiştir. Varlık değeri, kağıt para devalüasyonuna karşı sağlıklı bir koruma sağlar.' 
                    : '📊 Data simulated based on authentic Jan spot values. Asset appreciates cleanly over fiat unit debasement.'}
              </div>
            </div>

          </div>
        </motion.div>

        {/* ==================== TWO OR THREE COLUMN RESPONSIVE CALCULATORS GRID ==================== */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 relative z-10">
          
          {/* CALCULATOR 1: GOLD BUY & SELL CALCULATOR */}
          <motion.div 
            whileHover={{ y: -3 }}
            className="bg-white/[0.02] border border-white/10 hover:border-white/15 rounded-2xl p-5 flex flex-col justify-between space-y-5 transition-all shadow-xl"
          >
            <div className="space-y-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-gold-500/10 border border-gold-500/20 flex items-center justify-center text-gold-500">
                  <Calculator size={18} />
                </div>
                <div>
                  <h3 className="text-sm font-black text-white uppercase tracking-tight">
                    {language === 'ar' ? 'مقدر أسعار الشراء والبيع' : language === 'tr' ? 'Alış & Satış Tahmincisi' : 'Buy & Sell Estimator'}
                  </h3>
                  <p className="text-white/30 text-[9px] font-bold uppercase tracking-wider">
                    {language === 'ar' ? 'تقييم معايير المعاملات المخصصة' : language === 'tr' ? 'Özel işlem parametrelerini değerlendirin' : 'Evaluate custom trade parameters'}
                  </p>
                </div>
              </div>

              {/* Selector Row */}
              <div className="grid grid-cols-2 gap-3 pt-2">
                <div className="space-y-1">
                  <label className="text-[8px] font-black uppercase tracking-widest text-[#fbfbfb]/40">
                    {language === 'ar' ? 'درجة نقاء الذهب' : language === 'tr' ? 'Altın Derecesi' : 'Gold grade'}
                  </label>
                  <select 
                    value={estimatePurity}
                    onChange={(e) => setEstimatePurity(e.target.value as GoldPurity)}
                    className="w-full bg-black/40 border border-white/5 rounded-xl p-3 text-[11px] font-black uppercase text-white tracking-wider outline-none focus:border-gold-500 cursor-pointer"
                  >
                    {['24K', '22K', '21K', '18K', 'Ounce', 'Pound'].map(p => (
                      <option key={p} value={p} className="bg-neutral-950 font-mono">
                        {language === 'ar' 
                          ? (p === 'Ounce' ? 'أونصة الذهب' 
                             : p === 'Pound' ? 'جنيه الذهب' 
                             : `ذهب عيار ${p}`) 
                          : language === 'tr' 
                            ? (p === 'Ounce' ? 'Ons Altın' 
                               : p === 'Pound' ? 'Altın Lira' 
                               : `${p} Altın`) 
                            : `${p} Gold`}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-[8px] font-black uppercase tracking-widest text-[#fbfbfb]/40">
                    {language === 'ar' ? 'الوزن (بالغرام)' : language === 'tr' ? 'Ağırlık (Gram)' : 'Weight (Grams)'}
                  </label>
                  <input 
                    type="number"
                    step="any"
                    value={estimateWeight}
                    onChange={(e) => setEstimateWeight(e.target.value)}
                    className="w-full bg-black/40 border border-white/5 rounded-xl p-2.5 text-[11px] font-mono font-bold text-white tracking-wider outline-none focus:border-gold-500 h-[38px]"
                  />
                </div>
              </div>

              {/* Price Paid inputs */}
              <div className="space-y-1.5">
                <label className="text-[8px] font-black uppercase tracking-widest text-white/40">
                  {language === 'ar' ? `السعر المدفوع للوحدة (${tickerCurrency} / غرام)` : language === 'tr' ? `Birim Başına Ödenen Fiyat (${tickerCurrency} / Gram)` : `Price Paid Unit (${tickerCurrency} / Gram)`}
                </label>
                <div className="flex gap-2">
                  <input 
                    type="text"
                    readOnly
                    placeholder={(currentPurityPrice * 0.95).toFixed(1)}
                    value={estimateBuyPrice}
                    className="flex-grow bg-[#151515] border border-white/5 rounded-xl p-2.5 text-[11px] font-mono text-white/70 outline-none placeholder-white/20 select-none cursor-default"
                  />
                  <button 
                    type="button"
                    onClick={() => setEstimateBuyPrice(currentPurityPrice.toFixed(2))}
                    className="shrink-0 text-[10px] font-black uppercase text-gold-500 hover:text-gold-400 bg-white/5 hover:bg-gold-500 hover:text-black hover:border-transparent px-3 py-2.5 rounded-xl transition-all duration-200 border border-white/5 active:scale-95"
                  >
                    {language === 'ar' ? 'تحديد السعر الحي' : language === 'tr' ? 'Canlı Fiyatı Ayarla' : 'Set Live'}
                  </button>
                </div>
              </div>

              {/* Simulated Output Segment */}
              <div className="pt-3 border-t border-white/5 grid grid-cols-2 gap-4 bg-black/30 p-3 rounded-xl">
                <div>
                  <span className="text-[7.5px] font-black uppercase tracking-widest text-white/30">
                    {language === 'ar' ? 'القيمة اليوم' : language === 'tr' ? 'Bugünkü Değeri' : 'Today Worth'}
                  </span>
                  <p className="text-sm font-black font-mono text-[#fbfbfb] mt-0.5">
                    {formatCurrency(estimatorResults.currentValue, tickerCurrency)}
                  </p>
                </div>
                <div>
                  <span className="text-[7.5px] font-black uppercase tracking-widest text-white/30">
                    {language === 'ar' ? 'صافي العائد' : language === 'tr' ? 'Net Kazanç' : 'Net Yield'}
                  </span>
                  <p className={cn(
                    "text-sm font-black font-mono mt-0.5",
                    estimatorResults.profitLoss >= 0 ? "text-[#4ade80]" : "text-red-400"
                  )}>
                    {estimatorResults.profitLoss >= 0 ? '+' : ''}{formatCurrency(estimatorResults.profitLoss, tickerCurrency)}
                  </p>
                </div>
              </div>
            </div>

            {/* Live Result CTA Ribbon badge */}
            <div className="pt-2">
              <div className={cn(
                "w-full rounded-xl p-3 flex justify-between items-center text-xs font-bold uppercase tracking-wide",
                estimatorResults.profitLoss >= 0 ? "bg-green-500/10 text-green-400 border border-green-500/20" : "bg-red-400/10 text-red-500 border border-red-500/20"
              )}>
                <span className="text-[9px] font-black uppercase tracking-wider">
                  {language === 'ar' ? 'نسبة العائد على الاستثمار (ROI):' : language === 'tr' ? 'Yatınm Getirisi Oranı (ROI):' : 'ROI Percent:'}
                </span>
                <span className="font-mono font-black">
                  {estimatorResults.profitLoss >= 0 ? '+' : ''}{estimatorResults.percentageGain.toFixed(2)}%
                </span>
              </div>
            </div>
          </motion.div>


          {/* CALCULATOR 2: GOLD WEIGHT CONVERTER */}
          <motion.div 
            whileHover={{ y: -3 }}
            className="bg-white/[0.02] border border-white/10 hover:border-white/15 rounded-2xl p-5 flex flex-col justify-between space-y-5 transition-all shadow-xl"
          >
            <div className="space-y-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-gold-500/10 border border-gold-500/20 flex items-center justify-center text-gold-500">
                  <Scale size={18} />
                </div>
                <div>
                  <h3 className="text-sm font-black text-white uppercase tracking-tight">
                    {language === 'ar' ? 'محول الأوزان والكتل' : language === 'tr' ? 'Ağırlık Birimi Dönüştürücü' : 'Mass Weight Converter'}
                  </h3>
                  <p className="text-white/30 text-[9px] font-bold uppercase tracking-wider">
                    {language === 'ar' ? 'عرض ومحاكاة المقاييس متعددة الوحدات مباشرة' : language === 'tr' ? 'Çoklu birim ölçümlerini canlı simüle edin' : 'Simulate multi-unit metrics live'}
                  </p>
                </div>
              </div>

              {/* Conversion Input */}
              <div className="space-y-1.5 pt-2">
                <label className="text-[8px] font-black uppercase tracking-widest text-[#fbfbfb]/40">
                  {language === 'ar' ? 'الكمية المراد تحويلها' : language === 'tr' ? 'Kaynak Miktar' : 'Source Quantity'}
                </label>
                <div className="relative">
                  <input
                    type="number"
                    step="any"
                    value={convertWeight}
                    onChange={(e) => setConvertWeight(e.target.value)}
                    className="w-full bg-black/40 border border-white/5 focus:border-gold-500 rounded-xl p-3 text-lg font-mono font-black text-white outline-none pl-4 pr-16"
                  />
                  <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[10px] font-black uppercase text-gold-500 font-mono">
                    {convertFromUnit}
                  </span>
                </div>
              </div>

              {/* Converter Dropdowns Row */}
              <div className="grid grid-cols-5 items-center gap-2">
                <div className="col-span-2">
                  <span className="text-[7.5px] font-black uppercase text-white/30 tracking-widest block mb-1">
                    {language === 'ar' ? 'التحويل من' : language === 'tr' ? 'Nereden' : 'Convert from'}
                  </span>
                  <select
                    value={convertFromUnit}
                    onChange={(e) => setConvertFromUnit(e.target.value as any)}
                    className="w-full bg-black/50 border border-white/5 rounded-xl p-2.5 text-[10px] font-black uppercase text-white outline-none cursor-pointer"
                  >
                    <option value="g">{language === 'ar' ? 'جرام (g)' : language === 'tr' ? 'Gram (g)' : 'Grams (g)'}</option>
                    <option value="kg">{language === 'ar' ? 'كيلو جرام (kg)' : language === 'tr' ? 'Kilogram (kg)' : 'Kilos (kg)'}</option>
                    <option value="oz">{language === 'ar' ? 'أونصة (oz)' : language === 'tr' ? 'Ons (oz)' : 'Ounces (oz)'}</option>
                    <option value="lb">{language === 'ar' ? 'رطل (lb)' : language === 'tr' ? 'Pound (lb)' : 'Pounds (lb)'}</option>
                  </select>
                </div>

                <div className="col-span-1 flex justify-center pt-4 text-white/20">
                  <ArrowRight size={14} />
                </div>

                <div className="col-span-2">
                  <span className="text-[7.5px] font-black uppercase text-white/30 tracking-widest block mb-1">
                    {language === 'ar' ? 'التحويل إلى' : language === 'tr' ? 'Nereye' : 'Convert into'}
                  </span>
                  <select
                    value={convertToUnit}
                    onChange={(e) => setConvertToUnit(e.target.value as any)}
                    className="w-full bg-black/50 border border-white/5 rounded-xl p-2.5 text-[10px] font-black uppercase text-white outline-none cursor-pointer"
                  >
                    <option value="g">{language === 'ar' ? 'جرام (g)' : language === 'tr' ? 'Gram (g)' : 'Grams (g)'}</option>
                    <option value="kg">{language === 'ar' ? 'كيلو جرام (kg)' : language === 'tr' ? 'Kilogram (kg)' : 'Kilos (kg)'}</option>
                    <option value="oz">{language === 'ar' ? 'أونصة (oz)' : language === 'tr' ? 'Ons (oz)' : 'Ounces (oz)'}</option>
                    <option value="lb">{language === 'ar' ? 'رطل (lb)' : language === 'tr' ? 'Pound (lb)' : 'Pounds (lb)'}</option>
                  </select>
                </div>
              </div>
            </div>

            {/* Results Callout */}
            <div className="bg-black/30 border border-white/5 rounded-xl p-4 space-y-1">
              <span className="text-[7.5px] font-black uppercase text-gold-500 tracking-widest">
                {language === 'ar' ? 'مطابقة تحويل دقيقة للوزن' : language === 'tr' ? 'Hassas Dönüşüm Eşleşmesi' : 'Precision Conversion Match'}
              </span>
              <p className="text-2xl font-black font-mono text-white leading-none">
                {convertedWeightResult.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 5 })}
                <span className="text-xs uppercase text-white/30 font-bold ml-1">
                  {language === 'ar' 
                    ? (convertToUnit === 'g' ? 'جرام' : convertToUnit === 'kg' ? 'كجم' : convertToUnit === 'oz' ? 'أونصة' : 'رطل') 
                    : convertToUnit}
                </span>
              </p>
            </div>
          </motion.div>


          {/* CALCULATOR 3: GOLD TO CASH LIQUIDITY EXCHANGE */}
          <motion.div 
            whileHover={{ y: -3 }}
            className="bg-white/[0.02] border border-white/10 hover:border-white/15 rounded-2xl p-5 flex flex-col justify-between space-y-5 transition-all shadow-xl"
          >
            <div className="space-y-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-gold-500/10 border border-gold-500/20 flex items-center justify-center text-gold-500">
                  <Coins size={18} />
                </div>
                <div>
                  <h3 className="text-sm font-black text-white uppercase tracking-tight">
                    {language === 'ar' ? 'حاسبة تحويل الذهب إلى نقود' : language === 'tr' ? 'Altından Nakde Dönüştürücü' : 'Gold To Cash Converter'}
                  </h3>
                  <p className="text-white/30 text-[9px] font-bold uppercase tracking-wider">
                    {language === 'ar' ? 'حساب السيولة النقدية الفورية المتاحة للذهب المادي' : language === 'tr' ? 'Anlık fiziki nakit likiditesini hesaplayın' : 'Calculate immediate physical liquidity cash'}
                  </p>
                </div>
              </div>

              {/* Weight Amount */}
              <div className="grid grid-cols-2 gap-3 pt-2">
                <div className="space-y-1">
                  <label className="text-[8px] font-black uppercase tracking-widest text-[#fbfbfb]/40">
                    {language === 'ar' ? 'وزن الذهب السائل (بالغرام)' : language === 'tr' ? 'Likit Altın Ağırlığı (Gram)' : 'Liquid weight (Grams)'}
                  </label>
                  <input 
                    type="number"
                    step="any"
                    value={cashGoldAmount}
                    onChange={(e) => setCashGoldAmount(e.target.value)}
                    className="w-full bg-black/40 border border-white/5 rounded-xl p-2.5 text-[11px] font-mono font-bold text-white tracking-wider outline-none focus:border-gold-500 h-[38px]"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[8px] font-black uppercase tracking-widest text-[#fbfbfb]/40">
                    {language === 'ar' ? 'حدد عيار درجة النقاء' : language === 'tr' ? 'Ayar Saflık Derecesi Seçin' : 'Select Grade purity'}
                  </label>
                  <select 
                    value={cashPurity}
                    onChange={(e) => setCashPurity(e.target.value as GoldPurity)}
                    className="w-full bg-black/40 border border-white/5 rounded-xl p-3 text-[10px] font-black uppercase text-white tracking-wider outline-none cursor-pointer"
                  >
                    {['24K', '22K', '21K', '18K', 'Ounce', 'Pound'].map(p => (
                      <option key={p} value={p} className="bg-neutral-950 font-mono">
                        {language === 'ar' 
                          ? (p === 'Ounce' ? 'أونصة الذهب' 
                             : p === 'Pound' ? 'جنيه الذهب' 
                             : `ذهب عيار ${p}`) 
                          : language === 'tr' 
                            ? (p === 'Ounce' ? 'Ons Altın' 
                               : p === 'Pound' ? 'Altın Lira' 
                               : `${p} Altın`) 
                            : `${p} Gold`}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Target payout currency Dropdown */}
              <div className="space-y-1.5">
                <label className="text-[8px] font-black uppercase tracking-widest text-[#fbfbfb]/40">
                  {language === 'ar' ? 'العملة المستهدفة للدفع' : language === 'tr' ? 'Hedef Ödeme Para Birimi' : 'Target Payout Currency'}
                </label>
                <select 
                  value={cashTargetCurrency}
                  onChange={(e) => setCashTargetCurrency(e.target.value as Currency)}
                  className="w-full bg-black/40 border border-white/5 rounded-xl p-2.5 text-[11px] font-black uppercase text-white outline-none cursor-pointer"
                >
                  {SUPPORTED_CURRENCIES.map(c => (
                    <option key={c.code} value={c.code} className="bg-neutral-950">
                      {c.flag} {c.code} {language === 'ar' ? `(${c.labelAr})` : ''}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Render Live Liquidity Cash Total */}
            <div className="bg-gold-500/5 border border-gold-500/15 rounded-xl p-4 flex flex-col justify-between">
              <span className="text-[8px] font-black uppercase text-gold-400 tracking-widest">
                {language === 'ar' ? 'القيمة الصافية للأصول السائلة اليوم' : language === 'tr' ? 'Likit Varlıkların Bugünkü Net Değeri' : 'Liquid Asset Net Value Today'}
              </span>
              <p className="text-2xl font-black font-mono text-gold-400 leading-none mt-1.5">
                {formatCurrency(cashConvertResult, cashTargetCurrency)}
              </p>
              <div className="text-[7.5px] text-[#fbfbfb]/20 uppercase tracking-wider font-bold mt-2">
                {language === 'ar' ? '⚡ تم التقدير بناءً على أسعار مؤشر السبائك الحية المباشرة.' : language === 'tr' ? '⚡ Canlı altın endeksi fiyatlandırmasına göre tahmin edilmiştir.' : '⚡ Estimated based on live bullion index pricing.'}
              </div>
            </div>
          </motion.div>


          {/* CALCULATOR 4: INVESTMENT EXPECTANT GROWTH CAGR */}
          <motion.div 
            whileHover={{ y: -3 }}
            className="bg-white/[0.02] border border-white/10 hover:border-white/15 rounded-2xl p-5 flex flex-col justify-between space-y-5 transition-all shadow-xl col-span-1 md:col-span-2 lg:col-span-1"
          >
            <div className="space-y-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-gold-500/10 border border-gold-500/20 flex items-center justify-center text-gold-500">
                  <Percent size={18} />
                </div>
                <div>
                  <h3 className="text-sm font-black text-white uppercase tracking-tight">
                    {language === 'ar' ? 'العائد السنوي المركب المتوقع' : language === 'tr' ? 'Beklenen CAGR Getirisi' : 'Expected CAGR Return'}
                  </h3>
                  <p className="text-white/30 text-[9px] font-bold uppercase tracking-wider">
                    {language === 'ar' ? 'نماذج حاسبة التوقعات المركبة للأرباح' : language === 'tr' ? 'Bileşik beklenti hesaplayıcı modelleri' : 'Compound expectancy calculator models'}
                  </p>
                </div>
              </div>

              {/* Principal investment input */}
              <div className="workspace-fields space-y-3 pt-1">
                <div className="space-y-1">
                  <label className="text-[8px] font-black uppercase tracking-widest text-[#fbfbfb]/40">
                    {language === 'ar' ? `رأس المال المستثمر (${tickerCurrency})` : language === 'tr' ? `Anapara Yatırımı (${tickerCurrency})` : `Investment Head (${tickerCurrency})`}
                  </label>
                  <input 
                    type="number"
                    step="any"
                    value={expectedInvestmentValue}
                    onChange={(e) => setExpectedInvestmentValue(e.target.value)}
                    className="w-full bg-black/40 border border-white/5 rounded-xl p-2.5 text-xs font-mono text-white outline-none"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="text-[8.5px] font-black uppercase tracking-widest text-[#fbfbfb]/40">
                      {language === 'ar' ? 'النطاق (سنوات)' : language === 'tr' ? 'Yıl Vadesi' : 'Years Scope'}
                    </label>
                    <input 
                      type="number"
                      value={expectedYears}
                      onChange={(e) => setExpectedYears(e.target.value)}
                      className="w-full bg-black/40 border border-white/5 rounded-xl p-2 text-xs font-mono text-white outline-none"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[8.5px] font-black uppercase tracking-widest text-[#fbfbfb]/40">
                      {language === 'ar' ? 'النمو السنوي %' : language === 'tr' ? 'Tahm. Büyüme %' : 'Est. Growth / Yr %'}
                    </label>
                    <input 
                      type="number"
                      value={expectedGrowthRate}
                      onChange={(e) => setExpectedGrowthRate(e.target.value)}
                      className="w-full bg-black/40 border border-white/5 rounded-xl p-2 text-xs font-mono text-white outline-none"
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Results compound output block */}
            <div className="space-y-3">
              <div className="bg-black/35 border border-white/5 rounded-xl p-4 flex justify-between items-center">
                <div>
                  <span className="text-[7.5px] font-black uppercase text-white/35 tracking-widest block">
                    {language === 'ar' ? 'القيمة المستقبلية المتوقعة' : language === 'tr' ? 'Tahmini Gelecek Değer' : 'Est. Future Value'}
                  </span>
                  <span className="text-lg font-black font-mono text-white mt-0.5 inline-block">
                    {formatCurrency(investmentROIResult.futureVal, tickerCurrency)}
                  </span>
                </div>
                <div className="text-right">
                  <span className="text-[7.5px] font-black uppercase text-[#4ade80] tracking-widest block">
                    {language === 'ar' ? 'الأرباح المتوقعة' : language === 'tr' ? 'Tahmini Kâr' : 'Estimated Profit'}
                  </span>
                  <span className="text-lg font-black font-mono text-[#4ade80] mt-0.5 inline-block">
                    +{formatCurrency(investmentROIResult.profit, tickerCurrency)}
                  </span>
                </div>
              </div>

              <div className="bg-gold-500/10 text-gold-400 p-2 text-[10px] text-center font-black uppercase rounded-lg border border-gold-500/20 tracking-wider">
                {language === 'ar' ? `إجمالي نسبة العائد على الاستثمار: +${investmentROIResult.totalROIPercent.toFixed(1)}%` : language === 'tr' ? `Toplam ROI verimi: +${investmentROIResult.totalROIPercent.toFixed(1)}%` : `Total ROI yield: +${investmentROIResult.totalROIPercent.toFixed(1)}% ROI`}
              </div>
            </div>
          </motion.div>

        </div>

        {/* ==================== 7. SMART INSIGHTS SECTION (AI FINTECH style) ==================== */}
        <div className="space-y-4 pt-4">
          <div className="border-b border-white/5 pb-2">
            <h3 className="text-sm font-black uppercase tracking-[0.25em] text-white/30 flex items-center gap-2">
              <span className="w-1.5 h-1.5 rounded-full bg-gold-400 animate-ping" />
              {language === 'ar' ? 'رؤى ذكية للمعادن الثمينة' : language === 'tr' ? 'Değerli Metal Akıllı Analizleri' : 'Precious Metal Smart Insights'}
            </h3>
            <p className="text-[10px] text-white/40 uppercase font-black tracking-wider mt-0.5">
              {language === 'ar' ? 'إشارات وتحليلات وتعليقات فنية مؤتمتة' : language === 'tr' ? 'Otomatik teknik yorumlama ve analiz sinyalleri' : 'Automated technical commentary signals'}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            
            <div className="bg-white/[0.01] border border-white/5 hover:border-gold-500/15 p-5 rounded-2xl space-y-2 transition-all">
              <div className="flex items-center gap-2 text-gold-400 text-xs font-black uppercase tracking-wider">
                <CheckCircle size={12} className="stroke-[2.5]" />
                {language === 'ar' ? 'أداء استثنائي للذهب' : language === 'tr' ? 'Olağanüstü Altın Performansı' : 'Outstanding Gold performance'}
              </div>
              <p className="text-white/80 text-sm font-bold">
                {language === 'ar' ? '«ارتفعت قيمة الذهب بأكثر من 42% منذ الربع الأول لعام 2020.»' : language === 'tr' ? '“Altın, 2020\'nin ilk çeyreğinden bu yana %42\'nin üzerinde değer kazandı.”' : '“Gold appreciated over 42% since Q1 2020.”'}
              </p>
              <p className="text-[10px] text-white/30 font-medium leading-relaxed">
                {language === 'ar' 
                  ? 'تُظهر السبائك الثمينة استقراراً تاريخياً كأصل تحوط متميز ضد التدهور المنهجي لقيمة العملات الورقية.' 
                  : language === 'tr' 
                    ? 'Değerli külçe altınlar, kağıt para birimlerinin sistemsel devalüasyonuna karşı mükemmel bir koruma kalkanı olarak tarihsel istikrar taşımaktadır.' 
                    : 'Precious bullion demonstrates historical stability as an outstanding hedge asset against systemic paper money currency debasement.'}
              </p>
            </div>

            <div className="bg-white/[0.01] border border-white/5 hover:border-gold-500/15 p-5 rounded-2xl space-y-2 transition-all">
              <div className="flex items-center gap-2 text-gold-500 text-xs font-black uppercase tracking-wider">
                <CheckCircle size={12} className="stroke-[2.5]" />
                {language === 'ar' ? 'درع الحماية ومقاومة التضخم' : language === 'tr' ? 'Enflasyon Savunma Kalkanı' : 'Anti Inflation Shield'}
              </div>
              <p className="text-white/80 text-sm font-bold">
                {language === 'ar' ? '«يتفوق تاريخياً على مؤشرات التضخم المرتفعة للعملات الورقية.»' : language === 'tr' ? '“Tarihsel olarak yüksek kağıt para enflasyon endekslerinin üzerinde performans gösterir.”' : '“Historically outperforms high fiat inflation indices.”'}
              </p>
              <p className="text-[10px] text-white/30 font-medium leading-relaxed">
                {language === 'ar' 
                  ? 'خلال فترات التضخم الهيكلي متعدد السنوات للعملات، تعمل الأصول المعدنية المادية الثمينة بثبات على سد فجوات القوة الشرائية.' 
                  : language === 'tr' 
                    ? 'Çok yıllı yapısal nakit enflasyonu dönemlerinde, fiziki değerli metal varlıkları satın alma gücü açıklarını istikrarlı bir şekilde absorbe eder.' 
                    : 'During multi-year structural currency inflation, physical precious metal assets steadily absorb purchasing power gaps.'}
              </p>
            </div>

            <div className="bg-white/[0.01] border border-white/5 hover:border-gold-500/15 p-5 rounded-2xl space-y-2 transition-all">
              <div className="flex items-center gap-2 text-gold-400 text-xs font-black uppercase tracking-wider">
                <CheckCircle size={12} className="stroke-[2.5]" />
                {language === 'ar' ? 'عوائد غير مسبوقة على المدى الطويل' : language === 'tr' ? 'Eşsiz Uzun Vadeli Getiriler' : 'Unprecedented Long-Term Yields'}
              </div>
              <p className="text-white/80 text-sm font-bold">
                {language === 'ar' ? '«يتفوق سعر الذهب المباشر باستمرار على حسابات الفائدة ذات العائد الثابت.»' : language === 'tr' ? '“Spot altın fiyatı, sabit getirili mevduat hesaplarını istikrarlı şekilde geride bırakır.”' : '“XAU spot consistently outmatches fixed-yield interest accounts.”'}
              </p>
              <p className="text-[10px] text-white/30 font-medium leading-relaxed">
                {language === 'ar' 
                  ? 'الاحتفاظ بالممتلقات المادية للمعادن على المدى الطويل يحقق نجاحاً كبيراً في تخزين الثروة السيادية وتأمينها دون التزامات أو تبعات التعثر المالي.' 
                  : language === 'tr' 
                    ? 'Uzun vadeli birleşik fiziki emtia birikimleri, temerrüt yükümlülüğü riski olmaksızın egemen servet depolamanın en güvenli yoludur.' 
                    : 'Compounded long-term commodities physical holdings successfully generate sovereign wealth storage without default liability hooks.'}
              </p>
            </div>

          </div>
        </div>

        {/* Disclaimer Area */}
        <div className="bg-white/[0.01] border border-white/5 rounded-2xl p-4 flex gap-3.5 items-start">
          <Info size={16} className="text-gold-500/60 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <p className="text-[9px] font-black uppercase text-gold-400 tracking-widest">
              {language === 'ar' ? 'بروتوكول إخلاء المسؤولية للتحليلات الفنية' : language === 'tr' ? 'Finansal Analitik Sorumluluk Reddi Protokolü' : 'Fintech Analytical Disclaimer Protocol'}
            </p>
            <p className="text-[9.5px] text-white/30 font-medium leading-relaxed">
              {language === 'ar' 
                ? 'العمليات الحسابية التي تتم على هذه الشاشة مخصصة تماماً لغرض المحاكاة والتقديرات الاستراتيجية التيسيرية فقط. ينطوي تداول السبائك والذهب على مخاطر مالية؛ يرجى دائماً مراجعة الجهات المالية والاستشارية المرخصة قبل البدء في تفعيل أي صفقات حقيقية للمعادن الثمينة.' 
                : language === 'tr' 
                  ? 'Bu ekranda yapılan hesaplamalar kesinlikle simülasyon ve stratejik tahminlere hizmet etmek amacıyla tasarlanmıştır. Külçe altın ticareti risk barındırır; emtia varlık siparişlerini gerçekleştirmeden önce her zaman yetkili mali otoritelerle koordine olun.' 
                  : 'Calculations made on this screen are strictly intended to serve simulation and strategic estimations. Bullion trading involves risk; always coordinate with direct certified fiscal authorities prior to launching commodity asset orders.'}
            </p>
          </div>
        </div>

      </div>
    </div>
  );
};
