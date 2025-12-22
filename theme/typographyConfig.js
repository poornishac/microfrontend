const customTypography = {
  fontSize: 16,
  htmlFontSize: 16,
  fontFamily: ["poppins", "Roboto", "Helvetica", "Arial", "sans-serif"].join(
    ","
  ),
  h1: {
    fontSize: "2.25rem", //36px
    fontWeight: 500,
    lineHeight: 1.4,
  },
  h2: {
    fontSize: "1.25rem", //20px
    fontWeight: 500,
    lineHeight: 1,
  },
  h3: {
    fontSize: "1.125rem", //18px
    fontWeight: 400,
    lineHeight: 1.5,
  },
  h4: {
    fontSize: "1rem", //16px
    fontWeight: 500,
    lineHeight: 1.5,
  },
  h5: {
    fontSize: "1rem", //16px
    fontWeight: 400,
    lineHeight: 1.5,
  },
  h6: {
    fontSize: "0.875rem", //14px
    fontWeight: 300,
    lineHeight: 1,
    "@media (max-width: 320px)": {
      fontSize: "0.975rem", // Adjusted for 320px screen size
    },
  },
  h7: {
    fontSize: "0.75rem", //12px
    fontWeight: 500,
    lineHeight: 1,
  },
  button: {
    fontSize: "1rem", //14px
    fontWeight: 400,
    lineHeight: 1,
    textTransform: "none",
  },
  caption: {
    fontSize: "0.625rem", //10px
    fontWeight: 400,
    lineHeight: 1,
  },
  body1: {
    fontSize: "0.875rem", //14px
    fontWeight: 400,
    lineHeight: 1.4,
    "@media (max-width: 320px)": {
      fontSize: 15, // Adjusted for 320px screen size
    },
  },
  body2: {
    fontSize: "0.75rem", //12px
    fontWeight: 400,
    lineHeight: 1.5,
    "@media (max-width: 320px)": {
      fontSize: 13, // Adjusted for 320px screen size
    },
  },
  subtitle1: {
    fontSize: "0.875rem", //14px
    fontWeight: 600,
    lineHeight: 1,
    "@media (max-width: 320px)": {
      fontSize: 11, // Adjusted for 320px screen size
    },
  },
  subtitle2: {
    fontSize: "0.875rem", //14px
    fontWeight: 500,
    lineHeight: 1,
    "@media (max-width: 320px)": {
      fontSize: 9, // Adjusted for 320px screen size
    },
  },
  fontWeight: {
    light: 300,
    regular: 400,
    medium: 500,
    bold: 600,
  },
};

export default customTypography;
