import React, { useState, useEffect, useMemo, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'motion/react';
import { 
  TrendingUp, 
  TrendingDown, 
  Sparkles, 
  RefreshCw, 
  Bell, 
  Calculator, 
  Zap, 
  Clock, 
  Settings, 
  Sliders, 
  ChevronUp, 
  ChevronDown, 
  CalendarDays, 
  CheckCircle,
  Eye,
  EyeOff,
  Layers,
  HelpCircle,
  Activity,
  Award,
  BookOpen,
  DollarSign
} from 'lucide-react';
import { useStore } from '../store/useStore';
import { GoldPurity, Currency } from '../types';
import { formatCurrency, cn } from '../lib/utils';
import { marketService, CURRENCY_RATES, SUPPORTED_CURRENCIES } from '../services/marketService';
import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip, CartesianGrid, ReferenceLine, Line } from 'recharts';

// Purity base rates scaling multipliers in order to make distinct charts
const PURITY_SCALES: Record<GoldPurity, number> = {
  '24K': 1.0,
  '22K': 0.916,
  '21K': 0.875,
  '18K': 0.75,
  'Ounce': 31.1035, // grams per ounce approx scale
  'Pound': 8.0,      // British Sovereign weight approx
};

export const ChartsPage = () => {
  const navigate = useNavigate();
  const { currency } = useStore();
  const [activeCurrency, setActiveCurrency] = useState<Currency>(currency);

  // Sync state with global store currency selection
  useEffect(() => {
    setActiveCurrency(currency);
  }, [currency]);

  // Chart configuration state
  const [activePurity, setActivePurity] = useState<GoldPurity>('24K');
  const [timeframe, setTimeframe] = useState<'1H' | '1D' | '1W' | '1M' | '6M' | '1Y' | 'ALL'>('1D');
  const [isLoading, setIsLoading] = useState(false);

  // Overlay Switch Toggles
  const [showSMA, setShowSMA] = useState(true);
  const [showSupport, setShowSupport] = useState(false);
  const [showResistance, setShowResistance] = useState(false);
  const [showTrendLine, setShowTrendLine] = useState(false);

  // Fluctuating ticker value state
  const [fluctuationDelta, setFluctuationDelta] = useState(0);
  const [recentFlash, setRecentFlash] = useState<'up' | 'down' | 'none'>('none');

  // Trigger brief shimmer loading when changing timeframe or purity
  const triggerLoading = () => {
    setIsLoading(true);
    const timer = setTimeout(() => {
      setIsLoading(false);
    }, 450);
    return () => clearTimeout(timer);
  };

  useEffect(() => {
    triggerLoading();
  }, [timeframe, activePurity]);

  // Periodic tiny fluctuations simulation (Binance style ticker)
  useEffect(() => {
    const timer = setInterval(() => {
      const isUp = Math.random() > 0.48; // slightly upward bias
      const delta = (Math.random() * 0.15) * (isUp ? 1 : -1);
      setFluctuationDelta((prev) => prev + delta);
      setRecentFlash(isUp ? 'up' : 'down');
      
      const flashTimer = setTimeout(() => {
        setRecentFlash('none');
      }, 1000);
      return () => clearTimeout(flashTimer);
    }, 3800);

    return () => clearInterval(timer);
  }, []);

  // Map currency exchange rates for computations
  const currencyRate = useMemo(() => {
    return CURRENCY_RATES[activeCurrency] || 1;
  }, [activeCurrency]);

  // Establish stable baseline price based on selected purity
  const basePricePerGramUSD = 75.42;
  const selectedPurityBaseUSD = useMemo(() => {
    return basePricePerGramUSD * PURITY_SCALES[activePurity];
  }, [activePurity]);

  // Compute live fluctuating market metrics
  const liveSpotPrice = useMemo(() => {
    const baseValue = selectedPurityBaseUSD * currencyRate;
    return baseValue + (fluctuationDelta * PURITY_SCALES[activePurity]);
  }, [selectedPurityBaseUSD, currencyRate, fluctuationDelta, activePurity]);

  // Generate highly polished realistic simulated chart data based on timeframe
  const chartData = useMemo(() => {
    let dataPoints = 24;
    let formatLabel = (i: number) => `${i}:00`;
    let volatility = 0.003; // typical hourly deviation
    
    switch (timeframe) {
      case '1H':
        dataPoints = 30;
        formatLabel = (i: number) => {
          const mins = i * 2;
          return `${mins}m ago`;
        };
        volatility = 0.0008;
        break;
      case '1D':
        dataPoints = 24;
        formatLabel = (i: number) => `${i}:00`;
        volatility = 0.002;
        break;
      case '1W':
        dataPoints = 7;
        const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
        formatLabel = (i: number) => days[i] || `Day ${i}`;
        volatility = 0.008;
        break;
      case '1M':
        dataPoints = 30;
        formatLabel = (i: number) => `May ${i + 1}`;
        volatility = 0.015;
        break;
      case '6M':
        dataPoints = 24;
        formatLabel = (i: number) => `Wk ${i + 1}`;
        volatility = 0.035;
        break;
      case '1Y':
        dataPoints = 12;
        const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
        formatLabel = (i: number) => months[i % 12];
        volatility = 0.06;
        break;
      case 'ALL':
        dataPoints = 16;
        formatLabel = (i: number) => `${2010 + i}`;
        volatility = 0.12;
        break;
    }

    // Seeded random simulation walk
    const baseline = selectedPurityBaseUSD * currencyRate + (fluctuationDelta * 0.2);
    const data: { time: string; value: number; sma?: number; trendLine?: number }[] = [];
    let prevVal = baseline * (1 - volatility * (dataPoints / 2));

    for (let i = 0; i < dataPoints; i++) {
      const stepChange = (Math.sin(i * 0.5) * 0.01) + (Math.cos(i * 0.2) * 0.005) + ((Math.random() - 0.49) * volatility);
      let currentVal = prevVal * (1 + stepChange);
      
      // Keep the final data point completely synchronized with our real-time active price tick!
      if (i === dataPoints - 1) {
        currentVal = liveSpotPrice;
      }

      data.push({
        time: formatLabel(i),
        value: Number(currentVal.toFixed(2)),
      });
      prevVal = currentVal;
    }

    // Overlay Calculation: SMA (Simple Moving Average) window = 5
    const windowSize = 4;
    for (let i = 0; i < data.length; i++) {
      let sum = 0;
      let count = 0;
      for (let w = Math.max(0, i - windowSize + 1); w <= i; w++) {
        sum += data[w].value;
        count++;
      }
      data[i].sma = Number((sum / count).toFixed(2));
    }

    // Overlay Calculation: Straight trendline fit
    const startVal = data[0].value;
    const endVal = data[data.length - 1].value;
    const increment = (endVal - startVal) / (dataPoints - 1 || 1);
    for (let i = 0; i < data.length; i++) {
      data[i].trendLine = Number((startVal + (increment * i)).toFixed(2));
    }

    return data;
  }, [timeframe, selectedPurityBaseUSD, currencyRate, fluctuationDelta, liveSpotPrice]);

  // Calculate local Support and Resistance thresholds
  const { supportLevel, resistanceLevel, dailyHigh, dailyLow, percentageChange } = useMemo(() => {
    const vals = chartData.map(d => d.value);
    const maxVal = Math.max(...vals);
    const minVal = Math.min(...vals);
    
    // Support sits slightly below the range min, Resistance sits slightly above
    const supportMockValue = minVal * 0.994;
    const resistanceMockValue = maxVal * 1.006;

    const startPrice = chartData[0]?.value || 1;
    const endPrice = chartData[chartData.length - 1]?.value || 1;
    const changePct = ((endPrice - startPrice) / startPrice) * 100;

    return {
      supportLevel: Number(supportMockValue.toFixed(2)),
      resistanceLevel: Number(resistanceMockValue.toFixed(2)),
      dailyHigh: Number((maxVal * 1.001).toFixed(2)),
      dailyLow: Number((minVal * 0.999).toFixed(2)),
      percentageChange: Number(changePct.toFixed(2)),
    };
  }, [chartData]);

  // Tech indicator readings based on slope and SMA crosses
  const coreTechnicalSignal = useMemo(() => {
    if (percentageChange > 1.2) return { text: 'Strong Buy', class: 'bg-green-500/15 text-green-400 border-green-500/30' };
    if (percentageChange > 0.2) return { text: 'Buy', class: 'bg-green-500/10 text-green-400/90 border-green-500/20' };
    if (percentageChange < -1.2) return { text: 'Strong Sell', class: 'bg-red-500/15 text-red-400 border-red-500/30' };
    if (percentageChange < -0.2) return { text: 'Sell', class: 'bg-red-500/10 text-red-400/90 border-red-500/20' };
    return { text: 'Neutral / Hold', class: 'bg-white/5 text-white/50 border-white/10' };
  }, [percentageChange]);

  return (
    <div className="min-h-screen bg-[#030303] text-[#fbfbfb] selection:bg-gold-500 selection:text-black">
      
      {/* 24h Premium Ticker Row */}
      <div className="h-1 bg-gradient-to-r from-gold-500/20 via-gold-500 to-gold-500/10" />

      {/* Main Layout Grid */}
      <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-10 max-w-7xl space-y-10 relative">
        
        {/* Cinematic Backdrop Atmospheric Radial Glows */}
        <div className="absolute top-0 right-1/4 -translate-y-1/2 w-[700px] h-[450px] bg-gold-500/5 blur-[150px] pointer-events-none rounded-full" />
        <div className="absolute bottom-1/4 left-1/3 w-[600px] h-[600px] bg-gold-400/5 blur-[160px] pointer-events-none rounded-full" />

        {/* HERO HEADER */}
        <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6 pb-6 border-b border-white/5 relative z-10">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 px-3 py-1 bg-gold-500/10 border border-gold-500/20 text-gold-400 text-[10px] font-black uppercase tracking-[0.2em] rounded-full">
              <Sparkles size={11} className="animate-spin text-gold-400" />
              Real-Time Commodities Analytical Engine
            </div>
            <h1 className="text-4xl md:text-5xl lg:text-6xl font-black tracking-tight uppercase leading-none">
              Advanced Gold <span className="gold-gradient-text">Charts</span>
            </h1>
            <p className="text-white/50 text-sm max-w-2xl leading-relaxed">
              Explore professional world-class real-time charting overlays. Dynamically compare gold purity indices, simulate timeline yields, and track custom tech filters.
            </p>
          </div>

          {/* Quick Base Options */}
          <div className="flex items-center gap-3 bg-white/[0.03] border border-white/10 rounded-xl px-3 py-2 shrink-0 self-stretch lg:self-auto justify-between">
            <span className="text-[10px] font-black text-white/40 uppercase tracking-widest pl-1">Base Currency:</span>
            <span className="text-gold-400 text-xs font-black uppercase tracking-widest font-mono">
              {activeCurrency} Spot Feed
            </span>
          </div>
        </div>

        {/* ACTIVE SELECTORS ROW: PURITIES & TIMEFRAME SPANS */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-center relative z-10 bg-white/[0.01] border border-white/5 p-4 rounded-2xl backdrop-blur-3xl">
          
          {/* Purity selector buttons (7 columns) */}
          <div className="lg:col-span-7 space-y-2">
            <span className="text-[8px] font-black text-white/40 uppercase tracking-widest block ml-1">Asset Grade Purity</span>
            <div className="flex flex-wrap gap-2">
              {(['24K', '22K', '21K', '18K', 'Ounce', 'Pound'] as GoldPurity[]).map((purity) => (
                <button
                  key={purity}
                  onClick={() => setActivePurity(purity)}
                  className={cn(
                    "px-4 py-2.5 rounded-xl text-xs font-black uppercase tracking-wider transition-all border outline-none",
                    activePurity === purity 
                      ? "gold-gradient-bg text-black border-gold-400 shadow-lg shadow-gold-500/10"
                      : "bg-black/30 text-white/50 border-white/5 hover:text-white hover:border-white/15"
                  )}
                >
                  {purity} Gold
                </button>
              ))}
            </div>
          </div>

          {/* Timeframe tab items (5 columns) */}
          <div className="lg:col-span-5 space-y-2 lg:text-right">
            <span className="text-[8px] font-black text-white/40 uppercase tracking-widest block mr-1">Timeframe Range</span>
            <div className="flex bg-black/60 border border-white/5 p-1 rounded-xl justify-between">
              {(['1H', '1D', '1W', '1M', '6M', '1Y', 'ALL'] as const).map((tf) => (
                <button
                  key={tf}
                  onClick={() => setTimeframe(tf)}
                  className={cn(
                    "px-3 py-2 text-[10px] uppercase font-black rounded-lg transition-all flex-1",
                    timeframe === tf 
                      ? "bg-gold-500/10 text-gold-400 border border-gold-500/15 font-black shrink-0" 
                      : "text-white/40 hover:text-white hover:bg-white/[0.02]"
                  )}
                >
                  {tf}
                </button>
              ))}
            </div>
          </div>

        </div>

        {/* PRIMARY CHANNELS: FLOATING STATUS BAR & CHART LAYOUT */}
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-8 items-start relative z-10">
          
          {/* LEFT 9 COLUMNS: THE MAIN LUXURIOUS CHART AREA & CONTROLS */}
          <div className="xl:col-span-9 space-y-6">
            
            {/* 1. GLASSMORPHISM FLOATING STATUS BAR */}
            <div className="bg-gradient-to-r from-neutral-900/90 to-black border border-white/10 rounded-2xl p-4 md:p-6 flex flex-wrap gap-6 items-center justify-between shadow-xl backdrop-blur-2xl relative overflow-hidden">
              <div className="absolute top-0 right-0 w-32 h-32 bg-gold-500/5 blur-2xl pointer-events-none rounded-full" />
              
              {/* Asset title & dynamic live status */}
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-xl bg-gold-500/10 border border-gold-500/20 flex items-center justify-center text-gold-500">
                  <Activity size={22} className="animate-pulse" />
                </div>
                <div>
                  <div className="flex items-center gap-1.5">
                    <h3 className="text-lg font-black uppercase text-white tracking-tight">{activePurity} Spot Bullion</h3>
                    <span className="w-2 h-2 rounded-full bg-green-400 animate-ping" />
                  </div>
                  <p className="text-[10px] text-white/40 uppercase font-black tracking-widest flex items-center gap-1">
                    <Clock size={11} className="text-white/30" /> Trading Session Active
                  </p>
                </div>
              </div>

              {/* Live Interactive rate count */}
              <div className="flex items-center gap-8">
                <div>
                  <span className="text-[8px] font-black uppercase tracking-widest text-[#fbfbfb]/40 block mb-0.5">Live Market Ask</span>
                  <div className="flex items-center gap-2">
                    <span 
                      className={cn(
                        "text-xl md:text-2xl font-black font-mono transition-colors duration-500",
                        recentFlash === 'up' ? 'text-green-400 text-shadow-glow' : recentFlash === 'down' ? 'text-red-400 text-shadow-glow' : 'text-gold-400'
                      )}
                    >
                      {formatCurrency(liveSpotPrice, activeCurrency)}
                    </span>
                    <span className={cn(
                      "text-xs font-black px-1.5 py-0.5 rounded leading-none text-right flex items-center gap-0.5 font-mono",
                      percentageChange >= 0 ? "bg-green-500/10 text-green-400" : "bg-red-500/10 text-red-400"
                    )}>
                      {percentageChange >= 0 ? "+" : ""}{percentageChange.toFixed(2)}%
                    </span>
                  </div>
                </div>

                {/* Vertical Separator */}
                <div className="w-[1px] h-10 bg-white/5 hidden sm:block" />

                {/* Ranges */}
                <div className="hidden sm:block">
                  <span className="text-[8px] font-black uppercase tracking-widest text-white/40 block mb-1">Timeframe bounds</span>
                  <div className="flex items-center gap-4 text-xs font-mono font-medium">
                    <div>
                      <span className="text-[9px] font-black uppercase text-[#ef4444] tracking-widest block">Period Low</span>
                      <span className="text-white font-mono">{formatCurrency(dailyLow, activeCurrency)}</span>
                    </div>
                    <div>
                      <span className="text-[9px] font-black uppercase text-[#22c55e] tracking-widest block">Period High</span>
                      <span className="text-white font-mono">{formatCurrency(dailyHigh, activeCurrency)}</span>
                    </div>
                  </div>
                </div>
              </div>

            </div>

            {/* 2. CHOSEN CHART WINDOW WITH OVERLAY GRAPH */}
            <div className="bg-[#080808] border border-white/10 rounded-2xl p-5 md:p-6 space-y-6 relative overflow-hidden shadow-2xl">
              
              {/* Overlay Toggle Controllers (Top Header inside chart container) */}
              <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-white/5 bg-black/30 -mx-6 px-6 -mt-6 rounded-t-2xl py-4">
                <div className="flex items-center gap-2">
                  <Sliders size={13} className="text-gold-500" />
                  <span className="text-[9px] font-black uppercase tracking-widest text-white/50">Technical Drawing Overlays:</span>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  {/* SMA Toggle */}
                  <label className="flex items-center gap-2 cursor-pointer select-none bg-white/[0.02] hover:bg-white/[0.04] p-1.5 rounded-lg border border-white/5">
                    <input 
                      type="checkbox" 
                      className="accent-gold-500 h-3.5 w-3.5"
                      checked={showSMA}
                      onChange={(e) => setShowSMA(e.target.checked)}
                    />
                    <span className="text-[9px] font-black uppercase text-[#fa9a34]">Moving Average</span>
                  </label>

                  {/* Support Line */}
                  <label className="flex items-center gap-2 cursor-pointer select-none bg-white/[0.02] hover:bg-white/[0.04] p-1.5 rounded-lg border border-white/5">
                    <input 
                      type="checkbox" 
                      className="accent-gold-500 h-3.5 w-3.5"
                      checked={showSupport}
                      onChange={(e) => setShowSupport(e.target.checked)}
                    />
                    <span className="text-[9px] font-black uppercase text-[#22c55e]">Support Level</span>
                  </label>

                  {/* Resistance Line */}
                  <label className="flex items-center gap-2 cursor-pointer select-none bg-white/[0.02] hover:bg-white/[0.04] p-1.5 rounded-lg border border-white/5">
                    <input 
                      type="checkbox" 
                      className="accent-gold-500 h-3.5 w-3.5"
                      checked={showResistance}
                      onChange={(e) => setShowResistance(e.target.checked)}
                    />
                    <span className="text-[9px] font-black uppercase text-[#ef4444]">Resistance Level</span>
                  </label>

                  {/* Trend Indicator Line */}
                  <label className="flex items-center gap-2 cursor-pointer select-none bg-white/[0.02] hover:bg-white/[0.04] p-1.5 rounded-lg border border-white/5">
                    <input 
                      type="checkbox" 
                      className="accent-gold-500 h-3.5 w-3.5"
                      checked={showTrendLine}
                      onChange={(e) => setShowTrendLine(e.target.checked)}
                    />
                    <span className="text-[9px] font-black uppercase text-[#38bdf8]">Diagonal Trend</span>
                  </label>
                </div>
              </div>

              {/* Primary Interactive Chart canvas */}
              {isLoading ? (
                <div className="h-[360px] w-full flex flex-col items-center justify-center space-y-4">
                  <div className="w-10 h-10 rounded-full border-2 border-gold-500/20 border-t-gold-500 animate-spin" />
                  <p className="text-[10px] uppercase font-black tracking-widest text-[#fbfbfb]/30">Synchronizing market timelines...</p>
                </div>
              ) : (
                <div className="h-[360px] w-full font-mono text-xs select-none">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={chartData} margin={{ top: 20, right: 10, left: 10, bottom: 5 }}>
                      <defs>
                        <linearGradient id="mainGoldColorGrad" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#d4af37" stopOpacity={0.25} />
                          <stop offset="95%" stopColor="#d4af37" stopOpacity={0.0} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.02)" />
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
                      
                      {/* Interactive Custom Tooltip following pointer movement */}
                      <Tooltip 
                        content={<CustomChartTooltip activeCurrency={activeCurrency} />} 
                      />

                      {/* Moving Average Line overlay */}
                      {showSMA && (
                        <Line 
                          type="monotone" 
                          dataKey="sma" 
                          stroke="#fa9a34" 
                          strokeWidth={1.5} 
                          dot={false}
                          strokeDasharray="4 3"
                          animationDuration={800}
                        />
                      )}

                      {/* Straight Linear diagonal trend level indicator */}
                      {showTrendLine && (
                        <Line 
                          type="monotone" 
                          dataKey="trendLine" 
                          stroke="#38bdf8" 
                          strokeWidth={1.5} 
                          dot={false}
                          animationDuration={800}
                        />
                      )}

                      {/* Support Reference Threshold horizontal line */}
                      {showSupport && (
                        <ReferenceLine 
                          y={supportLevel} 
                          stroke="#22c55e" 
                          strokeWidth={1.5}
                          strokeDasharray="5 5"
                          label={{ 
                            value: `SUPPORT LEVEL: ${formatCurrency(supportLevel, activeCurrency)}`, 
                            fill: '#22c55e', 
                            fontSize: 7.5, 
                            fontWeight: 'bold', 
                            position: 'top' 
                          }} 
                        />
                      )}

                      {/* Resistance Reference Threshold horizontal line */}
                      {showResistance && (
                        <ReferenceLine 
                          y={resistanceLevel} 
                          stroke="#ef4444" 
                          strokeWidth={1.5}
                          strokeDasharray="5 5"
                          label={{ 
                            value: `RESISTANCE LEVEL: ${formatCurrency(resistanceLevel, activeCurrency)}`, 
                            fill: '#ef4444', 
                            fontSize: 7.5, 
                            fontWeight: 'bold', 
                            position: 'bottom' 
                          }} 
                        />
                      )}

                      {/* Main Bullion Spot Line */}
                      <Area 
                        type="monotone" 
                        dataKey="value" 
                        stroke="#d4af37" 
                        strokeWidth={2.5}
                        fillOpacity={1} 
                        fill="url(#mainGoldColorGrad)" 
                        animationDuration={1100}
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              )}

              {/* Floating quick summary index indicator */}
              <div className="pt-4 border-t border-white/5 flex flex-col sm:flex-row justify-between items-center gap-4 bg-black/30 -mx-6 px-6 -mb-6 py-4">
                <div className="flex items-center gap-1 text-[9px] text-[#fbfbfb]/40 font-bold uppercase tracking-wider">
                  <Zap size={10} className="text-gold-400" />
                  <span>Interactive Crosshair Activated. Move cursor over chart to audits indices.</span>
                </div>
                <div className="flex items-center gap-1 bg-white/5 border border-white/5 rounded px-2.5 py-1 text-[8.5px] font-bold text-white/50 uppercase">
                  <span>Sentiment Benchmark: 81% Bullish</span>
                </div>
              </div>

            </div>

            {/* ACTION TRIGGERS INTEGRATION ROW */}
            <div className="bg-white/[0.02] border border-white/10 rounded-2xl p-4 flex flex-col md:flex-row justify-between items-center gap-4">
              <div>
                <p className="text-xs font-black uppercase text-gold-400 tracking-wider">Need Premium Analytical Estimators?</p>
                <p className="text-[10px] text-white/40 font-bold uppercase tracking-widest mt-0.5">Evaluate buy/sell rates, leverage margins, and historic yield ROI simulator</p>
              </div>
              <div className="flex gap-3 w-full md:w-auto">
                <button 
                  onClick={() => navigate('/calculator')}
                  className="w-full md:w-auto px-5 py-3 h-[42px] bg-white/5 hover:bg-white/10 border border-white/10 rounded-xl text-[10px] font-black uppercase tracking-widest text-[#fbfbfb] flex items-center justify-center gap-2 transition-all active:scale-95"
                >
                  <Calculator size={13} className="text-gold-400" />
                  Gold Calculator
                </button>
                <button 
                  onClick={() => navigate('/alerts')}
                  className="w-full md:w-auto px-6 py-3 h-[42px] gold-gradient-bg text-black font-black uppercase tracking-widest text-[10px] rounded-xl flex items-center justify-center gap-1.5 hover:scale-[1.02] active:scale-95 transition-all shadow-xl shadow-gold-500/10"
                >
                  <Bell size={13} className="stroke-[2.5]" />
                  Setup Alerts
                </button>
              </div>
            </div>

          </div>

          {/* RIGHT 3 COLUMNS: STATS SIDEBAR & ADVANCED AI STATS */}
          <div className="xl:col-span-3 space-y-6">
            
            {/* STATS FLOATING CARD GRID */}
            <div className="bg-[#0c0c0c] border border-white/10 rounded-2xl p-5 md:p-6 space-y-5 shadow-xl">
              <div>
                <h4 className="text-xs font-black uppercase text-gold-400 tracking-widest flex items-center gap-1.5">
                  <Sliders size={13} />
                  Bullion Statistics
                </h4>
                <p className="text-[9px] text-[#fbfbfb]/40 uppercase font-black mt-0.5 tracking-wider">Financial telemetry indexes</p>
              </div>

              <div className="space-y-3 font-mono text-xs">
                
                {/* Stat block 1 */}
                <div className="bg-black/35 p-3 rounded-xl border border-white/5 space-y-1">
                  <span className="text-[8px] font-black uppercase text-white/35 tracking-wider block">Est. Market Spread</span>
                  <div className="flex justify-between items-center">
                    <span className="font-bold text-white font-mono">0.82%</span>
                    <span className="text-[8px] bg-green-500/10 text-green-400 px-1 rounded uppercase font-black font-sans leading-none">Healthy</span>
                  </div>
                </div>

                {/* Stat block 2 */}
                <div className="bg-black/35 p-3 rounded-xl border border-white/5 space-y-1">
                  <span className="text-[8px] font-black uppercase text-white/35 tracking-wider block">Estimated Volatility</span>
                  <div className="flex justify-between items-center">
                    <span className="font-bold text-white font-mono">0.428%</span>
                    <span className="text-[8.5px] text-white/50 select-none">Daily Beta</span>
                  </div>
                </div>

                {/* Stat block 3 */}
                <div className="bg-black/35 p-3 rounded-xl border border-white/5 space-y-1">
                  <span className="text-[8px] font-black uppercase text-white/35 tracking-wider block">Period CAGR Yield</span>
                  <div className="flex justify-between items-center">
                    <span className={cn("font-bold font-mono", percentageChange >= 0 ? "text-green-400" : "text-red-400")}>
                      {percentageChange >= 0 ? "+" : ""}{percentageChange.toFixed(2)}%
                    </span>
                    <span className="text-[8.5px] text-white/35 uppercase font-medium">ROI Index</span>
                  </div>
                </div>

                {/* Stat block 4 */}
                <div className="bg-black/35 p-3 rounded-xl border border-white/5 space-y-1">
                  <span className="text-[8px] font-black uppercase text-white/35 tracking-wider block">Calculated Technical Signal</span>
                  <div className={cn(
                    "text-[10px] font-black px-2 py-1 border rounded text-center uppercase tracking-wide font-sans",
                    coreTechnicalSignal.class
                  )}>
                    {coreTechnicalSignal.text}
                  </div>
                </div>

              </div>
            </div>

            {/* AI SMART MACRO INSIGHTS BLOCK */}
            <div className="space-y-4">
              <span className="text-[9px] font-black uppercase tracking-[0.25em] text-white/30 flex items-center gap-1.5 pl-1">
                <Sparkles size={11} className="text-gold-500 animate-spin" />
                Sovereign Gold Insights
              </span>

              <div className="space-y-3 text-xs">
                
                {/* Card 1 */}
                <div className="bg-white/[0.01] hover:bg-white/[0.02] border border-white/5 p-4 rounded-xl space-y-1 transition-all">
                  <div className="flex items-center gap-1.5 text-[9px] font-black uppercase text-green-400 tracking-wider">
                    <CheckCircle size={11} className="stroke-[2.5]" /> Bulish Slope bounds
                  </div>
                  <p className="text-[#fbfbfb] font-extrabold text-[11px] uppercase tracking-tight leading-tight">Support Found firmly at key spot</p>
                  <p className="text-[9.5px] text-white/40 leading-relaxed font-semibold">
                    Gold retains extremely high purchasing power storage metrics over currency index debasement bounds.
                  </p>
                </div>

                {/* Card 2 */}
                <div className="bg-white/[0.01] hover:bg-white/[0.02] border border-white/5 p-4 rounded-xl space-y-1 transition-all">
                  <div className="flex items-center gap-1.5 text-[9px] font-black uppercase text-gold-400 tracking-wider">
                    <CheckCircle size={11} className="stroke-[2.5]" /> Momentum shift
                  </div>
                  <p className="text-[#fbfbfb] font-extrabold text-[11px] uppercase tracking-tight leading-tight">Inflation hedge premiums up</p>
                  <p className="text-[9.5px] text-white/40 leading-relaxed font-semibold">
                    Federal reserve rate expectations trigger safe-haven commodities demand among sovereign accounts.
                  </p>
                </div>

              </div>
            </div>

          </div>

        </div>

        {/* Disclaimer Protocol Segment */}
        <div className="bg-white/[0.01] border border-white/5 rounded-2xl p-4 flex gap-3.5 items-start relative z-10">
          <BookOpen size={16} className="text-gold-500/60 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <p className="text-[9px] font-black uppercase text-gold-400 tracking-widest leading-none">Commodities Risk Disclosure</p>
            <p className="text-[9.5px] text-white/30 font-medium leading-relaxed">
              Historical performance index, SMA thresholds, support metrics, and trend lines shown on this dashboard are mathematical simulations built strictly for educational data analysis. Ensure professional authorization before launching real spot orders.
            </p>
          </div>
        </div>

      </div>
    </div>
  );
};

