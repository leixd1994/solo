import axios from 'axios';

// Yahoo Finance API 类型定义
export interface StockQuote {
  symbol: string;
  name: string;
  price: number;
  change: number;
  changePercent: number;
  volume: number;
  marketCap?: number;
  pe?: number;
  eps?: number;
  high52Week?: number;
  low52Week?: number;
  dividendYield?: number;
}

export interface HistoricalData {
  date: string;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

export interface MarketIndex {
  symbol: string;
  name: string;
  value: number;
  change: number;
  changePercent: number;
}

// 数据缓存接口
interface CacheItem<T> {
  data: T;
  timestamp: number;
  expiry: number;
}

class YahooFinanceAPI {
  private cache = new Map<string, CacheItem<any>>();
  private readonly CACHE_DURATION = 5 * 60 * 1000; // 5分钟缓存
  private readonly BASE_URL = 'https://query1.finance.yahoo.com/v8/finance/chart';
  private readonly QUOTE_URL = 'https://query2.finance.yahoo.com/v1/finance/quoteSummary';

  // 检查缓存是否有效
  private isCacheValid<T>(key: string): T | null {
    const cached = this.cache.get(key);
    if (cached && Date.now() < cached.timestamp + cached.expiry) {
      return cached.data;
    }
    return null;
  }

  // 设置缓存
  private setCache<T>(key: string, data: T, customExpiry?: number): void {
    this.cache.set(key, {
      data,
      timestamp: Date.now(),
      expiry: customExpiry || this.CACHE_DURATION
    });
  }

  // 获取股票实时报价
  async getStockQuote(symbol: string): Promise<StockQuote> {
    const cacheKey = `quote_${symbol}`;
    const cached = this.isCacheValid<StockQuote>(cacheKey);
    if (cached) {
      return cached;
    }

    try {
      // 使用Yahoo Finance Chart API获取基本数据
      const chartResponse = await axios.get(`${this.BASE_URL}/${symbol}`, {
        timeout: 10000,
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
        }
      });

      const chartData = chartResponse.data.chart.result[0];
      const meta = chartData.meta;
      const currentPrice = meta.regularMarketPrice;
      const previousClose = meta.previousClose;

      // 尝试获取更详细的信息
      let detailedInfo: any = {};
      try {
        const quoteResponse = await axios.get(`${this.QUOTE_URL}/${symbol}`, {
          params: {
            modules: 'summaryDetail,defaultKeyStatistics,financialData'
          },
          timeout: 5000,
          headers: {
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
          }
        });
        
        const result = quoteResponse.data.quoteSummary.result[0];
        detailedInfo = {
          marketCap: result.summaryDetail?.marketCap?.raw,
          pe: result.summaryDetail?.trailingPE?.raw,
          eps: result.defaultKeyStatistics?.trailingEps?.raw,
          high52Week: result.summaryDetail?.fiftyTwoWeekHigh?.raw,
          low52Week: result.summaryDetail?.fiftyTwoWeekLow?.raw,
          dividendYield: result.summaryDetail?.dividendYield?.raw
        };
      } catch (error) {
        console.warn('Failed to fetch detailed quote info:', error);
      }

      const stockQuote: StockQuote = {
        symbol: symbol.toUpperCase(),
        name: meta.longName || meta.shortName || symbol,
        price: currentPrice,
        change: currentPrice - previousClose,
        changePercent: ((currentPrice - previousClose) / previousClose) * 100,
        volume: meta.regularMarketVolume || 0,
        ...detailedInfo
      };

      this.setCache(cacheKey, stockQuote);
      return stockQuote;

    } catch (error) {
      console.error('Yahoo Finance API error:', error);
      throw new Error(`Failed to fetch quote for ${symbol}: ${error}`);
    }
  }

  // 获取多个股票报价
  async getMultipleQuotes(symbols: string[]): Promise<StockQuote[]> {
    const promises = symbols.map(symbol => 
      this.getStockQuote(symbol).catch(error => {
        console.error(`Failed to fetch ${symbol}:`, error);
        return null;
      })
    );

    const results = await Promise.all(promises);
    return results.filter((quote): quote is StockQuote => quote !== null);
  }

