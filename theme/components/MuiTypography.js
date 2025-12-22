const Typography = {
    MuiTypography: {
        styleOverrides: {
            body2: ({theme, ownerState: {fontFamily, sx}}) => ({
                ...(fontFamily === "Chillax" || sx?.fontFamily === "Chillax" && {
                    fontWeight: theme.typography.fontWeightMedium,
                    color: theme.palette.text.secondary
                })
            }),
            h3: ({theme, ownerState: {fontFamily, sx}}) => ({
                ...(fontFamily === "Chillax" || sx?.fontFamily === "Chillax" && {
                    fontWeight: theme.typography.fontWeightMedium,
                    color: theme.palette.text.primary
                })
            }),
            h5: ({theme, ownerState: {fontFamily, sx}}) => ({
                ...(fontFamily === "Chillax" || sx?.fontFamily === "Chillax" && {
                    fontWeight: theme.typography.fontWeightMedium,
                    color: theme.palette.text.secondary
                })
            }),

        },
    }
}

export default Typography