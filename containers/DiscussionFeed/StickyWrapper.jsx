import * as React from 'react';
import PropTypes from 'prop-types';
import AppBar from '@mui/material/AppBar';
import Toolbar from '@mui/material/Toolbar';
import useScrollTrigger from '@mui/material/useScrollTrigger';
import Box from '@mui/material/Box';
import Slide from '@mui/material/Slide';
import { useWindowSize } from '../../hooks/layoutHooks';

function HideOnScroll(props) {
  const { children, window } = props;
  // Note that you normally won't need to set the window ref as useScrollTrigger
  // will default to window.
  // This is only being set here because the demo is in an iframe.
  const trigger = useScrollTrigger({
    target: window ? window() : undefined,
  });

  return (
    <Slide appear={false} direction='down' in={!trigger}>
      {children}
    </Slide>
  );
}

HideOnScroll.propTypes = {
  children: PropTypes.element.isRequired,
  /**
   * Injected by the documentation to work in an iframe.
   * You won't need it on your project.
   */
  window: PropTypes.func,
};

export default function StickyWrapper({
  header,
  bgColor = 'bg-[#ffffff]',
  children,
  paddingbtm = true,
  ...props
}) {
  const [windowWidth, windowHeight] = useWindowSize();
  // Extract color from Tailwind class like 'bg-[#935073]'
  let backgroundColor = '#ffffff'; // default
  if (bgColor.includes('#935073')) {
    backgroundColor = '#935073';
  } else if (bgColor.includes('#')) {
    const match = bgColor.match(/#[0-9a-fA-F]{6}/);
    if (match) backgroundColor = match[0];
  }
  
  return (
    <Box overflow={['auto', 'auto', 'unset']}>
      {windowWidth < 760 ? (
        <HideOnScroll {...props}>
          <AppBar
            elevation={0}
            position={'fixed'}
            sx={{ backgroundColor: backgroundColor }}
          >
            <Toolbar className='px-[20px]'>{header}</Toolbar>
          </AppBar>
        </HideOnScroll>
      ) : (
        <AppBar
          elevation={0}
          position={'fixed'}
          sx={{ backgroundColor: backgroundColor }}
        >
          <Toolbar className='px-[20px]'>{header}</Toolbar>
        </AppBar>
      )}

      <Toolbar />
      <Box
        className={`${bgColor} px-0 `}
        sx={{ maxHeight: windowHeight - 56 }}
      >
        <Box className={(windowWidth < 760 && paddingbtm) && 'pb-[56px]'}>{children}</Box>
      </Box>
    </Box>
  );
}
