import axiosInstance from "./index";

export const getAgoraTokenForSDK = async (discussionId, options = {}) => {
  const { device_id } = options;
  const payload = {
    session_id: discussionId
  };
  
  if (device_id) {
    payload.device_id = device_id;
  }
  
  const response = await axiosInstance.post(
    "v1/sessions/agora-generate-token",
    payload
  );
  return response.data;
};

export const getActiveRecording = async (discussionId) => {
  const response = await axiosInstance.get(`v1/sessions/agora-active-recording/${discussionId}`);
  return response.data;
};

export const checkProfanity = async (text, clientId) => {
  const response = await axiosInstance.put(
    "v1/sessions/check-text-profanity",
    {
      input_text: text,
      clientid: ""
    }
  );
  return response.data;
};

export const sendTrackingEvent = async (eventData) => {
  try {
    const response = await axiosInstance.post(
      "v1/tracking/events/capture-event",
      eventData
    );
    return response.data;
  } catch (error) {
    console.error('Error sending tracking event:', error);
    // Don't throw - fail silently for analytics events
    return null;
  }
}

  export const getSessionId = async () => {
    try {
      const response = await axiosInstance.get("v1/generate-session");
      return response;
    } catch (err) {
      console.error('Failed to get session ID:', err);
      return null;
    }

}
