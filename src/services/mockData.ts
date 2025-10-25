// 模拟股票数据
export interface Stock {
  symbol: string;
  name: string;
  price: number;
  change: number;
  changePercent: number;
  volume: number;
  marketCap: number;
  pe: number;
  sector: string;
}

// 模拟基金数据
export interface Fund {
  code: string;
  name: string;
  nav: number;
  change: number;
  changePercent: number;
  type: string;
  manager: string;
  size: number;
  fee: number;
}

// 债券数据接口
export interface Bond {
  code: string;
  name: string;
  price: number;
  change: number;
  changePercent: number;
  yield: number; // 收益率
  duration: number; // 久期（年）
  maturity: string; // 到期日
  rating: string; // 评级
  type: 'government' | 'corporate' | 'convertible' | 'local'; // 债券类型
  issuer: string; // 发行人
  faceValue: number; // 面值
}

// 投资组合推荐
export interface PortfolioRecommendation {
  allocation: {
    stocks: number;
    bonds: number;
    funds: number;
    cash: number;
  };
  recommendations: Array<{
    symbol: string;
    name: string;
    type: 'stock' | 'fund' | 'bond';
    weight: number;
    reason: string;
    expectedReturn: number;
    riskLevel: number;
  }>;
  expectedReturn: number;
  riskScore: number;
  sharpeRatio: number;
  maxDrawdown: number;
}

// 模拟股票数据
export const mockStocks: Stock[] = [
  {
    symbol: '000001',
    name: '平安银行',
    price: 12.85,
    change: 0.23,
    changePercent: 1.82,
    volume: 45678900,
    marketCap: 248500000000,
    pe: 5.2,
    sector: '金融'
  },
  {
    symbol: '000002',
    name: '万科A',
    price: 18.45,
    change: -0.15,
    changePercent: -0.81,
    volume: 23456780,
    marketCap: 203400000000,
    pe: 8.7,
    sector: '房地产'
  },
  {
    symbol: '600036',
    name: '招商银行',
    price: 42.18,
    change: 0.67,
    changePercent: 1.61,
    volume: 34567890,
    marketCap: 1087600000000,
    pe: 6.8,
    sector: '金融'
  },
  {
    symbol: '600519',
    name: '贵州茅台',
    price: 1678.50,
    change: -12.30,
    changePercent: -0.73,
    volume: 1234567,
    marketCap: 2108900000000,
    pe: 28.5,
    sector: '消费'
  },
  {
    symbol: '000858',
    name: '五粮液',
    price: 158.90,
    change: 2.45,
    changePercent: 1.57,
    volume: 8765432,
    marketCap: 618700000000,
    pe: 22.3,
    sector: '消费'
  }
];

// 模拟基金数据
export const mockFunds: Fund[] = [
  {
    code: '110022',
    name: '易方达消费行业',
    nav: 3.456,
    change: 0.023,
    changePercent: 0.67,
    type: '股票型',
    manager: '萧楠',
    size: 45600000000,
    fee: 1.5
  },
  {
    code: '161725',
    name: '招商中证白酒',
    nav: 1.234,
    change: -0.012,
    changePercent: -0.96,
    type: '指数型',
    manager: '侯昊',
    size: 23400000000,
    fee: 1.0
  },
  {
    code: '003834',
    name: '华夏能源革新',
    nav: 2.789,
    change: 0.045,
    changePercent: 1.64,
    type: '股票型',
    manager: '郑泽鸿',
    size: 12300000000,
    fee: 1.5
  }
];

