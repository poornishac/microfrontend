import StyledInputLabel from "./InputLabel.styles";

function InputLabel({ children, ...rest }) {
  return <StyledInputLabel {...rest}>{children}</StyledInputLabel>;
}
export default InputLabel;

