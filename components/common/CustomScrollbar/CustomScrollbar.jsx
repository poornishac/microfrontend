import SimpleBar from "simplebar-react";
import "simplebar-react/dist/simplebar.min.css";

import React from "react";

function CustomScrollbar({ children, maxHeight = 300 }) {
  return <SimpleBar style={{ maxHeight: maxHeight }}>{children}</SimpleBar>;
}

export default CustomScrollbar;

