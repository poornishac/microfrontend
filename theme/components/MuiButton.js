// ** Util Import

import {buttonClasses} from "@mui/material";

const Button = {
    MuiButton: {
        defaultProps: {
            disableElevation: true,
            disableRipple: true,
        },
        styleOverrides: {
            root: ({theme}) => ({
                textTransform: "none",
                // backgroundColor: theme.palette.accent.main,
            }),
            contained: ({theme}) => ({
                backgroundColor: theme.palette.accent.main,
                "&:hover": {
                    backgroundColor: theme.palette.accent.main
                }
            }),
            containedPrimary: ({theme}) => ({
                [`&.${buttonClasses.disabled}`]: {
                    backgroundColor: theme.palette.accent.light,
                }
            }),
            containedSecondary: ({theme}) => ({
                backgroundColor: theme.palette.accent.light,
                color: theme.palette.accent.main,
                [`&.${buttonClasses.disabled}`]: {
                    backgroundColor: theme.palette.accent.light,
                }
            }),
            text: ({theme}) => ({
                backgroundColor: theme.palette.common.white,
                "&:hover": {
                    backgroundColor: theme.palette.common.white
                }
            }),
            textSizeSmall: {
                height: "auto",
                paddingTop: "0px",
                paddingBottom: "0px",
                paddingLeft: "0px",
                paddingRight: "0px",
            },
            textSizeLarge: ({theme}) => ({
                height: "auto",
                paddingTop: "0px",
                paddingBottom: "0px",
                paddingLeft: "0px",
                paddingRight: "0px",
            }),
            textSizeMedium: ({theme}) => ({
                height: "auto",
                paddingTop: "0px",
                paddingBottom: "0px",
                paddingLeft: "0px",
                paddingRight: "0px",
            }),
            sizeLarge: ({theme}) => ({
                fontSize: "1rem",
                paddingLeft: `${theme.spacing(2)}`,
                paddingRight: `${theme.spacing(2)}`,
                height: theme.spacing(7.5),
                borderRadius: theme.spacing(2),
            }),
            sizeMedium: ({theme}) => ({
                paddingLeft: `${theme.spacing(2)}`,
                paddingRight: `${theme.spacing(2)}`,
                height: theme.spacing(5),
                borderRadius: theme.spacing(1.5),
            }),
            sizeSmall: ({theme}) => ({
                fontSize: "0.75rem",
                paddingLeft: `${theme.spacing(1.5)}`,
                paddingRight: `${theme.spacing(1.5)}`,
                height: theme.spacing(4),
                borderRadius: theme.spacing(1),
            })
        },
    }
}

export default Button
