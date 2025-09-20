import { useState } from "react";
import LanguageToggle, { Language } from '../LanguageToggle'

export default function LanguageToggleExample() {
  const [language, setLanguage] = useState<Language>("wolof");

  const handleLanguageChange = (newLanguage: Language) => {
    setLanguage(newLanguage);
    console.log('Language changed to:', newLanguage);
  };

  return (
    <div className="p-6 space-y-6">
      <div>
        <h3 className="text-lg font-semibold mb-4">Language Toggle</h3>
        <div className="space-y-4">
          <div>
            <p className="text-sm text-muted-foreground mb-2">Current: {language}</p>
            <LanguageToggle
              currentLanguage={language}
              onLanguageChange={handleLanguageChange}
            />
          </div>
          
          <div>
            <p className="text-sm text-muted-foreground mb-2">Small Size</p>
            <LanguageToggle
              currentLanguage={language}
              onLanguageChange={handleLanguageChange}
              size="sm"
              className="w-48"
            />
          </div>
        </div>
      </div>
    </div>
  )
}