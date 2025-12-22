/**
 * AgoraMessageService - Handles RTM message routing and business logic
 * Includes popup queue management and batched processing
 */

import { AGORA_EVENTS, AGORA_USER_ROLE, MAX_PRESENTER_REQUESTS } from '../../utils/constants';

export class AgoraMessageService {
  constructor(userService, rtmService, dispatch, callbacks = {}) {
    this.userService = userService;
    this.rtmService = rtmService;
    this.dispatch = dispatch;
    this.callbacks = callbacks; // { onPopup, onChatMessage, etc. }
    this.messageQueue = [];
    this.messageProcessorTimer = null;
    this.MESSAGE_QUEUE_DELAY = 200; // ms
    this.popupTimer = null;
    this.currentPopup = null;
  }

  /**
   * Process message batch
   */
  processMessageBatch(messages) {
    messages.forEach(({ message, senderId }) => {
      this.processMessage(message, senderId);
    });
  }

  /**
   * Queue message for batched processing
   */
  queueMessage(message, senderId) {
    this.messageQueue.push({ message, senderId });
    
    // Process queue with delay
    if (this.messageProcessorTimer) {
      clearTimeout(this.messageProcessorTimer);
    }
    
    this.messageProcessorTimer = setTimeout(() => {
      const batch = [...this.messageQueue];
      this.messageQueue = [];
      this.processMessageBatch(batch);
      this.messageProcessorTimer = null;
    }, this.MESSAGE_QUEUE_DELAY);
  }

  /**
   * Process single message immediately
   */
  async processMessage(message, senderId) {
    try {
      const msg = typeof message === 'string' ? JSON.parse(message) : message;
      
      switch (msg.type) {
        case 'USER_METADATA':
          this.handleUserMetadata(msg);
          break;
          
        case 'USER_METADATA_REQUEST':
          this.handleUserMetadataRequest(msg, senderId);
          break;
          
        case AGORA_EVENTS.START_RECORDING:
          this.handleStartRecording(msg);
          break;
          
        case AGORA_EVENTS.STOP_RECORDING:
          this.handleStopRecording(msg);
          break;
          
        case 'HOST_USER_STREAMINGLIST_UPDATE':
          this.handleHostStreamingListUpdate(msg);
          break;
          
        case 'USER_LEFT_MEETING':
          this.handleUserLeftMeeting(msg);
          break;
          
        case AGORA_EVENTS.REMOVE_FROM_ROOM:
          await this.handleRemoveFromRoom(msg);
          break;
          
        case 'USER_ROLE_UPDATE':
          this.handleUserRoleUpdate(msg, senderId);
          break;
          
        case AGORA_EVENTS.RAISED_HAND:
        case AGORA_EVENTS.LOWERED_HAND:
          this.handleRaisedHand(msg, senderId);
          break;
          
        case 'USER_HAND_STATUS_UPDATE':
          this.handleHandStatusUpdate(msg);
          break;
          
        case AGORA_EVENTS.CHAT_MESSAGE:
          this.handleChatMessage(msg);
          break;
          
        case 'USER_SCREEN_STATE':
          this.handleScreenState(msg);
          break;
          
        case 'USER_ROLE_UPDATE_STOP_SCREEN':
          await this.handleRoleUpdateStopScreen(msg);
          break;
          
        case 'USER_NETWORK_QUALITY':
          this.handleNetworkQuality(msg);
          break;
          
        default:
          console.warn('Unknown message type:', msg.type);
      }
    } catch (error) {
      console.error('[RTM] Error processing message:', error);
    }
  }

  /**
   * Handle user metadata
   */
  handleUserMetadata(msg) {
    const existing = this.userService.getUser(msg.uid);
    
    if (existing) {
      this.userService.updateUser(msg.uid, {
        ...msg,
        role: msg.role || existing.role,
        raisedHand: typeof msg.raisedHand !== 'undefined' ? msg.raisedHand : existing.raisedHand,
      });
    } else {
      this.userService.addUser({ ...msg });
    }

    // Fix screen share username
    const allUsers = this.userService.getAllUsers();
    const noNameUsers = allUsers.filter(u => u?.username?.includes(`remote user's Screen`));
    
    if (noNameUsers.length > 0) {
      noNameUsers.forEach(noNameUser => {
        const previousUser = allUsers.find(u => u.uid === noNameUser.uid - 1);
        if (previousUser) {
          this.userService.updateUser(noNameUser.uid, {
            username: `${previousUser.username}'s Screen`
          });
        }
      });
    }
  }

