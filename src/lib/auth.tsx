import React, { createContext, useContext, useEffect, useState } from 'react';
import { User } from '../types';
import { apiGetMe, apiLogin, apiRegister, setApiUserId, apiGetUsers, apiResetSeed } from './api';

interface AuthContextType {
  user: User | null;
  isLoading: boolean;
  login: (identifier: string) => Promise<void>;
  register: (username: string, email: string, name?: string) => Promise<void>;
  logout: () => void;
  switchUser: (userId: string) => Promise<void>;
  reloadUser: () => Promise<void>;
  resetDemoData: () => Promise<void>;
  allUsers: User[];
}

const AuthContext = createContext<AuthContextType>({
  user: null,
  isLoading: true,
  login: async () => {},
  register: async () => {},
  logout: () => {},
  switchUser: async () => {},
  reloadUser: async () => {},
  resetDemoData: async () => {},
  allUsers: [],
});

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [allUsers, setAllUsers] = useState<User[]>([]);

  const fetchUsersList = async () => {
    try {
      const users = await apiGetUsers();
      setAllUsers(users);
    } catch (e) {
      console.warn('Failed to load users list');
    }
  };

  const loadUser = async () => {
    try {
      setIsLoading(true);
      const me = await apiGetMe();
      setUser(me);
      await fetchUsersList();
    } catch (e) {
      console.warn('Failed to authenticate:', e);
      setUser(null);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadUser();
  }, []);

  const login = async (identifier: string) => {
    const res = await apiLogin(identifier);
    setUser(res.user);
    await fetchUsersList();
  };

  const register = async (username: string, email: string, name?: string) => {
    const res = await apiRegister(username, email, name);
    setUser(res.user);
    await fetchUsersList();
  };

  const logout = () => {
    localStorage.removeItem('studyai_user_id');
    setUser(null);
  };

  const switchUser = async (userId: string) => {
    setApiUserId(userId);
    await loadUser();
  };

  const reloadUser = async () => {
    await loadUser();
  };

  const resetDemoData = async () => {
    await apiResetSeed();
    await loadUser();
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        isLoading,
        login,
        register,
        logout,
        switchUser,
        reloadUser,
        resetDemoData,
        allUsers,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
