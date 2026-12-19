import { useState, useEffect } from 'react';

export const useLanguage = () => {
  const [lang, setLang] = useState<'th' | 'en'>(() => {
    return (localStorage.getItem('pbac-lang') as 'th' | 'en') || 'th';
  });

  const toggleLanguage = () => {
    const newLang = lang === 'th' ? 'en' : 'th';
    setLang(newLang);
    localStorage.setItem('pbac-lang', newLang);
    window.dispatchEvent(new Event('pbac-lang-change'));
  };

  useEffect(() => {
    const handleLangChange = () => {
      const current = (localStorage.getItem('pbac-lang') as 'th' | 'en') || 'th';
      setLang(current);
    };
    window.addEventListener('pbac-lang-change', handleLangChange);
    return () => window.removeEventListener('pbac-lang-change', handleLangChange);
  }, []);

  return { lang, toggleLanguage };
};
