/**
 * Extracts the value of a specified key from an input object.
 *
 * This function takes an input object and an optional key argument (default value is "body").
 * It searches for the specified key in the input object and returns its value if found.
 *
 * @param {Object} inputObject - The input object from which to extract the value.
 * @param {string} [key="body"] - The key to search for in the input object. Default is "body".
 * @returns {*} - The value of the specified key in the input object.
 * @throws {Error} - If the input object is null or undefined, or if the specified key is not found.
 */
export function extractValueFromKey(inputObject, key = 'body') {
  // Check if the input object is null or undefined
  if (!inputObject) {
    throw new Error('Input object is null or undefined.');
  }

  // Check if the specified key exists in the input object
  if (key != '') {
    if (inputObject.hasOwnProperty(key)) {
      // Return the value of the specified key
      return inputObject[key];
    } else {
      // If the key is not found, throw an error with a helpful message
      throw new Error(`Key '${key}' not found in the input object.`);
    }
  } else {
    return inputObject;
  }
}

