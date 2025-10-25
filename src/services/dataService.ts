import { chinaStockAPI, type StockQuote, type HistoricalData, type MarketIndex, type Fund, type BondQuote } from './chinaStockApi';
import { generatePortfolioRecommendation, type PortfolioRecommendation, type Stock, type Bond } from './mockData';
import { toast } from 'sonner';

// 数据源类型
export type DataSource = 'api' | 'mock' | 'auto';

// 动态推荐算法相关类型
interface StockScore {
  symbol: string;
  name: string;
  score: number;
  price: number;
  change: number;
  changePercent: number;
  volume: number;
  marketCap: number;
  pe: number;
  reason: string;
}

interface DynamicRecommendationConfig {
  stockPool: string[];
  riskWeights: {
    conservative: { momentum: 0.2, volume: 0.3, pe: 0.5 };
    moderate: { momentum: 0.4, volume: 0.3, pe: 0.3 };
    aggressive: { momentum: 0.6, volume: 0.3, pe: 0.1 };
    speculative: { momentum: 0.8, volume: 0.2, pe: 0.0 };
  };
}

// 配置接口
interface DataServiceConfig {
  dataSource: DataSource;
  enableCache: boolean;
  fallbackToMock: boolean;
}

// 默认配置
const DEFAULT_CONFIG: DataServiceConfig = {
  dataSource: 'auto', // 自动选择：优先API，失败时使用模拟数据
  enableCache: true,
  fallbackToMock: true
};

class DataService {
  private config: DataServiceConfig = { ...DEFAULT_CONFIG };
  private isApiAvailable: boolean | null = null;
  private lastApiCheck: number = 0;
  private readonly API_CHECK_INTERVAL = 5 * 60 * 1000; // 5分钟检查一次API可用性
  
  // 缓存相关
  private cache: Map<string, { data: any; timestamp: number; ttl: number }> = new Map();
  private readonly DEFAULT_CACHE_TTL = 30 * 1000; // 30秒默认缓存时间
  private readonly QUOTE_CACHE_TTL = 10 * 1000; // 股票报价缓存10秒
  private readonly HISTORICAL_CACHE_TTL = 5 * 60 * 1000; // 历史数据缓存5分钟
  private readonly INDICES_CACHE_TTL = 30 * 1000; // 市场指数缓存30秒
  
  // 错误重试相关
  private readonly MAX_RETRIES = 3;
  private readonly RETRY_DELAY = 1000; // 1秒

  // 动态推荐算法配置
  private readonly dynamicConfig: DynamicRecommendationConfig = {
    stockPool: [
      '600519', '000858', '600036', '000001', '000002', 
      '002415', '300059', '600000', '000166', '002594'
    ],
    riskWeights: {
      conservative: { momentum: 0.2, volume: 0.3, pe: 0.5 },
      moderate: { momentum: 0.4, volume: 0.3, pe: 0.3 },
      aggressive: { momentum: 0.6, volume: 0.3, pe: 0.1 },
      speculative: { momentum: 0.8, volume: 0.2, pe: 0.0 }
    }
  };

  // 设置配置
  setConfig(newConfig: Partial<DataServiceConfig>): void {
    this.config = { ...this.config, ...newConfig };
    console.log('Data service config updated:', this.config);
    
    // 如果禁用缓存，清空现有缓存
    if (!newConfig.enableCache) {
      this.clearCache();
    }
  }
  
  // 缓存管理方法
  private getCacheKey(method: string, ...params: any[]): string {
    return `${method}:${JSON.stringify(params)}`;
  }
  
  private getFromCache<T>(key: string): T | null {
    if (!this.config.enableCache) return null;
    
    const cached = this.cache.get(key);
    if (!cached) return null;
    
    const now = Date.now();
    if (now - cached.timestamp > cached.ttl) {
      this.cache.delete(key);
      return null;
    }
    
    return cached.data as T;
  }
  
  private setCache<T>(key: string, data: T, ttl: number = this.DEFAULT_CACHE_TTL): void {
    if (!this.config.enableCache) return;
    
    this.cache.set(key, {
      data,
      timestamp: Date.now(),
      ttl
    });
  }
  
  private clearCache(): void {
    this.cache.clear();
    console.log('Cache cleared');
  }
  
  // 错误重试机制
  private async retryWithBackoff<T>(
    operation: () => Promise<T>,
    retries: number = this.MAX_RETRIES,
    delay: number = this.RETRY_DELAY
  ): Promise<T> {
    try {
      return await operation();
    } catch (error) {
      if (retries <= 0) {
        throw error;
      }
      
      console.warn(`Operation failed, retrying in ${delay}ms... (${retries} retries left)`);
      await new Promise(resolve => setTimeout(resolve, delay));
      
      return this.retryWithBackoff(operation, retries - 1, delay * 2);
    }
  }

