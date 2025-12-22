import React, { useEffect, useState } from "react";

import { Box, IconButton, Tooltip, Typography, styled, useMediaQuery, useTheme } from "@mui/material";


import Menu from "@mui/material/Menu";
import MenuItem from "@mui/material/MenuItem";

import WindowIcon from '@mui/icons-material/Window';
import Icon from "src/icon";
import { AGORA_LAYOUT, AGORA_USER_ROLE } from "src/consts";
import { useDispatch, useSelector } from "react-redux";
import { removeLargeTile, setLayout, setLargeTile } from "src/redux/slices/agoraDiscussionSlice";

const LayoutMenu = ({ anchorEl, isMenuOpen, handleMenuClose, handleGridClick, handleSidebarClick, isMobile, userList }) => {
    const layoutSelected = useSelector((state) => state?.agoraDiscussion?.layoutSelected);
    const hostUsersLength = userList?.filter((data) => ((data?.role === AGORA_USER_ROLE?.MOD) || (data?.role === AGORA_USER_ROLE?.PRESENTER)))?.length;

    useEffect(() => {
        if(hostUsersLength < 2) {
            handleGridClick();
        }

    },[hostUsersLength])
    
    return (
    <Menu
        anchorEl={anchorEl}
        open={isMenuOpen}
        onClose={handleMenuClose}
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
                backgroundColor: "#333", // Dark background color
                color: "#858890", // White text color
                overflow: "visible",
                marginTop: "-10px",
                borderRadius: "8px",
                padding: "0 5px",
                minWidth: "130px",
                
                "&::before": {
                    content: '""',
                    position: "absolute",
                    bottom: "-8px", // Adjust to position the arrow
                    left: "20px", // Adjust to align the arrow with the button
                    width: "0",
                    height: "0",
                    borderLeft: "8px solid transparent",
                    borderRight: "8px solid transparent",
                    borderTop: "8px solid #333", // Match the menu background color
                },
            },
        }}
    >
        <MenuItem
            onClick={handleGridClick}
            sx={{
                borderRadius: "8px",
                justifyContent: "flex-start",
                paddingLeft: "4px",
                textAlign: "left",
                gap: "4px",
                backgroundColor: layoutSelected === AGORA_LAYOUT?.GRID ? "#935073" : "transparent",
                color: layoutSelected === AGORA_LAYOUT?.GRID ? "#FFF" : "inherit",
                "&:hover": {
                    backgroundColor: "#3E3E3E",
                    color: "#FFF", // White text color on hover
                },
            }}
        >
            <WindowIcon sx={{ color: "#FFF" }} />
            <Typography variant="body2">Grid</Typography>
        </MenuItem>
        <MenuItem
            onClick={() => {
                if(hostUsersLength > 1) {
                    handleSidebarClick();
                }
            }}
            sx={{
                borderRadius: "8px",
                paddingLeft: "8px",
                gap: "4px",
                backgroundColor: layoutSelected === AGORA_LAYOUT?.SIDEBAR ? "#935073" : "transparent",
                color: layoutSelected === AGORA_LAYOUT?.SIDEBAR ? "#FFF" : "inherit",
                "&:hover": {
                    backgroundColor: hostUsersLength > 1 ? "#3E3E3E" : 'inherit',
                    color: hostUsersLength > 1 ? "#FFF" : 'inherit',
                },
            }}
        >
            <Icon icon={isMobile ? "custom:mobilesidebar" : "custom:sidebar" } width={isMobile ? 22 : 25} style={{marginRight: '2px'}} />
            <Typography variant="body2">Sidebar</Typography>
        </MenuItem>
    </Menu>
    )};

export default function LayoutControlButton({ isMobile, IconButtonSize }) {


// State for the Layout menu
const [isLayoutActive, setIsLayoutActive] = useState(false);
const [anchorEl, setAnchorEl] = useState(null);
const isMenuOpen = Boolean(anchorEl);
const dispatch = useDispatch();
const userList = useSelector((state) => state?.agoraDiscussion?.userList);

const handleLayoutClick = (event) => {
    setAnchorEl(event.currentTarget);
    setIsLayoutActive((prev) => !prev);
};

const handleMenuClose = () => {
    setAnchorEl(null);
    setIsLayoutActive((prev) => !prev);
};

const handleGridClick = () => {
    dispatch(setLayout(AGORA_LAYOUT?.GRID));
    dispatch(removeLargeTile());
    handleMenuClose();
};

const handleSidebarClick = () => {
    dispatch(setLayout(AGORA_LAYOUT?.SIDEBAR));
    
    // Set the first host/presenter as the default large tile when manually switching to sidebar
    const firstHost = userList?.find((user) => 
        (user?.role === AGORA_USER_ROLE?.MOD || user?.role === AGORA_USER_ROLE?.PRESENTER) &&
        user?.role !== 'screenShare'
    );
    
    if (firstHost) {
        dispatch(setLargeTile({ user: firstHost, isManual: true }));
    }
    
    handleMenuClose();
};

    return (
        <Box>
            <Tooltip title="Layout">
                <Box display="flex" flexDirection="column" gap={'4px'} alignItems="center">
                    <IconButton
                        onClick={handleLayoutClick}
                        size="large"
                        color="white"
                        sx={{
                            backgroundColor: isLayoutActive ? "#935073" : "#242529",
                            '&:hover': { backgroundColor: isLayoutActive ? "#935073" : "#46474a" },
                            width: IconButtonSize,
                            height: IconButtonSize,
                        }}

                    >
                        <WindowIcon sx={{ color: "#FFF" }} />

                    </IconButton>
                    <Typography variant="caption" color={'grey.600'}>Layout</Typography>
                </Box>
            </Tooltip>
            <LayoutMenu
                anchorEl={anchorEl}
                isMenuOpen={isMenuOpen}
                handleMenuClose={handleMenuClose}
                handleGridClick={handleGridClick}
                handleSidebarClick={handleSidebarClick}
                isMobile={isMobile}
                userList={userList}
            />
        </Box>
    )
}
