/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { BrowserRouter as Router, Routes, Route, Link, useLocation, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Home as HomeIcon, 
  TrendingUp, 
  Bell, 
  Calculator, 
  Layers, 
  Globe, 
  Lightbulb, 
  Newspaper, 
  LayoutDashboard, 
  Settings,
  LogIn,
  Menu,
  X,
  Gem,
  Coins
} from 'lucide-react';
import { useState, useEffect } from 'react';
import { useStore } from './store/useStore';
import { marketService, SUPPORTED_CURRENCIES } from './services/marketService';
import { cn } from './lib/utils';
import { translations } from './lib/translations';

// Real Pages
import { Home } from './pages/Home';
import { LivePrices } from './pages/LivePrices';
import { Alerts } from './pages/Alerts';
import { CalculatorPage } from './pages/Calculator';
import { ChartsPage } from './pages/Charts';

const Compare = () => <LivePrices />; // Reusing LivePrices as it has comparison

const Insights = () => (
  <div className="container mx-auto px-4 py-12 flex flex-col items-center justify-center min-h-[60vh] text-center space-y-6">
    <div className="w-20 h-20 rounded-3xl bg-gold-500/10 flex items-center justify-center text-gold-500">
      <Lightbulb size={40} />
    </div>
    <div className="space-y-2">
      <h1 className="text-4xl font-black uppercase tracking-tight">Market <span className="gold-gradient-text">Insights</span></h1>
      <p className="text-surface-500 font-medium">Deep AI analysis of global commodity trends. Exclusive to Elite members.</p>
    </div>
    <Link to="/pricing" className="px-8 py-3 rounded-xl bg-gold-500 text-surface-950 text-xs font-black uppercase tracking-widest">
      Upgrade to Elite
    </Link>
  </div>
);

const News = () => (
  <div className="container mx-auto px-4 py-12 space-y-12">
    <div className="space-y-4 text-center md:text-left">
      <h1 className="text-4xl md:text-6xl font-black tracking-tighter uppercase">Market <span className="gold-gradient-text">News</span></h1>
      <p className="text-surface-500 font-medium max-w-2xl">Expert analysis on precious metals, global economy, and financial shifts.</p>
    </div>
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
       {marketService.getNews().map(n => (
         <div key={n.id} className="glass-card p-6 space-y-4">
            <img src={n.image} alt={n.title} className="w-full aspect-video object-cover rounded-xl" referrerPolicy="no-referrer" />
            <span className="text-[10px] font-black uppercase tracking-widest text-gold-500">{n.category}</span>
            <h3 className="text-xl font-bold leading-tight">{n.title}</h3>
            <p className="text-surface-400 text-sm line-clamp-2">{n.excerpt}</p>
         </div>
       ))}
    </div>
  </div>
);


const Dashboard = () => {
  const { watchlist } = useStore();
  return (
    <div className="container mx-auto px-4 py-12 space-y-12">
      <h1 className="text-4xl font-black uppercase tracking-tight">Overview</h1>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
        <div className="md:col-span-2 glass-card p-8">
           <h3 className="text-xl font-black uppercase tracking-tight mb-6">Your Watchlist</h3>
           <div className="space-y-4">
             {watchlist.map(item => (
               <div key={item} className="flex items-center justify-between p-4 rounded-xl bg-surface-950 border border-surface-800">
                  <span className="font-bold uppercase tracking-widest">{item.replace('_', ' ')}</span>
                  <div className="flex items-center gap-4">
                    <span className="font-mono text-gold-500 font-bold">$75.42</span>
                    <TrendingUp className="text-green-500" size={16} />
                  </div>
               </div>
             ))}
           </div>
        </div>
        <div className="glass-card p-8 bg-gold-500/5 border-gold-500/20">
           <h3 className="text-xl font-black uppercase tracking-tight mb-4">Account Status</h3>
           <div className="px-3 py-1 rounded-full bg-surface-900 border border-surface-800 text-[10px] font-black inline-block uppercase tracking-widest mb-6">Free Tier</div>
           <p className="text-surface-400 text-sm font-medium mb-8">Upgrade to Premium for real-time order matching and advanced ROI simulations.</p>
           <button className="w-full py-4 rounded-xl border border-gold-500 text-gold-500 font-black uppercase tracking-widest text-xs hover:bg-gold-500 hover:text-surface-950 transition-all">
             View Plans
           </button>
        </div>
      </div>
    </div>
  );
};

