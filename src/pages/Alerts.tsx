import { useState, useEffect, FormEvent } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Bell, 
  BellOff, 
  Plus, 
  Trash2, 
  Mail, 
  Send, 
  Smartphone, 
  Clock, 
  Play, 
  Pause, 
  Edit2, 
  Check, 
  X, 
  Volume2, 
  Activity, 
  Info
} from 'lucide-react';
import { useStore } from '../store/useStore';
import { GoldPurity, Currency } from '../types';
import { formatCurrency, cn } from '../lib/utils';
import { SUPPORTED_CURRENCIES, CURRENCY_RATES } from '../services/marketService';
import { useGoldPrices } from '../hooks/useGoldPrices';
import { GoldTicker } from '../components/GoldTicker';
import { MarketWidget } from '../components/MarketWidget';
import { translations } from '../lib/translations';

interface TriggeredItem {
  id: string;
  message: string;
  time: string;
  priceReached: number;
  currency: Currency;
  purity: GoldPurity;
}

interface ToastItem {
  id: string;
  title: string;
  message: string;
  type: 'success' | 'info' | 'trigger';
}

export const Alerts = () => {
  const { 
    alerts, 
    removeAlert, 
    addAlert, 
    toggleAlertStatus, 
    editAlert, 
    currency,
    language
  } = useStore();

  const t = translations[language] || translations.en;

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingAlertId, setEditingAlertId] = useState<string | null>(null);
  const [editPriceValue, setEditPriceValue] = useState<string>('');
  
  // Custom interactive state
  const [tickerCurrency, setTickerCurrency] = useState<Currency>(currency);
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [triggeredHistory, setTriggeredHistory] = useState<TriggeredItem[]>([
    {
      id: 'h1',
      message: 'Gold 24K target of 2,450 USD reached',
      time: '2 hours ago',
      priceReached: 2452.10,
      currency: 'USD',
      purity: '24K'
    },
    {
      id: 'h2',
      message: 'Gold Ounce crossed beneath 2,300 USD',
      time: 'Yesterday at 15:42',
      priceReached: 2298.50,
      currency: 'USD',
      purity: 'Ounce'
    }
  ]);

  // Settings Toggles State
  const [settings, setSettings] = useState({
    push: true,
    telegram: false,
    email: true
  });

  // New alert form state
  const [newAlert, setNewAlert] = useState<{
    purity: GoldPurity;
    targetPrice: string;
    condition: 'above' | 'below';
    method: 'push' | 'telegram' | 'email';
  }>({
    purity: '24K',
    targetPrice: '2500',
    condition: 'above',
    method: 'push',
  });

  // Synchronize ticker currency
  useEffect(() => {
    setTickerCurrency(currency);
  }, [currency]);

  // Toast trigger helper
  const addToast = (title: string, message: string, type: 'success' | 'info' | 'trigger' = 'success') => {
    const id = Math.random().toString(36).substring(7);
    setToasts((prev) => [...prev, { id, title, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4500);
  };

  // Pricing feeds powered by our live hook
  const { pricesList: prices } = useGoldPrices(tickerCurrency);

  // Live Alert Trigger on state changes
  useEffect(() => {
    if (prices.length === 0) return;
    
    alerts.forEach((alert) => {
      if (alert.status !== 'active') return;
      
      // Get dynamically translated prices for the specific alert's currency
      const rateFrom = CURRENCY_RATES[tickerCurrency] || 1;
      const rateTo = CURRENCY_RATES[alert.currency] || 1;
      const targetGoldPrices = prices.map(p => ({
        ...p,
        buyPrice: (p.buyPrice / rateFrom) * rateTo
      }));

      const priceItem = targetGoldPrices.find(p => p.purity === alert.purity);
      if (!priceItem) return;
      
      const livePrice = priceItem.buyPrice;
      let isTriggered = false;

      if (alert.condition === 'above' && livePrice >= alert.targetPrice) {
        isTriggered = true;
      } else if (alert.condition === 'below' && livePrice <= alert.targetPrice) {
        isTriggered = true;
      }

      if (isTriggered) {
        // Play simulated audio hum or bell
        try {
          const context = new (window.AudioContext || (window as any).webkitAudioContext)();
          const osc = context.createOscillator();
          const gain = context.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(880, context.currentTime); // high chime
          gain.gain.setValueAtTime(0.1, context.currentTime);
          osc.connect(gain);
          gain.connect(context.destination);
          osc.start();
          osc.stop(context.currentTime + 0.3);
        } catch(e) {}

        // Add to history
        const histId = Math.random().toString(36).substring(7);
        const timeString = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
        
        setTriggeredHistory(prev => [
          {
            id: histId,
            message: `Gold ${alert.purity} reached ${formatCurrency(alert.targetPrice, alert.currency)}`,
            time: `Just now (${timeString})`,
            priceReached: livePrice,
            currency: alert.currency,
            purity: alert.purity
          },
          ...prev
        ]);

        // Toast Alert (Localized tags)
        addToast(
          language === 'ar' ? '🔔 تم الوصول لمستوى السعر!' : language === 'tr' ? '🔔 Fiyat Hedefine Ulaşıldı!' : '🔔 Market Target Triggered!',
          language === 'ar' 
            ? `لامس الذهب عيار ${alert.purity} السعر المستهدف المحدد بـ ${formatCurrency(alert.targetPrice, alert.currency)}!` 
            : language === 'tr' 
              ? `${alert.purity} Altın belirlediğiniz ${formatCurrency(alert.targetPrice, alert.currency)} hedefine ulaştı!`
              : `${alert.purity} Gold hit your target of ${formatCurrency(alert.targetPrice, alert.currency)}!`,
          'trigger'
        );

        // Delete the alert or set to triggered status
        removeAlert(alert.id);
      }
    });
  }, [prices, alerts, tickerCurrency, removeAlert, language]);

  const handleAddAlert = (e: FormEvent) => {
    e.preventDefault();
    const price = parseFloat(newAlert.targetPrice);
    if (!price || price <= 0) {
      addToast(
        language === 'ar' ? 'سعر غير صالح' : language === 'tr' ? 'Geçersiz Fiyat' : 'Invalid Price', 
        language === 'ar' ? 'يرجى إدخال سعر مستهدف صحيح للمراقبة.' : language === 'tr' ? 'Lütfen geçerli bir hedef fiyat giriniz.' : 'Please enter a valid target price amount.', 
        'info'
      );
      return;
    }

    addAlert({
      purity: newAlert.purity,
      targetPrice: price,
      condition: newAlert.condition,
      currency: tickerCurrency,
      method: newAlert.method,
    });

    addToast(
      language === 'ar' ? 'تم تفعيل التنبيه' : language === 'tr' ? 'Alarm Kuruldu' : 'Alert Saved', 
      language === 'ar' 
        ? `سنقوم بإعلامك فور ملامسة سعر الذهب عيار ${newAlert.purity} للقيمة ${formatCurrency(price, tickerCurrency)}.` 
        : language === 'tr' 
          ? `${newAlert.purity} Altın ${formatCurrency(price, tickerCurrency)} fiyatına ulaştığında sizi bilgilendireceğiz.`
          : `We will notify you when ${newAlert.purity} Gold hits ${formatCurrency(price, tickerCurrency)}.`, 
      'success'
    );
    setIsModalOpen(false);
  };

  const handleSaveEdit = (id: string) => {
    const price = parseFloat(editPriceValue);
    if (!price || price <= 0) {
      addToast(
        language === 'ar' ? 'سعر غير صالح' : language === 'tr' ? 'Geçersiz Fiyat' : 'Invalid Price', 
        language === 'ar' ? 'يرجى تحديد السعر المستهدف بشكل رقمي سليم.' : language === 'tr' ? 'Lütfen gerçek bir sayısal hedef fiyat belirleyin.' : 'Please specify a real numeric target price.', 
        'info'
      );
      return;
    }
    editAlert(id, price);
    addToast(
      language === 'ar' ? 'تم تحديث التنبيه' : language === 'tr' ? 'Alarm Güncellendi' : 'Alert Updated', 
      language === 'ar' 
        ? `تم تعديل سعر الهدف المستهدف بنجاح ليصبح ${formatCurrency(price, tickerCurrency)}.` 
        : language === 'tr' 
          ? `Hedef fiyat başarıyla ${formatCurrency(price, tickerCurrency)} olarak güncellendi.`
          : `Target price successfully updated to ${formatCurrency(price, tickerCurrency)}.`, 
      'success'
    );
    setEditingAlertId(null);
  };

  const handleTestNotifications = () => {
    addToast(
      language === 'ar' ? '⚡ تجربة الإشعار المباشر' : language === 'tr' ? '⚡ Deneme Anlık Bildirimi' : '⚡ Push Notification', 
      language === 'ar' ? 'محاكاة إشعار الويب المتصل فوري ومستقر!' : language === 'tr' ? 'Anlık tarayıcı bildirim akışı simüle ediliyor. Aktif ve Sorunsuz!' : 'Simulating immediate real-time desktop broadcast. Active and healthy!', 
      'success'
    );
    
    setTimeout(() => {
      addToast(
        language === 'ar' ? '⚙️ فحص جاهزية البريد' : language === 'tr' ? '⚙️ E-Posta Köprüsü Doğrulandı' : '⚙️ Email Relay Verified', 
        language === 'ar' ? 'محاكاة ربط مباشر ورائع مع صندوق الوارد بسرعة إرسال 0ms.' : language === 'tr' ? 'Hecikmesiz posta kutusu teslimat servisi bağlantısı simüle ediliyor.' : 'Simulating direct instant inbox deliverability setup with 0ms delay estimation.', 
        'info'
      );
    }, 1200);
  };

  return (
    <div className="min-h-screen bg-[#030303] text-[#fbfbfb] selection:bg-gold-500 selection:text-black">
      
      {/* Scrollable Live Ticker */}
      <GoldTicker currency={tickerCurrency} />

      {/* Main Container */}
      <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-10 max-w-7xl space-y-10 relative">
        
        {/* Decorative Top Blur Glow */}
        <div className="absolute top-0 left-1/4 -translate-y-1/2 w-[500px] h-[350px] bg-gold-500/5 blur-[125px] pointer-events-none rounded-full" />
        <div className="absolute -top-12 right-1/4 w-96 h-96 bg-gold-400/5 blur-[110px] pointer-events-none rounded-full" />

        {/* 1. Header Area with live stats ticker */}
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-6 border-b border-white/5 pb-8 relative z-10">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 px-3 py-1 bg-gold-500/10 border border-gold-500/20 text-gold-400 text-[10px] font-black uppercase tracking-[0.2em] rounded-full animate-pulse">
              <Activity size={10} />
              {language === 'ar' ? 'البث المباشر للأسعار نشط' : language === 'tr' ? 'Canlı Fiyat Akışı Aktif' : 'Instant Price Feeds Active'}
            </div>
            <h1 className="text-4xl md:text-5xl font-black tracking-tight uppercase leading-none">
              {language === 'ar' ? 'تنبيهات' : language === 'tr' ? 'Altın' : 'Gold'} <span className="gold-gradient-text">{language === 'ar' ? 'الأسعار' : language === 'tr' ? 'Alarmları' : 'Alerts'}</span>
            </h1>
            <p className="text-white/50 text-sm max-w-xl">
              {t.alert_manager_subtitle || 'Get instant notification relays and watch premium target movements across precious purity grades without registration hooks.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-4 w-full md:w-auto">
            {/* Currency Rapid Selector */}
            <div className="flex items-center gap-2 bg-white/[0.03] border border-white/10 rounded-xl px-2 py-1">
              <span className="text-[9px] font-bold text-white/40 uppercase pl-1">{language === 'ar' ? 'العملة:' : language === 'tr' ? 'Para Birimi:' : 'Fiat Unit:'}</span>
              <select 
                value={tickerCurrency}
                onChange={(e) => setTickerCurrency(e.target.value as Currency)}
                className="bg-transparent text-gold-400 text-xs font-black uppercase tracking-widest outline-none cursor-pointer py-1 pr-1 max-w-[150px]"
              >
                {SUPPORTED_CURRENCIES.map((c) => (
                  <option key={c.code} value={c.code} className="bg-neutral-950 text-white font-mono">
                    {c.flag} {c.code}
                  </option>
                ))}
              </select>
            </div>

            <button 
              onClick={() => setIsModalOpen(true)}
              className="gold-gradient-bg text-black font-black uppercase tracking-widest text-xs px-6 py-3.5 rounded-xl flex items-center justify-center gap-2 hover:scale-[1.02] active:scale-95 transition-all shadow-xl shadow-gold-500/50 flex-grow md:flex-grow-0"
            >
              <Plus size={14} className="stroke-[3]" />
              {language === 'ar' ? 'إنشاء تنبيه السعر' : language === 'tr' ? 'Alarm Kur' : 'Create Alert'}
            </button>
          </div>
        </div>

        {/* Live Market Assets Widgets Row */}
        <div className="space-y-3">
          <h4 className="text-[10px] font-black uppercase tracking-[0.2em] text-white/30 flex items-center gap-2">
            <span className="w-1.5 h-1.5 rounded-full bg-gold-500" />
            {language === 'ar' ? 'مؤشر أسعار السلع والأسواق العالمي' : language === 'tr' ? 'Küresel Endeks Yayıncısı' : 'Global Index Broadcaster'}
          </h4>
          <MarketWidget currency={tickerCurrency} />
        </div>

        {/* Dual Layout Column */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          
          {/* LEFT PANEL: Creator + Settings + History (7 Columns) */}
          <div className="lg:col-span-7 space-y-8 col-span-1">
            
            {/* 2. QUICK ALERT CREATOR CARD */}
            <motion.div 
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-white/[0.02] border border-white/10 rounded-2xl p-6 relative overflow-hidden backdrop-blur-3xl shadow-xl space-y-6"
            >
              <div className="absolute top-0 right-0 p-4 opacity-5 pointer-events-none">
                <Bell size={120} className="text-white shrink-0" />
              </div>

              <div>
                <h3 className="text-base font-black text-white uppercase tracking-tight flex items-center gap-2">
                  <span className="w-1.5 h-4 bg-gold-500 rounded-full" />
                  {t.setup_alert_title || 'Quick Core Creator'}
                </h3>
                <p className="text-white/40 text-[10px] font-medium uppercase tracking-wider mt-0.5">
                  {language === 'ar' ? 'حدد مستويات الأسعار الفورية بدقة للتفعيل فوراً' : language === 'tr' ? 'Fiyat eşiklerini anında tanımlayın' : 'Define trigger thresholds instantly'}
                </p>
              </div>

              <form onSubmit={handleAddAlert} className="grid grid-cols-1 md:grid-cols-12 gap-4">
                {/* Gold Selector (3 Cols) */}
                <div className="md:col-span-4 space-y-1.5">
                  <label className="text-[9px] font-black uppercase tracking-widest text-white/40">
                    {language === 'ar' ? 'نوع أصل الذهب' : language === 'tr' ? 'Altın Tipi' : 'Gold asset Type'}
                  </label>
                  <select 
                    value={newAlert.purity}
                    onChange={(e) => setNewAlert({ ...newAlert, purity: e.target.value as GoldPurity })}
                    className="w-full bg-black/50 border border-white/10 rounded-xl p-3.5 text-xs font-bold uppercase text-white tracking-wider outline-none focus:border-gold-500 transition-all appearance-none cursor-pointer"
                  >
                    {['24K', '22K', '21K', '18K', 'Ounce', 'Pound'].map(p => (
                      <option key={p} value={p} className="bg-neutral-950 text-white font-black">
                        {p === 'Ounce' ? (language === 'ar' ? 'أونصة ذهب' : language === 'tr' ? 'Ons Altın' : 'Ounce Gold') 
                         : p === 'Pound' ? (language === 'ar' ? 'جنيه ذهب' : language === 'tr' ? 'Altın Lira' : 'Pound Gold') 
                         : (language === 'ar' ? `عيار ${p}` : language === 'tr' ? `${p} Altın` : `${p} Gold`)}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Condition Selector (4 Cols) */}
                <div className="md:col-span-4 space-y-1.5">
                  <label className="text-[9px] font-black uppercase tracking-widest text-white/40">
                    {language === 'ar' ? 'قواعد شرط التفعيل' : language === 'tr' ? 'Tetiklenme Koşulu' : 'Trigger condition'}
                  </label>
                  <div className="grid grid-cols-2 bg-black/40 border border-white/10 rounded-xl p-1 h-[46px]">
                    <button
                      type="button"
                      onClick={() => setNewAlert({ ...newAlert, condition: 'above' })}
                      className={cn(
                        "rounded-lg text-[9px] font-black uppercase tracking-widest transition-all",
                        newAlert.condition === 'above' 
                          ? "bg-green-500/10 text-green-400 font-extrabold border border-green-500/20" 
                          : "text-white/40 hover:text-white"
                      )}
                    >
                      {language === 'ar' ? 'سعر أعلى' : language === 'tr' ? 'Üstünde' : 'Above Price'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setNewAlert({ ...newAlert, condition: 'below' })}
                      className={cn(
                        "rounded-lg text-[9px] font-black uppercase tracking-widest transition-all",
                        newAlert.condition === 'below' 
                          ? "bg-red-500/10 text-red-400 font-extrabold border border-red-500/20" 
                          : "text-white/40 hover:text-white"
                      )}
                    >
                      {language === 'ar' ? 'سعر أدنى' : language === 'tr' ? 'Altında' : 'Below Price'}
                    </button>
                  </div>
                </div>

                {/* Price input field (5 Cols) */}
                <div className="md:col-span-4 space-y-1.5">
                  <label className="text-[9px] font-black uppercase tracking-widest text-white/40">
                    {language === 'ar' ? 'سعر الهدف المطلوب' : language === 'tr' ? 'Hedef Fiyat Değeri' : 'Target value'} ({tickerCurrency})
                  </label>
                  <div className="relative">
                    <input 
                      type="number"
                      step="any"
                      placeholder="e.g. 2500"
                      value={newAlert.targetPrice}
                      onChange={(e) => setNewAlert({ ...newAlert, targetPrice: e.target.value })}
                      className="w-full bg-black/40 border border-white/10 focus:border-gold-500 focus:ring-1 focus:ring-gold-500/20 rounded-xl p-3 text-xs font-mono font-black text-white outline-none pl-4 pr-10 transition-all h-[46px]"
                    />
                    <span className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[9px] font-black text-gold-400 tracking-wider">
                      {tickerCurrency}
                    </span>
                  </div>
                </div>

                {/* Notification channel options (6 Cols) */}
                <div className="md:col-span-6 space-y-1.5">
                  <label className="text-[9px] font-black uppercase tracking-widest text-white/40">
                    {language === 'ar' ? 'قناة الإشعار النشطة والمفضلة' : language === 'tr' ? 'Gönderim Altyapısı' : 'Active deliverability channel'}
                  </label>
                  <div className="flex gap-2">
                    {(['push', 'telegram', 'email'] as const).map((method) => {
                      const iconsStr = { push: <Smartphone size={11} />, telegram: <Send size={11} />, email: <Mail size={11} /> }[method];
                      const labelsStr = { 
                        push: language === 'ar' ? 'المتصفح' : language === 'tr' ? 'Bildirim' : 'Browser', 
                        telegram: language === 'ar' ? 'تليجرام' : language === 'tr' ? 'Telegram' : 'Telegram', 
                        email: language === 'ar' ? 'البريد' : language === 'tr' ? 'E-Posta' : 'Email' 
                      }[method];
                      return (
                        <button
                          key={method}
                          type="button"
                          onClick={() => setNewAlert({ ...newAlert, method })}
                          className={cn(
                            "flex-1 py-3 text-[9px] uppercase font-black tracking-wider rounded-xl border flex items-center justify-center gap-1.5 transition-all",
                            newAlert.method === method 
                              ? "bg-gold-500/10 border-gold-400 text-gold-400 font-extrabold shadow-md shadow-gold-500/5" 
                              : "bg-black/30 border-white/5 text-white/40 hover:text-white"
                          )}
                        >
                          {iconsStr}
                          {labelsStr}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Create Alert Trigger Button (6 Cols) */}
                <div className="md:col-span-6 flex items-end">
                  <button
                    type="submit"
                    className="w-full gold-gradient-bg h-[46px] text-black text-[10px] font-black uppercase tracking-widest rounded-xl hover:scale-[1.01] active:translate-y-[1px] transition-all flex items-center justify-center gap-1.5 shadow-lg shadow-gold-500/10"
                  >
                    <Plus size={12} className="stroke-[3]" />
                    {language === 'ar' ? 'حفظ وتفعيل تنبيه سعر السبيكة' : language === 'tr' ? 'Eşit Sınır Alarmını Kaydet' : 'Save Threshold Alert'}
                  </button>
                </div>
              </form>
            </motion.div>

            {/* 5. NOTIFICATION SETTINGS SECTION */}
            <div className="bg-white/[0.02] border border-white/10 rounded-2xl p-6 backdrop-blur-2xl space-y-6">
              <div>
                <h3 className="text-base font-black text-white uppercase tracking-tight flex items-center gap-2">
                  <span className="w-1.5 h-4 bg-gold-500 rounded-full" />
                  {language === 'ar' ? 'إعدادات قنوات الإرسال المدمجة' : language === 'tr' ? 'Bildirim Altyapı Ayarları' : 'Integration settings'}
                </h3>
                <p className="text-white/40 text-[10px] font-medium uppercase tracking-wider mt-0.5">
                  {language === 'ar' ? 'التحكم بقنوات التنبيه والبث المباشر واختبار سرعة الاستجابة' : language === 'tr' ? 'Bildirim kanallarını açın ve test pinglemesi yapın' : 'Control notification switches & trigger latency specs'}
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {/* Switch 1: Push */}
                <div className="bg-black/30 border border-white/5 hover:border-white/10 rounded-xl p-4 flex flex-col justify-between gap-4 transition-all">
                  <div className="flex items-start justify-between">
                    <div className="flex items-center gap-2.5">
                      <div className="w-8 h-8 rounded-lg bg-gold-400/10 border border-gold-400/20 flex items-center justify-center text-gold-400">
                        <Smartphone size={14} />
                      </div>
                      <div>
                        <p className="text-xs font-black text-white uppercase tracking-tight">
                          {language === 'ar' ? 'إشعارات الويب' : language === 'tr' ? 'Tarayıcı Bildirimi' : 'Push Broker'}
                        </p>
                        <p className="text-[8px] text-white/30 font-bold uppercase tracking-widest">
                          {language === 'ar' ? 'عبر ترخيص المتصفح' : language === 'tr' ? 'Tarayıcı İzniyle' : 'Via Browser Auth'}
                        </p>
                      </div>
                    </div>
                    {/* Toggle Switch */}
                    <button 
                      onClick={() => setSettings(p => ({ ...p, push: !p.push }))}
                      className={cn(
                        "w-8 h-4 rounded-full p-[2px] transition-colors relative outline-none",
                        settings.push ? "bg-green-500" : "bg-white/15"
                      )}
                    >
                      <div className={cn(
                        "w-3 h-3 rounded-full bg-black shadow transition-transform",
                        settings.push ? "translate-x-4" : "translate-x-0"
                      )} />
                    </button>
                  </div>
                  <div className="flex items-center justify-between pt-1">
                    <span className="text-[8px] font-black uppercase tracking-widest text-[#4ade80]/90">
                      {language === 'ar' ? '● اتصال مباشر نشط' : language === 'tr' ? '● Canlı Bağlantı' : '● Live Connected'}
                    </span>
                    <button onClick={handleTestNotifications} className="text-[8px] font-black text-gold-500 hover:underline uppercase tracking-widest">
                      {language === 'ar' ? 'إرسال تجربة' : language === 'tr' ? 'Bağlantıyı Test Et' : 'Test Ping'}
                    </button>
                  </div>
                </div>

                {/* Switch 2: Telegram */}
                <div className="bg-black/30 border border-white/5 hover:border-white/10 rounded-xl p-4 flex flex-col justify-between gap-4 transition-all">
                  <div className="flex items-start justify-between">
                    <div className="flex items-center gap-2.5">
                      <div className="w-8 h-8 rounded-lg bg-blue-400/10 border border-blue-400/20 flex items-center justify-center text-blue-400">
                        <Send size={14} />
                      </div>
                      <div>
                        <p className="text-xs font-black text-white uppercase tracking-tight">
                          {language === 'ar' ? 'بوت تليجرام' : language === 'tr' ? 'Telegram Bot' : 'Telegram Bot'}
                        </p>
                        <p className="text-[8px] text-white/30 font-bold uppercase tracking-widest">
                          {language === 'ar' ? 'المعرف الرقمي: جاهز' : language === 'tr' ? 'Hesap ID: Hazır' : 'Target Handle: ID'}
                        </p>
                      </div>
                    </div>
                    {/* Toggle Switch */}
                    <button 
                      onClick={() => setSettings(p => ({ ...p, telegram: !p.telegram }))}
                      className={cn(
                        "w-8 h-4 rounded-full p-[2px] transition-colors relative outline-none",
                        settings.telegram ? "bg-green-500" : "bg-white/15"
                      )}
                    >
                      <div className={cn(
                        "w-3 h-3 rounded-full bg-black shadow transition-transform",
                        settings.telegram ? "translate-x-4" : "translate-x-0"
                      )} />
                    </button>
                  </div>
                  <div className="flex items-center justify-between pt-1">
                    <span className="text-[8px] font-black uppercase tracking-widest text-white/30">
                      {language === 'ar' ? 'غير مسجل' : language === 'tr' ? 'Bağlı Değil' : 'Offline Config'}
                    </span>
                    <button 
                      onClick={() => {
                        addToast(
                          language === 'ar' ? 'تم ربط البوت بالتليغرام' : 'Telegram Bot Connected', 
                          language === 'ar' ? 'تم تعيين المعرف الرقمي الافتراضي لبوت الأسعار بنجاح.' : 'Default sandbox handle configured to @pulse_alerts_bot successfully.', 
                          'success'
                        );
                        setSettings(p => ({ ...p, telegram: true }));
                      }}
                      className="text-[8px] font-black text-gold-400 hover:underline uppercase tracking-widest"
                    >
                      {language === 'ar' ? 'ربط المعرف' : language === 'tr' ? 'Hesabı Bağla' : 'Bind Bot'}
                    </button>
                  </div>
                </div>

                {/* Switch 3: Email */}
                <div className="bg-black/30 border border-white/5 hover:border-white/10 rounded-xl p-4 flex flex-col justify-between gap-4 transition-all">
                  <div className="flex items-start justify-between">
                    <div className="flex items-center gap-2.5">
                      <div className="w-8 h-8 rounded-lg bg-red-400/10 border border-red-400/20 flex items-center justify-center text-red-400">
                        <Mail size={14} />
                      </div>
                      <div>
                        <p className="text-xs font-black text-white uppercase tracking-tight">
                          {language === 'ar' ? 'تنبيهات البريد السريع' : language === 'tr' ? 'E-Posta Bülteni' : 'Email Feed'}
                        </p>
                        <p className="text-[8px] text-white/30 font-bold uppercase tracking-widest">
                          {language === 'ar' ? 'المستهدف: تقرير فوري' : language === 'tr' ? 'Hedef: Anında İletim' : 'Target: Instant relay'}
                        </p>
                      </div>
                    </div>
                    {/* Toggle Switch */}
                    <button 
                      onClick={() => setSettings(p => ({ ...p, email: !p.email }))}
                      className={cn(
                        "w-8 h-4 rounded-full p-[2px] transition-colors relative outline-none",
                        settings.email ? "bg-green-500" : "bg-white/15"
                      )}
                    >
                      <div className={cn(
                        "w-3 h-3 rounded-full bg-black shadow transition-transform",
                        settings.email ? "translate-x-4" : "translate-x-0"
                      )} />
                    </button>
                  </div>
                  <div className="flex items-center justify-between pt-1">
                    <span className="text-[8px] font-black uppercase tracking-widest text-[#4ade80]/90">
                      {language === 'ar' ? '● جاهز للإرسال' : language === 'tr' ? '● Gönderime Hazır' : '● Broadcast Ready'}
                    </span>
                    <button onClick={handleTestNotifications} className="text-[8px] font-black text-gold-500 hover:underline uppercase tracking-widest">
                      {language === 'ar' ? 'اختبار الإرسال' : language === 'tr' ? 'E-Postayı Sına' : 'Verify Relay'}
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* 4. TRIGGERED ALERTS HISTORY (Timeline view) */}
            <div className="bg-white/[0.02] border border-white/10 rounded-2xl p-6 backdrop-blur-2xl space-y-6">
              <div>
                <h3 className="text-base font-black text-white uppercase tracking-tight flex items-center gap-2">
                  <span className="w-1.5 h-4 bg-gold-400 rounded-full" />
                  {language === 'ar' ? 'سجل تفعيل التنبيهات الملامسة' : language === 'tr' ? 'Alarm Tetiklenme Geçmişi' : 'Timeline history'}
                </h3>
                <p className="text-white/40 text-[10px] font-medium uppercase tracking-wider mt-0.5">
                  {language === 'ar' ? 'التنبيهات السعرية التي لامت حدود مستواك المستهدف مؤخراً بقيم البورصة' : language === 'tr' ? 'Yakın zamanda tetiklenen canlı altın fiyat alarmları' : 'Recently triggered market alert events'}
                </p>
              </div>

              {triggeredHistory.length === 0 ? (
                <div className="text-center py-6 text-white/20 text-xs uppercase font-black tracking-widest border border-dashed border-white/5 rounded-xl">
                  {language === 'ar' ? 'السجل فارغ تماماً حالياً' : language === 'tr' ? 'Geçmiş Kaydı Boş' : 'History Log Empty'}
                </div>
              ) : (
                <div className="relative border-l border-white/10 pl-6 ml-3 space-y-6">
                  {triggeredHistory.map((item, index) => (
                    <motion.div 
                      key={item.id}
                      initial={{ opacity: 0, x: -10 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: index * 0.05 }}
                      className="relative group"
                    >
                      {/* Timeline dot */}
                      <span className="absolute -left-[30px] top-1 w-2.5 h-2.5 rounded-full bg-gold-500 border border-black shadow-[0_0_8px_#d4af37]" />
                      
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 bg-black/20 p-4 rounded-xl border border-white/5 hover:border-gold-500/10 hover:bg-black/35 transition-all">
                        <div className="space-y-1">
                          <p className="text-xs font-black text-white uppercase tracking-tight">
                            {language === 'ar' 
                              ? `لامس الذهب عيار ${item.purity} العتبة المستهدفة المحددة بـ ${formatCurrency(item.priceReached, item.currency)}` 
                              : language === 'tr' 
                                ? `${item.purity} Altın için belirlenen hedef fiyat seviyesi ${formatCurrency(item.priceReached, item.currency)} aşıldı` 
                                : `Gold ${item.purity} target reached at ${formatCurrency(item.priceReached, item.currency)}`}
                          </p>
                          <div className="flex items-center gap-2 text-[8px] font-bold text-white/30 uppercase tracking-widest">
                            <Clock size={9} />
                            <span>
                              {item.time === '2 hours ago' ? (language === 'ar' ? 'منذ ساعتين' : language === 'tr' ? '2 saat önce' : item.time)
                               : item.time === 'Yesterday at 15:42' ? (language === 'ar' ? 'أمس في 15:42' : language === 'tr' ? 'Dün saat 15:42' : item.time)
                               : item.time}
                            </span>
                          </div>
                        </div>
                        <div className="text-right shrink-0">
                          <span className="text-[9px] font-black uppercase tracking-widest px-2 py-0.5 rounded bg-green-500/10 text-green-400 border border-green-500/10">
                            {language === 'ar' ? 'تمت الملامسة' : language === 'tr' ? 'Tetiklendi' : 'Touched'}: {formatCurrency(item.priceReached, item.currency)}
                          </span>
                        </div>
                      </div>
                    </motion.div>
                  ))}
                </div>
              )}
            </div>

          </div>

          {/* RIGHT PANEL: List of alerts (5 Columns) */}
          <div className="lg:col-span-5 space-y-6 col-span-1">
            
            <div className="flex items-center justify-between border-b border-white/5 pb-3">
              <div>
                <h3 className="text-base font-black text-white uppercase tracking-tight flex items-center gap-2">
                  <span className="w-1.5 h-4 bg-gold-500 rounded-full" />
                  {language === 'ar' ? 'شاشات المراقبة النشطة' : language === 'tr' ? 'Aktif Alarmlarınız' : 'Active Thresholds'}
                </h3>
                <p className="text-white/40 text-[10px] font-medium uppercase tracking-wider mt-0.5">
                  {language === 'ar' ? 'الأهداف المخزنة التي يجري مراقبتها حياً' : language === 'tr' ? 'Sizin için canlı izlenen fiyatsal limitler' : 'Stored targets monitored live'}
                </p>
              </div>
              <span className="text-[10px] font-black px-2 py-0.5 bg-white/5 rounded-full border border-white/10 text-white/60">
                {alerts.length} {language === 'ar' ? 'مسجل' : language === 'tr' ? 'Kayıtlı' : 'Registered'}
              </span>
            </div>

            {alerts.length === 0 ? (
              /* 7. EMPTY STATE DESIGN */
              <motion.div 
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                className="bg-white/[0.02] border border-white/10 rounded-2xl p-10 text-center flex flex-col items-center gap-6"
              >
                <div className="w-16 h-16 rounded-2xl bg-white/5 flex items-center justify-center text-white/20 border border-white/10 shrink-0">
                  <BellOff size={28} className="stroke-[1.5]" />
                </div>
                <div className="space-y-1">
                  <h4 className="text-sm font-black uppercase tracking-wider text-white">
                    {language === 'ar' ? 'لا توجد تنبيهات سعرية نشطة حالياً' : language === 'tr' ? 'Aktif alarm bulunmamaktadır' : 'No active alert thresholds'}
                  </h4>
                  <p className="text-[10px] text-white/40 max-w-xs mx-auto font-medium leading-relaxed">
                    {language === 'ar' ? 'قم بإنشاء تحديد تنبيه مخصص لتلقي إشعارات متصفح فورية وتنبيهات بريدية وعبر التليجرام عند ملامسة مستويات المعاملات.' : language === 'tr' ? 'Canlı tarayıcı ve Telegram bot duyuruları almak için ilk özel fiyat uyarınızı oluşturun.' : 'Create your first custom price alert to receive immediate browser push indicators and telegram bot broadsheets.'}
                  </p>
                </div>
                <button 
                  onClick={() => setIsModalOpen(true)}
                  className="gold-gradient-bg text-black font-black uppercase tracking-widest text-[9px] px-6 py-2.5 rounded-xl flex items-center justify-center gap-1.5 active:scale-95 transition-all shadow-lg"
                >
                  <Plus size={12} className="stroke-[3]" />
                  {language === 'ar' ? 'إنشاء تنبيه حي الآن' : language === 'tr' ? 'Canlı Alarm Kur' : 'Create Live Alert'}
                </button>
              </motion.div>
            ) : (
              /* 3. ACTIVE ALERTS SECTION */
              <div className="space-y-4">
                <AnimatePresence mode="popLayout">
                  {alerts.map((alert) => {
                    const rateFrom = CURRENCY_RATES[tickerCurrency] || 1;
                    const rateTo = CURRENCY_RATES[alert.currency] || 1;
                    const freshFeed = prices.map(p => ({
                      ...p,
                      buyPrice: (p.buyPrice / rateFrom) * rateTo
                    }));
                    const pair = freshFeed.find(g => g.purity === alert.purity);
                    const livePrice = pair ? pair.buyPrice : alert.targetPrice * 0.99;
                    const remValue = alert.targetPrice - livePrice;
                    const rType = alert.condition === 'above' ? 'above' : 'below';

                    // Progress bar ratio math
                    const progressRatio = livePrice / alert.targetPrice;
                    const progressPct = Math.min(100, Math.max(8, rType === 'above' 
                      ? (progressRatio >= 1 ? 100 : progressRatio * 100) 
                      : (progressRatio <= 1 ? 100 : (1 / progressRatio) * 100)
                    ));

                    const isPaused = alert.status === 'disabled';

                    return (
                      <motion.div
                        layout
                        initial={{ opacity: 0, y: 15 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.95 }}
                        whileHover={{ y: -2 }}
                        key={alert.id}
                        className={cn(
                          "bg-white/[0.02] border rounded-2xl p-4 flex flex-col justify-between gap-4 transition-all relative overflow-hidden group shadow-lg",
                          isPaused 
                            ? "border-white/5 opacity-60 bg-black/10" 
                            : rType === 'above' 
                              ? "border-green-500/20 hover:border-green-500/30 bg-green-500/[0.01]" 
                              : "border-red-500/20 hover:border-red-500/30 bg-red-500/[0.01]"
                        )}
                      >
                        {/* Hover accent pulse lights */}
                        <div className={cn(
                          "absolute top-0 right-0 w-12 h-12 rounded-full blur-[35px] pointer-events-none transition-opacity opacity-0 group-hover:opacity-100",
                          rType === 'above' ? "bg-green-500/10" : "bg-red-500/10"
                        )} />

                        {/* Card Row 1: Asset Code, condition indicator, and Toggle pause */}
                        <div className="flex justify-between items-start z-10">
                          <div className="space-y-1">
                            <div className="flex items-center gap-2">
                              <span className="text-xs font-black uppercase text-white tracking-tight">
                                {alert.purity === 'Ounce' ? (language === 'ar' ? 'أونصة الذهب' : language === 'tr' ? 'Ons Altın' : 'Ounce Gold') 
                                 : alert.purity === 'Pound' ? (language === 'ar' ? 'الجنيه الذهب' : language === 'tr' ? 'Altın Lira' : 'Pound Gold') 
                                 : (language === 'ar' ? `ذهب عيار ${alert.purity}` : language === 'tr' ? `${alert.purity} Altın` : `${alert.purity} Gold`)}
                              </span>
                              <span className={cn(
                                "text-[7.5px] font-black px-1.5 py-0.5 rounded tracking-widest uppercase",
                                isPaused 
                                  ? "bg-white/10 text-white/50" 
                                  : rType === 'above' 
                                    ? "bg-green-400/10 text-green-400 border border-green-500/10" 
                                    : "bg-red-400/10 text-red-400 border border-red-500/10"
                              )}>
                                {isPaused 
                                  ? (language === 'ar' ? 'موقوف مؤقتاً' : language === 'tr' ? 'Beklemede' : 'Paused') 
                                  : rType === 'above' 
                                    ? (language === 'ar' ? 'سعر أعلى' : language === 'tr' ? 'Üst Sınır' : `above threshold`) 
                                    : (language === 'ar' ? 'سعر أدنى' : language === 'tr' ? 'Alt Sınır' : `below threshold`)}
                              </span>
                            </div>
                            <div className="flex items-center gap-1.5 text-[8.5px] font-extrabold text-white/30 tracking-widest uppercase">
                              <Smartphone size={10} className="text-gold-500/50" />
                              <span>
                                {language === 'ar' ? `القناة: تنبيه عبر ${alert.method === 'push' ? 'المتصفح' : alert.method === 'email' ? 'البريد' : 'التليغرام'}` 
                                 : language === 'tr' ? `Kanal: ${alert.method === 'push' ? 'Bildirim' : alert.method === 'email' ? 'E-Posta' : 'Telegram'}` 
                                 : `channel: ${alert.method} Notification`}
                              </span>
                            </div>
                          </div>

                          {/* Controls Row */}
                          <div className="flex items-center gap-1.5 shrink-0">
                            {/* Pause/Resume play button */}
                            <button
                              onClick={() => toggleAlertStatus(alert.id)}
                              title={isPaused ? "Resume threshold monitor" : "Pause threshold monitor"}
                              className={cn(
                                "w-8 h-8 rounded-lg flex items-center justify-center transition-all bg-white/5 text-white/40 hover:text-white border border-white/5",
                                isPaused ? "hover:bg-green-500/15 hover:text-green-400" : "hover:bg-amber-500/15 hover:text-amber-400"
                              )}
                            >
                              {isPaused ? <Play size={11} className="fill-current" /> : <Pause size={11} className="fill-current" />}
                            </button>

                            {/* Quick Inline Edit target button */}
                            <button
                              onClick={() => {
                                setEditingAlertId(alert.id);
                                setEditPriceValue(alert.targetPrice.toString());
                              }}
                              title="Edit target price"
                              className="w-8 h-8 rounded-lg flex items-center justify-center transition-all bg-white/5 text-white/40 hover:text-gold-400 hover:bg-gold-400/10 border border-white/5"
                            >
                              <Edit2 size={11} />
                            </button>

                            {/* Delete Alert Button */}
                            <button
                              onClick={() => {
                                removeAlert(alert.id);
                                addToast(
                                  language === 'ar' ? 'تم حذف التنبيه' : 'Alert Threshold Deleted', 
                                  language === 'ar' ? 'تمت إزالة تتبع هذا السعر المستهدف بنجاح.' : 'Target removed from live watcher.', 
                                  'info'
                                );
                              }}
                              title="Delete alert"
                              className="w-8 h-8 rounded-lg flex items-center justify-center transition-all bg-white/5 text-white/30 hover:text-red-400 hover:bg-red-400/10 border border-white/5"
                            >
                              <Trash2 size={11} />
                            </button>
                          </div>
                        </div>

                        {/* Target & Current Price Layout Row */}
                        <div className="grid grid-cols-2 gap-4 border-t border-b border-white/5 py-3.5 bg-black/20 px-3 rounded-xl z-10">
                          <div>
                            <span className="text-[8px] font-black uppercase text-white/30 tracking-widest">
                              {language === 'ar' ? 'السعر المستهدف المطلوب' : language === 'tr' ? 'Hedef Fiyat Değeri' : 'Target price Unit'}
                            </span>
                            {editingAlertId === alert.id ? (
                              <div className="flex items-center gap-1.5 mt-1">
                                <input
                                  type="number"
                                  step="any"
                                  value={editPriceValue}
                                  onChange={(e) => setEditPriceValue(e.target.value)}
                                  className="w-20 bg-neutral-900 border border-gold-500 rounded p-1 text-xs font-mono font-bold text-white outline-none"
                                />
                                <button 
                                  onClick={() => handleSaveEdit(alert.id)}
                                  className="p-1 rounded bg-green-500 text-black hover:bg-green-400"
                                >
                                  <Check size={11} />
                                </button>
                                <button 
                                  onClick={() => setEditingAlertId(null)}
                                  className="p-1 rounded bg-neutral-850 text-white hover:bg-neutral-800"
                                >
                                  <X size={11} />
                                </button>
                              </div>
                            ) : (
                              <p className="text-base font-black text-white font-mono leading-none mt-1">
                                {formatCurrency(alert.targetPrice, alert.currency)}
                              </p>
                            )}
                          </div>

                          <div>
                            <span className="text-[8px] font-black uppercase text-gold-500/40 tracking-widest flex items-center gap-1 justify-end">
                              <span className="w-1.5 h-1.5 bg-green-500 rounded-full animate-ping" />
                              {language === 'ar' ? 'سعر المعاملة المباشر حياً' : language === 'tr' ? 'Canlı Spot Fiyatı' : 'Live Spot Price'}
                            </span>
                            <p className="text-base font-black text-gold-500 font-mono text-right leading-none mt-1">
                              {formatCurrency(livePrice, alert.currency)}
                            </p>
                          </div>
                        </div>

                        {/* Slider Progress Meter indicator */}
                        <div className="space-y-1.5">
                          <div className="flex items-center justify-between text-[8px] font-bold uppercase tracking-widest text-white/40">
                            <span>
                              {language === 'ar' ? 'مدى التقدم نحو السعر المستهدف' : language === 'tr' ? 'Fiyat Hedefi Yakınlık Oranı' : 'Mating Target Spread Progress'}
                            </span>
                            <span className="font-mono text-white/60">
                              {isPaused ? (
                                language === 'ar' ? 'المراقبة متوقفة مؤقتاً' : language === 'tr' ? 'Takip Beklemede' : 'Monitor Standby'
                              ) : remValue > 0 ? (
                                language === 'ar' ? `المتبقي للوصول للهدف: ${formatCurrency(remValue, alert.currency)}` : language === 'tr' ? `Hedefe kalan fark: ${formatCurrency(remValue, alert.currency)}` : `${formatCurrency(remValue, alert.currency)} Spread remaining`
                              ) : (
                                language === 'ar' ? 'تم تجاوز وتخطي عتبة الهدف' : language === 'tr' ? 'Fiyat hedefi aşıldı' : 'Threshold crossed limit'
                              )}
                            </span>
                          </div>

                          <div className="h-1.5 bg-white/5 rounded-full overflow-hidden container relative">
                            <motion.div
                              initial={{ width: 0 }}
                              animate={{ width: isPaused ? '0%' : `${progressPct}%` }}
                              transition={{ duration: 1 }}
                              className={cn(
                                "h-full rounded-full relative",
                                isPaused 
                                  ? "bg-white/10" 
                                  : rType === 'above' 
                                    ? "bg-gradient-to-r from-green-500 to-green-300 shadow-[0_0_8px_rgba(74,222,128,0.3)]" 
                                    : "bg-gradient-to-r from-red-500 to-red-400 shadow-[0_0_8px_rgba(248,113,113,0.3)]"
                              )}
                            />
                          </div>
                        </div>

                      </motion.div>
                    );
                  })}
                </AnimatePresence>
              </div>
            )}

            {/* Premium Gold Vault Disclaimer Info */}
            <div className="bg-white/[0.01] border border-white/5 rounded-2xl p-4 flex gap-3.5 items-start">
              <Info size={16} className="text-gold-500/70 shrink-0 mt-0.5" />
              <div className="space-y-1">
                <p className="text-[9px] font-black uppercase text-gold-400 tracking-widest">
                  {language === 'ar' ? 'ملاحظة وإخلاء مسئولية فنية' : language === 'tr' ? 'Yasal Uyarı ve Risk Beyanı' : 'Sparsity Index Protocol Disclaimer'}
                </p>
                <p className="text-[9.5px] text-white/30 font-medium leading-relaxed font-sans">
                  {language === 'ar' ? 'تعتمد دقة التنبيهات وإشارات الحركة بشكل كامل على وسطاء البث والبورصة العالمية. قد يحدث تفاوت طفيف يتراوح بين 1-3 ثوانٍ بناءً على سرعة اتصال خوادم العميل وسرعة الإنترنت.' : language === 'tr' ? 'Gerçek zamanlı fiyat alarm sinyalleri dijital borsa sağlayıcılarına bağlıdır. Sinyal iletim sürelerinde istemci tarayıcı ve bağlantı hızına bağlı olarak küçük gecikmeler yaşanabilir.' : 'Real-time pricing thresholds rely strictly on digital feed brokers. Signal delivery might shift up of 1-3 seconds depending on client socket environment speed constraints.'}
                </p>
              </div>
            </div>

          </div>

        </div>

      </div>

      {/* Floating creator controller for extremely high-end mobile experience */}
      <div className="fixed bottom-6 right-6 z-50 md:hidden">
        <motion.button
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          onClick={() => {
            setIsModalOpen(true);
            window.scrollTo({ top: 120, behavior: 'smooth' });
          }}
          className="w-14 h-14 rounded-full bg-gold-500 text-black flex items-center justify-center shadow-2xl shadow-gold-500/40 outline-none border border-black"
        >
          <Plus size={24} className="stroke-[3]" />
        </motion.button>
      </div>

      {/* 10. REUSABLE UI ALERT MODAL DIALOG */}
      <AnimatePresence>
        {isModalOpen && (
          <>
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsModalOpen(false)}
              className="fixed inset-0 bg-black/80 backdrop-blur-md z-[100]" 
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.9, y: 30 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 30 }}
              className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-full max-w-lg z-[110] p-4 outline-none"
            >
              <form onSubmit={handleAddAlert} className="bg-[#0c0c0c] border border-white/10 rounded-2xl p-8 space-y-6 relative overflow-hidden shadow-2xl">
                <div className="flex justify-between items-center border-b border-white/5 pb-4">
                  <div>
                    <h3 className="text-xl font-black uppercase tracking-tight text-white flex items-center gap-2">
                      <Bell className="text-gold-500 animate-swing" size={18} />
                      {language === 'ar' ? 'تهيئة تنبيه السعر الجديد' : language === 'tr' ? 'Akıllı Alarm Ayarla' : 'Set Price Alert'}
                    </h3>
                    <p className="text-white/40 text-[9px] font-bold uppercase tracking-widest">
                      {language === 'ar' ? 'إعداد مراقبة فورية لأسعار الذهب العالمية' : language === 'tr' ? 'Sizin için gerçek zamanlı pazar fiyat takibi' : 'Create instant gold price monitor triggers'}
                    </p>
                  </div>
                  <button 
                    type="button" 
                    onClick={() => setIsModalOpen(false)} 
                    className="w-8 h-8 rounded-lg bg-white/5 flex items-center justify-center text-white/40 hover:text-white hover:bg-white/10 transition-colors"
                  >
                    <X size={16} />
                  </button>
                </div>

                <div className="space-y-4">
                  {/* Selectors rows row */}
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <label className="text-[9px] font-black uppercase tracking-widest text-white/40">
                        {language === 'ar' ? 'درجة نقاء عيار الذهب' : language === 'tr' ? 'Altın Ayar Grubu' : 'Select purity'}
                      </label>
                      <select 
                        value={newAlert.purity}
                        onChange={(e) => setNewAlert({ ...newAlert, purity: e.target.value as GoldPurity })}
                        className="w-full bg-black/40 border border-white/10 rounded-xl p-3 text-xs font-black uppercase text-white tracking-widest outline-none focus:border-gold-500 transition-colors cursor-pointer"
                      >
                        {['24K', '22K', '21K', '18K', 'Ounce', 'Pound'].map(p => (
                          <option key={p} value={p} className="bg-neutral-950 text-white font-black">
                            {p === 'Ounce' ? (language === 'ar' ? 'أونصة ذهب' : language === 'tr' ? 'Ons Altın' : 'Ounce Gold') 
                             : p === 'Pound' ? (language === 'ar' ? 'جنيه ذهب' : language === 'tr' ? 'Altın Lira' : 'Pound Gold') 
                             : (language === 'ar' ? `عيار ${p}` : language === 'tr' ? `${p} Altın` : `${p} Gold`)}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-[9px] font-black uppercase tracking-widest text-white/40 font-bold">
                        {language === 'ar' ? 'نوع شرط التفعيل' : language === 'tr' ? 'Tetiklenme Sınırı' : 'Condition Type'}
                      </label>
                      <select 
                        value={newAlert.condition}
                        onChange={(e) => setNewAlert({ ...newAlert, condition: e.target.value as any })}
                        className="w-full bg-black/40 border border-white/10 rounded-xl p-3 text-xs font-black uppercase text-white tracking-widest outline-none focus:border-gold-500 transition-colors cursor-pointer"
                      >
                        <option value="above" className="bg-neutral-950 text-green-400">
                          {language === 'ar' ? 'عند ارتفاع السعر فوق الحد' : language === 'tr' ? 'Fiyat Üstü' : 'Above price'}
                        </option>
                        <option value="below" className="bg-neutral-950 text-red-400">
                          {language === 'ar' ? 'عند انخفاض السعر تحت الحد' : language === 'tr' ? 'Fiyat Altı' : 'Below price'}
                        </option>
                      </select>
                    </div>
                  </div>

                  {/* Target input */}
                  <div className="space-y-1.5">
                    <label className="text-[9px] font-black uppercase tracking-widest text-white/40">
                      {language === 'ar' ? 'قيمة السعر المستهدف للذهب' : language === 'tr' ? 'Hedef Spot Limit Fiyatı' : 'Target Value Price'} ({tickerCurrency})
                    </label>
                    <div className="relative">
                      <input 
                        type="number" 
                        step="any"
                        value={newAlert.targetPrice}
                        onChange={(e) => setNewAlert({ ...newAlert, targetPrice: e.target.value })}
                        className="w-full bg-black/40 border border-white/10 rounded-xl p-4 text-xl font-mono font-black text-white outline-none focus:border-gold-500 transition-colors pl-6 pr-12"
                      />
                      <span className="absolute right-4 top-1/2 -translate-y-1/2 text-xs font-black text-gold-500">
                        {tickerCurrency}
                      </span>
                    </div>
                  </div>

                  {/* Method */}
                  <div className="space-y-1.5">
                    <label className="text-[9px] font-black uppercase tracking-widest text-white/40">
                      {language === 'ar' ? 'طريقة البث والإرسال' : language === 'tr' ? 'Bildirim Gönderim Yolu' : 'Relay method'}
                    </label>
                    <div className="grid grid-cols-3 gap-2">
                      {(['push', 'email', 'telegram'] as const).map((m) => (
                        <button
                          key={m}
                          type="button"
                          onClick={() => setNewAlert({ ...newAlert, method: m })}
                          className={cn(
                            "py-3 rounded-lg text-[9px] font-black uppercase tracking-wider border transition-all flex items-center justify-center gap-1.5",
                            newAlert.method === m 
                              ? "bg-gold-500/10 border-gold-500 text-gold-500" 
                              : "bg-black/30 border-white/5 text-white/40"
                          )}
                        >
                          {m === 'push' && <Smartphone size={10} />}
                          {m === 'email' && <Mail size={10} />}
                          {m === 'telegram' && <Send size={10} />}
                          {m === 'push' ? (language === 'ar' ? 'إشعار تصفح' : language === 'tr' ? 'Bildirim' : 'Browser') 
                           : m === 'email' ? (language === 'ar' ? 'البريد' : language === 'tr' ? 'E-Posta' : 'E-Mail')
                           : (language === 'ar' ? 'تليجرام' : language === 'tr' ? 'Telegram' : 'Telegram')}
                        </button>
                      ))}
                    </div>
                  </div>

                </div>

                <div className="flex gap-3 pt-2">
                  <button 
                    type="button"
                    onClick={() => setIsModalOpen(false)}
                    className="flex-1 py-3.5 rounded-xl bg-white/5 text-white text-xs font-black uppercase tracking-widest border border-white/5 hover:bg-white/10 transition-colors"
                  >
                    {language === 'ar' ? 'إلغاء الأمر' : language === 'tr' ? 'Vazgeç' : 'Cancel'}
                  </button>
                  <button 
                    type="submit"
                    className="flex-1 py-3.5 rounded-xl gold-gradient-bg text-black text-xs font-black uppercase tracking-widest hover:scale-[1.02] active:scale-98 transition-all shadow-xl shadow-gold-500/20"
                  >
                    {language === 'ar' ? 'إنشاء التنبيه' : language === 'tr' ? 'Alarm Oluştur' : 'Create Target Alert'}
                  </button>
                </div>
              </form>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* 9. CRITICAL MICRO-INTERACTION TOAST ANCHOR ELEMENT */}
      <div className="fixed bottom-6 left-6 z-[200] max-w-sm w-full space-y-3 pointer-events-none">
        <AnimatePresence>
          {toasts.map((toast) => (
            <motion.div
              layout
              initial={{ opacity: 0, y: 40, scale: 0.9 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              key={toast.id}
              className={cn(
                "p-4 rounded-xl shadow-2xl border flex gap-3.5 backdrop-blur-lg items-start pointer-events-auto",
                toast.type === 'trigger' 
                  ? "bg-gradient-to-r from-neutral-900 border-gold-500/50 text-[#fbfbfb]" 
                  : toast.type === 'info'
                    ? "bg-stone-900/95 border-blue-500/30 text-white"
                    : "bg-stone-900/95 border-green-500/30 text-white"
              )}
            >
              {toast.type === 'trigger' ? (
                <div className="w-8 h-8 rounded-full bg-gold-500/20 flex items-center justify-center shrink-0 border border-gold-500/40 text-gold-400">
                  <Volume2 size={16} className="animate-bounce" />
                </div>
              ) : toast.type === 'info' ? (
                <div className="w-8 h-8 rounded-full bg-blue-500/10 flex items-center justify-center shrink-0 border border-blue-500/20 text-blue-400">
                  <Info size={16} />
                </div>
              ) : (
                <div className="w-8 h-8 rounded-full bg-green-500/10 flex items-center justify-center shrink-0 border border-green-500/20 text-green-400">
                  <Check size={16} />
                </div>
              )}
              <div className="space-y-1">
                <p className="text-xs font-black uppercase tracking-wider text-white select-none">{toast.title}</p>
                <p className="text-[10px] text-white/60 leading-relaxed select-none">{toast.message}</p>
              </div>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>

    </div>
  );
};
