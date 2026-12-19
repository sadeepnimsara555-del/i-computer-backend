import express from "express";
import authenticate from "../middlewares/auth.js";
import {createOrder, getMyOrders, getAllOrders, updateOrder, deleteOrder, updateOrderStatus} from "../controllers/orderController.js";

const orderRouter = express.Router();

orderRouter.post("/", authenticate, createOrder);
orderRouter.get("/mine", authenticate, getMyOrders);
orderRouter.get("/", authenticate, getAllOrders);
orderRouter.patch("/:id/status", authenticate, updateOrderStatus);
orderRouter.put("/:id", authenticate, updateOrder);
orderRouter.delete("/:id", authenticate, deleteOrder);

export default orderRouter;
