import mongoose from "mongoose";

const orderItemSchema = new mongoose.Schema({
    productid: {type: String, required: true},
    name: {type: String, required: true},
    image: {type: String, default: ""},
    price: {type: Number, required: true},
    quantity: {type: Number, required: true, min: 1},
}, {_id: false});

const orderSchema = new mongoose.Schema({
    orderid: {type: String, required: true, unique: true},
    user: {type: mongoose.Schema.Types.ObjectId, ref: "user", required: true},
    customerEmail: {type: String, required: true},
    customerName: {type: String, default: ""},
    items: {type: [orderItemSchema], required: true},
    total: {type: Number, required: true, min: 0},
    status: {
        type: String,
        enum: ["Pending", "Confirmed", "Rejected", "Shipped", "Completed"],
        default: "Pending",
    },
}, {timestamps: true});

export default mongoose.model("order", orderSchema);
