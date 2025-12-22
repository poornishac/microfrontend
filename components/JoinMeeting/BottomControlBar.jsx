import { Badge, Box, IconButton, Tooltip, Typography, useMediaQuery, useTheme, CircularProgress } from "@mui/material";
import React, { useEffect, useState, useRef, useCallback } from "react";
import { useRouter } from "next/router";
import MicIcon from "@mui/icons-material/Mic";
import MicOffIcon from '@mui/icons-material/MicOff';
import MicOffOutlinedIcon from '@mui/icons-material/MicOffOutlined';
import VideocamIcon from "@mui/icons-material/Videocam";
import VideocamOffIcon from '@mui/icons-material/VideocamOff';
import VideocamOffOutlinedIcon from '@mui/icons-material/VideocamOffOutlined';
import CallEndIcon from "@mui/icons-material/CallEnd";
import GroupsIcon from '@mui/icons-material/Groups';
import ChatIcon from '@mui/icons-material/Chat';
import Icon from "src/icon";
import { useDispatch, useSelector } from 'react-redux';
import MobileCarouselDrawer from "src/components/JoinMeeting/MobileCarouselDrawer";
import LayoutControlButton from "./LayoutControlButton";
import InfoAlert from "src/atoms/Agora/Alert/InfoAlert";
import { AGORA_EVENTS, AGORA_SIDE_PANEL, AGORA_USER_ROLE, AGORA_LAYOUT, qualityStatusMap } from 'src/consts';
import { Icon as Iconify } from '@iconify/react';
import { updateUserList, setActiveSidePanel, setChannel, setLayout, clearRTMClient, setAgoraSessionRecordingStatus, resetAgoraDiscussionState, setAgoraSessionSid, setAgoraSessionResourceId, updateUserNetworkQuality, setRTMClient } from 'src/redux/slices/agoraDiscussionSlice';
import ControlButton from "./ControlButton";
import RadioButtonCheckedOutlinedIcon from '@mui/icons-material/RadioButtonCheckedOutlined';
import InfoModal from "src/atoms/Agora/Modal/InfoModal";
import RtmClient from 'src/utils/agoraRTMClient';
import { commonPostMethod } from 'src/services/CommonServices';
import useInterceptBrowserBack from "src/hooks/useBackButtonInterceptor";
import { sendAgoraActionEvent } from "@/helpers";
import { createApiEndpoint } from "src/services/helpers";
import axiosInstance from "src/services/instance";
import { getActiveRecording } from "src/services/DiscussionService";
import Cookies from 'js-cookie';
import { showSignUpPopup } from 'src/utils/popupHandler';
// import {JoinMeeting} from "src/pages/join-meeting/[discussionId]";

