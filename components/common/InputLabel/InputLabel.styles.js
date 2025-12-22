import styled from "@mui/system/styled";
import {InputLabel} from "@mui/material";

const StyledInputLabel = styled(InputLabel)(({ theme }) => ({
  "& .MuiInputLabel-asterisk": {
    color: "red",
  },

  marginBottom: theme.spacing(2),
}));

export default StyledInputLabel;

