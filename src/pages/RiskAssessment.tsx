import { useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useRiskStore, RiskLevel } from '@/store/riskStore';
import { Shield, TrendingUp, AlertTriangle, Zap, ArrowRight, ArrowLeft } from 'lucide-react';
import { toast } from 'sonner';

const riskLevels = [
  {
    level: 'conservative' as RiskLevel,
    title: '保守型',
    icon: <Shield className="h-8 w-8" />,
    description: '追求稳定收益，风险承受能力较低',
    maxLoss: 0.05,
    expectedReturn: 0.10,
    color: 'bg-green-500',
    bgColor: 'bg-green-50',
    borderColor: 'border-green-200'
  },
  {
    level: 'moderate' as RiskLevel,
    title: '稳健型',
    icon: <TrendingUp className="h-8 w-8" />,
    description: '平衡风险与收益，适度承担风险',
    maxLoss: 0.10,
    expectedReturn: 0.20,
    color: 'bg-blue-500',
    bgColor: 'bg-blue-50',
    borderColor: 'border-blue-200'
  },
  {
    level: 'aggressive' as RiskLevel,
    title: '积极型',
    icon: <AlertTriangle className="h-8 w-8" />,
    description: '追求较高收益，能承担较大风险',
    maxLoss: 0.20,
    expectedReturn: 0.40,
    color: 'bg-orange-500',
    bgColor: 'bg-orange-50',
    borderColor: 'border-orange-200'
  },
  {
    level: 'speculative' as RiskLevel,
    title: '激进型',
    icon: <Zap className="h-8 w-8" />,
    description: '追求最高收益，能承担高风险',
    maxLoss: 0.30,
    expectedReturn: 0.60,
    color: 'bg-red-500',
    bgColor: 'bg-red-50',
    borderColor: 'border-red-200'
  }
];

const questions = [
  {
    question: '您的投资经验如何？',
    options: [
      { text: '没有投资经验', score: 1 },
      { text: '1-3年投资经验', score: 2 },
      { text: '3-5年投资经验', score: 3 },
      { text: '5年以上投资经验', score: 4 }
    ]
  },
  {
    question: '如果您的投资在短期内下跌20%，您会？',
    options: [
      { text: '立即卖出止损', score: 1 },
      { text: '观望等待回升', score: 2 },
      { text: '适当加仓', score: 3 },
      { text: '大幅加仓抄底', score: 4 }
    ]
  },
  {
    question: '您的投资目标是什么？',
    options: [
      { text: '保值增值，稳定收益', score: 1 },
      { text: '跑赢通胀，适度增长', score: 2 },
      { text: '获得较高收益', score: 3 },
      { text: '追求最大收益', score: 4 }
    ]
  },
  {
    question: '您的投资期限通常是？',
    options: [
      { text: '1年以内', score: 1 },
      { text: '1-3年', score: 2 },
      { text: '3-5年', score: 3 },
      { text: '5年以上', score: 4 }
    ]
  }
];