  // 获取当前配置
  getConfig(): DataServiceConfig {
    return { ...this.config };
  }

  // 检查API是否可用
  private async checkApiAvailability(): Promise<boolean> {
    const now = Date.now();
    
    // 如果最近检查过且结果有效，直接返回缓存结果
    if (this.isApiAvailable !== null && (now - this.lastApiCheck) < this.API_CHECK_INTERVAL) {
      return this.isApiAvailable;
    }

    try {
      // 尝试获取一个简单的股票报价来测试API
      await chinaStockAPI.getStockQuote('000001.SZ');
      this.isApiAvailable = true;
      this.lastApiCheck = now;
      console.log('✅ 中国股票API连接成功');
      return true;
    } catch (error) {
      console.warn('⚠️ 中国股票API不可用，将使用模拟数据:', error);
      this.isApiAvailable = false;
      this.lastApiCheck = now;
      return false;
    }
  }

  // 决定使用哪个数据源
  private async determineDataSource(): Promise<'api' | 'mock'> {
    switch (this.config.dataSource) {
      case 'api':
        return 'api';
      case 'mock':
        return 'mock';
      case 'auto':
      default:
        const isApiAvailable = await this.checkApiAvailability();
        return isApiAvailable ? 'api' : 'mock';
    }
  }

  // 获取股票报价
  async getStockQuote(symbol: string): Promise<StockQuote> {
    const cacheKey = this.getCacheKey('getStockQuote', symbol);
    
    // 尝试从缓存获取
    const cached = this.getFromCache<StockQuote>(cacheKey);
    if (cached) {
      return cached;
    }

    const dataSource = await this.determineDataSource();

    if (dataSource === 'api') {
      try {
        const quote = await this.retryWithBackoff(async () => {
          return await chinaStockAPI.getStockQuote(symbol);
        });
        
        // 缓存结果
        this.setCache(cacheKey, quote, this.QUOTE_CACHE_TTL);
        return quote;
      } catch (error) {
        console.error('Failed to fetch from API after retries:', error);
        
        if (this.config.fallbackToMock) {
          console.log('🔄 API失败，切换到模拟数据');
          toast.warning('API连接失败，正在使用模拟数据');
          const mockQuote = this.getMockStockQuote(symbol);
          this.setCache(cacheKey, mockQuote, this.QUOTE_CACHE_TTL);
          return mockQuote;
        }
        
        throw error;
      }
    } else {
      const mockQuote = this.getMockStockQuote(symbol);
      this.setCache(cacheKey, mockQuote, this.QUOTE_CACHE_TTL);
      return mockQuote;
    }
  }

  // 获取多个股票报价
  async getMultipleQuotes(symbols: string[]): Promise<StockQuote[]> {
    console.log('🔍 [DataService] getMultipleQuotes called with symbols:', symbols);
    
    const cacheKey = this.getCacheKey('getMultipleQuotes', symbols);
    
    // 尝试从缓存获取
    const cached = this.getFromCache<StockQuote[]>(cacheKey);
    if (cached) {
      console.log('📦 [DataService] Returning cached data for multiple quotes');
      return cached;
    }

    const dataSource = await this.determineDataSource();
    console.log('📊 [DataService] Data source determined:', dataSource);

    if (dataSource === 'api') {
      try {
        console.log('🌐 [DataService] Attempting to fetch multiple quotes from API...');
        
        const quotes = await this.retryWithBackoff(async () => {
          // 使用 chinaStockAPI 的 getMultipleQuotes 方法，而不是单独调用每个股票
          return await chinaStockAPI.getMultipleQuotes(symbols);
        });
        
        console.log('✅ [DataService] Successfully fetched multiple quotes from API:', quotes.length, 'quotes');
        console.log('📈 [DataService] Sample quote data:', quotes[0]);
        
        // 缓存结果
        this.setCache(cacheKey, quotes, this.QUOTE_CACHE_TTL);
        return quotes;
      } catch (error) {
        console.error('❌ [DataService] Failed to fetch multiple quotes from API after retries:', error);
        
        if (this.config.fallbackToMock) {
          console.warn('⚠️ [DataService] 股票API调用失败，正在使用模拟数据');
          toast.warning('股票API调用失败，正在使用模拟数据');
          const mockQuotes = symbols.map(symbol => this.getMockStockQuote(symbol));
          this.setCache(cacheKey, mockQuotes, this.QUOTE_CACHE_TTL);
          return mockQuotes;
        }
        
        throw error;
      }
    } else {
      console.log('🎭 [DataService] Using mock data for multiple quotes');
      const mockQuotes = symbols.map(symbol => this.getMockStockQuote(symbol));
      this.setCache(cacheKey, mockQuotes, this.QUOTE_CACHE_TTL);
      return mockQuotes;
    }
  }

