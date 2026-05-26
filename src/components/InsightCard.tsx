import React from 'react';
import { TrendingUp, TrendingDown, Minus } from 'lucide-react';
import { MarketInsight } from '../types';
import { cn } from '../lib/utils';
import { useStore } from '../store/useStore';

interface InsightCardProps {
  insight: MarketInsight;
}

export const InsightCard: React.FC<InsightCardProps> = ({ insight }) => {
  const { language } = useStore();

  const sentimentColors = {
    bullish: "text-green-400 bg-green-400/10 border-green-400/20",
    bearish: "text-red-400 bg-red-400/10 border-red-400/20",
    neutral: "text-gold-200 bg-gold-200/10 border-gold-200/20",
  };

  const Icons = {
    bullish: TrendingUp,
    bearish: TrendingDown,
    neutral: Minus,
  };

  const sentimentLabels = {
    bullish: language === 'ar' ? 'صعودي' : language === 'tr' ? 'Boğa' : 'Bullish',
    bearish: language === 'ar' ? 'هبوطي' : language === 'tr' ? 'Ayı' : 'Bearish',
    neutral: language === 'ar' ? 'محايد' : language === 'tr' ? 'Nötr' : 'Neutral',
  };

  const Icon = Icons[insight.type];

  const title = language === 'ar' ? (insight.titleAr || insight.title) : language === 'tr' ? (insight.titleTr || insight.title) : insight.title;
  const description = language === 'ar' ? (insight.descriptionAr || insight.description) : language === 'tr' ? (insight.descriptionTr || insight.description) : insight.description;

  return (
    <div className="bg-white/5 border border-white/10 rounded-2xl p-5 flex gap-5 items-center group cursor-pointer hover:bg-white/[0.08] transition-colors">
      <div className={cn(
        "w-12 h-12 rounded-full flex items-center justify-center shrink-0 border border-white/5",
        sentimentColors[insight.type]
      )}>
        <Icon size={20} />
      </div>
      <div>
        <div className="flex items-center gap-2 mb-1">
          <h4 className="text-xs font-bold text-gold-200 uppercase tracking-tight">{title}</h4>
          <span className={cn(
            "text-[8px] font-black px-1.5 py-0.5 rounded uppercase tracking-widest",
            sentimentColors[insight.type]
          )}>
            {sentimentLabels[insight.type]}
          </span>
        </div>
        <p className="text-xs text-white/60 leading-relaxed line-clamp-2">{description}</p>
      </div>
    </div>
  );
};