export default function RiskAssessment() {
  const [step, setStep] = useState(1);
  const [selectedLevel, setSelectedLevel] = useState<RiskLevel | null>(null);
  const [customMaxLoss, setCustomMaxLoss] = useState(0.1);
  const [customExpectedReturn, setCustomExpectedReturn] = useState(0.08);
  const [answers, setAnswers] = useState<number[]>([]);
  const navigate = useNavigate();
  const { setRiskLevel, setMaxLoss, setExpectedReturn, setAnswers: saveAnswers, saveAssessment } = useRiskStore();
  
  // 用于防止无限循环的标志
  const isUpdatingRef = useRef(false);

  // 风险收益联动计算函数
  const calculateExpectedReturnFromRisk = (maxLoss: number): number => {
    // 简单的2倍关系：期望年化收益率 = 最大可承受亏损比例 × 2
    const expectedReturn = maxLoss * 2;
    
    // 确保在合理范围内 (2% - 100%)
    return Math.max(0.02, Math.min(1.0, expectedReturn));
  };

  const calculateMaxLossFromReturn = (expectedReturn: number): number => {
    // 反向计算：最大亏损比例 = 期望年化收益率 ÷ 2
    const maxLoss = expectedReturn / 2;
    
    // 确保在合理范围内 (1% - 50%)，因为期望收益率最高100%，所以最大亏损比例最高50%
    return Math.max(0.01, Math.min(0.50, maxLoss));
  };

  // 处理最大亏损比例变化
  const handleMaxLossChange = (newMaxLoss: number) => {
    if (isUpdatingRef.current) return;
    
    isUpdatingRef.current = true;
    setCustomMaxLoss(newMaxLoss);
    
    // 自动调整期望收益率
    const newExpectedReturn = calculateExpectedReturnFromRisk(newMaxLoss);
    setCustomExpectedReturn(newExpectedReturn);
    
    setTimeout(() => {
      isUpdatingRef.current = false;
    }, 0);
  };

  // 处理期望收益率变化
  const handleExpectedReturnChange = (newExpectedReturn: number) => {
    if (isUpdatingRef.current) return;
    
    isUpdatingRef.current = true;
    setCustomExpectedReturn(newExpectedReturn);
    
    // 自动调整最大亏损比例
    const newMaxLoss = calculateMaxLossFromReturn(newExpectedReturn);
    setCustomMaxLoss(newMaxLoss);
    
    setTimeout(() => {
      isUpdatingRef.current = false;
    }, 0);
  };

  const handleLevelSelect = (level: RiskLevel) => {
    setSelectedLevel(level);
    const selectedRisk = riskLevels.find(r => r.level === level);
    if (selectedRisk) {
      setCustomMaxLoss(selectedRisk.maxLoss);
      setCustomExpectedReturn(selectedRisk.expectedReturn);
    }
  };

  const handleAnswerSelect = (questionIndex: number, score: number) => {
    const newAnswers = [...answers];
    newAnswers[questionIndex] = score;
    setAnswers(newAnswers);
  };

  const calculateRiskFromAnswers = () => {
    const totalScore = answers.reduce((sum, score) => sum + score, 0);
    const avgScore = totalScore / answers.length;
    
    if (avgScore <= 1.5) return 'conservative';
    if (avgScore <= 2.5) return 'moderate';
    if (avgScore <= 3.5) return 'aggressive';
    return 'speculative';
  };

  const handleSubmit = () => {
    if (!selectedLevel) {
      toast.error('请选择风险等级');
      return;
    }

    if (answers.length !== questions.length) {
      toast.error('请完成所有问题');
      return;
    }

    const assessment = {
      riskLevel: selectedLevel,
      maxLoss: customMaxLoss,
      expectedReturn: customExpectedReturn,
      answers
    };

    saveAssessment(assessment);
    toast.success('风险评估完成！');
    navigate('/portfolio');
  };

  const nextStep = () => {
    if (step === 1 && !selectedLevel) {
      toast.error('请选择风险等级');
      return;
    }
    setStep(step + 1);
  };

  const prevStep = () => {
    setStep(step - 1);
  };

  return (
    <div className="min-h-screen bg-gray-50 py-12">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Progress Bar */}
        <div className="mb-8">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-medium text-gray-600">评估进度</span>
            <span className="text-sm font-medium text-gray-600">{step}/3</span>
          </div>
          <div className="w-full bg-gray-200 rounded-full h-2">
            <div 
              className="bg-blue-600 h-2 rounded-full transition-all duration-300"
              style={{ width: `${(step / 3) * 100}%` }}
            />
          </div>
        </div>

        {/* Step 1: Risk Level Selection */}
        {step === 1 && (
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            className="bg-white rounded-lg shadow-lg p-8"
          >
            <h2 className="text-3xl font-bold text-gray-900 mb-6 text-center">
              选择您的风险等级
            </h2>
            <p className="text-gray-600 text-center mb-8">
              请根据您的投资偏好和风险承受能力选择合适的风险等级
            </p>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {riskLevels.map((risk) => (
                <motion.div
                  key={risk.level}
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={() => handleLevelSelect(risk.level)}
                  className={`p-6 rounded-lg border-2 cursor-pointer transition-all duration-200 ${
                    selectedLevel === risk.level
                      ? `${risk.borderColor} ${risk.bgColor} border-2`
                      : 'border-gray-200 hover:border-gray-300'
                  }`}
                >
                  <div className="flex items-center mb-4">
                    <div className={`${risk.color} text-white p-2 rounded-lg mr-4`}>
                      {risk.icon}
                    </div>
                    <h3 className="text-xl font-semibold text-gray-900">
                      {risk.title}
                    </h3>
                  </div>
                  <p className="text-gray-600 mb-4">{risk.description}</p>
                  <div className="space-y-2 text-sm">
                    <div className="flex justify-between">
                      <span className="text-gray-500">最大可承受亏损:</span>
                      <span className="font-medium">{(risk.maxLoss * 100).toFixed(0)}%</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-500">期望年化收益:</span>
                      <span className="font-medium">{(risk.expectedReturn * 100).toFixed(0)}%</span>
                    </div>
                  </div>
                </motion.div>
              ))}
            </div>
          </motion.div>
        )}

        {/* Step 2: Custom Parameters */}
        {step === 2 && (
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            className="bg-white rounded-lg shadow-lg p-8"
          >
            <h2 className="text-3xl font-bold text-gray-900 mb-6 text-center">
              调整投资参数
            </h2>
            <p className="text-gray-600 text-center mb-8">
              您可以根据个人情况微调投资参数
            </p>

            <div className="max-w-2xl mx-auto space-y-8">
              <div>
                <label className="block text-lg font-medium text-gray-700 mb-4">
                  最大可承受亏损比例: {(customMaxLoss * 100).toFixed(1)}%
                </label>
                <input
                  type="range"
                  min="0.01"
                  max="0.5"
                  step="0.01"
                  value={customMaxLoss}
                  onChange={(e) => handleMaxLossChange(parseFloat(e.target.value))}
                  className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer slider"
                />
                <div className="flex justify-between text-sm text-gray-500 mt-2">
                  <span>1%</span>
                  <span>50%</span>
                </div>
              </div>

              <div>
                <label className="block text-lg font-medium text-gray-700 mb-4">
                  期望年化收益率: {(customExpectedReturn * 100).toFixed(1)}%
                </label>
                <input
                  type="range"
                  min="0.02"
                  max="1.0"
                  step="0.01"
                  value={customExpectedReturn}
                  onChange={(e) => handleExpectedReturnChange(parseFloat(e.target.value))}
                  className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer slider"
                />
                <div className="flex justify-between text-sm text-gray-500 mt-2">
                  <span>2%</span>
                  <span>100%</span>
                </div>
              </div>

              <div className="bg-blue-50 p-4 rounded-lg">
                <p className="text-sm text-blue-800">
                  <strong>提示:</strong> 更高的期望收益通常伴随更高的风险。拖动任一滑块时，另一个参数会自动调整以保持风险收益的合理匹配。
                </p>
              </div>
            </div>
          </motion.div>
        )}

        {/* Step 3: Questionnaire */}
        {step === 3 && (
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            className="bg-white rounded-lg shadow-lg p-8"
          >
            <h2 className="text-3xl font-bold text-gray-900 mb-6 text-center">
              风险评估问卷
            </h2>
            <p className="text-gray-600 text-center mb-8">
              请回答以下问题，帮助我们更好地了解您的投资偏好
            </p>

            <div className="max-w-2xl mx-auto space-y-8">
              {questions.map((q, qIndex) => (
                <div key={qIndex} className="border-b border-gray-200 pb-6">
                  <h3 className="text-lg font-medium text-gray-900 mb-4">
                    {qIndex + 1}. {q.question}
                  </h3>
                  <div className="space-y-2">
                    {q.options.map((option, oIndex) => (
                      <label
                        key={oIndex}
                        className="flex items-center p-3 rounded-lg hover:bg-gray-50 cursor-pointer"
                      >
                        <input
                          type="radio"
                          name={`question-${qIndex}`}
                          value={option.score}
                          checked={answers[qIndex] === option.score}
                          onChange={() => handleAnswerSelect(qIndex, option.score)}
                          className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300"
                        />
                        <span className="ml-3 text-gray-700">{option.text}</span>
                      </label>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </motion.div>
        )}

        {/* Navigation Buttons */}
        <div className="flex justify-between mt-8">
          <button
            onClick={prevStep}
            disabled={step === 1}
            className="flex items-center px-6 py-3 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors duration-200"
          >
            <ArrowLeft className="h-5 w-5 mr-2" />
            上一步
          </button>

          {step < 3 ? (
            <button
              onClick={nextStep}
              className="flex items-center px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors duration-200"
            >
              下一步
              <ArrowRight className="h-5 w-5 ml-2" />
            </button>
          ) : (
            <button
              onClick={handleSubmit}
              className="flex items-center px-6 py-3 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors duration-200"
            >
              完成评估
              <ArrowRight className="h-5 w-5 ml-2" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}