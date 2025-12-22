import { Alert, AlertTitle, Box, Typography, Button, IconButton  } from '@mui/material'
import React, { useEffect, useState } from 'react'
import CloseIcon from '@mui/icons-material/Close';
export default function InfoAlert(props) {
    const {
        icon,
        title,
        desc,
        primaryButtonText,
        secondaryButtonText,
        onSubmit,
        onClose,
        timeLimit = 5000,
        overridesCss = {},
        onClick
    } = props;
    const [isHovered, setIsHovered] = useState(false);

    useEffect(() => {
        if (timeLimit != null && typeof timeLimit === 'number' && timeLimit > 0) {
            const timer = setTimeout(() => {
                onClose && onClose(false);
            }, timeLimit);

            return () => clearTimeout(timer);
        }
        return () => {};
    }, [onClose, timeLimit]);
    //isHovered removed from dependencies, because we want to close the alert after the timeLimit

    const handleClose = () => {
        onClose && onClose(false);
    };

    const handleDeny = () => {
        onClose && onClose(true);
    };

    return (
        <Box sx={{ ...overridesCss?.container }}>
            <Alert icon={icon ? icon : false}
                variant='filled'
                sx={{
                    backgroundColor: '#333333', color: '#858890', bottom: 'auto', top: 100,
                    borderTop: '4px solid #935073', borderRadius: '8px', position: 'fixed', zIndex: 9999,
                    left: '50%', transform: 'translateX(-50%)', width: '90%', maxWidth: '482px'
                }}
                onMouseEnter={() => setIsHovered(true)}
                onMouseLeave={() => setIsHovered(false)}
                onClose={handleClose}
                action={
                    <IconButton
                        aria-label="close"
                        color="inherit"
                        size="small"
                        onClick={(e) => {
                            e.stopPropagation();
                            onClose();
                        }}
                        sx={{
                            color: '#FFFFFF',
                            '&:hover': {
                                backgroundColor: 'transparent',
                                color: '#FFFFFF',
                            }
                        }}
                    >
                        <CloseIcon fontSize="inherit" />
                    </IconButton>
                }>
                <Box  onClick={onClick} pt={'3px'}>
                    <AlertTitle color='#FFF'>{title}</AlertTitle>
                    <Typography variant='body2' color={'#858890'}>{desc}</Typography>
                    {primaryButtonText && secondaryButtonText && (
                        <Box sx={{ marginTop: '8px', display: 'flex', gap: '8px', }}>
                            <Button
                                variant="contained"
                                color="primary"
                                size='small'
                                sx={{
                                    backgroundColor: '#935073',
                                    borderRadius: '3px',
                                    padding: '2px 10px',
                                    height: '24px',
                                    '&:hover': { backgroundColor: '#7a425e' },
                                }}
                                onClick={() => onSubmit()}
                            >
                                {primaryButtonText}
                            </Button>
                            <Button
                                variant="outlined"
                                size='small'
                                sx={{
                                    color: '#FFF',
                                    borderColor: '#FFF',
                                    borderRadius: '3px',
                                    padding: '2px 10px',
                                    height: '24px',

                                    '&:hover': { borderColor: '#FFF' },
                                }}
                                onClick={handleDeny}
                            >
                                {secondaryButtonText}
                            </Button>
                        </Box>
                    )
                    }
                </Box>
            </Alert>
        </Box>
    )
}
