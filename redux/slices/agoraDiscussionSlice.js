import { createSlice } from "@reduxjs/toolkit";
import { AGORA_LAYOUT } from "src/consts";

const initialState = {
    userList: [],
    channel: {},
    rtmClient: null,
    layoutSelected: AGORA_LAYOUT.GRID,
    messageList: [],
    unreadMsgCount: {
        showCountForTitle: false,
        count: 0
    },
    activeSidePanel: null,
    largeTile: {},
    isManualLargeTileSelection: false,
    recordingStatus: "Record",
    sid: "",
    resourceId: "",
    networkQuality: {
        uplink: 0,
        downlink: 0,
        statusCode: 0,
        statusText: ''
    },
    loadingStates: {
        audio: false,
        video: false,
        screenShare: false,
    },
    errorStates: {
        audio: false,
        video: false,
        screenShare: false,
    }
};

const agoraDiscussionSlice = createSlice({
    name: 'agoraDiscussion',
    initialState: initialState,
    reducers: {
        updateUserList: (state, action) => {
            const newData = action.payload;

            state.userList = newData.map(newUser => {
                const existing = state.userList.find(u => u.uid === newUser.uid);
                return existing ? {
                    ...existing,
                    ...newUser,
                    role: newUser.role || existing.role,
                    raisedHand: typeof newUser.raisedHand !== 'undefined' ? newUser.raisedHand : existing.raisedHand
                } : newUser;
            });
        },
        setRTMClient(state, action) {
            state.rtmClient = action.payload;
        },
        clearRTMClient(state) {
            state.rtmClient = null;
        },
        setChannel(state, action) {
            state.channel = action.payload;
        },
        setLayout(state, action) {
            state.layoutSelected = action.payload;
        },
        setActiveSidePanel(state, action) {
            state.activeSidePanel = action.payload;
        },
        updateMessages: (state, action) => {
            state.messageList = [...state.messageList, action.payload]
        },
        incrementUnreadCount: (state) => {
            state.unreadMsgCount = {
                ...state.unreadMsgCount,
                count: state.unreadMsgCount.count + 1,
                showCountForTitle: state.unreadMsgCount.count + 1
            };
        },
        resetUnreadMsgcount: (state) => {
            state.unreadMsgCount = {
                ...state.unreadMsgCount,
                count: 0
            };
        },
        resetUnreadMsgTitle: (state) => {
            state.unreadMsgCount = {
                ...state.unreadMsgCount,
                showCountForTitle: false
            };
        },
        setLargeTile: (state, action) => {
            if (typeof action.payload === 'object' && action.payload.user && action.payload.isManual !== undefined) {
                state.largeTile = action.payload.user;
                state.isManualLargeTileSelection = action.payload.isManual;
            } else {
                // Backward compatibility: if payload is just the user object
                state.largeTile = action.payload;
                state.isManualLargeTileSelection = false;
            }
        },
        removeLargeTile: (state, action) => {
            state.largeTile = null;
            state.isManualLargeTileSelection = false;
        },
        setAgoraSessionRecordingStatus: (state, action) => {
            state.recordingStatus = action.payload;
        },
        setAgoraSessionSid: (state, action) => {
            state.sid = action.payload;
        },
        setAgoraSessionResourceId: (state, action) => {
            state.resourceId = action.payload;
        },
        resetAgoraDiscussionState: (state) => {
            state.userList = [];
            state.channel = {};
            state.rtmClient = null;
            state.layoutSelected = '';
            state.messageList = [];
            state.unreadMsgCount = {
                showCountForTitle: false,
                count: 0
            };
            state.activeSidePanel = null;
            state.largeTile = {};
            state.isManualLargeTileSelection = false;
            state.recordingStatus = "Record";
            state.sid = "";
            state.resourceId = ""
        },
        updateUserNetworkQuality: (state, action) => {
            const { uid, networkQuality } = action.payload;
            state.userList = state.userList.map(u => 
              u.uid === uid
                ? { 
                    ...u, 
                    networkQuality: { ...u.networkQuality, ...networkQuality } 
                  }
                : u
            );
        },
        setLoadingStates: (state, action) => {
            state.loadingStates = {
                ...state.loadingStates,
                ...action.payload
            };
        },
        setErrorStates: (state, action) => {
            state.errorStates = {
                ...state.errorStates,
                ...action.payload
            };
        }
    }
});

export const resetStateAndRedirect = (redirectPath) => (dispatch) => {
    dispatch(resetAgoraDiscussionState());
    return Promise.resolve(redirectPath);
};

export const {
    removeLargeTile,
    setLargeTile,
    resetUnreadMsgTitle,
    resetUnreadMsgcount,
    incrementUnreadCount,
    setActiveSidePanel,
    updateMessages,
    updateUserList,
    setRTMClient,
    clearRTMClient,
    setLayout,
    setChannel,
    setAgoraSessionRecordingStatus,
    setAgoraSessionSid,
    setAgoraSessionResourceId,
    resetAgoraDiscussionState,
    updateUserNetworkQuality,
    setLoadingStates,
    setErrorStates
} = agoraDiscussionSlice.actions;
export default agoraDiscussionSlice.reducer;

