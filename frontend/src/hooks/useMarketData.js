import { useState, useEffect } from 'react'
import api from '../api.js'

// Fallback prices shown before the first fetch completes
const FALLBACK = [
  { name: 'NIFTY 50',   price: 24318.50, change: 182.40, change_pct: 0.76, up: true  },
  { name: 'BANKNIFTY',  price: 51204.80, change: 412.10, change_pct: 0.81, up: true  },
  { name: 'SENSEX',     price: 79412.30, change: 604.20, change_pct: 0.77, up: true  },
  { name: 'FINNIFTY',   price: 23108.05, change:  42.60, change_pct: 0.18, up: false },
  { name: 'INDIA VIX',  price:    12.84, change:   0.27, change_pct: 2.10, up: false },
  { name: 'RELIANCE',   price:  2948.20, change:  28.90, change_pct: 0.99, up: true  },
  { name: 'TCS',        price:  4162.40, change:  18.30, change_pct: 0.44, up: false },
  { name: 'HDFC BANK',  price:  1684.10, change:  12.40, change_pct: 0.74, up: true  },
  { name: 'INFY',       price:  1841.60, change:   9.80, change_pct: 0.53, up: true  },
  { name: 'ICICI BANK', price:  1228.50, change:   6.20, change_pct: 0.51, up: true  },
  { name: 'SBIN',       price:   820.40, change:   4.10, change_pct: 0.50, up: false },
  { name: 'ITC',        price:   468.90, change:   2.30, change_pct: 0.49, up: true  },
  { name: 'TATAMOTORS', price:   972.10, change:  18.40, change_pct: 1.93, up: true  },
  { name: 'ADANIENT',   price:  2694.80, change:  32.10, change_pct: 1.18, up: false },
  { name: 'LT',         price:  3604.20, change:  22.10, change_pct: 0.62, up: true  },
  { name: 'AXISBANK',   price:  1148.30, change:   8.40, change_pct: 0.74, up: true  },
  { name: 'WIPRO',      price:   528.40, change:   2.10, change_pct: 0.40, up: false },
]

export function useMarketData(pollMs = 30000) {
  const [quotes, setQuotes] = useState(FALLBACK)

  useEffect(() => {
    let cancelled = false

    async function fetch() {
      try {
        const { data } = await api.get('/market/quotes')
        if (!cancelled && data.quotes?.length > 0) {
          // Merge live data with fallback so missing symbols still show
          setQuotes(prev =>
            prev.map(fb => {
              const live = data.quotes.find(q => q.name === fb.name)
              return live ?? fb
            })
          )
        }
      } catch {
        // silently keep previous data on error
      }
    }

    fetch()
    const id = setInterval(fetch, pollMs)
    return () => { cancelled = true; clearInterval(id) }
  }, [pollMs])

  // Helpers
  const find = name => quotes.find(q => q.name === name)

  return { quotes, find }
}
