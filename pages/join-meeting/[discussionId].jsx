import { useRouter } from 'next/router';
import { Typography, Box, Button } from "@mui/material";
import React, { useEffect, useState, useRef } from 'react';
import Cookies from 'js-cookie';
import LayoutHeader from 'src/components/JoinMeeting/LayoutHeader';
import UserTilesLayout from 'src/components/JoinMeeting/UserTilesLayout';
import { useAuth } from "src/hooks/authHooks";
import RtmClient from 'src/utils/agoraRTMClient';
import { getAgoraTokenForSDK, getSessionId } from 'src/services/DiscussionService';
import { getAuthTokenCookieName, getOrCreateGuestUUID, redirectToSignUp } from 'src/utils/commonUtils';

import { useMutation } from 'react-query';
import { updateDiscussionStatus } from 'src/services/discussion';
import VerifyOTPSpinner from "src/features/OTP/VerifyOTPSpinner/VerifyOTPSpinner";
import { useDispatch, useSelector } from 'react-redux';
import { updateUserList, setRTMClient, setChannel, resetUnreadMsgTitle, setLayout, setLargeTile, removeLargeTile, setAgoraSessionRecordingStatus, setAgoraSessionSid, setAgoraSessionResourceId, resetAgoraDiscussionState, setLoadingStates, setErrorStates } from 'src/redux/slices/agoraDiscussionSlice';
import { AGORA_EVENTS, AGORA_SIDE_PANEL, AGORA_USER_ROLE, AGORA_AUDIO_LEVEL, AGORA_LAYOUT, MAX_PRESENTER_REQUESTS } from 'src/consts';
import InfoAlert from 'src/atoms/Agora/Alert/InfoAlert';
const camOn = '/images/icons/Agora/camOn.svg';
const camOff = '/images/icons/Agora/camOff.svg';
const micOn = '/images/icons/Agora/micOn.svg';
const micOff = '/images/icons/Agora/micOff.svg';
import Image from "next/image";
import { Icon as Iconify } from '@iconify/react';
import { updateMessages, incrementUnreadCount, resetUnreadMsgcount, setActiveSidePanel, clearRTMClient } from 'src/redux/slices/agoraDiscussionSlice';
import RadioButtonCheckedOutlinedIcon from '@mui/icons-material/RadioButtonCheckedOutlined';
import { resetStateAndRedirect } from 'src/redux/slices/agoraDiscussionSlice';
import { reportProfile } from 'src/services/profile';
import DoneAllIcon from '@mui/icons-material/DoneAll';
import { useUnlockMeetPopupHandler } from 'src/utils/popupHandler';

