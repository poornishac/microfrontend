import { configureStore } from "@reduxjs/toolkit";
import agoraDiscussionSlice from "./slices/agoraDiscussionSlice";
import { isDevEnvironment } from "src/helpers";
import { logger } from "redux-logger";

const middleware = (getDefaultMiddleware) =>
	isDevEnvironment() ? getDefaultMiddleware().concat(logger) : getDefaultMiddleware();

export const store = configureStore({
    reducer: {
        agoraDiscussion: agoraDiscussionSlice,
    },
    middleware: middleware,
});

