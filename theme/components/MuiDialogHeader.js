const MuiDialogTitle = {
    MuiDialogTitle: {
        defaultProps: {
            variant: "subtitle2",
        },
        styleOverrides: {
            root: ({theme}) => ({
                padding: theme.spacing(2.5),
                height: theme.spacing(5 + 2.5 + 2.5),
                display: "flex",
                alignItems: "center",
                backgroundColor: theme.palette.grey[100],
                borderTopLeftRadius: 40,
                borderTopRightRadius: 40,

            }),
        }
    }
}

export default MuiDialogTitle