// src/utils/analyticsClever.js

import { getFromLocalStorage } from "./commonUtils";
import { isBot } from 'src/utils/commonUtils';

// Global flag to ensure Clevertap is initialized only once
let initClever = false;

const domainUrl = process.env.NEXT_PUBLIC_NEXT_DOMAIN || '';
const isStage = domainUrl.includes("app-stage.herkey.com");

function getOperatingSystem() {
  if (typeof window === 'undefined') return 'Not known';
  return navigator.platform || 'Not known';
}

function getUserPlatform() {
  if (typeof window === 'undefined') return 'Web';
  const ua = navigator.userAgent;
  if (/Mobi|Android|iPhone|iPad|iPod/i.test(ua)) {
    return "Mobile";
  } else {
    return "Web";
  }
}

export const initCleverTap = async () => {
  // Use environment variable or fallback to test ID for development
  const accountId = process.env.NEXT_PUBLIC_CLEVERTAP_TRACKING_ID || 'TEST-796-759-RW7Z';
  console.log("CleverTap Tracking ID:", accountId);

  if (typeof window !== 'undefined' && !initClever) {
    if (accountId) {
      // Initialize the Clevertap object manually
      window.ClevertapReact = {
        initialize: function (accountId) {
          window.clevertap = {
            event: [],
            profile: [],
            account: [],
            onUserLogin: [],
            notifications: [],
          };

          window.clevertap.account.push({
            id: accountId,
          });

          // Load Clevertap JS SDK
          const wzrk = document.createElement('script');
          wzrk.type = 'text/javascript';
          wzrk.async = true;
          wzrk.src = document.location.protocol === 'https:'
            ? 'https://d2r1yp2w7bby2u.cloudfront.net/js/clevertap.min.js'
            : 'http://static.clevertap.com/js/clevertap.min.js';
          
          wzrk.onload = function () {
            console.log('CleverTap script loaded successfully.');
            setTimeout(() => {
              //Disable the prompt for stage
              if (!isStage) {
                showNotificationPrompt();
              }
            }, 60000);
          };

          document.head.appendChild(wzrk);
        },

        // To send events to Clevertap
        event: function (name, payload) {
          if (typeof window !== 'undefined' && window.clevertap && window.clevertap.event) {
            if (payload) {
              window.clevertap.event.push(name, payload);
            } else {
              window.clevertap.event.push(name);
            }
          }
        },

        logout: function () {
          if (typeof window !== 'undefined' && window.clevertap) {
            window.clevertap.logout();
          }
        },
      };

      // Initialize Clevertap with the given accountId
      window.ClevertapReact.initialize(accountId);
      initClever = true;

      console.log("CleverTap Initialized");
    } else {
      console.error("CleverTap Tracking ID not found");
    }
  }
};

export const showNotificationPrompt = (title='Want to Stay Updated?', body='Get the latest updates on your activities and relevant content, sent right to you') => {
  if (typeof window !== 'undefined' && window.clevertap) {
    window.clevertap.notifications.push({
      titleText: title,
      bodyText: body,
      okButtonText: 'Yes',
      rejectButtonText: 'No',
      okButtonColor: '#935073',
      serviceWorkerPath: '/clevertap_sw.js',
      askAgainTimeInSeconds: 604800, //7 days
    });
    console.log('CleverTap notification prompt initialized.');
  }
};

export const logOnReaload = async (resp = {}) => {
  let eventPayload = {
    "Screen Name": typeof window !== 'undefined' ? (window.location.pathname === "/" ? "Home" : window.location.pathname.slice(1)) : '',
    "Screen Title": typeof window !== 'undefined' ? window.location.pathname : '',
    "Screen URL": typeof window !== 'undefined' ? window.location.pathname : '',
    "Source": "Web",
    "User ID": resp?.user_id || "",
    "Flow ID": "",
    "Status": resp?.status || "",
    "Device ID": "",
    "Channel": "",
    "Campaign": "",
    "Device OS": typeof window !== 'undefined' ? getOperatingSystem() : '',
    "Useragent": typeof window !== 'undefined' ? window?.navigator?.userAgent : '',
    "Reason": resp.message || "",
    "Time Spend On Screen": "",
    "Identity": resp.user_id || ""
  }
  console.log(eventPayload);
  if (!initClever) {
    await initCleverTap();
  }
  if (!isBot() && typeof window !== 'undefined' && window.ClevertapReact) {
    window.ClevertapReact.event("Reload", eventPayload);
  }
};

