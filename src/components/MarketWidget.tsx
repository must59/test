import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { TrendingUp, TrendingDown, Coins, Zap } from 'lucide-react';
import { Currency } from '../types';
import { useMarketTicker } from '../hooks/useMarketTicker';
import { formatCurrency } from '../lib/utils';

interface AssetWidget {
  id: string;
  name: string;
  symbol: string;
  value: number;
  change: number;
  icon: string;
  sparklineData: number[];
}

export const MarketWidget: React.FC<{ currency: Currency }> = ({ currency }) => {
  const { stats } = useMarketTicker(currency);
  const [widgets, setWidgets] = useState<AssetWidget[]>([]);
  const [pulseAsset, setPulseAsset] = useState<string | null>(null);

  useEffect(() => {
    if (!stats) return;
    
    const list: AssetWidget[] = [
      {
        id: 'gold',
        name: 'Gold Spot',
        symbol: 'XAU',
        value: stats.gold,
        change: stats.changes.gold,
        icon: 'gold',
        sparklineData: [45, 48, 44, 49, 52, 48, 55, 59].map(v => v * (stats.gold / 55))
      },
      {
        id: 'silver',
        name: 'Silver Spot',
        symbol: 'XAG',
        value: stats.silver,
        change: stats.changes.silver,
        icon: 'silver',
        sparklineData: [26, 27.5, 27.2, 28, 28.5, 27.9, 28.32].map(v => v * (stats.silver / 28))
      },
      {
        id: 'bitcoin',
        name: 'Bitcoin',
        symbol: 'BTC',
        value: stats.bitcoin,
        change: stats.changes.bitcoin,
        icon: 'crypto',
        sparklineData: [62000, 63400, 64200, 63100, 65000, 65420].map(v => v * (stats.bitcoin / 65420))
      },
      {
        id: 'usdIndex',
        name: 'USD Index',
        symbol: 'DXY',
        value: stats.usdIndex,
        change: stats.changes.usdIndex,
        icon: 'currency',
        sparklineData: [104.2, 104.5, 104.8, 105.0, 105.1, 105.2]
      },
      {
        id: 'oil',
        name: 'Crude Oil',
        symbol: 'WTI',
        value: stats.oil,
        change: stats.changes.oil,
        icon: 'energy',
        sparklineData: [80.2, 79.5, 79.1, 78.0, 78.9, 78.45]
      }
    ];

    setWidgets((prev) => {
      // Find which assets changed price and set rapid highlight pulse
      if (prev.length > 0) {
        const changedId = list.find((item, idx) => item.value !== prev[idx]?.value)?.id;
        if (changedId) {
          setPulseAsset(changedId);
          setTimeout(() => setPulseAsset(null), 1000);
        }
      }
      return list;
    });
  }, [stats]);

  // Generate a premium SVG sparkline path
  const getSparklinePath = (data: number[], width = 90, height = 30) => {
    if (data.length === 0) return '';
    const min = Math.min(...data);
    const max = Math.max(...data);
    const range = max - min || 1;
    
    return data
      .map((val, i) => {
        const x = (i / (data.length - 1)) * width;
        const y = height - ((val - min) / range) * (height * 0.8) - (height * 0.1);
        return `${i === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`;
      })
      .join(' ');
  };

  return (
    <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
      {widgets.map((widget) => {
        const isPositive = widget.change >= 0;
        const sparkPath = getSparklinePath(widget.sparklineData);
        const isPulsing = pulseAsset === widget.id;

        return (
          <motion.div
            key={widget.id}
            whileHover={{ y: -3 }}
            className={`relative bg-white/[0.02] hover:bg-white/[0.05] border border-white/5 rounded-2xl p-4 flex flex-col justify-between transition-all overflow-hidden ${
              widget.id === 'gold' ? 'col-span-2 lg:col-span-1 border-gold-500/20 bg-gold-500/[0.01]' : ''
            }`}
          >
            {/* Background heat pulse glow */}
            <AnimatePresence>
              {isPulsing && (
                <motion.div 
                  initial={{ opacity: 0.1, scale: 0.8 }}
                  animate={{ opacity: 0, scale: 1.5 }}
                  exit={{ opacity: 0 }}
                  className={`absolute inset-0 pointer-events-none rounded-2xl ${
                    isPositive ? 'bg-green-500/10' : 'bg-red-500/10'
                  }`}
                />
              )}
            </AnimatePresence>

            <div className="flex justify-between items-start">
              <div>
                <p className="text-[10px] text-white/40 font-bold uppercase tracking-widest">{widget.name}</p>
                <p className="text-[9px] text-white/20 font-mono tracking-wider">{widget.symbol}</p>
              </div>
              <span className={`text-[9px] font-black uppercase tracking-tight px-1.5 py-0.5 rounded flex items-center gap-0.5 ${
                isPositive ? 'text-green-400 bg-green-400/5' : 'text-red-400 bg-red-400/5'
              }`}>
                {widget.change >= 0 ? '+' : ''}{widget.change.toFixed(2)}%
              </span>
            </div>

            <div className="flex items-end justify-between mt-4">
              <div>
                <p className={`text-base font-black font-mono transition-all duration-300 ${
                  isPulsing ? (isPositive ? 'text-green-400' : 'text-red-400') : 'text-white'
                }`}>
                  {widget.id === 'usdIndex' ? widget.value.toFixed(2) : formatCurrency(widget.value, currency)}
                </p>
              </div>

              {/* Custom SVG Mini sparkline trend */}
              <div className="w-[85px] h-[30px] shrink-0 opacity-80 group-hover:opacity-100 transition-opacity">
                <svg width="85" height="30" className="overflow-visible">
                  <path
                    d={sparkPath}
                    fill="none"
                    stroke={isPositive ? '#4ade80' : '#f87171'}
                    strokeWidth="1.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </div>
            </div>
          </motion.div>
        );
      })}
    </div>
  );
};
