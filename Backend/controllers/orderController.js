const { createHmac, randomBytes, timingSafeEqual } = require("node:crypto")
const Order = require("../models/orderModel")
const Cart = require("../models/cartmodels")
const Razorpay = require("razorpay")

const DELIVERY_FEE = 40
const TAX_RATE = 0.05

const getRazorpay = () => {
    if (!process.env.RAZORPAY_KEY_ID || !process.env.RAZORPAY_SECRET) {
        throw new Error("Razorpay is not configured")
    }
    return new Razorpay({ key_id: process.env.RAZORPAY_KEY_ID, key_secret: process.env.RAZORPAY_SECRET })
}

const readCart = async (username, cartItemId) => {
    const filter = { owner: username }
    if (cartItemId) filter._id = cartItemId
    const rows = await Cart.find(filter)
    const items = rows.map((item) => ({
        cartItemId: item._id.toString(),
        id: item.id,
        name: item.name,
        price: item.price,
        img: item.img,
        quantity: item.quantity
    }))
    const subtotal = items.reduce((total, item) => total + item.price * item.quantity, 0)
    const totalAmount = subtotal + (items.length ? DELIVERY_FEE + Math.floor(subtotal * TAX_RATE) : 0)
    return { items, subtotal, totalAmount }
}

const makeOrderId = () => `#PP${Date.now()}${randomBytes(2).toString("hex")}`

const CreateOrder = async (req, res) => {
    try {
        const { items, subtotal, totalAmount } = await readCart(req.user.username, req.body.cartItemId)
        if (!items.length) return res.status(400).json({ message: "Your cart is empty" })
        const razorpay = getRazorpay()
        const razorpayOrder = await razorpay.orders.create({
            amount: totalAmount * 100,
            currency: "INR",
            receipt: `pp_${Date.now()}_${randomBytes(4).toString("hex")}`,
            notes: { username: req.user.username }
        })

        await Order.create({
            orderId: makeOrderId(),
            customerName: req.user.username,
            items,
            subtotalAmount: subtotal,
            totalAmount,
            paymentMethod: "UPI",
            status: "Payment Pending",
            razorpayOrderId: razorpayOrder.id,
            cartItemIds: items.map((item) => item.cartItemId)
        })
        return res.json({ id: razorpayOrder.id, amount: razorpayOrder.amount, currency: razorpayOrder.currency, totalAmount })
    } catch (err) {
        console.error("Unable to create payment order:", err)
        return res.status(err.message === "Razorpay is not configured" ? 503 : 500).json({ message: "Unable to start payment" })
    }
}

const AdminOrders = async (req, res) => {
    try {
        const data = await Order.find({ status: { $ne: "Payment Pending" } }).sort({ createdAt: -1 })
        return res.json(data)
    } catch (err) {
        console.error("Unable to load admin orders:", err)
        return res.status(500).json({ message: "Unable to load orders" })
    }
}

const clearOrderedItems = async (username, cartItemIds) => {
    try {
        await Cart.deleteMany({ owner: username, _id: { $in: cartItemIds } })
    } catch (err) {
        console.error("Order saved, but cart cleanup failed:", err)
    }
}

const PlaceOrder = async (req, res) => {
    try {
        if (req.body.paymentMethod === "Cash On Delivery") {
            const { items, subtotal, totalAmount } = await readCart(req.user.username, req.body.cartItemId)
            if (!items.length) return res.status(400).json({ message: "Your cart is empty" })

            const order = await Order.create({
                orderId: makeOrderId(),
                customerName: req.user.username,
                items,
                subtotalAmount: subtotal,
                totalAmount,
                paymentMethod: "Cash On Delivery",
                status: "Preparing",
                cartItemIds: items.map((item) => item.cartItemId)
            })
            await clearOrderedItems(req.user.username, order.cartItemIds)
            return res.status(201).json({ success: true, orderId: order.orderId })
        }

        const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body
        if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
            return res.status(400).json({ message: "Payment verification details are required" })
        }
        const expected = createHmac("sha256", process.env.RAZORPAY_SECRET || "")
            .update(`${razorpay_order_id}|${razorpay_payment_id}`).digest()
        const received = Buffer.from(razorpay_signature, "hex")
        if (!expected.length || expected.length !== received.length || !timingSafeEqual(expected, received)) {
            return res.status(400).json({ message: "Payment signature is invalid" })
        }

        const pending = await Order.findOne({
            razorpayOrderId: razorpay_order_id,
            customerName: req.user.username,
            status: "Payment Pending"
        })
        if (!pending) return res.status(404).json({ message: "Pending payment order not found" })

        const razorpay = getRazorpay()
        let payment = await razorpay.payments.fetch(razorpay_payment_id)
        if (payment.order_id === razorpay_order_id && payment.status === "authorized") {
            payment = await razorpay.payments.capture(razorpay_payment_id, pending.totalAmount * 100, "INR")
        }
        if (payment.order_id !== razorpay_order_id || payment.status !== "captured" ||
            payment.amount !== pending.totalAmount * 100 || payment.currency !== "INR") {
            return res.status(400).json({ message: "Payment is not captured for this order" })
        }

        const order = await Order.findOneAndUpdate(
            { _id: pending._id, status: "Payment Pending" },
            { $set: { status: "Preparing", razorpayPaymentId: razorpay_payment_id } },
            { new: true }
        )
        if (!order) return res.status(409).json({ message: "This payment was already processed" })
        await clearOrderedItems(req.user.username, order.cartItemIds)
        return res.status(201).json({ success: true, orderId: order.orderId })
    } catch (err) {
        console.error("Unable to place order:", err)
        return res.status(500).json({ message: "Unable to place order" })
    }
}

const GetOrders = async (req, res) => {
    try {
        const data = await Order.find({ customerName: req.user.username, status: { $ne: "Payment Pending" } }).sort({ createdAt: -1 })
        return res.json(data)
    } catch (err) {
        console.error("Unable to load orders:", err)
        return res.status(500).json({ message: "Unable to load orders" })
    }
}

module.exports = { PlaceOrder, GetOrders, CreateOrder, AdminOrders }
