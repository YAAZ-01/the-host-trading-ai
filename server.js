
const http = require("http");

const PORT = process.env.PORT || 3000;
const QUOTE_URL = "https://biquote.io/api/EURUSD?allowStale=false";

function send(res, status, data) {
  res.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "GET, OPTIONS",
    "Cache-Control": "no-store"
  });
  res.end(JSON.stringify(data));
}

const server = http.createServer(async (req, res) => {
  if (req.method === "OPTIONS") {
    res.writeHead(204, {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type"
    });
    return res.end();
  }

  const path = new URL(req.url, "http://localhost").pathname;

  if (path === "/health") {
    return send(res, 200, {
      status: "ok",
      service: "THE HOST TRADING AI"
    });
  }

  if (path === "/quote") {
    try {
      const response = await fetch(QUOTE_URL, {
        signal: AbortSignal.timeout(10000)
      });

      if (!response.ok) {
        return send(res, 502, {
          error: "Quote provider unavailable",
          providerStatus: response.status
        });
      }

      const data = await response.json();

      const bid = Number(data.bid);
      const ask = Number(data.ask);
      const mid = Number(data.mid);

      if (
        data.symbol !== "EURUSD" ||
        !Number.isFinite(bid) ||
        !Number.isFinite(ask) ||
        !Number.isFinite(mid) ||
        bid <= 0 ||
        ask < bid
      ) {
        return send(res, 502, {
          error: "Invalid quote data"
        });
      }

      return send(res, 200, {
        symbol: "EURUSD",
        bid,
        ask,
        mid,
        marketState: data.marketState ?? null,
        stale: data.stale ?? null,
        quoteAgeSeconds: data.quoteAgeSeconds ?? null,
        source: "BiQuote"
      });

    } catch (error) {
      return send(res, 502, {
        error: "Could not retrieve EURUSD quote",
        message: error.name === "TimeoutError"
          ? "Provider timeout"
          : "Provider request failed"
      });
    }
  }

  return send(res, 404, {
    error: "Not found"
  });
});

server.listen(PORT, "0.0.0.0", () => {
  console.log(`THE HOST backend running on port ${PORT}`);
});
