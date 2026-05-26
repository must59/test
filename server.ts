import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import dotenv from "dotenv";
import { fetchGoldPriceUSD, fetchExchangeRates } from "./server/lib/api";
import { calculateLocalGold } from "./server/lib/calculations";

// Load environment configurations securely
dotenv.config();

async function startServer() {
  const app = express();
  const PORT = 3000;

  // Middleware for standard processing
  app.use(express.json());

  // API Endpoint: Live primary spot price (XAU/USD) with caching
  app.get("/api/gold/live", async (req, res) => {
    try {
      const gold = await fetchGoldPriceUSD();
      res.json(gold);
    } catch (err: any) {
      res.status(500).json({ error: err.message || "Failed to fetch live gold price" });
    }
  });

  // API Endpoint: Secure exchange rates query
  app.get("/api/exchange-rates", async (req, res) => {
    try {
      const rates = await fetchExchangeRates();
      res.json(rates);
    } catch (err: any) {
      res.status(500).json({ error: err.message || "Failed to fetch exchange rates" });
    }
  });

  // API Endpoint: High-fidelity regional gold purities calculations and spread bounds
  app.get("/api/gold/local", async (req, res) => {
    try {
      const gold = await fetchGoldPriceUSD();
      const exchange = await fetchExchangeRates();
      
      const requestedCurrency = req.query.currency as string;
      
      if (requestedCurrency) {
        const rate = exchange.rates[requestedCurrency.toUpperCase()];
        if (rate === undefined) {
          return res.status(400).json({ error: `Currency code ${requestedCurrency} is not supported or rates are unavailable.` });
        }
        const calc = calculateLocalGold(gold.price, requestedCurrency, rate, new Date(gold.timestamp));
        return res.json(calc);
      }

      // Default back to pre-calculated focus countries requested for Middle East & Turkey
      const focusList = [
        { country: "Turkey", currency: "TRY" },
        { country: "Saudi Arabia", currency: "SAR" },
        { country: "UAE (Dubai)", currency: "AED" },
        { country: "Egypt", currency: "EGP" },
        { country: "Euro Area", currency: "EUR" }
      ];

      const results = focusList.map(item => {
        const rate = exchange.rates[item.currency] || 1;
        const calc = calculateLocalGold(gold.price, item.currency, rate, new Date(gold.timestamp));
        return {
          country: item.country,
          ...calc
        };
      });

      res.json(results);
    } catch (err: any) {
      res.status(500).json({ error: err.message || "Failed to compute regional gold spreads" });
    }
  });

  // Hot Module Replacement (HMR) and Asset Serving configuration via Vite Middleware
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`[GoldPulse Server] Operating fully-featured backend endpoint hub.`);
    console.log(`[GoldPulse Server] Live at http://localhost:${PORT}`);
  });
}

startServer();
