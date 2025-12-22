import React, { useState, useEffect, useRef } from "react";
import { Box, Typography, TextField, Button, IconButton } from "@mui/material";
import Icon from "src/icon";
import ReplyOutlinedIcon from "@mui/icons-material/ReplyOutlined";
import InsertEmoticonOutlinedIcon from "@mui/icons-material/InsertEmoticonOutlined";
import MoreVertOutlinedIcon from "@mui/icons-material/MoreVertOutlined";
import { useSelector } from "react-redux";
import CloseIcon from '@mui/icons-material/Close';
import CustomScrollbar from 'src/components/common/CustomScrollbar/CustomScrollbar';
import { AGORA_USER_ROLE } from "src/consts";



// Component to render individual messages
const MessageItem = ({ sender, text, time, selfUid, hasSameSenderAndTimestamp }) => {
    const isCurrentUser = JSON.parse(sender || '{}')?.uid === selfUid; // Check if the message is from the current user
    return (
        <Box
            sx={{
                //paddingBottom: hasSameSenderAndTimestamp ? '5px' : "28px",
                paddingBottom: "5px",
                alignSelf: isCurrentUser ? "flex-end" : "flex-start", // Align messages
                maxWidth: "70%", // Limit message width
                position: "relative", // For positioning hover icons
            }}
        >
            {!hasSameSenderAndTimestamp && (<Box
                sx={{
                    display: "flex",
                    gap: "5px",
                    alignItems: "center",
                    justifyContent: isCurrentUser ? "flex-end" : "flex-start", // Align sender info
                }}
            >
                <Typography
                    variant="body2"
                    sx={{
                        color: '#858890', // White text for both
                        fontWeight: 500,
                    }}
                >
                    {isCurrentUser ? "You" : JSON.parse(sender || '{}')?.username}
                </Typography>
                <Typography
                    variant="caption"
                    sx={{
                        color: '#858890', // Slightly lighter color for current user
                        fontSize: "11px",
                    }}
                >
                    {time}
                </Typography>
            </Box>)}
            <Box sx={{
                padding: "0.5rem",
                borderRadius: "8px",
                backgroundColor: "#262626", // Different background for current user
            }}>
                <Typography
                    variant="body2"
                    sx={{
                        color: "#FFFFFF", // White text for current user
                        wordWrap: "break-word",
                        
                    }}
                >
                    {text}
                </Typography>
            </Box>
        </Box>
    );
};


