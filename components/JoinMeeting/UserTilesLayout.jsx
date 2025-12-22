import { Box, styled, Typography,CircularProgress } from '@mui/material';
import UserTile from './UserTile';
import NoHostTile from './NoHostTile';
import { BottomControlBar } from './BottomControlBar';
import ParticipantsPanel from './ParticipantsPanel';
import React, { useEffect, useState, useMemo, useRef } from 'react';
import { useSpring, animated } from "@react-spring/web";
import { useDrag } from "@use-gesture/react";
import { AGORA_LAYOUT, AGORA_SIDE_PANEL, AGORA_USER_ROLE } from 'src/consts';
import { useDispatch, useSelector } from 'react-redux';
import SidePanel from './SidePanel';
import InCallMsg from './InCallMsg';
import { setActiveSidePanel, updateMessages, setLayout, setLargeTile, removeLargeTile } from 'src/redux/slices/agoraDiscussionSlice';
import ScreenShare from './ScreenShareOverlay';
import { checkProfanity } from 'src/services/DiscussionService';
import { handleRequestMedia } from './UserTile';
import { useRouter } from "next/router";
import Icon from "src/icon";
import Cookies from 'js-cookie';
import { getAuthTokenCookieName } from '@/utils/commonUtils';


const SidePanelViewSlider = ({ closeView, children, isDetailsPanel = false }) => {
  const scrollBlockRef = useRef(null);
  const panelRef = useRef(null);
  

  const [{ y, opacity }, api] = useSpring(() => ({
    y: 500,
    opacity: 0,
  }));

  const animatedOnceRef = useRef(false);

  useEffect(() => {
    if (!animatedOnceRef.current) {
      api.start({
        y: 0,
        opacity: 1,
        config: { mass: 1, tension: 220, friction: 30 },
      });
      animatedOnceRef.current = true;
    }
  }, [api]);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (panelRef.current && !panelRef.current.contains(event.target)) {
        if (event.target.closest('.MuiAlert-root')) {
          return;
        }
        closeView();
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('touchstart', handleClickOutside);

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('touchstart', handleClickOutside);
    };
  }, [closeView]);

  const bind = useDrag(
    ({ first, last, movement: [, my], cancel }) => {
      if (first && scrollBlockRef.current) {
        const scrollTop = scrollBlockRef.current.scrollTop;
        if (scrollTop > 0) {
          cancel();
          return;
        }
      }

      if (last && my > 100) {
        api.start({ y: 500, opacity: 0 });
        setTimeout(closeView, 300);
      } else {
        api.start({ y: 0 });
      }
    },
    {
      axis: 'y',
      filterTaps: true,
    }
  );

  return (
    <div className="fixed inset-0 z-[1000] flex flex-col justify-end touch-none pointer-events-none">
      <animated.div
        {...bind()}
        ref={panelRef}
        className="pointer-events-auto w-full"
        style={{
          transform: y.to(v => `translateY(${v}px)`),
          opacity,
        }}
      >
        <StyledBox isDetailsPanel={isDetailsPanel}>
          {children(scrollBlockRef)}
        </StyledBox>
      </animated.div>
      
    </div>
  );
};

const MobileChatPanel = React.memo(({ messagesList, remoteUsers, handleSendMessage, onClose }) => {
  const selfUser = remoteUsers.find(user => user.isSelf);
  return (
    <SidePanelViewSlider closeView={onClose}>
      {(scrollBlockRef) => (
        <SidePanel title="In-call messages" isMobile={true} onClose={onClose}>
          <div
            ref={scrollBlockRef}
            style={{ overflowY: 'auto', overflowX: 'hidden', maxHeight: 'calc(100vh - 200px)' }}
          >
            <InCallMsg
              messages={messagesList}
              onSendMessage={handleSendMessage}
              selfData={selfUser}
            />
          </div>
        </SidePanel>
      )}
    </SidePanelViewSlider>
  );
});

