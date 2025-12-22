import React, {useState, useEffect} from 'react';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Typography from '@mui/material/Typography';
import Modal from '@mui/material/Modal';
import IconButton from '@mui/material/IconButton';
import Icon from 'src/icon';


const style = {
  position: 'absolute',
  top: '50%',
  left: '50%',
  transform: 'translate(-50%, -50%)',
  width: 'calc(100% - 20px)',
  maxWidth: '370px',
  bgcolor: '#1D1D1D',
  color: '#FFFFFF',
  borderRadius: '20px',
  border: '1px solid #935073',
  boxShadow: 24,
  p: 3,
  
};

export default function InfoCModal(props) {

  const { icon, title, desc, primaryButtonText, secondaryButtonText, onSubmit, onClose, open: propsOpen, overridesCss } = props;

  const [open, setOpen] = useState(propsOpen ?? true);
  const handleOpen = () => setOpen(true);
  const handleClose = () => {
    setOpen(false);
    onClose?.();
  };

  useEffect(() => {
    if (propsOpen) {
      setOpen(true);
    }
  }, [propsOpen]);
  

  return (
    <div>
      {/* <Button onClick={handleOpen}>Open modal</Button> */}
      <Modal
        open={open}
        onClose={() => {
          handleClose();
        }}
        aria-labelledby="modal-modal-title"
        aria-describedby="modal-modal-description"
      >
        <Box sx={style}>
          <Box display={'flex'} justifyContent={'flex-end'}>
            <IconButton
              aria-label="close"
              onClick={handleClose}
              sx={(theme) => ({
                marginRight: '-15px',
                color: theme.palette.grey[500],
              })}
            >
            
            <Icon icon='custom:close-dark' style={{width: 24, height: 24, color: '#FFFFFF80'}} />
            </IconButton>
          </Box>
          <Typography id="modal-modal-title" variant="h3" fontWeight={400} sx={{
            ...overridesCss?.title
          }}>
            {title}
          </Typography>
          <Box>
            {desc}
          </Box>
          
            <Box mt={1} display={'flex'} flexDirection={['column-reverse', 'row']}  gap={'22px'} justifyContent={'center'}>

              {secondaryButtonText && <Button
                variant="outlined"
                sx={{
                  color: '#FFF',
                  borderColor: 'transparent',
                  borderRadius: '8px',
                  height: ['48px'],
                  minWidth: '136px',
                  fontSize: ['16px'],
                  '&:hover': { borderColor: 'transparent' },
                  ...overridesCss?.secondaryButtonText
                }}
                onClick={() => onClose()}
              >
                {secondaryButtonText}
              </Button>}
              {primaryButtonText && <Button
                variant="contained"
                color="primary"
                sx={{
                  backgroundColor: '#935073',
                  height: ['48px'],
                  minWidth: '136px',
                  borderRadius: '8px',
                  '&:hover': { backgroundColor: '#935073' },
                  fontSize: ['16px'],
                }}
                onClick={() => onSubmit()}
              >
                {primaryButtonText}
              </Button>}
            </Box>
        </Box>
      </Modal>
    </div>
  );
}