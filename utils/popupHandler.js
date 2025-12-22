import { useEffect } from 'react';
import InfoOutlinedIcon from '@mui/icons-material/InfoOutlined';
import { handleSignUpWithTracking } from './commonUtils';

const getDefaultInfoIcon = () => {
  return <InfoOutlinedIcon sx={{
    width: '20px',
    color: '#fff'
  }} />;
};

export const showSignUpPopup = (setShowPopup, actionName = 'this feature') => {
  if (!setShowPopup) return;
  
  setShowPopup({
    title: 'Complete your sign-up to continue. You need an account to take this action.',
    desc: null,
    icon: getDefaultInfoIcon(),
    visible: true,
    primaryBtn: 'Sign Up',
    secondaryBtn: 'Cancel',
    onSubmit: handleSignUpWithTracking,
    onClose: () => setShowPopup(null),
    timeLimit: 0,
  });
};

const createMessageHandler = (setShowPopup) => {
  return (event) => {
    // Allowed origins for postMessage - can be configured via environment variable
    const allowedOriginsEnv = process.env.NEXT_PUBLIC_ALLOWED_ORIGINS || '';
    const allowedOrigins = allowedOriginsEnv 
      ? allowedOriginsEnv.split(',').map(origin => origin.trim())
      : [
          'localhost',
          '127.0.0.1',
          window.location.hostname // Allow current domain
        ];
    
    let origin;
    try {
      origin = new URL(event.origin).hostname;
    } catch (e) {
      origin = event.origin.replace('https://', '').replace('http://', '').split(':')[0];
    }
    
    const isAllowed = allowedOrigins.some(allowed => 
      origin === allowed || origin.endsWith('.' + allowed)
    );
    
    if (!isAllowed) {
      console.warn('Message from unauthorized origin:', event.origin);
      return;
    }

    if (event.data && event.data.source === 'unlock_frontend' && event.data.type === 'SHOW_POPUP') {
      const { title, message, payload } = event.data;
      
      if (setShowPopup) {
        setShowPopup({
          title: title ,
          desc: message || payload?.message,
          icon: payload?.icon || getDefaultInfoIcon(),
          visible: true,
          primaryBtn: payload?.primaryBtn || 'Sign Up',
          secondaryBtn: payload?.secondaryBtn || 'Cancel',
          onSubmit: payload?.onSubmit || handleSignUpWithTracking,
          onClose: payload?.onClose || (() => setShowPopup(null)),
          timeLimit: 0,
        });
      }
      
      console.log('Popup from postMessage:', event.data);
    }
  };
};

export const useUnlockMeetPopupHandler = (options = {}) => {
  const { setShowPopup } = options;

  useEffect(() => {
    if (!setShowPopup) {
      console.warn('setShowPopup is required for useUnlockMeetPopupHandler');
      return;
    }

    const messageHandler = createMessageHandler(setShowPopup);
    window.addEventListener('message', messageHandler);
    
    return () => {
      window.removeEventListener('message', messageHandler);
    };
  }, [setShowPopup]);
};

