let rtmClient = null;

export const initRtmClient = async (uid, rtm_token) => {
  if (typeof window !== 'undefined') {
    if (rtmClient) {
      try {
        await rtmClient.logout();
      } catch (err) {
        console.warn("RTM logout failed during reinit", err);
      }
    }

    const AgoraRTMModule = await import('agora-rtm');
    // JavaScript SDK exports: default.RTM is the constructor class
    // RTMClient is just an interface/type, not the actual class
    const RTM = AgoraRTMModule.default?.RTM || AgoraRTMModule.RTM || AgoraRTMModule.default;

    if (!RTM || typeof RTM !== 'function') {
      throw new Error('RTM constructor not found. Available exports: ' + Object.keys(AgoraRTMModule).join(', '));
    }

    const RTM_TOKEN = rtm_token;
    const userId = String(uid);
    
    // Initialize RTM client with 2.x API using constructor
    // RTM(appId, userId, rtmConfig?)
    rtmClient = new RTM(process.env.NEXT_PUBLIC_AGORA_APP_ID, userId);
    
    // Initialize channel handlers map before creating event listener
    rtmClient._channelHandlers = new Map();
    
    // Initialize peer message handlers
    rtmClient._peerHandlers = [];
    
    // Add event listeners using addEventListener (2.x API)
    // MessageEvent structure: { channelName, message, publisher, channelType, ... }
    if (rtmClient.addEventListener) {
      // Handle channel message events (including peer messages)
      rtmClient.addEventListener('message', (event) => {
        console.log('[RTM] Message event received:', {
          channelName: event.channelName,
          channelType: event.channelType,
          publisher: event.publisher,
          messageType: typeof event.message,
          messageLength: event.message?.length,
          hasHandlers: !!rtmClient._channelHandlers,
          registeredChannels: rtmClient._channelHandlers ? Array.from(rtmClient._channelHandlers.keys()) : [],
          hasPeerHandlers: rtmClient._peerHandlers?.length > 0
        });
        
        // Handle peer messages (channelType: 'USER')
        // In 2.x, peer messages have channelType: 'USER' and channelName is the target userId
        if (event.channelType === 'USER') {
          console.log('[RTM] Peer message detected:', {
            from: event.publisher,
            to: event.channelName,
            messageType: typeof event.message
          });
          
          if (rtmClient && rtmClient._peerHandlers && rtmClient._peerHandlers.length > 0) {
            const messageText = typeof event.message === 'string' 
              ? event.message 
              : event.message instanceof Uint8Array
                ? new TextDecoder().decode(event.message)
                : String(event.message);
            
            // Create a message object compatible with 1.x format
            // The handler expects (message, peerId) format where message has .text property
            // The message.text should be a JSON string that can be parsed
            const peerMessage = {
              text: messageText  // Keep the raw JSON string in .text property
            };
            
            // Try to parse message type for logging
            let messageType = 'unknown';
            try {
              const parsed = JSON.parse(messageText);
              messageType = parsed.type || 'unknown';
            } catch (e) {
              // Ignore parse errors for logging
            }
            
            console.log('[RTM] Calling', rtmClient._peerHandlers.length, 'peer handler(s) with message type:', messageType);
            rtmClient._peerHandlers.forEach((handler, index) => {
              try {
                // Call handler with (message, peerId) signature
                handler(peerMessage, event.publisher);
                console.log('[RTM] Peer handler', index, 'called successfully');
              } catch (err) {
                console.error('[RTM] Error in peer message handler', index, ':', err);
              }
            });
            return;
          } else {
            console.warn('[RTM] Peer message received but no handlers registered. Registered handlers:', rtmClient._peerHandlers?.length || 0);
          }
        }
        
        // Handle channel messages (channelType: 'MESSAGE' or undefined for regular channels)
        // Channel messages have channelType !== 'USER'
        const isChannelMessage = event.channelType !== 'USER' && (!event.channelType || event.channelType === 'MESSAGE');
        
        if (rtmClient && rtmClient._channelHandlers && event.channelName && isChannelMessage) {
          const handler = rtmClient._channelHandlers.get(event.channelName);
          if (handler) {
            console.log('[RTM] Found handler for channel:', event.channelName, 'from publisher:', event.publisher);
            // MessageEvent has: channelName, message (string|Uint8Array), publisher
            const messageText = typeof event.message === 'string' 
              ? event.message 
              : event.message instanceof Uint8Array
                ? new TextDecoder().decode(event.message)
                : String(event.message);
            
            // Handler signature: ({ text }, senderId)
            // The handler expects (messageObject, senderId) where messageObject has .text property
            try {
              handler({ text: messageText }, event.publisher);
              console.log('[RTM] Channel message handler called successfully');
            } catch (err) {
              console.error('[RTM] Error in channel message handler:', err);
            }
          } else {
            console.warn('[RTM] No handler registered for channel:', event.channelName);
            console.warn('[RTM] Available channels with handlers:', Array.from(rtmClient._channelHandlers.keys()));
          }
        } else if (event.channelName && !isChannelMessage && event.channelType === 'USER') {
          // This is a peer message, already handled above
          // Do nothing here
        } else {
          console.warn('[RTM] Message event not handled:', {
            hasChannelName: !!event.channelName,
            channelName: event.channelName,
            channelType: event.channelType,
            isChannelMessage: isChannelMessage,
            hasHandlers: !!rtmClient._channelHandlers,
            publisher: event.publisher
          });
        }
      });
      
      // // Handle connection state changes
      // rtmClient.addEventListener('status', (event) => {
      //   console.log('+++>> [RTM] Connection state changed:', event);
      //   if (event?.status === 'DISCONNECTED') {
      //     console.log('>>>++ RTM client disconnected', event, event?.reason );
      //   }
      // });
    } else {
      console.warn('[RTM] addEventListener not available, trying on() method');
      // Fallback to on() if addEventListener doesn't exist
      if (rtmClient.on) {
        rtmClient.on('message', (event) => {
          console.log('[RTM] Message event received (via on):', event);
          
          // Handle peer messages
          if (event.channelType === 'USER') {
            if (rtmClient && rtmClient._peerHandlers && rtmClient._peerHandlers.length > 0) {
              const messageText = typeof event.message === 'string' 
                ? event.message 
                : event.message instanceof Uint8Array
                  ? new TextDecoder().decode(event.message)
                  : String(event.message);
              
              const peerMessage = { text: messageText };
              rtmClient._peerHandlers.forEach(handler => {
                try {
                  handler(peerMessage, event.publisher);
                } catch (err) {
                  console.error('[RTM] Error in peer handler (on):', err);
                }
              });
            }
            return;
          }
          
          // Handle channel messages
          const isChannelMessage = event.channelType !== 'USER' && (!event.channelType || event.channelType === 'MESSAGE');
          if (rtmClient && rtmClient._channelHandlers && event.channelName && isChannelMessage) {
            const handler = rtmClient._channelHandlers.get(event.channelName);
            if (handler) {
              const messageText = typeof event.message === 'string' 
                ? event.message 
                : event.message instanceof Uint8Array
                  ? new TextDecoder().decode(event.message)
                  : String(event.message);
              
              try {
                handler({ text: messageText }, event.publisher);
              } catch (err) {
                console.error('[RTM] Error in channel handler (on):', err);
              }
            }
          }
        });
      }
    }
    
    // Add support for registering peer message handlers (backward compatibility)
    // In 2.x, peer messages come through the 'message' event with channelType: 'USER'
    // We need to intercept 'MessageFromPeer' registrations and route them properly
    const originalOn = rtmClient.on;
    if (originalOn || !rtmClient.on) {
      rtmClient.on = function(eventName, handler) {
        if (eventName === 'MessageFromPeer') {
          console.log('[RTM] Registering MessageFromPeer handler (will receive via message event)');
          if (!rtmClient._peerHandlers) {
            rtmClient._peerHandlers = [];
          }
          rtmClient._peerHandlers.push(handler);
          console.log('[RTM] Total peer handlers registered:', rtmClient._peerHandlers.length);
        } else if (originalOn) {
          originalOn.call(this, eventName, handler);
        } else {
          // If no original on() method, try addEventListener
          if (rtmClient.addEventListener) {
            rtmClient.addEventListener(eventName, handler);
          }
        }
      };
    }
    
    window.__rtmClientInstance__ = rtmClient;
    
    // Login with token (login takes options object with token)
    await rtmClient.login({ token: RTM_TOKEN });
    
    // Add createChannel method for backward compatibility
    rtmClient.createChannel = createChannelWrapper;

    console.log('RTM logged in userId', uid);
  }
  return rtmClient;
};