// 根据风险等级生成投资组合推荐
export const generatePortfolioRecommendation = (
  riskLevel: string,
  maxLoss: number,
  expectedReturn: number
): PortfolioRecommendation => {
  console.log('🔍 [MockData] 生成基础推荐，风险等级:', riskLevel);
  
  const recommendations: Record<string, PortfolioRecommendation> = {
    conservative: {
      allocation: { stocks: 20, bonds: 50, funds: 25, cash: 5 },
      recommendations: [
        {
          symbol: '019666',
          name: '23国债01',
          type: 'bond' as const,
          weight: 0.30,
          reason: '国债安全性高，收益稳定，适合保守投资',
          expectedReturn: 0.0285,
          riskLevel: 1
        },
        {
          symbol: '2023001',
          name: '23北京债01',
          type: 'bond' as const,
          weight: 0.20,
          reason: '地方政府债券，信用等级高，收益适中',
          expectedReturn: 0.0305,
          riskLevel: 1
        },
        {
          symbol: '110022',
          name: '易方达消费行业',
          type: 'fund' as const,
          weight: 0.25,
          reason: '稳健的消费行业基金，长期表现优异',
          expectedReturn: 0.08,
          riskLevel: 2
        },
        {
          symbol: '600036',
          name: '招商银行',
          type: 'stock' as const,
          weight: 0.20,
          reason: '优质银行股，分红稳定，估值合理',
          expectedReturn: 0.06,
          riskLevel: 2
        }
      ],
      expectedReturn: 0.06,
      riskScore: 2.1,
      sharpeRatio: 0.85,
      maxDrawdown: 0.065
    },
    moderate: {
      allocation: { stocks: 40, bonds: 30, funds: 25, cash: 5 },
      recommendations: [
        {
          symbol: '019667',
          name: '23国债05',
          type: 'bond' as const,
          weight: 0.20,
          reason: '中期国债，收益率较高，风险可控',
          expectedReturn: 0.0312,
          riskLevel: 1
        },
        {
          symbol: '113050',
          name: '南银转债',
          type: 'bond' as const,
          weight: 0.10,
          reason: '可转债兼具债券安全性和股票成长性',
          expectedReturn: 0.0215,
          riskLevel: 2
        },
        {
          symbol: '110022',
          name: '易方达消费行业',
          type: 'fund' as const,
          weight: 0.25,
          reason: '优质消费基金，适合中长期持有',
          expectedReturn: 0.12,
          riskLevel: 3
        },
        {
          symbol: '600519',
          name: '贵州茅台',
          type: 'stock' as const,
          weight: 0.20,
          reason: '消费龙头，品牌价值突出',
          expectedReturn: 0.15,
          riskLevel: 3
        },
        {
          symbol: '600036',
          name: '招商银行',
          type: 'stock' as const,
          weight: 0.20,
          reason: '银行业龙头，ROE持续领先',
          expectedReturn: 0.10,
          riskLevel: 2
        }
      ],
      expectedReturn: 0.10,
      riskScore: 2.8,
      sharpeRatio: 1.12,
      maxDrawdown: 0.10
    },
    aggressive: {
      allocation: { stocks: 60, bonds: 15, funds: 20, cash: 5 },
      recommendations: [
        {
          symbol: '112001',
          name: '招银转债',
          type: 'bond' as const,
          weight: 0.15,
          reason: '优质可转债，具备攻守兼备特性',
          expectedReturn: 0.0185,
          riskLevel: 2
        },
        {
          symbol: '003834',
          name: '华夏能源革新',
          type: 'fund' as const,
          weight: 0.20,
          reason: '新能源主题基金，符合产业发展趋势',
          expectedReturn: 0.18,
          riskLevel: 4
        },
        {
          symbol: '600519',
          name: '贵州茅台',
          type: 'stock' as const,
          weight: 0.25,
          reason: '高端消费品龙头，长期增长确定性强',
          expectedReturn: 0.20,
          riskLevel: 3
        },
        {
          symbol: '000858',
          name: '五粮液',
          type: 'stock' as const,
          weight: 0.20,
          reason: '白酒行业优质标的，业绩增长稳定',
          expectedReturn: 0.18,
          riskLevel: 3
        },
        {
          symbol: '161725',
          name: '招商中证白酒',
          type: 'fund' as const,
          weight: 0.15,
          reason: '白酒指数基金，分散个股风险',
          expectedReturn: 0.16,
          riskLevel: 4
        }
      ],
      expectedReturn: 0.15,
      riskScore: 3.5,
      sharpeRatio: 1.28,
      maxDrawdown: 0.15
    },
    speculative: {
      allocation: { stocks: 80, bonds: 5, funds: 10, cash: 5 },
      recommendations: [
        {
          symbol: '147852',
          name: '22腾讯01',
          type: 'bond' as const,
          weight: 0.05,
          reason: '优质企业债，收益率相对较高',
          expectedReturn: 0.0345,
          riskLevel: 2
        },
        {
          symbol: '003834',
          name: '华夏能源革新',
          type: 'fund' as const,
          weight: 0.10,
          reason: '新能源革命受益标的',
          expectedReturn: 0.25,
          riskLevel: 5
        },
        {
          symbol: '600519',
          name: '贵州茅台',
          type: 'stock' as const,
          weight: 0.30,
          reason: '消费升级核心受益标的',
          expectedReturn: 0.28,
          riskLevel: 4
        },
        {
          symbol: '000858',
          name: '五粮液',
          type: 'stock' as const,
          weight: 0.25,
          reason: '白酒行业成长性龙头',
          expectedReturn: 0.25,
          riskLevel: 4
        },
        {
          symbol: '161725',
          name: '招商中证白酒',
          type: 'fund' as const,
          weight: 0.15,
          reason: '白酒板块系统性机会',
          expectedReturn: 0.22,
          riskLevel: 5
        },
        {
          symbol: '000002',
          name: '万科A',
          type: 'stock' as const,
          weight: 0.15,
          reason: '地产龙头，政策边际改善预期',
          expectedReturn: 0.20,
          riskLevel: 4
        }
      ],
      expectedReturn: 0.25,
      riskScore: 4.2,
      sharpeRatio: 1.45,
      maxDrawdown: 0.22
    }
  };

  const result = recommendations[riskLevel] || recommendations.moderate;
  console.log('🔍 [MockData] 基础推荐结果:', result);
  console.log('🔍 [MockData] 基础推荐中的债券数量:', result.recommendations.filter(r => r.type === 'bond').length);
  
  return result;
};

