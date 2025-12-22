import React, { useEffect, useMemo, useCallback } from 'react';
import { Box } from "@mui/system";
import crossBtn from 'public/images/icons/crossBtn.svg'
import Image from "next/image";
import { Button, styled, Typography } from "@mui/material";
import BasicAccordion from "src/atoms/Accordion/Accordion";
import AvatarInfo from "src/atoms/Agora/Avatar/AvatarInfo";

import MicOffOutlinedIcon from '@mui/icons-material/MicOffOutlined';
import MicOn from '@mui/icons-material/Mic';
import VideocamOffOutlinedIcon from '@mui/icons-material/VideocamOffOutlined';
import VideocamOn from '@mui/icons-material/Videocam';
import { useDispatch, useSelector } from "react-redux";
import { AGORA_EVENTS, AGORA_USER_ROLE, MAX_PRESENTER_REQUESTS } from "src/consts";
import { handleRequestMedia } from "./UserTile";

import { updateUserList } from "src/redux/slices/agoraDiscussionSlice";
import { setActiveSidePanel } from 'src/redux/slices/agoraDiscussionSlice';
import MoreOptionsButton from "./MoreOptionsButton";
import LayoutControlButton from "./LayoutControlButton";
import CustomScrollbar from 'src/components/common/CustomScrollbar/CustomScrollbar';
import InfoOutlinedIcon from '@mui/icons-material/InfoOutlined';