  // 获取历史数据
  async getHistoricalData(symbol: string, period: string = '1y'): Promise<HistoricalData[]> {
    const cacheKey = this.getCacheKey('getHistoricalData', symbol, period);
    
    // 尝试从缓存获取
    const cached = this.getFromCache<HistoricalData[]>(cacheKey);
    if (cached) {
      return cached;
    }

    const dataSource = await this.determineDataSource();

    if (dataSource === 'api') {
      try {
        const data = await this.retryWithBackoff(async () => {
          return await chinaStockAPI.getHistoricalData(symbol, period);
        });
        
        // 缓存结果
        this.setCache(cacheKey, data, this.HISTORICAL_CACHE_TTL);
        return data;
      } catch (error) {
        console.error('Failed to fetch historical data from API after retries:', error);
        
        if (this.config.fallbackToMock) {
          console.log('Falling back to mock data for historical data');
          const mockData = this.getMockHistoricalData(symbol);
          this.setCache(cacheKey, mockData, this.HISTORICAL_CACHE_TTL);
          return mockData;
        }
        
        throw error;
      }
    } else {
      const mockData = this.getMockHistoricalData(symbol);
      this.setCache(cacheKey, mockData, this.HISTORICAL_CACHE_TTL);
      return mockData;
    }
  }

  // 获取市场指数
  async getMarketIndices(): Promise<MarketIndex[]> {
    const cacheKey = this.getCacheKey('getMarketIndices');
    
    // 尝试从缓存获取
    const cached = this.getFromCache<MarketIndex[]>(cacheKey);
    if (cached) {
      return cached;
    }

    const dataSource = await this.determineDataSource();

    if (dataSource === 'api') {
      try {
        const indices = await this.retryWithBackoff(async () => {
          return await chinaStockAPI.getMarketIndices();
        });
        
        // 缓存结果
        this.setCache(cacheKey, indices, this.INDICES_CACHE_TTL);
        return indices;
      } catch (error) {
        console.error('Failed to fetch market indices from API after retries:', error);
        
        if (this.config.fallbackToMock) {
          console.log('Falling back to mock data for market indices');
          const mockIndices = this.getMockMarketIndices();
          this.setCache(cacheKey, mockIndices, this.INDICES_CACHE_TTL);
          return mockIndices;
        }
        
        throw error;
      }
    } else {
      const mockIndices = this.getMockMarketIndices();
      this.setCache(cacheKey, mockIndices, this.INDICES_CACHE_TTL);
      return mockIndices;
    }
  }

  // 获取基金数据
  async getFunds(): Promise<Fund[]> {
    const cacheKey = this.getCacheKey('getFunds');
    
    // 尝试从缓存获取
    const cached = this.getFromCache<Fund[]>(cacheKey);
    if (cached) {
      console.log('📋 [DataService] Returning cached fund data');
      return cached;
    }

    console.log('🔍 [DataService] getFunds called');
    const dataSource = await this.determineDataSource();

    if (dataSource === 'api') {
      try {
        const funds = await this.retryWithBackoff(async () => {
          return await chinaStockAPI.getFunds();
        });
        
        console.log('✅ [DataService] Successfully fetched funds from API:', funds.length);
        // 缓存结果
        this.setCache(cacheKey, funds, this.DEFAULT_CACHE_TTL);
        return funds;
      } catch (error) {
        console.error('❌ [DataService] Failed to fetch funds from API after retries:', error);
        
        if (this.config.fallbackToMock) {
          console.log('⚠️ [DataService] Falling back to mock fund data');
          const mockFunds = this.getMockFunds();
          this.setCache(cacheKey, mockFunds, this.DEFAULT_CACHE_TTL);
          return mockFunds;
        }
        
        throw error;
      }
    } else {
      console.log('📊 [DataService] Using mock fund data');
      const mockFunds = this.getMockFunds();
      this.setCache(cacheKey, mockFunds, this.DEFAULT_CACHE_TTL);
      return mockFunds;
    }
  }

