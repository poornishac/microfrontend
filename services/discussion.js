import axiosInstance from "./index";

export const updateDiscussionStatus = async (data) => {
  const response = await axiosInstance.put(
    "v1/herkey/sessions/participants",
    data
  );
  return response.data;
};

