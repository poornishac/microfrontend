import React, {useState, useEffect} from 'react';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Typography from '@mui/material/Typography';
import Modal from '@mui/material/Modal';

const style = {
  position: 'absolute',
  top: '50%',
  left: '50%',
  transform: 'translate(-50%, -50%)',
  width: 'calc(100% - 20px)',
  maxWidth: '450px',
  bgcolor: '#1D1D1D',
  color: '#FFFFFF',
  borderRadius: '20px',
  border: '1px solid #935073',
  boxShadow: 24,
  p: 4,
  
};

export default function InfoModal(props) {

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
          <Typography id="modal-modal-title" variant="h2" fontWeight={400} sx={{
            ...overridesCss?.title
          }}>
            {title}
          </Typography>
          <Typography id="modal-modal-description" variant='body1' fontSize={['12px', '14px']} color={'grey.600'} sx={{ mt:[2, 4], mb: [3, 4] }}>
            {desc}
          </Typography>
            <Box mt={1} display={'flex'} flexDirection={['column-reverse', 'row']}  gap={'22px'} justifyContent={'center'}>

              {secondaryButtonText && <Button
                variant="outlined"
                sx={{
                  color: '#FFF',
                  borderColor: '#FFF',
                  borderRadius: '8px',
                  //padding: '2px 10px',
                  height: ['48px','68px'],
                  minWidth: '180px',
                  fontSize: ['16px','22px'],
                  '&:hover': { borderColor: '#FFF' },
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
                  backgroundColor: '#C33232',
                  height: ['48px','68px'],
                  minWidth: '180px',
                  borderRadius: '8px',
                  '&:hover': { backgroundColor: '#C33232' },
                  fontSize: ['16px','22px'],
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