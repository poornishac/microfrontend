import React from 'react';
import { Badge, Box, IconButton, Tooltip, Typography, CircularProgress } from "@mui/material";


export default function ControlButton({ title, icon, onClick, isActive, IconButtonSize, disabled, badgeVisible, badgeContent, activeColor = "#935073", inactiveColor = "#242529", showZero = false, badgeBgColor='#fff', loading = false }) {
    const isNumeric = typeof badgeContent === 'number';
    const showNumberBadge = isNumeric && badgeContent > 0;
    const showDotBadge = isNumeric && badgeContent === 0 && showZero;

    return (
        <Tooltip title={disabled ? "" : title} disableInteractive={true}>
            <Box display="flex" flexDirection="column" gap="4px" alignItems="center">
                <Badge
                    color="secondary"
                    variant={showNumberBadge ? "standard" : showDotBadge ? "dot" : "standard"}
                    // badgeContent={showNumberBadge ? badgeContent : null}
                    badgeContent={
                        badgeVisible && (
                            (typeof badgeContent === 'number' && badgeContent > 0) ||
                            typeof badgeContent === 'string'
                        )
                            ? badgeContent
                            : null
                    }
                    invisible={!badgeVisible}
                    anchorOrigin={{
                        vertical: 'top',
                        horizontal: 'right',
                    }}
                    sx={{
                        "& .MuiBadge-badge": {
                            backgroundColor: badgeBgColor,
                            color: "#000",
                            fontSize: "9px",
                            padding: "2px 4px",
                            fontWeight: 600,
                            top: 6,
                            right: 6,
                        },
                        "& .MuiBadge-dot": {
                            backgroundColor: "#f44336",
                            top: 6,
                            right: 6,
                            height: "10px",
                            minWidth: "10px",
                            borderRadius: '1rem'
                        },
                    }}
                >
                    <IconButton
                        onClick={onClick}
                        onMouseDown={(e) => { e.stopPropagation(); }}
                        onTouchStart={(e) => { e.stopPropagation(); }}
                        size="large"
                        disabled={disabled}
                        sx={{
                            backgroundColor: isActive ? activeColor : inactiveColor,
                            "&:hover": { backgroundColor: isActive ? activeColor : "#46474a" },
                            width: IconButtonSize,
                            height: IconButtonSize,
                            "&:disabled": {
                                backgroundColor: inactiveColor,
                                pointerEvents: "none",
                            },
                        }}
                    >
                        <Box sx={{opacity: disabled || loading ? 0.5 : 1,
                            filter: loading ? "blur(1px)" : "none",
                            transition: "opacity 0.2s, filter 0.2s",
                        }}
                        display="flex" alignItems="center" justifyContent="center" width="100%" height="100%">
                            {icon}
                        </Box>
                           {loading && <CircularProgress
                                size={34}
                                color="white"
                                sx={{
                                    position: "absolute",
                                    opacity: 1
                                }}
                            />}
                    </IconButton>
                </Badge>
                <Typography variant="caption" color={isActive ? "#FFF" : "grey.600"}>
                    {title}
                </Typography>

            </Box>
        </Tooltip>
    )
}
