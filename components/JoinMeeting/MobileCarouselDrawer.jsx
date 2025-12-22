
import { Box, IconButton, Tooltip, Typography, styled } from "@mui/material";
import React, { useEffect, useRef, useState, useCallback } from 'react';
import { useRouter } from 'next/router';
import { useSpring, animated } from "@react-spring/web";
import { useDrag } from "@use-gesture/react";
import agoraDownArrow from 'src/assets/agoraDownArrow.svg';
import Image from "next/image";

import { useDispatch, useSelector } from 'react-redux';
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
import LayoutControlButton from "./LayoutControlButton";
import ControlButton from "./ControlButton";
import { AGORA_SIDE_PANEL, AGORA_USER_ROLE, AGORA_EVENTS } from "src/consts";
import RadioButtonCheckedOutlinedIcon from '@mui/icons-material/RadioButtonCheckedOutlined';
import InfoAlert from "src/atoms/Agora/Alert/InfoAlert";
import { setActiveSidePanel, updateUserList } from "src/redux/slices/agoraDiscussionSlice";
import InfoModal from "src/atoms/Agora/Modal/InfoModal";
import useHashBackListener from "src/hooks/backButton";
import useInterceptBrowserBack from "src/hooks/useBackButtonInterceptor";
import { sendAgoraActionEvent } from "@/helpers";
import { showSignUpPopup } from 'src/utils/popupHandler';