const JoinMeeting = () => {
  const [isMobile, setIsMobile] = useState(false);
  const [showPopup, setShowPopup] = useState(true);
  const [userJoinedChannel, setUserJoinedChannel] = useState(false);
  const [tokenData, setTokenData] = useState({});
  const [pageError, setPageError] = useState(null);
  const [isClient, setIsClient] = useState(false);
  const clientRef = useRef(null);
  const localUserAddedRef = useRef(false);
  const { isLoggedIn } = useAuth();
  const [isRedirecting, setIsRedirecting] = useState(false);
  const router = useRouter();
  const dispatch = useDispatch();
  const remoteUsersRef = useRef([]);
  const isJoiningSessionRef = useRef(false);
  const processedDiscussionIdRef = useRef(null);
  const tokenProcessedRef = useRef(false);
  useUnlockMeetPopupHandler({
    setShowPopup,
    sessionId: router?.query?.discussionId,
  });
  const processToken = async () => {
    if (router.isReady) {
      let token = router.query.tk;
      
    if (!token) {
      try {
          const cookieName = getAuthTokenCookieName();
          const cookieToken =  Cookies.get(cookieName) || Cookies.get('auth_token');
          if(cookieToken){
            token = cookieToken;
          } else {
            const sessionResponse = await getSessionId();
            if (sessionResponse?.status === 200 || sessionResponse?.status_code === 200) {
              const sessionId = sessionResponse?.data?.body?.session_id;
              if (sessionId) {
                token = sessionId;
              }
            }
          }

      } catch (error) {
        console.error('Failed to generate session and get token:', error);
        return;
      }
    }

    if (token && !tokenProcessedRef.current) {
      // Mark token as being processed to prevent redirect loops
      tokenProcessedRef.current = true;
      
      // Store token
      localStorage.setItem('auth-token', token);

      // Set local cookie with environment-specific name and domain
      const cookieName = getAuthTokenCookieName();

      // Cookie domain - use environment variable or default to current domain
      const cookieDomain = process.env.NEXT_PUBLIC_COOKIE_DOMAIN || '';
      
      Cookies.set(cookieName, token, {
        path: '/',
        sameSite: 'Lax',
        secure: process.env.NEXT_PUBLIC_ENV_SERVER === 'production' ? true : false,
        ...(cookieDomain && { domain: cookieDomain })
      });

      // Clean URL immediately (token only visible for milliseconds)
      // Remove only the 'tk' parameter, preserve other query params
      const { tk, ...restQuery } = router.query;
      router.replace(
        {
          pathname: router.pathname,
          query: restQuery,
        },
        undefined,
        { shallow: true }
      );
      
        // After token is saved, re-fetch Agora token to get updated is_guest status
        // This ensures tokenData.is_guest is updated after login
        const discussionId = router?.query?.discussionId;
        if (discussionId) {
          // Reset the processed ref to allow re-fetch
          processedDiscussionIdRef.current = null;
          isJoiningSessionRef.current = false;
          
          // Wait a bit for token to be fully saved, then re-fetch
          setTimeout(async () => {
            try {
              const deviceId = getOrCreateGuestUUID();
              const response = await getAgoraTokenForSDK(discussionId, {
                device_id: deviceId
              });

              if (response?.body) {
                console.log('Token refreshed after login:', response);
                const isGuest = response?.body?.is_guest || false;
                console.log('Updated is_guest status:', isGuest);
                
                // Update tokenData with new status
                setTokenData(response.body);
              }
            } catch (err) {
              console.error('Failed to refresh token after login:', err);
            }
          }, 500);
        }
    }
  }
};
  // Ensure we're on client side
  useEffect(() => {

  processToken();
}, [router.isReady, router.query.tk]);
  useEffect(() => {
    setIsClient(true);
  }, []);

  useEffect(() => {
    // Remove cookies with domain if configured, otherwise remove from current domain
    const cookieDomain = process.env.NEXT_PUBLIC_COOKIE_DOMAIN || '';
    const cookieOptions = cookieDomain 
      ? { path: '/', domain: cookieDomain }
      : { path: '/' };
    
    Cookies.remove('auth_token', cookieOptions);
    Cookies.remove('token', cookieOptions);
    Cookies.remove('auth_token', { path: '/' });
    Cookies.remove('token', { path: '/' });
  }, []);



  const APP_ID = process.env.NEXT_PUBLIC_AGORA_APP_ID || '';
  const sidePanel = useSelector((state) => state.agoraDiscussion.activeSidePanel);
  const isParticipantsPanelActive = sidePanel === AGORA_SIDE_PANEL.PEOPLE;
  const isParticipantsPanelActiveRef = useRef(isParticipantsPanelActive);
  const sidePanelRef = useRef(sidePanel);
  const unreadMsgCount = useSelector((state) => state?.agoraDiscussion?.unreadMsgCount);
  const messagesList = useSelector((state) => state?.agoraDiscussion?.messageList)
  const usersListFromRedux = useSelector((state) => state.agoraDiscussion.userList);
  const [remoteUsers, setRemoteUsers] = useState(usersListFromRedux);
  const layoutSelected = useSelector((state) => state?.agoraDiscussion?.layoutSelected);
  const loadingStates = useSelector((state) => state?.agoraDiscussion?.loadingStates);
  const errorStates = useSelector((state) => state?.agoraDiscussion?.errorStates);
  const chatPanelOpenCount = useRef(1);
  const screenShareClientRef = useRef(null);
  const screenTrackRef = useRef(null);
  const localScreenTrackRef = useRef(null);
  let localScreenTrack = null;
  localScreenTrackRef.current = localScreenTrack;

  useEffect(() => {
    isParticipantsPanelActiveRef.current = isParticipantsPanelActive;
  }, [isParticipantsPanelActive]);

  useEffect(() => {
    sidePanelRef.current = sidePanel;
    if (sidePanel === AGORA_SIDE_PANEL.CHAT) {
      dispatch(resetUnreadMsgcount());
      chatPanelOpenCount.current = chatPanelOpenCount.current + 1;
      if (showPopup?.type === "CHAT") {
        setShowPopup(null);
      }
    } else if (chatPanelOpenCount.current > 1) {
      dispatch(resetUnreadMsgTitle());
      chatPanelOpenCount.current = 0;
    }
  }, [sidePanel]);


  useEffect(() => {
    if (typeof window !== "undefined") {
      const handleResize = () => {
        setIsMobile(window.innerWidth < 600);
      };

      handleResize();
      window.addEventListener("resize", handleResize);
      return () => window.removeEventListener("resize", handleResize);
    }
  }, []);

  const { mutate: updateDiscussionStatusHandler, isLoading } = useMutation(
    updateDiscussionStatus,
    {
      retry: 2,

      onSuccess: (response) => {
        // check for CT Events
      },

      refetchOnWindowFocus: false,
    }
  );

  useEffect(() => {
    dispatch(updateUserList(remoteUsers));
    remoteUsersRef.current = remoteUsers;
  }, [remoteUsers]);

  const handleToggleVideo = async (uid, userList = [], muteVideo = false) => {
    try {
      dispatch(setLoadingStates({
        video: true
      }));

      const users = userList?.length > 0 ? userList : remoteUsers;
      const user = users.find(u => String(u.uid) === String(uid));
      if (!user || !user.isSelf) return;
      if (!clientRef.current || clientRef.current.connectionState !== "CONNECTED") {
        console.warn("Client offline or disconnected, skipping video toggle");
        dispatch(setLoadingStates({
          video: false
        }));
        dispatch(setErrorStates({
          video: true
        }));
        return;
      }
      const AgoraRTC = (await import('agora-rtc-sdk-ng')).default;
      // Defensive cleanup and consistent unpublish
      if (user.videoEnabled && user.videoTrack) {
        try {
          await clientRef.current.unpublish([user.videoTrack]);
          user.videoTrack.stop();
          user.videoTrack.close();
          setRemoteUsers(prev =>
            prev.map(u => {
              if (u.uid === user.uid) {
                return { ...u, videoTrack: null, videoEnabled: false };
              }
              return u;
            })
          );
          dispatch(setLoadingStates({
            video: false
          }));
          if (errorStates?.video) {
            dispatch(setErrorStates({
              video: false
            }));
          }
        } catch (err) {
          dispatch(setLoadingStates({
            video: false
          }));
          if (!(err?.name == 'NotAllowedError' || err?.name == 'AbortError' || err?.message?.includes('NotAllowedError'))) {
            dispatch(setErrorStates({
              video: true
            }));
          }
        }
      } else if (!user.videoEnabled) {
        try {
          // Only create and publish new track if not already enabled
          const newVideoTrack = await AgoraRTC.createCameraVideoTrack({
            encoderConfig: "360p_3"
          });
          await clientRef.current.publish([newVideoTrack]);

          setRemoteUsers(prev =>
            prev.map(u => {
              if (u.uid === user.uid) {
                // Preserve all other properties including audio state
                return { ...u, videoEnabled: true, videoTrack: newVideoTrack };
              }
              return u;
            })
          );
          dispatch(setLoadingStates({
            video: false
          }));
          if (errorStates?.video) {
            dispatch(setErrorStates({
              video: false
            }));
          }
        } catch (err) {
          dispatch(setLoadingStates({
            video: false
          }));
          if (!(err?.name == 'NotAllowedError' || err?.name == 'AbortError' || err?.message?.includes('NotAllowedError'))) {
            dispatch(setErrorStates({
              video: true
            }));
          }
        }
      } else if (!user.videoEnabled && !muteVideo) {
        // Only create and publish new track if not already enabled
        const newVideoTrack = await AgoraRTC.createCameraVideoTrack({
          encoderConfig: "360p_3"
        });
        await clientRef.current.publish([newVideoTrack]);
        setRemoteUsers(prev => prev.map(u =>
          u.uid === user.uid ? { ...u, videoEnabled: true, videoTrack: newVideoTrack } : u
        ));
        dispatch(setLoadingStates({
          video: false
        }));
        if (errorStates?.video) {
          dispatch(setErrorStates({
            video: false
          }));
        }
      }
    } catch (error) {
      dispatch(setLoadingStates({
        video: false
      }));
      if (!(error?.name == 'NotAllowedError' || error?.name == 'AbortError' || error?.message?.includes('NotAllowedError'))) {
        dispatch(setErrorStates({
          video: true
        }));
      }
    }
  };

  const handleToggleAudio = async (uid, userList = [], muteVideo = false) => {
    try {
      const users = userList?.length > 0 ? userList : remoteUsers;
      const user = users.find(u => String(u.uid) === String(uid));
      if (!user || !user.isSelf) return;
      const AgoraRTC = (await import('agora-rtc-sdk-ng')).default;
      dispatch(setLoadingStates({
        audio: true
      }));
      if (!clientRef.current || clientRef.current.connectionState !== "CONNECTED") {
        console.warn("Client offline or disconnected, skipping video toggle");
        dispatch(setLoadingStates({
          audio: false
        }));
        dispatch(setErrorStates({
          audio: true
        }));
        return;
      }
      if (user.audioEnabled && user.audioTrack) {
        try {
          await clientRef.current.unpublish([user.audioTrack]);
          user.audioTrack.close();
          setRemoteUsers(prev =>
            prev.map(u => {
              if (u.uid === user.uid) {
                return { ...u, audioTrack: null, audioEnabled: false };
              }
              return u;
            })
          );
          dispatch(setLoadingStates({
            audio: false
          }));
          if (errorStates?.audio) {
            dispatch(setErrorStates({
              audio: false
            }));
          }
        } catch (err) {
          console.warn("Error stopping audio track:", err);
          dispatch(setLoadingStates({
            audio: false
          }));
          if (!(err?.name == 'NotAllowedError' || err?.name == 'AbortError' || err?.message?.includes('NotAllowedError'))) {
            dispatch(setErrorStates({
              audio: true
            }));
          }
        }
      } else {
        try {
          const newAudioTrack = await AgoraRTC.createMicrophoneAudioTrack();
          await clientRef.current.publish([newAudioTrack]);

          setRemoteUsers(prev =>
            prev.map(u => {
              if (u.uid === user.uid) {
                return { ...u, audioEnabled: true, audioTrack: newAudioTrack };
              }
              return u;
            })
          );
          dispatch(setLoadingStates({
            audio: false
          }));
          if (errorStates?.audio) {
            dispatch(setErrorStates({
              audio: false
            }));
          }
        } catch (err) {
          console.warn("Error creating or publishing audio track:", err);
          dispatch(setLoadingStates({
            audio: false
          }));
          if (!(err?.name == 'NotAllowedError' || err?.name == 'AbortError' || err?.message?.includes('NotAllowedError'))) {
            dispatch(setErrorStates({
              audio: true
            }));
          }
        }
      }

    } catch (error) {
      console.error('Error toggling audio:', error);
      dispatch(setLoadingStates({
        audio: false
      }));
      if (!(error?.name == 'NotAllowedError' || error?.name == 'AbortError' || error?.message?.includes('NotAllowedError'))) {
        dispatch(setErrorStates({
          audio: true
        }));
      }
    }
  };

  const handleToggleScreenShare = async (uid, channel) => {
    try {
      const user = remoteUsersRef.current.find(u => String(u.uid) === String(uid));
      if (!user || !user.isSelf) return;
      dispatch(setLoadingStates({
        screenShare: true
      }));
      if (!clientRef.current || clientRef.current.connectionState !== "CONNECTED") {
        console.warn("Client offline or disconnected, skipping video toggle");
        dispatch(setLoadingStates({
          screenShare: false
        }));
        dispatch(setErrorStates({
          screenShare: true
        }));
        return;
      }
      const AgoraRTC = (await import('agora-rtc-sdk-ng')).default;
      if (user.screenSharingEnabled) {
        // Stop screen sharing (existing code remains the same)
        if (screenTrackRef.current) {
          if (screenShareClientRef.current) {
            // Handle both array and single track cases
            const tracksToUnpublish = Array.isArray(screenTrackRef.current)
              ? screenTrackRef.current
              : [screenTrackRef.current];
            await screenShareClientRef.current.unpublish(tracksToUnpublish);
          }

          // Stop all tracks
          const tracksToStop = Array.isArray(screenTrackRef.current)
            ? screenTrackRef.current
            : [screenTrackRef.current];

          tracksToStop.forEach(track => {
            if (track) {
              track.stop();
              track.close();
            }
          });

          screenTrackRef.current = null;

          if (screenShareClientRef.current) {
            await screenShareClientRef.current.leave();
            screenShareClientRef.current = null;
          }
        }

        // Update state (existing code remains the same)
        setRemoteUsers(prev =>
          prev.map(u =>
            u.uid === user.uid
              ? { ...u, screenSharingEnabled: false, screenTrack: null }
              : u
          )
        );
        dispatch(setLoadingStates({
          screenShare: false
        }))
        if (errorStates?.screenShare) {
          dispatch(setErrorStates({
            screenShare: false
          }));
        }

        if (channel && (channel?.joinState == 'JOINED')) {
          try {
            await channel.sendMessage({
              text: JSON.stringify({
                type: 'USER_SCREEN_STATE',
                uid: uid,
                screenSharingEnabled: false
              })
            });
          } catch (err) {
            console.warn('RTM message failed, ignoring for screen share error state:', err);
          }
        }

        dispatch(setLayout(AGORA_LAYOUT?.GRID));
        dispatch(removeLargeTile());
      } else {
        // Start screen sharing with audio
        screenShareClientRef.current = AgoraRTC.createClient({ mode: "rtc", codec: "vp8" });
        await screenShareClientRef.current.join(
          process.env.NEXT_PUBLIC_AGORA_APP_ID,
          tokenData?.channel,
          tokenData?.share_token,
          tokenData?.share_uid
        );

        // Use the new screen share with audio function
        const startScreenShareWithAudio = async () => {
          try {
            // First get display media stream directly
            const stream = await navigator.mediaDevices.getDisplayMedia({
              video: {
                width: { ideal: 1280 },
                height: { ideal: 720 },
                frameRate: { ideal: 15, max: 30 },
                bitrateMin: 600,  // kbps
                bitrateMax: 800  // kbps
              },
              audio: {
                echoCancellation: true,
                noiseSuppression: true,
                autoGainControl: true,
                suppressLocalAudioPlayback: true // Chrome-specific
              } // Request audio capture
            });
            // Handle stream ended event
            stream.getVideoTracks()[0].onended = () => {
              handleToggleScreenShare(uid);
            };

            // Create Agora tracks from the stream
            const videoTrack = stream.getVideoTracks()[0];
            const audioTrack = stream.getAudioTracks()[0];

            const agoraVideoTrack = AgoraRTC.createCustomVideoTrack({
              mediaStreamTrack: videoTrack
            });

            let agoraAudioTrack;
            if (audioTrack) {
              agoraAudioTrack = AgoraRTC.createCustomAudioTrack({
                mediaStreamTrack: audioTrack,
                encoderConfig: {
                  AEC: true,
                  ANS: true,
                  AGC: true,
                  stereo: false
                }
              });
            }

            return agoraAudioTrack ? [agoraVideoTrack, agoraAudioTrack] : [agoraVideoTrack];
          } catch (error) {
            console.error("Error creating screen share with audio:", error);
            throw error;
          }
        };

        screenTrackRef.current = await startScreenShareWithAudio();

        // Mark these as screen share tracks
        const tracks = Array.isArray(screenTrackRef.current)
          ? screenTrackRef.current
          : [screenTrackRef.current];

        tracks.forEach(track => {
          if (track) {
            track.isScreenShare = true;
            track.screenShareUserId = uid;
          }
        });

        await screenShareClientRef.current.publish(
          Array.isArray(screenTrackRef.current)
            ? screenTrackRef.current
            : [screenTrackRef.current]
        );

        // Update state
        setRemoteUsers(prev =>
          prev.map(u =>
            u.uid === user.uid
              ? {
                ...u,
                screenSharingEnabled: true,
                screenTrack: screenTrackRef.current
              }
              : u
          )
        );
        dispatch(setLoadingStates({
          screenShare: false
        }))
        if (errorStates?.screenShare) {
          dispatch(setErrorStates({
            screenShare: false
          }));
        }
        if (channel && (channel?.joinState == 'JOINED')) {
          await channel.sendMessage({
            text: JSON.stringify({
              type: 'USER_SCREEN_STATE',
              uid: uid,
              screenSharingEnabled: true
            })
          });
        }

        if (layoutSelected === AGORA_LAYOUT?.GRID && remoteUsersRef.current.length > 1) {
          dispatch(setLayout(AGORA_LAYOUT?.SIDEBAR));
        }
      }
    } catch (error) {
      console.error("Error toggling screen sharing:", error);
      if ((error?.name == 'NotAllowedError' || error?.name == 'AbortError' || error?.message?.includes('NotAllowedError'))) {
        // Enhanced cleanup
        if (screenTrackRef.current) {
          const tracksToClean = Array.isArray(screenTrackRef.current)
            ? screenTrackRef.current
            : [screenTrackRef.current];

          tracksToClean.forEach(track => {
            if (track) {
              track.stop();
              track.close();
            }
          });
          screenTrackRef.current = null;
        }

        if (screenShareClientRef.current) {
          await screenShareClientRef.current.leave();
          screenShareClientRef.current = null;
        }
        if (errorStates?.screenShare) {
          dispatch(setErrorStates({
            screenShare: false
          }));
        }
      } else {
        dispatch(setErrorStates({
          screenShare: true
        }));
      }
      dispatch(setLoadingStates({
        screenShare: false
      }));
    }
  };

  const joinChannel = async (data) => {
    try {
      if (clientRef.current) {
        try {
          await clientRef.current.leave();
        } catch { }
        clientRef.current = null;
      }

      if (window.__rtmClientInstance__) {
        try {
          await window.__rtmClientInstance__.logout();
        } catch { }
        window.__rtmClientInstance__ = null;
      }

      const AgoraRTC = (await import('agora-rtc-sdk-ng')).default;
      const client = AgoraRTC.createClient({ mode: "rtc", codec: "vp8" });
      clientRef.current = client;
      client.enableAudioVolumeIndicator();
      // Detect UID conflicts (same uid joining from another device) and leave to avoid flicker
      try {
        client.on('connection-state-change', (curState, prevState, reason) => {
          // console.log('[RTC] +++>> connection-state-change', { prevState, curState, reason });
          if (String(reason || '').toUpperCase().includes('UID') && curState == 'DISCONNECTED') {
            // console.warn('[RTC] >>> UID conflict detected. Leaving channel to prevent duplicate sessions.');
            setShowPopup && setShowPopup({
              desc: 'You have logged in from another device. This session will close.',
              visible: true,
            });
            setTimeout(() => {
              window.location.href = `${process.env.NEXT_PUBLIC_UNLOCK_FRONTEND_URL}/sessions/${router?.query?.discussionId}`;
            }, 3000);
          }
        });
      } catch (err){console.error('>>> Error in joinChannel:', err);}

      const selfData = JSON.parse(localStorage.getItem('selfData') || '{}');
      // Not to be removed 
      // signed_user_id = user_id * 10
      // screenshare_uid = signed_user_id + 1
      const localUid = await client?.join(
        APP_ID,
        data.channel,
        data.rtc_token,
        data.signed_user
      );
      await client?.enableDualStream();
      setTimeout(() => {
        console.log('iuytretyuiuytre------', client.remoteUsers)
        client.remoteUsers.forEach(async (user) => {
          // Ignore any remote user that has the same uid as local user to avoid self-duplication flicker
          if (String(user?.uid) === String(localUid)) {
            console.warn('[RTC] Skipping subscription for duplicate self uid:', user?.uid);
            return;
          }
          if (user?.hasVideo) {
            try {
              await client.subscribe(user, "video");
              client.setStreamFallbackOption(user.uid, 2);
              const container = document.getElementById(`user-video-${user.uid}`);
              if (container) {
                user?.videoTrack?.play(container);
              }
              setRemoteUsers(prev => {
                // Check if user already exists in redux
                const userExists = prev.some(u => u.uid === user.uid);
                const screenUser = prev.find(u => u?.screenTrack && u?.screenSharingEnabled);
                const screenUsername = screenUser?.username || 'remote user';
                if (!userExists) {
                  return [
                    ...prev,
                    {
                      uid: user.uid,
                      username: `${screenUsername}'s Screen`,
                      isSelf: false,
                      screenSharingEnabled: user?._video_enabled_,
                      videoTrack: user?._videoTrack,
                      videoEnabled: user?._video_enabled_,
                      audioTrack: null,
                      audioEnabled: false,
                      role: 'screenShare',
                      isSpeaking: false
                    }
                  ];
                } else {
                  // Update existing user
                  return prev.map(u =>
                    u.uid === user.uid
                      ? { ...u, videoTrack: user?._videoTrack, videoEnabled: user?._video_enabled_ }
                      : u
                  );
                }
              });
            } catch (err) {
              console.error('Error---', err);
            }
          }
          if (user?.hasAudio) {
            try {
              await client.subscribe(user, "audio");
              user?.audioTrack?.play();
              setRemoteUsers(prev =>
                prev.map(u => (u.uid === user.uid ? { ...u, audioTrack: user?._audioTrack, audioEnabled: user?._audio_enabled_ } : u))
              );
            } catch (err) {
              console.error('Error---', err);
            }
          }
        });
      }, 1500);

      const rtmClient = await RtmClient.init(localUid, data.rtm_token);
      const channel = await rtmClient.createChannel(data.channel);
      dispatch(setRTMClient(rtmClient));
      dispatch(setChannel(channel));
      await channel.join().then((resp) => {
        setUserJoinedChannel(true);
      });

      // Handle connection state changes
      // try {
      //   rtmClient.addEventListener('status', (event) => {
      //     const currentRTMState = event.state;           // Current connection state 
      //     const changeReason = event.reason;          // Why the event was triggered
      //     const timestamp = event.timestamp;          // Event timestamp
      //     // console.log('+++>> [RTM] Connection state changed:', currentRTMState, changeReason, timestamp);
      //     if (currentRTMState == 'FAILED' && String(changeReason || '').toUpperCase().includes('UID')) {
      //       // console.log('+++>> [RTM] ARE YOU CONNECTED?:', currentRTMState, changeReason, timestamp);
      //       setShowPopup && setShowPopup({
      //         desc: 'You have logged in from another device. This session will close.',
      //         visible: true,
      //       });
      //       setTimeout(() => {
      //         window.location.href = `${process.env.NEXT_PUBLIC_UNLOCK_FRONTEND_URL}/sessions/${router?.query?.discussionId}`;
      //       }, 3000);
      //     }
      //   });
      // } catch (err) {
      //   // console.error('>>>++ Error in joinChannel:', err);
      // }

      // Delay and send metadata request to ensure host sees everyone
      setTimeout(() => {
        channel.sendMessage({
          text: JSON.stringify({
            type: 'USER_METADATA_REQUEST',
            requester: localUid,
          }),
        });
      }, 500);

      let localVideoTrack = null;
      let localAudioTrack = null;
      rtmClient.on('MessageFromPeer', (message, peerId) => {
        try {
          const { type } = JSON.parse(message.text);
          const { username } = JSON.parse(message.username || '{}')
          const eventActions = {
            [AGORA_EVENTS?.REQUEST_AUDIO]: () => {
              setShowPopup({
                desc: 'The host has requested you to speak',
                descIcon: micOn,
                primaryBtn: 'UNMUTE',
                secondaryBtn: 'LATER',
                visible: true,
                onSubmit: () => {
                  handleToggleAudio(data.signed_user, remoteUsersRef.current);
                }
              })
            },
            [AGORA_EVENTS?.MUTE_AUDIO]: () => {
              setShowPopup({
                desc: 'The host has muted your audio',
                descIcon: micOff,
                primaryBtn: null,
                secondaryBtn: null,
                visible: true,
              });
              handleToggleAudio(data.signed_user, remoteUsersRef.current);
            },
            [AGORA_EVENTS?.REQUEST_VIDEO]: () => {
              setShowPopup({
                desc: 'The host has asked you to start your video.',
                descIcon: camOn,
                primaryBtn: 'Video on',
                secondaryBtn: 'LATER',
                visible: true,
                onSubmit: () => {
                  handleToggleVideo(data.signed_user, remoteUsersRef.current);
                }
              })
            },
            [AGORA_EVENTS?.MUTE_VIDEO]: () => {
              setShowPopup({
                desc: 'The host has muted your video',
                descIcon: camOff,
                primaryBtn: null,
                secondaryBtn: null,
                visible: true,
              });
              handleToggleVideo(data.signed_user, remoteUsersRef.current);
            },
            [AGORA_EVENTS?.REMOVE_FROM_ROOM]: () => alert('Remove from room'),
            [AGORA_EVENTS?.HOST_APPROVED]: () => {
              setShowPopup({
                title: 'Host has approved your request.',
                desc: 'You are now a Presenter',
                icon: <Iconify icon={'custom:infocircle'} width={22} style={{ cursor: 'pointer', color: '#fff' }} />,
                visible: true,
              });
            },
            [AGORA_EVENTS?.HOST_DENIED]: () => {
              setShowPopup({
                desc: 'Your request was rejected by host',
                icon: <Iconify icon={'custom:infocircle'} width={22} style={{ cursor: 'pointer', color: '#fff' }} />,
                visible: true,
              });
            },
            [AGORA_EVENTS?.CHAT_MESSAGE]: () => {
              handleNewMessages(JSON.parse(message?.text || '{}'));
            },
          };

          if (type && eventActions[type]) {
            eventActions[type]();
          } else {
            console.warn('Failed', type);
          }
        } catch (err) {
          console.error('error', err);
        }
      });
      console.log('next 555', client.remoteUsers)
      const currentUser = remoteUsersRef.current.find(u => String(u.uid) === String(localUid));
      const myMetadata = {
        type: 'USER_METADATA',
        uid: localUid,
        username: data?.username || 'Anonymous',
        avatar: selfData?.avatar || 'Avatar',
        videoTrack: localVideoTrack || null,
        videoEnabled: !!localVideoTrack,
        audioTrack: localAudioTrack || null,
        audioEnabled: !!localAudioTrack,
        screenTrack: screenTrackRef.current || null,
        screenSharingEnabled: !!screenTrackRef.current,
        role: currentUser?.role || (data?.mod ? AGORA_USER_ROLE.MOD : AGORA_USER_ROLE.AUDIENCE),
        raisedHand: currentUser?.raisedHand || false
      };

      console.log('oiuytrtyuiouytrertuio------', data?.mod, usersListFromRedux, remoteUsersRef)
      await channel.sendMessage({ text: JSON.stringify(myMetadata) });
      await channel.sendMessage({
        text: JSON.stringify({
          type: 'USER_METADATA_REQUEST',
          requester: localUid,
        }),
      });

      const handleAllowPresenter = async (senderId) => {
        try {
          promoteUserToPresenter(senderId);
        } catch (error) {
          console.error('Failed to send approval message:', error);
        }
      };

      const handleDenyRequest = async (senderId) => {
        await channel.sendMessage({
          text: JSON.stringify({
            type: 'USER_ROLE_UPDATE',
            uid: senderId,
            role: AGORA_USER_ROLE.AUDIENCE,
            raisedHand: false,
            isPopUpShown: true
          })
        });
        setShowPopup(null);
      };

      const promoteUserToPresenter = async (userId) => {
        // setRemoteUsers(prevUsers => {
        //   return prevUsers.map(user => {
        //     if (String(user.uid) === String(userId)) {
        //       return { ...user, role: AGORA_USER_ROLE.PRESENTER, raisedHand: true };
        //     }
        //     return user;
        //   });
        // });
        await channel.sendMessage({
          text: JSON.stringify({
            type: 'USER_ROLE_UPDATE',
            uid: userId,
            raisedHand: true
          })
        });
        setShowPopup(null);
        setTimeout(() => {
          dispatch(updateUserList(remoteUsersRef.current));
        }, 0);
      };


      const handleRemoveFromRoom = async (senderId, userName, userBlock, forcedUserExit) => {
        try {
          const userToRemove = remoteUsersRef.current.find(u => String(u.uid) == String(senderId));
          try {
            await channel.sendMessage({
              text: JSON.stringify({
                type: 'USER_LEFT_MEETING',
                uid: senderId,
                userName: userName,
                block: userBlock,
                forcedUserExit: forcedUserExit
              })
            });
          } catch (err) {
            console.error('Error sending leave notification:', err);
          }

          if (!userToRemove) return;
          const isLocalUser = userToRemove.isSelf;
          const tracksToUnpublish = [];

          if (userToRemove?.videoTrack) {
            tracksToUnpublish.push(userToRemove.videoTrack);
            userToRemove.videoTrack.stop();
            userToRemove.videoTrack.close();
          }
          if (userToRemove?.audioTrack) {
            tracksToUnpublish.push(userToRemove.audioTrack);
            userToRemove.audioTrack.close();
          }
          if (userToRemove?.screenTrack) {
            tracksToUnpublish.push(userToRemove.screenTrack);
            userToRemove.screenTrack.stop();
            userToRemove.screenTrack.close();
          }

          if (tracksToUnpublish.length > 0 && clientRef.current) {
            await clientRef.current.unpublish(tracksToUnpublish).catch(err =>
              console.error('Error unpublishing tracks:', err)
            );
          }

          const updatedUsers = remoteUsersRef.current.filter(u => String(u.uid) !== String(senderId));
          setRemoteUsers(updatedUsers);
          remoteUsersRef.current = updatedUsers;
          dispatch(updateUserList(updatedUsers));

          if (isLocalUser) {
            setIsRedirecting(true);

            try {
              const tracksToCleanup = [
                userToRemove?.videoTrack,
                userToRemove?.audioTrack,
                userToRemove?.screenTrack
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

              if (screenTrackRef.current) {
                try {
                  if (screenShareClientRef.current) {
                    await screenShareClientRef.current.unpublish([screenTrackRef]);
                    await screenShareClientRef.current.leave();
                  }
                  screenTrackRef.current.stop();
                  screenTrackRef.current.close();
                } catch (err) {
                  console.error('Screen share cleanup failed:', err);
                }
                screenTrackRef.current = null;
              }


              if (clientRef.current) {
                try {
                  clientRef.current.localTracks?.forEach(track => track?.stop?.());
                } catch (e) {
                  console.warn('Failed to stop local tracks before leave');
                }
                cleanupPromises.push(clientRef.current.leave().catch(err => console.error('Error leaving RTC:', err)));
                try {
                  const tracksToUnpublish = tracksToCleanup.filter(Boolean);
                  if (tracksToUnpublish.length > 0) {
                    await clientRef.current.unpublish(tracksToUnpublish);
                  }
                } catch (err) {
                  console.error('Unpublish failed:', err);
                }
              }

              const connectionCleanups = [];

              if (clientRef.current) {
                connectionCleanups.push(
                  clientRef.current.leave()
                    .then(() => clientRef.current.removeAllListeners())
                    .catch(err => console.error('RTC client leave failed:', err)))
              }

              if (screenShareClientRef.current) {
                connectionCleanups.push(
                  screenShareClientRef.current.leave()
                    .then(() => screenShareClientRef.current.removeAllListeners())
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

              await RtmClient.logout().catch(err => console.warn("RTM global logout failed:", err));
              window.__rtmClientInstance__ = null;
              await Promise.all(connectionCleanups);
              dispatch(resetAgoraDiscussionState());
              dispatch(setChannel(null));
              dispatch(clearRTMClient(null));
              // Build redirect URL to unlock_frontend session details page
              let targetUrl;
              if (userBlock) {
                // If user was blocked, redirect to 404 on unlock_frontend
                const unlockFrontendUrl = process.env.NEXT_PUBLIC_UNLOCK_FRONTEND_URL || 'http://localhost:3000';
                targetUrl = `${unlockFrontendUrl}/404`;
              } else {
                // Redirect to unlock_frontend session details page
                const unlockFrontendUrl = process.env.NEXT_PUBLIC_UNLOCK_FRONTEND_URL || 'http://localhost:3000';
                const discussionId = router?.query?.discussionId;
                const sessionTitle = router?.query?.sessionTitle;
                const sessionHost = router?.query?.sessionHost;
                
                if (sessionTitle && sessionHost) {
                  // Build full URL: /sessions/[title]/[host]/[discussionId]
                  targetUrl = `${unlockFrontendUrl}/sessions/${encodeURIComponent(sessionTitle)}/${encodeURIComponent(sessionHost)}/${discussionId}`;
                } else {
                  // Fallback: if title/host not available, use discussionId only
                  // This will redirect to unlock_frontend which will handle the canonical redirect
                  targetUrl = `${unlockFrontendUrl}/sessions/${discussionId}`;
                }
              }
              
              // Use window.location for external redirect (cross-origin)
              window.location.href = targetUrl;
            } catch (cleanupErr) {
              console.error("Cleanup failed:", cleanupErr);
              setIsRedirecting(false);
            }
          }
        } catch (error) {
          console.error('Error removing user from room:', error);
        }
      };

      const handleNewMessages = (msg) => {
        if (sidePanelRef?.current !== AGORA_SIDE_PANEL.CHAT) {
          dispatch(incrementUnreadCount())
        } else if (sidePanelRef?.current === AGORA_SIDE_PANEL.CHAT) {
          dispatch(resetUnreadMsgTitle());
          chatPanelOpenCount.current = 0;
        }
        dispatch(updateMessages(msg));
      }

      channel.on('ChannelMessage', async ({ text }, senderId) => {
        try {
          const msg = JSON.parse(text);
          if (msg.type === 'USER_METADATA') {
            console.log('kjuhyfrdesdfrgtjuikfrdrfgthyui------', remoteUsers, usersListFromRedux, remoteUsersRef)

            setRemoteUsers(prev => {
              const exists = prev.find(u => String(u.uid) === String(msg.uid));
              let finalData = [];
              if (exists) {
                finalData = prev.map(u => {
                  if (u.uid === msg.uid) {
                    return {
                      ...u,
                      ...msg,
                      role: msg.role || u.role,
                      raisedHand: typeof msg.raisedHand !== 'undefined' ? msg.raisedHand : u.raisedHand,
                    };
                  }
                  return u;
                });
              }
              else {
                finalData = [...prev, { ...msg }];
              }
              const noNameUsers = finalData.filter(u => u?.username?.includes(`remote user's Screen`));

              if (noNameUsers.length > 0) {
                finalData = finalData.map(u => {
                  const noNameUser = noNameUsers.find(nu => nu.uid === u.uid);
                  if (noNameUser) {
                    const previousUser = finalData.find(prev => prev.uid === noNameUser.uid - 1);
                    if (previousUser) {
                      return {
                        ...u,
                        username: `${previousUser.username}'s Screen`
                      };
                    }
                  }
                  return u;
                });
              }
              return finalData;
            });

          } else if (msg.type === 'USER_METADATA_REQUEST') {
            const selfUser = remoteUsersRef.current.find(u => String(u.uid) === String(localUid));
            const response = {
              type: 'USER_METADATA',
              uid: localUid,
              username: selfUser?.username || data?.username || 'Anonymous',
              avatar: selfUser?.avatar || 'Avatar',
              role: selfUser?.role || (data?.mod ? AGORA_USER_ROLE.MOD : AGORA_USER_ROLE.AUDIENCE),
              raisedHand: selfUser?.raisedHand || false,
              screenTrack: screenTrackRef.current || null,
              screenSharingEnabled: !!screenTrackRef.current,
            };
            channel.sendMessage({ text: JSON.stringify(response) });
          } else if (msg.type === AGORA_EVENTS?.START_RECORDING) {
            dispatch(setAgoraSessionRecordingStatus("Recording"));
            dispatch(setAgoraSessionSid(msg?.sid));
            dispatch(setAgoraSessionResourceId(msg?.resourceId));
            setShowPopup({
              title: 'Recording Started',
              desc: `This room is being recorded by ${msg?.username}`,
              icon: <RadioButtonCheckedOutlinedIcon sx={{ color: "#FFF" }} />,
              visible: true,
            });
          } else if (msg.type === AGORA_EVENTS?.STOP_RECORDING) {
            dispatch(setAgoraSessionRecordingStatus("Record"));
            setShowPopup({
              title: 'Recording Stopped',
              icon: <RadioButtonCheckedOutlinedIcon sx={{ color: "#FFF" }} />,
              visible: true,
            });
          } else if (msg.type === 'HOST_USER_STREAMINGLIST_UPDATE') {
            const newRole = msg.role || AGORA_USER_ROLE?.PRESENTER;
            setRemoteUsers(prevUsers => {
              return prevUsers.map(user => {
                if (String(user.uid) === String(msg.uid)) {
                  return { ...user, role: newRole, raisedHand: msg?.raisedHand };
                }
                return user;
              });
            });
            // setTimeout(() => {
              const currentUsers = remoteUsersRef.current;
              dispatch(updateUserList(currentUsers));
            // }, 0);
          } else if (msg.type === 'USER_LEFT_MEETING') {
            // Handle when a user leaves the meeting voluntarily
            const userUid = msg?.uid;
            if (userUid) {
              if (msg.forcedUserExit) {
                const blockUserId = Math.floor(userUid / 10);
                if (msg.block && blockUserId) {
                  let payload = {
                    entity_type: "session_platform",
                    entity_id: router?.query?.discussionId,
                    user_id: blockUserId,
                    reason: "Platform Block",
                    "report_id": 4
                  };
                  const response = await reportProfile(payload);
                  if (response?.status_code == 200) {
                    setShowPopup({
                      desc: `${msg.userName} has been removed and blocked from the session.`,
                      icon: <DoneAllIcon sx={{ color: '#fff', width: '24px' }} />,
                      visible: true,
                    });
                  }
                } else {
                  setShowPopup({
                    desc: `${msg.userName} has been removed from the session.`,
                    icon: <DoneAllIcon sx={{ color: '#fff', width: '24px' }} />,
                    visible: true,
                  });
                }
              }

              // Update local s
              // tate and ref
              setRemoteUsers(prev => {
                const updatedUsers = prev.filter(u => String(u.uid) !== String(userUid));
                remoteUsersRef.current = updatedUsers;
                return updatedUsers;
              });

              setTimeout(() => {
                dispatch(updateUserList(remoteUsersRef.current));
              }, 0);

              // Clean up DOM elements
              const videoContainer = document.getElementById(`user-video-${userUid}`);
              if (videoContainer) {
                videoContainer.innerHTML = '';
              }
            }
          } else if (msg.type == AGORA_EVENTS?.REMOVE_FROM_ROOM) {
            await handleRemoveFromRoom(msg.uid, msg.userName, msg.userBlock, msg.forcedUserExit);
          } else if (msg.type === 'USER_ROLE_UPDATE') {
            const newRole = msg.role || AGORA_USER_ROLE?.PRESENTER;
            remoteUsersRef.current.forEach(user => {
              if (localUserAddedRef && user?.role == AGORA_USER_ROLE?.MOD) {
                channel.sendMessage({
                  text: JSON.stringify({
                    type: 'HOST_USER_STREAMINGLIST_UPDATE',
                    uid: msg.uid,
                    role: newRole,
                    raisedHand: msg?.raisedHand
                  })
                });
              }
            });
            if (!msg?.raisedHand) {
              const user = remoteUsersRef.current.find(prevuser => String(prevuser.uid) === String(msg.uid));
              if (user?.audioTrack) {
                try {
                  await clientRef.current.unpublish([user.audioTrack]);
                  user.audioTrack.close();
                  console.log('i am done here')
                } catch (err) {
                  console.warn("Error unpublishing audio track:", err);
                }
              }
              if (user?.videoTrack) {
                try {
                  await clientRef.current.unpublish([user.videoTrack]);
                  user.videoTrack.stop();
                  user.videoTrack.close();
                } catch (err) {
                  console.warn("Error unpublishing video track:", err);
                }
              }
              showPopup && setShowPopup(null);
            } else {
              showPopup && setShowPopup(null);
            }
            setRemoteUsers(prevUsers => {
              return prevUsers.map(user => {
                if (String(user.uid) === String(msg.uid)) {
                  return {
                    ...user, role: newRole, raisedHand: msg?.raisedHand, audioEnabled: msg?.audioEnabled,
                    audioTrack: msg?.audioTrack,
                    videoEnabled: msg?.videoEnabled,
                    videoTrack: msg?.videoTrack,
                    isSpeaking: msg?.isSpeaking
                  };
                }
                return user;
              });
            });
            setTimeout(() => {
              const currentUsers = remoteUsersRef.current;
              dispatch(updateUserList(currentUsers));
              const currentUser = currentUsers.find(user => user.isSelf);
              if (currentUser && String(currentUser.uid) === String(msg.uid)) {
                if (newRole == AGORA_USER_ROLE.PRESENTER) {
                  setShowPopup({
                    title: 'Host has approved your request.',
                    desc: 'You are now a Presenter',
                    icon: <Iconify icon={'custom:infocircle'} width={22} style={{ cursor: 'pointer', color: '#fff' }} />,
                    visible: true,
                  });
                } else if (msg?.isPopUpShown && newRole == AGORA_USER_ROLE.AUDIENCE) {
                  setShowPopup({
                    desc: 'Your request was rejected by host',
                    icon: <Iconify icon={'custom:infocircle'} width={22} style={{ cursor: 'pointer', color: '#fff' }} />,
                    visible: true,
                  });
                }
              }
            }, 0);
          } else if (msg.type === AGORA_EVENTS?.RAISED_HAND || msg.type === AGORA_EVENTS?.LOWERED_HAND) {
            const isRaised = msg.type === AGORA_EVENTS?.RAISED_HAND;
            if (!isRaised) {
              const targetUser = remoteUsersRef.current.find(user => String(user.uid) === String(senderId));
              const isCurrentlyPresenter = targetUser?.role === AGORA_USER_ROLE.PRESENTER;

              if (isCurrentlyPresenter) {
                setRemoteUsers(prevUsers =>
                  prevUsers.map(user =>
                    String(user.uid) === String(senderId)
                      ? {
                        ...user,
                        role: AGORA_USER_ROLE.AUDIENCE,
                        raisedHand: false,
                        audioEnabled: false,
                        audioTrack: null,
                        videoEnabled: false,
                        videoTrack: null,
                        isSpeaking: false
                      }
                      : user
                  )
                );

                const updatedUsers = remoteUsersRef.current;
                dispatch(updateUserList(updatedUsers));
                const roleUpdateMsg = {
                  type: 'USER_ROLE_UPDATE',
                  uid: senderId,
                  role: AGORA_USER_ROLE.AUDIENCE,
                  raisedHand: false,
                  audioEnabled: false,
                  audioTrack: null,
                  videoEnabled: false,
                  videoTrack: null,
                  isSpeaking: false
                };
                channel.sendMessage({ text: JSON.stringify(roleUpdateMsg) });
              }
            } else {
              const userHandStatus = {
                type: 'USER_HAND_STATUS_UPDATE',
                uid: senderId,
                raisedHand: isRaised,
              };
              channel.sendMessage({ text: JSON.stringify(userHandStatus) });
            }

            setRemoteUsers(prevUsers => {
              return prevUsers.map(user => {
                if (String(user.uid) === String(senderId)) {
                  const isCurrentlyPresenter = user.role === AGORA_USER_ROLE.PRESENTER;
                  const newRole = !isRaised && isCurrentlyPresenter ? AGORA_USER_ROLE.AUDIENCE : user.role;
                  return {
                    ...user,
                    raisedHand: isRaised,
                    role: newRole,
                    audioEnabled: false,
                    audioTrack: null,
                    videoEnabled: false,
                    videoTrack: null,
                  };
                }
                return user;
              });
            });
            setTimeout(() => {
              const currentUsers = remoteUsersRef.current;
              dispatch(updateUserList(currentUsers));

              const currentUser = currentUsers.find(user => user.isSelf);
              const modPresentersCount = currentUsers.filter(
                user => user.role === AGORA_USER_ROLE.MOD || user?.role === AGORA_USER_ROLE.PRESENTER
              ).length;
              const MaxPresenter = msg?.tokenData?.presenter_limit || MAX_PRESENTER_REQUESTS;
              const isHost = currentUser?.role === AGORA_USER_ROLE.MOD;

              if (!isParticipantsPanelActiveRef.current && isHost && msg.type !== AGORA_EVENTS?.LOWERED_HAND &&
                modPresentersCount < MaxPresenter
              ) {
                const senderUser = currentUsers.find(u => String(u.uid) === String(senderId));
                setShowPopup({
                  title: (
                    <Box display="flex" gap="4px" alignItems="center">
                      <Box>
                        <Iconify icon="custom:infocircle" width={22} style={{ color: '#fff' }} />
                      </Box>
                      <Box>{`${senderUser?.username || 'A user'} has raised their hand to be a Presenter`}</Box>
                    </Box>
                  ),
                  desc: 'Once approved they will be able to speak, share their video and present during this call.',
                  primaryBtn: 'Allow to be a Presenter',
                  secondaryBtn: 'Deny',
                  visible: true,
                  rawDesc: true,
                  onSubmit: () => handleAllowPresenter(senderId),
                  onClose: () => handleDenyRequest(senderId),
                });
              }
            }, 0);
          } else if (msg.type === 'USER_HAND_STATUS_UPDATE') {
              setRemoteUsers(prev => {
                  const updated = prev.map(u => {
                    if (String(u.uid) === String(msg.uid)) {
                      return { ...u, raisedHand: msg.raisedHand };
                    }
                    return u;
                  });
                  remoteUsersRef.current = updated;
                  dispatch(updateUserList(updated));
                  return updated;
                });
          } else if (msg.type === 'CHAT_MESSAGE') {
            // Check if message is from self to avoid duplicate (already added when sending)
            try {
              const senderData = JSON.parse(msg.sender || '{}');
              const senderUid = senderData?.uid;
              
              // Only add message if it's not from the current user
              // (messages from self are already added when sending via handleSendMessage)
              if (senderUid && String(senderUid) !== String(localUid)) {
                handleNewMessages(msg);
              } else {
                console.log('[Chat] Skipping duplicate message from self');
              }
            } catch (parseError) {
              // If parsing fails, add the message anyway (fallback)
              console.warn('[Chat] Error parsing sender, adding message anyway:', parseError);
              handleNewMessages(msg);
            }
          } else if (msg.type === 'USER_SCREEN_STATE') {
            const user = remoteUsersRef.current.find(u => String(u.uid) === String(msg.uid));
            console.log('next 676767', user)
            if (user) {
              setRemoteUsers(prev =>
                prev.map(u => {
                  if (u.uid === msg.uid) {
                    return { ...u, screenSharingEnabled: msg.screenSharingEnabled };
                  }
                  return u;
                })
              );
            }
          } else if (msg.type === 'USER_ROLE_UPDATE_STOP_SCREEN') {
            handleToggleScreenShare(msg.uid);
            const user = remoteUsersRef.current.find(u => String(u.uid) === String(msg.uid));
            if (user?.screenSharingEnabled) {
              if (screenTrackRef.current) {
                if (screenShareClientRef.current) {
                  await screenShareClientRef.current.unpublish([screenTrackRef.current]);
                  await screenShareClientRef.current.leave();
                }
                screenTrackRef.current.stop();
                screenTrackRef.current.close();
              }
              setRemoteUsers(prev =>
                prev.map(u => {
                  if (u.uid === msg.uid) {
                    return { ...u, screenSharingEnabled: false, screenTrack: null };
                  }
                  return u;
                })
              );
            }
          } 
          else if (msg.type === "USER_NETWORK_QUALITY") {
            console.log(">>> getting network quality message", msg)
            setRemoteUsers(prev => {
              const exists = prev.find(u => String(u.uid) === String(msg.uid));
              const newNetworkQuality = {
                uplink: msg?.networkQuality?.uplink,
                downlink: msg?.networkQuality?.downlink,
                statusCode: msg?.networkQuality?.statusCode,
                statusText: msg?.networkQuality?.statusText
              };
              if (exists) {
                const oldNetworkQuality = exists.networkQuality || {};
                const isChanged = Object.keys(newNetworkQuality).some(
                  key => newNetworkQuality[key] !== oldNetworkQuality[key]
                );

                if (!isChanged) {
                  return prev;
                }

                const updatedUser = {
                  ...exists,
                  ...msg,
                  networkQuality: newNetworkQuality,
                  role: msg.role
                };

                const newUsers = prev.map(u =>
                  String(u.uid) === String(msg.uid) ? updatedUser : u
                );

                if (remoteUsersRef?.current) {
                  remoteUsersRef.current = newUsers;
                }
                dispatch(updateUserList(newUsers));
                return newUsers;
              } else {
                const updatedUser = {
                  ...msg,
                  networkQuality: newNetworkQuality
                };
                const newUsers = [...prev, updatedUser];
                if (remoteUsersRef?.current) {
                  remoteUsersRef.current = newUsers;
                }
                dispatch(updateUserList(newUsers));
                return newUsers;
              }
            });
          }

        } catch (err) {
          console.error('[RTM] Error parsing message:', err);
        }
      });


      if (localUid && !localUserAddedRef.current) {
        localUserAddedRef.current = true;

        setRemoteUsers(prev => [...prev, {
          uid: localUid,
          username: data?.username,
          avatar: selfData?.avatar,
          isSelf: true,
          videoTrack: localVideoTrack,
          videoEnabled: !!localVideoTrack,
          audioTrack: localAudioTrack,
          audioEnabled: !!localAudioTrack,
          role: data?.mod ? AGORA_USER_ROLE?.MOD : AGORA_USER_ROLE?.AUDIENCE
        }]);
      }


      client.on("user-published", async (user, mediaType) => {
        try {
          // Subscribe to the remote user's published media
          await client.subscribe(user, mediaType);
          client.setStreamFallbackOption(user.uid, 2);
          console.log('next 11', user, user?.videoTrack, user._video_enabled_, remoteUsersRef)
          // Optional delay for better track availability
          await new Promise(resolve => setTimeout(resolve, 300));
          // console.log('oiuytrtyuiouytrertuio------', remoteUsers, usersListFromRedux, remoteUsersRef)

          setRemoteUsers(prev => {
            const userId = Number(user.uid) - 1;
            console.log('next 22', userId, user, mediaType, remoteUsersRef.current)
            const otherScreenSharingUser = prev.find(u =>
              u.uid == userId &&
              u.screenSharingEnabled === true
            );
            const exists = prev.find(u => String(u.uid) === String(user.uid));
            const isScreenShare = mediaType === "video" && user?.role == undefined && user.videoTrack && user._video_enabled_;

            if (exists) {
              // Merge updated tracks
              return prev.map(u => u.uid === user.uid ? {
                ...u,
                videoTrack: mediaType === "video" ? user.videoTrack : u.videoTrack,
                audioTrack: mediaType === "audio" ? user.audioTrack : u.audioTrack,
                videoEnabled: mediaType === "video" ? true : u.videoEnabled,
                audioEnabled: mediaType === "audio" ? true : u.audioEnabled,
                ...(otherScreenSharingUser ? {
                  screenSharingEnabled: true, role: 'screenShare',
                  ...(otherScreenSharingUser ? { username: `${otherScreenSharingUser?.username}'s Screen` } : {})
                } : {})
              } : u);
            }

            // Add new user
            return [...prev, {
              uid: user.uid,
              username: user.username !== undefined ? user.username : "Remote User",
              videoTrack: mediaType === "video" ? user.videoTrack : null,
              audioTrack: mediaType === "audio" ? user.audioTrack : null,
              videoEnabled: mediaType === "video",
              audioEnabled: mediaType === "audio",
              ...(otherScreenSharingUser ? { screenSharingEnabled: true } : {})
            }];
          });
          // Play tracks
          if (mediaType === "video") {
            const container = document.getElementById(`user-video-${user.uid}`);
            if (container) {
              user.videoTrack.play(container);
              client.setStreamFallbackOption(user.uid, 1);
            }
          }

          if (mediaType === "audio" && user.audioTrack) {
            user.audioTrack.play();
          }

        } catch (error) {
          console.error("Error handling user-published:", error);
        }
      });

      client.on("user-unpublished", (user, mediaType) => {
        console.log('next==>user-unpublished', user);

        if (mediaType === "video") {
          setRemoteUsers(prev => {
            const userId = String(user.uid) - 1;
            const otherScreenSharingUser = prev.find(
              u => u.uid == userId && u.screenSharingEnabled === true
            );

            return prev.map(u => {
              if (otherScreenSharingUser && u.uid == userId) {
                // Disable screen share if found
                dispatch(setLayout(AGORA_LAYOUT?.GRID));
                dispatch(removeLargeTile());
                return {
                  ...u,
                  screenTrack: null,
                  screenSharingEnabled: false,
                };
              }

              if (u.uid === user.uid) {
                return {
                  ...u,
                  videoTrack: null,
                  videoEnabled: false,
                };
              }

              return u;
            });
          });
        }

        if (mediaType === "audio") {
          setRemoteUsers(prev =>
            prev.map(u => {
              if (u.uid === user.uid) {
                return {
                  ...u,
                  audioTrack: null,
                  audioEnabled: false,
                  isSpeaking: false,
                };
              }
              return u;
            })
          );
        }
      });


      client.on("user-left", (user) => {
        console.log('user==>user-left', user);

        // Clean up any remaining tracks
        if (user.videoTrack) {
          user.videoTrack.stop();
          user.videoTrack.close();
        }

        if (user.audioTrack) {
          user.audioTrack.stop();
          user.audioTrack.close();
        }

        if (user.screenTrack) {
          user.screenTrack.stop();
          user.screenTrack.close();
        }

        // Update local state and ref
        setRemoteUsers(prev => {
          const updatedUsers = prev.filter(u => String(u.uid) !== String(user.uid));
          remoteUsersRef.current = updatedUsers; // Update the ref with the new filtered list
          return updatedUsers;
        });

        // Dispatch the updated users list to redux
        setTimeout(() => {
          dispatch(updateUserList(remoteUsersRef.current));
        }, 0);

        // Clean up DOM elements
        const videoContainer = document.getElementById(`user-video-${user.uid}`);
        if (videoContainer) {
          videoContainer.innerHTML = '';
        }
      });

      client.on("volume-indicator", (volumes) => {
        setRemoteUsers((prevUsers) => {
          let hasChanged = false;
          const updatedUsers = prevUsers.map((user) => {
            const match = volumes.find((v) => String(v.uid) === String(user.uid));
            const isSpeaking = !!match && match.level > AGORA_AUDIO_LEVEL;
            if (user.isSpeaking !== isSpeaking) {
              hasChanged = true;
              return { ...user, isSpeaking };
            }
            return user;
          });

          return hasChanged ? updatedUsers : prevUsers;
        });
      });

      client.on("user-joined", (user, mediaType) => {
        console.log('user==>user-joined', !!localVideoTrack);

        const isSelf = String(user.uid) === String(localUid);

        if (isSelf && !localUserAddedRef.current && localVideoTrack) {
          localUserAddedRef.current = true;
          setRemoteUsers(prev => [...prev, {
            uid: user.uid,
            username: 'self',
            videoTrack: localVideoTrack,
            audioTrack: localAudioTrack,
            videoEnabled: !!localVideoTrack,
            audioEnabled: !!localAudioTrack,
          }]);
        } else if (!isSelf) {
          setRemoteUsers(prev => {
            const exists = prev.find(u => String(u.uid) === String(user.uid));
            return exists ? prev : [...prev, user];
          });
        }
      });

    } catch (error) {
      console.error("sgtijsdfg----err", error);
    }
  };

  const handleJoinSession = async () => {
    try {
      if (typeof window !== "undefined" && router?.isReady) {
        // Prevent duplicate API calls
        if (isJoiningSessionRef.current) {
          return;
        }
        
        await processToken();
        await new Promise(resolve => setTimeout(resolve, 300));
        const cookieName = getAuthTokenCookieName();
        let cookieToken = Cookies.get(cookieName) || Cookies.get('auth_token');
        let localStorageToken = localStorage.getItem('auth-token') || localStorage.getItem('auth_token');
        let hasToken = cookieToken || localStorageToken;
        
        if (!hasToken) {
          let attempts = 0;
          const maxAttempts = 10;
          
          while (!hasToken && attempts < maxAttempts) {
            await new Promise(resolve => setTimeout(resolve, 100));
            cookieToken = Cookies.get(cookieName) || Cookies.get('auth_token');
            localStorageToken = localStorage.getItem('auth-token') || localStorage.getItem('auth_token');
            hasToken = cookieToken || localStorageToken;
            attempts++;
          }
        }
        
        if (!hasToken) {
          // Get discussionId from URL path parameter
          const discussionId = router?.query?.discussionId;
          const data = {
            page: 'sessions',
            additionalDetails: {
              post_id: discussionId,
              auto_join_meeting: true
            },
          };
          localStorage.setItem('prevPage', JSON.stringify(data));
          redirectToSignUp();
          return;
        }
        
        // Proceed with joining session
        try {
            // Get discussionId from URL path parameter
            const discussionId = router?.query?.discussionId;
            
            if (!discussionId) {
              console.error('No discussionId provided in URL');
              // setPageError(new Error('No discussionId provided in URL'));
              return;
            }
            
            // If we've already processed this discussionId, don't call API again
            if (processedDiscussionIdRef.current === discussionId) {
              return;
            }
            
            // Mark as joining to prevent duplicate calls
            isJoiningSessionRef.current = true;
            processedDiscussionIdRef.current = discussionId;
            const response = await getAgoraTokenForSDK(discussionId, { device_id: getOrCreateGuestUUID() });

            if (response?.body) {
              console.log('Token received:', response);
              const isGuest = response?.body?.is_guest || false;

              setTokenData(response.body);
              joinChannel(response.body);
              dispatch(setAgoraSessionRecordingStatus(response?.body?.status == '' ? "Record" : response?.body?.status?.charAt(0).toUpperCase() + response?.body?.status.slice(1).toLowerCase()))
              dispatch(setAgoraSessionSid(response?.body?.sid))
              dispatch(setAgoraSessionResourceId(response?.body?.resourceId))
              const updateData = {
                post_id: discussionId,
                undo: false,
                interaction_id: 8,
              };
              updateDiscussionStatusHandler(updateData);
            }
        } catch (err) {
          console.error('Failed to fetch token:', err);
          // Reset the ref on error so it can be retried if needed
          isJoiningSessionRef.current = false;
          const unlockFrontendUrl = process.env.NEXT_PUBLIC_UNLOCK_FRONTEND_URL || 'http://localhost:3000';
          window.location.href = `${unlockFrontendUrl}/sessions/${router?.query?.discussionId}`;
        }
      }
    } catch (error) {
      console.error('Error in handleJoinSession:', error);
      const unlockFrontendUrl = process.env.NEXT_PUBLIC_UNLOCK_FRONTEND_URL || 'http://localhost:3000';
      window.location.href = `${unlockFrontendUrl}/sessions/${router?.query?.discussionId}`;
    }
  };

  useEffect(() => {
    if (router?.isReady) {
      handleJoinSession();
    }
  }, [router?.isReady, router?.query?.discussionId]);

  const getChatPopupTitle = () => {
    if (unreadMsgCount?.count <= 0) {
      return { title: '', desc: '' };
    }
    const unreadMessages = messagesList?.slice(-(unreadMsgCount?.count)) || [];
    const parsedMessages = unreadMessages.map(msg => ({
      ...msg,
      senderData: JSON.parse(msg?.sender || '{}'),
    }));
    const uids = parsedMessages.map(msg => msg.senderData.uid);
    if (uids.length === 1 || uids.every(uid => uid === uids[0])) {
      return {
        title: 'New Messages in Public Chat',
        desc: `You have ${unreadMsgCount?.count} new message${unreadMsgCount?.count > 1 ? 's' : ''} from ${parsedMessages[0]?.senderData?.username}`
      };
    }

    if (unreadMsgCount?.count === 1) {
      const msg = parsedMessages[0];
      return {
        title: `${msg.senderData.username} commented in the public chat`,
        desc: msg.text
      };
    }
    const uniqueNames = [];
    const seenUids = new Set();

    for (const msg of parsedMessages) {
      if (!seenUids.has(msg.senderData.uid)) {
        seenUids.add(msg.senderData.uid);
        uniqueNames.push(msg.senderData.username);
      }
    }
    const nameStr = uniqueNames.slice(0, 2).join(', ') + (uniqueNames.length > 2 ? ' and more' : '');

    return {
      title: 'New Messages in Public Chat',
      desc: `You have ${unreadMsgCount?.count} new messages from ${nameStr}`
    };
  };

  // Wait for client-side hydration
  if (!isClient || typeof window === 'undefined') {
    return <VerifyOTPSpinner showSpinner />
  }

  // Show error if there's a page error
  if (pageError) {
    return (
      <Box sx={{ padding: '20px', textAlign: 'center' }}>
        <Typography variant="h6" color="error">Error Loading Page</Typography>
        <Typography variant="body2" sx={{ marginTop: '10px' }}>
          {pageError.toString()}
        </Typography>
        <Button
          variant="contained"
          onClick={() => window.location.reload()}
          sx={{ marginTop: '20px' }}
        >
          Reload Page
        </Button>
      </Box>
    );
  }

  // Show loading while router initializes
  if (!router?.isReady) {
    return <VerifyOTPSpinner showSpinner />
  }

  if (isRedirecting) {
    return <VerifyOTPSpinner showSpinner />
  }

  // Show error if router is ready but no discussionId in URL path
  // if (router?.isReady && !router?.query?.discussionId) {
  //   return (
  //     <Box sx={{ padding: '20px', textAlign: 'center' }}>
  //       <Typography variant="h6">Missing Discussion ID</Typography>
  //       <Typography variant="body2" sx={{ marginTop: '10px' }}>
  //         Please provide a discussionId in the URL path.
  //         <br />
  //         Example: /join-meeting/123
  //       </Typography>
  //     </Box>
  //   );
  // }

  return (
    Object.keys(tokenData)?.length > 0 && userJoinedChannel ? <>
      <LayoutHeader isMobile={isMobile} title={tokenData?.session_title} isLoggedIn={!tokenData?.is_guest} discussionId={router?.query?.discussionId}/>
      <UserTilesLayout isMobile={isMobile}
        client={clientRef.current}
        handleToggleVideo={handleToggleVideo}
        handleToggleAudio={handleToggleAudio}
        handleToggleScreenShare={handleToggleScreenShare}
        screenTrackRef={screenTrackRef.current}
        screenShareClientRef={screenShareClientRef.current}
        tokenData={tokenData}
        setShowPopup={setShowPopup}
      />
      {showPopup?.visible && <InfoAlert
        title={showPopup?.type === "CHAT" ? getChatPopupTitle().title : showPopup?.title || ''}
        icon={showPopup?.icon || null}
        desc={
          <Box sx={{ display: 'flex', alignItems: 'center' }}>
            {showPopup?.descIcon && (
              <Box sx={{ display: 'flex', alignItems: 'center', height: '100%' }}>
                <Image
                  src={showPopup.descIcon}
                  alt=""
                  width={15}
                  height={15}
                  unoptimized={true}
                  style={{ display: 'block' }}
                />
              </Box>
            )}
            {showPopup?.rawDesc ? (
              <Box>
                {showPopup.desc}
              </Box>
            ) : (
              <Typography
                variant="body1"
                color="#FFFFFF"
                sx={{
                  fontWeight: 500,
                  marginLeft: showPopup?.descIcon ? '11px' : '0px',
                }}
              >
                {showPopup?.type === "CHAT" ? getChatPopupTitle().desc : showPopup?.desc}
              </Typography>
            )}
          </Box>
        }
        primaryButtonText={showPopup?.primaryBtn}
        secondaryButtonText={showPopup?.secondaryBtn}
        timeLimit={showPopup?.timeLimit}
        onClose={(isDenyAction) => {
          setShowPopup(null);
          if (isDenyAction && showPopup?.onClose) {
            showPopup?.onClose && showPopup?.onClose();
          }
        }
        }
        onSubmit={() => {
          setShowPopup(null)
          showPopup?.onSubmit && showPopup?.onSubmit();
        }}
        onClick={() => {
          if (showPopup?.type === "CHAT") {
            dispatch(setActiveSidePanel(AGORA_SIDE_PANEL.CHAT))
          }
        }}
        overridesCss={{
          container: {
            cursor: showPopup?.type === "CHAT" ? 'pointer' : 'default'
          }
        }}
      />}
    </> : <><VerifyOTPSpinner showSpinner /></>
  );
};

export default JoinMeeting;