export const BottomControlBar = ({ tokenData, setShowPeoplePanel, showPeoplePanel, setShowSidePanel,
    showSidePanel, handleToggleVideo, handleToggleAudio, client, handleToggleScreenShare, screenTrackRef, screenShareClientRef }) => {
    const channel = useSelector((state) => state.agoraDiscussion.channel);
    const rtmClient = useSelector((state) => state?.agoraDiscussion?.rtmClient);
    const unreadMsgCount = useSelector((state) => state?.agoraDiscussion?.unreadMsgCount);
    const recordingStatus = useSelector((state) => state?.agoraDiscussion?.recordingStatus);
    const agoraSid = useSelector((state) => state?.agoraDiscussion?.sid);
    const agoraResourceId = useSelector((state) => state?.agoraDiscussion?.resourceId);
    const loadingStates = useSelector((state) => state?.agoraDiscussion?.loadingStates);
    const errorStates = useSelector((state) => state?.agoraDiscussion?.errorStates);
    const router = useRouter();
    const theme = useTheme();

    // Define breakpoints for responsive design
    const isMobile = useMediaQuery(theme.breakpoints.down('sm')); // Width < 600px
    const isDesktop = useMediaQuery(theme.breakpoints.up('md')); // Width >= 960px

    // State for toggling audio, video, and screen share
    const [isAudioOn, setIsAudioOn] = useState(false);
    const [isVideoOn, setIsVideoOn] = useState(false);
    const [isRaiseHand, setIsRaiseHand] = useState(false);
    const [isShareScreen, setIsShareScreen] = useState(false);
    const [showPopup, setShowPopup] = useState(false);
    const [showLeaveConfirm, setShowLeaveConfirm] = useState(false);
    const [isReconnecting, setIsReconnecting] = useState(false);
    // State to track window width for client-side rendering
    const [windowWidth, setWindowWidth] = useState(0);
    const layoutSelected = useSelector((state) => state?.agoraDiscussion?.layoutSelected);
    const userList = useSelector((state) => state.agoraDiscussion.userList);
    const localUser = userList.find(user => user.isSelf);
    const dispatch = useDispatch();
    const [audioPermission, setAudioPermission] = useState(false);
    const [videoPermission, setVideoPermission] = useState(false);
    const [recordingDetails, setRecordingDetails] = useState(null);
    const [showEndReminder, setShowEndReminder] = useState(false);
    const [permissionsChecked, setPermissionsChecked] = useState(false);
    const shown10Min = useRef(false);
    const shown1Min = useRef(false);
    const [reminderType, setReminderType] = useState(null);
    const APP_ID = process.env.NEXT_PUBLIC_AGORA_APP_ID;
    const CUSTOMER_ID = process.env.NEXT_PUBLIC_AGORA_CUSTOMER_ID;
    const CUSTOMER_CERTIFICATE = process.env.NEXT_PUBLIC_AGORA_CUSTOMER_CERTIFICATE;
    const USER_INITIAL = process.env.NEXT_PUBLIC_CDN_BASE_URL;
    const [activeSpeakerUid, setActiveSpeakerUid] = useState(null);
    const previousLayoutRef = useRef(null);
    const [userJoinedChannel, setUserJoinedChannel] = useState(false);


    const handleRecordClick = () => {
        try { console.log('[Record] handleRecordClick fired. Status:', recordingStatus); } catch {}
        if(recordingStatus == 'Processing'){
            return;
        }
        if (recordingStatus == "Record" || recordingStatus == '' || recordingStatus == 'Failed to start') {
            startCloudRecording();
        } else if ( recordingStatus !== 'Failed to start' ) {
            stopRecording();
        }
    };
    useEffect(() => {
        if (!client || !channel || !localUser?.uid) return;
      
        const handleNetworkQuality = async (stats) => {
            const uplink = stats.uplinkNetworkQuality;
            const downlink = stats.downlinkNetworkQuality;
            const worst = Math.max(uplink, downlink);

            const lastQuality = {
                uplink,
                downlink,
                statusCode: worst,
                statusText: qualityStatusMap[worst] || "Unknown"
            };

            const existingUser = userList?.find(u => u.uid === localUser.uid);
            const oldNetworkQuality = existingUser?.networkQuality || {};

            const updatedUsers = userList?.map(u =>
                u.uid === localUser.uid
                    ? { ...u, networkQuality: lastQuality, role: localUser.role }
                    : u
            );

            let hasChanged = Object.keys(lastQuality).some(
                key => lastQuality[key] !== oldNetworkQuality[key]
            );

            const oldStatusCode = Number(oldNetworkQuality?.statusCode);
            const newStatusCode = Number(lastQuality?.statusCode);

            if (newStatusCode == 6) {
                setIsReconnecting(true);
            }

            if (oldStatusCode == 6 && newStatusCode < 6) {
                if (newStatusCode == 0) {
                    hasChanged = false;
                } else {
                    await cleanUpTracksAndRedirect('/feed', true);
                }
            }

            if (hasChanged) {
                dispatch(updateUserList(updatedUsers));
                getActiveRecording(router?.query?.discussionId).then((resp) => {
                    if(resp?.body?.resourceId){
                        dispatch(setAgoraSessionSid(resp?.body?.sid));
                        dispatch(setAgoraSessionResourceId(resp?.body?.resourceId));
                        dispatch(setAgoraSessionRecordingStatus('Recording'))
                    }
                });
            }

            if (newStatusCode >= 4 && newStatusCode < 6) {
                const msg = {
                    type: "USER_NETWORK_QUALITY",
                    uid: localUser.uid,
                    username: localUser.username || "Anonymous",
                    avatar: localUser.avatar || "Avatar",
                    role: localUser.role || "audience",
                    raisedHand: localUser.raisedHand || false,
                    audioEnabled: localUser.audioEnabled || false,
                    videoEnabled: localUser.videoEnabled || false,
                    isSpeaking: localUser.isSpeaking || false,
                    networkQuality: lastQuality
                };
                try {
                    channel.sendMessage({ text: JSON.stringify(msg) })
                } catch (err) {
                    console.warn('>>> Failed to send network quality (sync)', err);
                }
            }
        };
    
        client.on("network-quality", handleNetworkQuality);
    
        return () => {
            client.off("network-quality", handleNetworkQuality);
        };
      }, [client, channel, localUser, userList, dispatch]);
      

    useEffect(() => {
        if (!client) return;
        client.enableAudioVolumeIndicator && client.enableAudioVolumeIndicator();

        const volumeHandler = (volumes) => {
            if (volumes.length > 0) {
                // Sort by descending volume level
                const sortedVolumes = volumes.sort((a, b) => b.level - a.level);

                // Find first user whose video is enabled
                let chosenSpeaker = null;
                for (let v of sortedVolumes) {
                    const user = userList.find(u => u.uid === v.uid);
                    if ((user?.videoEnabled || user?.audioEnabled) && !(user.username?.toLowerCase().includes("screen"))) {
                        chosenSpeaker = v.uid;
                        break;
                    }
                }
                // If no user with video enabled found, fallback to first in sortedVolumes
                if (!chosenSpeaker) {
                    chosenSpeaker = sortedVolumes[0].uid;
                }

                if (chosenSpeaker !== activeSpeakerUid) {
                    setActiveSpeakerUid(chosenSpeaker);
                }
            }
        };

        client.on && client.on("volume-indicator", volumeHandler);
        return () => {
            client.off && client.off("volume-indicator", volumeHandler);
        };
    }, [client, userList, activeSpeakerUid]);


    useEffect(() => {
        const interval = setInterval(() => {
            // const eligibleUser = userList.find(u => 
            //     (u.role === AGORA_USER_ROLE.MOD || u.role === AGORA_USER_ROLE.PRESENTER) &&
            //     u.networkQuality?.statusText === "Excellent"
            // );
        
            // if (!eligibleUser || eligibleUser.uid !== localUser.uid ) return;
            if (recordingStatus == "Recording") {
                queryRecordingStatus();
            }
        }, 20000); //20 seconds

        return () => clearInterval(interval);
    }, [recordingStatus]);

    useEffect(() => {
        const allUserIds = userList.map(user => user.uid);
        const screenSharer = userList.find(
            user =>
                user.screenSharingEnabled &&
                user.username?.toLowerCase().includes("screen")
        );
        // const eligibleUser = userList.find(u => 
        //     (u.role === AGORA_USER_ROLE.MOD || u.role === AGORA_USER_ROLE.PRESENTER) &&
        //     u.networkQuality?.statusText === "Excellent"
        // );
    
        // if (!eligibleUser || eligibleUser?.uid !== localUser?.uid ) return;
    
        if (recordingStatus === "Recording" && agoraResourceId && agoraSid) {
            // Generate the current layout config
            let currentLayoutConfig;
            if (!!screenSharer) {
                currentLayoutConfig = generateLayoutNew(true, screenSharer?.uid, allUserIds, activeSpeakerUid);
            } else {
                currentLayoutConfig = generateLayoutNew(false, null, allUserIds, activeSpeakerUid);
            }

            // Compare with previous layout config
            const currentLayoutString = JSON.stringify(currentLayoutConfig);
            
            // Only update if layout config has actually changed
            if (previousLayoutRef.current !== currentLayoutString) {
                console.log('[Recording Layout] Layout config changed, updating...', {
                    previousLength: previousLayoutRef.current?.length,
                    currentLength: currentLayoutString?.length,
                    layoutConfig: currentLayoutConfig
                });
                previousLayoutRef.current = currentLayoutString;
                
                // Pass the already-generated layout config to avoid regenerating it
                updateRecordingLayout(currentLayoutConfig, screenSharer);
            } else {
                console.log('[Recording Layout] Layout config unchanged, skipping API call');
            }
        }
    }, [userList, agoraResourceId, agoraSid, activeSpeakerUid, recordingStatus]);

    const updateRecordingLayout = async (layoutConfig, screenSharer) => {
        try {
            console.log('[Recording Layout] updateRecordingLayout API called');
            
            const allUserIds = userList.map(user => user.uid);
            const backgroundConfig = userList.map(user => ({
                "uid": user.uid.toString(),
                "image_url": `${USER_INITIAL}/uploads/v1/alphabet/${user?.username?.[0].toLowerCase()}.png?v=1`,
                "render_mode": 1
            }));
            backgroundConfig.push({
                "uid": "2",
                "image_url": `${USER_INITIAL}/uploads/v1/alphabet/a.png?v=1`,
                "render_mode": 1
            });
            
            const payload = {
                "cname": channel?.name,
                "uid": "2",
                "clientRequest": {
                    "backgroundConfig": backgroundConfig,
                    "layoutConfig": layoutConfig,
                    "mixedVideoLayout": 3
                }
            };

            if(payload.clientRequest.layoutConfig.length > 0){
                const response = await fetch(`https://api.agora.io/v1/apps/${APP_ID}/cloud_recording/resourceid/${agoraResourceId}/sid/${agoraSid}/mode/mix/updateLayout`, {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json;charset=utf-8',
                        'Authorization': 'Basic ' + btoa(`${CUSTOMER_ID}:${CUSTOMER_CERTIFICATE}`),
                    },
                    body: JSON.stringify(payload),
                });
                if (response.ok) {
                    const data = await response.json();
                    console.log("Layout updated successfully:", data);
                } else {
                    const errorText = await response.text();
                    console.error("Failed to update layout:", errorText);
                }
            } 

            // const response = await fetch(`https://api.agora.io/v1/apps/${APP_ID}/cloud_recording/resourceid/${agoraResourceId}/sid/${agoraSid}/mode/mix/updateLayout`, {
            //     method: 'POST',
            //     headers: {
            //         'Content-Type': 'application/json;charset=utf-8',
            //         'Authorization': 'Basic ' + btoa(`${CUSTOMER_ID}:${CUSTOMER_CERTIFICATE}`),
            //     },
            //     body: JSON.stringify(payload),
            // });

            
        } catch (error) {
            console.error("Error updating recording layout:", error);
        }
    }


    useEffect(() => {
        // Check audio permissions
        const checkAudio = async () => {
            try {
                const micPermission = await navigator.permissions.query({ name: 'microphone' });

                if (micPermission.state === 'granted') {
                    setAudioPermission(true);
                } else {
                    // Fallback: try getUserMedia
                    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
                    setAudioPermission(true);
                    stream.getTracks().forEach(track => track.stop());
                }

                micPermission.onchange = () => {
                    setAudioPermission(micPermission.state === 'granted');
                };
            } catch {
                try {
                    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
                    setAudioPermission(true);
                    stream.getTracks().forEach(track => track.stop());
                } catch {
                    setAudioPermission(false);
                }
            }
        };

        // Check video permissions
        const checkVideo = async () => {
            try {
                const cameraPermission = await navigator.permissions.query({ name: 'camera' });

                if (cameraPermission.state === 'granted') {
                    setVideoPermission(true);
                } else {
                    const stream = await navigator.mediaDevices.getUserMedia({ video: true });
                    setVideoPermission(true);
                    stream.getTracks().forEach(track => track.stop());
                }

                cameraPermission.onchange = () => {
                    setVideoPermission(cameraPermission.state === 'granted');
                };
            } catch {
                try {
                    const stream = await navigator.mediaDevices.getUserMedia({ video: true });
                    setVideoPermission(true);
                    stream.getTracks().forEach(track => track.stop());
                } catch {
                    setVideoPermission(false);
                }
            }
        };

        const runPermissionChecks = async () => {
        // await Promise.all([checkAudio(), checkVideo()]);
            await checkAudio();
            await checkVideo(); 
            setPermissionsChecked(true);
    };

    runPermissionChecks();
    }, []);   
    useInterceptBrowserBack(() => {
        setShowLeaveConfirm(true);
    }, permissionsChecked);

    const queryRecordingStatus = async () => {
        try {
            const response = await fetch(`https://api.agora.io/v1/apps/${APP_ID}/cloud_recording/resourceid/${agoraResourceId}/sid/${agoraSid}/mode/mix/query`, {
                method: 'GET',
                headers: {
                    'Content-Type': 'application/json;charset=utf-8',
                    'Authorization': 'Basic ' + btoa(`${CUSTOMER_ID}:${CUSTOMER_CERTIFICATE}`),
                },
            });

            const data = await response.json();

            if (data.serverResponse) {
                const fileList = data.serverResponse.fileList;
                const m3u8File = data.serverResponse.fileList?.[0]?.fileName || 'Not available yet';
            } else {
                console.warn("No serverResponse returned from Agora. Attempting fallback to getActiveRecording...");
                await handleRecordingFallback();
            }
        } catch (error) {
            console.error("Error querying recording status:", error);
            console.log("Attempting fallback to getActiveRecording...");
            await handleRecordingFallback();
        }
    };

    const handleRecordingFallback = async () => {
        try {
            const discussionId = router?.query?.discussionId;
            if (!discussionId) {
                console.warn("No discussionId available for fallback");
                dispatch(setAgoraSessionRecordingStatus("Record"));
                return;
            }

            const resp = await getActiveRecording(discussionId);

            if (resp?.body?.resourceId && resp?.body?.sid) {
                // Active recording found, update the state
                dispatch(setAgoraSessionResourceId(resp.body.resourceId));
                dispatch(setAgoraSessionSid(resp.body.sid));
                dispatch(setAgoraSessionRecordingStatus('Recording'));
                console.log("Recording status recovered from getActiveRecording");
            } else {
                // No active recording found
                dispatch(setAgoraSessionRecordingStatus("Record"));
                console.warn("No active recording found in fallback");
            }
        } catch (fallbackError) {
            console.error("Fallback getActiveRecording also failed:", fallbackError);
            dispatch(setAgoraSessionRecordingStatus("Record"));
        }
    };

    const startCloudRecording = async () => {
        const allUserIds = userList.map(user => user.uid);
        // const screenSharer = userList.find(user => user.screenSharingEnabled);
        const screenSharer = userList.find(
            user =>
                user.screenSharingEnabled &&
                user.username?.toLowerCase().includes("screen")
        );

        // Find active speaker with video enabled, fallback if none
        let activeSpeaker = null;
        if (userList.length > 0) {
            // Example: get users sorted by audio volume (if you maintain volumes elsewhere)
            // Or set activeSpeaker from current state tracking if available
            // Here, fallback to first video-enabled user or first user
            activeSpeaker = userList.find(u => (u.videoEnabled || u.audioEnabled))?.uid || userList[0].uid;
        }
        const payload = {
            "channel": channel?.name,
            "mode": "mix",
            "recordingConfig": {
                "maxIdleTime": 300,
                "streamTypes": 2,
                "channelType": 1,
                "videoStreamType": 0,
                "transcodingConfig": {
                    "width": 1920,
                    "height": 1080,
                    "fps": 30,
                    "bitrate": 2080,
                },
                // "subscribeUidGroup": 2 // this is not required as part of testing
            }
        };

        // adding layout only if the screen sharing is on
        if (!!screenSharer) {
            // const layout = generateLayout(!!screenSharer, screenSharer?.uid, allUserIds);\
            const layout = generateLayoutNew(true, screenSharer?.uid, allUserIds, activeSpeaker);
            payload.recordingConfig.transcodingConfig.layoutConfig = layout;
            payload.recordingConfig.transcodingConfig.mixedVideoLayout = 3;
        } else {
            const layout = generateLayoutNew(false, null, allUserIds, activeSpeaker);
            payload.recordingConfig.transcodingConfig.layoutConfig = layout;
            payload.recordingConfig.transcodingConfig.mixedVideoLayout = 3;
        }
        
        dispatch(setAgoraSessionRecordingStatus('Processing'));

        try {
            const res = await commonPostMethod('startRecording', payload);

            if (res?.status_code === 200 && res?.success) {
                const { status, sid, resourceId } = res?.body || {};
                dispatch(setAgoraSessionRecordingStatus(status?.charAt(0).toUpperCase() + status.slice(1).toLowerCase()));
                dispatch(setAgoraSessionSid(sid));
                dispatch(setAgoraSessionResourceId(resourceId));
                const recordingData = { resourceId, sid };
                setRecordingDetails(recordingData);
                setShowPopup({
                    title: 'Recording Started',
                    desc: `This room is being recorded by ${localUser?.username}`,
                    icon: <RadioButtonCheckedOutlinedIcon sx={{ color: "#FFF" }} />,
                    visible: true,
                });
                const message = {
                    type: AGORA_EVENTS?.START_RECORDING,
                    username: localUser?.username,
                    sid: sid,
                    resourceId: resourceId
                };
                await channel.sendMessage({ text: JSON.stringify(message) });
            } else {
                if(res?.body?.bad_request_message == "Already there is an active recording session"){
                dispatch(setAgoraSessionRecordingStatus('Recording'));
                dispatch(setAgoraSessionSid(err?.response?.data?.body?.data?.sid));
                dispatch(setAgoraSessionResourceId(err?.response?.data?.body?.data?.resourceId));
            } else {
                dispatch(setAgoraSessionRecordingStatus('Failed to start'));
                console.error('Failed to start recording', err);
            }
            }
        } catch ( err ) {
            if(err?.response?.data?.body?.bad_request_message == "Already there is an active recording session"){
                dispatch(setAgoraSessionRecordingStatus('Recording'));
                dispatch(setAgoraSessionSid(err?.response?.data?.body?.data?.sid));
                dispatch(setAgoraSessionResourceId(err?.response?.data?.body?.data?.resourceId));
            } else {
                dispatch(setAgoraSessionRecordingStatus('Failed to start'));
                console.error('Failed to start recording', err);
            }
        }
    }

    const generateLayoutNew = (isScreenSharing, screenSharerUid, allUserIds, activeSpeakerUid) => {
        const layout = [];
        console.log("Suchitra -- ", allUserIds);
        if (isScreenSharing) {
            layout.push({
                uid: String(screenSharerUid),
                x_axis: 0,
                y_axis: 0,
                width: 0.8,
                height: 1,
                alpha: 1,
                render_mode: 1,
            });
            // if (activeSpeakerUid && String(activeSpeakerUid) !== String(screenSharerUid)) {
                layout.push({
                    uid: (activeSpeakerUid && String(activeSpeakerUid) !== String(screenSharerUid)) ? String(activeSpeakerUid) : "0",
                    x_axis: 0.8,
                    y_axis: 0.3,
                    width: 0.2,
                    height: 0.3,
                    alpha: 1,
                    render_mode: 1,
                });
            // }
        } else if (activeSpeakerUid) {
            layout.push({
                uid: String(activeSpeakerUid),
                x_axis: 0,
                y_axis: 0,
                width: 1,
                height: 1,
                alpha: 1,
                render_mode: 1
            });
        } else {
            layout.push({
                uid: "2",
                x_axis: 0,
                y_axis: 0,
                width: 1,
                height: 1,
                alpha: 1,
                render_mode: 1
            });
        }
        return layout;
    };


    const stopRecording = async () => {
        let payload = {
            "channel": channel?.name,
            "mode": "mix",
        }
        dispatch(setAgoraSessionRecordingStatus('Processing'));
        try {
            const res = await commonPostMethod('stopRecording', payload);
            if (res?.status_code === 200 && res?.success) {
                // setIsRecording(false);
                dispatch(setAgoraSessionRecordingStatus('Record'));
                setShowPopup({
                    title: 'Recording Stopped',
                    icon: <RadioButtonCheckedOutlinedIcon sx={{ color: "#FFF" }} />,
                    visible: true,
                });
                const message = {
                    type: AGORA_EVENTS?.STOP_RECORDING,
                };
                await channel.sendMessage({ text: JSON.stringify(message) });
            } else {
                if(err?.response?.data?.body?.bad_request_message == "No active recordings found"){
                dispatch(setAgoraSessionRecordingStatus('Record'));
            } else {
                console.error('Failed to stop recording-', err);
                dispatch(setAgoraSessionRecordingStatus('Failed to stop'));
            }
            }
        } catch (err) {
            if(err?.response?.data?.body?.bad_request_message == "No active recordings found"){
                dispatch(setAgoraSessionRecordingStatus('Record'));
            } else {
                console.error('Failed to stop recording', err);
                dispatch(setAgoraSessionRecordingStatus('Failed to stop'));
            }
        }
    }


    const toggleVideo = () => {
        if (localUser?.uid) {
            handleToggleVideo(localUser.uid);
        }
    };

    const toggleAudio = () => {
        if (localUser?.uid) {
            handleToggleAudio(localUser.uid);
        }
    };

    const toggleScreenShare = () => {
        if (localUser?.uid) {
            handleToggleScreenShare(localUser.uid, channel);
        }
    };

    // Update window width on client side
    useEffect(() => {
        if (typeof window !== 'undefined') {
            setWindowWidth(window.innerWidth);

            const handleResize = () => {
                setWindowWidth(window.innerWidth);
            };

            window.addEventListener('resize', handleResize);
            return () => window.removeEventListener('resize', handleResize);
        }
    }, []);


    // Handle end call functionality
    const handleEndCall = () => {
        testing?.logout();
        router.push(`/sessions/${router?.query?.discussionId}`);
    };

    const toggleRaiseHand = async () => {
        // Check if user is guest/prelogin user from API response
        const isGuest = tokenData?.is_guest === true;
        
        // Debug log
        console.log('[Hand Raise] is_guest check:', { isGuest, tokenDataIsGuest: tokenData?.is_guest });
        await sendAgoraActionEvent("Raise Hand", router, tokenData);

        // If is_guest is true from API response, send tracking event with keepalive and redirect to sign-up
        if (isGuest) {
            showSignUpPopup(setShowPopup, 'Raise Hand');
            return;
        }
        
        // Proceed with existing functionality for logged-in users
        const msg = !localUser?.raisedHand ? AGORA_EVENTS?.RAISED_HAND : AGORA_EVENTS?.LOWERED_HAND;
        setIsRaiseHand(!localUser?.raisedHand);
        const isRaised = msg === AGORA_EVENTS?.RAISED_HAND;
        const updatedUsers = userList.map(user => {
            return user.uid == localUser?.uid ? { ...user, raisedHand: isRaised } : user;
        });
        dispatch(updateUserList(updatedUsers));
        try {
            const message = {
                type: msg,
                username: localUser?.username,
                tokenData: tokenData
            };
            await channel.sendMessage({ text: JSON.stringify(message) });
            handleSelfChannelMessage(message);
        } catch (err) {
            console.error("RTM send error:", err);
        }
    };

    const handleSelfChannelMessage = (message) => {
        try {
            const isRaised = message.type === AGORA_EVENTS?.RAISED_HAND;
            setShowPopup({
                title: `You have ${isRaised ? 'raised' : 'lowered'} your hand`,
                desc: isRaised ? 'Waiting for host to approve the request' : '',
                visible: true,
                icon: <Iconify icon={'custom:infocircle'} width={22} style={{ cursor: 'pointer', color: '#fff' }} />
            });
        } catch (err) {
            console.error('[Self RTM] Error parsing self message:', err);
        }
    }

    const handleChatClick = async () => {
        // Check if user is guest/prelogin user from API response
        const isGuest = tokenData?.is_guest === true;
        
        // Debug log
        console.log('[Chat Click] is_guest check:', { isGuest, tokenDataIsGuest: tokenData?.is_guest });
        await sendAgoraActionEvent("Chat", router, tokenData);
        
        // If is_guest is true from API response, send events and redirect to sign-up
        if (isGuest) {
            showSignUpPopup(setShowPopup, 'Chat');
            return;
        }
        
        // Send tracking event for Chat action (for logged-in users)
        
        // Proceed with existing functionality for logged-in users
        dispatch(setActiveSidePanel((!showSidePanel || showSidePanel !== AGORA_SIDE_PANEL?.CHAT) ? AGORA_SIDE_PANEL?.CHAT : null));
        setShowSidePanel((!showSidePanel || showSidePanel !== AGORA_SIDE_PANEL?.CHAT) ? AGORA_SIDE_PANEL?.CHAT : null);
    };

    useEffect(() => {
        if (!tokenData?.end_time) return;

        const endTime = new Date(tokenData.end_time).getTime();

        const interval = setInterval(() => {
            (async () => {
                const now = new Date().getTime();
                const diffMs = endTime - now;
                const diffMins = diffMs / (1000 * 60);
                if (diffMins <= 11 && diffMins >= 9 && !shown10Min.current) {
                    if (localUser?.role === AGORA_USER_ROLE.MOD || localUser?.role === AGORA_USER_ROLE.PRESENTER) {
                        setShowEndReminder(true);
                        setReminderType('10min');
                        shown10Min.current = true;
                    }
                }

                if (diffMins <= 1 && diffMins >= 0 && !shown1Min.current) {
                    if (localUser?.role === AGORA_USER_ROLE.MOD || localUser?.role === AGORA_USER_ROLE.PRESENTER) {
                        setShowEndReminder(true);
                        setReminderType('1min');
                        shown1Min.current = true;
                    }
                }

                if (now >= endTime) {
                    await cleanUpTracksAndRedirect('/feed');
                    clearInterval(interval);
                }
            })();
        }, 1000);

        return () => clearInterval(interval);
    }, [tokenData?.end_time, localUser]);

    const cleanUpTracksAndRedirect = async (redirectionUrl, internal = false) => {
        
        const tracksToCleanup = [
            localUser?.videoTrack,
            localUser?.audioTrack,
            localUser?.screenTrack
        ];

        tracksToCleanup.forEach(track => {
            try {
                if (track) {
                    track.stop();
                    track.close();
                }
            } catch (err) {
                console.warn('Track cleanup error:', err);
            }
        });

        document.querySelectorAll('audio, video').forEach(mediaElement => {
            mediaElement.pause();
            mediaElement.srcObject = null;
            mediaElement.remove();
        });
        let cleanupPromises = [];

        if (screenTrackRef) {
            try {
                if (screenShareClientRef) {
                    await screenShareClientRef.unpublish([screenTrackRef]);
                    await screenShareClientRef.leave();
                }
                screenTrackRef.stop();
                screenTrackRef.close();
            } catch (err) {
                console.error('Screen share cleanup failed:', err);
            }
            screenTrackRef = null;
        }
        if (client) {
            try {
                client.localTracks?.forEach(track => track?.stop?.());
            } catch (e) {
                console.warn('Failed to stop local tracks before leave');
            }
            cleanupPromises.push(client.leave().catch(err => console.error('Error leaving RTC:', err)));
        }
        if (client) {
            try {
                const tracksToUnpublish = tracksToCleanup.filter(Boolean);
                if (tracksToUnpublish.length > 0) {
                    await client.unpublish(tracksToUnpublish);
                }
            } catch (err) {
                console.error('Unpublish failed:', err);
            }
        }


        const connectionCleanups = [];

        if (client) {
            connectionCleanups.push(
                client.leave()
                    .then(() => client.removeAllListeners())
                    .catch(err => console.error('RTC client leave failed:', err)))
        }

        if (screenShareClientRef) {
            connectionCleanups.push(
                screenShareClientRef.leave()
                    .then(() => screenShareClientRef.removeAllListeners())
                    .catch(err => console.error('Screen client leave failed:', err)))
        }

        if (channel) {
            connectionCleanups.push(
                channel.leave()
                    .then(() => {
                        channel.removeAllListeners();
                        console.log('[Cleanup] RTM channel left successfully');
                    })
                    .catch(err => {
                        console.error('[Cleanup] RTM channel leave failed:', err);
                        // Still try to remove listeners even if leave fails
                        try {
                            channel.removeAllListeners();
                        } catch (e) {
                            console.warn('[Cleanup] Failed to remove channel listeners:', e);
                        }
                    }))
        }

        if (rtmClient) {
            connectionCleanups.push(
                rtmClient.logout()
                    .then(() => {
                        // In 2.x, removeEventListener requires specific event and listener
                        // Since we can't remove all, just log success
                        console.log('[Cleanup] RTM logout successful');
                    })
                    .catch(err => {
                        console.error('[Cleanup] RTM logout failed:', err);
                        // Continue with cleanup even if logout fails
                    })
            )
        }

        await Promise.all(connectionCleanups);
        dispatch(resetAgoraDiscussionState());
        dispatch(setChannel(null));
        dispatch(clearRTMClient(null));

        if (internal) {
            console.log(">>> reloading")
            window.location.reload();
        } else {

        // Build redirect URL to unlock_frontend discussion details page
        let targetUrl;
        if (redirectionUrl) {
            // If specific redirect URL provided (e.g., '/feed'), use unlock_frontend base + that path
            const unlockFrontendUrl = process.env.NEXT_PUBLIC_UNLOCK_FRONTEND_URL || 'http://localhost:3000';
            targetUrl = `${unlockFrontendUrl}${redirectionUrl}`;
        } else {
            // Always redirect to unlock_frontend discussion details page
            const unlockFrontendUrl = process.env.NEXT_PUBLIC_UNLOCK_FRONTEND_URL || 'http://localhost:3000';
            const discussionId = router?.query?.discussionId;
            const sessionTitle = router?.query?.sessionTitle;
            const sessionHost = router?.query?.sessionHost;
            
            if (discussionId) {
                if (sessionTitle && sessionHost) {
                    // Build full URL: /sessions/[title]/[host]/[discussionId]
                    targetUrl = `${unlockFrontendUrl}/sessions/${encodeURIComponent(sessionTitle)}/${encodeURIComponent(sessionHost)}/${discussionId}`;
                } else {
                    // Fallback: if title/host not available, use discussionId only
                    targetUrl = `${unlockFrontendUrl}/sessions/${discussionId}`;
                }
            } else {
                // If no discussionId, redirect to feed as fallback
                targetUrl = `${unlockFrontendUrl}/feed`;
            }
        }
        
        // Use window.location for external redirect (cross-origin)
        window.location.href = targetUrl;
        }
    }

    const leaveMeeting = async () => {
        // Send tracking event for End Call action
        await sendAgoraActionEvent("End Call", router, tokenData);
        
        try {
            if (channel && localUser) {
                try {
                    const leaveMessage = {
                        type: 'USER_LEFT_MEETING',
                        uid: localUser.uid,
                        username: localUser.username || 'Anonymous'
                    };
                    await channel.sendMessage({ text: JSON.stringify(leaveMessage) });
                } catch (err) {
                    console.warn('Leave notification failed:', err);
                }
            }
            await cleanUpTracksAndRedirect();

        } catch (error) {
            console.error('Complete cleanup failed:', error);
            // Fallback redirect to unlock_frontend
            const unlockFrontendUrl = process.env.NEXT_PUBLIC_UNLOCK_FRONTEND_URL || 'http://localhost:3000';
            const discussionId = router?.query?.discussionId;
            const sessionTitle = router?.query?.sessionTitle;
            const sessionHost = router?.query?.sessionHost;
            
            let targetUrl;
            if (sessionTitle && sessionHost) {
                targetUrl = `${unlockFrontendUrl}/sessions/${encodeURIComponent(sessionTitle)}/${encodeURIComponent(sessionHost)}/${discussionId}`;
            } else {
                targetUrl = `${unlockFrontendUrl}/sessions/${discussionId}`;
            }
            window.location.href = targetUrl;
        }
    };

    const desktopBottomBar = () => {
        return (<>
            <Box
                sx={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    width: '96%',
                    marginLeft: '1rem',
                    //border: '1px solid #ccc',
                    position: 'fixed',
                    left: '0',
                    right: '0',
                    bottom: '0',
                    height: '116px',
                }}>
                <Box
                    sx={{
                        display: 'flex',
                        alignItems: 'start',
                        flexGrow: 1
                    }}>
                    <LayoutControlButton IconButtonSize={50} isMobile={isMobile} />
                </Box>
                <Box
                    sx={{
                        display: 'flex',
                        justifyContent: 'center',
                        width: '60%',
                        flexGrow: 0,
                        gap: '20px',
                    }}>

                    {localUser && localUser.role !== AGORA_USER_ROLE?.MOD && tokenData?.presenter_access && (<ControlButton
                        title={localUser?.raisedHand ? "Lower Hand" : "Raise Hand"}
                        icon={localUser?.raisedHand ? <Icon icon={"custom:lowerhand"} width={28} /> : <Icon icon={"custom:raisehand"} width={24} />}
                        onClick={toggleRaiseHand}
                        isActive={localUser?.raisedHand}
                        IconButtonSize={50}
                    />
                    )}

                    <ControlButton
                        title={loadingStates?.video ? 'Processing' : localUser?.videoEnabled ? "Video Off" : "Video On"}
                        icon={
                            localUser?.videoEnabled && localUser?.role !== AGORA_USER_ROLE?.AUDIENCE ? (
                                <VideocamIcon sx={{ color: "#FFF" }} />
                            ) : !localUser?.videoEnabled && localUser?.role !== AGORA_USER_ROLE?.AUDIENCE ? (
                                <VideocamOffIcon sx={{ color: "#FFF" }} />
                            ) : !localUser?.videoEnabled && localUser?.role === AGORA_USER_ROLE?.AUDIENCE ? (
                                <VideocamOffOutlinedIcon sx={{ color: "#858890" }} />
                            ) : null
                        }
                        onClick={() => toggleVideo()}
                        isActive={localUser?.videoEnabled}
                        disabled={localUser?.role === AGORA_USER_ROLE?.AUDIENCE}
                        badgeVisible={!videoPermission || errorStates?.video}
                        badgeContent={(!videoPermission  || errorStates?.video)? '!' : null}
                        badgeBgColor={!videoPermission ? '#FBAE00' : '#FF3636'}
                        IconButtonSize={50}
                        loading={loadingStates?.video}
                    />

                    <ControlButton
                        title={loadingStates?.audio ? 'Processing' : localUser?.audioEnabled ? "Mute" : "Unmute"}
                        icon={
                            localUser?.audioEnabled && localUser?.role !== AGORA_USER_ROLE?.AUDIENCE ? (
                                <MicIcon sx={{ color: "#FFF" }} />
                            ) : !localUser?.audioEnabled && localUser?.role !== AGORA_USER_ROLE?.AUDIENCE ? (
                                <MicOffIcon sx={{ color: "#FFF" }} />
                            ) : !localUser?.audioEnabled && localUser?.role === AGORA_USER_ROLE?.AUDIENCE ? (
                                <MicOffOutlinedIcon sx={{ color: "#858890" }} />
                            ) : null
                        }
                        onClick={() => toggleAudio()}
                        isActive={localUser?.audioEnabled}
                        disabled={localUser?.role === AGORA_USER_ROLE?.AUDIENCE}
                        badgeVisible={!audioPermission || errorStates?.audio}
                        badgeContent={(!audioPermission || errorStates?.audio) ? '!' : null}
                        badgeBgColor={!audioPermission ? '#FBAE00' : '#FF3636'}
                        IconButtonSize={50}
                        loading={loadingStates?.audio}
                    />

                    <ControlButton
                        title={loadingStates?.screenShare ? 'Processing' : localUser?.screenSharingEnabled ? "Stop Share" : "Share Screen"}
                        icon={localUser?.screenSharingEnabled ? <Icon icon={"custom:stopscreen"} /> : <Icon icon={"custom:sharescreen"} />}
                        onClick={() => toggleScreenShare()}
                        isActive={localUser?.screenSharingEnabled}
                        disabled={localUser?.role === AGORA_USER_ROLE?.AUDIENCE}
                        IconButtonSize={50}
                        loading={loadingStates?.screenShare}
                        badgeVisible={errorStates?.screenShare}
                        badgeContent={errorStates?.screenShare ? '!' : null}
                        badgeBgColor={'#FF3636'}
                    />
                    {localUser?.role === AGORA_USER_ROLE?.MOD && <ControlButton
                        title={recordingStatus == 'Failed to start' ? 'Record' : recordingStatus == 'Failed to stop' ? 'Recording' : recordingStatus}
                        icon={<RadioButtonCheckedOutlinedIcon sx={{ color: "#FFF" }} />}
                        onClick={handleRecordClick}
                        isActive={recordingStatus == "Recording" || recordingStatus == "Processing" || recordingStatus == 'Failed to stop'}
                        IconButtonSize={50}
                        disabled={recordingStatus == 'Processing'}
                        loading={recordingStatus == 'Processing'}
                        badgeVisible={recordingStatus?.includes('Failed')}
                        badgeContent={recordingStatus?.includes('Failed') ? '!' : null}
                        badgeBgColor={'#FF3636'}
                    />}


                    <Tooltip title="End call">
                        <Box display="flex" flexDirection="column" gap={'4px'} alignItems="center">
                            <IconButton
                                onClick={() => setShowLeaveConfirm(true)}
                                size="large"
                                color="white"
                                sx={{
                                    backgroundColor: true ? "#C33232" : "#242529",
                                    '&:hover': { backgroundColor: true ? "#C33232" : "#46474a" },
                                    width: 50,
                                    height: 50,
                                }}
                            >
                                <CallEndIcon />
                            </IconButton>
                            <Typography variant="caption" color={'grey.600'}>Leave</Typography>
                        </Box>
                    </Tooltip>
                    {showLeaveConfirm && (
                        <InfoModal
                            title="Leave Room?"
                            desc="Are you sure you want to leave this meeting?"
                            primaryButtonText="Leave"
                            secondaryButtonText="Cancel"
                            onClose={() => setShowLeaveConfirm(false)}
                            onSubmit={async () => {
                                // Check if user is logged out (guest) - only redirect logged-out users to sign-up
                                const isLoggedOut = tokenData?.is_guest === true;
                                
                                // Debug log
                                console.log('[Leave Call Submit] is_guest check:', { isLoggedOut, tokenDataIsGuest: tokenData?.is_guest });
                                
                                // Only redirect to sign-up if user is logged out (guest)
                                // Logged-in users will proceed with normal leave meeting action
                                    // await sendAgoraActionEvent("End Call");
                                // For logged-in users, proceed with leaving meeting (will redirect to discussion details page)
                                setShowLeaveConfirm(false);
                                leaveMeeting();
                            }}
                        />
                    )}
                </Box>
                <Box
                    sx={{
                        display: "flex",
                        alignItems: "end",
                        justifyContent: "flex-end",
                        flexGrow: 1,
                    }}
                    gap={'20px'}
                >

                    <ControlButton
                        title="Session Details"
                        icon={<Icon icon={"custom:infosqr"} width={24} height={24} color="white"/> }
                        isActive={showSidePanel === 'DETAILS'}
                        onClick={async () => {
                            await sendAgoraActionEvent('Session details', router, tokenData);
                            if(!showSidePanel || showSidePanel !== 'DETAILS' ){
                                dispatch(setActiveSidePanel('DETAILS'));
                                setShowSidePanel('DETAILS')
                            } else {
                                dispatch(setActiveSidePanel(null));
                                setShowSidePanel(null)
                            }
                        }}
                        // badgeVisible={true}
                        // badgeContent={userList?.length < 100 ? userList?.length : '99+'}
                        IconButtonSize={50}
                    />
                    <ControlButton
                        title="People"
                        icon={<GroupsIcon sx={{ color: "#FFF" }} />}
                        isActive={showSidePanel === AGORA_SIDE_PANEL?.PEOPLE}
                        onClick={async () => {
                            // Check if user is logged out (guest) - only redirect logged-out users to sign-up
                            const isLoggedOut = tokenData?.is_guest === true;
                            
                            // Debug log
                            console.log('[People Click] is_guest check:', { isLoggedOut, tokenDataIsGuest: tokenData?.is_guest });
                            
                            // Only redirect to sign-up if user is logged out (guest)
                            // Logged-in users will proceed with normal People panel action
                            if (isLoggedOut) {
                                // Send tracking event for People action (for guest users) - await to ensure CleverTap event is sent
                                await sendAgoraActionEvent("People", router, tokenData);
                                showSignUpPopup(setShowPopup, 'People');
                                return;
                            }
                            
                            // For logged-in users, send tracking event normally
                            await sendAgoraActionEvent("People", router, tokenData);
                            
                            dispatch(setActiveSidePanel((!showSidePanel || showSidePanel !== AGORA_SIDE_PANEL?.PEOPLE) ? AGORA_SIDE_PANEL?.PEOPLE : null));
                            setShowSidePanel((!showSidePanel || showSidePanel !== AGORA_SIDE_PANEL?.PEOPLE) ? AGORA_SIDE_PANEL?.PEOPLE : null)
                        }}
                        badgeVisible={true}
                        badgeContent={(() => {
                            // Only count users with usernames (users without usernames are not displayed)
                            const participantCount = userList?.filter(user => user?.username)?.length || 0;
                            return participantCount < 100 ? participantCount : '99+';
                        })()}
                        IconButtonSize={50}
                    />
                    <ControlButton
                        title="Chat"
                        icon={<ChatIcon sx={{ color: "#FFF" }} />}
                        badgeContent={0}
                        badgeVisible={unreadMsgCount?.count > 0}
                        showZero={unreadMsgCount?.count > 0}
                        isActive={showSidePanel === AGORA_SIDE_PANEL?.CHAT} // Highlight the button when the chat panel is open
                        onClick={handleChatClick}
                        IconButtonSize={50}
                    />
                </Box>
                    {showPopup?.visible && <InfoAlert
                        title={showPopup?.title || ''}
                        icon={showPopup?.icon || ''}
                        desc={<>
                            <Typography
                                variant="body2"
                                color={'#FFFFFF'}
                                sx={{ fontWeight: 500 }}
                            >
                                {showPopup?.desc}
                            </Typography>
                        </>}
                        primaryButtonText={showPopup?.primaryBtn}
                        secondaryButtonText={showPopup?.secondaryBtn}
                        timeLimit={showPopup?.timeLimit}
                        onClose={() => setShowPopup(null)}
                        onSubmit={() => {
                            setShowPopup(null)
                            showPopup?.onSubmit && showPopup?.onSubmit();
                        }}
                    />}
                {showEndReminder && (
                    <InfoModal
                        title={`The meeting will automatically end in ${reminderType === '1min' ? '1 minute.' : '10 minutes.'}`}
                        desc="Use this time to summarize and take final questions."
                        primaryButtonText={null}
                        secondaryButtonText="Got it"
                        onClose={() => {
                            setShowEndReminder(false)
                        }}
                        onSubmit={() => {
                            setShowEndReminder(false)
                        }}
                        overridesCss={{
                            title: {
                                fontSize: '18px !important'
                            },
                            secondaryButtonText: {
                                height: ['48px', '58px'],
                            }
                        }}
                    />
                )}
            </Box>
        </>
        );
    };


    const mobileBottomBar = () => {
        return (
            <Box
                sx={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    width: '100%',
                }}
            >
                <MobileCarouselDrawer setShowPeoplePanel={setShowPeoplePanel} showPeoplePanel={showPeoplePanel} handleToggleVideo={handleToggleVideo}
                    handleToggleAudio={handleToggleAudio} setShowSidePanel={setShowSidePanel} showSidePanel={showSidePanel} isMobile={isMobile}
                    leaveMeeting={leaveMeeting} toggleRaiseHand={toggleRaiseHand} showPopup={showPopup} setShowPopup={setShowPopup}
                    audioPermission={audioPermission} videoPermission={videoPermission} handleRecordClick={handleRecordClick} presenterAccess={tokenData?.presenter_access} permissionsChecked={permissionsChecked} tokenData={tokenData} />
                {showEndReminder && (
                    <InfoModal
                        title={`The meeting will automatically end in ${shown1Min.current && !(shown10Min.current) ? '1 minute.' : '10 minutes.'}`}
                        desc="Use this time to summarize and take final questions."
                        primaryButtonText={null}
                        secondaryButtonText="Got it"
                        onClose={() => {
                            setShowEndReminder(false)
                        }}
                        onSubmit={() => {
                            setShowEndReminder(false)
                        }}
                        overridesCss={{
                            title: {
                                fontSize: '18px !important'
                            }
                        }}
                    />
                )}
            </Box>
        );
    }

    if (isReconnecting) {
        return (
            <Box sx={{
                position: 'fixed',
                top: 0,
                left: 0,
                width: '100%',
                height: '100%',
                backgroundColor: 'rgba(0, 0, 0, 0.8)',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'center',
                alignItems: 'center',
                zIndex: 9999
            }}>
                <CircularProgress color="primary" />
                <Typography variant="h3" sx={{ color: '#FFF', marginTop: '20px', textAlign: 'center' }}>
                    Your connection is weak. Trying to reconnect...
                </Typography>
            </Box>
        );
    }

    // If we're on the client side but windowWidth is still 0, return null to avoid flash of content
    if (typeof window !== 'undefined' && windowWidth === 0) {
        return null;
    }

    // Determine which layout to use based on screen size
    if (isMobile || (typeof window !== 'undefined' && windowWidth < 600)) {
        return mobileBottomBar();
    } else {
        return desktopBottomBar();
    }
}
