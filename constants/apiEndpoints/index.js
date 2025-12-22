import {SERVER_V1, SWAGGER_V1} from "./versions";

const VERSION = SERVER_V1;

const endpoints = {
  startRecording: {
    version: SWAGGER_V1,
    path: "herkey/sessions/start-recording"
  },
  stopRecording: {
    version: SWAGGER_V1,
    path: "herkey/sessions/stop-recording"
  },
  captureEvent: {
    version: SWAGGER_V1,
    path: "herkey/tracking/events/capture-event"
  },
};

export default endpoints;

