import endpoints from "../constants/apiEndpoints";

/**
 * Creates a complete API endpoint URL based on the specified endpoint key name.
 *
 * This function takes an endpoint key name and looks it up in the 'apiEndpoints' constant object,
 * which contains predefined API endpoint configurations. If the endpoint key is found, it constructs
 * the complete URL by combining the version and path from the 'apiEndpoints' object.
 *
 * @param {string} endpointKeyName - The key name for the API endpoint configuration in the 'apiEndpoints' object.
 * @returns {string} - The complete API endpoint URL.
 * @throws {Error} - If the specified 'endpointKeyName' does not exist in the 'apiEndpoints' object.
 */
export const createApiEndpoint = function (endpointKeyName) {
  // Check if the endpoint key name exists in the 'apiEndpoints' object
  if (endpoints[endpointKeyName]) {
    // Extract the version and path from the 'apiEndpoints' object
    const { version, path } = endpoints[endpointKeyName];
    // Construct the complete API endpoint URL by combining the version and path
    return `${version}${path}`;
  } else {
    // If the endpoint key name is not found, throw an error
    throw new Error("Endpoint doesn't exist");
  }
};