  // 搜索股票
  async searchStocks(query: string): Promise<Array<{symbol: string, name: string}>> {
    const cacheKey = this.getCacheKey('searchStocks', query);
    
    // 尝试从缓存获取
    const cached = this.getFromCache<Array<{symbol: string, name: string}>>(cacheKey);
    if (cached) {
      return cached;
    }

    const dataSource = await this.determineDataSource();

    if (dataSource === 'api') {
      try {
        const results = await this.retryWithBackoff(async () => {
          return await chinaStockAPI.searchStocks(query);
        });
        
        // 缓存结果
        this.setCache(cacheKey, results, this.DEFAULT_CACHE_TTL);
        return results;
      } catch (error) {
        console.error('Failed to search stocks from API after retries:', error);
        
        if (this.config.fallbackToMock) {
          console.log('Falling back to mock data for stock search');
          const mockResults = this.getMockSearchResults(query);
          this.setCache(cacheKey, mockResults, this.DEFAULT_CACHE_TTL);
          return mockResults;
        }
        
        throw error;
      }
    } else {
      const mockResults = this.getMockSearchResults(query);
      this.setCache(cacheKey, mockResults, this.DEFAULT_CACHE_TTL);
      return mockResults;
    }
  }

  // 生成投资组合推荐（使用动态推荐算法）
  async generatePortfolioRecommendation(
    riskLevel: string,
    maxLoss: number,
    expectedReturn: number
  ): Promise<PortfolioRecommendation> {
    try {
      console.log('🔍 [DataService] 开始生成投资组合推荐，风险等级:', riskLevel);
      
      // 首先生成基础推荐（用于获取资产配置比例）
      const baseRecommendation = generatePortfolioRecommendation(riskLevel as any, maxLoss, expectedReturn);
      
      // 使用动态算法生成股票推荐
      const dynamicStockRecommendations = await this.generateDynamicStockRecommendations(
        riskLevel,
        riskLevel === 'speculative' ? 5 : (riskLevel === 'aggressive' ? 4 : 3)
      );
      
      if (dynamicStockRecommendations.length > 0) {
        console.log('✅ [DataService] 使用动态推荐算法生成股票推荐');
        
        // 将动态推荐转换为标准格式
        const stockRecommendations = dynamicStockRecommendations.map(rec => ({
          symbol: rec.symbol,
          name: rec.name,
          type: 'stock' as const,
          weight: 0, // 稍后分配权重
          reason: rec.reason,
          expectedReturn: Math.max(0.05, rec.changePercent / 100 + 0.08), // 基于涨跌幅估算预期收益
          riskLevel: riskLevel === 'conservative' ? 2 : 
                    riskLevel === 'moderate' ? 3 : 
                    riskLevel === 'aggressive' ? 4 : 5
        }));
        
        // 分配权重
        const totalStockWeight = baseRecommendation.allocation.stocks / 100;
        const weightPerStock = totalStockWeight / stockRecommendations.length;
        
        stockRecommendations.forEach(stock => {
          stock.weight = parseFloat(weightPerStock.toFixed(2));
        });
        
        // 获取基础推荐中的基金推荐
        const fundRecommendations = baseRecommendation.recommendations.filter(rec => rec.type === 'fund');
        
        // 获取基础推荐中的债券推荐
        const bondRecommendations = baseRecommendation.recommendations.filter(rec => rec.type === 'bond');
        
        // 添加调试信息
        console.log('🔍 [DataService] 基础推荐中的债券数量:', bondRecommendations.length);
        console.log('🔍 [DataService] 债券推荐详情:', bondRecommendations);
        
        // 合并股票、基金和债券推荐
        const allRecommendations = [...stockRecommendations, ...fundRecommendations, ...bondRecommendations];
        
        console.log('🔍 [DataService] 最终推荐数量:', allRecommendations.length);
        console.log('🔍 [DataService] 最终推荐类型分布:', {
          stocks: allRecommendations.filter(r => r.type === 'stock').length,
          funds: allRecommendations.filter(r => r.type === 'fund').length,
          bonds: allRecommendations.filter(r => r.type === 'bond').length
        });
        
        // 计算新的预期收益和风险评分
        const newExpectedReturn = parseFloat(
          (allRecommendations.reduce((sum, rec) => sum + rec.expectedReturn * rec.weight, 0) / 
           allRecommendations.reduce((sum, rec) => sum + rec.weight, 0)).toFixed(3)
        );
        
        const newRiskScore = parseFloat(
          (allRecommendations.reduce((sum, rec) => sum + rec.riskLevel * rec.weight, 0) / 
           allRecommendations.reduce((sum, rec) => sum + rec.weight, 0)).toFixed(1)
        );
        
        // 计算新的夏普比率
        const newSharpeRatio = parseFloat((newExpectedReturn / newRiskScore).toFixed(2));
        
        // 根据风险等级设置最大回撤
        const maxDrawdownMap: Record<string, number> = {
          conservative: 0.065,
          moderate: 0.10,
          aggressive: 0.15,
          speculative: 0.22
        };
        const newMaxDrawdown = maxDrawdownMap[riskLevel] || maxDrawdownMap.moderate;
        
        // 返回动态生成的投资组合
        return {
          allocation: baseRecommendation.allocation,
          recommendations: allRecommendations,
          expectedReturn: newExpectedReturn,
          riskScore: newRiskScore,
          sharpeRatio: newSharpeRatio,
          maxDrawdown: newMaxDrawdown
        };
      }
      
      // 如果动态推荐失败，尝试使用实时数据增强基础推荐
      const dataSource = this.getDataSourceStatus().current;
      if (dataSource === 'api') {
        try {
          const stockRecommendations = baseRecommendation.recommendations.filter(rec => rec.type === 'stock');
          const symbols = stockRecommendations.map(stock => stock.symbol);
          const realQuotes = await this.getMultipleQuotes(symbols);
          
          // 用真实数据更新股票信息
          const updatedRecommendations = baseRecommendation.recommendations.map(rec => {
            if (rec.type === 'stock') {
              const realQuote = realQuotes.find(q => q.symbol === rec.symbol);
              if (realQuote) {
                return {
                  ...rec,
                  expectedReturn: Math.max(0.05, realQuote.changePercent / 100 + 0.08)
                };
              }
            }
            return rec;
          });
          
          return {
            ...baseRecommendation,
            recommendations: updatedRecommendations
          };
        } catch (error) {
          console.warn('⚠️ [DataService] 实时数据增强失败，使用基础推荐:', error);
        }
      }
      
      // 返回基础推荐
      console.log('📊 [DataService] 使用基础推荐算法');
      return baseRecommendation;
    } catch (error) {
      console.error('❌ [DataService] 生成投资组合推荐失败:', error);
      // 返回默认的保守推荐
      return generatePortfolioRecommendation('conservative', maxLoss, expectedReturn);
    }
  }

