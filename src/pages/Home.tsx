import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { TrendingUp, Shield, BarChart3, Target, ArrowRight, CheckCircle } from "lucide-react";

export default function Home() {
  const features = [
    {
      icon: <TrendingUp className="h-8 w-8" />,
      title: "实时市场分析",
      description: "基于最新市场数据，提供动态投资建议"
    },
    {
      icon: <Shield className="h-8 w-8" />,
      title: "风险评估",
      description: "科学评估您的风险承受能力，制定个性化策略"
    },
    {
      icon: <BarChart3 className="h-8 w-8" />,
      title: "智能配置",
      description: "AI算法优化资产配置，最大化收益潜力"
    },
    {
      icon: <Target className="h-8 w-8" />,
      title: "精准推荐",
      description: "基于您的风险偏好，推荐最适合的投资产品"
    }
  ];

  const benefits = [
    "基于实时数据的动态投资建议",
    "科学的风险评估体系",
    "个性化的资产配置方案",
    "专业的投资组合分析",
    "简单易用的操作界面"
  ];

  return (
    <div className="min-h-screen">
      {/* Hero Section */}
      <section className="bg-gradient-to-br from-blue-900 via-blue-800 to-blue-700 text-white py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center">
            <motion.h1 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8 }}
              className="text-5xl md:text-6xl font-bold mb-6"
            >
              选股小智
            </motion.h1>
            <motion.p 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8, delay: 0.2 }}
              className="text-xl md:text-2xl mb-4 text-blue-100"
            >
              动态股票推荐配置助手
            </motion.p>
            <motion.p 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8, delay: 0.4 }}
              className="text-lg mb-8 text-blue-200 max-w-3xl mx-auto"
            >
              基于实时市场行情数据的智能投顾平台，为您提供个性化的投资组合推荐和专业的资产配置建议
            </motion.p>
            <motion.div 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8, delay: 0.6 }}
              className="flex flex-col sm:flex-row gap-4 justify-center"
            >
              <Link
                to="/risk-assessment"
                className="bg-yellow-500 hover:bg-yellow-400 text-blue-900 font-bold py-4 px-8 rounded-lg text-lg transition-all duration-300 transform hover:scale-105 flex items-center justify-center"
              >
                开始投资评估
                <ArrowRight className="ml-2 h-5 w-5" />
              </Link>
              <Link
                to="/market-analysis"
                className="border-2 border-white text-white hover:bg-white hover:text-blue-900 font-bold py-4 px-8 rounded-lg text-lg transition-all duration-300 flex items-center justify-center"
              >
                查看市场分析
              </Link>
            </motion.div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-20 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-4xl font-bold text-gray-900 mb-4">核心功能</h2>
            <p className="text-xl text-gray-600 max-w-3xl mx-auto">
              利用先进的AI算法和实时市场数据，为您提供专业的投资决策支持
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
            {features.map((feature, index) => (
              <motion.div
                key={index}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6, delay: index * 0.1 }}
                className="text-center p-6 rounded-xl bg-gray-50 hover:bg-blue-50 transition-colors duration-300"
              >
                <div className="text-blue-800 mb-4 flex justify-center">
                  {feature.icon}
                </div>
                <h3 className="text-xl font-semibold text-gray-900 mb-2">
                  {feature.title}
                </h3>
                <p className="text-gray-600">
                  {feature.description}
                </p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Benefits Section */}
      <section className="py-20 bg-gray-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
            <div>
              <h2 className="text-4xl font-bold text-gray-900 mb-6">
                为什么选择选股小智？
              </h2>
              <p className="text-lg text-gray-600 mb-8">
                我们结合了最新的金融科技和专业的投资理念，为个人投资者提供机构级别的投资服务。
              </p>
              <ul className="space-y-4">
                {benefits.map((benefit, index) => (
                  <motion.li
                    key={index}
                    initial={{ opacity: 0, x: -20 }}
                    whileInView={{ opacity: 1, x: 0 }}
                    transition={{ duration: 0.6, delay: index * 0.1 }}
                    className="flex items-center"
                  >
                    <CheckCircle className="h-6 w-6 text-green-500 mr-3 flex-shrink-0" />
                    <span className="text-gray-700">{benefit}</span>
                  </motion.li>
                ))}
              </ul>
            </div>
            <div className="relative">
              <div className="bg-gradient-to-br from-blue-800 to-blue-600 rounded-2xl p-8 text-white">
                <h3 className="text-2xl font-bold mb-4">立即开始</h3>
                <p className="text-blue-100 mb-6">
                  只需3分钟完成风险评估，即可获得专属的投资组合推荐
                </p>
                <Link
                  to="/register"
                  className="bg-yellow-500 hover:bg-yellow-400 text-blue-900 font-bold py-3 px-6 rounded-lg transition-colors duration-300 inline-block"
                >
                  免费注册
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20 bg-blue-900 text-white">
        <div className="max-w-4xl mx-auto text-center px-4 sm:px-6 lg:px-8">
          <h2 className="text-4xl font-bold mb-6">
            开启您的智能投资之旅
          </h2>
          <p className="text-xl text-blue-100 mb-8">
            加入数千名用户，体验专业的AI投资顾问服务
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link
              to="/risk-assessment"
              className="bg-yellow-500 hover:bg-yellow-400 text-blue-900 font-bold py-4 px-8 rounded-lg text-lg transition-all duration-300 transform hover:scale-105"
            >
              开始风险评估
            </Link>
            <Link
              to="/portfolio"
              className="border-2 border-white text-white hover:bg-white hover:text-blue-900 font-bold py-4 px-8 rounded-lg text-lg transition-all duration-300"
            >
              查看投资组合
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}