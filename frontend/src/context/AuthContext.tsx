import React, { createContext, useContext, useState, useEffect } from 'react';
import { api } from '../services/api';

// Definition of our Host User interface
export interface HostUser {
  id: string;
  name: string;
  email: string;
  plan: 'free' | 'basic' | 'premium' | 'photographer';
  createdAt: string;
}

interface AuthContextType {
  user: HostUser | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (name: string, email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<HostUser | null>(null);
  const [loading, setLoading] = useState<boolean>(true);

  // Check auth session persistence on initial mount
  useEffect(() => {
    async function checkSession() {
      try {
        const response = await api.get('/auth/me');
        if (response.data && response.data.user) {
          setUser(response.data.user);
        }
      } catch (err) {
        console.debug('No active session found.');
      } finally {
        setLoading(false);
      }
    }
    checkSession();
  }, []);

  // Action: Log in
  const login = async (email: string, password: string) => {
    setLoading(true);
    try {
      const response = await api.post('/auth/login', { email, password });
      if (response.data && response.data.user) {
        setUser(response.data.user);
      }
    } catch (err: any) {
      const errorMsg = err.response?.data?.error || 'Login failed. Please check credentials.';
      throw new Error(errorMsg);
    } finally {
      setLoading(false);
    }
  };

  // Action: Register new account
  const register = async (name: string, email: string, password: string) => {
    setLoading(true);
    try {
      const response = await api.post('/auth/register', { name, email, password });
      if (response.data && response.data.user) {
        setUser(response.data.user);
      }
    } catch (err: any) {
      const errorMsg = err.response?.data?.error || 'Registration failed.';
      throw new Error(errorMsg);
    } finally {
      setLoading(false);
    }
  };

  // Action: Log out
  const logout = async () => {
    setLoading(true);
    try {
      await api.post('/auth/logout');
      setUser(null);
      // Trigger full page reload to clear context state securely as per BFF/secure skills
      window.location.href = '/login';
    } catch (err) {
      console.error('Logout error:', err);
      setUser(null);
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
