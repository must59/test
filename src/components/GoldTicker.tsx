import React, { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { TrendingUp, TrendingDown } from 'lucide-react';
import { Currency } from '../types';
import { useGoldPrices } from '../hooks/useGoldPrices';
import { useMarketTicker } from '../hooks/useMarketTicker';
import { formatCurrency } from '../lib/utils';

interface TickerItem {
  name: string;
  price: number;
  change: number;
}

export const GoldTicker: React.FC<{ currency: Currency }> = ({ currency }) => {
  const { pricesList: goldPrices } = useGoldPrices(currency);
  const { stats } = useMarketTicker(currency);
  const [items, setItems] = useState<TickerItem[]>([]);

  useEffect(() => {
    if (goldPrices.length === 0 || !stats) return;

    const computedItems: TickerItem[] = [
      ...goldPrices.map(g => ({
        name: `${g.purity} Gold`,
        price: g.buyPrice,
        change: g.change
      })),
      { name: 'Silver Spot', price: stats.silver, change: stats.changes.silver },
      { name: 'Bitcoin (BTC)', price: stats.bitcoin, change: stats.changes.bitcoin },
      { name: 'USD Index', price: stats.usdIndex, change: stats.changes.usdIndex },
      { name: 'Crude Oil', price: stats.oil, change: stats.changes.oil }
    ];
    setItems(computedItems);
  }, [goldPrices, stats]);

  return (
    <div className="w-full bg-black/40 border-y border-white/5 py-2.5 overflow-hidden backdrop-blur-md relative z-10">
      {/* Absolute fades for premium blend */}
      <div className="absolute left-0 top-0 bottom-0 w-24 bg-gradient-to-r from-black/80 to-transparent pointer-events-none z-10" />
      <div className="absolute right-0 top-0 bottom-0 w-24 bg-gradient-to-l from-black/80 to-transparent pointer-events-none z-10" />
      
      <div className="flex whitespace-nowrap overflow-x-auto scrollbar-none gap-6 px-6 py-0.5 animate-scrolling-ticker">
        {/* Double items for seamless marquee illusion or smooth simple flex */}
        <div className="flex gap-8 items-center shrink-0">
          {items.map((item, index) => {
            const isPositive = item.change >= 0;
            return (
              <div 
                key={`${item.name}-${index}`} 
                className="inline-flex items-center gap-2 bg-white/[0.02] border border-white/5 rounded-full px-3 py-1 text-xs"
              >
                <span className="text-white/40 font-bold uppercase tracking-wider text-[9px]">{item.name}</span>
                <span className="text-white font-mono font-black">{formatCurrency(item.price, currency)}</span>
                <span className={`inline-flex items-center gap-0.5 text-[10px] font-bold ${isPositive ? 'text-green-400' : 'text-red-400'}`}>
                  {isPositive ? <TrendingUp size={10} /> : <TrendingDown size={10} />}
                  {isPositive ? '+' : ''}{item.change.toFixed(2)}%
                </span>
              </div>
            );
          })}
        </div>
        {/* Mirror Items for mobile or overflow support */}
        <div className="hidden md:flex gap-8 items-center shrink-0">
          {items.map((item, index) => {
            const isPositive = item.change >= 0;
            return (
              <div 
                key={`${item.name}-mirror-${index}`} 
                className="inline-flex items-center gap-2 bg-white/[0.02] border border-white/5 rounded-full px-3 py-1 text-xs"
              >
                <span className="text-white/40 font-bold uppercase tracking-wider text-[9px]">{item.name}</span>
                <span className="text-white font-mono font-black">{formatCurrency(item.price, currency)}</span>
                <span className={`inline-flex items-center gap-0.5 text-[10px] font-bold ${isPositive ? 'text-green-400' : 'text-red-400'}`}>
                  {isPositive ? <TrendingUp size={10} /> : <TrendingDown size={10} />}
                  {isPositive ? '+' : ''}{item.change.toFixed(2)}%
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