const SpIconTitle = (props) => {
    const { iconName, title  } = props;
    return (
        <Box display='flex' gap='8px' alignItems={'center'}>
            <Box>
                <Icon icon={iconName} width={20} height={20} color={'#935073'} />
            </Box>
            <Box>
                <Typography variant='body1' fontWeight={500}>{title}</Typography>
            </Box>
        </Box>
    );
};

const MobileDetailsPanel = React.memo(({ setIsLoading, isLoading, sessionId, messagesList, remoteUsers, handleSendMessage, onClose, setShowPeoplePanel, handleToggleVideo,handleToggleAudio, isSelfUserHost, presenterAccess, tokenData }) => {
  const router = useRouter(); 
  const selfUser = remoteUsers.find(user => user.isSelf);
  const sidePanel = useSelector((state) => state.agoraDiscussion.activeSidePanel);
  const discussionId = router?.query?.discussionId;
  
  const isDetailsPageOpen = sidePanel === 'DETAILS';
  const isPeoplePanelOpen = sidePanel === AGORA_SIDE_PANEL.PEOPLE;
  
  return (
      <SidePanelViewSlider closeView={onClose} isDetailsPanel={true}>
        
        {(scrollBlockRef) => (
          <SidePanel title={<SpIconTitle iconName="custom:infosqr" title="Session Details"/>} isMobile={true} onClose={onClose} showOnlyContent={isDetailsPageOpen}
              overridesCss={isPeoplePanelOpen ? { children: { padding: '0rem' } } : undefined}>
          <div
            ref={scrollBlockRef}
            style={{
              overflowY: 'auto',
              overflowX: 'hidden',
              height: '63vh',
            }}
          >
            <Box
              sx={{
                position: "relative",
                width: "100%",
                height: "100%",
              }}
            >
              {isLoading && (
                <Box
                  sx={{
                    position: "absolute",
                    top: 0,
                    left: 0,
                    width: "100%",
                    height: "100%",
                    display: "flex",
                    justifyContent: "center",
                    alignItems: "center",
                    backgroundColor: "rgba(255, 255, 255, 0.9)",
                    zIndex: 10,
                  }}
                >
                  <CircularProgress size={40} thickness={4} color="primary" />
                </Box>
              )}
              <iframe
                // src={`/sessions/session-details-page-in-agora/mohammed-bhoraniya/1754890756042891893?agora=true`}
                src={`${process.env.NEXT_PUBLIC_UNLOCK_FRONTEND_URL}/sessions/${discussionId}?agora=true`}
                style={{
                  width: '100%',
                  height: '100%',
                  border: 'none',
                }}
                title="Discussion Details"
                onLoad={() => setIsLoading(false)}
                onError={() => setIsLoading(false)}
              />
            </Box>
          </div>
           </SidePanel>
        )}
       
      </SidePanelViewSlider>
  );
});

const MobilePeoplePanel = React.memo(({ messagesList, remoteUsers, handleSendMessage, onClose, setShowPeoplePanel, handleToggleVideo,handleToggleAudio, isSelfUserHost, presenterAccess, tokenData, setShowPopup }) => {
  const selfUser = remoteUsers.find(user => user.isSelf);
  return (
    <SidePanelViewSlider closeView={onClose}>
      {(scrollBlockRef) => (
      <SidePanel title="People" isMobile={true} onClose={onClose}  overridesCss={ { children: { padding: '0rem' } }}>
          <div
            ref={scrollBlockRef}
            style={{ overflowY: 'auto', overflowX: 'hidden', maxHeight: 'calc(100vh - 200px)' }}
          >
            <ParticipantsPanel
              setShowParticipantsPanel={setShowPeoplePanel}
              isMobile={true}
              handleToggleVideo={handleToggleVideo}
              handleToggleAudio={handleToggleAudio}
              isSelfUserHost={isSelfUserHost}
              presenterAccess={presenterAccess}
              tokenData={tokenData}
              setShowPopup={setShowPopup}
            />
          </div>
        </SidePanel>
      )}
    </SidePanelViewSlider>
  );
});

