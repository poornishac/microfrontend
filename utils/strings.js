export const divideStringByWords = (text, numberOfWords) => {
  if (!text) return { firstBlockOfWords: '', remainingWords: '' };

  let wordsArray = text.split(/\s+/);
  let firstBlockOfWords = wordsArray.slice(0, numberOfWords);
  let remainingWords = wordsArray.slice(numberOfWords, wordsArray.length);
  let result = firstBlockOfWords.join(' ');
  return {
    firstBlockOfWords: result,
    remainingWords: remainingWords.join(' '),
  };
};

export const divideStringByCharacters = (text, numberOfCharacters) => {
  if (!text) return { firstBlockOfCharacters: '', remainingCharacters: '' };

  if (text.length <= numberOfCharacters) {
    return { firstBlockOfCharacters: text, remainingCharacters: '' };
  }

  let charactersArray = text.split('');
  let firstBlockOfCharacters = charactersArray.slice(0, numberOfCharacters);
  let remainingCharacters = charactersArray.slice(
    numberOfCharacters,
    charactersArray.length
  );
  let result = firstBlockOfCharacters.join('');
  return {
    firstBlockOfCharacters: result,
    remainingCharacters: remainingCharacters.join(''),
  };
};

export function truncateText(text, maxLength) {
  try {
    return text?.length > maxLength
      ? `${text.slice(0, maxLength - 3)}...`
      : text;
  } catch (error) {
    console.error("Error while truncating text:", error);
    return text; // Return the original text in case of an error
  }
}

export const convertUnderscoresToSpaces = (inputString) => {
  if (typeof inputString !== 'string') {
    throw new Error('Input must be a string');
  }

  try {
    const stringWithSpaces = inputString.replace(/_/g, ' ');
    return stringWithSpaces;
  } catch (error) {
    throw new Error('Error converting underscores to spaces');
  }
};

export const convertSpacesToHyphens = (inputString, toLowerCase = true) => {
  try {
    if (typeof inputString !== 'string') {
      throw new Error('Input should be a string');
    }

    let convertedString = inputString.replace(/\s+/g, '-');
    
    if (toLowerCase) {
      convertedString = convertedString.toLowerCase();
    }

    return convertedString;
  } catch (error) {
    console.error('Error occurred while converting spaces to hyphens:', error.message);
    return inputString; // Return original string in case of error
  }
};

export const formatPhoneNumberPlus = (phoneNumber) => {
  // Remove all non-numeric characters except '+'
  let sanitizedNumber = phoneNumber.replace(/[^+\d]/g, '');

  // Check if it is already in the correct format: +91xxxxxxxxxx
  if (sanitizedNumber.match(/^\+91\d{10}$/)) {
    return sanitizedNumber; // Return as is
  }

  // If it starts with '+', but not '+91', extract the number after '+'
  if (sanitizedNumber.startsWith('+') && !sanitizedNumber.startsWith('+91')) {
    sanitizedNumber = sanitizedNumber.slice(1);
  }

  // If it has exactly 10 digits, prepend '+91'
  if (sanitizedNumber.length === 10) {
    return `+91${sanitizedNumber}`;
  }

  // If it starts with '91' and is 12 digits long, prepend '+'
  if (sanitizedNumber.startsWith('91') && sanitizedNumber.length === 12) {
    return `+${sanitizedNumber}`;
  }

  // Default case: Assume invalid input, normalize to '+91xxxxxxxxxx' format
  return `+91${sanitizedNumber.slice(-10)}`;
};

/**
 * Get initials from a string
 * @param {string} name - Full name or string to extract initials from
 * @param {number} [count=2] - Number of initials to extract (default is 2)
 * @returns {string} - Initials in uppercase
 */
export const getInitials = (name, count = 2) => {
  if (typeof name !== 'string' || !name.trim()) return '';

  const words = name.trim().split(/\s+/); // split by whitespace
  const initials = words
    .map(word => word[0]?.toUpperCase())
    .filter(Boolean)
    .slice(0, count)
    .join('');

  return initials;
}

// Helper function to create URL-friendly slugs
export const slugify = (text) => {
  return text
    .toString()
    .toLowerCase()
    .replace(/\s+/g, '-')           // Replace spaces with -
    .replace(/[^\w\-]+/g, '')       // Remove all non-word chars
    .replace(/\-\-+/g, '-')         // Replace multiple - with single -
    .replace(/^-+/, '')             // Trim - from start of text
    .replace(/-+$/, '');            // Trim - from end of text
}

export const isValidQuery = (query) => {
  if (!query || typeof query !== 'string') return false;
  const trimmed = query.trim();
  return trimmed.length > 0 && trimmed.length <= 100;
};

