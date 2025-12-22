import Cookies from 'js-cookie';
import { CommonEvent } from './analyticsClever';

export const isBot = () => {
    if (typeof window === 'undefined') return false;
    const userAgent = navigator.userAgent.toLowerCase();
    return /bot|crawler|spider|crawling/i.test(userAgent);
};

export const getUserPlatform = () => {
    if (typeof window === 'undefined') return 'Web';
    const ua = navigator.userAgent;

    if (/Mobi|Android|iPhone|iPad|iPod/i.test(ua)) {
        return "Mobile";
    } else {
        return "Web";
    }
}
const GUEST_UUID_KEY = 'guest_uuid';
const GUEST_UUID_COOKIE_NAME = 'guest_uuid';
const COOKIE_DOMAIN = '.herkey.com'; // Leading dot allows subdomain access

function generateUUID() {
  try {
    if (typeof crypto !== "undefined" && crypto.randomUUID) {
      return crypto.randomUUID();
    }

    if (typeof crypto !== "undefined" && crypto.getRandomValues) {
      const bytes = new Uint8Array(16);
      crypto.getRandomValues(bytes);
      bytes[6] = (bytes[6] & 0x0f) | 0x40; // version 4
      bytes[8] = (bytes[8] & 0x3f) | 0x80; // variant 10
      return [...bytes]
        .map((b, i) =>
          [4, 6, 8, 10].includes(i)
            ? "-" + b.toString(16).padStart(2, "0")
            : b.toString(16).padStart(2, "0")
        )
        .join("");
    }
  } catch {
    // ignore and continue to fallback
  }

  const bytes = Array.from({ length: 16 }, () => Math.floor(Math.random() * 256));
  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;

  return bytes
    .map((b, i) =>
      [4, 6, 8, 10].includes(i)
        ? "-" + b.toString(16).padStart(2, "0")
        : b.toString(16).padStart(2, "0")
    )
    .join("");
}

export function getOrCreateGuestUUID() {
  if (typeof window === 'undefined') return null; // SSR safety

  // Priority 1: Check localStorage first (existing logic)
  let uuid = localStorage.getItem(GUEST_UUID_KEY);
  
  // Priority 2: If not in localStorage, check cookie
  if (!uuid) {
    uuid = Cookies.get(GUEST_UUID_COOKIE_NAME);
    
    // If found in cookie but not in localStorage, store in localStorage
    if (uuid) {
      localStorage.setItem(GUEST_UUID_KEY, uuid);
      console.log('[HerKey] Guest UUID found in cookie, synced to localStorage:', uuid);
    }
  }
  
  // Priority 3: Generate new UUID if not found in localStorage or cookie
  if (!uuid) {
    uuid = generateUUID();
    localStorage.setItem(GUEST_UUID_KEY, uuid);
    
    // Store in cookie for cross-domain access
    Cookies.set(GUEST_UUID_COOKIE_NAME, uuid, {
      path: '/',
      domain: COOKIE_DOMAIN,
      sameSite: 'Lax',
      secure: process.env.NODE_ENV === 'production',
      expires: 365 // 1 year expiration
    });
    console.log('[HerKey] New guest UUID created and stored in localStorage and cookie:', uuid);
  } else {
    // Ensure cookie is also synced (for cross-domain access)
    const cookieUuid = Cookies.get(GUEST_UUID_COOKIE_NAME);
    if (cookieUuid !== uuid) {
      Cookies.set(GUEST_UUID_COOKIE_NAME, uuid, {
        path: '/',
        domain: COOKIE_DOMAIN,
        sameSite: 'Lax',
        secure: process.env.NODE_ENV === 'production',
        expires: 365 // 1 year expiration
      });
      console.log('[HerKey] Synced guest UUID to cookie:', uuid);
    } else {
      console.log('[HerKey] Existing guest UUID found:', uuid);
    }
  }

  return uuid;
}

// Get operating system from navigator
export const getOperatingSystem = () => {
  if (typeof window === 'undefined') return 'Not known';
  return navigator.platform || 'Not known';
};

// Get value from localStorage
export const getFromLocalStorage = (key) => {
  if (typeof window === 'undefined') return null;
  try {
    return localStorage.getItem(key);
  } catch (error) {
    console.error(`Error getting ${key} from localStorage:`, error);
    return null;
  }
};
export function getAuthTokenCookieName() {
  const env = process.env.NEXT_PUBLIC_ENV_SERVER || 'dev';
  return `auth_token_${env}`;
}

export const redirectToSignUp = () => {
  if (typeof window === 'undefined') return;
  
  const currentUrl = window.location.href;
  const redirectUrl = currentUrl ? encodeURIComponent(currentUrl) : '';
  const signUpUrl = redirectUrl 
    ? `${process.env.NEXT_PUBLIC_UNLOCK_FRONTEND_URL}/sign-up?redirect=${redirectUrl}`
    : `${process.env.NEXT_PUBLIC_UNLOCK_FRONTEND_URL}/sign-up`;
  
  window.location.href = signUpUrl;
};

