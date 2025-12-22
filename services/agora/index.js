/**
 * AgoraMeetingService - Main facade service
 * Coordinates all Agora services and provides unified API
 */

import AgoraRTCService from './AgoraRTCService';
import AgoraRTMService from './AgoraRTMService';
import AgoraUserService from './AgoraUserService';
import AgoraMediaService from './AgoraMediaService';
import AgoraEventService from './AgoraEventService';
import AgoraMessageService from './AgoraMessageService';
import { AGORA_LAYOUT, AGORA_USER_ROLE } from '../../utils/constants';

export class AgoraMeetingService {
  constructor(dispatch, callbacks = {}) {
    this.dispatch = dispatch;
    this.callbacks = callbacks;
    
    // Initialize services
    this.rtcService = new AgoraRTCService();
    this.rtmService = new AgoraRTMService();
    this.userService = new AgoraUserService(dispatch);
    this.mediaService = new AgoraMediaService(this.rtcService);
    this.messageService = new AgoraMessageService(this.userService, this.rtmService, dispatch, callbacks);
    this.eventService = new AgoraEventService(
      this.rtcService,
      this.rtmService,
      this.userService,
      this.messageService,
      dispatch,
      callbacks
    );

    this.localUid = null;
    this.tokenData = null;
    this.screenShareTracks = null;
    this.isInitialized = false;
  }

  /**
   * Join meeting
   */
  async join(tokenData) {
    try {
      this.tokenData = tokenData;
      
      // Cleanup any existing connections
      await this.cleanup();

      const selfData = typeof window !== 'undefined' 
        ? JSON.parse(localStorage.getItem('selfData') || '{}')
        : {};

      // Join RTC channel
      this.localUid = await this.rtcService.joinChannel(
        tokenData.channel,
        tokenData.rtc_token,
        tokenData.signed_user
      );

      // Initialize RTM
      await this.rtmService.init(this.localUid, tokenData.rtm_token);
      const channel = await this.rtmService.createChannel(tokenData.channel);
      await this.rtmService.joinChannel();

      // Store in dispatch if needed
      if (this.dispatch) {
        if (typeof this.dispatch === 'function') {
          this.dispatch({ type: 'agoraDiscussion/setRTMClient', payload: this.rtmService.getClient() });
          this.dispatch({ type: 'agoraDiscussion/setChannel', payload: channel });
        } else if (this.dispatch.setRTMClient) {
          this.dispatch.setRTMClient(this.rtmService.getClient());
          this.dispatch.setChannel(channel);
        }
      }

      // Setup event handlers
      this.eventService.setupEventHandlers(this.localUid, tokenData);

      // Add local user
      this.userService.addUser({
        uid: this.localUid,
        username: tokenData.username || 'Anonymous',
        avatar: selfData.avatar || 'Avatar',
        isSelf: true,
        videoEnabled: false,
        audioEnabled: false,
        role: tokenData.mod ? AGORA_USER_ROLE.MOD : AGORA_USER_ROLE.AUDIENCE,
        raisedHand: false
      });

      // Send metadata request after delay
      setTimeout(() => {
        if (this.rtmService.isChannelJoined()) {
          this.rtmService.sendMessage({
            type: 'USER_METADATA_REQUEST',
            requester: this.localUid,
          });
        }
      }, 500);

      // Send own metadata
      const myMetadata = {
        type: 'USER_METADATA',
        uid: this.localUid,
        username: tokenData.username || 'Anonymous',
        avatar: selfData.avatar || 'Avatar',
        videoTrack: null,
        videoEnabled: false,
        audioTrack: null,
        audioEnabled: false,
        screenTrack: null,
        screenSharingEnabled: false,
        role: tokenData.mod ? AGORA_USER_ROLE.MOD : AGORA_USER_ROLE.AUDIENCE,
        raisedHand: false
      };
      
      await this.rtmService.sendMessage(myMetadata);

      this.isInitialized = true;
      return { localUid: this.localUid, channel };
    } catch (error) {
      console.error('Error joining meeting:', error);
      throw error;
    }
  }