const ReplyMessageItem = ({ msg, selfUid }) => {
   // const [isHovered, setIsHovered] = useState(false); // State to track hover
   const { sender, text, time, hasSameSenderAndTimestamp } = msg;
   const isCurrentUser = JSON.parse(sender || '{}')?.uid === selfUid; // Check if the message is from the current user
   const senderData = JSON.parse(sender || '{}');
   const quotedSenderData =  JSON.parse(msg?.isQuoted?.sender || '{}')
    return (
        <Box
            sx={{
                //paddingBottom: hasSameSenderAndTimestamp ? '5px' : "28px",
                paddingBottom: "5px",
                alignSelf: isCurrentUser ? "flex-end" : "flex-start", // Align messages
                maxWidth: "70%", // Limit message width
                position: "relative", // For positioning hover icons
            }}
        >
            {!hasSameSenderAndTimestamp && (<Box
                sx={{
                    display: "flex",
                    gap: "5px",
                    alignItems: "center",
                    justifyContent: isCurrentUser ? "flex-end" : "flex-start",
                    flexWrap: "nowrap",
                    minWidth: 0,
                }}
            >
                <Typography
                    variant="body2"
                    sx={{
                        color: isCurrentUser ? "#817f7f" : "#817f7f", // White text for both
                        fontWeight: 500,
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap',
                        maxWidth: "150px",
                        flexShrink: 1,
                    }}
                >
                    {(() => {
                        const sender =
                        senderData?.uid === selfUid
                                ? 'You'
                                : JSON.parse(msg?.sender || '{}')?.username || '';
                        return sender.length > 20 ? sender.slice(0, 17) + '…' : sender;
                    })()}
                </Typography>
                <Typography
                    variant="caption"
                    sx={{
                        color: '#858585', // Slightly lighter color for current user
                        fontSize: "11px",
                        whiteSpace: "nowrap",
                        flexShrink: 0,
                    }}
                >
                  {msg?.time}
                </Typography>
            </Box>)}
            <Box backgroundColor="#262626" borderRadius={'8px'} p={'10px'}>
                <Box backgroundColor={'#2D2C2D'} px={'10px'} py={'5px'} borderRadius={'8px'}>
                    {!hasSameSenderAndTimestamp && (<Box
                        sx={{
                            display: "flex",
                            gap: "5px",
                            alignItems: "center",
                            justifyContent: isCurrentUser ? "flex-end" : "flex-start", // Align sender info
                            flexWrap: "nowrap",
                            minWidth: 0,
                        }}
                    >
                        <Typography
                            variant="body2"
                            sx={{
                                color: isCurrentUser ? "#817f7f" : "#817f7f", // White text for both
                                fontWeight: 500,
                                overflow: 'hidden',
                                textOverflow: 'ellipsis',
                                whiteSpace: 'nowrap',
                                maxWidth: "150px",
                                flexShrink: 1,
                            }}
                        >
                            {(() => {
                                const sender =
                                    quotedSenderData?.uid === selfUid
                                        ? 'You'
                                        : JSON.parse(msg?.isQuoted?.sender || '{}')?.username || '';
                                return sender.length > 20 ? sender.slice(0, 17) + '…' : sender;
                            })()}
                        </Typography>
                        <Typography
                            variant="caption"
                            sx={{
                                color: '#858585', // Slightly lighter color for current user
                                fontSize: "11px",
                                whiteSpace: "nowrap",
                                flexShrink: 0,
                            }}
                        >
                        {msg?.isQuoted?.time}
                        </Typography>
                    </Box>)}
                    <Box sx={{
                    padding: "0.5rem",
                    borderRadius: "8px",
                    backgroundColor: "#262626", // Different background for current user
                }}>
                    <Typography
                        variant="body2"
                        sx={{
                            color: '#FFF', // White text for current user
                            wordWrap: "break-word",
                            
                        }}
                    >
                       {msg?.isQuoted?.text}
                    </Typography>
                </Box>

                </Box>
                <Box sx={{
                    paddingTop: "0.5rem",
                    borderRadius: "8px",
                    backgroundColor: "#262626", // Different background for current user
                }}>
                    <Typography
                        variant="body2"
                        sx={{
                            color: '#FFF', // White text for current user
                            wordWrap: "break-word",
                            
                        }}
                    >
                       {msg?.text}
                    </Typography>
                </Box>
            </Box>
        </Box>
    );
};

const MsgMoreOption = ({ sender, text, time, selfUid, hasSameSenderAndTimestamp, handleReplyIconClicked }) => {
    const isCurrentUser = JSON.parse(sender || '{}')?.uid === selfUid; // Check if the message is from the current user
   // const [isHovered, setIsHovered] = useState(false); // State to track hover
    return (
        <Box
        sx={{
           // position: "absolute",
           // bottom: "6px",
            //right: isCurrentUser ? "0" : "auto",
            //left: isCurrentUser ? "auto" : "0",
            //transform: "translateY(-50%)",
            display: "flex",
            justifyContent: "flex-start", // Align sender info
            // justifyContent: isCurrentUser ? "flex-end" : "flex-start", // Align sender info
            gap: "5px",
            marginBottom: "5px",    
            //width: "70px",
        }}
    >
        <IconButton size="small" sx={{ color: "#858585", width: 20, height: 20 }} onClick={handleReplyIconClicked}>
            {/* <ReplyOutlinedIcon fontSize="12px" /> */}
            <Icon icon={"custom:replyoutline"} width={12} style={{color:  '#FFF' }} />
        </IconButton>
        {/* <IconButton size="small" sx={{ color: "#858585", width: 20, height: 20 }}>
            <InsertEmoticonOutlinedIcon fontSize="12px" />
        </IconButton>
        <IconButton size="small" sx={{ color: "#858585", width: 20, height: 20 }}>
            <MoreVertOutlinedIcon fontSize="12px" />
        </IconButton> */}
    </Box>
    );
};


