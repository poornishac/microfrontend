/**
 * AgoraRTMService - Manages RTM client and channel operations (2.x)
 */

export class AgoraRTMService {
  constructor(appId) {
    this.appId = appId || process.env.NEXT_PUBLIC_AGORA_APP_ID;
    this.rtmClient = null;
    this.channelName = null;
    this.isSubscribed = false;
    this.eventHandlers = new Map();
    this.isInitialized = false;
    this.eventListener = null;
  }

  /**
   * Initialize RTM client with 2.x API
   */
  async init(uid, rtmToken) {
    if (this.isInitialized && this.rtmClient) {
      return this.rtmClient;
    }

    if (typeof window === 'undefined') {
      throw new Error('RTM can only be initialized in browser');
    }

    const AgoraRTMModule = await import('agora-rtm');
    // JavaScript SDK exports: default.RTM is the constructor class
    // RTMClient is just an interface/type, not the actual class
    const RTM = AgoraRTMModule.default?.RTM || AgoraRTMModule.RTM || AgoraRTMModule.default;

    if (!RTM || typeof RTM !== 'function') {
      throw new Error('RTM constructor not found. Available exports: ' + Object.keys(AgoraRTMModule).join(', '));
    }

    const userId = String(uid);

    // Initialize RTM client with 2.x API using constructor
    // RTM(appId, userId, rtmConfig?)
    this.rtmClient = new RTM(this.appId, userId);
    
    // Setup event listeners using addEventListener (2.x API)
    if (this.rtmClient.addEventListener) {
      this.rtmClient.addEventListener('message', (event) => {
        console.log('[RTM Service] Message event received:', event);
        
        if (this.eventHandlers.has('channelMessage')) {
          const handler = this.eventHandlers.get('channelMessage');
          
          // MessageEvent has: channelName, message (string|Uint8Array), publisher
          const messageText = typeof event.message === 'string' 
            ? event.message 
            : event.message instanceof Uint8Array
              ? new TextDecoder().decode(event.message)
              : String(event.message);
          
          handler({
            text: messageText,
            senderId: event.publisher
          });
        }
      });
      
      this.rtmClient.addEventListener('status', (event) => {
        console.log('[RTM Service] Connection state changed:', event);
      });
    } else if (this.rtmClient.on) {
      // Fallback to on() method
      this.rtmClient.on('message', (event) => {
        if (this.eventHandlers.has('channelMessage')) {
          const handler = this.eventHandlers.get('channelMessage');
          const messageText = typeof event.message === 'string' 
            ? event.message 
            : event.message instanceof Uint8Array
              ? new TextDecoder().decode(event.message)
              : String(event.message);
          
          handler({
            text: messageText,
            senderId: event.publisher
          });
        }
      });
    }
    
    // Login with token (login takes options object with token)
    await this.rtmClient.login({ token: rtmToken });

    // Store reference globally for cleanup
    if (typeof window !== 'undefined') {
      window.__rtmClientInstance__ = this.rtmClient;
    }

    this.isInitialized = true;
    return this.rtmClient;
  }

  /**
   * Store channel name (no need to create channel instance in 2.x)
   */
  async createChannel(channelName) {
    if (!this.rtmClient) {
      throw new Error('RTM client not initialized');
    }

    this.channelName = channelName;
    // Return a mock channel object for compatibility
    return {
      name: channelName,
      publish: async (message) => {
        return this.sendMessage(message);
      },
      subscribe: async () => {
        return this.subscribeChannel();
      },
      unsubscribe: async () => {
        return this.unsubscribeChannel();
      }
    };
  }

  /**
   * Subscribe to channel to receive messages (2.x)
   * In 2.x, you subscribe to Message Channels to receive messages
   */
  async subscribeChannel() {
    if (!this.rtmClient || !this.channelName) {
      throw new Error('RTM client or channel name not available');
    }

    if (this.isSubscribed) {
      return true;
    }

    try {
      // Subscribe to message channel (2.x subscribe takes channelName and optional options)
      await this.rtmClient.subscribe(this.channelName);
      this.isSubscribed = true;
      return true;
    } catch (error) {
      console.error('Error subscribing to RTM channel:', error);
      throw error;
    }
  }

  /**
   * Unsubscribe from channel (2.x)
   */
  async unsubscribeChannel() {
    if (!this.rtmClient || !this.channelName) {
      return;
    }

    if (!this.isSubscribed) {
      return;
    }

    try {
      await this.rtmClient.unsubscribe(this.channelName);
      this.isSubscribed = false;
    } catch (error) {
      console.error('Error unsubscribing from RTM channel:', error);
    }
  }

