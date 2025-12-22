// ** Overrides Imports
import MuiButton from "./components/MuiButton";
import MuiRadio from "./components/MuiRadio";
import MuiCheckbox from "./components/MuiCheckbox";
import MuiCard from "./components/MuiCard";
import MuiOutlinedInput from "./components/MuiOutlinedInput";
import MuiDialogActions from "./components/MuiDialogActions";
import MuiDialogContent from "./components/MuiDialogContent";
import MuiDialogTitle from "./components/MuiDialogHeader";
import MuiIconButton from "./components/MuiIconButton";
import MuiDivider from "./components/MuiDivider";
import MuiDrawer from "./components/MuiDrawer";
import MuiDialogContentText from "./components/MuiDialogContentText";
import MuiTypography from "./components/MuiTypography";

const overrides = () => {
  return Object.assign(
      MuiButton,
      MuiRadio,
      MuiCheckbox,
      MuiCard,
      MuiOutlinedInput,
      MuiDrawer,
      MuiDialogActions,
      MuiDialogContent,
      MuiDialogTitle,
      MuiDialogContentText,
      MuiIconButton,
      MuiDivider,
      MuiTypography
  );
};

export default overrides;
