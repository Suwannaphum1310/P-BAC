import { useState } from 'react';

/**
 * Hook to manage initial entrance animations for portals (student, teacher, admin).
 * Ensures the entrance stagger animation triggers ONLY when first entering/logging in,
 * and does NOT replay on every menu or sub-route switch.
 */
export const useEntranceAnimation = (portal: 'student' | 'teacher' | 'admin') => {
  const [isFirstEntrance] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    const sessionKey = `pbac_portal_entered_${portal}`;
    const alreadyEntered = sessionStorage.getItem(sessionKey);
    if (!alreadyEntered) {
      sessionStorage.setItem(sessionKey, 'true');
      return true;
    }
    return false;
  });

  return isFirstEntrance;
};

/**
 * Resets the entrance animation session state (called on logout)
 * so that when the user logs back in, the entrance animation plays fresh.
 */
export const resetEntranceAnimation = () => {
  if (typeof window === 'undefined') return;
  sessionStorage.removeItem('pbac_portal_entered_student');
  sessionStorage.removeItem('pbac_portal_entered_teacher');
  sessionStorage.removeItem('pbac_portal_entered_admin');
};

