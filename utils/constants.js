/**
 * Agora Constants
 * Shared constants for the microservice
 */

export const AGORA_USER_ROLE = {
  MOD: 'mod',
  AUDIENCE: 'audience',
  PRESENTER: 'presenter'
};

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
};

export const AGORA_LAYOUT = {
  GRID: 'GRID',
  SIDEBAR: 'SIDEBAR'
};

export const AGORA_SIDE_PANEL = {
  PEOPLE: "People",
  CHAT: "Chat"
};

export const AGORA_AUDIO_LEVEL = 30;

export const MAX_PRESENTER_REQUESTS = 8;

export const qualityStatusMap = {
  0: "Unknown",
  1: "Excellent",
  2: "Good",
  3: "Fair",
  4: "Poor",
  5: "Very Poor",
  6: "Disconnected"
};

// Performance Configuration
export const PERFORMANCE_CONFIG = {
  BATCH_UPDATE_DELAY: 150, // ms
  MESSAGE_QUEUE_DELAY: 200, // ms
  POPUP_AUTO_DISMISS: 5000, // ms
  USER_PUBLISHED_DELAY: 300, // ms
  METADATA_REQUEST_DELAY: 500, // ms
};
