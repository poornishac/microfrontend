import React from "react";
import { Box, CircularProgress } from "@mui/material";

function VerifyOTPSpinner({ showSpinner, text = "" }) {
  if (!showSpinner) return null;

  return (
    <Box
      sx={{
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        backgroundColor: 'rgba(0, 0, 0, 0.7)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 9999,
        flexDirection: 'column',
        gap: 2
      }}
    >
      <CircularProgress sx={{ color: '#fff' }} />
      {text && (
        <Box sx={{ color: '#fff', fontSize: '16px' }}>
          {text}
        </Box>
      )}
    </Box>
  );
}

export default VerifyOTPSpinner;