  /**
   * Leave meeting
   */
  async leave() {
    try {
      // Cleanup media tracks
      await this.mediaService.cleanup();

      // Cleanup screen share
      if (this.screenShareTracks) {
        await this.mediaService.unpublishScreenShare(this.screenShareTracks);
      }
      await this.rtcService.leaveScreenShareChannel();

      // Leave RTM channel
      await this.rtmService.leaveChannel();
      await this.rtmService.logout();

      // Leave RTC channel
      await this.rtcService.leaveChannel();

      // Cleanup event handlers
      this.eventService.cleanup();
      this.messageService.cleanup();

      // Clear users
      this.userService.clear();

      // Reset state
      if (this.dispatch) {
        if (typeof this.dispatch === 'function') {
          this.dispatch({ type: 'agoraDiscussion/resetAgoraDiscussionState' });
        } else if (this.dispatch.resetAgoraDiscussionState) {
          this.dispatch.resetAgoraDiscussionState();
        }
      }

      this.isInitialized = false;
      this.localUid = null;
      this.tokenData = null;
    } catch (error) {
      console.error('Error leaving meeting:', error);
    }
  }

  /**
   * Toggle video
   */
  async toggleVideo(enabled) {
    if (!this.localUid) {
      throw new Error('Not joined to meeting');
    }

    try {
      const result = await this.mediaService.toggleVideo(enabled, this.localUid, this.userService);
      
      // Update metadata via RTM
      const user = this.userService.getUser(this.localUid);
      if (user && this.rtmService.isChannelJoined()) {
        await this.rtmService.sendMessage({
          type: 'USER_METADATA',
          uid: this.localUid,
          videoEnabled: user.videoEnabled,
          videoTrack: user.videoTrack ? 'present' : null
        });
      }

      return result;
    } catch (error) {
      console.error('Error toggling video:', error);
      throw error;
    }
  }

  /**
   * Toggle audio
   */
  async toggleAudio(enabled) {
    if (!this.localUid) {
      throw new Error('Not joined to meeting');
    }

    try {
      const result = await this.mediaService.toggleAudio(enabled, this.localUid, this.userService);
      
      // Update metadata via RTM
      const user = this.userService.getUser(this.localUid);
      if (user && this.rtmService.isChannelJoined()) {
        await this.rtmService.sendMessage({
          type: 'USER_METADATA',
          uid: this.localUid,
          audioEnabled: user.audioEnabled,
          audioTrack: user.audioTrack ? 'present' : null
        });
      }

      return result;
    } catch (error) {
      console.error('Error toggling audio:', error);
      throw error;
    }
  }

  /**
   * Toggle screen share
   */
  async toggleScreenShare(enabled) {
    if (!this.localUid) {
      throw new Error('Not joined to meeting');
    }

    try {
      if (enabled) {
        // Start screen share
        if (!this.tokenData?.share_token || !this.tokenData?.share_uid) {
          throw new Error('Screen share token not available');
        }

        // Join screen share channel
        await this.rtcService.joinScreenShareChannel(
          this.tokenData.channel,
          this.tokenData.share_token,
          this.tokenData.share_uid
        );

        // Create screen share tracks
        const tracks = await this.mediaService.createScreenShareTracks(
          this.localUid,
          () => this.toggleScreenShare(false) // Auto-stop on user cancel
        );

        this.screenShareTracks = tracks;

        // Publish screen share
        await this.mediaService.publishScreenShare(tracks);

        // Update user state
        this.userService.updateUser(this.localUid, {
          screenSharingEnabled: true,
          screenTrack: tracks
        });

        // Send screen state message
        if (this.rtmService.isChannelJoined()) {
          await this.rtmService.sendMessage({
            type: 'USER_SCREEN_STATE',
            uid: this.localUid,
            screenSharingEnabled: true
          });
        }

        // Switch to sidebar layout if grid
        if (this.dispatch) {
          const users = this.userService.getAllUsers();
          if (users.length > 1) {
            if (typeof this.dispatch === 'function') {
              this.dispatch({ type: 'agoraDiscussion/setLayout', payload: AGORA_LAYOUT.SIDEBAR });
            } else if (this.dispatch.setLayout) {
              this.dispatch.setLayout(AGORA_LAYOUT.SIDEBAR);
            }
          }
        }
      } else {
        // Stop screen share
        await this.mediaService.unpublishScreenShare(this.screenShareTracks);
        await this.rtcService.leaveScreenShareChannel();

        this.userService.updateUser(this.localUid, {
          screenSharingEnabled: false,
          screenTrack: null
        });

        // Send screen state message
        if (this.rtmService.isChannelJoined()) {
          await this.rtmService.sendMessage({
            type: 'USER_SCREEN_STATE',
            uid: this.localUid,
            screenSharingEnabled: false
          });
        }

        // Switch back to grid layout
        if (this.dispatch) {
          if (typeof this.dispatch === 'function') {
            this.dispatch({ type: 'agoraDiscussion/setLayout', payload: AGORA_LAYOUT.GRID });
            this.dispatch({ type: 'agoraDiscussion/removeLargeTile' });
          } else if (this.dispatch.setLayout) {
            this.dispatch.setLayout(AGORA_LAYOUT.GRID);
            this.dispatch.removeLargeTile();
          }
        }

        this.screenShareTracks = null;
      }

      return true;
    } catch (error) {
      console.error('Error toggling screen share:', error);
      throw error;
    }
  }

