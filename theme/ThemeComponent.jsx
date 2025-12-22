// ** MUI Imports
import CssBaseline from "@mui/material/CssBaseline";
// import GlobalStyles from "@mui/material/GlobalStyles";
import {ThemeProvider} from "@mui/material/styles";

import customTheme from "./themeCreator";

const ThemeComponent = (props) => {
  return (
    <ThemeProvider theme={customTheme}>
      <CssBaseline />
      {/* <GlobalStyles styles={() => GlobalStyling(theme)} /> */}
      {props.children}
    </ThemeProvider>
  );
};

export default ThemeComponent;
