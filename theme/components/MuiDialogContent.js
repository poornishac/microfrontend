const MuiDialogContent = {
    MuiDialogContent: {
        styleOverrides: {
            root: ({theme}) => ({
                paddingTop: `${theme.spacing(2.5)} !important`,
                paddingBottom: theme.spacing(2.5),
                paddingLeft: theme.spacing(2.5),
                paddingRight: theme.spacing(2.5),
            }),
        }
    }
}

export default MuiDialogContent