// Component to render the message input field
const MessageInput = ({ 
    message, 
    replyMsg, 
    setMessage, 
    onSendMessage, 
    selfData, 
    activeColor = "#935073", 
    inactiveColor = "#242529", 
    handleQuoteMsgClose 
}) => {
    const senderData = JSON.parse(replyMsg?.sender || '{}')
    const inputRef = useRef();
    const handleSendMessage = () => {
        if (message.trim()) {
            onSendMessage({ message, isQuotedMessage: replyMsg });
            setMessage("");
        }
    };

    const handleKeyDown = (event) => {
        if (event.key === "Enter" && !event.shiftKey) {
            event.preventDefault();
            handleSendMessage();
        }
    };

    useEffect(() => {
        if (replyMsg && inputRef?.current) {
            inputRef.current.focus();
        }
    }, [replyMsg]);

    const isActive = message.trim().length > 0;

    return (
        <Box>
            <Box border={'solid 1px #262626'} borderColor={replyMsg ? '#80808066' : 'transparent'} borderRadius={'8px'}  px={1} py={0.5} backgroundColor="#444444">
               {replyMsg && <Box backgroundColor='#1d1d1d' 
                    borderRadius={'8px'} p={1} m={1} 
                    display={'flex'} 
                    justifyContent={'space-between'}
                    alignItems={'center'} 
                    gap={1}
                    borderLeft={'2px solid rgba(128, 128, 128, 0.8)'}
                    
                >
                    <Box>
                            <Box
                                sx={{
                                    display: "flex",
                                    gap: "5px",
                                    alignItems: "center",
                                    //justifyContent: isCurrentUser ? "flex-end" : "flex-start", // Align sender info
                                }}
                            >
                                <Typography
                                    variant="body2"
                                    sx={{
                                        color: '#817f7f', // White text for both
                                        fontWeight: 500,
                                    }}
                                >
                                {senderData?.username}
                                </Typography>
                                <Typography
                                    variant="caption"
                                    sx={{
                                        color: '#858585', // Slightly lighter color for current user
                                        fontSize: "11px",
                                    }}
                                >
                                {replyMsg?.time}
                                </Typography>
                            </Box>
                            <Typography
                                variant="body2"
                                sx={{
                                    color: '#bab8b8', // White text for current user
                                    wordWrap: "break-word",
                                    
                                }}
                            >
                               {replyMsg?.text}
                            </Typography>
                    </Box>

                    <CloseIcon sx={{width: '20px', color: '#FFF', cursor: 'pointer'}} onClick={handleQuoteMsgClose} />

                </Box>} 
                <TextField
                    inputRef={inputRef}
                    variant="outlined"
                    placeholder={selfData?.role === AGORA_USER_ROLE?.MOD ? `Chat publicly as ${selfData?.username}...` : 'Ask anything to Host or just say Hi!'}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    onKeyDown={handleKeyDown}
                    onFocus={replyMsg}
                    autoComplete="off"
                    fullWidth
                    size="small"
                    sx={{
                        "& .MuiOutlinedInput-root": {
                            color: "#C3C3C3",
                            backgroundColor: "#444444",
                            borderRadius: "8px",


                            "& fieldset": {
                                borderColor: "transparent",
                            },
                            "&:hover fieldset": {
                                borderColor: "#FFF",
                                borderColor: "transparent",
                            },
                            "&.Mui-focused fieldset": {
                                borderColor: "#FFF",
                                borderColor: "transparent",
                            },
                            "& .MuiInputBase-input": {
                                fontSize: "12px !important",
                                fontWeight: 500,
                                overflow: "hidden",
                                whiteSpace: "nowrap",
                                textOverflow: "ellipsis",
                                display: "block", 
                            },
                        },
                    }}
                />
            </Box>
            <Box py={1} display="flex" justifyContent="flex-end" alignItems="center">
                {/* commenting the emoji container for now  */}
                {/* <InsertEmoticonOutlinedIcon sx={{color: '#858585', width:22}} /> */}
                
                <IconButton aria-label="delete" onClick={handleSendMessage} size="small" 
                        sx={{
                            backgroundColor: isActive ? activeColor : inactiveColor,
                            "&:hover": { backgroundColor: isActive ? activeColor : "#46474a" },
                            width: "48px",
                            height: "48px",
                            "&:disabled": {
                                backgroundColor: inactiveColor,
                                pointerEvents: "none",
                            },
                        }} >
                    {/* <SendOutlinedIcon sx={{color: '#858585', width:24}} /> */}
                    <Icon icon={"custom:sendmsg"} width={24} style={{color: isActive ? '#FFF' : '#858890'}} />
                </IconButton>
            </Box>
            
        </Box>
    );
};

