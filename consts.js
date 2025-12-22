export const MAKE_IT_FEATURED_STATUS = {
    APPROVED: 'Approved',
    REQUESTED: 'Requested'
}

export const PAYMENT_STATUS = {
    SUCCESS: "captured",
    FAILED: "failed",
    ATTEMPTED: "attempted",
  };

export const AGORA_USER_ROLE = {
    MOD: 'mod',
    AUDIENCE: 'audience',
    PRESENTER: 'presenter'
}

export const AGORA_EVENTS = {
    REQUEST_AUDIO: 'REQUEST_AUDIO',
    MUTE_AUDIO: 'MUTE_AUDIO',
    REQUEST_VIDEO: 'REQUEST_VIDEO',
    MUTE_VIDEO: 'MUTE_VIDEO',
    REMOVE_FROM_ROOM: 'REMOVE_FROM_ROOM',
    RAISED_HAND: 'RAISED_HAND',
    LOWERED_HAND: 'LOWERED_HAND',
    HOST_APPROVED: 'HOST_APPROVED',
    HOST_DENIED: 'HOST_DENIED',
    START_RECORDING: 'START_RECORDING',
    STOP_RECORDING: 'STOP_RECORDING',
    CHAT_MESSAGE: 'CHAT_MESSAGE'
}

export const AGORA_LAYOUT = {
    GRID: 'GRID',
    SIDEBAR: 'SIDEBAR'
}

export const AGORA_SIDE_PANEL = {
    PEOPLE: "People",
    CHAT: "Chat"
}

export const AGORA_AUDIO_LEVEL = 30;

export const MAX_PRESENTER_REQUESTS = 8;

//This holds the array of company id in which we need to redirect to the redirect url 
//Our job application process(3 steps flow) will not come here
export const COMPANY_IDS_REDIRECT = [6791];

export const qualityStatusMap = {
    0: "Unknown",
    1: "Excellent",
    2: "Good",
    3: "Fair",
    4: "Poor",
    5: "Very Poor",
    6: "Disconnected"
  };
  