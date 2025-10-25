import { create } from 'zustand';

interface User {
  id: string;
  email: string;
  name: string;
  subscriptionType: 'basic' | 'premium';
}

interface AuthState {
  user: User | null;
  isAuthenticated: boolean;
  login: (email: string, password: string) => Promise<boolean>;
  register: (email: string, password: string, name: string) => Promise<boolean>;
  logout: () => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  isAuthenticated: false,
  
  login: async (email: string, password: string) => {
    // 模拟登录逻辑
    if (email && password) {
      const mockUser: User = {
        id: '1',
        email,
        name: email.split('@')[0],
        subscriptionType: 'basic'
      };
      set({ user: mockUser, isAuthenticated: true });
      return true;
    }
    return false;
  },
  
  register: async (email: string, password: string, name: string) => {
    // 模拟注册逻辑
    if (email && password && name) {
      const mockUser: User = {
        id: Date.now().toString(),
        email,
        name,
        subscriptionType: 'basic'
      };
      set({ user: mockUser, isAuthenticated: true });
      return true;
    }
    return false;
  },
  
  logout: () => {
    set({ user: null, isAuthenticated: false });
  }
}));