export const logEachPageView = async (resp = {}) => {
  const data = typeof window !== 'undefined' ? localStorage?.getItem("selfData") : null;
  const userId = typeof window !== 'undefined' ? localStorage?.getItem("UserId") : null;
  const selfdata = data ? JSON.parse(data) : {};
  let eventPayload = {
    "Screen Name": resp?.screenName || (typeof window !== 'undefined' ? window.location.pathname.slice(1) : ''),
    "Screen URL": typeof window !== 'undefined' ? window?.location?.pathname : '',
    "Login Status": (resp?.userId || selfdata?.userId || userId) ? "Logged In" : "guest",
    "Previous Screen": resp?.prevScreen || (typeof document !== 'undefined' ? document.referrer : ''),
    "Previous URL": typeof document !== 'undefined' ? document.referrer : '',
    "User Id": selfdata?.userId || userId || '',
    "User Tag": selfdata?.role?.[0]?.name || '',
    "Device OS": typeof window !== 'undefined' ? getOperatingSystem() : '',
    "Useragent": typeof window !== 'undefined' ? window?.navigator?.userAgent : '',
  }
  console.log(eventPayload);
  if (!initClever) {
    await initCleverTap();
  }
  if (!isBot() && typeof window !== 'undefined' && window.ClevertapReact) {
    window.ClevertapReact.event("Page View", eventPayload);
  }
};

export const signInPageViewAction = async (resp = {}) => {
  let eventPayload = {
    "User ID": resp?.user_id || "",
  }
  if (!initClever) {
    await initCleverTap();
  }
  if (!isBot() && typeof window !== 'undefined' && window.ClevertapReact) {
    window.ClevertapReact.event("Sign In Page View", eventPayload);
  }
};