const UserTilesLayout = ({ sessionId, tokenData, isMobile = false, handleToggleVideo, handleToggleAudio, client, handleToggleScreenShare, screenTrackRef, screenShareClientRef, setShowPopup }) => {
  const remoteUsers = useSelector(state => state.agoraDiscussion.userList);
  const layoutSelected = useSelector(state => state.agoraDiscussion.layoutSelected);
  const messagesList = useSelector(state => state.agoraDiscussion.messageList);
  const channel = useSelector(state => state.agoraDiscussion.channel);
  const sidePanel = useSelector((state) => state.agoraDiscussion.activeSidePanel);
  const largeTile = useSelector((state) => state.agoraDiscussion.largeTile);
  const isManualLargeTileSelection = useSelector((state) => state.agoraDiscussion.isManualLargeTileSelection);
  const rtmClient = useSelector((state) => state?.agoraDiscussion?.rtmClient);
  const [showSidePanel, setShowSidePanel] = useState(sidePanel);
  const [showPeoplePanel, setShowPeoplePanel] = useState(false);
  const [usersLoaded, setUsersLoaded] = useState(false);
  const [isSelfUserHost, setIsSelfUserHost] = useState(false);
  const prevScreenShareCountRef = useRef(0);
  const dispatch = useDispatch();

  const router = useRouter();
  const discussionId = router?.query?.discussionId;
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    if (sidePanel === 'DETAILS' && discussionId) {
      setIsLoading(true);
    } else {
      setIsLoading(false);
    }
  }, [sidePanel, discussionId]);

  const hostSectionList = useMemo(() =>
    remoteUsers?.filter(data =>
      [AGORA_USER_ROLE.MOD, AGORA_USER_ROLE.PRESENTER,'screenShare'].includes(data.role)
    ), [remoteUsers]);

  const hostCohostList = useMemo(() =>
    remoteUsers?.filter(data =>
      AGORA_USER_ROLE.MOD.includes(data.role)
    ), [remoteUsers]);

  const screenShareRole = useMemo(() => 
     remoteUsers?.filter(data => 
      data?.role == 'screenShare' &&
      data.screenSharingEnabled === true &&
      data.videoEnabled === true &&
      data.videoTrack !== null
    )
  , [remoteUsers]);

  useEffect(() => {
    const currentScreenShareCount = screenShareRole?.length || 0;
    const prevScreenShareCount = prevScreenShareCountRef.current;
    
    // Update the ref with current count
    prevScreenShareCountRef.current = currentScreenShareCount;
    
    if (!currentScreenShareCount) {
      // If no screen share AND no manual selection, switch back to GRID layout
      // This preserves manual "View in large" selections even when screen sharing stops
      if (layoutSelected === AGORA_LAYOUT?.SIDEBAR && !isManualLargeTileSelection) {
        dispatch(setLayout(AGORA_LAYOUT?.GRID));
        dispatch(removeLargeTile());
      }
      return;
    }
    
    // Only automatically set large tile if:
    // 1. Screen sharing just started (count went from 0 to >0)
    // 2. User hasn't manually selected a large tile
    const screenShareJustStarted = prevScreenShareCount === 0 && currentScreenShareCount > 0;
    
    if (screenShareJustStarted && !isManualLargeTileSelection) {
      // If in GRID layout, switch to SIDEBAR
      if (layoutSelected === AGORA_LAYOUT?.GRID) {
        dispatch(setLayout(AGORA_LAYOUT?.SIDEBAR));
      }
    
      // Set the first eligible user as the large tile (not manual)
      const [firstEligibleUser] = screenShareRole;
      if (firstEligibleUser) {
        dispatch(setLargeTile(firstEligibleUser));
      }
    }
  }, [screenShareRole, dispatch, layoutSelected, isManualLargeTileSelection]);

  useEffect(() => {
    if (remoteUsers.length > 0) {
      setUsersLoaded(true);
      const selfUser = remoteUsers.find(user => user.isSelf);
      setIsSelfUserHost(selfUser?.role === AGORA_USER_ROLE.MOD);
    }
  }, [remoteUsers]);

  const handleSendMessage = async ({ message, isQuotedMessage }) => {
    // Check if user is guest
    const isGuest = tokenData?.is_guest || false;
    const cookieName = getAuthTokenCookieName();
    const cookieToken =  Cookies.get(cookieName) || Cookies.get('auth_token');
    const localStorageToken = typeof window !== 'undefined' ? (localStorage.getItem('auth-token') || localStorage.getItem('auth_token')) : null;
    const tokenInUrl = router?.query?.tk;
    
    // Check if user has token (in cookies, localStorage, or URL)
    // If token exists anywhere, user is logged in (even if is_guest status not updated yet)
    const hasToken = cookieToken || localStorageToken || tokenInUrl;
    
    // Only redirect if: no token exists AND (is_guest is true OR no tokenData yet)
    // If token exists (even in URL), don't redirect - user is authenticated
    if (!hasToken && (isGuest || !tokenData)) {
      const unlockFrontendUrl = process.env.NEXT_PUBLIC_UNLOCK_FRONTEND_URL || 'http://localhost:3000';
      const currentUrl = typeof window !== 'undefined' ? window.location.href : '';
      const redirectUrl = currentUrl ? encodeURIComponent(currentUrl) : '';
      const signUpUrl = redirectUrl 
        ? `${unlockFrontendUrl}/sign-up?redirect=${redirectUrl}`
        : `${unlockFrontendUrl}/sign-up`;
      
      window.location.href = signUpUrl;
      return;
    }
    
    // If token exists but is_guest is still true (user just logged in, status not updated yet)
    // Wait a moment for token processing and status update, then proceed
    if (hasToken && isGuest && !tokenInUrl) {
      // Wait for token status to potentially update
      await new Promise(resolve => setTimeout(resolve, 500));
      // Proceed anyway since token exists (user is authenticated)
      console.log('Token exists - proceeding with chat message despite is_guest status');
    }
    
    // Proceed with sending message for logged-in users
    const selfUser = remoteUsers.find(user => user.isSelf);
    const response = await checkProfanity(message);
    let updatedMsg = message;
    if(response?.status_code == 200 && response?.body?.profanity){
      updatedMsg = response?.body?.filtered_text
    }
    const messageObj = {
      type: 'CHAT_MESSAGE',
      sender: JSON.stringify({
        username: selfUser?.username,
        uid: selfUser?.uid,
        avatar: selfUser?.avatar,
        role: selfUser?.role
      }),
      text: updatedMsg,
      isQuoted: isQuotedMessage || false,
      isPinned: false,
      isDeleted: false,
      time: new Date(new Date().toISOString()).toLocaleTimeString('en-US', {
        hour: 'numeric',
        minute: '2-digit',
        hour12: true,
        timeZone: 'IST'
      })
    };
    if(selfUser?.role === AGORA_USER_ROLE?.MOD && !messageObj?.isQuoted){
      channel.sendMessage({ text: JSON.stringify(messageObj) });
    } else if (isQuotedMessage) {
      handleRequestMedia('CHAT_MESSAGE', rtmClient, JSON.parse(isQuotedMessage?.sender)?.uid , messageObj)
    } else if (selfUser?.role !== AGORA_USER_ROLE?.MOD) {
      hostCohostList?.map((data)=>{
        handleRequestMedia('CHAT_MESSAGE', rtmClient, data?.uid, messageObj)
      })
    }
    dispatch(updateMessages(messageObj));
  };

  const isChatPanelOpen = sidePanel === AGORA_SIDE_PANEL.CHAT;
  const isPeoplePanelOpen = sidePanel === AGORA_SIDE_PANEL.PEOPLE;
  const isDetailsPageOpen = sidePanel === 'DETAILS';

  const mobileCss = (condition) => condition ? ({
    container: {
      flexDirection: 'column',
    },
    list: {
      width: '100%',
      maxWidth: '100%',
      flexDirection: 'row',
      height: '216px',
      overflow: 'scroll',
    },
    userTile: {
      marginTop: '0rem',
      marginRight: '6px',
      width: '35%',
      height: '96%'
    },
    singleUserTile: {
      width: '100%',
    },
  }) : ({
    container: {},
    list: {},
    userTile: {},
    singleUserTile: {},
  });

  const getGridDimensions = (count) => {
    const cols = Math.ceil(Math.sqrt(count));
    const rows = Math.ceil(count / cols);
    return { cols, rows };
  };

  const { cols } = getGridDimensions(hostSectionList.length);
  const fullRows = Math.floor(hostSectionList.length / cols);
  const usersInLastRow = hostSectionList.length % cols;
  const lastRowStartIndex = fullRows * cols;
  const sideBarLayout = layoutSelected === AGORA_LAYOUT.SIDEBAR;

  const gridLayout = useMemo(() => {
    return !(hostSectionList?.length == 0) && hostSectionList?.map((user, index) => {
      const isLastRow = usersInLastRow > 0 && index >= lastRowStartIndex;

      if (isLastRow && index === lastRowStartIndex) {
        return (
          <Box
            key="last-row-wrapper"
            sx={{
              gridColumn: `1 / -1`,
              display: 'flex',
              justifyContent: 'center',
              gap: '11px',
            }}
          >
            {hostSectionList?.slice(lastRowStartIndex).map((u, i) => (
              <Box key={i} sx={{ flex: `0 0 calc(${100 / cols}% - 11px)` }}>
                <UserTile key={index + i} user={u} isMobile={isMobile} isSelfUserHost={isSelfUserHost} />
              </Box>
            ))}
          </Box>
        );
      }

      if (index >= lastRowStartIndex) {
        return null;
      }

      return <UserTile key={index} user={user} isMobile={isMobile} isSelfUserHost={isSelfUserHost} />;
    })
  }, [hostSectionList, isMobile, isSelfUserHost, usersInLastRow, lastRowStartIndex, cols]);

  

  const sideBarLayoutOption = useMemo(() => (
    <Box sx={{ display: 'flex', overflow: 'hidden', ...mobileCss(isMobile).container }}>
      <StyledCustomScroll
        sx={{
          width: { xs: '35%', sm: '30%', md: '25%' },
          maxWidth: { xs: '35%', sm: '30%', md: '25%' },
          display: 'flex',
          flexDirection: 'column',
          overflowY: 'auto',
          overflowX: 'hidden',
          boxSizing: 'border-box',
          marginRight: '0.875rem',
          //scrollbarWidth: 'thin',
          ...mobileCss(isMobile).list
        }}>
        {hostSectionList.map((u, i) => {
          if ((
            largeTile &&
            Object.keys(largeTile)?.length > 0 &&
            hostSectionList.some(item => item?.uid === largeTile?.uid)) ? (u?.uid === largeTile?.uid) : i == 0) return;
          return (
            <Box key={i} sx={{
              height: { xs: '120px', sm: '150px', md: '180px' },
              marginBottom: '0.875rem',
              flexShrink: 0,
              width: '100%',
              ...mobileCss(isMobile).userTile
            }}>
              <UserTile user={u} isMobile={isMobile} isSelfUserHost={isSelfUserHost} />
            </Box>
          )
        })}
      </StyledCustomScroll>
      <Box sx={{
        width: { xs: '65%', sm: '70%', md: '74%' },
        height: { xs: 'calc(100vh - 64px - 160px)', sm: '100%', md: '100%' },
        overflow: 'hidden',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        position: 'relative',
        ...mobileCss(isMobile).singleUserTile,
      }}>
       { <UserTile user={largeTile && Object.keys(largeTile)?.length > 0 && hostSectionList.some(item => item?.uid === largeTile?.uid) ? largeTile : hostSectionList?.[0]} isMobile={isMobile} isSelfUserHost={isSelfUserHost} />}
        {(() => {
          const currentDisplayedUser = largeTile && Object.keys(largeTile)?.length > 0 && hostSectionList.some(item => item?.uid === largeTile?.uid) ? largeTile : hostSectionList?.[0];
          const isScreenShareUser = currentDisplayedUser?.role === 'screenShare' && currentDisplayedUser?.screenSharingEnabled;
          
          return screenShareRole?.[0]?.videoEnabled &&
            screenShareRole?.[0]?.videoTrack !== null &&
            screenShareRole?.[0]?.role === 'screenShare' &&
            screenShareRole?.[0]?.screenSharingEnabled &&
            remoteUsers.find(u => u.isSelf)?.screenSharingEnabled &&
            isScreenShareUser && (
              <ScreenShare handleToggleScreenShare={handleToggleScreenShare} />
            );
        })()}
      </Box>
    </Box>
  ), [hostSectionList, isMobile, isSelfUserHost, largeTile]);

  return (
    <Box>
      <Box
        sx={{
          display: 'grid',
          width: '100%',
          height: 'calc(100vh - 64px)',
          backgroundColor: '#111111',
          display: 'flex',
          overflow: 'hidden',
        }}
      >
        <Box
          // id='videos-container'
          sx={{
            display: 'grid',
            height: '100%',
            padding: isMobile
              ? '2rem 5px 6.5rem'
              : `1rem ${showPeoplePanel ? '19px 6.5rem 2rem' : '2rem 6.5rem'}`,
            backgroundColor: '#111111',
            gap: isMobile ? '5px' : '11px',
            gridTemplateColumns: `repeat(${(hostSectionList?.length == 0) || sideBarLayout ? 0 : cols}, 1fr)`,
            gridAutoRows: '1fr',
            width: showPeoplePanel && !isMobile ? 'calc(100% - 320px)' : '100%',
            transition: 'width 0.3s',
            overflow: 'hidden',
            boxSizing: 'border-box',
          }}
        >
          {sideBarLayout ? sideBarLayoutOption : gridLayout}

          {(hostSectionList?.length == 0) && usersLoaded && <Box
            sx={{
              display: 'grid',
              width: '100%',
              height: 'calc(100vh - 64px)',
              backgroundColor: '#111111',
              display: 'flex',
              overflow: 'hidden',
            }}>
            <Box
              key="no-host-tile"
              sx={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                width: '100%'
              }}
            >
              <NoHostTile />
            </Box>
          </Box>}


        </Box>

        {(sidePanel && !isMobile) && (
          <Box
            sx={{
              height: '100%',
              width: '48%',
              minWidth: '320px',
              maxWidth: '400px',
              flexShrink: 0,
              transition: 'width 0.3s',
              display: 'flex',
              flexDirection: 'column',
              boxSizing: 'border-box',
              padding: isMobile ? '2rem 5px 6.5rem 0rem' : '1rem 2rem 6.5rem 0rem',
              overflow: 'hidden',
            }}
          >
            <SidePanel
              title={isChatPanelOpen ? "In-call messages" : isPeoplePanelOpen ? 'People' : isDetailsPageOpen ? <SpIconTitle iconName="custom:infosqr" title="Session Details"/> : ' '}
              onClose={() => {
                dispatch(setActiveSidePanel(null))
                setShowSidePanel(null)
              }}
              showOnlyContent={isDetailsPageOpen}
              overridesCss={isPeoplePanelOpen ? { children: { padding: '0rem' } } : undefined}
            >
              {isChatPanelOpen &&
                <InCallMsg
                  messages={messagesList || []}
                  onSendMessage={handleSendMessage}
                  selfData={remoteUsers.find(user => user.isSelf)}
                />}
              {isPeoplePanelOpen &&
                <ParticipantsPanel
                  setShowParticipantsPanel={setShowPeoplePanel}
                  handleToggleVideo={handleToggleVideo}
                  handleToggleAudio={handleToggleAudio}
                  presenterAccess={tokenData?.presenter_access}
                  tokenData={tokenData}
                  setShowPopup={setShowPopup}
                />}
                {isDetailsPageOpen && (
                  <Box
                    sx={{
                      position: "relative",
                      width: "100%",
                      height: "100%",
                    }}
                  >
                    {isLoading && (
                      <Box
                        sx={{
                          position: "absolute",
                          top: 0,
                          left: 0,
                          width: "100%",
                          height: "100%",
                          display: "flex",
                          justifyContent: "center",
                          alignItems: "center",
                          backgroundColor: "rgba(255, 255, 255, 0.9)",
                          zIndex: 10,
                        }}
                      >
                        <CircularProgress size={40} thickness={4} color="primary" />
                      </Box>
                    )}

                    {discussionId && (
                      <iframe
                        key={discussionId}
                        src={`${process.env.NEXT_PUBLIC_UNLOCK_FRONTEND_URL}/sessions/${discussionId}?agora=true`}
                        style={{
                          width: '100%',
                          height: '100%',
                          border: 'none',
                        }}
                        title="Discussion Details"
                        onLoad={() => setIsLoading(false)}
                        onError={() => setIsLoading(false)}
                      />
                    )}
                  </Box>
                )}

            </SidePanel>
          </Box>
        )}

        {isMobile && isChatPanelOpen &&
          <MobileChatPanel
            messagesList={messagesList || []}
            remoteUsers={remoteUsers}
            handleSendMessage={handleSendMessage}
            onClose={() => {
              setShowSidePanel(null);
              dispatch(setActiveSidePanel(null))
            }}
          />
        }
        {isMobile && isPeoplePanelOpen &&
          <MobilePeoplePanel
            messagesList={messagesList || []}
            remoteUsers={remoteUsers}
            handleSendMessage={handleSendMessage}
            onClose={() => {
              setShowSidePanel(null);
              dispatch(setActiveSidePanel(null))
            }}
            setShowPeoplePanel={setShowPeoplePanel}
            handleToggleVideo={handleToggleVideo}
            handleToggleAudio={handleToggleAudio}
            isSelfUserHost={isSelfUserHost}
            presenterAccess={tokenData?.presenter_access}
            tokenData={tokenData}
            setShowPopup={setShowPopup}
          />
        }
        {isMobile && isDetailsPageOpen &&
          <MobileDetailsPanel
            sessionId={sessionId}
            messagesList={messagesList || []}
            remoteUsers={remoteUsers}
            handleSendMessage={handleSendMessage}
            onClose={() => {
              setShowSidePanel(null);
              dispatch(setActiveSidePanel(null))
            }}
            setShowPeoplePanel={setShowPeoplePanel}
            handleToggleVideo={handleToggleVideo}
            handleToggleAudio={handleToggleAudio}
            isSelfUserHost={isSelfUserHost}
            presenterAccess={tokenData?.presenter_access}
            tokenData={tokenData}
            isLoading={isLoading}
            setIsLoading={setIsLoading}
          />
        }
      </Box>

      <BottomControlBar
        setShowPeoplePanel={setShowPeoplePanel}
        showPeoplePanel={showPeoplePanel}
        setShowSidePanel={setShowSidePanel}
        showSidePanel={sidePanel}
        handleToggleVideo={handleToggleVideo}
        handleToggleAudio={handleToggleAudio}
        client={client}
        handleToggleScreenShare={handleToggleScreenShare}
        screenShareClientRef={screenShareClientRef}
        screenTrackRef={screenTrackRef}
        tokenData={tokenData}
      />
    </Box>
  );
};

export default React.memo(UserTilesLayout);

const StyledBox = styled(Box, {
  shouldForwardProp: (prop) => prop !== 'isDetailsPanel',
})(({ isDetailsPanel }) => ({
  '& > div > div:first-child': {
    maxHeight: isDetailsPanel ? '100% !important' : 'calc(100vh - 250px) !important',
  },
}));



const StyledCustomScroll = styled(Box)`
 &::-webkit-scrollbar {
  background-color:#000;
  width:8px;
  height: 8px;
}

&::-webkit-scrollbar-track {
  background-color:#000;
}
&::-webkit-scrollbar-track:hover {
  background-color:#000;
}

&::-webkit-scrollbar-thumb {
  background-color:#262626;
  border-radius:12px;
  border:2px solid #262626;
  
}
&::-webkit-scrollbar-thumb:hover {
  background-color:#262626;
  border:2px solid #262626;
}

&::-webkit-scrollbar-button {display:none}

&::-webkit-scrollbar-corner {
   background: transparent;
}

`;



