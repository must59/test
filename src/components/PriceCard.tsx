import React from 'react';
import { motion } from 'motion/react';
import { TrendingUp, TrendingDown, Clock, Info } from 'lucide-react';
import { GoldPurity, Currency } from '../types';
import { formatCurrency, cn } from '../lib/utils';

interface PriceCardProps {
  purity: GoldPurity;
  price: number;
  change: number;
  currency: Currency;
  isFavorite?: boolean;
  onToggleFavorite?: () => void;
}

export const PriceCard: React.FC<PriceCardProps> = ({ purity, price, change, currency, isFavorite, onToggleFavorite }) => {
  const isPositive = change >= 0;

  return (
    <motion.div 
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      whileHover={{ y: -4 }}
      className="bg-white/5 border border-white/10 rounded-2xl p-6 backdrop-blur-xl group hover:bg-white/[0.08] transition-all relative overflow-hidden"
    >
      <div className="flex justify-between items-start mb-6">
        <div>
          <p className="text-[10px] text-white/40 font-bold uppercase tracking-widest mb-1">{purity}</p>
          <div className="text-3xl font-black">{formatCurrency(price, currency)}</div>
        </div>
        <div className="text-right">
          <div className={cn(
            "text-xs font-bold px-2 py-1 rounded-lg inline-flex items-center gap-1",
            isPositive ? "text-green-400 bg-green-400/10" : "text-red-400 bg-red-400/10"
          )}>
            {isPositive ? <TrendingUp size={12} /> : <TrendingDown size={12} />}
            {isPositive ? "+" : ""}{change.toFixed(2)}%
          </div>
          <div className="w-16 h-8 mt-2 ml-auto">
             <svg viewBox="0 0 100 40" className={cn("w-full h-full fill-none stroke-2", isPositive ? "stroke-green-400" : "stroke-red-400")}>
                <path d={isPositive ? "M0,35 Q25,30 50,20 T100,5" : "M0,5 Q25,10 50,25 T100,35"} />
             </svg>
          </div>
        </div>
      </div>

      <div className="h-[1px] bg-white/5 mb-4" />

      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2 text-[10px] text-white/30 font-bold uppercase tracking-tight">
          <Clock size={12} />
          Recently Updated
        </div>
        <button 
          onClick={onToggleFavorite}
          className={cn(
            "text-[10px] font-black uppercase tracking-widest px-3 py-1.5 rounded-lg border transition-all",
            isFavorite 
              ? "bg-gold-500 border-gold-500 text-black shadow-lg shadow-gold-500/20" 
              : "border-white/10 text-white/40 hover:text-white hover:border-white/20"
          )}
        >
          {isFavorite ? 'Watched' : 'Watch'}
        </button>
      </div>
    </motion.div>
  );
};
