import {createTheme as createMuiTheme, responsiveFontSizes,} from "@mui/material/styles";

//custom styles
import overrides from "./overrides";
import customPallete from "./palleteConfig";
import customTypography from "./typographyConfig";

const theme = createMuiTheme({
  components: overrides(),
  typography: customTypography,
  palette: customPallete,
});

export default responsiveFontSizes(theme);