  // 获取数据源状态
  getDataSourceStatus(): { current: DataSource; apiAvailable: boolean | null; lastCheck: Date | null } {
    return {
      current: this.config.dataSource,
      apiAvailable: this.isApiAvailable,
      lastCheck: this.lastApiCheck ? new Date(this.lastApiCheck) : null
    };
  }

  // 刷新API状态
  async refreshApiStatus(): Promise<void> {
    this.isApiAvailable = null;
    this.lastApiCheck = 0;
    await this.checkApiAvailability();
  }

  // 模拟数据方法
  private getMockStockQuote(symbol: string): StockQuote {
    const mockStocks = [
      { symbol: '000001.SZ', name: '平安银行' },
      { symbol: '000002.SZ', name: '万科A' },
      { symbol: '600000.SH', name: '浦发银行' },
      { symbol: '600036.SH', name: '招商银行' },
      { symbol: '600519.SH', name: '贵州茅台' },
      { symbol: '000858.SZ', name: '五粮液' },
      { symbol: '002415.SZ', name: '海康威视' },
      { symbol: '300059.SZ', name: '东方财富' }
    ];
    
    const stock = mockStocks.find(s => s.symbol === symbol) || mockStocks[0];
    const basePrice = 10 + Math.random() * 200;
    const change = (Math.random() - 0.5) * 10;
    const previousClose = basePrice - change;
    
    return {
      symbol: stock.symbol,
      name: stock.name,
      price: basePrice,
      change: change,
      changePercent: (change / previousClose) * 100,
      volume: Math.floor(Math.random() * 10000000) + 1000000,
      marketCap: basePrice * (Math.random() * 1000000000 + 100000000),
      high: basePrice * (1 + Math.random() * 0.05),
      low: basePrice * (1 - Math.random() * 0.05),
      open: previousClose * (1 + (Math.random() - 0.5) * 0.02),
      previousClose: previousClose
    };
  }
  private getMockHistoricalData(symbol: string): HistoricalData[] {
    // 生成模拟历史数据
    const data: HistoricalData[] = [];
    const basePrice = 100 + Math.random() * 200;
    const days = 365;

    for (let i = days; i >= 0; i--) {
      const date = new Date();
      date.setDate(date.getDate() - i);
      
      const variation = (Math.random() - 0.5) * 0.1;
      const price = basePrice * (1 + variation);
      
      data.push({
        date: date.toISOString().split('T')[0],
        open: price * (1 + (Math.random() - 0.5) * 0.02),
        high: price * (1 + Math.random() * 0.03),
        low: price * (1 - Math.random() * 0.03),
        close: price,
        volume: Math.floor(Math.random() * 10000000)
      });
    }

    return data;
  }