  /**
   * Handle user metadata request
   */
  handleUserMetadataRequest(msg, senderId) {
    const selfUser = this.userService.getUser(msg.requester || senderId);
    const response = {
      type: 'USER_METADATA',
      uid: msg.requester || senderId,
      username: selfUser?.username || 'Anonymous',
      avatar: selfUser?.avatar || 'Avatar',
      role: selfUser?.role || AGORA_USER_ROLE.AUDIENCE,
      raisedHand: selfUser?.raisedHand || false,
      screenTrack: selfUser?.screenTrack || null,
      screenSharingEnabled: !!selfUser?.screenTrack,
    };
    
    if (this.rtmService.getChannel()) {
      this.rtmService.sendMessage(response);
    }
  }

  /**
   * Handle recording start
   */
  handleStartRecording(msg) {
    if (this.dispatch) {
      if (typeof this.dispatch === 'function') {
        this.dispatch({ type: 'agoraDiscussion/setAgoraSessionRecordingStatus', payload: 'Recording' });
        this.dispatch({ type: 'agoraDiscussion/setAgoraSessionSid', payload: msg.sid });
        this.dispatch({ type: 'agoraDiscussion/setAgoraSessionResourceId', payload: msg.resourceId });
      } else if (this.dispatch.setAgoraSessionRecordingStatus) {
        this.dispatch.setAgoraSessionRecordingStatus('Recording');
        this.dispatch.setAgoraSessionSid(msg.sid);
        this.dispatch.setAgoraSessionResourceId(msg.resourceId);
      }
    }

    this.showPopup({
      title: 'Recording Started',
      desc: `This room is being recorded by ${msg.username}`,
      visible: true,
    });
  }

  /**
   * Handle recording stop
   */
  handleStopRecording(msg) {
    if (this.dispatch) {
      if (typeof this.dispatch === 'function') {
        this.dispatch({ type: 'agoraDiscussion/setAgoraSessionRecordingStatus', payload: 'Record' });
      } else if (this.dispatch.setAgoraSessionRecordingStatus) {
        this.dispatch.setAgoraSessionRecordingStatus('Record');
      }
    }

    this.showPopup({
      title: 'Recording Stopped',
      visible: true,
    });
  }

  /**
   * Handle host streaming list update
   */
  handleHostStreamingListUpdate(msg) {
    const newRole = msg.role || AGORA_USER_ROLE.PRESENTER;
    this.userService.updateUser(msg.uid, {
      role: newRole,
      raisedHand: msg.raisedHand
    });
    this.userService.syncToRedux();
  }

  /**
   * Handle user left meeting
   */
  handleUserLeftMeeting(msg) {
    if (msg.uid) {
      // Handle forced exit with blocking
      if (msg.forcedUserExit && this.callbacks.onUserBlocked) {
        this.callbacks.onUserBlocked(msg);
      }

      // Remove user
      this.userService.removeUser(msg.uid);
      this.userService.syncToRedux();

      // Cleanup DOM (if callback provided)
      if (this.callbacks.onUserRemoved) {
        this.callbacks.onUserRemoved(msg.uid);
      }
    }
  }

  /**
   * Handle remove from room
   */
  async handleRemoveFromRoom(msg) {
    const userUid = msg.uid;
    if (userUid && this.callbacks.onRemoveUser) {
      await this.callbacks.onRemoveUser(msg);
    }
  }

  /**
   * Handle user role update
   */
  handleUserRoleUpdate(msg, senderId) {
    const newRole = msg.role || AGORA_USER_ROLE.PRESENTER;
    
    // Update user role
    this.userService.updateUser(msg.uid, {
      role: newRole,
      raisedHand: msg.raisedHand,
      audioEnabled: msg.audioEnabled,
      videoEnabled: msg.videoEnabled,
    });
    
    this.userService.syncToRedux();

    // Handle presenter demotion
    if (!msg.raisedHand) {
      if (this.callbacks.onUnpublishMedia) {
        this.callbacks.onUnpublishMedia(msg.uid);
      }
    }

    // Show popup if current user
    const selfUser = this.userService.getAllUsers().find(u => u.isSelf);
    if (selfUser && String(selfUser.uid) === String(msg.uid)) {
      if (newRole === AGORA_USER_ROLE.PRESENTER) {
        this.showPopup({
          title: 'Host has approved your request.',
          desc: 'You are now a Presenter',
          visible: true,
        });
      } else if (msg.isPopUpShown && newRole === AGORA_USER_ROLE.AUDIENCE) {
        this.showPopup({
          desc: 'Your request was rejected by host',
          visible: true,
        });
      }
    }
  }

