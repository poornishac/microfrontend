import * as React from 'react';
import {styled} from '@mui/material/styles';
import ArrowForwardIosSharpIcon from '@mui/icons-material/ArrowForwardIosSharp';
import MuiAccordion from '@mui/material/Accordion';
import MuiAccordionSummary from '@mui/material/AccordionSummary';
import MuiAccordionDetails from '@mui/material/AccordionDetails';
import Typography from '@mui/material/Typography';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import { Box } from '@mui/material';

const Accordion = styled((props) => (
  <MuiAccordion disableGutters elevation={0} square {...props} />
))(({ theme, baseBgColor }) => ({
  border: `0px solid ${theme.palette.divider}`,
  marginBottom: 8,
  backgroundColor: `${baseBgColor}`,

  '&:not(:last-child)': {
    borderBottom: 0,
  },
  '&:before': {
    display: 'none',
  },
}));

const AccordionSummary = styled((props) => (
  <>
    <MuiAccordionSummary
      expandIcon={<ArrowForwardIosSharpIcon sx={{ fontSize: '0.9rem' }} />}
      {...props}
    />
  </>
))(({ theme, bgColor }) => ({
  backgroundColor: `${bgColor}`,
  borderRadius: 8,
  justifyContent: 'space-between',
  '& .MuiAccordionSummary-expandIconWrapper.Mui-expanded': {
    transform: 'rotate(180deg)',
  },
  '&.MuiAccordionSummary-content': {
    marginLeft: theme.spacing(1),
  },

  '&.MuiAccordionSummary-root.Mui-expanded': {
    borderRadius: '8px 8px 0 0',
  },
}));

const AccordionDetails = styled(MuiAccordionDetails)(({ theme, bgColor }) => ({
  padding: theme.spacing(2),
  backgroundColor: `${bgColor}`,
  borderRadius: '0 0 8px 8px',
  marginBottom: 8,
}));

export default function BasicAccordion(props) {
  const { title, description, bgColor, baseBgColor, color, variant = 'body1',  defaultExpanded, dataQA} = props;
  return (
    <Accordion defaultExpanded={defaultExpanded} baseBgColor={baseBgColor}>
      <AccordionSummary
        expandIcon={<ExpandMoreIcon sx={{color: `${color}`}}/>}
        aria-controls='panel1a-content'
        id='panel1a-header'
        bgColor={bgColor}
      >
        <Typography variant={variant} data-test-id={dataQA?.title}>{title}</Typography>
      </AccordionSummary>
      <AccordionDetails bgColor={bgColor}>
        <Box data-test-id={dataQA?.desc}>{description}</Box>
      </AccordionDetails>
    </Accordion>
  );
}