  private getMockMarketIndices(): MarketIndex[] {
    return [
      {
        name: '上证指数',
        value: 3000 + Math.random() * 500,
        change: (Math.random() - 0.5) * 50,
        changePercent: (Math.random() - 0.5) * 2
      },
      {
        name: '深证成指',
        value: 11000 + Math.random() * 2000,
        change: (Math.random() - 0.5) * 200,
        changePercent: (Math.random() - 0.5) * 2
      },
      {
        name: '创业板指',
        value: 2200 + Math.random() * 300,
        change: (Math.random() - 0.5) * 50,
        changePercent: (Math.random() - 0.5) * 3
      },
      {
        name: '科创50',
        value: 900 + Math.random() * 200,
        change: (Math.random() - 0.5) * 30,
        changePercent: (Math.random() - 0.5) * 2.5
      }
    ];
  }

  private getMockSearchResults(query: string): Array<{symbol: string, name: string}> {
    const mockStocks = [
      { symbol: '000001.SZ', name: '平安银行' },
      { symbol: '000002.SZ', name: '万科A' },
      { symbol: '600000.SH', name: '浦发银行' },
      { symbol: '600036.SH', name: '招商银行' },
      { symbol: '600519.SH', name: '贵州茅台' },
      { symbol: '000858.SZ', name: '五粮液' },
      { symbol: '002415.SZ', name: '海康威视' },
      { symbol: '300059.SZ', name: '东方财富' }
    ];

    return mockStocks.filter(stock => 
      stock.symbol.toLowerCase().includes(query.toLowerCase()) ||
      stock.name.toLowerCase().includes(query.toLowerCase())
    ).slice(0, 5);
  }

  private getMockFunds(): Fund[] {
    return [
      {
        code: '000001',
        name: '华夏成长混合',
        nav: 1.234 + Math.random() * 0.5,
        change: (Math.random() - 0.5) * 0.1,
        changePercent: (Math.random() - 0.5) * 3,
        type: '混合型',
        manager: '张三'
      },
      {
        code: '110022',
        name: '易方达消费行业股票',
        nav: 2.567 + Math.random() * 0.5,
        change: (Math.random() - 0.5) * 0.1,
        changePercent: (Math.random() - 0.5) * 3,
        type: '股票型',
        manager: '李四'
      },
      {
        code: '161725',
        name: '招商中证白酒指数',
        nav: 1.890 + Math.random() * 0.5,
        change: (Math.random() - 0.5) * 0.1,
        changePercent: (Math.random() - 0.5) * 3,
        type: '指数型',
        manager: '王五'
      },
      {
        code: '000478',
        name: '建信中证红利潜力指数',
        nav: 1.456 + Math.random() * 0.5,
        change: (Math.random() - 0.5) * 0.1,
        changePercent: (Math.random() - 0.5) * 3,
        type: '指数型',
        manager: '赵六'
      },
      {
        code: '110011',
        name: '易方达中小盘混合',
        nav: 3.123 + Math.random() * 0.5,
        change: (Math.random() - 0.5) * 0.1,
        changePercent: (Math.random() - 0.5) * 3,
        type: '混合型',
        manager: '孙七'
      },
      {
        code: '519674',
        name: '银河创新成长混合',
        nav: 2.234 + Math.random() * 0.5,
        change: (Math.random() - 0.5) * 0.1,
        changePercent: (Math.random() - 0.5) * 3,
        type: '混合型',
        manager: '周八'
      },
      {
        code: '000083',
        name: '汇添富消费行业混合',
        nav: 1.789 + Math.random() * 0.5,
        change: (Math.random() - 0.5) * 0.1,
        changePercent: (Math.random() - 0.5) * 3,
        type: '混合型',
        manager: '吴九'
      },
      {
        code: '001102',
        name: '前海开源国家比较优势混合',
        nav: 1.567 + Math.random() * 0.5,
        change: (Math.random() - 0.5) * 0.1,
        changePercent: (Math.random() - 0.5) * 3,
        type: '混合型',
        manager: '郑十'
      }
    ];
  }

  // 获取债券数据
  async getBonds(): Promise<BondQuote[]> {
    const cacheKey = this.getCacheKey('getBonds');
    
    // 尝试从缓存获取
    const cached = this.getFromCache<BondQuote[]>(cacheKey);
    if (cached) {
      return cached;
    }
  
    const dataSource = await this.determineDataSource();
  
    if (dataSource === 'api') {
      try {
        const bonds = await this.retryWithBackoff(async () => {
          return await chinaStockAPI.getBonds();
        });
        
        // 缓存结果
        this.setCache(cacheKey, bonds, this.QUOTE_CACHE_TTL);
        return bonds;
      } catch (error) {
        console.error('API获取债券数据失败:', error);
        
        if (this.config.fallbackToMock) {
          console.log('回退到模拟债券数据');
          return this.getMockBonds();
        }
        
        throw error;
      }
    } else {
      return this.getMockBonds();
    }
  }

