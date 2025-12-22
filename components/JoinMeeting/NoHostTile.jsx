import React from "react";
import { Box, Typography } from "@mui/material";
import chatIcon from 'public/images/icons/chatIcon.svg';
import raiseHand from 'public/images/icons/raiseHand.svg';
import Image from "next/image";

const NoHostTile = () => {
    const OptionsCard = ({ icon = 'I', heading = '', description = '' } = {}) => (
        <Box sx={{ display: 'flex', alignItems: 'center' }}>
            <Box
                sx={{
                    width: '40px',
                    height: '40px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0
                }}
            >
                {icon}
            </Box>
            <Box sx={{ marginLeft: '1rem' }}>
                <Typography sx={{
                    color: '#FFFFFF',
                    fontWeight: 500,
                    fontSize: { xs: '10px', sm: '12px' },
                }}>
                    {heading}
                </Typography>
                <Typography sx={{
                    color: '#858890',
                    fontWeight: 400,
                    fontSize: { xs: '8px', sm: '10px' },
                }}>
                    {description}
                </Typography>
            </Box>
        </Box>
    );

    return (
        <Box
            maxWidth={{ xs: '90%', sm: '554px' }}
            sx={{
                backgroundColor: '#1D1D1D',
                border: '1px solid #292929',
                borderRadius: '9px',
                width: '100%',
                margin: '0 auto',
                boxSizing: 'border-box',
                marginBottom: '6.5rem'
            }}
        >
            <Box
                sx={{
                    fontWeight: 400,
                    fontSize: '14px',
                    color: '#FFFFFF',
                    borderBottom: '1px solid #292929',
                    display: 'flex',
                    justifyContent: 'center',
                    alignItems: 'center',
                    padding: '1rem',
                    textAlign: 'center',
                }}
            >
                Waiting for the host to join
            </Box>
            <Box sx={{ padding: '1rem' }}>
                <Typography sx={{
                    color: '#FFFFFF',
                    fontSize: { xs: '10px', sm: '12px' },
                    marginBottom: '0.75rem',
                }}>
                    Here’s what you can do here:
                </Typography>
                <Box
                    sx={{
                        display: 'flex',
                        flexDirection: { xs: 'column', sm: 'row' },
                        flexWrap: 'wrap',
                        gap: '1rem',
                    }}
                >
                    <Box sx={{ flex: { sm: '1 1 48%' } }}>
                        <OptionsCard
                            icon={
                                <Image
                                    src={raiseHand}
                                    alt='Raise Hand'
                                    width={40}
                                    height={40}
                                />
                            }
                            heading={'Raise your hand'}
                            description={'Let everyone know that you’ve something to say'}
                        />
                    </Box>
                    <Box sx={{ flex: { sm: '1 1 48%' } }}>
                        <OptionsCard
                            icon={
                                <Image
                                    src={chatIcon}
                                    alt='Chat Icon'
                                    width={40}
                                    height={40}
                                />
                            }
                            heading={'Chat with others'}
                            description={'Message fellow attendees or the hosts'}
                        />
                    </Box>
                </Box>
            </Box>
        </Box>
    );
};

export default React.memo(NoHostTile);
