import React, { createContext, useContext, useEffect, useState } from 'react';

type ThemeColor = 'blue' | 'green' | 'purple' | 'red';
type FontSize = 'small' | 'normal' | 'large';
type Language = 'vi' | 'en';

interface ThemeContextType {
  themeColor: ThemeColor;
  setThemeColor: (color: ThemeColor) => void;
  fontSize: FontSize;
  setFontSize: (size: FontSize) => void;
  isDarkMode: boolean;
  toggleDarkMode: () => void;
  language: Language;
  setLanguage: (lang: Language) => void;
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

export const ThemeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [themeColor, setThemeColor] = useState<ThemeColor>('blue');
  const [fontSize, setFontSize] = useState<FontSize>('normal');
  const [isDarkMode, setIsDarkMode] = useState<boolean>(true); // Mặc định Dark Mode theo thiết kế Stitch
  const [language, setLanguage] = useState<Language>('vi'); // Ngôn ngữ mặc định là Tiếng Việt

  useEffect(() => {
    // Load từ localStorage nếu có
    const savedColor = localStorage.getItem('theme-color') as ThemeColor;
    const savedSize = localStorage.getItem('theme-size') as FontSize;
    const savedMode = localStorage.getItem('theme-dark-mode');
    const savedLanguage = localStorage.getItem('theme-language') as Language;

    if (savedColor) setThemeColor(savedColor);
    if (savedSize) setFontSize(savedSize);
    if (savedMode !== null) setIsDarkMode(savedMode === 'true');
    if (savedLanguage) setLanguage(savedLanguage);
  }, []);

  useEffect(() => {
    // Cập nhật DOM Class ở thẻ root
    const root = document.documentElement;
    
    // Xóa các class cũ
    root.classList.remove('theme-blue', 'theme-green', 'theme-purple', 'theme-red');
    root.classList.remove('text-small', 'text-normal', 'text-large');
    root.classList.remove('dark');

    // Thêm class mới
    if (themeColor !== 'blue') root.classList.add(`theme-${themeColor}`);
    if (fontSize !== 'normal') root.classList.add(`text-${fontSize}`);
    if (isDarkMode) root.classList.add('dark');

    // Lưu lại
    localStorage.setItem('theme-color', themeColor);
    localStorage.setItem('theme-size', fontSize);
    localStorage.setItem('theme-dark-mode', String(isDarkMode));
    localStorage.setItem('theme-language', language);
  }, [themeColor, fontSize, isDarkMode, language]);

  const toggleDarkMode = () => setIsDarkMode(!isDarkMode);

  return (
    <ThemeContext.Provider value={{ themeColor, setThemeColor, fontSize, setFontSize, isDarkMode, toggleDarkMode, language, setLanguage }}>
      {children}
    </ThemeContext.Provider>
  );
};

export const useTheme = () => {
  const context = useContext(ThemeContext);
  if (context === undefined) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return context;
};