  /**
   * Send chat message
   */
  async sendChatMessage(message, isQuotedMessage = false) {
    if (!this.rtmService.isChannelJoined()) {
      throw new Error('Channel not joined');
    }

    try {
      const selfUser = this.userService.getUser(this.localUid);
      const messageObj = {
        type: 'CHAT_MESSAGE',
        sender: JSON.stringify({
          username: selfUser?.username,
          uid: selfUser?.uid,
          avatar: selfUser?.avatar,
          role: selfUser?.role
        }),
        text: message,
        isQuoted: isQuotedMessage || false,
        isPinned: false,
        isDeleted: false,
        time: new Date().toLocaleTimeString('en-US', {
          hour: 'numeric',
          minute: '2-digit',
          hour12: true,
          timeZone: 'IST'
        })
      };

      await this.rtmService.sendMessage(messageObj);
      
      // Also add to local messages if callback provided
      if (this.callbacks.onChatMessage) {
        this.callbacks.onChatMessage(messageObj);
      }

      return true;
    } catch (error) {
      console.error('Error sending chat message:', error);
      throw error;
    }
  }

  /**
   * Raise hand
   */
  async raiseHand() {
    if (!this.rtmService.isChannelJoined()) {
      throw new Error('Channel not joined');
    }

    try {
      const { AGORA_EVENTS } = await import('../../utils/constants');
      await this.rtmService.sendMessage({
        type: AGORA_EVENTS?.RAISED_HAND || 'RAISED_HAND',
        uid: this.localUid
      });

      this.userService.updateUser(this.localUid, { raisedHand: true });
      this.userService.syncToRedux();
      
      return true;
    } catch (error) {
      console.error('Error raising hand:', error);
      throw error;
    }
  }

  /**
   * Lower hand
   */
  async lowerHand() {
    if (!this.rtmService.isChannelJoined()) {
      throw new Error('Channel not joined');
    }

    try {
      const { AGORA_EVENTS } = await import('../../utils/constants');
      await this.rtmService.sendMessage({
        type: AGORA_EVENTS?.LOWERED_HAND || 'LOWERED_HAND',
        uid: this.localUid
      });

      this.userService.updateUser(this.localUid, { raisedHand: false });
      this.userService.syncToRedux();
      
      return true;
    } catch (error) {
      console.error('Error lowering hand:', error);
      throw error;
    }
  }

  /**
   * Get all users
   */
  getUsers() {
    return this.userService.getAllUsers();
  }

  /**
   * Get user by UID
   */
  getUser(uid) {
    return this.userService.getUser(uid);
  }

  /**
   * Get local UID
   */
  getLocalUid() {
    return this.localUid;
  }

  /**
   * Check if initialized
   */
  isInitialized() {
    return this.isInitialized;
  }

  /**
   * Cleanup (internal)
   */
  async cleanup() {
    await this.mediaService.cleanup();
    await this.rtcService.leaveScreenShareChannel();
    await this.rtmService.leaveChannel();
    await this.rtmService.logout();
    await this.rtcService.leaveChannel();
  }
}

// Export singleton instance helper
let serviceInstance = null;

export const createAgoraService = (dispatch, callbacks) => {
  if (serviceInstance) {
    serviceInstance.cleanup();
  }
  serviceInstance = new AgoraMeetingService(dispatch, callbacks);
  return serviceInstance;
};

export const getAgoraService = () => {
  return serviceInstance;
};

export default AgoraMeetingService;
