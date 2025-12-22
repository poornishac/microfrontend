import React from 'react';
import { Box, Typography } from '@mui/material';
import DisabledByDefaultIcon from '@mui/icons-material/DisabledByDefault';
import { useDispatch, useSelector } from 'react-redux';
import { updateUserList } from 'src/redux/slices/agoraDiscussionSlice';
const ScreenShareOverlay = ({handleToggleScreenShare}) => {
    const userList = useSelector((state) => state.agoraDiscussion.userList);
    const localUser = userList.find(user => user.isSelf);
    const dispatch = useDispatch();
    const toggleScreenShare = () => {
        if (localUser?.uid) {
            handleToggleScreenShare(localUser.uid);
        }
    };

  return (
    <Box
      sx={{
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: 'rgba(0, 0, 0, 0.3)', // Semi-transparent overlay
        zIndex: 1,
        borderRadius: 'inherit', // Match parent's border radius if any
      }}
    >
      <Box
        display={'flex'}
        flexDirection={'column'}
        justifyContent={'center'}
        alignItems={'center'}
        gap={2}
      >
        <Box> <Typography variant='h2' color={'#FFF'}>You are sharing your screen</Typography></Box>
        <Box p={1} backgroundColor={' #935073'} height={42} width={114} borderRadius={'6px'}
         onClick={()=> toggleScreenShare()}>
               <DisabledByDefaultIcon sx={{
                color:'#FFF'
               }}/><Typography variant='caption' color={'#FFF'}> Stop Sharing </Typography>
        </Box>
      </Box>
    </Box>
  );
};

export default ScreenShareOverlay;