import React, { useState } from 'react';
import { useTheme } from '../../context/ThemeContext';

export const ThemeSettings: React.FC = () => {
  const { themeColor, setThemeColor, fontSize, setFontSize, isDarkMode, toggleDarkMode, language, setLanguage } = useTheme();
  const [isOpen, setIsOpen] = useState(false);

  return (
    <div className="relative">
      <button 
        onClick={() => setIsOpen(!isOpen)}
        className="p-2 rounded-full hover:bg-black/10 dark:hover:bg-white/10 transition-colors"
        title="Settings"
      >
        <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 text-text-main" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
        </svg>
      </button>

      {isOpen && (
        <div className="absolute right-0 mt-2 w-64 bg-surface border border-border rounded-lg shadow-lg z-50 p-4">
          <h3 className="font-semibold text-text-main mb-3 text-sm">Theme Settings</h3>
          
          <div className="mb-4">
            <label className="text-xs text-text-muted mb-2 block">Primary Color</label>
            <div className="flex gap-2">
              {['blue', 'green', 'purple', 'red'].map((color) => (
                <button
                  key={color}
                  onClick={() => setThemeColor(color as any)}
                  className={`w-6 h-6 rounded-full border-2 ${themeColor === color ? 'border-text-main' : 'border-transparent'}`}
                  style={{ backgroundColor: `var(--color-primary)` }} 
                  /* Note: in a real implementation we might hardcode preview colors or add specific tailwind classes */
                >
                  <span className={`block w-full h-full rounded-full bg-${color}-600`}></span>
                </button>
              ))}
            </div>
          </div>

          <div className="mb-4">
            <label className="text-xs text-text-muted mb-2 block">Font Size</label>
            <div className="flex bg-background rounded-md p-1 gap-1">
              {['small', 'normal', 'large'].map((size) => (
                <button
                  key={size}
                  onClick={() => setFontSize(size as any)}
                  className={`flex-1 py-1 text-xs rounded-md capitalize ${fontSize === size ? 'bg-surface shadow-sm text-text-main font-medium' : 'text-text-muted hover:text-text-main'}`}
                >
                  {size}
                </button>
              ))}
            </div>
          </div>

          <div className="mb-4">
            <label className="text-xs text-text-muted mb-2 block">Language</label>
            <div className="flex bg-background rounded-md p-1 gap-1">
              <button
                onClick={() => setLanguage('vi')}
                className={`flex-1 py-1 text-xs rounded-md ${language === 'vi' ? 'bg-surface shadow-sm text-text-main font-medium' : 'text-text-muted hover:text-text-main'}`}
              >
                Tiếng Việt
              </button>
              <button
                onClick={() => setLanguage('en')}
                className={`flex-1 py-1 text-xs rounded-md ${language === 'en' ? 'bg-surface shadow-sm text-text-main font-medium' : 'text-text-muted hover:text-text-main'}`}
              >
                English
              </button>
            </div>
          </div>

          <div className="pt-3 border-t border-border flex items-center justify-between">
            <label className="text-sm text-text-main">Dark Mode</label>
            <button 
              onClick={toggleDarkMode}
              className={`w-10 h-5 rounded-full relative transition-colors ${isDarkMode ? 'bg-primary' : 'bg-slate-300'}`}
            >
              <span className={`absolute top-0.5 left-0.5 w-4 h-4 bg-white rounded-full transition-transform ${isDarkMode ? 'translate-x-5' : 'translate-x-0'}`}></span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
