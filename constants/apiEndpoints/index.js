import {SERVER_V1, SWAGGER_V1} from "./versions";

const VERSION = SERVER_V1;

const endpoints = {
  startRecording: {
    version: SWAGGER_V1,
    path: "/start-recording"
  },
  stopRecording: {
    version: SWAGGER_V1,
    path: "/stop-recording"
  },
  captureEvent: {
    version: SWAGGER_V1,
    path: "/capture-event"
  },
};

export default endpoints;


