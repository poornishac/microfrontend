/**
 * AgoraMediaService - Handles media track operations (audio/video/screen)
 */

export class AgoraMediaService {
  constructor(rtcService) {
    this.rtcService = rtcService;
    this.localVideoTrack = null;
    this.localAudioTrack = null;
    this.screenTracks = null;
  }

  /**
   * Create camera video track
   */
  async createVideoTrack(config = { encoderConfig: "360p_4" }) {
    try {
      const AgoraRTC = (await import('agora-rtc-sdk-ng')).default;
      const track = await AgoraRTC.createCameraVideoTrack(config);
      this.localVideoTrack = track;
      return track;
    } catch (error) {
      console.error('Error creating video track:', error);
      throw error;
    }
  }

  /**
   * Create microphone audio track
   */
  async createAudioTrack() {
    try {
      const AgoraRTC = (await import('agora-rtc-sdk-ng')).default;
      const track = await AgoraRTC.createMicrophoneAudioTrack();
      this.localAudioTrack = track;
      return track;
    } catch (error) {
      console.error('Error creating audio track:', error);
      throw error;
    }
  }

  /**
   * Create screen share tracks (with audio)
   */
  async createScreenShareTracks(uid, onEnded) {
    try {
      const AgoraRTC = (await import('agora-rtc-sdk-ng')).default;
      
      // Get display media stream
      const stream = await navigator.mediaDevices.getDisplayMedia({
        video: {
          width: { ideal: 1280 },
          height: { ideal: 720 },
          frameRate: { ideal: 30, max: 60 }
        },
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
          suppressLocalAudioPlayback: true
        }
      });

      // Handle stream ended event
      if (onEnded && stream.getVideoTracks()[0]) {
        stream.getVideoTracks()[0].onended = onEnded;
      }

      // Create Agora tracks from stream
      const videoTrack = stream.getVideoTracks()[0];
      const audioTrack = stream.getAudioTracks()[0];

      const agoraVideoTrack = AgoraRTC.createCustomVideoTrack({
        mediaStreamTrack: videoTrack
      });

      let agoraAudioTrack = null;
      if (audioTrack) {
        agoraAudioTrack = AgoraRTC.createCustomAudioTrack({
          mediaStreamTrack: audioTrack,
          encoderConfig: {
            AEC: true,
            ANS: true,
            AGC: true,
            stereo: false
          }
        });
      }

      const tracks = agoraAudioTrack ? [agoraVideoTrack, agoraAudioTrack] : [agoraVideoTrack];
      
      // Mark as screen share tracks
      tracks.forEach(track => {
        if (track) {
          track.isScreenShare = true;
          track.screenShareUserId = uid;
        }
      });

      this.screenTracks = tracks;
      return tracks;
    } catch (error) {
      console.error('Error creating screen share tracks:', error);
      throw error;
    }
  }

  /**
   * Publish video track
   */
  async publishVideo(track = null) {
    const videoTrack = track || this.localVideoTrack;
    if (!videoTrack) {
      throw new Error('No video track available');
    }

    try {
      await this.rtcService.publishTracks([videoTrack]);
      return true;
    } catch (error) {
      console.error('Error publishing video:', error);
      throw error;
    }
  }

  /**
   * Publish audio track
   */
  async publishAudio(track = null) {
    const audioTrack = track || this.localAudioTrack;
    if (!audioTrack) {
      throw new Error('No audio track available');
    }

    try {
      await this.rtcService.publishTracks([audioTrack]);
      return true;
    } catch (error) {
      console.error('Error publishing audio:', error);
      throw error;
    }
  }

  /**
   * Publish screen share tracks
   */
  async publishScreenShare(tracks = null) {
    const screenTracks = tracks || this.screenTracks;
    if (!screenTracks) {
      throw new Error('No screen share tracks available');
    }

    try {
      const tracksArray = Array.isArray(screenTracks) ? screenTracks : [screenTracks];
      await this.rtcService.publishScreenShareTracks(tracksArray);
      return true;
    } catch (error) {
      console.error('Error publishing screen share:', error);
      throw error;
    }
  }

  /**
   * Unpublish video track
   */
  async unpublishVideo(track = null) {
    const videoTrack = track || this.localVideoTrack;
    if (!videoTrack) {
      return;
    }

    try {
      await this.rtcService.unpublishTracks([videoTrack]);
      videoTrack.stop();
      videoTrack.close();
      if (track === this.localVideoTrack) {
        this.localVideoTrack = null;
      }
      return true;
    } catch (error) {
      console.error('Error unpublishing video:', error);
      throw error;
    }
  }

  /**
   * Unpublish audio track
   */
  async unpublishAudio(track = null) {
    const audioTrack = track || this.localAudioTrack;
    if (!audioTrack) {
      return;
    }

    try {
      await this.rtcService.unpublishTracks([audioTrack]);
      audioTrack.close();
      if (track === this.localAudioTrack) {
        this.localAudioTrack = null;
      }
      return true;
    } catch (error) {
      console.error('Error unpublishing audio:', error);
      throw error;
    }
  }

  /**
   * Unpublish screen share tracks
   */
  async unpublishScreenShare(tracks = null) {
    const screenTracks = tracks || this.screenTracks;
    if (!screenTracks) {
      return;
    }

    try {
      const tracksArray = Array.isArray(screenTracks) ? screenTracks : [screenTracks];
      await this.rtcService.unpublishScreenShareTracks(tracksArray);
      
      // Cleanup tracks
      tracksArray.forEach(track => {
        if (track) {
          track.stop();
          track.close();
        }
      });

      this.screenTracks = null;
      return true;
    } catch (error) {
      console.error('Error unpublishing screen share:', error);
      throw error;
    }
  }

  /**
   * Toggle video (create/publish or unpublish)
   */
  async toggleVideo(enabled, userUid, userService) {
    try {
      if (enabled) {
        // Enable video
        if (!this.localVideoTrack) {
          const track = await this.createVideoTrack();
          await this.publishVideo(track);
          
          // Update user in service
          if (userService) {
            userService.updateUser(userUid, {
              videoEnabled: true,
              videoTrack: track
            });
          }
        }
      } else {
        // Disable video
        if (this.localVideoTrack) {
          await this.unpublishVideo();
          
          // Update user in service
          if (userService) {
            userService.updateUser(userUid, {
              videoEnabled: false,
              videoTrack: null
            });
          }
        }
      }
      return true;
    } catch (error) {
      // Handle permission errors gracefully
      if (error?.name === 'NotAllowedError' || error?.name === 'AbortError') {
        console.warn('Video permission denied');
        return false;
      }
      throw error;
    }
  }

  /**
   * Toggle audio (create/publish or unpublish)
   */
  async toggleAudio(enabled, userUid, userService) {
    try {
      if (enabled) {
        // Enable audio
        if (!this.localAudioTrack) {
          const track = await this.createAudioTrack();
          await this.publishAudio(track);
          
          // Update user in service
          if (userService) {
            userService.updateUser(userUid, {
              audioEnabled: true,
              audioTrack: track
            });
          }
        }
      } else {
        // Disable audio
        if (this.localAudioTrack) {
          await this.unpublishAudio();
          
          // Update user in service
          if (userService) {
            userService.updateUser(userUid, {
              audioEnabled: false,
              audioTrack: null
            });
          }
        }
      }
      return true;
    } catch (error) {
      // Handle permission errors gracefully
      if (error?.name === 'NotAllowedError' || error?.name === 'AbortError') {
        console.warn('Audio permission denied');
        return false;
      }
      throw error;
    }
  }

  /**
   * Get current video track
   */
  getVideoTrack() {
    return this.localVideoTrack;
  }

  /**
   * Get current audio track
   */
  getAudioTrack() {
    return this.localAudioTrack;
  }

  /**
   * Get current screen share tracks
   */
  getScreenShareTracks() {
    return this.screenTracks;
  }

  /**
   * Cleanup all tracks
   */
  async cleanup() {
    try {
      if (this.screenTracks) {
        await this.unpublishScreenShare();
      }
      if (this.localVideoTrack) {
        await this.unpublishVideo();
      }
      if (this.localAudioTrack) {
        await this.unpublishAudio();
      }
    } catch (error) {
      console.error('Error during media cleanup:', error);
    }
  }
}

export default AgoraMediaService;
