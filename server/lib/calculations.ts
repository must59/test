export interface KaratPricing {
  buy: number;
  sell: number;
}

export interface LocalGoldCalculations {
  currency: string;
  updatedAt: string;
  ouncePriceUSD: number;
  exchangeRate: number;          // Official bank interbank rate
  adjustedExchangeRate: number;  // Real-world physical or bazaar rate
  localPremiumPercent: number;    // Premium added to official rates
  marketName: string;            // Interactive market source (e.g. Kapalıçarşı)
  marketStatus: string;          // FINTECH feed status (e.g. "ACTIVE - GRAND BAZAAR FEED")
  gramPrice24k: number;
  "24k": KaratPricing;
  "22k": KaratPricing;
  "21k": KaratPricing;
  "18k": KaratPricing;
}

export interface MarketConfig {
  countryName: string;
  marketName: string;
  exchangePremiumPercent: number; // e.g. 1.35 for +1.35%
  spread24kBuy: number;           // buy premium above base (percentage)
  spread24kSell: number;          // sell safety discount (percentage)
  spread22kBuy: number;
  spread22kSell: number;
  spread21kBuy: number;
  spread21kSell: number;
  spread18kBuy: number;
  spread18kSell: number;
  rounding: "decimal" | "integer";
  volatilityScale: number;
}

// Highly stylized regional market structures
export const REGIONAL_MARKETS: Record<string, MarketConfig> = {
  TRY: {
    countryName: "Turkey",
    marketName: "Grand Bazaar Spot (Kapalıçarşı / Harem Altın)",
    exchangePremiumPercent: 1.15, // Kuyumcu Cash TRY rates typically trade ~1.15% above the official central bank interbank
    spread24kBuy: 0.0050,         // Clean 24K bars sell with +0.50% shop premium
    spread24kSell: 0.0025,        // Kuyumcu buyback is very tight: -0.25%
    spread22kBuy: 0.0125,         // Jewelry contains craft labor markups: +1.25%
    spread22kSell: 0.0160,        // Jewelry sellback takes scrap discount: -1.60%
    spread21kBuy: 0.0175,
    spread21kSell: 0.0220,
    spread18kBuy: 0.0240,
    spread18kSell: 0.0380,        // High scrap discount on 18k jewelry
    rounding: "integer",          // Turkish markets quote in whole TRY values (Liras)
    volatilityScale: 1.30,        // Extremely active volume
  },
  SAR: {
    countryName: "Saudi Arabia",
    marketName: "Riyadh Batha Gold Market (سوق البطحاء)",
    exchangePremiumPercent: 0.20, // Standard dollar cash surcharge
    spread24kBuy: 0.0035,
    spread24kSell: 0.0020,
    spread22kBuy: 0.0080,
    spread22kSell: 0.0110,
    spread21kBuy: 0.0110,
    spread21kSell: 0.0160,
    spread18kBuy: 0.0160,
    spread18kSell: 0.0250,
    rounding: "decimal",          // Quoted with Halala decimals
    volatilityScale: 0.65,        // Highly stable pegged mechanics
  },
  AED: {
    countryName: "UAE",
    marketName: "Dubai Gold Souq Spot (سوق الذهب)",
    exchangePremiumPercent: 0.25, // Tourist cash/card premium bounds
    spread24kBuy: 0.0030,
    spread24kSell: 0.0018,
    spread22kBuy: 0.0075,
    spread22kSell: 0.0090,
    spread21kBuy: 0.0100,
    spread21kSell: 0.0140,
    spread18kBuy: 0.0140,
    spread18kSell: 0.0220,
    rounding: "decimal",
    volatilityScale: 0.70,        // Managed peg
  },
  EGP: {
    countryName: "Egypt",
    marketName: "Cairo Al-Saghah Bazaar (الصاغة)",
    exchangePremiumPercent: 2.45, // Strong hedge pricing markup and physical dollar scarcity buffers in jewelry shops
    spread24kBuy: 0.0140,         // Higher risk premium: +1.4%
    spread24kSell: 0.0090,        // Wide risk discount: -0.9%
    spread22kBuy: 0.0200,
    spread22kSell: 0.0180,
    spread21kBuy: 0.0250,         // Egypt's primary jewelry baseline
    spread21kSell: 0.0240,
    spread18kBuy: 0.0320,
    spread18kSell: 0.0350,
    rounding: "integer",          // Egypt quotes in whole Pounds
    volatilityScale: 1.55,        // High localized trading margin
  },
  EUR: {
    countryName: "Eurozone",
    marketName: "Frankfurt Bullion Handlers",
    exchangePremiumPercent: 0.30, // Retail spot premium
    spread24kBuy: 0.0040,
    spread24kSell: 0.0020,
    spread22kBuy: 0.0090,
    spread22kSell: 0.0120,
    spread21kBuy: 0.0120,
    spread21kSell: 0.0180,
    spread18kBuy: 0.0180,
    spread18kSell: 0.0280,
    rounding: "decimal",
    volatilityScale: 0.80,
  }
};

