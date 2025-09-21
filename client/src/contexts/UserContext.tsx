import { createContext, useContext, useState, useEffect } from "react";
import type { User } from "@shared/schema";
import { apiRequest } from "@/lib/queryClient";

interface UserContextType {
  currentUser: User | null;
  setCurrentUser: (user: User | null) => void;
  isLoading: boolean;
  login: (token: string, user: User) => void;
  logout: () => void;
}

const UserContext = createContext<UserContextType | null>(null);

export function UserProvider({ children }: { children: React.ReactNode }) {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    // Check for existing auth token on app load
    const initAuth = async () => {
      const token = localStorage.getItem('sama_yeere_token');
      if (token) {
        try {
          const response = await apiRequest('GET', '/api/auth/verify');
          
          if (response.ok) {
            const data = await response.json();
            if (data.user) {
              setCurrentUser(data.user);
            } else {
              localStorage.removeItem('sama_yeere_token');
            }
          } else {
            localStorage.removeItem('sama_yeere_token');
          }
        } catch (error) {
          console.error('Error verifying auth token:', error);
          localStorage.removeItem('sama_yeere_token');
        }
      }
      setIsLoading(false);
    };
    
    initAuth();
  }, []);

  const login = (token: string, user: User) => {
    localStorage.setItem('sama_yeere_token', token);
    setCurrentUser(user);
  };

  const logout = async () => {
    const token = localStorage.getItem('sama_yeere_token');
    if (token) {
      try {
        await apiRequest('POST', '/api/auth/logout');
      } catch (error) {
        console.error('Error logging out:', error);
      }
    }
    localStorage.removeItem('sama_yeere_token');
    setCurrentUser(null);
  };

  return (
    <UserContext.Provider value={{ currentUser, setCurrentUser, isLoading, login, logout }}>
      {children}
    </UserContext.Provider>
  );
}

export function useUser() {
  const context = useContext(UserContext);
  if (!context) {
    throw new Error("useUser must be used within a UserProvider");
  }
  return context;
}