const Pricing = () => (
  <div className="container mx-auto px-4 py-24 text-center space-y-16">
    <div className="space-y-4">
      <h1 className="text-4xl md:text-7xl font-black tracking-tighter uppercase gold-gradient-text">Premium Experience</h1>
      <p className="text-surface-500 font-medium max-w-2xl mx-auto">Elevate your financial strategy with toolkits designed for professional commodities traders.</p>
    </div>
    <div className="grid grid-cols-1 md:grid-cols-2 max-w-4xl mx-auto gap-8">
       <div className="glass-card p-10 flex flex-col items-center gap-8">
          <div className="text-center">
            <h3 className="text-2xl font-black uppercase mb-1">Standard</h3>
            <p className="text-surface-500 font-medium">For casual trackers</p>
          </div>
          <div className="text-5xl font-black tracking-tighter">Free</div>
          <ul className="space-y-4 text-sm font-bold text-surface-400 text-left w-full">
            <li className="flex items-center gap-2 capitalize">✓ Real-time prices</li>
            <li className="flex items-center gap-2 capitalize">✓ Basic calculators</li>
            <li className="flex items-center gap-2 capitalize">✓ 5 Price alerts</li>
            <li className="opacity-20 line-through">✗ AI Preductions</li>
          </ul>
          <button className="w-full py-4 rounded-xl border border-surface-800 font-black uppercase tracking-widest text-xs">Current Plan</button>
       </div>
       <div className="glass-card p-10 flex flex-col items-center gap-8 border-gold-500/30 scale-105 shadow-gold-500/10">
          <div className="text-center">
            <h3 className="text-2xl font-black uppercase mb-1 gold-gradient-text">Elite</h3>
            <p className="text-surface-500 font-medium">For serious investors</p>
          </div>
          <div className="text-5xl font-black tracking-tighter">$19<span className="text-lg opacity-40">/mo</span></div>
          <ul className="space-y-4 text-sm font-bold text-surface-50) text-left w-full">
            <li className="flex items-center gap-2 capitalize text-gold-400">✓ Unlimited Alerts</li>
            <li className="flex items-center gap-2 capitalize text-gold-400">✓ Advanced Analytics</li>
            <li className="flex items-center gap-2 capitalize text-gold-400">✓ AI-Powered Predictions</li>
            <li className="flex items-center gap-2 capitalize text-gold-400">✓ Ad-Free / Premium UI</li>
          </ul>
          <button className="w-full py-4 rounded-xl gold-gradient-bg text-surface-950 font-black uppercase tracking-widest text-xs">Start Elite Trial</button>
       </div>
    </div>
  </div>
);

const LoginPage = () => <Dashboard />; // Simplification for demo
const SettingsPage = () => <div className="container mx-auto px-4 py-32 text-center text-surface-500 font-black uppercase tracking-widest">Settings Construction In Progress</div>;


const Ticker = () => {
  const { currency } = useStore();
  const [stats, setStats] = useState(marketService.getMarketStats(currency));

  useEffect(() => {
    const timer = setInterval(() => {
      setStats(marketService.getMarketStats(currency));
    }, 5000);
    return () => clearInterval(timer);
  }, [currency]);

  return (
    <footer className="h-10 bg-surface-900 border-t border-white/5 flex items-center overflow-hidden whitespace-nowrap sticky bottom-0 z-50 md:relative">
      <div className="flex items-center gap-10 px-8 animate-marquee">
        {[...Array(4)].map((_, i) => (
          <div key={i} className="flex items-center gap-10">
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-bold uppercase text-white/40">Gold / USD:</span>
              <span className={cn("text-[10px] font-mono font-bold", stats.changes.gold >= 0 ? "text-green-400" : "text-red-400")}>
                {stats.gold.toFixed(2)} ({stats.changes.gold >= 0 ? "+" : ""}{stats.changes.gold}%)
              </span>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-bold uppercase text-white/40">Bitcoin:</span>
              <span className={cn("text-[10px] font-mono font-bold", stats.changes.bitcoin >= 0 ? "text-green-400" : "text-red-400")}>
                {stats.bitcoin.toLocaleString()} ({stats.changes.bitcoin >= 0 ? "+" : ""}{stats.changes.bitcoin}%)
              </span>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-bold uppercase text-white/40">Silver:</span>
              <span className={cn("text-[10px] font-mono font-bold", stats.changes.silver >= 0 ? "text-green-400" : "text-red-400")}>
                {stats.silver.toFixed(2)} ({stats.changes.silver >= 0 ? "+" : ""}{stats.changes.silver}%)
              </span>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-bold uppercase text-white/40">Oil / Brent:</span>
              <span className={cn("text-[10px] font-mono font-bold", stats.changes.oil >= 0 ? "text-green-400" : "text-red-400")}>
                {stats.oil.toFixed(2)} ({stats.changes.oil >= 0 ? "+" : ""}{stats.changes.oil}%)
              </span>
            </div>
          </div>
        ))}
      </div>
    </footer>
  );
};

