import React from "react";
import { Box, Typography } from "@mui/material";
import Image from "next/image";
const crossBtn = "/images/icons/crossBtn.svg";
import Icon from "src/icon";


const SidePanel = ({ title, isMobile = false, onClose, children, overridesCss, showOnlyContent }) => {
    return (
            <Box
                sx={{
                    backgroundColor: showOnlyContent ? '#F5F5F5' : "#1D1D1D",
                    height: "100%",
                    borderRadius: "10px",
                    border: "1px solid #935073",
                    display: "flex",
                    flexDirection: "column",
                    overflow: "hidden",
                }}
            >
                {/* Header */}
                {//!showOnlyContent && 
                <Box>
                    {isMobile && (
                        <div
                            className="w-12 h-1.5 bg-[#858890] rounded-full mx-auto mb-2"
                            style={{ marginTop: "15px" }}
                        />
                    )}
                    <Box
                        sx={{
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "space-between",
                            padding: isMobile ? "10px 1.5rem 30px" : "1.5rem",
                            borderBottom: "1px solid #935073",
                        }}
                    >
                        <Typography sx={{ fontWeight: 500, fontSize: "18px", color: showOnlyContent ? '#000' : "#FFFFFF" }}>
                            {title}
                        </Typography>
                        {/* <Image
                            src={crossBtn}
                            alt="Close"
                            width={20}
                            height={20}
                            onClick={onClose}
                            style={{ cursor: "pointer" }}
                        /> */}

                        <Icon icon={"custom:cross"} width={12}  onClick={onClose} color={showOnlyContent ? '#000' : "#FFFFFF"} style={{ cursor: "pointer" }}/>

                    </Box>
                </Box>
                }

                {/* Content */}
                <Box
                    sx={{
                        flex: 1,
                        overflowY: "auto",
                        padding: showOnlyContent ? "0rem" : "1rem",
                        backgroundColor: "#1D1D1D",
                        ...overridesCss?.children
                    }}
                >
                    {children}
                </Box>
            </Box>
    );
};

export default SidePanel;