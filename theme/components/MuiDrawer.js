const Drawer = {
    MuiDrawer: {
        defaultProps: {
            PaperProps: {elevation: 0}
        },
        styleOverrides: {
            paper: {
                backgroundColor: "rgba(0,0,0,0)",
            }
        },
        variants: [
            {
                props: {variant: "blurred"},
                style: ({theme}) => ({
                    backdropFilter: "blur(10px)",
                }),
            },
        ]
    }
}

export default Drawer