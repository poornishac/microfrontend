/**
 * useAgoraMeeting - Main React hook for Agora meeting
 */

import { useState, useEffect, useRef, useCallback } from 'react';
import { createAgoraService, getAgoraService } from '../services/agora';

export function useAgoraMeeting(tokenData, dispatch, callbacks = {}) {
  const [service, setService] = useState(null);
  const [users, setUsers] = useState([]);
  const [connectionState, setConnectionState] = useState('disconnected');
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);
  const serviceRef = useRef(null);

  // Initialize service
  useEffect(() => {
    if (!serviceRef.current && dispatch) {
      const agoraService = createAgoraService(dispatch, {
        ...callbacks,
        onUsersChange: (users) => {
          setUsers([...users]);
        },
        onConnectionChange: (state) => {
          setConnectionState(state);
        }
      });
      serviceRef.current = agoraService;
      setService(agoraService);
    }

    return () => {
      if (serviceRef.current) {
        serviceRef.current.leave();
        serviceRef.current = null;
      }
    };
  }, [dispatch]);

  // Join meeting when token data is available
  useEffect(() => {
    const joinMeeting = async () => {
      if (!service || !tokenData || !tokenData.channel) {
        return;
      }

      setLoading(true);
      setError(null);

      try {
        await service.join(tokenData);
        setConnectionState('connected');
        
        // Subscribe to user updates
        const updateUsers = () => {
          setUsers(service.getUsers());
        };
        
        // Poll for user updates (will be replaced with event-based updates)
        const interval = setInterval(updateUsers, 500);
        
        return () => clearInterval(interval);
      } catch (err) {
        console.error('Error joining meeting:', err);
        setError(err);
        setConnectionState('error');
      } finally {
        setLoading(false);
      }
    };

    joinMeeting();
  }, [service, tokenData]);

  // Toggle video
  const toggleVideo = useCallback(async (enabled) => {
    if (!service) return;
    try {
      await service.toggleVideo(enabled);
      setUsers(service.getUsers());
    } catch (err) {
      console.error('Error toggling video:', err);
      throw err;
    }
  }, [service]);

  // Toggle audio
  const toggleAudio = useCallback(async (enabled) => {
    if (!service) return;
    try {
      await service.toggleAudio(enabled);
      setUsers(service.getUsers());
    } catch (err) {
      console.error('Error toggling audio:', err);
      throw err;
    }
  }, [service]);

  // Toggle screen share
  const toggleScreenShare = useCallback(async (enabled) => {
    if (!service) return;
    try {
      await service.toggleScreenShare(enabled);
      setUsers(service.getUsers());
    } catch (err) {
      console.error('Error toggling screen share:', err);
      throw err;
    }
  }, [service]);

  // Send chat message
  const sendChatMessage = useCallback(async (message, isQuotedMessage = false) => {
    if (!service) return;
    try {
      await service.sendChatMessage(message, isQuotedMessage);
    } catch (err) {
      console.error('Error sending chat message:', err);
      throw err;
    }
  }, [service]);

  // Raise hand
  const raiseHand = useCallback(async () => {
    if (!service) return;
    try {
      await service.raiseHand();
      setUsers(service.getUsers());
    } catch (err) {
      console.error('Error raising hand:', err);
      throw err;
    }
  }, [service]);

  // Lower hand
  const lowerHand = useCallback(async () => {
    if (!service) return;
    try {
      await service.lowerHand();
      setUsers(service.getUsers());
    } catch (err) {
      console.error('Error lowering hand:', err);
      throw err;
    }
  }, [service]);

  // Leave meeting
  const leave = useCallback(async () => {
    if (!service) return;
    try {
      await service.leave();
      setConnectionState('disconnected');
      setUsers([]);
    } catch (err) {
      console.error('Error leaving meeting:', err);
      throw err;
    }
  }, [service]);

  return {
    service,
    users,
    connectionState,
    error,
    loading,
    toggleVideo,
    toggleAudio,
    toggleScreenShare,
    sendChatMessage,
    raiseHand,
    lowerHand,
    leave,
    isInitialized: service?.isInitialized() || false,
    localUid: service?.getLocalUid() || null
  };
}

export default useAgoraMeeting;
