import { createContext, useContext, useState, useEffect } from "react";
import type { User } from "@shared/schema";

interface UserContextType {
  currentUser: User | null;
  setCurrentUser: (user: User | null) => void;
  isLoading: boolean;
}

const UserContext = createContext<UserContextType | null>(null);

export function UserProvider({ children }: { children: React.ReactNode }) {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    // For now, create a mock user - in production this would come from authentication
    // TODO: Replace with real authentication
    const mockUser: User = {
      id: "user-001",
      name: "Awa Diagne",
      phone: "+221 77 123 4567",
      email: "awa.diagne@example.com",
      role: "client",
      language: "wolof",
      avatar: null,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    
    setCurrentUser(mockUser);
    setIsLoading(false);
  }, []);

  return (
    <UserContext.Provider value={{ currentUser, setCurrentUser, isLoading }}>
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