  // 获取单个债券报价
  async getBondQuote(symbol: string): Promise<BondQuote> {
    const cacheKey = this.getCacheKey('getBondQuote', symbol);
    
    // 尝试从缓存获取
    const cached = this.getFromCache<BondQuote>(cacheKey);
    if (cached) {
      return cached;
    }
  
    const dataSource = await this.determineDataSource();
  
    if (dataSource === 'api') {
      try {
        const bond = await this.retryWithBackoff(async () => {
          return await chinaStockAPI.getBondQuote(symbol);
        });
        
        // 缓存结果
        this.setCache(cacheKey, bond, this.QUOTE_CACHE_TTL);
        return bond;
      } catch (error) {
        console.error(`API获取债券${symbol}数据失败:`, error);
        
        if (this.config.fallbackToMock) {
          console.log(`回退到模拟债券${symbol}数据`);
          return this.getMockBondData(symbol);
        }
        
        throw error;
      }
    } else {
      return this.getMockBondData(symbol);
    }
  }

  // 生成模拟债券数据
  private getMockBonds(): BondQuote[] {
    return [
      {
        symbol: '019666',
        name: '23国债01',
        price: 100.25 + (Math.random() - 0.5) * 0.5,
        yield: 2.85 + (Math.random() - 0.5) * 0.2,
        change: (Math.random() - 0.5) * 0.3,
        changePercent: (Math.random() - 0.5) * 0.3,
        volume: Math.floor(1250000 * (0.8 + Math.random() * 0.4)),
        duration: 8.5,
        rating: 'AAA',
        type: 'government',
        issuer: '中华人民共和国财政部',
        maturity: '2033-03-15'
      },
      {
        symbol: '019667',
        name: '23国债05',
        price: 99.85 + (Math.random() - 0.5) * 0.5,
        yield: 3.12 + (Math.random() - 0.5) * 0.2,
        change: (Math.random() - 0.5) * 0.3,
        changePercent: (Math.random() - 0.5) * 0.3,
        volume: Math.floor(980000 * (0.8 + Math.random() * 0.4)),
        duration: 5.2,
        rating: 'AAA',
        type: 'government',
        issuer: '中华人民共和国财政部',
        maturity: '2028-06-20'
      },
      {
        symbol: '113050',
        name: '南银转债',
        price: 102.15 + (Math.random() - 0.5) * 1.0,
        yield: 2.15 + (Math.random() - 0.5) * 0.3,
        change: (Math.random() - 0.5) * 1.5,
        changePercent: (Math.random() - 0.5) * 1.5,
        volume: Math.floor(450000 * (0.8 + Math.random() * 0.4)),
        duration: 3.8,
        rating: 'AA+',
        type: 'convertible',
        issuer: '南京银行股份有限公司',
        maturity: '2027-12-08'
      },
      {
        symbol: '112001',
        name: '招银转债',
        price: 98.75 + (Math.random() - 0.5) * 1.0,
        yield: 1.85 + (Math.random() - 0.5) * 0.3,
        change: (Math.random() - 0.5) * 1.5,
        changePercent: (Math.random() - 0.5) * 1.5,
        volume: Math.floor(680000 * (0.8 + Math.random() * 0.4)),
        duration: 4.2,
        rating: 'AAA',
        type: 'convertible',
        issuer: '招商银行股份有限公司',
        maturity: '2028-03-25'
      },
      {
        symbol: '147852',
        name: '22腾讯01',
        price: 101.35 + (Math.random() - 0.5) * 0.8,
        yield: 3.45 + (Math.random() - 0.5) * 0.3,
        change: (Math.random() - 0.5) * 0.8,
        changePercent: (Math.random() - 0.5) * 0.8,
        volume: Math.floor(320000 * (0.8 + Math.random() * 0.4)),
        duration: 2.5,
        rating: 'AA+',
        type: 'corporate',
        issuer: '腾讯控股有限公司',
        maturity: '2025-08-15'
      },
      {
        symbol: '2023001',
        name: '23北京债01',
        price: 100.05 + (Math.random() - 0.5) * 0.3,
        yield: 3.05 + (Math.random() - 0.5) * 0.2,
        change: (Math.random() - 0.5) * 0.2,
        changePercent: (Math.random() - 0.5) * 0.2,
        volume: Math.floor(750000 * (0.8 + Math.random() * 0.4)),
        duration: 7.0,
        rating: 'AAA',
        type: 'local',
        issuer: '北京市人民政府',
        maturity: '2030-04-10'
      }
    ];
  }

