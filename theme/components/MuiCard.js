const Card = {
    MuiCard: {
        defaultProps: {
            elevation: 0
        },
        styleOverrides: {
            root: ({theme}) => ({
                borderRadius: theme.spacing(1.5),
            }),
        }
    }
}

export default Card