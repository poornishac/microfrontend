import { useState, useEffect } from 'react';
import Cookies from 'js-cookie';
import { getAuthTokenCookieName } from 'src/utils/commonUtils';

export const useAuth = () => {
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [user, setUser] = useState(null);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const cookieName = getAuthTokenCookieName();
      const authToken = Cookies.get(cookieName);
      
      const localStorageToken = localStorage.getItem('auth-token');
      
      const selfData = localStorage.getItem('selfData');
      
      if (authToken || localStorageToken) {
        setIsLoggedIn(true);
        
        if (selfData) {
          try {
            const userData = JSON.parse(selfData);
            setUser(userData);
          } catch (err) {
            console.warn('Failed to parse selfData:', err);
            setUser(null);
          }
        }
      } else {
        setIsLoggedIn(false);
        setUser(null);
      }
    }
  }, []);

  return {
    isLoggedIn,
    user
  };
};