// Custom interactive Hover Tooltip Component matches modern TradingView style
interface TooltipProps {
  active?: boolean;
  payload?: any;
  activeCurrency: Currency;
}

const CustomChartTooltip: React.FC<TooltipProps | any> = ({ active, payload, activeCurrency }) => {
  if (active && payload && payload.length) {
    const dataPoint = payload[0].payload;
    return (
      <div className="bg-[#0c0c0c] border border-white/10 p-3.5 rounded-xl space-y-2 shadow-2xl skew-x-[-1deg]">
        <div className="flex items-center justify-between gap-6 border-b border-white/5 pb-1.5">
          <span className="text-[9px] font-black text-white/45 uppercase tracking-widest">{dataPoint.time} Timestamp</span>
          <span className="text-[7.5px] font-black bg-green-500/15 text-green-400 px-1.5 py-0.5 rounded uppercase font-sans tracking-wide">Live Feed</span>
        </div>
        
        <div className="space-y-1 font-mono text-[11px]">
          <div className="flex items-center justify-between gap-4">
            <span className="text-[#ffe395] font-black">Spot Rate:</span>
            <span className="text-[#ffe395] font-black text-xs">{formatCurrency(dataPoint.value, activeCurrency)}</span>
          </div>
          {dataPoint.sma !== undefined && (
            <div className="flex items-center justify-between gap-4">
              <span className="text-white/40 font-bold">MA Line:</span>
              <span className="text-white/60 font-medium font-mono">{formatCurrency(dataPoint.sma, activeCurrency)}</span>
            </div>
          )}
        </div>

        <div className="pt-1.5 border-t border-white/5 flex justify-between text-[8px] font-black uppercase tracking-wider text-white/30">
          <span>Market: Open</span>
          <span>Spread Match: ~0.8%</span>
        </div>
      </div>
    );
  }
  return null;
};
