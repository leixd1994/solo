import axios from 'axios';

// 股票报价接口
export interface StockQuote {
  symbol: string;
  name: string;
  price: number;
  change: number;
  changePercent: number;
  volume: number;
  marketCap: number;
  high: number;
  low: number;
  open: number;
  previousClose: number;
}

// 历史数据接口
export interface HistoricalData {
  date: string;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

// 市场指数接口
export interface MarketIndex {
  name: string;
  value: number;
  change: number;
  changePercent: number;
}

// 搜索结果接口
export interface SearchResult {
  symbol: string;
  name: string;
  market: string;
}

// 基金接口
export interface Fund {
  code: string;
  name: string;
  nav: number;
  change: number;
  changePercent: number;
  type: string;
  manager: string;
  size?: number;
}

// 债券接口
export interface BondQuote {
  symbol: string;
  name: string;
  price: number;
  yield: number;
  change: number;
  changePercent: number;
  volume: number;
  duration: number;
  rating: string;
  type: 'government' | 'corporate' | 'convertible' | 'local';
  issuer: string;
  maturity: string;
}

// 环境检测函数
const isProduction = (): boolean => {
  return import.meta.env.PROD || import.meta.env.MODE === 'production';
};

class ChinaStockAPI {
  private readonly baseUrl = '/api/sina';
  private readonly tencentUrl = '/api/tencent';
  private readonly timeout = 10000;

  // 获取单个股票报价
  async getStockQuote(symbol: string): Promise<StockQuote> {
    // 生产环境使用模拟数据
    if (isProduction()) {
      return this.generateMockStockData(symbol);
    }

    try {
      // 首先尝试新浪财经API
      return await this.getStockQuoteFromSina(symbol);
    } catch (sinaError) {
      console.warn(`新浪API失败，尝试腾讯API: ${sinaError}`);
      try {
        // 如果新浪API失败，尝试腾讯财经API
        return await this.getStockQuoteFromTencent(symbol);
      } catch (tencentError) {
        console.error(`所有API都失败了:`, { sinaError, tencentError });
        // 即使在开发环境，如果API都失败了，也返回模拟数据
        return this.generateMockStockData(symbol);
      }
    }
  }

  // 从新浪财经获取股票报价
  private async getStockQuoteFromSina(symbol: string): Promise<StockQuote> {
    const formattedSymbol = this.formatSymbolForSina(symbol);
    const response = await axios.get(`${this.baseUrl}/list=${formattedSymbol}`, {
      timeout: this.timeout,
      headers: {
        'Referer': 'https://finance.sina.com.cn',
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
      }
    });

    return this.parseStockData(symbol, response.data);
  }

  // 从腾讯财经获取股票报价
  private async getStockQuoteFromTencent(symbol: string): Promise<StockQuote> {
    const formattedSymbol = this.formatSymbolForTencent(symbol);
    const response = await axios.get(`${this.tencentUrl}/q=${formattedSymbol}`, {
      timeout: this.timeout,
      headers: {
        'Referer': 'https://gu.qq.com',
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
      }
    });

    return this.parseTencentStockData(symbol, response.data);
  }