// Main InCallMsg component
const InCallMsg = ({ messages, onSendMessage, selfData }) => {
    const unreadMsgCount = useSelector((state) => state?.agoraDiscussion?.unreadMsgCount);
    const [message, setMessage] = useState("");
    const [ showQuoteMsg, setShowQuoteMsg ] = useState(null);
    const bottomRef = useRef(null);

    useEffect(() => {
        bottomRef.current?.scrollIntoView({ behavior: "smooth" });
    }, [messages]);

    return (
        <Box
            sx={{
                display: "flex",
                flexDirection: "column",
                height: "100%",
            }}
        >
            {unreadMsgCount?.showCountForTitle > 0 && <Box backgroundColor={'#262626'} p={'12px'} textAlign={'center'} mx={'-16px'} mt={'-16px'} mb={1}>
                <Typography variant="body2" color={'#FFF'}>{`${unreadMsgCount?.showCountForTitle || ''} unread messages`}</Typography>
            </Box>}

            {/* Pinned Messages UI */}
            {/* <Box backgroundColor={'#262626'} p={'12px'} mb={1} borderRadius={'12px'}>
                <Box display={'flex'} alignItems={'center'} gap={1} mb={'4px'}>
                    <Icon icon={"custom:unpin"} width={20} color='#FFF' />
                    <Typography variant="body2" color={'#858890'}> Pinned by you</Typography>
                </Box>

                <Typography variant="body2" fontWeight={500} color={'#FFF'}>Pinned Message</Typography>
                <Typography variant="caption" color={'#858890'}>You sent at 5:47 pm</Typography>

            </Box> */}

            {/* Chat Messages */}
            <Box
                sx={{
                    flex: 1,
                   // overflowY: "auto",
                    backgroundColor: "#1D1D1D",
                    //maxHeight: "calc(100vh - 320px)",
                    //pointerEvents:'none',
                    marginRight: '-16px',
                }}
            >
                <CustomScrollbar maxHeight={'calc(100vh - 420px)'}>
                    <Box pr={2}>
                        {messages.length > 0 ? (
                            messages.map((msg, index) => {
                                const currentSender = msg.sender;
                                const currentTime = msg.time;
                                const previousMsg = messages[index - 1];

                                const hasSameSenderAndTimestamp =
                                    previousMsg &&
                                    previousMsg.sender === currentSender &&
                                    previousMsg.time === currentTime;

                        const isSelf = JSON.parse(msg.sender || '{}')?.uid === selfData?.uid;

                        return (
                        <Box key={`ic-msg-${index}`}
                        >
                            <Box display={'flex'} key={index} flexDirection={isSelf ? 'row-reverse' : 'row'}>
                                {msg?.isQuoted ? (
                                    <ReplyMessageItem msg={msg}  selfUid={selfData?.uid}/>
                                ) : (
                                    <MessageItem
                                        sender={msg.sender}
                                        text={msg.text}
                                        time={msg.time}
                                        selfUid={selfData?.uid}
                                        hasSameSenderAndTimestamp={hasSameSenderAndTimestamp}
                                    />
                                )}
                            </Box>

                            {!isSelf && selfData?.role === AGORA_USER_ROLE?.MOD && (
                            <Box className="reply-icon" >
                                <MsgMoreOption 
                                    sender={msg.sender}
                                    text={msg.text}
                                    time={msg.time}
                                    selfUid={selfData?.uid}
                                    hasSameSenderAndTimestamp={hasSameSenderAndTimestamp}
                                    handleReplyIconClicked={() => setShowQuoteMsg(msg)} 
                                />
                            </Box>
                                        )}
                                    </Box>
                                )
                            })
                        ) : (
                            <Box backgroundColor="#262626" p={2} borderRadius="8px" mb={2}>
                                <Typography
                                    variant="body2"
                                    color={'#858890'}
                                >
                                    Welcome to chat!
                                    All messages are deleted when call ends.
                                </Typography>
                            </Box>
                        )}
                        <div ref={bottomRef} />
                    </Box>
                </CustomScrollbar>

            </Box>

            {/* Message Input */}
            <MessageInput
                message={message}
                setMessage={setMessage}
                onSendMessage={(data)=>{
                    onSendMessage(data);
                    setShowQuoteMsg(false);
                }}
                selfData={selfData}
                replyMsg={showQuoteMsg}
                handleQuoteMsgClose={()=> setShowQuoteMsg(null)}
            />
        </Box>
    );
};

export default InCallMsg;