// 模拟市场指数数据
export const mockMarketIndices = [
  {
    name: '上证指数',
    code: '000001',
    value: 3245.67,
    change: 12.34,
    changePercent: 0.38
  },
  {
    name: '深证成指',
    code: '399001',
    value: 12456.78,
    change: -23.45,
    changePercent: -0.19
  },
  {
    name: '创业板指',
    code: '399006',
    value: 2567.89,
    change: 15.67,
    changePercent: 0.61
  },
  {
    name: '沪深300',
    code: '000300',
    value: 4123.45,
    change: 8.90,
    changePercent: 0.22
  }
];

// 生成随机价格变动（模拟实时数据）
export const generateRandomPriceChange = () => {
  return (Math.random() - 0.5) * 0.1; // -5% 到 +5% 的随机变动
};

// 更新股票价格（模拟实时更新）
export const updateStockPrices = (stocks: Stock[]): Stock[] => {
  return stocks.map(stock => {
    const priceChange = generateRandomPriceChange();
    const newPrice = stock.price * (1 + priceChange);
    const change = newPrice - stock.price;
    const changePercent = (change / stock.price) * 100;
    
    return {
      ...stock,
      price: Number(newPrice.toFixed(2)),
      change: Number(change.toFixed(2)),
      changePercent: Number(changePercent.toFixed(2))
    };
  });
};

// 模拟债券数据
export const mockBonds: Bond[] = [
  {
    code: '019666',
    name: '23国债01',
    price: 101.25,
    change: 0.15,
    changePercent: 0.15,
    yield: 2.85,
    duration: 8.5,
    maturity: '2033-03-15',
    rating: 'AAA',
    type: 'government',
    issuer: '中华人民共和国财政部',
    faceValue: 100
  },
  {
    code: '019667',
    name: '23国债05',
    price: 99.80,
    change: -0.08,
    changePercent: -0.08,
    yield: 3.12,
    duration: 5.2,
    maturity: '2028-06-20',
    rating: 'AAA',
    type: 'government',
    issuer: '中华人民共和国财政部',
    faceValue: 100
  },
  {
    code: '112001',
    name: '招银转债',
    price: 108.50,
    change: 1.20,
    changePercent: 1.12,
    yield: 1.85,
    duration: 3.8,
    maturity: '2027-12-15',
    rating: 'AAA',
    type: 'convertible',
    issuer: '招商银行股份有限公司',
    faceValue: 100
  },
  {
    code: '113050',
    name: '南银转债',
    price: 102.30,
    change: 0.45,
    changePercent: 0.44,
    yield: 2.15,
    duration: 4.2,
    maturity: '2026-11-08',
    rating: 'AA+',
    type: 'convertible',
    issuer: '南京银行股份有限公司',
    faceValue: 100
  },
  {
    code: '143459',
    name: '21万科01',
    price: 97.85,
    change: -0.25,
    changePercent: -0.25,
    yield: 4.25,
    duration: 2.8,
    maturity: '2024-10-20',
    rating: 'AA+',
    type: 'corporate',
    issuer: '万科企业股份有限公司',
    faceValue: 100
  },
  {
    code: '147852',
    name: '22腾讯01',
    price: 103.15,
    change: 0.35,
    changePercent: 0.34,
    yield: 3.45,
    duration: 3.5,
    maturity: '2025-08-15',
    rating: 'AAA',
    type: 'corporate',
    issuer: '腾讯控股有限公司',
    faceValue: 100
  },
  {
    code: '2023001',
    name: '23北京债01',
    price: 100.45,
    change: 0.05,
    changePercent: 0.05,
    yield: 3.05,
    duration: 7.0,
    maturity: '2030-04-10',
    rating: 'AAA',
    type: 'local',
    issuer: '北京市人民政府',
    faceValue: 100
  },
  {
    code: '2023002',
    name: '23上海债02',
    price: 99.95,
    change: -0.02,
    changePercent: -0.02,
    yield: 2.95,
    duration: 6.5,
    maturity: '2029-09-25',
    rating: 'AAA',
    type: 'local',
    issuer: '上海市人民政府',
    faceValue: 100
  }
];