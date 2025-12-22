import React from 'react';
import images from 'src/utils/imageUtils';
import StickyWrapper from "src/containers/DiscussionFeed/StickyWrapper";
import { Box, Button, Typography } from "@mui/material";
import Image from 'next/image';
import { useSelector } from 'react-redux';
import RadioButtonCheckedOutlinedIcon from '@mui/icons-material/RadioButtonCheckedOutlined';
import { getOrCreateGuestUUID, getUserPlatform, getOperatingSystem } from 'src/utils/commonUtils';
import { sendTrackingEvent } from 'src/services/DiscussionService';
import { CommonEvent } from 'src/utils/analyticsClever';

const LayoutHeader = ({
    isMobile = false,
    title = '',
    isLoggedIn = false,
    discussionId = null
}) => {
    const recordingStatus = useSelector((state) => state?.agoraDiscussion?.recordingStatus);

    const handleSignUpClick = async () => {
        // Build tracking event payload for HK_SIGNUP_CLICK
        const deviceId = getOrCreateGuestUUID() || '';
        const deviceOs = getOperatingSystem();
        const source = getUserPlatform();
        const currentUrl = typeof window !== 'undefined' ? window.location.href : '';
        const screenUrl = typeof window !== 'undefined' ? window.location.pathname : '/';
        const previousScreen = typeof document !== 'undefined' ? document.referrer : '';
        const userAgent = typeof window !== 'undefined' ? navigator.userAgent : '';
        
        // Get email from localStorage if available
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
            "CTA_Option": "Agora"
        };
        
        // Send CleverTap event with same payload as capture-event
        // Await to ensure event is sent before redirecting
        await CommonEvent('HK_SIGNUP_CLICK', trackingEventData);
        
        // Send tracking event using fetch with keepalive
        // This ensures the request completes even if page navigates away
        const apiEndpoint = process.env.NEXT_PUBLIC_API_ENDPOINT || '';
        const captureEventUrl = `${apiEndpoint}v1/herkey/tracking/events/capture-event`;
        
        // Get token - use hardcoded token from instance.js or from localStorage
        const token = typeof window !== 'undefined' 
            ? (localStorage.getItem('auth-token') || localStorage.getItem('auth_token') || 'eyJhbGciOiJSUzUxMiIsInR5cCI6IkpXVCJ9.eyJ0b2tlbl9rZXkiOiJhbm9uXzY2NDc1YTkzOWYzMDkzODBiNjg1OTI2YzQxZTA2YzAxNzVjNmJlZjZhYjJiYmY3N2IzZTNmZTkyYmI2OWViMjgiLCJwYXRoIjoiYW5vbl91c2VyX3Rva2VuX2J1Y2tldC9hbm9uXzY2NDc1YTkzOWYzMDkzODBiNjg1OTI2YzQxZTA2YzAxNzVjNmJlZjZhYjJiYmY3N2IzZTNmZTkyYmI2OWViMjgiLCJleHBpcnkiOjE3Njc0MjYwNjYsInR5cGUiOiIyZiIsImlhdCI6MTc2NDgzNDA2NX0.e24CSBCot8U8MEiogT0108OgPZ5ZolG9dtnsS9zRkQqurx38BogXOTp2P79GzXn0AOcwpwMkSMQTY-39g7KgX2Un_HYUnyTNAnw3LO-wToFNUBnQWm_alBPrGIXs2hDNIuxEAS_sgEho0uN5q_LlaH1rGPAoFCAILmOD-lxjyvfJ6981ZgDkMMh6TXYeQ7cn9lXioos4ohqv4KaifvbnRRgxpkMbbfrMUaXlgYgbD4vUzikXm2K3V1gduAmoEJtLNhA8VRyrqI7qmH-ajsDTEqKiDBJzbyvHqlas3VabSL7HPKrLtvg4LvJAfpSXCiXbGK26-5vQdaemk4c-KZ5o0g')
            : '';
        
        // Use fetch with keepalive to ensure request completes even during page navigation
        fetch(captureEventUrl, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Token ${token}`
            },
            body: JSON.stringify(trackingEventData),
            keepalive: true // Critical: ensures request completes even if page unloads
        }).catch(error => {
            console.error('Error sending HK_SIGNUP_CLICK tracking event:', error);
        });
        
        const unlockFrontendUrl = process.env.NEXT_PUBLIC_UNLOCK_FRONTEND_URL || 'http://localhost:3000';
        
        // Redirect to sign-up with origin and redirect parameters
        // Redirect parameter will bring user back to meet platform after sign-up
        const currentMeetingUrl = typeof window !== 'undefined' ? encodeURIComponent(window.location.href) : '';
        const signUpUrl = `${unlockFrontendUrl}/sign-up?origin=meet_platform${currentMeetingUrl ? `&redirect=${currentMeetingUrl}` : ''}`;
        
        // Wait a bit longer to ensure CleverTap event is fully processed before navigation
        // The keepalive flag on fetch ensures API request completes even after navigation
        setTimeout(() => {
            window.location.href = signUpUrl;
        }, 200);
    };
    return (
        <StickyWrapper
            bgColor='bg-[#935073]'
            header={
                <Box
                    style={{
                        display: 'flex',
                        flexDirection: isMobile ? 'column' : 'row',
                        alignItems: isMobile ? 'flex-start' : 'center',
                        width: '100%',
                        margin: '0.8rem'
                    }}
                >
                    <Image
                        src={images.plainLogo}
                        alt='Herkey'
                        width={89}
                        height={30}
                    />
                    <Box
                        mt={['5px', '0']}
                        sx={{
                            textAlign: ['left', 'center'],
                        }}
                        display={'flex'}
                        justifyContent={['left', 'center']}
                        width={['100%', 'calc(100% - 160px)']}
                    >
                        <Typography
                            color={'#FFF'}
                            variant='body2'
                            fontSize={['14px', '20px']}
                            fontWeight={['400', '500']}
                            maxWidth={['320px', '420px', '620px']}
                            noWrap='true' >
                            {title || ''}
                        </Typography>
                        

                    </Box>
                    <Box
                        sx={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: '12px',
                            position: 'absolute',
                            right: isMobile ? '15px' : '20px',
                            top: isMobile ? '10px' : '50%',
                            transform: isMobile ? 'none' : 'translateY(-50%)',
                        }}
                    >
                        {!isLoggedIn && (
                            <Button
                                onClick={handleSignUpClick}
                                sx={{
                                    background: 'rgba(255,255,255,.08)',
                                    color: '#FFF',
                                    fontSize: '14px',
                                    height: '32px',
                                    width: '70px',
                                    textTransform: 'none',
                                    '&:hover': {
                                        color: 'inherit',
                                        background: 'rgba(255,255,255,.08)',
                                    },
                                }}
                            >
                                Sign Up
                            </Button>
                        )}
                        {recordingStatus === "Recording" && (
                            <Button size='small' variant='contained'
                                sx={{
                                    fontSize: ['10px', '12px'],
                                    color: '#D1D5DB',
                                    backgroundColor: 'rgba(55, 65, 81, 0.5)',
                                    height: '24px',
                                    padding: '0 8px',
                                    '&:hover': {
                                        backgroundColor: 'rgba(55, 65, 81, 0.7)',
                                    }
                                }}>
                                <RadioButtonCheckedOutlinedIcon
                                    sx={{ color: '#EF4444', width: ['18px', '20px'], marginRight: '4px' }}
                                />
                                Recording
                            </Button>
                        )}
                        </Box>
                </Box>
            }
            paddingbtm={false}
        >
        </StickyWrapper>
    )
}

export default LayoutHeader;