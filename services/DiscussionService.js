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
    "v1/herkey/sessions/agora-generate-token",
    payload
  );
  return response.data;
};

export const getActiveRecording = async (discussionId) => {
  const response = await axiosInstance.get(`v1/herkey/sessions/agora-active-recording/${discussionId}`);
  return response.data;
};

export const checkProfanity = async (text, clientId) => {
  const response = await axiosInstance.put(
    "v1/herkey/sessions/check-text-profanity",
    {
      input_text: text,
      clientid: "9732a38ebf1a0aeaee74efe5e64acfd310144717233c3407377f34d0c2d6af28"
    }
  );
  return response.data;
};

export const sendTrackingEvent = async (eventData) => {
  try {
    const response = await axiosInstance.post(
      "v1/herkey/tracking/events/capture-event",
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
      const response = await axiosInstance.get("v1/herkey/generate-session");
      return response;
    } catch (err) {
      console.error('Failed to get session ID:', err);
      return null;
    }
}