import { Box, Typography, Avatar } from '@mui/material';
import React from 'react'
import { getInitials } from 'src/utils/strings';

export default function AvatarInfo(props) {
    const { userImg, title, desc, typowidth=100 } = props;
    return (
        <Box
            position="relative"
            display="flex"
            alignItems="center"
            gap={1}
        >   
            {userImg ? <Avatar
                alt={title}
                src={userImg}
                sx={{ width: 48, height: 48 }}
            /> : <Avatar sx={{ bgcolor: '#bfd4e5', width: 48, height: 48}} alt={title}>
                <Typography color={'#000'} variant='body1' fontWeight={500}>{getInitials(title)}</Typography>
                </Avatar>}
            
            <Box>
                {title  && <Typography noWrap={true} title={title} width={typowidth} variant="h4" color={'#FFF'}>
                    {title}
                </Typography>}

                {desc && <Typography variant="body1" color={'grey.600'}>
                    {desc}
                </Typography>}

            </Box>
        </Box>
    )
}
