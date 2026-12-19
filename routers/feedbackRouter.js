import express from "express";
import authenticate from "../middlewares/auth.js";
import {
    createFeedback,
    deleteFeedback,
    getFeedback,
    updateFeedback,
} from "../controllers/feedbackController.js";

const feedbackRouter = express.Router();

feedbackRouter.get("/", getFeedback);
feedbackRouter.post("/", authenticate, createFeedback);
feedbackRouter.put("/:id", authenticate, updateFeedback);
feedbackRouter.delete("/:id", authenticate, deleteFeedback);

export default feedbackRouter;
