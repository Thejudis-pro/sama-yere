import { useState } from "react";
import RoleSelector, { UserRole } from "./RoleSelector";
import TailorDashboard from "./TailorDashboard";
import ClientInterface from "./ClientInterface";
import ThemeToggle from "./ThemeToggle";
import LanguageToggle, { Language } from "./LanguageToggle";
import { Button } from "@/components/ui/button";
import { ArrowLeft } from "lucide-react";
import { UserProvider } from "@/contexts/UserContext";

function SamaYeereAppContent() {
  const [selectedRole, setSelectedRole] = useState<UserRole | null>(null);
  const [currentLanguage, setCurrentLanguage] = useState<Language>("wolof");

  const handleRoleSelect = (role: UserRole) => {
    setSelectedRole(role);
    console.log(`User selected role: ${role}`);
  };

  const handleBackToRoleSelection = () => {
    setSelectedRole(null);
  };

  const handleLanguageChange = (language: Language) => {
    setCurrentLanguage(language);
    console.log(`Language changed to: ${language}`);
  };

  // Role Selection Screen
  if (!selectedRole) {
    return (
      <div className="min-h-screen bg-background relative">
        {/* Header with theme and language controls */}
        <div className="absolute top-4 right-4 flex items-center gap-2">
          <LanguageToggle 
            currentLanguage={currentLanguage}
            onLanguageChange={handleLanguageChange}
            size="sm"
          />
          <ThemeToggle />
        </div>

        <RoleSelector onRoleSelect={handleRoleSelect} />
      </div>
    );
  }

  // Main Application Screen
  return (
    <div className="min-h-screen bg-background">
      {/* Header Navigation */}
      <header className="border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 sticky top-0 z-50">
        <div className="flex h-16 items-center justify-between px-6">
          <div className="flex items-center gap-4">
            <Button
              variant="ghost"
              size="sm"
              onClick={handleBackToRoleSelection}
              className="gap-2"
              data-testid="button-back-to-roles"
            >
              <ArrowLeft size={16} />
              Changer de profil
            </Button>
            
            <div className="h-6 w-px bg-border" />
            
            <h1 className="text-lg font-semibold">
              {selectedRole === "tailor" ? "Tableau de bord Tailleur" : "Interface Client"}
            </h1>
          </div>

          <div className="flex items-center gap-2">
            <LanguageToggle 
              currentLanguage={currentLanguage}
              onLanguageChange={handleLanguageChange}
              size="sm"
            />
            <ThemeToggle />
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="min-h-[calc(100vh-4rem)]">
        {selectedRole === "tailor" ? (
          <TailorDashboard 
            onNewOrder={() => console.log("Creating new order")}
            onViewCalendar={() => console.log("Opening calendar")}
            onViewOrder={(id) => console.log("Viewing order:", id)}
          />
        ) : (
          <ClientInterface
            onNewOrderVoice={() => console.log("Starting voice order")}
            onNewOrderPhoto={() => console.log("Starting photo order")}
            onViewOrder={(id) => console.log("Viewing client order:", id)}
          />
        )}
      </main>
    </div>
  );
}

export default function SamaYeereApp() {
  return (
    <UserProvider>
      <SamaYeereAppContent />
    </UserProvider>
  );
}