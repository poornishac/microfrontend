import {useEffect, useLayoutEffect, useState} from "react";

export function useWindowSize() {
  const [size, setSize] = useState([0, 0]);
  useLayoutEffect(() => {
    function updateSize() {
      setSize([window.innerWidth, window.innerHeight]);
    }
    window.addEventListener("resize", updateSize);
    updateSize();
    return () => window.removeEventListener("resize", updateSize);
  }, []);
  return size;
}

/**
 * A custom React hook to monitor the status of the virtual keypad (keyboard) being open or closed.
 * It listens for the `resize` event and updates the keypad status accordingly.
 *
 * @returns {boolean} `true` if the virtual keypad is open, `false` if it's closed.
 */
export function useVirtualKeypadStatus() {
  const [isKeypadOpen, setIsKeypadOpen] = useState(false);

  useEffect(() => {
    /**
     * Event handler for the `resize` event.
     * Calculates the current viewport height and determines if the keypad is open or closed.
     */
    function handleResize() {
      const windowHeight = window.innerHeight;
      setIsKeypadOpen(windowHeight < prevWindowHeight);
      prevWindowHeight = windowHeight;
    }

    let prevWindowHeight = window.innerHeight;

    // Attach the event listener
    window.addEventListener("resize", handleResize);

    // Clean up the event listener when the component unmounts
    return () => {
      window.removeEventListener("resize", handleResize);
    };
  }, []);

  return isKeypadOpen;
}

