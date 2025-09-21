import { useState, useEffect } from "react";
import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AuthProvider, useAuth } from "@/contexts/AuthContext";
import PhoneAuth, { type AuthUser } from "@/components/PhoneAuth";
import SimpleOnboarding from "@/components/SimpleOnboarding";
import SamaYeereApp from "@/components/SamaYeereApp";
import NotFound from "@/pages/not-found";
import { Loader2 } from "lucide-react";
import { apiRequest } from "./lib/queryClient";

function AuthenticatedApp() {
  const { user, isLoading, isAuthenticated, login } = useAuth();
  const [needsOnboarding, setNeedsOnboarding] = useState(false);
  const [checkingOnboarding, setCheckingOnboarding] = useState(false);

  // Check onboarding status when user is authenticated
  useEffect(() => {
    if (isAuthenticated && user) {
      checkOnboardingStatus();
    }
  }, [isAuthenticated, user]);

  const checkOnboardingStatus = async () => {
    setCheckingOnboarding(true);
    try {
      const response = await fetch('/api/onboarding/profile', {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('sama_yeere_token')}`
        }
      });

      if (response.ok) {
        const profile = await response.json();
        // If profile doesn't exist or not completed/skipped, show onboarding
        setNeedsOnboarding(!profile || (!profile.completedOnboarding && !profile.skippedOnboarding));
      } else {
        // No profile found, needs onboarding
        setNeedsOnboarding(true);
      }
    } catch (error) {
      console.error('Error checking onboarding status:', error);
      setNeedsOnboarding(true);
    } finally {
      setCheckingOnboarding(false);
    }
  };

  // Show loading spinner while checking auth
  if (isLoading || checkingOnboarding) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-b from-terracotta-50 to-sand-50">
        <div className="text-center">
          <Loader2 className="h-8 w-8 animate-spin mx-auto mb-4 text-terracotta-600" />
          <p className="text-gray-600">Chargement...</p>
        </div>
      </div>
    );
  }

  // Show phone auth if not authenticated
  if (!isAuthenticated) {
    return <PhoneAuth onAuthSuccess={login} />;
  }

  // Show onboarding if needed
  if (needsOnboarding) {
    return <SimpleOnboarding onComplete={() => setNeedsOnboarding(false)} />;
  }

  // Show main app
  return (
    <Switch>
      <Route path="/" component={SamaYeereApp} />
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <AuthProvider>
          <Toaster />
          <AuthenticatedApp />
        </AuthProvider>
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
