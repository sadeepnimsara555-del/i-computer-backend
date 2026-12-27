import nodemailer from "nodemailer";
import dotenv from "dotenv";
import Order from "../models/order.js";
import User from "../models/user.js";

dotenv.config();

const mailer = nodemailer.createTransport({
    host: "smtp.gmail.com",
    port: 587,
    secure: false,
    requireTLS: true,
    auth: {user: process.env.APP_EMAIL, pass: process.env.APP_PASSWORD},
});

async function sendStatusEmail(order) {
    if (!process.env.APP_EMAIL || !process.env.APP_PASSWORD) return;
    const items = order.items.map((item) =>
        `${item.name} (${item.productid}) x ${item.quantity} - LKR ${Number(item.price * item.quantity).toLocaleString("en-US", {minimumFractionDigits: 2})}`
    ).join("\n");
    await mailer.sendMail({
        from: process.env.APP_EMAIL,
        to: order.customerEmail,
        subject: `Order ${order.orderid} - ${order.status}`,
        text: `Order ${order.orderid}\nStatus: ${order.status}\nTotal: LKR ${Number(order.total).toLocaleString("en-US", {minimumFractionDigits: 2})}\n\n${items}`,
    });
}

async function nextOrderId() {
    const orders = await Order.find({}, {orderid: 1});
    const highest = orders.reduce((max, order) => {
        const match = /^OR(\d+)$/i.exec(order.orderid || "");
        return match ? Math.max(max, Number(match[1]) || 0) : max;
    }, 0);
    return `OR${String(highest + 1).padStart(4, "0")}`;
}

export async function createOrder(req,res) {
    if (!req.user) return res.status(401).json({message: "Unauthorized"});
    try {
        if (!Array.isArray(req.body.items) || req.body.items.length === 0) {
            return res.status(400).json({message: "Select at least one cart item"});
        }
        const invalidItem = req.body.items.some((item) =>
            !item?.productid ||
            !String(item.name || "").trim() ||
            !Number.isFinite(Number(item.price)) ||
            Number(item.price) < 0 ||
            !Number.isInteger(Number(item.quantity)) ||
            Number(item.quantity) < 1
        );
        if (invalidItem) {
            return res.status(400).json({message: "Each item requires a product, valid price and whole-number quantity of at least 1"});
        }
        const user = await User.findById(req.user.id);
        if (!user) return res.status(404).json({message: "User not found"});
        const items = req.body.items.map((item) => ({
            productid: item.productid,
            name: item.name,
            image: item.image || item.img?.[0] || "",
            price: Number(item.price),
            quantity: Number(item.quantity),
        }));
        const total = items.reduce((sum, item) => sum + item.price * item.quantity, 0);
        const order = await Order.create({
            orderid: await nextOrderId(),
            user: user._id,
            customerEmail: user.email,
            customerName: `${user.firstname || ""} ${user.lastname || ""}`.trim(),
            items,
            total,
            status: "Pending",
        });
        await sendStatusEmail(order).catch(() => {});
        res.status(201).json({message: "Order created successfully", order});
    } catch (err) {
        res.status(500).json({message: err.message});
    }
}

export async function getMyOrders(req,res) {
    if (!req.user) return res.status(401).json({message: "Unauthorized"});
    try {
        const orders = await Order.find({user: req.user.id}).sort({createdAt: -1});
        res.json(orders);
    } catch (err) {
        res.status(500).json({message: err.message});
    }
}

export async function getAllOrders(req,res) {
    if (!req.user?.isAdmin) return res.status(403).json({message: "Only admin can view all orders"});
    try {
        res.json(await Order.find().sort({createdAt: -1}));
    } catch (err) {
        res.status(500).json({message: err.message});
    }
}

export async function updateOrder(req,res) {
    if (!req.user) return res.status(401).json({message: "Unauthorized"});
    try {
        const order = await Order.findById(req.params.id);
        if (!order) return res.status(404).json({message: "Order not found"});
        const ownsOrder = String(order.user) === String(req.user.id);
        if (!req.user.isAdmin && !ownsOrder) return res.status(403).json({message: "Forbidden"});
        if (!req.user.isAdmin && order.status !== "Pending") {
            return res.status(400).json({message: "Order can only be edited before confirmation"});
        }
        if (Array.isArray(req.body.items)) {
            if (req.body.items.length === 0) return res.status(400).json({message: "Select at least one cart item"});
            const invalidItem = req.body.items.some((item) =>
                !item?.productid ||
                !String(item.name || "").trim() ||
                !Number.isFinite(Number(item.price)) ||
                Number(item.price) < 0 ||
                !Number.isInteger(Number(item.quantity)) ||
                Number(item.quantity) < 1
            );
            if (invalidItem) return res.status(400).json({message: "Each item requires a product, valid price and whole-number quantity of at least 1"});
            order.items = req.body.items.map((item) => ({
                productid: item.productid,
                name: item.name,
                image: item.image || item.img?.[0] || "",
                price: Number(item.price),
                quantity: Number(item.quantity),
            }));
            order.total = order.items.reduce((sum, item) => sum + item.price * item.quantity, 0);
        }
        await order.save();
        res.json({message: "Order updated successfully", order});
    } catch (err) {
        res.status(500).json({message: err.message});
    }
}

export async function deleteOrder(req,res) {
    if (!req.user) return res.status(401).json({message: "Unauthorized"});
    try {
        const order = await Order.findById(req.params.id);
        if (!order) return res.status(404).json({message: "Order not found"});
        const ownsOrder = String(order.user) === String(req.user.id);
        if (!req.user.isAdmin && !ownsOrder) return res.status(403).json({message: "Forbidden"});
        if (!req.user.isAdmin && order.status !== "Pending") {
            return res.status(400).json({message: "Order can only be deleted before confirmation"});
        }
        await order.deleteOne();
        res.json({message: "Order deleted successfully"});
    } catch (err) {
        res.status(500).json({message: err.message});
    }
}

export async function updateOrderStatus(req,res) {
    if (!req.user?.isAdmin) return res.status(403).json({message: "Only admin can change order status"});
    try {
        const allowed = ["Pending", "Confirmed", "Rejected", "Shipped", "Completed"];
        if (!allowed.includes(req.body.status)) return res.status(400).json({message: "Invalid status"});
        const order = await Order.findById(req.params.id);
        if (!order) return res.status(404).json({message: "Order not found"});
        order.status = req.body.status;
        await order.save();
        await sendStatusEmail(order).catch(() => {});
        res.json({message: "Order status updated", order});
    } catch (err) {
        res.status(500).json({message: err.message});
    }
}