const Header = () => {
  const [isScrolled, setIsScrolled] = useState(false);
  const { currency, setCurrency, language, setLanguage } = useStore();
  const t = translations[language] || translations.en;
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    const handleScroll = () => setIsScrolled(window.scrollY > 10);
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  return (
    <header className={cn(
      "sticky top-0 z-50 w-full transition-all duration-300 border-b border-white/5 h-16 flex items-center",
      isScrolled ? "bg-surface-950/80 backdrop-blur-md" : "bg-surface-950"
    )}>
      <div className="container mx-auto px-4 flex items-center justify-between">
        <div className="flex items-center gap-8">
          <Link to={`/${language}`} className="flex items-center gap-2">
            <div className="w-8 h-8 gold-gradient-bg rounded-lg flex items-center justify-center shadow-lg shadow-gold-500/20">
              <TrendingUp className="text-black w-5 h-5" />
            </div>
            <span className="text-xl font-bold tracking-tight gold-gradient-text uppercase">GoldPulse</span>
          </Link>

          <nav className="hidden md:flex gap-6 text-sm font-medium">
            {[
              { path: `/${language}`, label: t.nav_overview },
              { path: `/${language}/prices`, label: t.nav_prices },
              { path: `/${language}/charts`, label: t.nav_charts },
              { path: `/${language}/calculator`, label: t.nav_tools },
            ].map((link) => {
              const isActive = location.pathname === link.path || (link.path === `/${language}` && location.pathname === `/${language}/`);
              return (
                <Link 
                  key={link.path}
                  to={link.path} 
                  className={cn(
                    "transition-colors pb-5 translate-y-[18px]",
                    isActive 
                      ? "text-gold-500 border-b-2 border-gold-500" 
                      : "text-white/60 hover:text-white"
                  )}
                >
                  {link.label}
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="flex items-center gap-3 sm:gap-4">
          <div className="hidden lg:flex items-center gap-2 px-3 py-1.5 bg-white/5 rounded-full border border-white/10">
            <span className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></span>
            <span className="text-[10px] font-mono text-white/50 uppercase tracking-widest leading-none">
              {language === 'ar' ? 'السوق مفتوح' : language === 'tr' ? 'Piyasa Açık' : 'Market Open'}
            </span>
          </div>
          
          {/* Language Switcher Selector */}
          <div className="flex items-center gap-1">
            <Globe size={11} className="text-gold-500" />
            <select 
              value={language}
              onChange={(e) => {
                const newLang = e.target.value as any;
                setLanguage(newLang);
                
                const segments = location.pathname.split('/');
                if (['en', 'ar', 'tr'].includes(segments[1])) {
                  segments[1] = newLang;
                } else {
                  segments.unshift(newLang);
                }
                const target = segments.join('/') || `/${newLang}`;
                navigate(target, { replace: true });
              }}
              className="bg-neutral-900 border border-white/10 rounded px-2.5 py-1 text-[10px] text-white/80 outline-none focus:border-gold-500 transition-colors uppercase font-bold cursor-pointer"
            >
              <option value="en" className="bg-neutral-950 text-white">🇬🇧 EN</option>
              <option value="ar" className="bg-neutral-950 text-white">🇸🇦 AR</option>
              <option value="tr" className="bg-neutral-950 text-white">🇹🇷 TR</option>
            </select>
          </div>

          <select 
            value={currency}
            onChange={(e) => setCurrency(e.target.value as any)}
            className="bg-neutral-900 border border-white/10 rounded px-2.5 py-1 text-[10px] text-white/80 outline-none focus:border-gold-500 transition-colors uppercase font-bold cursor-pointer max-w-[150px]"
          >
            {SUPPORTED_CURRENCIES.map(c => (
              <option key={c.code} value={c.code} className="bg-neutral-950 text-white">
                {c.flag} {c.code} {language === 'ar' ? `(${c.labelAr})` : ''}
              </option>
            ))}
          </select>
        </div>
      </div>
    </header>
  );
};

const MobileNav = () => {
  const location = useLocation();
  const { language } = useStore();
  const t = translations[language] || translations.en;
  const navItems = [
    { icon: HomeIcon, path: `/${language}`, label: t.nav_overview },
    { icon: Coins, path: `/${language}/prices`, label: t.nav_prices },
    { icon: Bell, path: `/${language}/alerts`, label: t.nav_alerts },
    { icon: Calculator, path: `/${language}/calculator`, label: t.nav_tools },
  ];

  return (
    <nav className="md:hidden fixed bottom-6 left-1/2 -translate-x-1/2 w-[90%] glass-card p-2 flex items-center justify-around z-50">
      {navItems.map((item) => {
        const isActive = location.pathname === item.path || (item.path === `/${language}` && location.pathname === `/${language}/`);
        return (
          <Link 
            key={item.path} 
            to={item.path}
            className={cn(
              "p-3 rounded-xl flex flex-col items-center gap-1 transition-all duration-300",
              isActive ? "text-gold-500 bg-gold-500/10" : "text-surface-500"
            )}
          >
            <item.icon size={20} />
            <span className="text-[10px] font-bold uppercase tracking-tighter">{item.label}</span>
          </Link>
        )
      })}
    </nav>
  );
};

export const LocaleSync = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { language, setLanguage } = useStore();

  useEffect(() => {
    const segments = location.pathname.split('/');
    const firstSegment = segments[1]; // segment after the first slash

    if (['en', 'ar', 'tr'].includes(firstSegment)) {
      if (firstSegment !== language) {
        setLanguage(firstSegment as any);
      }
    } else {
      const currentLang = language || 'en';
      const nonPrefixedPath = location.pathname === '/' ? '' : location.pathname;
      const targetPath = `/${currentLang}${nonPrefixedPath}${location.search}${location.hash}`;
      navigate(targetPath, { replace: true });
    }
  }, [location.pathname, language, setLanguage, navigate]);

  return null;
};

const Pages = () => {
  const location = useLocation();
  
  return (
    <AnimatePresence mode="wait">
      <motion.div
        key={location.pathname}
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -10 }}
        transition={{ duration: 0.3 }}
        className="pb-32 md:pb-0 overflow-x-hidden w-full max-w-full"
      >
        <Routes>
          <Route path="/:lang" element={<Home />} />
          <Route path="/:lang/prices" element={<LivePrices />} />
          <Route path="/:lang/charts" element={<ChartsPage />} />
          <Route path="/:lang/alerts" element={<Alerts />} />
          <Route path="/:lang/calculator" element={<CalculatorPage />} />
          <Route path="/:lang/compare" element={<Compare />} />
          <Route path="/:lang/insights" element={<Insights />} />
          <Route path="/:lang/news" element={<News />} />
          <Route path="/:lang/pricing" element={<Pricing />} />
          <Route path="*" element={<div className="text-center font-bold text-white py-24">Page Not Found</div>} />
        </Routes>
      </motion.div>
    </AnimatePresence>
  );
};

export default function App() {
  return (
    <Router>
      <LocaleSync />
      <div className="min-h-screen flex flex-col font-sans selection:bg-gold-500/30 overflow-x-hidden w-full max-w-full">
        <Header />
        <main className="flex-grow">
          <Pages />
        </main>
        <Ticker />
        <MobileNav />
      </div>
    </Router>
  );
}