  /**
   * Handle raised/lowered hand
   */
  handleRaisedHand(msg, senderId) {
    const isRaised = msg.type === AGORA_EVENTS.RAISED_HAND;
    
    if (!isRaised) {
      // Lowered hand - demote presenter if applicable
      const targetUser = this.userService.getUser(senderId);
      if (targetUser?.role === AGORA_USER_ROLE.PRESENTER) {
        this.userService.updateUser(senderId, {
          role: AGORA_USER_ROLE.AUDIENCE,
          raisedHand: false,
          audioEnabled: false,
          videoEnabled: false,
        });
        
        this.userService.syncToRedux();
        
        // Send role update message
        if (this.rtmService.getChannel()) {
          this.rtmService.sendMessage({
            type: 'USER_ROLE_UPDATE',
            uid: senderId,
            role: AGORA_USER_ROLE.AUDIENCE,
            raisedHand: false,
          });
        }
      }
    }

    // Update hand status
    this.userService.updateUser(senderId, {
      raisedHand: isRaised
    });
    this.userService.syncToRedux();

    // Show popup to host
    if (isRaised && this.callbacks.onRaiseHand) {
      const currentUsers = this.userService.getAllUsers();
      const currentUser = currentUsers.find(u => u.isSelf);
      const modPresentersCount = currentUsers.filter(
        u => u.role === AGORA_USER_ROLE.MOD || u.role === AGORA_USER_ROLE.PRESENTER
      ).length;
      
      if (currentUser?.role === AGORA_USER_ROLE.MOD && 
          modPresentersCount < MAX_PRESENTER_REQUESTS) {
        const senderUser = currentUsers.find(u => String(u.uid) === String(senderId));
        this.callbacks.onRaiseHand(senderId, senderUser);
      }
    }
  }

  /**
   * Handle hand status update
   */
  handleHandStatusUpdate(msg) {
    // Fix: Properly update user state
    const updated = this.userService.getAllUsers().map(u => {
      if (String(u.uid) === String(msg.uid)) {
        return { ...u, raisedHand: msg.raisedHand };
      }
      return u;
    });
    
    // Update service
    this.userService.users = updated;
    this.userService.syncToRedux();
  }

  /**
   * Handle chat message
   */
  handleChatMessage(msg) {
    if (this.callbacks.onChatMessage) {
      this.callbacks.onChatMessage(msg);
    }
  }

  /**
   * Handle screen state
   */
  handleScreenState(msg) {
    const user = this.userService.getUser(msg.uid);
    if (user) {
      this.userService.updateUser(msg.uid, {
        screenSharingEnabled: msg.screenSharingEnabled
      });
    }
  }

  /**
   * Handle role update stop screen
   */
  async handleRoleUpdateStopScreen(msg) {
    if (this.callbacks.onStopScreenShare) {
      await this.callbacks.onStopScreenShare(msg.uid);
    }
    
    const user = this.userService.getUser(msg.uid);
    if (user?.screenSharingEnabled) {
      this.userService.updateUser(msg.uid, {
        screenSharingEnabled: false,
        screenTrack: null
      });
    }
  }

  /**
   * Handle network quality
   */
  handleNetworkQuality(msg) {
    const user = this.userService.getUser(msg.uid);
    if (user) {
      const newNetworkQuality = {
        uplink: msg.networkQuality?.uplink,
        downlink: msg.networkQuality?.downlink,
        statusCode: msg.networkQuality?.statusCode,
        statusText: msg.networkQuality?.statusText
      };
      
      const oldNetworkQuality = user.networkQuality || {};
      const isChanged = Object.keys(newNetworkQuality).some(
        key => newNetworkQuality[key] !== oldNetworkQuality[key]
      );

      if (isChanged) {
        this.userService.updateUser(msg.uid, {
          networkQuality: newNetworkQuality
        });
      }
    } else {
      // Add new user with network quality
      this.userService.addUser({
        ...msg,
        networkQuality: {
          uplink: msg.networkQuality?.uplink,
          downlink: msg.networkQuality?.downlink,
          statusCode: msg.networkQuality?.statusCode,
          statusText: msg.networkQuality?.statusText
        }
      });
    }
  }

  /**
   * Show popup with queue management
   */
  showPopup(popup) {
    // Clear existing timer
    if (this.popupTimer) {
      clearTimeout(this.popupTimer);
      this.popupTimer = null;
    }

    // Set new popup
    this.currentPopup = popup;
    
    if (this.callbacks.onPopup) {
      this.callbacks.onPopup(popup);
    }

    // Auto-dismiss if no buttons
    if (popup?.visible && !popup?.primaryBtn && !popup?.secondaryBtn) {
      this.popupTimer = setTimeout(() => {
        this.currentPopup = null;
        if (this.callbacks.onPopup) {
          this.callbacks.onPopup(null);
        }
        this.popupTimer = null;
      }, popup.timeLimit || 5000);
    }
  }

  /**
   * Cleanup
   */
  cleanup() {
    if (this.messageProcessorTimer) {
      clearTimeout(this.messageProcessorTimer);
    }
    if (this.popupTimer) {
      clearTimeout(this.popupTimer);
    }
    this.messageQueue = [];
  }
}

export default AgoraMessageService;
