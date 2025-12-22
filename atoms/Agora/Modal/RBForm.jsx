import { Box, Checkbox, FormControl, FormControlLabel, Radio, RadioGroup, styled, Typography } from '@mui/material'
import React, { useState } from 'react'
import InputWrapper from 'src/components/ProfileEdit/components/InputSection/components/InputWrapper/InputWrapper';

export default function RBForm({onChange}) {

    const LabelComponent = (props) => {
        const { img, title, desc } = props;
        return (
            <Box display='flex' gap='16px' >
                {/* <Box minWidth={40} height={40} borderRadius={'8px'}>
                  <ThumbImage src={img} width={40} height={40} />
              </Box> */}
                <Box>
                    <Typography variant='body1' fontWeight={500} mb={'7px'}>{title}</Typography>
                    <Typography variant='body2' color='grey.600'>
                        {desc}
                    </Typography>
                </Box>
            </Box>
        );
    };

    const [value, setValue] = useState('remove_block');

    const handleChange = (event) => {
        const newValue = event.target.value;
        setValue(newValue);
        if (onChange) {
            onChange(newValue);
        }
    };


    return (
        <Box mt={'-10px'}>


            <InputWrapper label=''>
                <FormControl component="fieldset" sx={{ width: '100%' }}>
                    <RadioGroup
                        aria-labelledby='demo-controlled-radio-buttons-group'
                        name='controlled-radio-buttons-group'
                        value={value}
                        onChange={handleChange}
                    >
                        <StyledFormControlLabel
                            // key={`getting_started_goal_${index}`}
                            value={'remove_block'}
                            control={<Radio />}
                            label={
                                <LabelComponent
                                    title={'Remove & Block from this session'}
                                    desc={'Blocked users are permanently removed from this session.'}
                                />
                            }
                            labelPlacement='start'
                        />
                        <StyledFormControlLabel
                            // key={`getting_started_goal_${index}`}
                            value={'remove'}
                            control={<Radio />}
                            label={
                                <LabelComponent
                                    title={'Remove from this session'}
                                    desc={'Removes the participant from the session. They can rejoin using the invite.'}
                                />
                            }
                            labelPlacement='start'
                        />
                    </RadioGroup>
                </FormControl>
            </InputWrapper>
        </Box>
    )
}


const StyledFormControlLabel = styled(FormControlLabel)`
  border: 1px solid #93507369;
  background: #93507312;

  border-radius: 12px;
  width: 100%;
  justify-content: space-between;
  margin: 0 0 20px 0;
  padding: 12px 4px 12px 12px;

  &:has(.MuiRadio-root.Mui-checked) {
    
  border: 1px solid #935073;
  background: #93507345;


  }
`;