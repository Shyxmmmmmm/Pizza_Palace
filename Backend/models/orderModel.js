const mongoose = require("mongoose")

const orderSchema = new mongoose.Schema({

    orderId: String,

    customerName: String,

    items: Array,

    totalAmount: Number,

    subtotalAmount: Number,

    paymentMethod: String,

    status: String,

    razorpayOrderId: String,

    razorpayPaymentId: String,

    cartItemIds: [String]

}, { timestamps: true })

module.exports = mongoose.model("Order", orderSchema)