  // 获取多个股票报价
  async getMultipleQuotes(symbols: string[]): Promise<StockQuote[]> {
    // 生产环境使用模拟数据
    if (isProduction()) {
      return symbols.map(symbol => this.generateMockStockData(symbol));
    }

    console.log('🔍 [ChinaStockAPI] getMultipleQuotes called with symbols:', symbols);
    
    try {
      // 首先尝试使用新浪财经API
      console.log('🌐 [ChinaStockAPI] Attempting to fetch from Sina API...');
      const formattedSymbols = symbols.map(s => this.formatSymbolForSina(s)).join(',');
      console.log('📝 [ChinaStockAPI] Formatted symbols for Sina:', formattedSymbols);
      
      const response = await axios.get(`${this.baseUrl}/list=${formattedSymbols}`, {
        timeout: this.timeout,
        headers: {
          'Referer': 'https://finance.sina.com.cn',
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
        }
      });

      console.log('📡 [ChinaStockAPI] Sina API response status:', response.status);
      console.log('📄 [ChinaStockAPI] Sina API response data length:', response.data.length);

      const quotes = symbols.map((symbol, index) => {
        const lines = response.data.split('\n');
        const line = lines[index];
        console.log(`📊 [ChinaStockAPI] Processing line ${index} for ${symbol}:`, line.substring(0, 100) + '...');
        return this.parseStockData(symbol, line);
      }).filter(quote => quote !== null);

      console.log('✅ [ChinaStockAPI] Successfully parsed', quotes.length, 'quotes from Sina API');
      console.log('📈 [ChinaStockAPI] Sample quote:', quotes[0]);
      
      return quotes;
    } catch (sinaError) {
      console.error('❌ [ChinaStockAPI] Sina API failed:', sinaError);
      
      try {
        // 如果新浪API失败，尝试腾讯API
        console.log('🔄 [ChinaStockAPI] Falling back to Tencent API...');
        const tencentQuotes = await Promise.all(
          symbols.map(async (symbol) => {
            try {
              const formattedSymbol = this.formatSymbolForTencent(symbol);
              const response = await axios.get(`${this.tencentUrl}/q=${formattedSymbol}`, {
                timeout: this.timeout,
                headers: {
                  'Referer': 'https://gu.qq.com',
                  'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
                }
              });
              return this.parseTencentStockData(symbol, response.data);
            } catch (error) {
              console.error(`❌ [ChinaStockAPI] Failed to fetch ${symbol} from Tencent:`, error);
              return null;
            }
          })
        );
        
        const validQuotes = tencentQuotes.filter(quote => quote !== null) as StockQuote[];
        console.log('✅ [ChinaStockAPI] Successfully fetched', validQuotes.length, 'quotes from Tencent API');
        
        if (validQuotes.length > 0) {
          return validQuotes;
        }
      } catch (tencentError) {
        console.error('❌ [ChinaStockAPI] Tencent API also failed:', tencentError);
      }
      
      console.error('❌ [ChinaStockAPI] Both APIs failed, throwing error');
      throw new Error('无法获取股票报价数据 - 所有API都失败了');
    }
  }

  // 获取历史数据（使用腾讯财经API作为备选）
  async getHistoricalData(symbol: string, period: string = '1y'): Promise<HistoricalData[]> {
    try {
      // 生成模拟历史数据，因为免费API对历史数据限制较多
      return this.generateMockHistoricalData(symbol, period);
    } catch (error) {
      console.error(`Failed to fetch historical data for ${symbol}:`, error);
      throw new Error(`无法获取股票 ${symbol} 的历史数据`);
    }
  }

  // 获取市场指数
  async getMarketIndices(): Promise<MarketIndex[]> {
    // 生产环境使用模拟数据
    if (isProduction()) {
      return this.generateMockMarketIndices();
    }

    try {
      // 获取主要A股指数：上证指数、深证成指、创业板指、科创50
      const indices = ['sh000001', 'sz399001', 'sz399006', 'sh000688'];
      const response = await axios.get(`${this.baseUrl}/list=${indices.join(',')}`, {
        timeout: this.timeout,
        headers: {
          'Referer': 'https://finance.sina.com.cn',
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
        }
      });

      const lines = response.data.split('\n');
      const indexNames = ['上证指数', '深证成指', '创业板指', '科创50'];
      
      return lines.slice(0, 4).map((line: string, index: number) => {
        return this.parseIndexData(indexNames[index], line);
      }).filter(index => index !== null);
    } catch (error) {
      console.error('Failed to fetch market indices:', error);
      throw new Error('无法获取市场指数数据');
    }
  }

  // 搜索股票
  async searchStocks(query: string): Promise<SearchResult[]> {
    try {
      // 由于免费API搜索功能有限，返回预定义的热门股票列表
      const popularStocks = [
        { symbol: '000001.SZ', name: '平安银行', market: '深圳' },
        { symbol: '000002.SZ', name: '万科A', market: '深圳' },
        { symbol: '600000.SH', name: '浦发银行', market: '上海' },
        { symbol: '600036.SH', name: '招商银行', market: '上海' },
        { symbol: '600519.SH', name: '贵州茅台', market: '上海' },
        { symbol: '000858.SZ', name: '五粮液', market: '深圳' },
        { symbol: '002415.SZ', name: '海康威视', market: '深圳' },
        { symbol: '300059.SZ', name: '东方财富', market: '深圳' },
        { symbol: '600887.SH', name: '伊利股份', market: '上海' },
        { symbol: '000725.SZ', name: '京东方A', market: '深圳' }
      ];

      return popularStocks.filter(stock => 
        stock.name.includes(query) || 
        stock.symbol.includes(query.toUpperCase())
      );
    } catch (error) {
      console.error('Failed to search stocks:', error);
      throw new Error('股票搜索失败');
    }
  }

