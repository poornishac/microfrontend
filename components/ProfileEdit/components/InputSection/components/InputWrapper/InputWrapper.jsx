//STYLES
import React, { useState } from "react";
import inputWrapperStyles from "./inputWrapper.module.scss";
import InputLabel from "../../../../../common/InputLabel/InputLabel";
import { Typography } from "@mui/material";
import { Box } from "@mui/system";

function InputWrapper({ label, isActive = false, children, dataQA="", required = false }) {
  const [isFocused, setIsFocused] = useState(false)

  return (
    <div
      className={inputWrapperStyles["input-wrapper-container"]}
    >
      {/* INPUT LABEL */}
      {/* TODO: TAKE THE FONT SIZE VALUE FROM THEME*/}
      {label &&
        <InputLabel required={required} sx={{ display: "flex" }} data-test-id={dataQA}>
          <Typography 
            sx={{ marginBottom: '5px' }}
            fontWeight="medium"
            variant="subtitle1"
            color={isFocused ? "primary" : "text.primary"}
          >
            {label}

          </Typography>
        </InputLabel>
      }
      {/* INPUT BODY */}
      <Box mt={1} onBlur={() => setIsFocused(false)} onFocus={() => setIsFocused(true)} data-test-id={label}>
        {children}
      </Box>
    </div>
  );
}
export default InputWrapper;

