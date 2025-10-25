import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar } from 'recharts';
import { TrendingUp, TrendingDown, Activity, DollarSign, BarChart3, RefreshCw, Search, Filter, AlertCircle } from 'lucide-react';
import { dataService, type StockQuote, type MarketIndex, type Fund, type BondQuote } from '../services/dataService';
import { toast } from 'sonner';

const MarketAnalysis: React.FC = () => {
  const [stocks, setStocks] = useState<StockQuote[]>([]);
  const [funds, setFunds] = useState<Fund[]>([]);
  const [bonds, setBonds] = useState<BondQuote[]>([]);
  const [indices, setIndices] = useState<MarketIndex[]>([]);
  const [selectedTab, setSelectedTab] = useState<'stocks' | 'funds' | 'bonds' | 'indices'>('stocks');
  const [searchTerm, setSearchTerm] = useState('');
  const [sortBy, setSortBy] = useState<'changePercent' | 'volume' | 'marketCap'>('changePercent');
  const [isRealTime, setIsRealTime] = useState(false);
  const [loading, setLoading] = useState(true);
  const [dataSource, setDataSource] = useState<'api' | 'mock'>('mock');

  // 获取初始数据
  useEffect(() => {
    const loadInitialData = async () => {
      console.log('🚀 [MarketAnalysis] Starting to load initial data...');
      setLoading(true);
      try {
        // 获取市场指数
        console.log('📊 [MarketAnalysis] Fetching market indices...');
        const marketIndices = await dataService.getMarketIndices();
        setIndices(marketIndices);
        console.log('✅ [MarketAnalysis] Market indices loaded:', marketIndices.length, 'indices');

        // 获取热门股票数据
        const popularStocks = ['000001.SZ', '000002.SZ', '600000.SH', '600036.SH', '600519.SH', '000858.SZ', '002415.SZ', '300059.SZ'];
        console.log('📈 [MarketAnalysis] Fetching popular stocks:', popularStocks);
        const stockQuotes = await dataService.getMultipleQuotes(popularStocks);
        setStocks(stockQuotes);
        console.log('✅ [MarketAnalysis] Stock quotes loaded:', stockQuotes.length, 'stocks');
        console.log('📋 [MarketAnalysis] Sample stock data:', stockQuotes[0]);

        // 获取基金数据
        console.log('💰 [MarketAnalysis] Fetching fund data...');
        const fundData = await dataService.getFunds();
        setFunds(fundData);
        console.log('✅ [MarketAnalysis] Fund data loaded:', fundData.length, 'funds');
        console.log('📋 [MarketAnalysis] Sample fund data:', fundData[0]);

        // 获取债券数据
        console.log('🏦 [MarketAnalysis] Fetching bond data...');
        const bondData = await dataService.getBonds();
        setBonds(bondData);
        console.log('✅ [MarketAnalysis] Bond data loaded:', bondData.length, 'bonds');
        console.log('📋 [MarketAnalysis] Sample bond data:', bondData[0]);

        // 获取数据源状态
        const status = dataService.getDataSourceStatus();
        setDataSource(status.apiAvailable ? 'api' : 'mock');
        console.log('🔍 [MarketAnalysis] Data source status:', status);

        if (status.apiAvailable) {
          console.log('✅ [MarketAnalysis] Using real-time API data');
          toast.success('已连接到实时数据源');
        } else {
          console.log('⚠️ [MarketAnalysis] Using mock data');
          toast.info('使用模拟数据，API暂不可用');
        }
      } catch (error) {
        console.error('❌ [MarketAnalysis] Failed to load market data:', error);
        toast.error('数据加载失败');
      } finally {
        setLoading(false);
        console.log('🏁 [MarketAnalysis] Initial data loading completed');
      }
    };

    loadInitialData();
  }, []);

  // 实时数据更新
  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (isRealTime && !loading) {
      interval = setInterval(async () => {
        try {
          // 更新股票数据
          if (stocks.length > 0) {
            const symbols = stocks.map(stock => stock.symbol);
            const updatedStocks = await dataService.getMultipleQuotes(symbols);
            setStocks(updatedStocks);
          }

          // 更新基金数据
          const updatedFunds = await dataService.getFunds();
          setFunds(updatedFunds);

          // 更新债券数据
          const updatedBonds = await dataService.getBonds();
          setBonds(updatedBonds);

          // 更新市场指数
          const updatedIndices = await dataService.getMarketIndices();
          setIndices(updatedIndices);
        } catch (error) {
          console.error('Failed to update real-time data:', error);
        }
      }, 5000); // 每5秒更新一次
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [isRealTime, loading, stocks]);

  // 生成模拟K线数据
  const generateKLineData = () => {
    const data = [];
    const basePrice = 100;
    let currentPrice = basePrice;
    
    for (let i = 0; i < 30; i++) {
      const change = (Math.random() - 0.5) * 5;
      currentPrice += change;
      data.push({
        date: `${i + 1}日`,
        price: Number(currentPrice.toFixed(2)),
        volume: Math.floor(Math.random() * 1000000) + 500000
      });
    }
    return data;
  };

  const [kLineData] = useState(generateKLineData());

  // 筛选和排序数据
  const filteredStocks = stocks
    .filter(stock => 
      stock.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      stock.symbol.toLowerCase().includes(searchTerm.toLowerCase())
    )
    .sort((a, b) => {
      switch (sortBy) {
        case 'changePercent':
          return Math.abs(b.changePercent) - Math.abs(a.changePercent);
        case 'volume':
          return b.volume - a.volume;
        case 'marketCap':
          return b.marketCap - a.marketCap;
        default:
          return 0;
      }
    });

  const filteredFunds = funds.filter(fund =>
    fund.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    fund.code.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const filteredBonds = bonds.filter(bond =>
    bond.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    bond.symbol.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-blue-900 to-slate-900 py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* 页面标题 */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center mb-8"
        >
          <h1 className="text-4xl font-bold text-white mb-4">
            市场分析
          </h1>
          <p className="text-xl text-blue-200">
            实时行情数据，把握市场脉搏
          </p>
          {/* 数据源状态指示器 */}
          <div className="flex items-center justify-center mt-4 space-x-4">
            {/* 股票数据源状态 */}
            <div className={`flex items-center px-3 py-1 rounded-full text-sm ${
              dataSource === 'api' ? 'bg-green-600/20 text-green-400' : 'bg-yellow-600/20 text-yellow-400'
            }`}>
              <div className={`w-2 h-2 rounded-full mr-2 ${
                dataSource === 'api' ? 'bg-green-400' : 'bg-yellow-400'
              }`}></div>
              股票: {dataSource === 'api' ? '实时数据' : '模拟数据'}
            </div>
            
            {/* 基金数据源状态 */}
            <div className={`flex items-center px-3 py-1 rounded-full text-sm ${
              dataSource === 'api' ? 'bg-green-600/20 text-green-400' : 'bg-yellow-600/20 text-yellow-400'
            }`}>
              <div className={`w-2 h-2 rounded-full mr-2 ${
                dataSource === 'api' ? 'bg-green-400' : 'bg-yellow-400'
              }`}></div>
              基金: {dataSource === 'api' ? '实时数据' : '模拟数据'}
            </div>
            
            {/* 债券数据源状态 */}
            <div className={`flex items-center px-3 py-1 rounded-full text-sm ${
              dataSource === 'api' ? 'bg-green-600/20 text-green-400' : 'bg-yellow-600/20 text-yellow-400'
            }`}>
              <div className={`w-2 h-2 rounded-full mr-2 ${
                dataSource === 'api' ? 'bg-green-400' : 'bg-yellow-400'
              }`}></div>
              债券: {dataSource === 'api' ? '实时数据' : '模拟数据'}
            </div>
            
            {/* 指数数据源状态 */}
            <div className={`flex items-center px-3 py-1 rounded-full text-sm ${
              dataSource === 'api' ? 'bg-green-600/20 text-green-400' : 'bg-yellow-600/20 text-yellow-400'
            }`}>
              <div className={`w-2 h-2 rounded-full mr-2 ${
                dataSource === 'api' ? 'bg-green-400' : 'bg-yellow-400'
              }`}></div>
              指数: {dataSource === 'api' ? '实时数据' : '模拟数据'}
            </div>
          </div>
        </motion.div>

        {/* 市场指数概览 */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8"
        >
          {indices.map((index, i) => (
            <div key={i} className="bg-white/10 backdrop-blur-sm rounded-2xl p-6 border border-white/20">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-bold text-white">{index.name}</h3>
                <Activity className="w-5 h-5 text-blue-400" />
              </div>
              <div className="space-y-2">
                <div className="text-2xl font-bold text-white">
                  {index.value.toLocaleString()}
                </div>
                <div className={`flex items-center ${index.changePercent >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                  {index.changePercent >= 0 ? (
                    <TrendingUp className="w-4 h-4 mr-1" />
                  ) : (
                    <TrendingDown className="w-4 h-4 mr-1" />
                  )}
                  <span className="font-medium">
                    {index.change > 0 ? '+' : ''}{index.change.toFixed(2)} ({index.changePercent > 0 ? '+' : ''}{index.changePercent.toFixed(2)}%)
                  </span>
                </div>
              </div>
            </div>
          ))}
        </motion.div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* 左侧：数据列表 */}
          <div className="lg:col-span-2">
            {/* 控制面板 */}
            <motion.div
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              className="bg-white/10 backdrop-blur-sm rounded-2xl p-6 border border-white/20 mb-6"
            >
              <div className="flex flex-col md:flex-row gap-4 items-center justify-between">
                {/* 标签切换 */}
                <div className="flex bg-white/5 rounded-xl p-1">
                  {[
                    { key: 'stocks', label: '股票', icon: BarChart3 },
                    { key: 'funds', label: '基金', icon: DollarSign },
                    { key: 'bonds', label: '债券', icon: TrendingUp },
                    { key: 'indices', label: '指数', icon: Activity }
                  ].map(({ key, label, icon: Icon }) => (
                    <button
                      key={key}
                      onClick={() => setSelectedTab(key as any)}
                      className={`flex items-center px-4 py-2 rounded-lg transition-all duration-300 ${
                        selectedTab === key
                          ? 'bg-blue-600 text-white'
                          : 'text-gray-300 hover:text-white hover:bg-white/10'
                      }`}
                    >
                      <Icon className="w-4 h-4 mr-2" />
                      {label}
                    </button>
                  ))}
                </div>

                {/* 搜索和筛选 */}
                <div className="flex gap-4 items-center">
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
                    <input
                      type="text"
                      placeholder={selectedTab === 'bonds' ? "搜索债券..." : "搜索股票/基金..."}
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      className="pl-10 pr-4 py-2 bg-white/10 border border-white/20 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                  
                  {selectedTab === 'stocks' && (
                    <select
                      value={sortBy}
                      onChange={(e) => setSortBy(e.target.value as any)}
                      className="px-4 py-2 bg-white/10 border border-white/20 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                    >
                      <option value="changePercent">按涨跌幅</option>
                      <option value="volume">按成交量</option>
                      <option value="marketCap">按市值</option>
                    </select>
                  )}

                  <button
                    onClick={() => setIsRealTime(!isRealTime)}
                    disabled={loading}
                    className={`flex items-center px-4 py-2 rounded-lg transition-all duration-300 ${
                      isRealTime
                        ? 'bg-green-600 text-white'
                        : 'bg-white/10 text-gray-300 hover:text-white'
                    } ${loading ? 'opacity-50 cursor-not-allowed' : ''}`}
                  >
                    <RefreshCw className={`w-4 h-4 mr-2 ${isRealTime || loading ? 'animate-spin' : ''}`} />
                    {loading ? '加载中...' : '实时更新'}
                  </button>
                </div>
              </div>
            </motion.div>

            {/* 数据列表 */}
            <motion.div
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.2 }}
              className="bg-white/10 backdrop-blur-sm rounded-2xl border border-white/20 overflow-hidden"
            >
              <div className="p-6">
                <h3 className="text-xl font-bold text-white mb-4">
                  {selectedTab === 'stocks' ? '股票行情' : 
                   selectedTab === 'funds' ? '基金净值' : 
                   selectedTab === 'bonds' ? '债券行情' : '指数行情'}
                </h3>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-white/5">
                    <tr>
                      <th className="px-6 py-4 text-left text-sm font-medium text-gray-300">名称/代码</th>
                      <th className="px-6 py-4 text-right text-sm font-medium text-gray-300">
                        {selectedTab === 'stocks' ? '价格' : selectedTab === 'bonds' ? '价格' : '净值'}
                      </th>
                      <th className="px-6 py-4 text-right text-sm font-medium text-gray-300">涨跌</th>
                      <th className="px-6 py-4 text-right text-sm font-medium text-gray-300">涨跌幅</th>
                      {selectedTab === 'stocks' && (
                        <>
                          <th className="px-6 py-4 text-right text-sm font-medium text-gray-300">成交量</th>
                          <th className="px-6 py-4 text-right text-sm font-medium text-gray-300">市值</th>
                        </>
                      )}
                      {selectedTab === 'bonds' && (
                        <>
                          <th className="px-6 py-4 text-right text-sm font-medium text-gray-300">收益率</th>
                          <th className="px-6 py-4 text-right text-sm font-medium text-gray-300">评级</th>
                          <th className="px-6 py-4 text-right text-sm font-medium text-gray-300">类型</th>
                        </>
                      )}
                      {selectedTab === 'funds' && (
                        <th className="px-6 py-4 text-right text-sm font-medium text-gray-300">基金类型</th>
                      )}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/10">
                    {selectedTab === 'stocks' && filteredStocks.map((stock, index) => (
                      <motion.tr
                        key={stock.symbol}
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: index * 0.05 }}
                        className="hover:bg-white/5 transition-colors duration-200"
                      >
                        <td className="px-6 py-4">
                          <div>
                            <div className="font-medium text-white">{stock.name}</div>
                            <div className="text-sm text-gray-400">{stock.symbol}</div>
                          </div>
                        </td>
                        <td className="px-6 py-4 text-right text-white font-medium">
                          ¥{stock.price.toFixed(2)}
                        </td>
                        <td className={`px-6 py-4 text-right font-medium ${
                          stock.change >= 0 ? 'text-green-400' : 'text-red-400'
                        }`}>
                          {stock.change > 0 ? '+' : ''}{stock.change.toFixed(2)}
                        </td>
                        <td className={`px-6 py-4 text-right font-medium ${
                          stock.changePercent >= 0 ? 'text-green-400' : 'text-red-400'
                        }`}>
                          {stock.changePercent > 0 ? '+' : ''}{stock.changePercent.toFixed(2)}%
                        </td>
                        <td className="px-6 py-4 text-right text-gray-300">
                          {stock.volume ? (stock.volume / 10000).toFixed(0) + '万' : 'N/A'}
                        </td>
                        <td className="px-6 py-4 text-right text-gray-300">
                          {stock.marketCap ? (stock.marketCap / 100000000).toFixed(0) + '亿' : 'N/A'}
                        </td>
                      </motion.tr>
                    ))}

                    {selectedTab === 'funds' && filteredFunds.map((fund, index) => (
                      <motion.tr
                        key={fund.code}
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: index * 0.05 }}
                        className="hover:bg-white/5 transition-colors duration-200"
                      >
                        <td className="px-6 py-4">
                          <div>
                            <div className="font-medium text-white">{fund.name}</div>
                            <div className="text-sm text-gray-400">{fund.code}</div>
                          </div>
                        </td>
                        <td className="px-6 py-4 text-right text-white font-medium">
                          {fund.nav.toFixed(3)}
                        </td>
                        <td className={`px-6 py-4 text-right font-medium ${
                          fund.change >= 0 ? 'text-green-400' : 'text-red-400'
                        }`}>
                          {fund.change > 0 ? '+' : ''}{fund.change.toFixed(3)}
                        </td>
                        <td className={`px-6 py-4 text-right font-medium ${
                          fund.changePercent >= 0 ? 'text-green-400' : 'text-red-400'
                        }`}>
                          {fund.changePercent > 0 ? '+' : ''}{fund.changePercent.toFixed(2)}%
                        </td>
                        <td className="px-6 py-4 text-right text-gray-300">
                          {fund.type}
                        </td>
                      </motion.tr>
                    ))}

                    {selectedTab === 'bonds' && filteredBonds.map((bond, index) => (
                      <motion.tr
                        key={bond.symbol}
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: index * 0.05 }}
                        className="hover:bg-white/5 transition-colors duration-200"
                      >
                        <td className="px-6 py-4">
                          <div>
                            <div className="font-medium text-white">{bond.name}</div>
                            <div className="text-sm text-gray-400">{bond.symbol}</div>
                          </div>
                        </td>
                        <td className="px-6 py-4 text-right text-white font-medium">
                          ¥{bond.price.toFixed(2)}
                        </td>
                        <td className={`px-6 py-4 text-right font-medium ${
                          bond.change >= 0 ? 'text-green-400' : 'text-red-400'
                        }`}>
                          {bond.change > 0 ? '+' : ''}{bond.change.toFixed(2)}
                        </td>
                        <td className={`px-6 py-4 text-right font-medium ${
                          bond.changePercent >= 0 ? 'text-green-400' : 'text-red-400'
                        }`}>
                          {bond.changePercent > 0 ? '+' : ''}{bond.changePercent.toFixed(2)}%
                        </td>
                        <td className="px-6 py-4 text-right text-gray-300">
                          {bond.yield.toFixed(2)}%
                        </td>
                        <td className="px-6 py-4 text-right text-gray-300">
                          <span className={`px-2 py-1 rounded text-xs ${
                            bond.rating.startsWith('AAA') ? 'bg-green-600/20 text-green-400' :
                            bond.rating.startsWith('AA') ? 'bg-blue-600/20 text-blue-400' :
                            bond.rating.startsWith('A') ? 'bg-yellow-600/20 text-yellow-400' :
                            'bg-gray-600/20 text-gray-400'
                          }`}>
                            {bond.rating}
                          </span>
                        </td>
                        <td className="px-6 py-4 text-right text-gray-300">
                          {bond.type}
                        </td>
                      </motion.tr>
                    ))}

                    {selectedTab === 'indices' && indices.map((index, i) => (
                      <motion.tr
                        key={index.name}
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: i * 0.05 }}
                        className="hover:bg-white/5 transition-colors duration-200"
                      >
                        <td className="px-6 py-4">
                          <div>
                            <div className="font-medium text-white">{index.name}</div>
                            <div className="text-sm text-gray-400">{index.name}</div>
                          </div>
                        </td>
                        <td className="px-6 py-4 text-right text-white font-medium">
                          {index.value.toLocaleString()}
                        </td>
                        <td className={`px-6 py-4 text-right font-medium ${
                          index.change >= 0 ? 'text-green-400' : 'text-red-400'
                        }`}>
                          {index.change > 0 ? '+' : ''}{index.change.toFixed(2)}
                        </td>
                        <td className={`px-6 py-4 text-right font-medium ${
                          index.changePercent >= 0 ? 'text-green-400' : 'text-red-400'
                        }`}>
                          {index.changePercent > 0 ? '+' : ''}{index.changePercent.toFixed(2)}%
                        </td>
                      </motion.tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </motion.div>
          </div>

          {/* 右侧：图表分析 */}
          <div className="space-y-6">
            {/* 价格走势图 */}
            <motion.div
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              className="bg-white/10 backdrop-blur-sm rounded-2xl p-6 border border-white/20"
            >
              <h3 className="text-xl font-bold text-white mb-6">价格走势</h3>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={kLineData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.1)" />
                    <XAxis dataKey="date" stroke="#94A3B8" fontSize={12} />
                    <YAxis stroke="#94A3B8" fontSize={12} />
                    <Tooltip 
                      contentStyle={{
                        backgroundColor: 'rgba(15, 23, 42, 0.9)',
                        border: '1px solid rgba(59, 130, 246, 0.3)',
                        borderRadius: '8px',
                        color: 'white'
                      }}
                    />
                    <Line 
                      type="monotone" 
                      dataKey="price" 
                      stroke="#3B82F6" 
                      strokeWidth={2}
                      dot={{ fill: '#3B82F6', strokeWidth: 2, r: 3 }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </motion.div>

            {/* 成交量图 */}
            <motion.div
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.2 }}
              className="bg-white/10 backdrop-blur-sm rounded-2xl p-6 border border-white/20"
            >
              <h3 className="text-xl font-bold text-white mb-6">成交量</h3>
              <div className="h-48">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={kLineData.slice(-10)}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.1)" />
                    <XAxis dataKey="date" stroke="#94A3B8" fontSize={12} />
                    <YAxis stroke="#94A3B8" fontSize={12} />
                    <Tooltip 
                      contentStyle={{
                        backgroundColor: 'rgba(15, 23, 42, 0.9)',
                        border: '1px solid rgba(59, 130, 246, 0.3)',
                        borderRadius: '8px',
                        color: 'white'
                      }}
                    />
                    <Bar dataKey="volume" fill="#10B981" />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </motion.div>

            {/* 市场统计 */}
            <motion.div
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.4 }}
              className="bg-white/10 backdrop-blur-sm rounded-2xl p-6 border border-white/20"
            >
              <h3 className="text-xl font-bold text-white mb-6">市场统计</h3>
              <div className="space-y-4">
                <div className="flex justify-between items-center">
                  <span className="text-gray-300">上涨家数</span>
                  <span className="text-green-400 font-bold">
                    {stocks.filter(s => s.changePercent > 0).length}
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-gray-300">下跌家数</span>
                  <span className="text-red-400 font-bold">
                    {stocks.filter(s => s.changePercent < 0).length}
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-gray-300">平盘家数</span>
                  <span className="text-gray-400 font-bold">
                    {stocks.filter(s => s.changePercent === 0).length}
                  </span>
                </div>
                <div className="border-t border-white/20 pt-4">
                  <div className="flex justify-between items-center">
                    <span className="text-gray-300">总成交额</span>
                    <span className="text-blue-400 font-bold">
                      {(stocks.reduce((sum, s) => sum + s.volume * s.price, 0) / 100000000).toFixed(0)}亿
                    </span>
                  </div>
                </div>
              </div>
            </motion.div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default MarketAnalysis;