  // 获取历史数据
  async getHistoricalData(
    symbol: string, 
    period: '1d' | '5d' | '1mo' | '3mo' | '6mo' | '1y' | '2y' | '5y' | '10y' | 'ytd' | 'max' = '1y'
  ): Promise<HistoricalData[]> {
    const cacheKey = `history_${symbol}_${period}`;
    const cached = this.isCacheValid<HistoricalData[]>(cacheKey);
    if (cached) {
      return cached;
    }

    try {
      const response = await axios.get(`${this.BASE_URL}/${symbol}`, {
        params: {
          range: period,
          interval: period === '1d' ? '5m' : '1d'
        },
        timeout: 10000,
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
        }
      });

      const result = response.data.chart.result[0];
      const timestamps = result.timestamp;
      const quotes = result.indicators.quote[0];

      const historicalData: HistoricalData[] = timestamps.map((timestamp: number, index: number) => ({
        date: new Date(timestamp * 1000).toISOString().split('T')[0],
        open: quotes.open[index] || 0,
        high: quotes.high[index] || 0,
        low: quotes.low[index] || 0,
        close: quotes.close[index] || 0,
        volume: quotes.volume[index] || 0
      })).filter((item: HistoricalData) => item.close > 0);

      // 历史数据缓存时间更长
      this.setCache(cacheKey, historicalData, 30 * 60 * 1000); // 30分钟
      return historicalData;

    } catch (error) {
      console.error('Failed to fetch historical data:', error);
      throw new Error(`Failed to fetch historical data for ${symbol}: ${error}`);
    }
  }

  // 获取市场指数
  async getMarketIndices(): Promise<MarketIndex[]> {
    const cacheKey = 'market_indices';
    const cached = this.isCacheValid<MarketIndex[]>(cacheKey);
    if (cached) {
      return cached;
    }

    const indices = [
      { symbol: '^GSPC', name: 'S&P 500' },
      { symbol: '^DJI', name: 'Dow Jones' },
      { symbol: '^IXIC', name: 'NASDAQ' },
      { symbol: '^RUT', name: 'Russell 2000' }
    ];

    try {
      const promises = indices.map(async (index) => {
        try {
          const response = await axios.get(`${this.BASE_URL}/${index.symbol}`, {
            timeout: 5000,
            headers: {
              'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
            }
          });

          const meta = response.data.chart.result[0].meta;
          const currentPrice = meta.regularMarketPrice;
          const previousClose = meta.previousClose;

          return {
            symbol: index.symbol,
            name: index.name,
            value: currentPrice,
            change: currentPrice - previousClose,
            changePercent: ((currentPrice - previousClose) / previousClose) * 100
          };
        } catch (error) {
          console.error(`Failed to fetch ${index.symbol}:`, error);
          return null;
        }
      });

      const results = await Promise.all(promises);
      const validIndices = results.filter((index): index is MarketIndex => index !== null);

      this.setCache(cacheKey, validIndices);
      return validIndices;

    } catch (error) {
      console.error('Failed to fetch market indices:', error);
      throw new Error(`Failed to fetch market indices: ${error}`);
    }
  }

  // 搜索股票
  async searchStocks(query: string): Promise<Array<{symbol: string, name: string}>> {
    if (!query || query.length < 2) {
      return [];
    }

    const cacheKey = `search_${query.toLowerCase()}`;
    const cached = this.isCacheValid<Array<{symbol: string, name: string}>>(cacheKey);
    if (cached) {
      return cached;
    }

    try {
      const response = await axios.get('https://query2.finance.yahoo.com/v1/finance/search', {
        params: {
          q: query,
          quotesCount: 10,
          newsCount: 0
        },
        timeout: 5000,
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
        }
      });

      const results = response.data.quotes
        .filter((item: any) => item.quoteType === 'EQUITY')
        .map((item: any) => ({
          symbol: item.symbol,
          name: item.longname || item.shortname || item.symbol
        }));

      this.setCache(cacheKey, results, 60 * 60 * 1000); // 1小时缓存
      return results;

    } catch (error) {
      console.error('Stock search failed:', error);
      return [];
    }
  }

  // 清除缓存
  clearCache(): void {
    this.cache.clear();
  }

  // 清除过期缓存
  clearExpiredCache(): void {
    const now = Date.now();
    for (const [key, item] of this.cache.entries()) {
      if (now >= item.timestamp + item.expiry) {
        this.cache.delete(key);
      }
    }
  }
}

// 导出单例实例
export const yahooFinanceAPI = new YahooFinanceAPI();

// 定期清理过期缓存
setInterval(() => {
  yahooFinanceAPI.clearExpiredCache();
}, 10 * 60 * 1000); // 每10分钟清理一次