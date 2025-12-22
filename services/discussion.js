import axiosInstance from "./index";

export const updateDiscussionStatus = async (data) => {
  const response = await axiosInstance.put(
    "v1/sessions/participants",
    data
  );
  return response.data;
};


