const IconButton = {
    MuiIconButton: {
        styleOverrides: {
            sizeSmall: ({theme}) => ({
                fontSize: theme.spacing(2),
                height: theme.spacing(4),
                width: theme.spacing(4),
            })
        },
        variants: [
            {
                props: {variant: "filled"},
                style: ({theme}) => ({
                    backgroundColor: "#FFFFFF14",
                    borderRadius: theme.spacing(1.5),
                    "&:hover": {
                        backgroundColor: "#FFFFFF14",
                    }
                }),
            },
        ]
    }
}

export default IconButton