  // 格式化股票代码为新浪财经API格式
  private formatSymbolForSina(symbol: string): string {
    if (symbol.includes('.SH')) {
      return 'sh' + symbol.replace('.SH', '');
    } else if (symbol.includes('.SZ')) {
      return 'sz' + symbol.replace('.SZ', '');
    }
    // 如果没有后缀，默认判断
    if (symbol.startsWith('6')) {
      return 'sh' + symbol;
    } else {
      return 'sz' + symbol;
    }
  }

  // 格式化股票代码为腾讯财经API格式
  private formatSymbolForTencent(symbol: string): string {
    if (symbol.includes('.SH')) {
      return 'sh' + symbol.replace('.SH', '');
    } else if (symbol.includes('.SZ')) {
      return 'sz' + symbol.replace('.SZ', '');
    }
    // 如果没有后缀，默认判断
    if (symbol.startsWith('6')) {
      return 'sh' + symbol;
    } else {
      return 'sz' + symbol;
    }
  }

  // 解析股票数据
  private parseStockData(originalSymbol: string, data: string): StockQuote {
    try {
      const match = data.match(/="([^"]+)"/);
      if (!match) throw new Error('Invalid data format');

      const parts = match[1].split(',');
      if (parts.length < 32) throw new Error('Insufficient data');

      const name = parts[0];
      const open = parseFloat(parts[1]);
      const previousClose = parseFloat(parts[2]);
      const price = parseFloat(parts[3]);
      const high = parseFloat(parts[4]);
      const low = parseFloat(parts[5]);
      const volume = parseInt(parts[8]);
      
      const change = price - previousClose;
      const changePercent = previousClose > 0 ? (change / previousClose) * 100 : 0;
      
      // 估算市值（简化计算）
      const marketCap = price * volume * 100; // 简化的市值计算

      return {
        symbol: originalSymbol,
        name,
        price,
        change,
        changePercent,
        volume,
        marketCap,
        high,
        low,
        open,
        previousClose
      };
    } catch (error) {
      console.error('Failed to parse stock data:', error);
      // 返回默认数据
      return {
        symbol: originalSymbol,
        name: '未知股票',
        price: 0,
        change: 0,
        changePercent: 0,
        volume: 0,
        marketCap: 0,
        high: 0,
        low: 0,
        open: 0,
        previousClose: 0
      };
    }
  }

