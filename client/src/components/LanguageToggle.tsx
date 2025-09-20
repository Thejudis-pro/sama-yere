import { useState } from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export type Language = "wolof" | "french";

interface LanguageToggleProps {
  currentLanguage?: Language;
  onLanguageChange?: (language: Language) => void;
  className?: string;
  size?: "sm" | "default";
}

const languageLabels: Record<Language, { label: string; nativeLabel: string }> = {
  wolof: { label: "Wolof", nativeLabel: "Wolof" },
  french: { label: "Français", nativeLabel: "Français" }
};

export default function LanguageToggle({
  currentLanguage = "wolof",
  onLanguageChange,
  className,
  size = "default"
}: LanguageToggleProps) {
  const [selectedLanguage, setSelectedLanguage] = useState<Language>(currentLanguage);

  const handleToggle = (language: Language) => {
    setSelectedLanguage(language);
    onLanguageChange?.(language);
    console.log(`Language changed to: ${language}`);
  };

  return (
    <div className={cn("flex rounded-lg border bg-background p-1", className)}>
      {Object.entries(languageLabels).map(([lang, { nativeLabel }]) => {
        const language = lang as Language;
        const isSelected = selectedLanguage === language;
        
        return (
          <Button
            key={language}
            variant={isSelected ? "default" : "ghost"}
            size={size}
            onClick={() => handleToggle(language)}
            className={cn(
              "flex-1 text-xs font-medium transition-all",
              isSelected && "bg-primary text-primary-foreground shadow-sm",
              !isSelected && "text-muted-foreground hover:text-foreground"
            )}
            data-testid={`button-language-${language}`}
          >
            {nativeLabel}
          </Button>
        );
      })}
    </div>
  );
}