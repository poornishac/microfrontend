import axiosInstance from "./index";

export const reportProfile = async (data) => {
  const response = await axiosInstance.put(
    `v1/networks/report-user`,
    data
  );
  return response.data;
};