  // 生成单个模拟债券数据
  private getMockBondData(symbol: string): BondQuote {
    const bondTypes: Array<'government' | 'corporate' | 'convertible' | 'local'> = 
      ['government', 'corporate', 'convertible', 'local'];
    const randomType = bondTypes[Math.floor(Math.random() * bondTypes.length)];
    
    const basePrice = 98 + Math.random() * 4; // 98-102之间
    const baseYield = 2 + Math.random() * 3; // 2%-5%之间
    const changePercent = (Math.random() - 0.5) * 2; // -1%到+1%之间
    
    return {
      symbol: symbol,
      name: `债券${symbol}`,
      price: basePrice,
      yield: baseYield,
      change: basePrice * (changePercent / 100),
      changePercent: changePercent,
      volume: Math.floor(Math.random() * 1000000) + 100000,
      duration: 2 + Math.random() * 8, // 2-10年
      rating: Math.random() > 0.5 ? 'AAA' : 'AA+',
      type: randomType,
      issuer: '模拟发行机构',
      maturity: new Date(Date.now() + Math.random() * 10 * 365 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]
    };
  }

  // 动态生成股票推荐
  private async generateDynamicStockRecommendations(
    riskLevel: string,
    maxCount: number = 5
  ): Promise<StockScore[]> {
    console.log('🔍 [DataService] 开始生成动态股票推荐，风险等级:', riskLevel);
    
    try {
      // 获取股票池中所有股票的实时数据
      const symbols = this.dynamicConfig.stockPool;
      const quotes = await this.getMultipleQuotes(symbols);
      
      if (!quotes || quotes.length === 0) {
        console.warn('⚠️ [DataService] 无法获取股票数据，返回空推荐');
        return [];
      }
      
      console.log(`✅ [DataService] 成功获取${quotes.length}只股票的数据`);
      
      // 计算每只股票的评分
      const stockScores: StockScore[] = quotes.map(quote => {
        // 获取当前风险等级的权重配置
        const weights = this.dynamicConfig.riskWeights[riskLevel as keyof typeof this.dynamicConfig.riskWeights] || 
                        this.dynamicConfig.riskWeights.moderate;
        
        // 计算动量分数 (基于涨跌幅)
        // 涨跌幅越大，分数越高
        const momentumScore = Math.abs(quote.changePercent) * (quote.changePercent > 0 ? 1 : 0.5);
        
        // 计算成交量分数 (基于相对成交量)
        // 成交量越大，分数越高
        const volumeScore = Math.min(quote.volume / 10000000, 10);
        
        // 计算估值分数 (基于市值，因为PE不可用)
        // 市值适中的股票得分较高
        let peScore = 0;
        if (quote.marketCap > 0) {
          // 市值在100-1000亿之间得分最高
          const marketCapBillion = quote.marketCap / 100000000;
          if (marketCapBillion >= 100 && marketCapBillion <= 1000) {
            peScore = 10 - Math.abs(500 - marketCapBillion) / 100;
          } else if (marketCapBillion < 100) {
            peScore = marketCapBillion / 20;
          } else {
            peScore = Math.max(0, 10 - (marketCapBillion - 1000) / 200);
          }
        }
        
        // 综合评分 (加权平均)
        const totalScore = 
          momentumScore * weights.momentum + 
          volumeScore * weights.volume + 
          peScore * weights.pe;
        
        // 生成推荐理由
        let reason = '';
        if (quote.changePercent > 0) {
          reason = `近期上涨${quote.changePercent.toFixed(2)}%，动能强劲`;
        } else {
          reason = `近期回调${Math.abs(quote.changePercent).toFixed(2)}%，估值更具吸引力`;
        }
        
        const marketCapBillion = quote.marketCap / 100000000;
        if (marketCapBillion > 0 && marketCapBillion < 500) {
          reason += `，市值${marketCapBillion.toFixed(0)}亿处于合理水平`;
        } else if (marketCapBillion >= 500) {
          reason += `，市值${marketCapBillion.toFixed(0)}亿为大盘蓝筹`;
        }
        
        return {
          symbol: quote.symbol,
          name: quote.name,
          score: totalScore,
          price: quote.price,
          change: quote.change,
          changePercent: quote.changePercent,
          volume: quote.volume,
          marketCap: quote.marketCap,
          pe: marketCapBillion, // 用市值代替PE
          reason
        };
      });
      
      // 根据评分排序并返回前N个
      const sortedRecommendations = stockScores
        .sort((a, b) => b.score - a.score)
        .slice(0, maxCount);
      
      console.log(`✅ [DataService] 成功生成${sortedRecommendations.length}个股票推荐`);
      return sortedRecommendations;
    } catch (error) {
      console.error('❌ [DataService] 生成动态股票推荐失败:', error);
      return [];
    }
  }
}

// 导出单例实例
export const dataService = new DataService();

// 导出类型
export type { StockQuote, HistoricalData, MarketIndex, PortfolioRecommendation, Fund, BondQuote };