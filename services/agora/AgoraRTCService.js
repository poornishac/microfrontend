/**
 * AgoraRTCService - Manages RTC client lifecycle and operations
 */

export class AgoraRTCService {
  constructor(appId) {
    this.appId = appId || process.env.NEXT_PUBLIC_AGORA_APP_ID;
    this.client = null;
    this.screenShareClient = null;
    this.eventHandlers = new Map();
    this.connectionState = 'DISCONNECTED';
  }

  /**
   * Create RTC client
   */
  async createClient() {
    if (this.client) {
      return this.client;
    }

    const AgoraRTC = (await import('agora-rtc-sdk-ng')).default;
    this.client = AgoraRTC.createClient({ mode: "rtc", codec: "vp8" });
    
    // Enable audio volume indicator for speaking detection
    this.client.enableAudioVolumeIndicator();
    
    // Setup connection state handler
    this.client.on('connection-state-change', (curState, revState) => {
      this.connectionState = curState;
      this.triggerEvent('connection-state-change', { curState, revState });
    });

    return this.client;
  }

  /**
   * Create separate client for screen sharing
   */
  async createScreenShareClient() {
    if (this.screenShareClient) {
      return this.screenShareClient;
    }

    const AgoraRTC = (await import('agora-rtc-sdk-ng')).default;
    this.screenShareClient = AgoraRTC.createClient({ mode: "rtc", codec: "vp8" });
    return this.screenShareClient;
  }

  /**
   * Join RTC channel
   */
  async joinChannel(channelName, token, uid) {
    if (!this.client) {
      await this.createClient();
    }

    try {
      const localUid = await this.client.join(this.appId, channelName, token, uid);
      await this.client.enableDualStream();
      this.connectionState = 'CONNECTED';
      return localUid;
    } catch (error) {
      this.connectionState = 'DISCONNECTED';
      throw error;
    }
  }

  /**
   * Join screen share channel
   */
  async joinScreenShareChannel(channelName, token, uid) {
    if (!this.screenShareClient) {
      await this.createScreenShareClient();
    }

    try {
      await this.screenShareClient.join(this.appId, channelName, token, uid);
      return true;
    } catch (error) {
      console.error('Error joining screen share channel:', error);
      throw error;
    }
  }

  /**
   * Leave RTC channel
   */
  async leaveChannel() {
    if (!this.client) {
      return;
    }

    try {
      // Stop all local tracks
      if (this.client.localTracks) {
        this.client.localTracks.forEach(track => {
          try {
            track.stop();
            track.close();
          } catch (err) {
            console.warn('Error stopping local track:', err);
          }
        });
      }

      await this.client.leave();
      this.removeAllEventHandlers();
      this.connectionState = 'DISCONNECTED';
    } catch (error) {
      console.error('Error leaving channel:', error);
    }
  }

  /**
   * Leave screen share channel
   */
  async leaveScreenShareChannel() {
    if (!this.screenShareClient) {
      return;
    }

    try {
      await this.screenShareClient.leave();
      this.screenShareClient = null;
    } catch (error) {
      console.error('Error leaving screen share channel:', error);
    }
  }

  /**
   * Subscribe to remote user's media
   */
  async subscribe(user, mediaType) {
    if (!this.client || this.connectionState !== 'CONNECTED') {
      throw new Error('Client not connected');
    }

    try {
      await this.client.subscribe(user, mediaType);
      this.client.setStreamFallbackOption(user.uid, 2);
      return true;
    } catch (error) {
      console.error('Error subscribing to user:', error);
      throw error;
    }
  }

  /**
   * Unsubscribe from remote user's media
   */
  async unsubscribe(user, mediaType) {
    if (!this.client) {
      return;
    }

    try {
      await this.client.unsubscribe(user, mediaType);
    } catch (error) {
      console.error('Error unsubscribing from user:', error);
    }
  }

  /**
   * Publish tracks
   */
  async publishTracks(tracks) {
    if (!this.client || this.connectionState !== 'CONNECTED') {
      throw new Error('Client not connected');
    }

    const tracksArray = Array.isArray(tracks) ? tracks : [tracks];
    try {
      await this.client.publish(tracksArray);
      return true;
    } catch (error) {
      console.error('Error publishing tracks:', error);
      throw error;
    }
  }

  /**
   * Publish screen share tracks
   */
  async publishScreenShareTracks(tracks) {
    if (!this.screenShareClient) {
      throw new Error('Screen share client not initialized');
    }

    const tracksArray = Array.isArray(tracks) ? tracks : [tracks];
    try {
      await this.screenShareClient.publish(tracksArray);
      return true;
    } catch (error) {
      console.error('Error publishing screen share tracks:', error);
      throw error;
    }
  }

  /**
   * Unpublish tracks
   */
  async unpublishTracks(tracks) {
    if (!this.client) {
      return;
    }

    const tracksArray = Array.isArray(tracks) ? tracks : [tracks];
    try {
      await this.client.unpublish(tracksArray);
    } catch (error) {
      console.error('Error unpublishing tracks:', error);
    }
  }

  /**
   * Unpublish screen share tracks
   */
  async unpublishScreenShareTracks(tracks) {
    if (!this.screenShareClient) {
      return;
    }

    const tracksArray = Array.isArray(tracks) ? tracks : [tracks];
    try {
      await this.screenShareClient.unpublish(tracksArray);
    } catch (error) {
      console.error('Error unpublishing screen share tracks:', error);
    }
  }

  /**
   * Register event handler
   */
  on(eventName, handler) {
    if (!this.eventHandlers.has(eventName)) {
      this.eventHandlers.set(eventName, []);
    }
    this.eventHandlers.get(eventName).push(handler);

    // Setup Agora SDK event listener
    if (this.client) {
      this.client.on(eventName, handler);
    }
  }

  /**
   * Remove event handler
   */
  off(eventName, handler) {
    if (this.eventHandlers.has(eventName)) {
      const handlers = this.eventHandlers.get(eventName);
      const index = handlers.indexOf(handler);
      if (index > -1) {
        handlers.splice(index, 1);
      }
    }

    if (this.client && handler) {
      this.client.off(eventName, handler);
    }
  }

  /**
   * Remove all event handlers
   */
  removeAllEventHandlers() {
    this.eventHandlers.forEach((handlers, eventName) => {
      handlers.forEach(handler => {
        if (this.client) {
          this.client.off(eventName, handler);
        }
      });
    });
    this.eventHandlers.clear();
  }

  /**
   * Trigger custom event
   */
  triggerEvent(eventName, data) {
    if (this.eventHandlers.has(eventName)) {
      this.eventHandlers.get(eventName).forEach(handler => {
        try {
          handler(data);
        } catch (error) {
          console.error(`Error in event handler for ${eventName}:`, error);
        }
      });
    }
  }

  /**
   * Get current client instance
   */
  getClient() {
    return this.client;
  }

  /**
   * Get screen share client instance
   */
  getScreenShareClient() {
    return this.screenShareClient;
  }

  /**
   * Get connection state
   */
  getConnectionState() {
    return this.connectionState;
  }

  /**
   * Check if connected
   */
  isConnected() {
    return this.connectionState === 'CONNECTED';
  }

  /**
   * Get remote users from client
   */
  getRemoteUsers() {
    return this.client?.remoteUsers || [];
  }

  /**
   * Cleanup and destroy client
   */
  async destroy() {
    await this.leaveScreenShareChannel();
    await this.leaveChannel();
    this.client = null;
    this.screenShareClient = null;
    this.eventHandlers.clear();
  }
}

export default AgoraRTCService;
