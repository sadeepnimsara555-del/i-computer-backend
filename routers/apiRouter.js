import express from "express";
import userRouter from "./userRouter.js";
import productRouter from "./productRouter.js";

const apiRouter = express.Router();

apiRouter.use("/users", userRouter);
apiRouter.use("/products", productRouter);

export default apiRouter;
