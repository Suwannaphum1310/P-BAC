import { useState, useEffect } from 'react';
import { ArrowUp } from 'lucide-react';

const BackToTop = () => {
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    let ticking = false;
    const handleScroll = () => {
      if (!ticking) {
        window.requestAnimationFrame(() => {
          const visible = window.scrollY > 300;
          setIsVisible((prev) => (prev !== visible ? visible : prev));
          ticking = false;
        });
        ticking = true;
      }
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <button
      onClick={scrollToTop}
      className={`fixed bottom-24 lg:bottom-8 right-4 lg:right-8 w-11 h-11 lg:w-12 lg:h-12 bg-primary text-primary-foreground rounded-full shadow-primary flex items-center justify-center transition-all duration-300 hover:bg-primary-dark hover:-translate-y-1 z-40 ${isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4 pointer-events-none'
        }`}
      aria-label="กลับขึ้นด้านบน"
    >
      <ArrowUp size={20} />
    </button>
  );
};

export default BackToTop;