const ParticipantsPanel = ({ setShowParticipantsPanel, isMobile = false, handleToggleVideo, handleToggleAudio,
     presenterAccess, tokenData, setShowPopup } = {}) => {
    const userList = useSelector((state) => state?.agoraDiscussion?.userList);
    const rtmClient = useSelector((state) => state?.agoraDiscussion?.rtmClient);
    const channel = useSelector((state) => state.agoraDiscussion.channel);
    const dispatch = useDispatch();
    const MaxPresenter = tokenData?.presenter_limit || MAX_PRESENTER_REQUESTS;

    // Memoize all derived data to prevent unnecessary recalculations
    const { hostList, audienceList, localUserData, streamingRequests, presenterList, hostAndPresenterList } = useMemo(() => {
        const hosts = userList?.filter((data) => data.role === AGORA_USER_ROLE?.MOD) || [];
        const audience = userList?.filter((data) => data?.role === AGORA_USER_ROLE?.AUDIENCE) || [];
        const localUser = userList?.find((data) => data?.isSelf);
        const requests = [];
        const presenters = [];

        userList?.forEach(user => {
            if (user?.raisedHand && user?.role === AGORA_USER_ROLE?.AUDIENCE) {
                requests.push(user);
            }
            if (user?.role === AGORA_USER_ROLE?.PRESENTER || user?.role === 'screenShare' || user?.role === undefined) {
                presenters.push(user);
            }
        });

        return {
            hostList: hosts,
            audienceList: audience,
            localUserData: localUser,
            streamingRequests: requests,
            presenterList: presenters,
            hostAndPresenterList: [...hosts, ...presenters]
        };
    }, [userList]);

    const handleClose = useCallback(() => {
        dispatch(setActiveSidePanel(null));
        setShowParticipantsPanel(false);
    }, [dispatch, setShowParticipantsPanel]);

    // useEffect(() => {
    //     dispatch(setActiveSidePanel(AGORA_SIDE_PANEL.PEOPLE));
    //     return () => {
    //         // dispatch(setActiveSidePanel(null));
    //     };
    // }, [dispatch]);

    const Header = () => {
        return (
            <Box>
                {isMobile &&
                    <div className="w-12 h-1.5 bg-white rounded-full mx-auto mb-2"
                        style={{ marginTop: '15px' }} />}
                <Box sx={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: isMobile ? '10px 1.5rem 30px' : '1.5rem',
                    borderBottom: '1px solid #935073'
                }}>
                    <Typography sx={{ fontWeight: 500, fontSize: '18px', color: '#FFFFFF' }}>People</Typography>
                    <Image src={crossBtn} alt='' width={20} height={20} onClick={handleClose} />
                </Box>
            </Box>
        )
    }

    // Action Button Component
    const ActionButton = ({ variant, text, fullWidth = false, minWidth, onClick, disabled }) => (
        <Button
            variant={variant}
            sx={{
                color: variant === "outlined" ? "#FFF" : "#FFF",
                borderColor: variant === "outlined" ? "#FFF" : "none",
                backgroundColor: variant === "contained" ? "#935073" : "transparent",
                borderRadius: "8px",
                padding: "2px 10px",
                minWidth: minWidth ? minWidth : 70,
                width: fullWidth ? "50%" : "auto",
                "&:hover": {
                    borderColor: variant === "outlined" ? "#FFF" : "none",
                    backgroundColor: variant === "contained" ? "#7a425e" : "transparent",
                },
                "&:disabled": {
                    backgroundColor: variant === "contained" ? "#858890" : "transparent",
                    color: variant === "contained" ? "#FFF" : "#858890",
                    borderColor: "#858890",
                },
            }}
            onClick={onClick}
            disabled={disabled}
        >
            <Typography variant="body2">{text}</Typography>
        </Button>
    );

    const handleMuteAllTracks = useCallback((type) => {
        const isAudio = type === 'audio';
        const muteEvent = isAudio ? AGORA_EVENTS.MUTE_AUDIO : AGORA_EVENTS.MUTE_VIDEO;
        const trackKey = isAudio ? 'audioTrack' : 'videoTrack';
        const enabledKey = isAudio ? 'audioEnabled' : 'videoEnabled';
        hostAndPresenterList.forEach(user => {
            if (user?.[trackKey]) {
                handleRequestMedia(muteEvent, rtmClient, user.uid);
            }
        });
        let hasChanged = false;
        const updatedUsers = userList.map(user => {
            const shouldUpdate =
                !user.isSelf &&
                (user.role === AGORA_USER_ROLE.MOD || user.role === AGORA_USER_ROLE.PRESENTER) &&
                (user[enabledKey] || user[trackKey]);

            if (shouldUpdate) {
                hasChanged = true;
                return {
                    ...user,
                    [enabledKey]: false,
                    [trackKey]: null,
                };
            }
            return user;
        });
        if (hasChanged) {
            dispatch(updateUserList(updatedUsers));
        }
    }, [hostAndPresenterList, rtmClient, userList, dispatch]);

    // Memoize HostList to prevent unnecessary re-renders
    const HostList = useMemo(() => {
        // host list to be added here 
        return <Box backgroundColor={'#1D1D1D'} m={'-16px'} p={2}>
            {hostAndPresenterList?.map((data, index) => {
            const isNotGuest = data?.uid < (process.env.NEXT_PUBLIC_AGORA_GUEST_UID_START || 2000000000);
                   const userRole = data.role === AGORA_USER_ROLE?.MOD ? 'Host' : 
                   data.role === AGORA_USER_ROLE?.PRESENTER ? 'Presenter' : data.role === 'screenShare' ? 'Presentation' : '';
                if(!data?.username) return ;
                return (
                <StyledBox key={`host_${data?.uid}` || index} display={'flex'} gap={'10px'} justifyContent={'space-between'} alignItems={'center'} mb={2}>
                    <AvatarInfo title={data?.username} desc={data?.isSelf ? 'Me' : userRole} typowidth={120} />
                    <Box display={'flex'} gap={3} alignItems={'center'} >
                        {data?.role !== 'screenShare' && isNotGuest && (
                            <Box height={36} width={36}>
                                <MoreOptionsButton isMobile={isMobile} user={data} presenterAccess={presenterAccess} isNotGuest={isNotGuest}/>
                            </Box>
                        )}

                        {(localUserData?.role === AGORA_USER_ROLE?.MOD || data?.isSelf) && data?.role !== 'screenShare' && (
                            <>
                                {data?.videoEnabled ? (
                                    <VideocamOn
                                        sx={{ width: 26, height: 26, color: '#935073', cursor: 'pointer' }}
                                        onClick={() => {
                                            data?.isSelf
                                                ? handleToggleVideo(data?.uid)
                                                : handleRequestMedia(AGORA_EVENTS.MUTE_VIDEO, rtmClient, data?.uid);
                                        }}
                                    />
                                ) : (
                                    <VideocamOffOutlinedIcon
                                        sx={{ width: 26, height: 26, color: '#FFF', cursor: 'pointer' }}
                                        onClick={() => {
                                            data?.isSelf
                                                ? handleToggleVideo(data?.uid)
                                                : handleRequestMedia(AGORA_EVENTS.REQUEST_VIDEO, rtmClient, data?.uid);
                                        }}
                                    />
                                )}

                                {data?.audioEnabled ? (
                                    <MicOn
                                        sx={{ width: 26, height: 26, color: '#935073', cursor: 'pointer' }}
                                        onClick={() => {
                                            data?.isSelf
                                                ? handleToggleAudio(data?.uid)
                                                : handleRequestMedia(AGORA_EVENTS.MUTE_AUDIO, rtmClient, data?.uid);
                                        }}
                                    />
                                ) : (
                                    <MicOffOutlinedIcon
                                        sx={{ width: 26, height: 26, color: '#FFF', cursor: 'pointer' }}
                                        onClick={() => {
                                            data?.isSelf
                                                ? handleToggleAudio(data?.uid)
                                                : handleRequestMedia(AGORA_EVENTS.REQUEST_AUDIO, rtmClient, data?.uid);
                                        }}
                                    />
                                )}
                            </>
                        )}
                    </Box>
                </StyledBox>)
            })}
            {localUserData?.role === AGORA_USER_ROLE?.MOD && <Box display={'flex'} gap={'10px'} mt={3}>
                <ActionButton
                    variant="outlined"
                    text="Turn off all cameras"
                    fullWidth
                    onClick={() => handleMuteAllTracks('video')}
                />
                <ActionButton
                    variant="outlined"
                    text="Mute Everyone"
                    fullWidth
                    onClick={() => handleMuteAllTracks('audio')}
                />
            </Box>}
        </Box>
    }, [hostAndPresenterList, isMobile, presenterAccess, localUserData?.role, handleToggleVideo, handleToggleAudio, rtmClient, handleMuteAllTracks])

    // Memoize AudienceList to prevent unnecessary re-renders
    const AudienceList = useMemo(() => {
        // host list to be added here 
        return <Box backgroundColor={'#1D1D1D'} m={'-16px'} p={2}>
            {audienceList.map((data, index) => {
                const isNotGuest = data?.uid < (process.env.NEXT_PUBLIC_AGORA_GUEST_UID_START || 2000000000);
                if(!data?.username) return ;
                return (
                <StyledBox
                    key={`aud_${data?.uid}` || index}
                    display={"flex"}
                    gap={"10px"}
                    justifyContent={"space-between"}
                    alignItems={"center"}
                    mb={2}
                >
                    {console.log('edertok-----', data)}
                    <AvatarInfo title={data?.username} desc={data?.isSelf ? 'Me' : "Audience"} typowidth={180}/>
                    {hostAndPresenterList?.length < MaxPresenter && isNotGuest && (
                        <MoreOptionsButton isMobile={isMobile} user={data} presenterAccess={presenterAccess} isNotGuest={isNotGuest}/>
                    )}
                </StyledBox>
            )})}
        </Box>
    }, [audienceList, hostAndPresenterList?.length, MaxPresenter, isMobile, presenterAccess])


    const handleApproveStreaming = useCallback(async (userId) => {
        try {
            await channel.sendMessage({
                text: JSON.stringify({
                    type: 'USER_ROLE_UPDATE',
                    uid: userId,
                    role: AGORA_USER_ROLE.PRESENTER,
                    raisedHand: true
                })
            });
        } catch (error) {
            console.error('Error approving streaming:', error);
        }
    }, [channel]);

    const handleDenyStreaming = useCallback(async (userId) => {
        await channel.sendMessage({
            text: JSON.stringify({
                type: 'USER_ROLE_UPDATE',
                uid: userId,
                role: AGORA_USER_ROLE.AUDIENCE,
                raisedHand: false,
                isPopUpShown: true
            })
        });
    }, [channel]);
    return (
        <Box>
            <Box>
                <CustomScrollbar maxHeight={'calc(100vh - 260px)'}>
                    {localUserData?.role === AGORA_USER_ROLE?.MOD && streamingRequests.length > 0 && (
                        <BasicAccordion
                            defaultExpanded={true}
                            bgColor={'#262626'}
                            baseBgColor={'#1D1D1D'}
                            color={'#FFF'}
                            title={
                                <Typography variant="h4" color={'#858890'} sx={{ textTransform: 'uppercase' }}>
                                    Streaming Requests ({streamingRequests?.length})
                                </Typography>
                            }
                            description={
                                <Box backgroundColor={'#1D1D1D'} m={'-16px'} p={2}>
                                    {hostAndPresenterList?.length >= MaxPresenter && (
                                        <Box backgroundColor={'#3D3D3D'} p='10px' borderRadius={'11px'} display={'flex'} 
                                        gap={'4px'} alignItems={'center'} mb={'4px'}>
                                            <InfoOutlinedIcon sx={{
                                                width:'20px',
                                                color:'#fff'
                                            }}/>
                                            <Typography variant="body2" color={'#858890'} fontSize={'12px'} sx={{color:'#FFFFFF'}}>
                                                You’ve reached the max limit of {MaxPresenter} presenters
                                            </Typography>
                                        </Box>
                                    )}
                                    {streamingRequests.map((request, index) => (
                                        <Box key={`str_req_${index}`} backgroundColor={'#1D1D1D'}  py={1}>
                                            <Box display={'flex'} gap={'10px'} justifyContent={'space-between'} alignItems={'center'}>
                                                <AvatarInfo
                                                    // userImg={request?.avatar}
                                                    title={request?.username}
                                                    typowidth={85}
                                                />
                                                <Box display={'flex'} gap={'10px'}>
                                                    <ActionButton
                                                        variant="outlined"
                                                        onClick={() => {
                                                            handleDenyStreaming(request.uid);
                                                            setShowPopup(null);
                                                        }}
                                                        text="Deny"
                                                    >

                                                    </ActionButton>
                                                    <ActionButton
                                                        variant="contained"
                                                        onClick={() => {
                                                            setShowPopup(null);
                                                            handleApproveStreaming(request.uid)}
                                                        }
                                                        text="Accept"
                                                        minWidth={100}
                                                        disabled={hostAndPresenterList?.length >= MaxPresenter}
                                                    >

                                                    </ActionButton>
                                                </Box>
                                            </Box>
                                        </Box>
                                    ))
                                    }
                                </Box>
                            }
                        />
                    )}

                    {(hostList?.length > 0 || presenterList?.length > 0) && <BasicAccordion
                        defaultExpanded={true}
                        bgColor={'#262626'}
                        baseBgColor={'#1D1D1D'}
                        color={'#FFF'}
                        title={<Typography variant="h4" color={'#858890'} sx={{ textTransform: 'uppercase' }}>{`Host (${hostAndPresenterList?.filter(u => u?.username)?.length})`}</Typography>}
                        description={HostList}
                    />}

                    {audienceList?.length > 0 && <BasicAccordion
                        defaultExpanded={true}
                        bgColor={'#262626'}
                        baseBgColor={'#1D1D1D'}
                        color={'#FFF'}
                        title={<Typography variant="h4" color={'#858890'} sx={{ textTransform: 'uppercase' }}>{`AUDIENCE (${audienceList?.filter(u => u?.username)?.length})`}</Typography>}
                        description={AudienceList}
                    />}
                </CustomScrollbar>
            </Box>
        </Box>
    )

}

// Memoize the entire component to prevent unnecessary re-renders when parent updates
export default React.memo(ParticipantsPanel);

const StyledBox = styled(Box)`
  .more-options {
    opacity: 0;
  }

  &:hover .more-options {
    opacity: 1;
  }
`;