  /**
   * Join RTM channel (for compatibility - in 2.x this is subscribe)
   */
  async joinChannel() {
    return this.subscribeChannel();
  }

  /**
   * Leave RTM channel (for compatibility - in 2.x this is unsubscribe)
   */
  async leaveChannel() {
    return this.unsubscribeChannel();
  }

  /**
   * Send message to channel using publish (2.x)
   */
  async sendMessage(message) {
    if (!this.rtmClient || !this.channelName) {
      throw new Error('RTM client or channel name not available');
    }

    try {
      const messageText = typeof message === 'string' ? message : JSON.stringify(message);
      
      // Publish to message channel (2.x publish takes channelName, message, optional options)
      await this.rtmClient.publish(this.channelName, messageText);
      return true;
    } catch (error) {
      console.error('Error sending RTM message:', error);
      throw error;
    }
  }

  /**
   * Send peer-to-peer message (2.x)
   * Note: Peer messaging API in 2.x may still support sendMessageToPeer
   * but the structure might be different. This is a compatibility wrapper.
   */
  async sendPeerMessage(peerId, message) {
    if (!this.rtmClient) {
      throw new Error('RTM client not initialized');
    }

    try {
      const messageText = typeof message === 'string' ? message : JSON.stringify(message);
      
      // In 2.x, check if sendMessageToPeer still exists or use new API
      // Based on migration guide, peer messaging structure may change
      if (typeof this.rtmClient.sendMessageToPeer === 'function') {
        // Try 1.x style API first
        const messageObj = { text: messageText };
        await this.rtmClient.sendMessageToPeer(messageObj, String(peerId));
        return true;
      } else {
        // If 2.x has different API, use it here
        // This is a placeholder - check actual 2.x documentation
        throw new Error('Peer messaging API not available in this version');
      }
    } catch (error) {
      console.error('Error sending peer message:', error);
      throw error;
    }
  }

  /**
   * Register channel message handler (global in 2.x)
   */
  onChannelMessage(handler) {
    this.eventHandlers.set('channelMessage', handler);
    
    // If client is already initialized, the event listener should handle it
    if (this.rtmClient && this.eventListener) {
      // Event listener is already set up in init()
      console.log('Channel message handler registered');
    }
  }

  /**
   * Register peer message handler (global in 2.x)
   */
  onPeerMessage(handler) {
    this.eventHandlers.set('peerMessage', handler);
    
    // Update event listener to handle peer messages
    if (this.rtmClient && this.eventListener) {
      // Event listener is already set up in init()
      // For peer messages, we might need to handle them differently
      console.log('Peer message handler registered');
    }
  }

  /**
   * Remove channel event handlers
   */
  removeChannelEventHandlers() {
    this.eventHandlers.delete('channelMessage');
  }

  /**
   * Remove peer message handler
   */
  removePeerMessageHandler() {
    this.eventHandlers.delete('peerMessage');
  }

  /**
   * Get RTM client instance
   */
  getClient() {
    return this.rtmClient;
  }

  /**
   * Get channel instance (mock for compatibility)
   */
  getChannel() {
    if (!this.channelName) {
      return null;
    }
    return {
      name: this.channelName,
      publish: async (message) => {
        return this.sendMessage(message);
      },
      subscribe: async () => {
        return this.subscribeChannel();
      },
      unsubscribe: async () => {
        return this.unsubscribeChannel();
      }
    };
  }

  /**
   * Check if initialized
   */
  isInitialized() {
    return this.isInitialized && this.rtmClient !== null;
  }

  /**
   * Check if channel is subscribed (2.x equivalent of joined)
   */
  isChannelJoined() {
    return this.isSubscribed;
  }

  /**
   * Logout and cleanup
   */
  async logout() {
    try {
      if (this.channelName) {
        await this.unsubscribeChannel();
      }

      if (this.rtmClient) {
        await this.rtmClient.logout();
        this.removePeerMessageHandler();
        this.removeChannelEventHandlers();
      }

      if (typeof window !== 'undefined') {
        window.__rtmClientInstance__ = null;
      }

      this.rtmClient = null;
      this.channelName = null;
      this.isSubscribed = false;
      this.isInitialized = false;
      this.eventHandlers.clear();
      this.eventListener = null;
    } catch (error) {
      console.error('Error during RTM logout:', error);
    }
  }

  /**
   * Full cleanup
   */
  async destroy() {
    await this.logout();
  }
}

export default AgoraRTMService;

