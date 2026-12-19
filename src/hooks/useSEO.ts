import { useEffect } from 'react';

interface SEOProps {
  title: string;
  description?: string;
}

export const useSEO = ({ title, description }: SEOProps) => {
  useEffect(() => {
    // Update Title
    const originalTitle = document.title;
    document.title = `${title} | P-BAC วิทยาลัยเทคโนโลยีภูเวียงบัณฑิต`;

    // Update Meta Description
    let metaDescription = document.querySelector('meta[name="description"]');
    let originalDescription = '';
    
    if (description) {
      if (metaDescription) {
        originalDescription = metaDescription.getAttribute('content') || '';
        metaDescription.setAttribute('content', description);
      } else {
        metaDescription = document.createElement('meta');
        metaDescription.setAttribute('name', 'description');
        metaDescription.setAttribute('content', description);
        document.head.appendChild(metaDescription);
      }
    }

    return () => {
      // Restore Original Title
      document.title = originalTitle;
      
      // Restore Original Meta Description
      if (description && metaDescription) {
        if (originalDescription) {
          metaDescription.setAttribute('content', originalDescription);
        } else {
          document.head.removeChild(metaDescription);
        }
      }
    };
  }, [title, description]);
};