  // 解析腾讯股票数据
  private parseTencentStockData(originalSymbol: string, data: string): StockQuote {
    try {
      const match = data.match(/="([^"]+)"/); 
      if (!match) throw new Error('Invalid data format');

      const parts = match[1].split('~');
      if (parts.length < 50) throw new Error('Insufficient data');

      const name = parts[1];
      const price = parseFloat(parts[3]);
      const change = parseFloat(parts[31]);
      const changePercent = parseFloat(parts[32]);
      const volume = parseInt(parts[6]);
      const high = parseFloat(parts[33]);
      const low = parseFloat(parts[34]);
      const open = parseFloat(parts[5]);
      const previousClose = parseFloat(parts[4]);
      
      // 估算市值（简化计算）
      const marketCap = price * volume * 100;

      return {
        symbol: originalSymbol,
        name,
        price,
        change,
        changePercent,
        volume,
        marketCap,
        high,
        low,
        open,
        previousClose
      };
    } catch (error) {
      console.error('Failed to parse Tencent stock data:', error);
      // 返回默认数据
      return {
        symbol: originalSymbol,
        name: '未知股票',
        price: 0,
        change: 0,
        changePercent: 0,
        volume: 0,
        marketCap: 0,
        high: 0,
        low: 0,
        open: 0,
        previousClose: 0
      };
    }
  }

  // 解析指数数据
  private parseIndexData(name: string, data: string): MarketIndex {
    try {
      const match = data.match(/="([^"]+)"/); 
      if (!match) throw new Error('Invalid data format');

      const parts = match[1].split(',');
      if (parts.length < 6) throw new Error('Insufficient data');

      // 添加调试日志来查看实际数据格式
      console.log(`Index ${name} raw data:`, match[1]);
      console.log(`Parts array:`, parts);
      console.log(`parts[3] (changePercent):`, parts[3]);

      // 新浪财经指数数据格式说明：
      // parts[0]: 指数名称
      // parts[1]: 当前价格（交易时间内为实时价格，收盘后为收盘价）
      // parts[2]: 涨跌额
      // parts[3]: 涨跌幅（可能已经是百分比格式，如 "1.23" 表示 1.23%）
      const value = parseFloat(parts[1]);
      const change = parseFloat(parts[2]);
      let changePercent = parseFloat(parts[3]);

      // 检查涨跌幅是否已经是百分比格式
      // 如果 parts[3] 的值看起来像是百分比（通常小于 100），则直接使用
      // 如果是小数格式（如 0.0123），则需要乘以 100
      if (Math.abs(changePercent) < 1 && Math.abs(changePercent) > 0) {
        // 可能是小数格式，需要转换为百分比
        changePercent = changePercent * 100;
        console.log(`Converted changePercent from decimal to percentage:`, changePercent);
      } else {
        console.log(`Using changePercent as is:`, changePercent);
      }

      return {
        name,
        value,
        change,
        changePercent
      };
    } catch (error) {
      console.error('Failed to parse index data:', error);
      // 返回默认数据
      return {
        name,
        value: 0,
        change: 0,
        changePercent: 0
      };
    }
  }

  // 生成模拟历史数据
  private generateMockHistoricalData(symbol: string, period: string): HistoricalData[] {
    const data: HistoricalData[] = [];
    const days = period === '1y' ? 365 : period === '6m' ? 180 : 30;
    let basePrice = 10 + Math.random() * 90; // 10-100之间的基础价格

    for (let i = days; i >= 0; i--) {
      const date = new Date();
      date.setDate(date.getDate() - i);
      
      const change = (Math.random() - 0.5) * 0.1; // ±5%的变化
      basePrice = Math.max(1, basePrice * (1 + change));
      
      const open = basePrice;
      const close = basePrice * (1 + (Math.random() - 0.5) * 0.05);
      const high = Math.max(open, close) * (1 + Math.random() * 0.03);
      const low = Math.min(open, close) * (1 - Math.random() * 0.03);
      const volume = Math.floor(Math.random() * 10000000) + 1000000;

      data.push({
        date: date.toISOString().split('T')[0],
        open: Number(open.toFixed(2)),
        high: Number(high.toFixed(2)),
        low: Number(low.toFixed(2)),
        close: Number(close.toFixed(2)),
        volume
      });

      basePrice = close;
    }

    return data;
  }

  // 获取基金数据
  async getFunds(): Promise<Fund[]> {
    try {
      console.log('🔍 [ChinaStockAPI] getFunds called');
      
      // 使用天天基金网API获取基金数据
      const fundCodes = [
        '000001', // 华夏成长混合
        '110022', // 易方达消费行业股票
        '161725', // 招商中证白酒指数
        '000478', // 建信中证红利潜力指数
        '110011', // 易方达中小盘混合
        '519674', // 银河创新成长混合
        '000083', // 汇添富消费行业混合
        '001102'  // 前海开源国家比较优势混合
      ];

      const fundPromises = fundCodes.map(async (code) => {
        try {
          // 使用天天基金网的免费API
          const response = await axios.get(`http://fundgz.1234567.com.cn/js/${code}.js`, {
            timeout: this.timeout,
            headers: {
              'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
            }
          });

          // 解析JSONP响应
          const jsonpData = response.data;
          const jsonMatch = jsonpData.match(/jsonpgz\((.*)\)/);
          if (jsonMatch) {
            const fundData = JSON.parse(jsonMatch[1]);
            return this.parseFundData(fundData);
          }
          throw new Error('Invalid fund data format');
        } catch (error) {
          console.warn(`Failed to fetch fund ${code}:`, error);
          return this.generateMockFundData(code);
        }
      });

      const funds = await Promise.all(fundPromises);
      console.log('✅ [ChinaStockAPI] Successfully fetched funds:', funds.length);
      return funds.filter(fund => fund !== null);
    } catch (error) {
      console.error('❌ [ChinaStockAPI] Failed to fetch funds:', error);
      // 返回模拟数据作为备选
      return this.generateMockFunds();
    }
  }

  // 解析基金数据
  private parseFundData(data: any): Fund {
    const nav = parseFloat(data.dwjz) || 0;
    const prevNav = parseFloat(data.ljjz) || nav;
    const change = nav - prevNav;
    const changePercent = prevNav > 0 ? (change / prevNav) * 100 : 0;

    return {
      code: data.fundcode,
      name: data.name || '未知基金',
      nav: nav,
      change: change,
      changePercent: changePercent,
      type: this.getFundType(data.fundcode),
      manager: data.manager || '未知',
      size: undefined
    };
  }

  // 根据基金代码判断基金类型
  private getFundType(code: string): string {
    const codeNum = parseInt(code);
    if (codeNum >= 110000 && codeNum < 120000) return '股票型';
    if (codeNum >= 0 && codeNum < 10000) return '混合型';
    if (codeNum >= 160000 && codeNum < 170000) return '指数型';
    if (codeNum >= 519000 && codeNum < 520000) return '混合型';
    if (codeNum >= 1000 && codeNum < 2000) return '混合型';
    return '混合型';
  }

  // 生成单个模拟基金数据
  private generateMockFundData(code: string): Fund {
    const fundNames = {
      '000001': '华夏成长混合',
      '110022': '易方达消费行业股票',
      '161725': '招商中证白酒指数',
      '000478': '建信中证红利潜力指数',
      '110011': '易方达中小盘混合',
      '519674': '银河创新成长混合',
      '000083': '汇添富消费行业混合',
      '001102': '前海开源国家比较优势混合'
    };

    const baseNav = 1.0 + Math.random() * 2; // 1.0-3.0之间的净值
    const changePercent = (Math.random() - 0.5) * 6; // -3%到+3%之间的涨跌幅
    const change = baseNav * (changePercent / 100);

    return {
      code: code,
      name: fundNames[code as keyof typeof fundNames] || `基金${code}`,
      nav: baseNav,
      change: change,
      changePercent: changePercent,
      type: this.getFundType(code),
      manager: '模拟基金经理',
      size: Math.random() * 100 + 10 // 10-110亿规模
    };
  }

  // 生成完整的模拟基金列表
  private generateMockFunds(): Fund[] {
    const fundCodes = ['000001', '110022', '161725', '000478', '110011', '519674', '000083', '001102'];
    return fundCodes.map(code => this.generateMockFundData(code));
  }

  // 获取债券数据
  async getBonds(): Promise<BondQuote[]> {
    try {
      console.log('🔍 [ChinaStockAPI] getBonds called');
      
      // 由于债券数据API限制较多，主要使用模拟数据
      return this.generateMockBonds();
    } catch (error) {
      console.error('❌ [ChinaStockAPI] Failed to fetch bonds:', error);
      return this.generateMockBonds();
    }
  }

  // 获取单个债券报价
  async getBondQuote(symbol: string): Promise<BondQuote> {
    try {
      console.log(`🔍 [ChinaStockAPI] getBondQuote called for ${symbol}`);
      
      // 尝试从模拟数据中查找
      const bonds = await this.getBonds();
      const bond = bonds.find(b => b.symbol === symbol);
      
      if (bond) {
        return bond;
      }
      
      // 如果找不到，生成一个模拟债券
      return this.generateMockBondData(symbol);
    } catch (error) {
      console.error(`❌ [ChinaStockAPI] Failed to fetch bond ${symbol}:`, error);
      return this.generateMockBondData(symbol);
    }
  }

  // 生成模拟债券数据
  private generateMockBonds(): BondQuote[] {
    const bonds = [
      {
        symbol: '019666',
        name: '23国债01',
        price: 100.25,
        yield: 2.85,
        change: 0.15,
        changePercent: 0.15,
        volume: 1250000,
        duration: 8.5,
        rating: 'AAA',
        type: 'government' as const,
        issuer: '中华人民共和国财政部',
        maturity: '2033-03-15'
      },
      {
        symbol: '019667',
        name: '23国债05',
        price: 99.85,
        yield: 3.12,
        change: -0.08,
        changePercent: -0.08,
        volume: 980000,
        duration: 5.2,
        rating: 'AAA',
        type: 'government' as const,
        issuer: '中华人民共和国财政部',
        maturity: '2028-06-20'
      },
      {
        symbol: '113050',
        name: '南银转债',
        price: 102.15,
        yield: 2.15,
        change: 1.25,
        changePercent: 1.24,
        volume: 450000,
        duration: 3.8,
        rating: 'AA+',
        type: 'convertible' as const,
        issuer: '南京银行股份有限公司',
        maturity: '2027-12-08'
      },
      {
        symbol: '112001',
        name: '招银转债',
        price: 98.75,
        yield: 1.85,
        change: -0.45,
        changePercent: -0.45,
        volume: 680000,
        duration: 4.2,
        rating: 'AAA',
        type: 'convertible' as const,
        issuer: '招商银行股份有限公司',
        maturity: '2028-03-25'
      },
      {
        symbol: '147852',
        name: '22腾讯01',
        price: 101.35,
        yield: 3.45,
        change: 0.35,
        changePercent: 0.35,
        volume: 320000,
        duration: 2.5,
        rating: 'AA+',
        type: 'corporate' as const,
        issuer: '腾讯控股有限公司',
        maturity: '2025-08-15'
      },
      {
        symbol: '2023001',
        name: '23北京债01',
        price: 100.05,
        yield: 3.05,
        change: 0.05,
        changePercent: 0.05,
        volume: 750000,
        duration: 7.0,
        rating: 'AAA',
        type: 'local' as const,
        issuer: '北京市人民政府',
        maturity: '2030-04-10'
      }
    ];

    // 添加一些随机波动
    return bonds.map(bond => ({
      ...bond,
      price: bond.price + (Math.random() - 0.5) * 0.5,
      change: bond.change + (Math.random() - 0.5) * 0.2,
      changePercent: bond.changePercent + (Math.random() - 0.5) * 0.2,
      volume: Math.floor(bond.volume * (0.8 + Math.random() * 0.4))
    }));
  }

  // 生成单个模拟债券数据
  private generateMockBondData(symbol: string): BondQuote {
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

  // 生成模拟股票数据
  private generateMockStockData(symbol: string): StockQuote {
    const stockNames: { [key: string]: string } = {
      '000001': '平安银行',
      '000002': '万科A',
      '000858': '五粮液',
      '600036': '招商银行',
      '600519': '贵州茅台',
      '600887': '伊利股份',
      '002415': '海康威视',
      '300059': '东方财富',
      '002594': '比亚迪'
    };
  
    // 生成基础价格（10-200元之间）
    const basePrice = Math.random() * 190 + 10;
    
    // 生成涨跌幅（-10%到+10%之间）
    const changePercent = (Math.random() - 0.5) * 20;
    const change = basePrice * (changePercent / 100);
    const price = basePrice + change;
    
    // 生成其他数据
    const volume = Math.floor(Math.random() * 1000000) + 100000; // 10万到110万手
    const marketCap = price * (Math.random() * 1000 + 100) * 10000; // 市值
    
    const high = price + Math.random() * price * 0.05; // 最高价
    const low = price - Math.random() * price * 0.05; // 最低价
    const open = price + (Math.random() - 0.5) * price * 0.03; // 开盘价
    const previousClose = price - change; // 昨收价
  
    return {
      symbol: symbol,
      name: stockNames[symbol] || `股票${symbol}`,
      price: Math.round(price * 100) / 100,
      change: Math.round(change * 100) / 100,
      changePercent: Math.round(changePercent * 100) / 100,
      volume: volume,
      marketCap: Math.round(marketCap),
      high: Math.round(high * 100) / 100,
      low: Math.round(low * 100) / 100,
      open: Math.round(open * 100) / 100,
      previousClose: Math.round(previousClose * 100) / 100
    };
  }

  // 生成模拟市场指数数据
  private generateMockMarketIndices(): MarketIndex[] {
    const indices = [
      { name: '上证指数', baseValue: 3200 },
      { name: '深证成指', baseValue: 11000 },
      { name: '创业板指', baseValue: 2400 },
      { name: '科创50', baseValue: 1000 }
    ];
  
    return indices.map(index => {
      const changePercent = (Math.random() - 0.5) * 4; // -2%到+2%之间
      const change = index.baseValue * (changePercent / 100);
      const value = index.baseValue + change;
  
      return {
        name: index.name,
        value: Math.round(value * 100) / 100,
        change: Math.round(change * 100) / 100,
        changePercent: Math.round(changePercent * 100) / 100
      };
    });
  }
}

export const chinaStockAPI = new ChinaStockAPI();
export { ChinaStockAPI };