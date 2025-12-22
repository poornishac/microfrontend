/**
 * AgoraEventService - Coordinates RTC and RTM events
 * Handles event batching and queuing for performance
 */

import { AGORA_AUDIO_LEVEL, AGORA_LAYOUT, AGORA_EVENTS, AGORA_USER_ROLE } from '../../utils/constants';

export class AgoraEventService {
  constructor(rtcService, rtmService, userService, messageService, dispatch, callbacks = {}) {
    this.rtcService = rtcService;
    this.rtmService = rtmService;
    this.userService = userService;
    this.messageService = messageService;
    this.dispatch = dispatch;
    this.callbacks = callbacks;
    this.userPublishedQueue = [];
    this.userPublishedTimer = null;
    this.USER_PUBLISHED_DELAY = 300; // ms
  }

  /**
   * Setup all event handlers
   */
  setupEventHandlers(localUid, tokenData) {
    this.setupRTCEventHandlers(localUid);
    this.setupRTMEventHandlers(localUid, tokenData);
  }

  /**
   * Setup RTC event handlers
   */
  setupRTCEventHandlers(localUid) {
    // User published - with batching
    this.rtcService.on('user-published', async (user, mediaType) => {
      this.queueUserPublished({ user, mediaType, localUid });
    });

    // User unpublished
    this.rtcService.on('user-unpublished', (user, mediaType) => {
      this.handleUserUnpublished(user, mediaType);
    });

    // User left
    this.rtcService.on('user-left', (user) => {
      this.handleUserLeft(user);
    });

    // Volume indicator
    this.rtcService.on('volume-indicator', (volumes) => {
      this.handleVolumeIndicator(volumes);
    });

    // User joined
    this.rtcService.on('user-joined', (user, mediaType) => {
      this.handleUserJoined(user, mediaType, localUid);
    });
  }

  /**
   * Queue user published events for batch processing
   */
  queueUserPublished({ user, mediaType, localUid }) {
    this.userPublishedQueue.push({ user, mediaType, localUid });

    if (this.userPublishedTimer) {
      clearTimeout(this.userPublishedTimer);
    }

    this.userPublishedTimer = setTimeout(() => {
      const batch = [...this.userPublishedQueue];
      this.userPublishedQueue = [];
      this.processUserPublishedBatch(batch);
      this.userPublishedTimer = null;
    }, this.USER_PUBLISHED_DELAY);
  }

  /**
   * Process batched user published events
   */
  async processUserPublishedBatch(batch) {
    for (const { user, mediaType, localUid } of batch) {
      try {
        await this.rtcService.subscribe(user, mediaType);
        this.rtcService.getClient()?.setStreamFallbackOption(user.uid, 2);

        // Wait a bit for track availability
        await new Promise(resolve => setTimeout(resolve, 300));

        const allUsers = this.userService.getAllUsers();
        const userId = Number(user.uid) - 1;
        const otherScreenSharingUser = allUsers.find(u =>
          u.uid == userId && u.screenSharingEnabled === true
        );
        const exists = allUsers.find(u => String(u.uid) === String(user.uid));
        const isScreenShare = mediaType === "video" && user?.role == undefined && user.videoTrack && user._video_enabled_;

        if (exists) {
          // Update existing user
          this.userService.updateUser(user.uid, {
            videoTrack: mediaType === "video" ? user.videoTrack : exists.videoTrack,
            audioTrack: mediaType === "audio" ? user.audioTrack : exists.audioTrack,
            videoEnabled: mediaType === "video" ? true : exists.videoEnabled,
            audioEnabled: mediaType === "audio" ? true : exists.audioEnabled,
            ...(otherScreenSharingUser ? {
              screenSharingEnabled: true,
              role: 'screenShare',
              username: `${otherScreenSharingUser?.username}'s Screen`
            } : {})
          });
        } else {
          // Add new user
          this.userService.addUser({
            uid: user.uid,
            username: user.username !== undefined ? user.username : "Remote User",
            videoTrack: mediaType === "video" ? user.videoTrack : null,
            audioTrack: mediaType === "audio" ? user.audioTrack : null,
            videoEnabled: mediaType === "video",
            audioEnabled: mediaType === "audio",
            isSelf: String(user.uid) === String(localUid),
            ...(otherScreenSharingUser ? { screenSharingEnabled: true } : {})
          });
        }

        // Play tracks
        if (mediaType === "video") {
          const container = document.getElementById(`user-video-${user.uid}`);
          if (container && user.videoTrack) {
            user.videoTrack.play(container);
            this.rtcService.getClient()?.setStreamFallbackOption(user.uid, 1);
          }
        }

        if (mediaType === "audio" && user.audioTrack) {
          user.audioTrack.play();
        }
      } catch (error) {
        console.error("Error handling user-published:", error);
      }
    }
  }

