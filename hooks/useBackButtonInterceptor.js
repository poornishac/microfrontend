import { useEffect } from 'react';

const useInterceptBrowserBack = (onBack,enabled=false) => {

  useEffect(() => {
      if(!enabled) return;
    const pushDummyState = () => {
      try {
        window.history.pushState({ intercepted: true }, '');
      } catch (e) {
        console.warn('Failed to pushState', e);
      }
    };

    const handlePopState = (event) => {
      // event.preventDefault();
      pushDummyState(); // re-push to prevent actual navigation
      onBack(); // trigger your leave popup
    };

    pushDummyState(); // set it once when component mounts
    window.addEventListener('popstate', handlePopState);

    return () => {
      window.removeEventListener('popstate', handlePopState);
    };
  }, [onBack]);
};

export default useInterceptBrowserBack;

