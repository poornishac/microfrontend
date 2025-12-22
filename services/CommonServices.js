import { extractValueFromKey } from 'src/utils/objectUtils';
import axiosInstance from './instance';
import { createApiEndpoint } from './helpers';

//to post the comments postId, parentCommentId, comment
export const commonPostMethod = async (endpoint, payload) => {
  const endPoint = createApiEndpoint(endpoint);
  const response = await axiosInstance.post(endPoint, payload);
  return extractValueFromKey(response.data, '');
};

