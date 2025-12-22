import {useCallback, useEffect} from "react";
import {useRouter} from "next/router";

/**
 * Custom hook that listens for back button clicks using hash changes.
 * @param {Function} onBack - Callback to be invoked when the back button is clicked.
 */
function useHashBackListener(onBack) {
    const router = useRouter();
    const handleHashChange = useCallback(() => {
        // This will be called every time the hash changes
        if (window.location.hash !== "#loaded" && typeof onBack === "function") {
      onBack();
    }
  }, [onBack]);

  useEffect(() => {
    window.addEventListener("hashchange", handleHashChange, false);

    return () => {
      window.removeEventListener("hashchange", handleHashChange, false);
    };
  }, [handleHashChange]);

  //for adding the hash
  useEffect(() => {
    // Add a hash on initial load if it's not present
    if (window.location.hash === "") {
      window.location.hash = "#loaded";
    }
  }, []);
  const navigateToBackScreen = useCallback(() => {
    // if there is not hash in the url , then just go only one step back
    if (window.location.hash === "") {
      history.go(-1);
    }
    //or else go two steps back one to remove has and another to go back to previous page
    else {
      history.go(-2);
    }
  }, []);
  return { navigateToBackScreen };
}

export default useHashBackListener;

