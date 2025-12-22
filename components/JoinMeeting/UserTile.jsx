import React, { useRef, useEffect } from 'react';
import { Box, Typography } from '@mui/material';
import Image from "next/image";
const micOff = '/images/icons/Agora/micOff.svg';
const pinToTop = '/images/icons/Agora/pinToTop.svg';
const micOn = '/images/icons/Agora/micOn.svg';
import { useSelector } from 'react-redux';
import MoreOptionsButton from './MoreOptionsButton';
import { AGORA_LAYOUT } from 'src/consts';

const UserTile = ({ user = {}, isMobile = false, isSelfUserHost = false }) => {

  const moreOptionsRef = useRef(null);
  const initials = user.username?.[0]?.toUpperCase() || '-';
  const videoRef = useRef(null);
  const userList = useSelector((state) => state.agoraDiscussion.userList);
  const layoutSelected = useSelector((state) => state.agoraDiscussion.layoutSelected);
  // const currentUser = userList.find(u => u.uid === user.uid) || user;


  useEffect(() => {
   
    if (
      videoRef?.current &&
      user?.videoTrack &&
      typeof user.videoTrack.play === 'function' &&
      // !user.videoTrack?._isClosed &&
      user.videoEnabled
    ) {
      try {
        user.videoTrack.play(videoRef.current);
      } catch (error) {
        console.error("Error playing video track:", error);
      }
    }

    return () => {
      if (user?.videoTrack && typeof user.videoTrack.stop === 'function') {
        try {
          user.videoTrack.stop();
        } catch (error) {
          console.error("Error stopping video track:", error);
        }
      }
    };
  }, [user.videoTrack, user.videoEnabled]);


  return (
    <Box
      sx={{
        position: 'relative',
        backgroundColor: '#222222',
        color: 'white',
        borderRadius: isMobile ? '14px' : '25px',
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        fontSize: '1.2rem',
        width: '100%',
        height: '100%',
        overflow: 'hidden',
        border: user?.isSpeaking ? '2px solid #935073' : 'none',
        '&:hover .more-options': {
          opacity: 1,
        },
      }}
    >
      {/* removing pin to top temporarily */}
      {/* {layoutSelected === AGORA_LAYOUT?.SIDEBAR && user?.pinToTop && <Box
        sx={{
          position: 'absolute',
          top: '0.5rem',
          left: '0.5rem',
          backgroundColor: '#444444',
          borderRadius: '1rem',
          width: 24,
          height: 24,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 2,
        }}
      >
        <Image src={pinToTop} alt="Pin To Top" width={16} height={16} />
      </Box>} */}
      {user?.videoTrack && user?.videoEnabled ? (
        <Box
          ref={videoRef}
          id={`user-video-${user.uid}`}
          sx={{
            width: '100%',
            height: '100%',
            backgroundColor: '#000',
            display: user?.videoTrack && user?.videoEnabled ? 'block' : 'none',
            '& video': {
              objectFit: user?.screenSharingEnabled && user?.videoTrack && user?.role == 'screenShare' 
              ? 'contain !important' :'cover'
              }
          }}
        />
      ) : (
        <Box
          sx={{
            backgroundColor: '#bfd4e5',
            color: '#111',
            width: { xs: '3.2rem', sm: '4rem', md: '5.3rem' },
            height: { xs: '3.2rem', sm: '4rem', md: '5.3rem' },
            borderRadius: '50%',
            display: user?.videoTrack && user?.videoEnabled ? 'none' : 'flex',
            justifyContent: 'center',
            alignItems: 'center',
            fontSize: { xs: '1rem', sm: '1.4rem', md: '1.8rem' },
            fontWeight: 500,
          }}
        >
          {initials}
        </Box>
      )}

      <Box
        maxWidth={['75%', '85%']}
        sx={{
          position: 'absolute',
          bottom: { xs: '0.4rem', sm: '0.6rem' },
          left: { xs: '0.4rem', sm: '0.6rem' },
          backgroundColor: '#444444',
          padding: { xs: '2px 6px', sm: '4px 10px' },
          borderRadius: '0.5rem',
          display: 'flex',
          alignItems: 'center',
          gap: '0.25rem',
          overflow: 'hidden',
        }}
      >
        <Box
          sx={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            width: 18,
            height: 18,
            flexShrink: 0,
          }}
        >
          <Image src={user?.audioEnabled ? micOn : micOff} alt="Agora Mic" width={16} height={16} />
        </Box>
        <Typography
          noWrap
          sx={{
            color: '#FFFEF3',
            fontWeight: 500,
            fontSize: { xs: '11px', sm: '13px' },
            lineHeight: 1.2,
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            flexGrow: 1,
          }}
        >
          {user.username || user.uid}
        </Typography>
      </Box>
      <Box
        ref={moreOptionsRef}
        className="more-options"
        sx={{
          position: 'absolute',
          bottom: { xs: '0.5rem', sm: '0.75rem' },
          right: { xs: '0rem', sm: '0.75rem' },
          height: isMobile ? '1.3rem' : 'auto',
          display: 'flex',
        }}
      >
        <Box height={[28, 36]} width={[28, 36]}>
          <MoreOptionsButton isMobile={isMobile} user={user} />
        </Box>
      </Box>
    </Box>
  );
};

const areEqual = (prev, next) => {
  if (!prev.user || !next.user) return false;
  return (
    prev.user.uid === next.user.uid &&
    prev.user.videoEnabled === next.user.videoEnabled &&
    prev.user.audioEnabled === next.user.audioEnabled &&
    prev.user.isSpeaking === next.user.isSpeaking &&
    prev.user.username === next.user.username &&
    prev.user.pinToTop === next.user.pinToTop &&
    prev.isMobile === next.isMobile &&
    prev.isSelfUserHost === next.isSelfUserHost
  );
};

export default React.memo(UserTile, areEqual);

export const handleRequestMedia = async (eventType, rtmClient, uid, messageObj = {}) => {
  try {
    if (rtmClient && uid) {
      const peerId = String(uid);
      
      // In 2.x, peer messages are sent using publish() with channelType: 'USER'
      // Example: await rtmClient.publish('target_uid', 'message', { channelType: 'USER' })
      const messageText = JSON.stringify({ type: eventType, ...messageObj });
      
      try {
        console.log('[RTM] Sending peer message to:', peerId, 'type:', eventType);
        // Use publish with channelType: 'USER' for peer messages
        await rtmClient.publish(peerId, messageText, { channelType: 'USER' });
        console.log('[RTM] Peer message sent successfully');
      } catch (publishError) {
        console.warn('[RTM] Publish with USER channelType failed:', publishError);
        // Fallback: try the old API if it exists
        if (typeof rtmClient.sendMessageToPeer === 'function') {
          console.warn('[RTM] Using fallback sendMessageToPeer API');
          try {
            const message = { text: messageText };
            await rtmClient.sendMessageToPeer(message, peerId);
            console.log('[RTM] Peer message sent via sendMessageToPeer');
          } catch (fallbackError) {
            console.error('[RTM] Both publish and sendMessageToPeer failed:', fallbackError);
            throw fallbackError;
          }
        } else {
          throw publishError;
        }
      }
    }
  } catch (err) {
    console.error('[RTM] Error sending peer message:', err);
  }
};
