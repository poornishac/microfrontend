/**
 * Helper utility functions for the application
 */

import { getOrCreateGuestUUID, getOperatingSystem, getUserPlatform } from 'src/utils/commonUtils';
import { CommonEvent } from 'src/utils/analyticsClever';
import { sendTrackingEvent } from 'src/services/DiscussionService';

/**
 * Check if the application is running in development environment
 * @returns {boolean} true if in development, false otherwise
 */
export const isDevEnvironment = () => {
    return process.env.NODE_ENV === 'development';
};

export const sendAgoraActionEvent = async (actionName, router = null, tokenData = null) => {
    const deviceId = getOrCreateGuestUUID() || '';
    const deviceOs = getOperatingSystem();
    const source = getUserPlatform();
    const sessionId = router?.query?.discussionId || '';
    const currentUrl = typeof window !== 'undefined' ? window.location.href : '';
    const screenUrl = typeof window !== 'undefined' ? window.location.pathname : '';
    const previousScreen = typeof document !== 'undefined' ? document.referrer : '';
    const userAgent = typeof window !== 'undefined' ? navigator.userAgent : '';
    const unlockFrontendUrl = process.env.NEXT_PUBLIC_UNLOCK_FRONTEND_URL || 'http://localhost:3000';
    
    const sessionLink = sessionId ? `${unlockFrontendUrl}/sessions/${sessionId}` : '';
    
    const loginStatus = tokenData?.is_guest === true ? 'Guest' : 'Logged In';
    
    const getGAClientId = () => {
        if (typeof document === 'undefined') return '';
        const cookies = document.cookie.split(';');
        for (let cookie of cookies) {
            const [name, value] = cookie.trim().split('=');
            if (name === '_ga') {
                // GA cookie format: _ga=GA1.2.1828613510.1764829585
                const parts = value.split('.');
                if (parts.length >= 4) {
                    return `${parts[2]}.${parts[3]}`;
                }
            }
        }
        return '';
    };
    
    // Determine screen name based on action
    const screenName = "Join Meeting";
    const screenTitle = "Join Meeting";
    
    const trackingEventData = {
        "event_name": "HK_AGORA_ACTIONS",
        "action_taken": actionName,
        "module_type": "Sessions",
        "CTA_location": screenName,
        "CTA_name": actionName,
        "collection": "",
        "screen_name": screenName,
        "screen_title": screenTitle,
        "source": source,
        "session_id": sessionId,
        "session_link": sessionLink,
        "device_id": deviceId,
        "device_os": deviceOs,
        "useragent": userAgent,
        "previous_screen": previousScreen,
        "previous_url": previousScreen,
        "screen_URL": screenUrl,
        "login_status": loginStatus,
        "session_status": "live",
        "status_rank": 1,
        "ga_client_id": getGAClientId() || '',
        "guest_uid": deviceId,
        "origin": "Agora",
        "CTA_Option": "Agora",
        role: tokenData?.role?.mod ? "Moderator" : "Audience" || '',
        user_id: tokenData?.user_id || '',
        email: "",
        username: tokenData?.username || '',
    };
    
    await CommonEvent('HK_AGORA_ACTIONS', trackingEventData).catch(error => {
        console.error(`Error sending HK_AGORA_ACTIONS CleverTap event for ${actionName}:`, error);
    });
    
    sendTrackingEvent(trackingEventData).catch(error => {
        console.error(`Error sending HK_AGORA_ACTIONS tracking event for ${actionName}:`, error);
    });
};
