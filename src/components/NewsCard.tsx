import React from 'react';
import { motion } from 'motion/react';
import { Newspaper, ArrowUpRight } from 'lucide-react';
import { NewsItem } from '../types';
import { useStore } from '../store/useStore';

interface NewsCardProps {
  news: NewsItem;
}

export const NewsCard: React.FC<NewsCardProps> = ({ news }) => {
  const { language } = useStore();

  const title = language === 'ar' ? (news.titleAr || news.title) : language === 'tr' ? (news.titleTr || news.title) : news.title;
  const excerpt = language === 'ar' ? (news.excerptAr || news.excerpt) : language === 'tr' ? (news.excerptTr || news.excerpt) : news.excerpt;
  const category = language === 'ar' ? (news.categoryAr || news.category) : language === 'tr' ? (news.categoryTr || news.category) : news.category;
  const author = language === 'ar' ? (news.authorAr || news.author) : language === 'tr' ? (news.authorTr || news.author) : news.author;
  const publishedAt = language === 'ar' ? (news.publishedAtAr || news.publishedAt) : language === 'tr' ? (news.publishedAtTr || news.publishedAt) : news.publishedAt;

  return (
    <div className="bg-white/5 border border-white/10 rounded-2xl overflow-hidden group hover:border-gold-500/20 transition-all">
      <div className="aspect-video relative overflow-hidden">
        <img 
          src={news.image} 
          alt={title} 
          className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
          referrerPolicy="no-referrer"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-surface-950 via-transparent to-transparent opacity-60" />
        <div className="absolute top-4 left-4 px-2 py-1 bg-black/50 backdrop-blur-md rounded border border-white/10 text-[8px] font-bold uppercase tracking-[0.2em] text-gold-500">
          {category}
        </div>
      </div>
      <div className="p-5 space-y-3">
        <div className="flex justify-between items-start gap-4">
          <h3 className="text-sm font-bold leading-tight line-clamp-2 group-hover:text-gold-200 transition-colors uppercase tracking-tight">
            {title}
          </h3>
          <ArrowUpRight className="shrink-0 text-white/20 group-hover:text-gold-500 transition-colors" size={16} />
        </div>
        <p className="text-[10px] text-white/40 font-medium leading-relaxed line-clamp-2">
          {excerpt}
        </p>
        <div className="pt-2 flex items-center gap-3 text-[9px] font-bold text-white/30 uppercase tracking-widest">
          <span>{author}</span>
          <span className="w-1 h-1 rounded-full bg-white/10" />
          <span>{publishedAt}</span>
        </div>
      </div>
    </div>
  );
};