export const getRtmClient = () => {
  if (typeof window !== 'undefined' && !rtmClient) {
    throw new Error("RTM client not initialized");
  }
  return rtmClient;
};

// Compatibility wrapper for createChannel in 2.x
const createChannelWrapper = (channelName) => {
  if (!rtmClient) {
    throw new Error("RTM client not initialized");
  }

  // Use a Map to store mutable state outside the object
  const state = new Map();
  state.set('joinState', 'NOT_JOINED');
  
  // Create a proper object with writable properties using Object.create
  const channelObj = Object.create(null);
  
  // Set properties using Object.defineProperty to ensure they're writable
  Object.defineProperty(channelObj, 'name', {
    value: channelName,
    writable: false,
    enumerable: true,
    configurable: false
  });
  
  Object.defineProperty(channelObj, 'joinState', {
    get() {
      return state.get('joinState');
    },
    set(value) {
      state.set('joinState', value);
    },
    enumerable: true,
    configurable: false
  });
  
  channelObj.join = async function() {
    try {
      console.log('[RTM Channel] Subscribing to channel:', channelName);
      await rtmClient.subscribe(channelName);
      state.set('joinState', 'JOINED');
      console.log('[RTM Channel] Successfully subscribed to channel:', channelName);
      return {};
    } catch (error) {
      console.error('[RTM Channel] Error subscribing to channel:', channelName, error);
      throw error;
    }
  };
  
  channelObj.leave = async function() {
    try {
      console.log('[RTM Channel] Unsubscribing from channel:', channelName);
      await rtmClient.unsubscribe(channelName);
      state.set('joinState', 'NOT_JOINED');
      console.log('[RTM Channel] Successfully unsubscribed from channel:', channelName);
      return {};
    } catch (error) {
      console.error('[RTM Channel] Error unsubscribing from channel:', channelName, error);
      throw error;
    }
  };
  
  channelObj.sendMessage = async function({ text }) {
    try {
      console.log('[RTM Channel] Sending message to channel:', channelName, 'message length:', text?.length);
      // Publish to channel (defaults to MESSAGE channel type)
      await rtmClient.publish(channelName, text);
      console.log('[RTM Channel] Message sent successfully to channel:', channelName);
    } catch (error) {
      console.error('[RTM Channel] Error sending channel message:', error);
      throw error;
    }
  };
  
  channelObj.on = function(eventName, handler) {
    // In 2.x, event listeners are global
    // Store handlers that will be called by the global listener
    if (eventName === 'ChannelMessage') {
      if (!rtmClient._channelHandlers) {
        rtmClient._channelHandlers = new Map();
      }
      console.log('[RTM Channel] Registering ChannelMessage handler for channel:', channelName);
      rtmClient._channelHandlers.set(channelName, handler);
      console.log('[RTM Channel] Registered handlers:', Array.from(rtmClient._channelHandlers.keys()));
    }
  };
  
  channelObj.removeAllListeners = function() {
    if (rtmClient._channelHandlers) {
      rtmClient._channelHandlers.delete(channelName);
      console.log('[RTM Channel] Removed listeners for channel:', channelName);
    }
  };
  
  return channelObj;
};

export const logoutRtmClient = async () => {
  if (rtmClient) {
    const clientToCleanup = rtmClient;
    try {
      console.log('[RTM] Logging out...');
      await rtmClient.logout();
      console.log('[RTM] Logout successful');
    } catch (err) {
      console.warn("[RTM] Logout failed", err);
      // Continue with cleanup even if logout fails
    } finally {
      // Clean up channel handlers before nulling the reference
      if (clientToCleanup._channelHandlers) {
        clientToCleanup._channelHandlers.clear();
      }
      if (clientToCleanup._peerHandlers) {
        clientToCleanup._peerHandlers = [];
      }
      rtmClient = null;
      if (typeof window !== 'undefined') {
        window.__rtmClientInstance__ = null;
      }
    }
  }
};

const RtmClient = {
  init: initRtmClient,
  get: getRtmClient,
  logout: logoutRtmClient,
};

export default RtmClient;