export const handleSignUpWithTracking = async () => {
    const deviceId = getOrCreateGuestUUID() || '';
    const deviceOs = getOperatingSystem();
    const source = getUserPlatform();
    const currentUrl = typeof window !== 'undefined' ? window.location.href : '';
    const screenUrl = typeof window !== 'undefined' ? window.location.pathname : '/';
    const previousScreen = typeof document !== 'undefined' ? document.referrer : '';
    const userAgent = typeof window !== 'undefined' ? navigator.userAgent : '';
    
    let sessionId = '';
    if (typeof window !== 'undefined' && window.location.pathname) {
        const pathParts = window.location.pathname.split('/join-meeting/');
        if (pathParts.length > 1) {
            // Get the discussionId and remove any query params or hash
            sessionId = pathParts[1].split('?')[0].split('#')[0];
        }
    }
    
    const email = typeof window !== 'undefined' 
        ? (localStorage.getItem('e-mail') || localStorage.getItem('email') || '')
        : '';
    
    const trackingEventData = {
        "event_name": "HK_SIGNUP_CLICK",
        "module_type": "Agora Session",
        "CTA_location": "Join Meeting",
        "CTA_name": "Sign Up",
        "collection": "",
        "Email": email,
        "screen_name": "Pre-login",
        "screen_title": "Pre-login",
        "source": source,
        "flow_id": "",
        "device_id": deviceId,
        "device_os": deviceOs,
        "useragent": userAgent,
        "email": email,
        "previous_screen": previousScreen,
        "previous_url": previousScreen,
        "screen_URL": screenUrl,
        "login_status": "Guest",
        "guest_uuid": deviceId,
        "origin": "Agora",
        "CTA_Option": "Agora",
        "session_id": sessionId || '' 
    };
    
    await CommonEvent('HK_SIGNUP_CLICK', trackingEventData);
    
    const apiEndpoint = process.env.NEXT_PUBLIC_API_ENDPOINT || '';
    const captureEventUrl = `${apiEndpoint}v1/herkey/tracking/events/capture-event`;
    
    const token = typeof window !== 'undefined' 
        ? (localStorage.getItem('auth-token') || localStorage.getItem('auth_token') || 'eyJhbGciOiJSUzUxMiIsInR5cCI6IkpXVCJ9.eyJ0b2tlbl9rZXkiOiJhbm9uXzY2NDc1YTkzOWYzMDkzODBiNjg1OTI2YzQxZTA2YzAxNzVjNmJlZjZhYjJiYmY3N2IzZTNmZTkyYmI2OWViMjgiLCJwYXRoIjoiYW5vbl91c2VyX3Rva2VuX2J1Y2tldC9hbm9uXzY2NDc1YTkzOWYzMDkzODBiNjg1OTI2YzQxZTA2YzAxNzVjNmJlZjZhYjJiYmY3N2IzZTNmZTkyYmI2OWViMjgiLCJleHBpcnkiOjE3Njc0MjYwNjYsInR5cGUiOiIyZiIsImlhdCI6MTc2NDgzNDA2NX0.e24CSBCot8U8MEiogT0108OgPZ5ZolG9dtnsS9zRkQqurx38BogXOTp2P79GzXn0AOcwpwMkSMQTY-39g7KgX2Un_HYUnyTNAnw3LO-wToFNUBnQWm_alBPrGIXs2hDNIuxEAS_sgEho0uN5q_LlaH1rGPAoFCAILmOD-lxjyvfJ6981ZgDkMMh6TXYeQ7cn9lXioos4ohqv4KaifvbnRRgxpkMbbfrMUaXlgYgbD4vUzikXm2K3V1gduAmoEJtLNhA8VRyrqI7qmH-ajsDTEqKiDBJzbyvHqlas3VabSL7HPKrLtvg4LvJAfpSXCiXbGK26-5vQdaemk4c-KZ5o0g')
        : '';
    
    fetch(captureEventUrl, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'Authorization': `Token ${token}`
        },
        body: JSON.stringify(trackingEventData),
        keepalive: true
    }).catch(error => {
        console.error('Error sending HK_SIGNUP_CLICK tracking event:', error);
    });
    const unlockFrontendUrl = process.env.NEXT_PUBLIC_UNLOCK_FRONTEND_URL || 'http://localhost:3000';
    
    if (typeof window !== 'undefined' && typeof document !== 'undefined') {
      document.cookie = `origin=meet_platform; path=/; domain=${COOKIE_DOMAIN}; max-age=3600; SameSite=Lax`;
    }
    
    const currentMeetingUrl = typeof window !== 'undefined' ? encodeURIComponent(window.location.href) : '';
    const signUpUrl = `${unlockFrontendUrl}/sign-up?origin=meet_platform${currentMeetingUrl ? `&redirect=${currentMeetingUrl}` : ''}`;
    
    setTimeout(() => {
        window.location.href = signUpUrl;
    }, 200);
};

