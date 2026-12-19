import { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';

interface PageTransitionProps {
  children: React.ReactNode;
}

const PageTransition = ({ children }: PageTransitionProps) => {
  const location = useLocation();
  const [displayChildren, setDisplayChildren] = useState(children);
  const [transitionKey, setTransitionKey] = useState(location.key);

  useEffect(() => {
    if (location.key !== transitionKey) {
      setTransitionKey(location.key);
      setDisplayChildren(children);
      window.scrollTo(0, 0);
    }
  }, [location.key, children, transitionKey]);

  return (
    <div key={transitionKey} className="page-transition">
      {displayChildren}
    </div>
  );
};

export default PageTransition;
