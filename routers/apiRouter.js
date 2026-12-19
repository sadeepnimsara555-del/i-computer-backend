import express from "express";
import userRouter from "./userRouter.js";
import productRouter from "./productRouter.js";
import orderRouter from "./orderRouter.js";
import feedbackRouter from "./feedbackRouter.js";

const apiRouter = express.Router();

apiRouter.use("/users", userRouter);
apiRouter.use("/products", productRouter);
apiRouter.use("/orders", orderRouter);
apiRouter.use("/feedback", feedbackRouter);

export default apiRouter;
