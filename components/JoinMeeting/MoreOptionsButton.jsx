import React, { useState, useMemo, useRef, useCallback, useEffect } from "react";

import { Box, Typography } from "@mui/material";


import Menu from "@mui/material/Menu";
import MenuItem from "@mui/material/MenuItem";
import { AGORA_LAYOUT, AGORA_USER_ROLE } from "src/consts";
import { useDispatch, useSelector } from "react-redux";
import { handleRequestMedia } from "./UserTile";

import Image from "next/image";
const pinIcon = '/images/icons/Agora/pinIcon.svg';
const micOn = '/images/icons/Agora/micOn.svg';
const micOff = '/images/icons/Agora/micOff.svg';
const camOn = '/images/icons/Agora/camOn.svg';
const camOff = '/images/icons/Agora/camOff.svg';
const addAsPresenter = '/images/icons/Agora/addAsPresenter.svg';
const removePresenter = '/images/icons/Agora/removePresenter.svg';
const removeUser = '/images/icons/removeUser.svg';
import { AGORA_EVENTS } from "src/consts";
import { updateUserList, setLayout, setLargeTile } from "src/redux/slices/agoraDiscussionSlice";
import RBForm from "src/atoms/Agora/Modal/RBForm";
import InfoCModal from "src/atoms/Agora/Modal/InfoCModal";


const MoreOptions = React.memo(({ anchorEl, isMenuOpen, handleMenuClose, user, visibleOptions }) => {
    return (
        <Menu
            anchorEl={anchorEl}
            open={isMenuOpen}
            onClose={(event, reason) => {
                // Only close on backdrop click or escape key, not on other reasons
                if (reason === 'backdropClick' || reason === 'escapeKeyDown') {
                    handleMenuClose();
                }
            }}
            disablePortal={false}
            disableScrollLock={true}
            anchorOrigin={{
                vertical: "top",
                horizontal: "left",
            }}
            transformOrigin={{
                vertical: "bottom",
                horizontal: "left",
            }}
            sx={{
                "& .MuiPaper-root": {
                    backgroundColor: "#333",
                    color: "#858890",
                    overflow: "visible",
                    borderRadius: "8px",
                    minWidth: "130px",
                },
            }}
            disableAutoFocusItem
            disableRestoreFocus
            keepMounted={true}
        >
            {visibleOptions.map((option, index) => [
                <MenuItem
                    key={`menu-item-${index}`}
                    sx={{
                        display: 'flex',
                        borderRadius: "8px",
                        justifyContent: "flex-start",
                        paddingLeft: "4px",
                        textAlign: "left",
                        gap: "4px",
                        backgroundColor: "transparent",
                        color: "inherit",
                        "&:hover": {
                            backgroundColor: "#3E3E3E",
                            color: "#FFF",
                        },
                        width: '100%',
                        height: '50px'
                    }}
                    onClick={(e) => {
                        e.stopPropagation();
                        option?.onClick && option?.onClick();
                        handleMenuClose();
                    }}
                >
                    <Box
                        sx={{ width: '100%' }}
                    >
                        <Box
                            style={{
                                display: 'flex',
                                alignItems: 'center',
                                padding: '13px 12px',
                                color: '#FFFFFF',
                                fontSize: '14px',
                                cursor: 'pointer',
                                backgroundColor: 'transparent',
                            }}
                        >
                            <Image
                                src={option.icon}
                                alt=""
                                width={20}
                                height={20}
                                style={{ marginRight: '12px' }}
                            />
                            <Typography variant="subtitle2">{option.content}</Typography>
                        </Box>
                    </Box>
                </MenuItem>,

                index !== visibleOptions?.length - 1 && (
                    <Box
                        key={`divider-${index}`}
                        style={{
                            height: '1px',
                            backgroundColor: '#935073',
                            width: '100%',
                        }}
                    />
                )
            ])}

        </Menu>
    )
}, (prevProps, nextProps) => {
    // Only re-render if these specific props change
    return (
        prevProps.anchorEl === nextProps.anchorEl &&
        prevProps.isMenuOpen === nextProps.isMenuOpen &&
        prevProps.handleMenuClose === nextProps.handleMenuClose &&
        prevProps.visibleOptions.length === nextProps.visibleOptions.length
    );
});

