import { useEffect, useRef, useState } from 'react';

export const useRevealAnimation = (threshold = 0.1) => {
  const ref = useRef<HTMLDivElement>(null);
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setIsVisible(true);
          observer.unobserve(entry.target);
        }
      },
      { threshold }
    );

    if (ref.current) {
      observer.observe(ref.current);
    }

    // Fallback: automatically reveal after 600ms in case observer doesn't trigger
    const timer = setTimeout(() => {
      setIsVisible(true);
    }, 600);

    return () => {
      if (ref.current) {
        observer.unobserve(ref.current);
      }
      clearTimeout(timer);
    };
  }, [threshold]);

  return { ref, isVisible };
};
