import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LineChart, Line } from 'recharts';
import { TrendingUp, TrendingDown, DollarSign, Target, Shield, Award, ArrowRight, RefreshCw, AlertCircle } from 'lucide-react';
import { useRiskStore } from '../store/riskStore';
import { useAuthStore } from '../store/authStore';
import { dataService, type PortfolioRecommendation } from '../services/dataService';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';

const Portfolio: React.FC = () => {
  const { user } = useAuthStore();
  const { riskLevel, maxLoss, expectedReturn } = useRiskStore();
  const navigate = useNavigate();
  const [portfolio, setPortfolio] = useState<PortfolioRecommendation | null>(null);
  const [loading, setLoading] = useState(false);
  const [dataSource, setDataSource] = useState<'api' | 'mock'>('mock');

  useEffect(() => {
    if (!user) {
      toast.error('请先登录');
      navigate('/login');
      return;
    }

    // 检查是否有完整的风险评估数据
    const { assessment } = useRiskStore.getState();
    if (!assessment || !assessment.riskLevel) {
      toast.error('请先完成风险评估');
      navigate('/risk-assessment');
      return;
    }

    generatePortfolio();
  }, [user, navigate]);

  const generatePortfolio = async () => {
    setLoading(true);
    try {
      const { assessment } = useRiskStore.getState();
      if (assessment) {
        // 使用数据服务生成投资组合推荐
        const recommendation = await dataService.generatePortfolioRecommendation(
          assessment.riskLevel, 
          assessment.maxLoss, 
          assessment.expectedReturn
        );
        
        setPortfolio(recommendation);
        
        // 添加调试信息
        console.log('生成的投资组合推荐:', recommendation);
        console.log('推荐标的数量:', recommendation.recommendations.length);
        console.log('推荐标的详情:', recommendation.recommendations.map(item => ({
          name: item.name,
          type: item.type,
          weight: item.weight
        })));
        
        // 获取数据源状态
        const status = dataService.getDataSourceStatus();
        setDataSource(status.apiAvailable ? 'api' : 'mock');
        
        if (status.apiAvailable) {
          toast.success('投资组合已生成（使用实时数据）');
        } else {
          toast.success('投资组合已生成（使用模拟数据）');
        }
      } else {
        toast.error('风险评估数据丢失，请重新评估');
        navigate('/risk-assessment');
      }
    } catch (error) {
      console.error('Failed to generate portfolio:', error);
      toast.error('生成投资组合失败，请重试');
    } finally {
      setLoading(false);
    }
  };

  if (!portfolio && !loading) {
    return null;
  }

  const allocationData = portfolio ? [
    { name: '股票', value: portfolio.allocation.stocks, color: '#3B82F6' },
    { name: '债券', value: portfolio.allocation.bonds, color: '#10B981' },
    { name: '基金', value: portfolio.allocation.funds, color: '#F59E0B' },
    { name: '现金', value: portfolio.allocation.cash, color: '#6B7280' }
  ] : [];

  const performanceData = [
    { month: '1月', return: 2.1 },
    { month: '2月', return: -0.8 },
    { month: '3月', return: 3.2 },
    { month: '4月', return: 1.5 },
    { month: '5月', return: 2.8 },
    { month: '6月', return: 1.2 }
  ];

  const riskReturnData = portfolio ? portfolio.recommendations.map(item => ({
    name: item.name,
    risk: item.riskLevel,
    return: item.expectedReturn * 100,
    weight: item.weight * 100
  })) : [];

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
            智能投资组合
          </h1>
          <p className="text-xl text-blue-200">
            基于您的风险偏好，为您量身定制的投资方案
          </p>
          {/* 数据源状态指示器 */}
          {portfolio && (
            <div className="flex items-center justify-center mt-4">
              <div className={`flex items-center px-3 py-1 rounded-full text-sm font-medium ${
                dataSource === 'api' 
                  ? 'bg-green-500/20 text-green-400 border border-green-500/30' 
                  : 'bg-yellow-500/20 text-yellow-400 border border-yellow-500/30'
              }`}>
                <div className={`w-2 h-2 rounded-full mr-2 ${
                  dataSource === 'api' ? 'bg-green-400' : 'bg-yellow-400'
                }`} />
                {dataSource === 'api' ? '实时数据' : '模拟数据'}
              </div>
            </div>
          )}
        </motion.div>

        {loading ? (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="flex flex-col items-center justify-center py-20"
          >
            <RefreshCw className="w-12 h-12 text-blue-400 animate-spin mb-4" />
            <p className="text-xl text-white">正在生成您的专属投资组合...</p>
          </motion.div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* 左侧：组合概览 */}
            <div className="lg:col-span-2 space-y-6">
              {/* 资产配置饼图 */}
              <motion.div
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                className="bg-white/10 backdrop-blur-sm rounded-2xl p-6 border border-white/20"
              >
                <h3 className="text-2xl font-bold text-white mb-6 flex items-center">
                  <Target className="w-6 h-6 mr-2 text-blue-400" />
                  资产配置方案
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="h-80">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={allocationData}
                          cx="50%"
                          cy="50%"
                          innerRadius={60}
                          outerRadius={120}
                          paddingAngle={5}
                          dataKey="value"
                        >
                          {allocationData.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={entry.color} />
                          ))}
                        </Pie>
                        <Tooltip 
                          formatter={(value) => [`${value}%`, '配置比例']}
                          contentStyle={{
                            backgroundColor: 'rgba(15, 23, 42, 0.9)',
                            border: '1px solid rgba(59, 130, 246, 0.3)',
                            borderRadius: '8px',
                            color: 'white'
                          }}
                        />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                  <div className="space-y-4">
                    {allocationData.map((item, index) => (
                      <div key={index} className="flex items-center justify-between">
                        <div className="flex items-center">
                          <div 
                            className="w-4 h-4 rounded-full mr-3"
                            style={{ backgroundColor: item.color }}
                          />
                          <span className="text-white font-medium">{item.name}</span>
                        </div>
                        <span className="text-blue-200 font-bold">{item.value}%</span>
                      </div>
                    ))}
                  </div>
                </div>
              </motion.div>

              {/* 推荐标的列表 */}
              <motion.div
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.2 }}
                className="bg-white/10 backdrop-blur-sm rounded-2xl p-6 border border-white/20"
              >
                <h3 className="text-2xl font-bold text-white mb-6 flex items-center">
                  <Award className="w-6 h-6 mr-2 text-yellow-400" />
                  推荐投资标的
                </h3>
                <div className="space-y-4">
                  {portfolio?.recommendations.map((item, index) => {
                    // 添加调试信息
                    console.log(`推荐标的 ${index + 1}:`, {
                      name: item.name,
                      symbol: item.symbol,
                      type: item.type,
                      weight: item.weight
                    });
                    
                    return (
                    <motion.div
                      key={index}
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: index * 0.1 }}
                      className="bg-white/5 rounded-xl p-4 border border-white/10 hover:bg-white/10 transition-all duration-300"
                    >
                      <div className="flex items-center justify-between mb-3">
                        <div>
                          <h4 className="text-lg font-bold text-white">{item.name}</h4>
                          <div className="flex items-center space-x-2">
                            <p className="text-blue-200 text-sm">{item.symbol}</p>
                            <span className={`px-2 py-1 rounded text-xs font-medium ${
                              item.type === 'stock' ? 'bg-blue-600/20 text-blue-400' :
                              item.type === 'bond' ? 'bg-green-600/20 text-green-400' :
                              item.type === 'fund' ? 'bg-yellow-600/20 text-yellow-400' :
                              'bg-gray-600/20 text-gray-400'
                            }`}>
                              {item.type === 'stock' ? '股票' : 
                               item.type === 'bond' ? '债券' : 
                               item.type === 'fund' ? '基金' : '其他'}
                            </span>
                          </div>
                        </div>
                        <div className="text-right">
                          <div className="text-2xl font-bold text-yellow-400">
                            {(item.weight * 100).toFixed(1)}%
                          </div>
                          <div className="text-sm text-gray-300">配置权重</div>
                        </div>
                      </div>
                      <div className="grid grid-cols-2 gap-4 mb-3">
                        <div className="flex items-center">
                          <TrendingUp className="w-4 h-4 text-green-400 mr-2" />
                          <span className="text-sm text-gray-300">预期年化收益: </span>
                          <span className="text-green-400 font-medium ml-1">
                            {(item.expectedReturn * 100).toFixed(1)}%
                          </span>
                        </div>
                        <div className="flex items-center">
                          <Shield className="w-4 h-4 text-blue-400 mr-2" />
                          <span className="text-sm text-gray-300">风险等级: </span>
                          <span className="text-blue-400 font-medium ml-1">
                            {item.riskLevel}/5
                          </span>
                        </div>
                      </div>
                      <p className="text-gray-300 text-sm">{item.reason}</p>
                    </motion.div>
                    );
                  })}
                </div>
              </motion.div>

              {/* 风险收益散点图 */}
              <motion.div
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.4 }}
                className="bg-white/10 backdrop-blur-sm rounded-2xl p-6 border border-white/20"
              >
                <h3 className="text-2xl font-bold text-white mb-6">风险收益分析</h3>
                <div className="h-80">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={riskReturnData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.1)" />
                      <XAxis 
                        dataKey="name" 
                        stroke="#94A3B8"
                        fontSize={12}
                        angle={-45}
                        textAnchor="end"
                        height={80}
                      />
                      <YAxis stroke="#94A3B8" />
                      <Tooltip 
                        contentStyle={{
                          backgroundColor: 'rgba(15, 23, 42, 0.9)',
                          border: '1px solid rgba(59, 130, 246, 0.3)',
                          borderRadius: '8px',
                          color: 'white'
                        }}
                      />
                      <Bar dataKey="return" fill="#3B82F6" name="预期收益(%)" />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </motion.div>
            </div>

            {/* 右侧：组合指标 */}
            <div className="space-y-6">
              {/* 组合指标卡片 */}
              <motion.div
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                className="bg-white/10 backdrop-blur-sm rounded-2xl p-6 border border-white/20"
              >
                <h3 className="text-xl font-bold text-white mb-6">组合指标</h3>
                <div className="space-y-4">
                  <div className="flex items-center justify-between p-4 bg-white/5 rounded-xl">
                    <div className="flex items-center">
                      <TrendingUp className="w-5 h-5 text-green-400 mr-3" />
                      <span className="text-gray-300">预期年化收益</span>
                    </div>
                    <span className="text-2xl font-bold text-green-400">
                      {portfolio ? (portfolio.expectedReturn * 100).toFixed(1) : '0'}%
                    </span>
                  </div>
                  <div className="flex items-center justify-between p-4 bg-white/5 rounded-xl">
                    <div className="flex items-center">
                      <Shield className="w-5 h-5 text-blue-400 mr-3" />
                      <span className="text-gray-300">风险评分</span>
                    </div>
                    <span className="text-2xl font-bold text-blue-400">
                      {portfolio ? portfolio.riskScore.toFixed(1) : '0'}/5
                    </span>
                  </div>
                  <div className="flex items-center justify-between p-4 bg-white/5 rounded-xl">
                    <div className="flex items-center">
                      <TrendingDown className="w-5 h-5 text-red-400 mr-3" />
                      <span className="text-gray-300">预期最大回撤</span>
                    </div>
                    <span className="text-2xl font-bold text-red-400">
                      {portfolio ? (portfolio.maxDrawdown * 100).toFixed(1) : '0'}%
                    </span>
                  </div>
                  <div className="flex items-center justify-between p-4 bg-white/5 rounded-xl">
                    <div className="flex items-center">
                      <Award className="w-5 h-5 text-yellow-400 mr-3" />
                      <span className="text-gray-300">夏普比率</span>
                    </div>
                    <span className="text-2xl font-bold text-yellow-400">
                      {portfolio ? portfolio.sharpeRatio.toFixed(2) : '0'}
                    </span>
                  </div>
                </div>
              </motion.div>

              {/* 历史表现 */}
              <motion.div
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.2 }}
                className="bg-white/10 backdrop-blur-sm rounded-2xl p-6 border border-white/20"
              >
                <h3 className="text-xl font-bold text-white mb-6">模拟历史表现</h3>
                <div className="h-60">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={performanceData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.1)" />
                      <XAxis dataKey="month" stroke="#94A3B8" />
                      <YAxis stroke="#94A3B8" />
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
                        dataKey="return" 
                        stroke="#3B82F6" 
                        strokeWidth={3}
                        dot={{ fill: '#3B82F6', strokeWidth: 2, r: 4 }}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </motion.div>

              {/* 操作按钮 */}
              <motion.div
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.4 }}
                className="space-y-4"
              >
                <button
                  onClick={generatePortfolio}
                  disabled={loading}
                  className="w-full bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 text-white font-bold py-4 px-6 rounded-xl transition-all duration-300 flex items-center justify-center disabled:opacity-50"
                >
                  <RefreshCw className={`w-5 h-5 mr-2 ${loading ? 'animate-spin' : ''}`} />
                  重新生成组合
                </button>
                <button
                  onClick={() => navigate('/market-analysis')}
                  className="w-full bg-gradient-to-r from-yellow-600 to-yellow-700 hover:from-yellow-700 hover:to-yellow-800 text-white font-bold py-4 px-6 rounded-xl transition-all duration-300 flex items-center justify-center"
                >
                  查看市场分析
                  <ArrowRight className="w-5 h-5 ml-2" />
                </button>
              </motion.div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default Portfolio;