const MobileCarouselDrawer = ({ setShowPeoplePanel, showPeoplePanel, setShowSidePanel, showSidePanel, isMobile, handleToggleAudio, handleToggleVideo,
  leaveMeeting, toggleRaiseHand, showPopup, setShowPopup, audioPermission, videoPermission, handleRecordClick, presenterAccess, permissionsChecked, tokenData
} = {}) => {
  const router = useRouter();
  const [isOpen, setIsOpen] = useState(false);
  const [isOpenPeople, setIsOpenPeople] = useState(false);
  const [isOpenChat, setIsOpenChat] = useState(false);

  const [isAudioOn, setIsAudioOn] = useState(false);
  const [isVideoOn, setIsVideoOn] = useState(false);
  const [isRaiseHand, setIsRaiseHand] = useState(true);
  const [showLeaveConfirm, setShowLeaveConfirm] = useState(false);
  const unreadMsgCount = useSelector((state) => state?.agoraDiscussion?.unreadMsgCount);
  const recordingStatus = useSelector((state) => state?.agoraDiscussion?.recordingStatus);
  const loadingStates = useSelector((state) => state?.agoraDiscussion?.loadingStates);
  const errorStates = useSelector((state) => state?.agoraDiscussion?.errorStates);
  const dispatch = useDispatch();

  const rowHeight = 70;
  const fullHeight = 180;

  const [{ y }, api] = useSpring(() => ({ y: 0 }));

  const userList = useSelector((state) => state.agoraDiscussion.userList);
  const localUser = userList.find(user => user.isSelf);
  
  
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

  useInterceptBrowserBack(() => {
    setShowLeaveConfirm(true);
  }, permissionsChecked);

  const toggleDrawer = () => {
    setIsOpen(prev => !prev);
    api.start({ y: isOpen ? 0 : -fullHeight + rowHeight, config: { tension: 200, friction: 20 } });
  };

  const bind = useDrag(({ movement: [, my], down, direction: [, dy], velocity }) => {
    if (!down) {
      if (dy > 0 || velocity > 0.5) {
        setIsOpen(false);
        api.start({ y: 0, config: { tension: 200, friction: 20 } });
      } else if (dy < 0) {
        setIsOpen(true);
        api.start({ y: -fullHeight + rowHeight, config: { tension: 200, friction: 20 } });
      }
    }
  });

  const ShowMoreIcon = ({ tintColor = "#935073", iconBackgroundColor = "#242529", onClick }) => {
    const toggleIcon = () => {
      onClick();
    };

    return (
      <div
        style={{
          width: 44,
          height: 44,
          backgroundColor: iconBackgroundColor,
          borderRadius: "50%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          cursor: "pointer",
          transition: "background-color 0.25s ease-in-out",
        }}
        onClick={toggleIcon}
      >
        {isOpen ? (
          <Box
            display='flex'
            justifyContent='center'
          >
            <Image
              src={agoraDownArrow}
              alt='Agora Down Arrow'
              width={44}
              height={44}
            />
          </Box>
        ) : (
          <div
            style={{
              fontSize: "26px",
              color: "#D9D9D9",
              fontWeight: "bold",
              fontStyle: "normal",
              transition: "transform 0.25s ease-in-out",
            }}
          >
            {"⋮"}
          </div>
        )}
      </div>
    );
  };

  const micButton = (
    <ControlButton
      icon={
        localUser?.audioEnabled && localUser?.role !== AGORA_USER_ROLE?.AUDIENCE
          ? <MicIcon sx={{ color: "#FFF" }} />
          : !localUser?.audioEnabled && localUser?.role !== AGORA_USER_ROLE?.AUDIENCE
            ? <MicOffIcon sx={{ color: "#FFF" }} />
            : !localUser?.audioEnabled && localUser?.role === AGORA_USER_ROLE?.AUDIENCE ? (
              <MicOffOutlinedIcon sx={{ color: "#858890" }} />
            ) : null
      }
      title={localUser?.role === AGORA_USER_ROLE?.MOD
          ? ''
          : localUser?.audioEnabled ? "Mute" : "Unmute"}
      onClick={toggleAudio}
      isActive={localUser?.audioEnabled}
      disabled={(localUser?.role === AGORA_USER_ROLE?.AUDIENCE) || loadingStates?.audio}
      badgeVisible={!audioPermission || errorStates?.audio}
      badgeContent={!audioPermission  || errorStates?.audio? '!' : null}
      badgeBgColor={!audioPermission ? '#FBAE00' : '#FF3636'}
      IconButtonSize={44}
      loading={loadingStates?.audio}
    />
  );

  const videoButton = (
    <ControlButton
      icon={
        localUser?.videoEnabled && localUser?.role !== AGORA_USER_ROLE?.AUDIENCE
          ? <VideocamIcon sx={{ color: "#FFF" }} />
          : !localUser?.videoEnabled && localUser?.role !== AGORA_USER_ROLE?.AUDIENCE
            ? <VideocamOffIcon sx={{ color: "#FFF" }} />
            : <VideocamOffOutlinedIcon sx={{ color: "#858890" }} />
      }
      title={
        localUser?.role === AGORA_USER_ROLE?.MOD
          ? ''
          : localUser?.videoEnabled
            ? 'Video Off'
            : 'Video On'
      }
      onClick={toggleVideo}
      isActive={localUser?.videoEnabled}
      disabled={(localUser?.role === AGORA_USER_ROLE?.AUDIENCE) || loadingStates?.video}
      badgeVisible={!videoPermission || errorStates?.video}
      badgeContent={(!videoPermission  || errorStates?.video)? '!' : null}
      badgeBgColor={!videoPermission ? '#FBAE00' : '#FF3636'}
      IconButtonSize={44}
      loading={loadingStates?.video}
    />
  );

  const handleChatClick = async () => {
    // Check if user is guest/prelogin user from API response
    const isGuest = tokenData?.is_guest === true;
    
    // Debug log
    console.log('[Chat Click Mobile] is_guest check:', { isGuest, tokenDataIsGuest: tokenData?.is_guest });
    await sendAgoraActionEvent("Chat", router, tokenData);
    
    // If is_guest is true from API response, send events and redirect to sign-up
    if (isGuest) {
        showSignUpPopup(setShowPopup, 'Chat');
        return;
    }
    
    // Send tracking event for Chat action (for logged-in users)
    
    // Proceed with existing functionality for logged-in users
    dispatch(setActiveSidePanel((!showSidePanel || showSidePanel === AGORA_SIDE_PANEL?.PEOPLE) ? AGORA_SIDE_PANEL?.CHAT : null));
    setShowSidePanel((!showSidePanel || showSidePanel === AGORA_SIDE_PANEL?.PEOPLE) ? AGORA_SIDE_PANEL?.CHAT : null);
  };

  const chatButton = (
    <ControlButton
      //title={localUser?.role !== AGORA_USER_ROLE?.AUDIENCE ? AGORA_SIDE_PANEL?.CHAT : ""}
      title={""}
      icon={<ChatIcon sx={{ color: "#FFF", width: '22px' }} />}
      badgeContent={0}
      isActive={false}
      badgeVisible={unreadMsgCount?.count > 0}
      showZero={unreadMsgCount?.count > 0}
      onClick={handleChatClick}
      IconButtonSize={44}
    />
  );

  {
    localUser && localUser.role !== AGORA_USER_ROLE?.MOD && presenterAccess && (<ControlButton
      //title={localUser?.raisedHand  ? "Lower Hand" : "Raise Hand" }
      icon={localUser?.raisedHand ? <Icon icon={"custom:lowerhand"} width={28} /> : <Icon icon={"custom:raisehand"} width={26} />}
      onClick={toggleRaiseHand}
      isActive={localUser?.raisedHand}
      IconButtonSize={44}
    />
    )
  }

  const raiseHandButton = localUser &&
    localUser.role !== AGORA_USER_ROLE?.MOD &&
    presenterAccess && (
      <ControlButton
        icon={localUser?.raisedHand ? <Icon icon={"custom:lowerhand"} width={28} /> : <Icon icon={"custom:raisehand"} width={26} />}
        onClick={toggleRaiseHand}
        isActive={localUser?.raisedHand}
        IconButtonSize={44}
      />
    );

  const recordButton = localUser?.role === AGORA_USER_ROLE?.MOD && (
    <ControlButton
      icon={<RadioButtonCheckedOutlinedIcon sx={{ color: "#FFF" }} />}
      onClick={handleRecordClick}
      isActive={recordingStatus == "Recording" || recordingStatus == "Processing" || recordingStatus == 'Failed to stop'}
      IconButtonSize={44}
      disabled={recordingStatus == 'Processing'}
      loading={recordingStatus == 'Processing'}
      badgeVisible={recordingStatus?.includes('Failed')}
      badgeContent={recordingStatus?.includes('Failed') ? '!' : null}
      badgeBgColor={'#FF3636'}
    />
  );

  const peopleButton = localUser?.role !== AGORA_USER_ROLE?.AUDIENCE && (
    <ControlButton
      title={AGORA_SIDE_PANEL?.PEOPLE}
      icon={<GroupsIcon sx={{ color: "#FFF" }} />}
      isActive={showPeoplePanel}
      onClick={async () => {
        // Check if user is logged out (guest) - only redirect logged-out users to sign-up
        const isLoggedOut = tokenData?.is_guest === true;
        
        // Debug log
        console.log('[People Click Mobile] is_guest check:', { isLoggedOut, tokenDataIsGuest: tokenData?.is_guest });
        
        // Only redirect to sign-up if user is logged out (guest)
        // Logged-in users will proceed with normal People panel action
        await sendAgoraActionEvent("People", router, tokenData);
        if (isLoggedOut) {
            showSignUpPopup(setShowPopup, 'People');
          return;
        }
        
        // For logged-in users, send tracking event normally
        
        dispatch(setActiveSidePanel((!showSidePanel || showSidePanel === AGORA_SIDE_PANEL?.CHAT) ? AGORA_SIDE_PANEL?.PEOPLE : null));
        setShowSidePanel((!showSidePanel || showSidePanel === AGORA_SIDE_PANEL?.CHAT) ? AGORA_SIDE_PANEL?.PEOPLE : null);
      }}
      badgeVisible={true}
      badgeContent={userList?.length < 100 ? userList?.length : '99+'}
      IconButtonSize={44}
    />
  );

  //  <ControlButton 
  //                 title={"Details"}
  //                 icon={<GroupsIcon sx={{ color: "#FFF" }} />} 
  //                 isActive={showPeoplePanel} 
  //                 onClick={() => {
  //                   dispatch(setActiveSidePanel((!showSidePanel || showSidePanel === AGORA_SIDE_PANEL?.CHAT )? 'DETAILS' : null));
  //                   setShowSidePanel((!showSidePanel || showSidePanel === AGORA_SIDE_PANEL?.CHAT )? 'DETAILS' : null)}
  //                 }
  //                 // badgeVisible={false}
  //                 // badgeContent={userList?.length < 100 ? userList?.length : '99+'} 
  //                 IconButtonSize={44}
  //               />
  const detailsButton = (<Box maxWidth={'50px'} textAlign={'center'}>
    <ControlButton
      // title={localUser?.role !== AGORA_USER_ROLE?.AUDIENCE ? "Session Details" : ""}
      title={""}
      icon={<Icon icon={"custom:infosqr"} width={24} height={24} color="white"/>}
      isActive={showPeoplePanel}
      onClick={async () => {
        await sendAgoraActionEvent("Session detail", router, tokenData);
        dispatch(setActiveSidePanel((!showSidePanel || showSidePanel === AGORA_SIDE_PANEL?.CHAT) ? 'DETAILS' : null));
        setShowSidePanel((!showSidePanel || showSidePanel === AGORA_SIDE_PANEL?.CHAT) ? 'DETAILS' : null);
      }}
      IconButtonSize={44}
    />
    </Box>
  );

  const primaryRow = localUser?.role === AGORA_USER_ROLE?.MOD
    ? [videoButton, micButton, recordButton]
    : [chatButton, detailsButton, raiseHandButton];

  const secondaryRow = localUser?.role === AGORA_USER_ROLE?.MOD
    ? [chatButton, peopleButton, <LayoutControlButton key="layout-control" isMobile={isMobile} IconButtonSize={44} />, detailsButton]
    : [videoButton, micButton, <LayoutControlButton key="layout-control" isMobile={isMobile} IconButtonSize={44} />];
  return (
    <Box border={'solid 1px #FFF'}>
      <div className="relative w-full flex flex-col items-center">
        {isOpen && <div className="fixed inset-0 bg-black bg-opacity-50 z-40" onClick={toggleDrawer}></div>}
        {showPopup?.visible && (
          <InfoAlert
            title={showPopup?.title || ''}
            icon={showPopup?.icon || ''}
            desc={<>
              <Typography
                variant="body2"
              //color={'#FFFFFF'}
              //sx={{ fontWeight: 500 }}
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
          />
        )}
        <animated.div
          {...bind()}
          className="fixed bottom-0 left-0 w-full pt-3 z-50 rounded-t-lg touch-none"
          style={{
            top: 'auto',
            bottom: 0,
            left: 0,
            right: 0,
            backgroundColor: "#1D1D1D",
            transition: "transform 0.3s ease-out",
            position: 'fixed',
            width: '100%',
            zIndex: 50,
          }}
        >
          {/* <div className="w-12 h-1.5 bg-[`${isOpen`#858890] rounded-full mx-auto mb-2" /> */}
          <Box
            backgroundColor={isOpen ? "#858890" : "#D9D9D9"}
            className="w-12 h-1 rounded-full mx-auto mb-2"
          >

          </Box>

          <Box
            display={'flex'}
            justifyContent={'space-around'}
            alignItems={'center'}
            px={2}
            my={2}
          >
            {/* <ControlButton
              //title={localUser?.videoEnabled ? "Video Off" : "Video On"}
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
              badgeVisible={!videoPermission}
              badgeContent={!videoPermission ? '!' : null}
              badgeBgColor='#FBAE00'
              IconButtonSize={44}
            /> */}



            {/* {localUser && localUser.role !== AGORA_USER_ROLE?.MOD && presenterAccess && (<ControlButton
                                        //title={localUser?.raisedHand  ? "Lower Hand" : "Raise Hand" }
                                        icon={localUser?.raisedHand ? <Icon icon={"custom:lowerhand"} width={28} /> : <Icon icon={"custom:raisehand"} width={26} /> }
                                        onClick={toggleRaiseHand}
                                        isActive={localUser?.raisedHand}
                                        IconButtonSize={44}
                                    />
                )} */}
            {/*                 
                {localUser?.role === AGORA_USER_ROLE?.MOD && <ControlButton
                  // title={recordingStatus !== "" ? "Stop Recording" : "Record"}
                  icon={<RadioButtonCheckedOutlinedIcon sx={{ color: "#FFF" }} />}
                  onClick={handleRecordClick}
                  isActive={recordingStatus !== ""}
                  IconButtonSize={44}
                />} */}
            {primaryRow.map((btn, idx) => <React.Fragment key={`primary-${idx}`}>{btn}</React.Fragment>)}
            {/* {primaryRow.map((btn, idx) => <React.Fragment key={`secondary-${idx}`}>{btn}</React.Fragment>)} */}
            <ShowMoreIcon onClick={toggleDrawer} isOpenMoreIcon={isOpen} />
            <Tooltip title="End call">
              <Box display="flex" flexDirection="column" gap={'4px'} alignItems="center">
                <IconButton
                  onClick={() => setShowLeaveConfirm(true)}
                  size="large"
                  color="white"
                  sx={{
                    backgroundColor: true ? "#C33232" : "#242529",
                    '&:hover': { backgroundColor: true ? "#C33232" : "#46474a" },
                    width: 44,
                    height: 44,
                  }}
                >
                  <CallEndIcon />

                </IconButton>
                {/* <Typography variant="caption" color={'grey.600'}>Leave</Typography> */}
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
                  console.log('[Leave Call Submit Mobile] is_guest check:', { isLoggedOut, tokenDataIsGuest: tokenData?.is_guest });
                  
                  // Only redirect to sign-up if user is logged out (guest)
                  // Logged-in users will proceed with normal leave meeting action
                  // await sendAgoraActionEvent("End Call", router, tokenData);
                  // For logged-in users, proceed with leaving meeting
                  setShowLeaveConfirm(false);
                  leaveMeeting();
                }}
              />
            )}

          </Box>

          <div className="w-full flex justify-evenly">
            <div style={{
              justifyContent: 'space-between',
              display: 'flex',
              width: '30%',
            }}> </div>
            <div id="end-call-btn">  </div>

          </div>
          {/* {isOpen && <Box sx={{width: '100%', height: '0.1rem', backgroundColor: '#935073'}}></Box>} */}
          <animated.div
            style={{
              opacity: isOpen ? 1 : 0,
              transform: isOpen ? "translateY(0)" : "translateY(20px)",
              transition: "opacity 0.3s ease-out, transform 0.3s ease-out",
            }}
          >
            {isOpen && (
              <Box
                display={'flex'}
                justifyContent={'space-around'}
                //gap={'8%'}
                px={'16px'}
                mt={1}
                mb={2}
                width={secondaryRow?.length === 3 ?'62%' :'82%'}
              >
                {secondaryRow.map((btn, idx) =>  <React.Fragment key={`secondary-${idx}`}>{btn}</React.Fragment>)}
                
                {/* <ControlButton 
                  title={"Details"}
                  icon={<GroupsIcon sx={{ color: "#FFF" }} />} 
                  isActive={showPeoplePanel} 
                  onClick={() => {
                    dispatch(setActiveSidePanel((!showSidePanel || showSidePanel === AGORA_SIDE_PANEL?.CHAT )? 'DETAILS' : null));
                    setShowSidePanel((!showSidePanel || showSidePanel === AGORA_SIDE_PANEL?.CHAT )? 'DETAILS' : null)}
                  }
                  // badgeVisible={false}
                  // badgeContent={userList?.length < 100 ? userList?.length : '99+'} 
                  IconButtonSize={44}
                /> */}
                {/* <ControlButton 
                  title={AGORA_SIDE_PANEL?.CHAT}
                  icon={<ChatIcon  sx={{ color: "#FFF", width:'22px' }} />} 
                  isActive={false} 
                  badgeContent={0}
                  badgeVisible={unreadMsgCount?.count > 0}
                  showZero={unreadMsgCount?.count > 0}
                  onClick={() => {
                    dispatch(setActiveSidePanel((!showSidePanel || showSidePanel === AGORA_SIDE_PANEL?.PEOPLE )? AGORA_SIDE_PANEL?.CHAT : null));
                    setShowSidePanel((!showSidePanel || showSidePanel === AGORA_SIDE_PANEL?.PEOPLE )? AGORA_SIDE_PANEL?.CHAT : null)
                  }}
                  IconButtonSize={44}
                /> */}
                {/* <ControlButton 
                  title={AGORA_SIDE_PANEL?.PEOPLE}
                  icon={<GroupsIcon sx={{ color: "#FFF" }} />} 
                  isActive={showPeoplePanel} 
                  onClick={() => {
                    dispatch(setActiveSidePanel((!showSidePanel || showSidePanel === AGORA_SIDE_PANEL?.CHAT )? AGORA_SIDE_PANEL?.PEOPLE : null));
                    setShowSidePanel((!showSidePanel || showSidePanel === AGORA_SIDE_PANEL?.CHAT )? AGORA_SIDE_PANEL?.PEOPLE : null)}
                  }
                  badgeVisible={true}
                  badgeContent={userList?.length < 100 ? userList?.length : '99+'} 
                  IconButtonSize={44}
                /> */}
                {/* <LayoutControlButton isMobile={isMobile} IconButtonSize={44} /> */}



              </Box>
            )}
          </animated.div>

        </animated.div>

        {/* {isOpenPeople && (
                <ParticipantsViewSlider closeView={closeParticipantsView} isOpenPeople={isOpenPeople} />
            )}
            {isOpenChat && (
                <ChatsViewSlider closeView={closeChatsView} isOpenChat={isOpenChat} />
            )} */}
      </div>
    </Box>
  )
}

export default MobileCarouselDrawer;