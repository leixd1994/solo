import { create } from 'zustand';

export type RiskLevel = 'conservative' | 'moderate' | 'aggressive' | 'speculative';

interface RiskAssessment {
  riskLevel: RiskLevel;
  maxLoss: number; // 0-1 (百分比)
  expectedReturn: number; // 0-1 (百分比)
  answers: number[]; // 问卷答案
}

interface RiskState {
  assessment: RiskAssessment | null;
  riskLevel: RiskLevel | null;
  maxLoss: number;
  expectedReturn: number;
  setRiskLevel: (level: RiskLevel) => void;
  setMaxLoss: (loss: number) => void;
  setExpectedReturn: (returnRate: number) => void;
  setAnswers: (answers: number[]) => void;
  saveAssessment: (assessment: RiskAssessment) => void;
  getRiskProfile: () => string;
}

export const useRiskStore = create<RiskState>((set, get) => ({
  assessment: null,
  riskLevel: null,
  maxLoss: 0.1,
  expectedReturn: 0.08,
  
  setRiskLevel: (level: RiskLevel) => {
    set((state) => ({
      riskLevel: level,
      assessment: {
        ...state.assessment,
        riskLevel: level,
        maxLoss: state.assessment?.maxLoss || state.maxLoss,
        expectedReturn: state.assessment?.expectedReturn || state.expectedReturn,
        answers: state.assessment?.answers || []
      }
    }));
  },
  
  setMaxLoss: (loss: number) => {
    set((state) => ({
      maxLoss: loss,
      assessment: state.assessment ? { ...state.assessment, maxLoss: loss } : null
    }));
  },
  
  setExpectedReturn: (returnRate: number) => {
    set((state) => ({
      expectedReturn: returnRate,
      assessment: state.assessment ? { ...state.assessment, expectedReturn: returnRate } : null
    }));
  },
  
  setAnswers: (answers: number[]) => {
    set((state) => ({
      assessment: state.assessment ? { ...state.assessment, answers } : null
    }));
  },
  
  saveAssessment: (assessment: RiskAssessment) => {
    set({ 
      assessment,
      riskLevel: assessment.riskLevel,
      maxLoss: assessment.maxLoss,
      expectedReturn: assessment.expectedReturn
    });
  },
  
  getRiskProfile: () => {
    const { assessment } = get();
    if (!assessment) return '未评估';
    
    const profiles = {
      conservative: '保守型',
      moderate: '稳健型', 
      aggressive: '积极型',
      speculative: '激进型'
    };
    
    return profiles[assessment.riskLevel];
  }
}));