// Base CommonEvent function - can be extended for specific events
export const CommonEvent = async (eventName, properties = {}) => {
  const guestUuid = typeof window !== 'undefined' ? localStorage.getItem('guest_uuid') : '';
  const data = typeof window !== 'undefined' ? getFromLocalStorage("selfData") : null;
  const selfdata = data ? JSON.parse(data) : {};
  
  let eventPayload;
  
  // For events that use capture-event API payload structure, map to CleverTap format
  if (eventName === 'HK_SIGNUP_CLICK' || eventName === 'HK_AGORA_ACTIONS') {
    // Map capture-event API payload to CleverTap format (convert snake_case to Title Case)
    eventPayload = {
      "Session ID": properties.session_id || '',
      "Login Status": properties.login_status || '',
      "Device OS": properties.device_os || '',
      "CTA Location": properties.CTA_location || '',
      "Screen Title": properties.screen_title || '',
      "Screen Name": properties.screen_name || '',
      "Session Link": properties.session_link || '',
      "Screen URL": properties.screen_URL || '',
      "Previous Screen": properties.previous_screen || '',
      "Previous URL": properties.previous_url || '',
      "Device ID": properties.device_id || '',
      "Status Rank": properties.status_rank || '',
      "Source": properties.source || '',
      "Collection": properties.collection || '',
      "Module Type": properties.module_type || '',
      "Session Status": properties.session_status || '',
      "GA Client ID": properties.ga_client_id || '',
      "CTA Name": properties.CTA_name || '',
      "Guest UID": properties.guest_uuid || properties.device_id || '',
      "Origin": properties.origin || '',
      "CTA_Option": properties.CTA_Option || properties.origin || '',
      "Useragent": properties.useragent || '',
      "Flow ID": properties.flow_id || '',
      "Email": properties.Email || properties.email || '',
    };
    
    // Add event-specific fields
    if (eventName === 'HK_AGORA_ACTIONS') {
      eventPayload["Action Name"] = properties.action_taken || '';
    }
    if (eventName === 'HK_SIGNUP_CLICK') {
      // Additional fields for signup if needed
    }
  } else {
    // For other events, use the standard format
    const {
      screenName = properties?.screenName || "",
      email = getFromLocalStorage("e-mail") || properties?.email || "",
      flowID = properties.flowID || "",
      deviceID = guestUuid || properties?.deviceID || "",
      identity = properties.user_id || properties?.userId || selfdata?.userId || "",
      source = getUserPlatform(),
      user_id = properties.user_id || properties?.userId || selfdata?.userId || "",
      screenTitle = properties?.screenName || properties?.screenTitle || "",
      ...dynamicParams
    } = properties;

    eventPayload = {
      "Screen Name": screenName,
      "Screen Title": screenTitle || (typeof window !== 'undefined' ? document.title : ''),
      "Screen URL": typeof window !== 'undefined' ? window.location.pathname : '',
      "Login Status": identity ? "Logged in user" : "Guest",
      "Source": source,
      "Flow ID": flowID,
      "Device ID": deviceID,
      "Device OS": typeof window !== 'undefined' ? getOperatingSystem() : '',
      "Useragent": typeof window !== 'undefined' ? window?.navigator?.userAgent : '',
      "Email": email,
      "User Id": user_id,
      "Previous Screen": properties?.prevScreen || (typeof document !== 'undefined' ? document.referrer : ''),
      "Previous URL": typeof document !== 'undefined' ? document.referrer : '',
      ...(properties?.statusRank && { "Status Rank": properties?.statusRank || '' }),
      ...dynamicParams,
    };
    
    // For hk_successfull_signup, ensure guest_uuid and origin are included
    if (eventName === 'HK_SUCCESSFULL_SIGNUP' || eventName === 'hk_successfull_signup') {
      // Get guest_uuid from localStorage if not in properties, fallback to device_id
      if (!eventPayload["Guest UID"] && !eventPayload["Guest Id"]) {
        const storedGuestUuid = typeof window !== 'undefined' ? localStorage.getItem('guest_uuid') : '';
        const deviceId = eventPayload["Device ID"] || properties?.deviceID || properties?.device_id || '';
        eventPayload["Guest UID"] = storedGuestUuid || guestUuid || deviceId || '';
        eventPayload["Guest Id"] = storedGuestUuid || guestUuid || deviceId || '';
      }
      
      // Get origin from properties, or default to "Agora" for events
      // Note: We don't check URL/cookie here as those are for unlock_frontend, not for event tracking
      let origin = properties?.origin || eventPayload["Origin"] || eventPayload["origin"] || '';
      
      // If still no origin, default to "Agora" for unlock_meet events
      if (!origin) {
        origin = 'Agora';
      }
      
      eventPayload["Origin"] = origin;
      eventPayload["origin"] = origin;
    }
  }

  console.log('CommonEvent called:', eventName, eventPayload);
  
  // Ensure CleverTap is initialized
  if (!initClever) {
    await initCleverTap();
  }
  
  // Convert event name to lowercase for CleverTap (CleverTap uses lowercase event names)
  // e.g., 'HK_AGORA_ACTIONS' -> 'hk_agora_actions'
  let clevertapEventName = eventName.toLowerCase();
  if (eventName === 'HK_AGORA_ACTIONS') {
    clevertapEventName = 'hk_agora_actions';
  } else if (eventName === 'HK_SIGNUP_CLICK') {
    clevertapEventName = 'hk_signup_click';
  } else if (eventName === 'HK_SUCCESSFULL_SIGNUP' || eventName === 'hk_successfull_signup') {
    clevertapEventName = 'hk_successfull_signup';
  }
  
  // For hk_successfull_signup, ensure guest_uuid and origin are included
  if (clevertapEventName === 'hk_successfull_signup') {
    // Get guest_uuid from localStorage if not in properties, fallback to device_id
    if (!eventPayload["Guest UID"] && !eventPayload["Guest Id"]) {
      const storedGuestUuid = typeof window !== 'undefined' ? localStorage.getItem('guest_uuid') : '';
      const deviceId = eventPayload["Device ID"] || properties?.deviceID || properties?.device_id || '';
      eventPayload["Guest UID"] = storedGuestUuid || guestUuid || deviceId || '';
      eventPayload["Guest Id"] = storedGuestUuid || guestUuid || deviceId || '';
    }
    
    // Get origin from properties, or default to "Agora" for events
    // Note: We don't check URL/cookie here as those are for unlock_frontend, not for event tracking
    let origin = properties?.origin || eventPayload["Origin"] || eventPayload["origin"] || '';
    
    // If still no origin, default to "Agora" for unlock_meet events
    if (!origin) {
      origin = 'Agora';
    }
    
    eventPayload["Origin"] = origin;
    eventPayload["origin"] = origin;
  }
  
  // Check if we can send the event
  if (isBot()) {
    console.warn('CleverTap event not sent - bot detected');
    return;
  }
  
  if (typeof window === 'undefined') {
    console.warn('CleverTap event not sent - window is undefined');
    return;
  }
  
  // Ensure ClevertapReact exists, if not, initialize it
  if (!window.ClevertapReact) {
    console.warn('ClevertapReact not found, initializing...');
    await initCleverTap();
  }
  
  // Send the event
  if (window.ClevertapReact && typeof window.ClevertapReact.event === 'function') {
    try {
      // Check if SDK is loaded (not just the queue array)
      const isSDKLoaded = () => {
        return typeof window.clevertap !== 'undefined' && 
               typeof window.clevertap.event === 'object' && 
               typeof window.clevertap.event.push === 'function' &&
               !Array.isArray(window.clevertap.event);
      };
      
      // Wait a bit for SDK to load if it's not loaded yet
      if (!isSDKLoaded()) {
        console.log('CleverTap SDK not fully loaded, waiting up to 500ms...');
        // Wait for SDK to load (with timeout)
        const maxWait = 500;
        const startTime = Date.now();
        while (!isSDKLoaded() && (Date.now() - startTime < maxWait)) {
          await new Promise(resolve => setTimeout(resolve, 100));
        }
      }
      
      // Send the event (will be queued if SDK not loaded, or sent immediately if loaded)
      window.ClevertapReact.event(clevertapEventName, eventPayload);
      console.log(`✅ CleverTap event queued/sent: ${clevertapEventName}`, eventPayload);
      
      // Also log the current state of clevertap for debugging
      if (window.clevertap && window.clevertap.event) {
        const sdkLoadedNow = typeof window.clevertap.event.push === 'function' && !Array.isArray(window.clevertap.event);
        const queueLength = Array.isArray(window.clevertap.event) ? window.clevertap.event.length : 'SDK loaded';
        console.log('CleverTap event queue state:', queueLength, 'SDK loaded:', sdkLoadedNow);
        
        // If SDK is loaded, give it a moment to process the event
        if (sdkLoadedNow) {
          console.log('CleverTap SDK is loaded - event should be sent immediately');
          // Small delay to allow SDK to process
          await new Promise(resolve => setTimeout(resolve, 100));
        } else {
          console.log('CleverTap SDK not yet loaded - event queued, will be sent when SDK loads');
          // Wait a bit longer for SDK to potentially load and process the queue
          await new Promise(resolve => setTimeout(resolve, 150));
        }
      }
    } catch (error) {
      console.error('Error sending CleverTap event:', error);
    }
  } else {
    console.warn('CleverTap event not sent - ClevertapReact.event is not a function:', {
      eventName: clevertapEventName,
      hasClevertapReact: !!window.ClevertapReact,
      eventType: window.ClevertapReact ? typeof window.ClevertapReact.event : 'N/A'
    });
  }
};