const DEFAULT_MARKET_CONFIG: MarketConfig = {
  countryName: "Global",
  marketName: "International Metal Exchange Spot",
  exchangePremiumPercent: 0.0,
  spread24kBuy: 0.0035,
  spread24kSell: 0.0020,
  spread22kBuy: 0.0050,
  spread22kSell: 0.0030,
  spread21kBuy: 0.0065,
  spread21kSell: 0.0040,
  spread18kBuy: 0.0085,
  spread18kSell: 0.0050,
  rounding: "decimal",
  volatilityScale: 1.0,
};

export function calculateLocalGold(
  ouncePriceUSD: number,
  currencyCode: string,
  exchangeRate: number,
  timestamp: string | Date
): LocalGoldCalculations {
  const TROY_OUNCE_GRAMS = 31.1035;
  const tDate = typeof timestamp === "string" ? new Date(timestamp) : timestamp;
  const currencyUpper = currencyCode.toUpperCase();

  // Find country configuration
  const config = REGIONAL_MARKETS[currencyUpper] || DEFAULT_MARKET_CONFIG;

  // 1. Calculate the adjusted exchange rate (interbank vs physical bazaar rate)
  const premiumFactor = 1 + (config.exchangePremiumPercent / 100);
  const adjustedExchangeRate = exchangeRate * premiumFactor;

  // 2. Add realistic micro-ticks (micro-fluctuations over minutes to keep the layout living and moving)
  // Dynamic tick based strictly on local coordinate time (seconds and minutes) keeping it deterministic but live-looking
  const secs = tDate.getSeconds();
  const mins = tDate.getMinutes();
  const wave = Math.sin((mins * 60 + secs) / 12) * 0.00018 * config.volatilityScale;
  const tickMultiplier = 1 + wave;

  const realOuncePrice = ouncePriceUSD * tickMultiplier;
  const baseGramPriceInUSD = realOuncePrice / TROY_OUNCE_GRAMS;

  // 24K baseline Gram price in local currencies
  const baseGramPriceLocalRaw = baseGramPriceInUSD * adjustedExchangeRate;

  // Helper formatting logic
  const parseValue = (val: number, rounding: "decimal" | "integer"): number => {
    if (rounding === "integer") {
      return Math.round(val);
    }
    return parseFloat(val.toFixed(2));
  };

  // 3. Compute Karats with stylized spreads
  const computeKarat = (karat: "24k" | "22k" | "21k" | "18k") => {
    let buyPremium = 0;
    let sellDiscount = 0;
    let ratio = 1.0;

    if (karat === "24k") {
      buyPremium = config.spread24kBuy;
      sellDiscount = config.spread24kSell;
      ratio = 1.000;
    } else if (karat === "22k") {
      buyPremium = config.spread22kBuy;
      sellDiscount = config.spread22kSell;
      ratio = 0.916;
    } else if (karat === "21k") {
      buyPremium = config.spread21kBuy;
      sellDiscount = config.spread21kSell;
      ratio = 0.875;
    } else if (karat === "18k") {
      buyPremium = config.spread18kBuy;
      sellDiscount = config.spread18kSell;
      ratio = 0.750;
    }

    const karatBasePrice = baseGramPriceLocalRaw * ratio;
    const buyPrice = karatBasePrice * (1 + buyPremium);
    const sellPrice = karatBasePrice * (1 - sellDiscount);

    return {
      buy: parseValue(buyPrice, config.rounding),
      sell: parseValue(sellPrice, config.rounding),
    };
  };

  // Determine elegant fintech status message string
  let marketStatusMessage = "LIVE - GLOBAL SPOT FEED";
  if (currencyUpper === "TRY") {
    marketStatusMessage = secs % 2 === 0 ? "متصل - أسعار صاغة كابالي تشارشي" : "متصل - مؤشر الحرمين للذهب والعملات (Harem)";
  } else if (currencyUpper === "SAR") {
    marketStatusMessage = "متصل - سوق البطحاء التجاري بالرياض";
  } else if (currencyUpper === "AED") {
    marketStatusMessage = "متصل - أسعار سوق الذهب الفورية بدبي";
  } else if (currencyUpper === "EGP") {
    marketStatusMessage = "متصل - أسعار الصاغة بمصر والجنيه الموازي ومخاطر التحوط";
  } else if (currencyUpper === "EUR") {
    marketStatusMessage = "LIVE - FRANKFURT LIQUID SYNDICATE FEED";
  }

  return {
    currency: currencyUpper,
    updatedAt: tDate.toISOString(),
    ouncePriceUSD: parseFloat(realOuncePrice.toFixed(2)),
    exchangeRate,
    adjustedExchangeRate: parseFloat(adjustedExchangeRate.toFixed(4)),
    localPremiumPercent: config.exchangePremiumPercent,
    marketName: config.marketName,
    marketStatus: marketStatusMessage,
    gramPrice24k: parseValue(baseGramPriceLocalRaw, config.rounding),
    "24k": computeKarat("24k"),
    "22k": computeKarat("22k"),
    "21k": computeKarat("21k"),
    "18k": computeKarat("18k"),
  };
}