  /**
   * Handle user unpublished
   */
  handleUserUnpublished(user, mediaType) {
    if (mediaType === "video") {
      const userId = String(user.uid) - 1;
      const allUsers = this.userService.getAllUsers();
      const otherScreenSharingUser = allUsers.find(
        u => u.uid == userId && u.screenSharingEnabled === true
      );

      if (otherScreenSharingUser) {
        // Disable screen share
        if (this.dispatch) {
          if (typeof this.dispatch === 'function') {
            this.dispatch({ type: 'agoraDiscussion/setLayout', payload: AGORA_LAYOUT.GRID });
            this.dispatch({ type: 'agoraDiscussion/removeLargeTile' });
          } else if (this.dispatch.setLayout) {
            this.dispatch.setLayout(AGORA_LAYOUT.GRID);
            this.dispatch.removeLargeTile();
          }
        }
        this.userService.updateUser(userId, {
          screenTrack: null,
          screenSharingEnabled: false,
        });
      }

      this.userService.updateUser(user.uid, {
        videoTrack: null,
        videoEnabled: false,
      });
    }

    if (mediaType === "audio") {
      this.userService.updateUser(user.uid, {
        audioTrack: null,
        audioEnabled: false,
        isSpeaking: false,
      });
    }
  }

  /**
   * Handle user left
   */
  handleUserLeft(user) {
    // Cleanup tracks
    if (user.videoTrack) {
      user.videoTrack.stop();
      user.videoTrack.close();
    }
    if (user.audioTrack) {
      user.audioTrack.stop();
      user.audioTrack.close();
    }
    if (user.screenTrack) {
      user.screenTrack.stop();
      user.screenTrack.close();
    }

    // Remove from user list
    this.userService.removeUser(user.uid);
    this.userService.syncToRedux();

    // Cleanup DOM
    if (this.callbacks.onCleanupDOM) {
      this.callbacks.onCleanupDOM(user.uid);
    }
  }

  /**
   * Handle volume indicator
   */
  handleVolumeIndicator(volumes) {
    const allUsers = this.userService.getAllUsers();
    let hasChanged = false;
    
    const updated = allUsers.map((user) => {
      const match = volumes.find((v) => String(v.uid) === String(user.uid));
      const isSpeaking = !!match && match.level > AGORA_AUDIO_LEVEL;
      
      if (user.isSpeaking !== isSpeaking) {
        hasChanged = true;
        return { ...user, isSpeaking };
      }
      return user;
    });

    if (hasChanged) {
      // Update users (will be batched)
      updated.forEach(user => {
        this.userService.updateUser(user.uid, { isSpeaking: user.isSpeaking });
      });
    }
  }

  /**
   * Handle user joined
   */
  handleUserJoined(user, mediaType, localUid) {
    const isSelf = String(user.uid) === String(localUid);
    
    if (isSelf) {
      // Local user - handled separately
      return;
    }

    // Remote user
    const exists = this.userService.getUser(user.uid);
    if (!exists) {
      this.userService.addUser({
        uid: user.uid,
        username: user.username || 'Remote User',
        isSelf: false,
        videoEnabled: false,
        audioEnabled: false,
        role: AGORA_USER_ROLE.AUDIENCE
      });
    }
  }

  /**
   * Setup RTM event handlers
   */
  setupRTMEventHandlers(localUid, tokenData) {
    // Channel messages
    this.rtmService.onChannelMessage(({ text }, senderId) => {
      this.messageService.processMessage(text, senderId);
    });

    // Peer messages
    this.rtmService.onPeerMessage((message, peerId) => {
      this.handlePeerMessage(message, peerId, tokenData);
    });
  }

  /**
   * Handle peer-to-peer messages
   */
  handlePeerMessage(message, peerId, tokenData) {
    try {
      const { type } = typeof message.text === 'string' ? JSON.parse(message.text) : message;
      const { username } = typeof message.username === 'string' ? JSON.parse(message.username || '{}') : {};

      const eventActions = {
        [AGORA_EVENTS?.REQUEST_AUDIO]: () => {
          if (this.callbacks.onRequestAudio) {
            this.callbacks.onRequestAudio();
          }
        },
        [AGORA_EVENTS?.MUTE_AUDIO]: () => {
          if (this.callbacks.onMuteAudio) {
            this.callbacks.onMuteAudio();
          }
        },
        [AGORA_EVENTS?.REQUEST_VIDEO]: () => {
          if (this.callbacks.onRequestVideo) {
            this.callbacks.onRequestVideo();
          }
        },
        [AGORA_EVENTS?.MUTE_VIDEO]: () => {
          if (this.callbacks.onMuteVideo) {
            this.callbacks.onMuteVideo();
          }
        },
        [AGORA_EVENTS?.REMOVE_FROM_ROOM]: () => {
          if (this.callbacks.onRemoveFromRoom) {
            this.callbacks.onRemoveFromRoom();
          }
        },
        [AGORA_EVENTS?.HOST_APPROVED]: () => {
          this.messageService.showPopup({
            title: 'Host has approved your request.',
            desc: 'You are now a Presenter',
            visible: true,
          });
        },
        [AGORA_EVENTS?.HOST_DENIED]: () => {
          this.messageService.showPopup({
            desc: 'Your request was rejected by host',
            visible: true,
          });
        },
        [AGORA_EVENTS?.CHAT_MESSAGE]: () => {
          this.messageService.handleChatMessage(JSON.parse(message.text || '{}'));
        },
      };

      if (type && eventActions[type]) {
        eventActions[type]();
      }
    } catch (error) {
      console.error('Error handling peer message:', error);
    }
  }

  /**
   * Cleanup all event handlers
   */
  cleanup() {
    if (this.userPublishedTimer) {
      clearTimeout(this.userPublishedTimer);
    }
    this.userPublishedQueue = [];
    this.rtcService.removeAllEventHandlers();
  }
}

export default AgoraEventService;