MoreOptions.displayName = 'MoreOptions';

function MoreOptionsButton({ isMobile, user, presenterAccess, isNotGuest }) {
    const buttonRef = useRef(null);
    const [anchorEl, setAnchorEl] = useState(null);
    const anchorElRef = useRef(null); // Store anchor persistently

    const userList = useSelector((state) => state?.agoraDiscussion?.userList);
    const localUserData = useMemo(() => userList?.filter((data) => data?.isSelf)?.[0], [userList]);
    const isSelfUserHost = useMemo(() => localUserData?.role === AGORA_USER_ROLE?.MOD, [localUserData?.role]);
    const rtmClient = useSelector((state) => state?.agoraDiscussion?.rtmClient);
    const layoutSelected = useSelector((state) => state?.agoraDiscussion?.layoutSelected);
    const channel = useSelector((state) => state.agoraDiscussion.channel);
    const [showRemovePopup, setShowRemovePopup] = useState(false);
    const [selectedOption, setSelectedOption] = useState('remove_block');
    const dispatch = useDispatch();
    
    // Persist anchorEl in ref to prevent it from being lost during re-renders
    useEffect(() => {
        if (anchorEl) {
            anchorElRef.current = anchorEl;
        } else {
            anchorElRef.current = null;
        }
    }, [anchorEl]);
    
    const handleLayoutClick = useCallback((event) => {
        event.stopPropagation();
        setAnchorEl(event.currentTarget);
    }, []);

    const handleMenuClose = useCallback(() => {
        setAnchorEl(null);
    }, []);

    const removePinnedUserFromTop = useCallback(() => {
        const newArr = [...userList];
        if (newArr[1]?.hasOwnProperty('pinToTop')) {
            const { pinToTop, ...rest } = newArr[1];
            newArr[1] = rest;
        }
        return newArr;
    }, [userList]);

    const pinUserToTop = useCallback(() => {
        const index = userList.indexOf(user);
        if (index === -1) return userList;
        const cleanedList = removePinnedUserFromTop();
        const [item] = cleanedList.splice(index, 1);
        cleanedList.splice(1, 0, { ...item, pinToTop: true });
        return cleanedList;
    }, [userList, user, removePinnedUserFromTop]);

    const viewInLarge = useCallback(() => {
        if (layoutSelected === AGORA_LAYOUT?.GRID) {
            dispatch(setLayout(AGORA_LAYOUT?.SIDEBAR));
        }

        const cleanedList = removePinnedUserFromTop();
        const item = userList.find(u => u.uid === user.uid);
        if (!item) return userList;

        const rest = cleanedList.filter(u => u.uid !== user.uid);
        const updatedList = [item, ...rest];

        dispatch(setLargeTile({ user: user, isManual: true }))
        return updatedList;
    }, [layoutSelected, removePinnedUserFromTop, userList, user, dispatch]);

    const handleRoleUpdate = useCallback(async (newRole, uid, isRaised) => { 
        try {
            await channel.sendMessage({
                text: JSON.stringify({
                    type: 'USER_ROLE_UPDATE',
                    uid: uid,
                    role: newRole,
                    raisedHand: isRaised,
                    isPopUpShown: false
                })
            });
        } catch (error) {
            console.error('Error sending role update:', error);
        }
    }, [channel]);

    const stopScreenShareAsPresenter = useCallback(async (uid) => {
        try {
            await channel.sendMessage({
                text: JSON.stringify({
                    type: 'USER_ROLE_UPDATE_STOP_SCREEN',
                    uid: uid,
                })
            });
        } catch (error) {
            console.error('Error sending role update:', error);
        }
    }, [channel]);

    const handleRemoveFromRoom = useCallback(async (uid, userName, userBlock) => {
        try {
            await channel.sendMessage({
                text: JSON.stringify({
                    type: AGORA_EVENTS?.REMOVE_FROM_ROOM,
                    uid,
                    userName,
                    userBlock,
                    forcedUserExit: true
                })
            });
        } catch (error) {
            console.error('Error sending role update:', error);
        }
    }, [channel]);

     const handleRemoveSubmit = useCallback(async () => {
        if (selectedOption == 'remove_block') {
            await handleRemoveFromRoom(user?.uid, user?.username, true);
        } else {
            await handleRemoveFromRoom(user?.uid, user?.username, false);
        }
        if (user?.screenSharingEnabled) {
            await stopScreenShareAsPresenter(user?.uid);
        }
        setShowRemovePopup(false);
    }, [selectedOption, handleRemoveFromRoom, user?.uid, user?.username, user?.screenSharingEnabled, stopScreenShareAsPresenter]);

    const moreOptionsData = useMemo(() => [
        {
            icon: pinIcon,
            content: 'View in large',
            isVisible: user.role !== AGORA_USER_ROLE?.AUDIENCE,
            onClick: () => {
                if (layoutSelected === AGORA_LAYOUT?.GRID) {
                    dispatch(setLayout(AGORA_LAYOUT?.SIDEBAR));
                }
                dispatch(setLargeTile({ user: user, isManual: true }))
            }
        },
        {
            icon: pinIcon,
            content: 'Pin to top',
            isVisible: false,
            // isVisible: layoutSelected === AGORA_LAYOUT?.SIDEBAR && user.role !== AGORA_USER_ROLE?.AUDIENCE && !user?.pinToTop,
            onClick: () => dispatch(updateUserList(pinUserToTop()))
        },
        {
            icon: pinIcon,
            content: 'Remove from top',
            isVisible: false,
            // isVisible: layoutSelected === AGORA_LAYOUT?.SIDEBAR && user.role !== AGORA_USER_ROLE?.AUDIENCE && user?.pinToTop,
            onClick: () => dispatch(updateUserList(removePinnedUserFromTop()))
        },
        {
            icon: user?.audioEnabled && user?.audioTrack ? micOff : micOn,
            content: user?.audioEnabled && user?.audioTrack ? 'Mute Audio' : 'Request Audio',
            isVisible: (isSelfUserHost && !user?.isSelf && user.role !== AGORA_USER_ROLE?.AUDIENCE && user?.role !== 'screenShare'),
            onClick: () => handleRequestMedia(user?.audioEnabled && user?.audioTrack ? AGORA_EVENTS.MUTE_AUDIO : AGORA_EVENTS.REQUEST_AUDIO, rtmClient, user?.uid)
        },
        {
            icon: user?.videoEnabled && user?.videoTrack ? camOff : camOn,
            content: user?.videoEnabled && user?.videoTrack ? 'Mute Video' : 'Request Video',
            isVisible: (isSelfUserHost && !user?.isSelf && user.role !== AGORA_USER_ROLE?.AUDIENCE && user?.role !== 'screenShare'),
            onClick: () => handleRequestMedia(user?.videoEnabled && user?.videoTrack ? AGORA_EVENTS.MUTE_VIDEO : AGORA_EVENTS.REQUEST_VIDEO, rtmClient, user?.uid)
        },
        {
            icon: removePresenter,
            content: 'Remove as Presenter',
            isVisible: (isSelfUserHost && !user?.isSelf && user.role !== AGORA_USER_ROLE?.AUDIENCE  && presenterAccess && user?.role !== 'screenShare' && user.role !== 'mod'),
            onClick: async () => {
                await handleRoleUpdate(AGORA_USER_ROLE?.AUDIENCE,user?.uid,false);
                if(user?.screenSharingEnabled){
                    await stopScreenShareAsPresenter(user?.uid)
                }
            }
        },
        {
            icon: addAsPresenter,
            content: 'Add as Presenter',
            isVisible: (isNotGuest && isSelfUserHost && !user?.isSelf && user.role === AGORA_USER_ROLE?.AUDIENCE && presenterAccess && user?.role !== 'screenShare'),
            onClick: async () => {
                await handleRoleUpdate(AGORA_USER_ROLE?.PRESENTER, user?.uid,true);
            }
        },
        {
            icon: removeUser,
            content: 'Block & Remove',
            isVisible: (isSelfUserHost && !user?.isSelf && user?.role !== 'screenShare'),


            onClick: () => setShowRemovePopup(true)
            // handleRemoveFromRoom(user?.uid)
            // if(user?.screenSharingEnabled){
            //     await stopScreenShareAsPresenter(user?.uid)
            // }

        },
    ], [
        user?.role, 
        user?.audioEnabled, 
        Boolean(user?.audioTrack), 
        user?.videoEnabled, 
        Boolean(user?.videoTrack), 
        user?.isSelf, 
        user?.uid, 
        user?.screenSharingEnabled,
        user?.pinToTop,
        isSelfUserHost, 
        presenterAccess, 
        layoutSelected, 
        dispatch,
        handleRoleUpdate,
        stopScreenShareAsPresenter,
        rtmClient,
        pinUserToTop,
        removePinnedUserFromTop
    ]);

    const visibleOptions = useMemo(() => 
        moreOptionsData.filter((opt) => opt.isVisible),
        [moreOptionsData]
    );

    if (visibleOptions?.length < 1) return;

    return (
        <Box 
            className="more-options"
            sx={{
                opacity: Boolean(anchorEl) ? '1 !important' : undefined,
            }}
        >
            <Box
                ref={buttonRef}
                height={[24, 36]}
                width={[24, 36]}
                fontSize={['18px', '26px']}
                sx={{
                    backgroundColor: '#333333',
                    color: '#D9D9D9',
                    fontWeight: 'bold',
                    fontStyle: 'normal',
                    textAlign: 'center',
                    borderRadius: '50%',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    cursor: 'pointer',
                }}
                onClick={handleLayoutClick}
            >
                {"⋮"}
            </Box>
            <MoreOptions
                anchorEl={anchorElRef.current || anchorEl}
                isMenuOpen={Boolean(anchorEl)}
                handleMenuClose={handleMenuClose}
                isMobile={isMobile}
                user={user}
                visibleOptions={visibleOptions}
            />
              {showRemovePopup && (
                <InfoCModal
                    open={showRemovePopup}
                    onClose={() => setShowRemovePopup(false)}
                    onSubmit={handleRemoveSubmit}
                    title={`Remove ${user?.username} from the session?`}
                    desc={<RBForm onChange={setSelectedOption} />}
                    primaryButtonText="Confirm"
                    secondaryButtonText="Cancel"
                />
            )}

        </Box>

    )
}

// Memoize the component to prevent re-renders when other users' states change
const areEqual = (prevProps, nextProps) => {
    return (
        prevProps.user?.uid === nextProps.user?.uid &&
        prevProps.user?.role === nextProps.user?.role &&
        prevProps.user?.audioEnabled === nextProps.user?.audioEnabled &&
        Boolean(prevProps.user?.audioTrack) === Boolean(nextProps.user?.audioTrack) &&
        prevProps.user?.videoEnabled === nextProps.user?.videoEnabled &&
        Boolean(prevProps.user?.videoTrack) === Boolean(nextProps.user?.videoTrack) &&
        prevProps.user?.screenSharingEnabled === nextProps.user?.screenSharingEnabled &&
        prevProps.user?.isSelf === nextProps.user?.isSelf &&
        prevProps.presenterAccess === nextProps.presenterAccess &&
        prevProps.isMobile === nextProps.isMobile
    );
};

export default React.memo(MoreOptionsButton, areEqual);
