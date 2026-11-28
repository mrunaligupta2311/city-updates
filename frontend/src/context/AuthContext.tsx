import React, { createContext, useContext, useState, useEffect } from 'react';
import { User, UserRole } from '../types';
import { apiStore, INITIAL_USERS } from '../services/api';

interface AuthContextType {
  currentUser: User;
  currentRole: UserRole;
  switchRole: (role: UserRole) => void;
  availableUsers: User[];
  isCitizen: boolean;
  isGovernment: boolean;
  isContractor: boolean;
  isAdmin: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [currentUser, setCurrentUser] = useState<User>(() => apiStore.getCurrentUser());

  useEffect(() => {
    // Sync current user if store changes
    const user = apiStore.getCurrentUser();
    setCurrentUser(user);
  }, []);

  const switchRole = (role: UserRole) => {
    const updatedUser = apiStore.switchUserRole(role);
    setCurrentUser(updatedUser);
  };

  const currentRole = currentUser.role;

  return (
    <AuthContext.Provider
      value={{
        currentUser,
        currentRole,
        switchRole,
        availableUsers: INITIAL_USERS,
        isCitizen: currentRole === 'CITIZEN',
        isGovernment: currentRole === 'GOVERNMENT',
        isContractor: currentRole === 'CONTRACTOR',
        isAdmin: currentRole === 'ADMIN',
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
