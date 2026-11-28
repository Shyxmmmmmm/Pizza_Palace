const mongoose = require("mongoose")
const cart = require("../models/cartmodels")
const pizza = require("../models/pizzamodels")

const findProduct = async ({ id, name }) => {
    if (typeof id === "string" && id.length <= 100) {
        const byCatalogId = await pizza.findOne({ id })
        if (byCatalogId) return byCatalogId
        if (mongoose.isValidObjectId(id)) {
            const byMongoId = await pizza.findById(id)
            if (byMongoId) return byMongoId
        }
    }
    if (typeof name === "string" && name.length <= 120) return pizza.findOne({ name })
    return null
}

const Addcart = async (req, res) => {
    try {
        const product = await findProduct(req.body)
        if (!product) return res.status(404).json({ message: "Menu item not found" })

        const itemId = product.id || product._id.toString()
        const existing = await cart.findOne({ owner: req.user.username, id: itemId })
        if (existing) {
            if (existing.quantity >= 50) return res.status(400).json({ message: "Maximum quantity reached" })
            existing.quantity += 1
            await existing.save()
        } else {
            await cart.create({
                owner: req.user.username,
                id: itemId,
                name: product.name,
                price: product.price,
                img: product.image,
                quantity: 1
            })
        }
        return res.json(true)
    } catch (err) {
        console.error("Add to cart failed:", err)
        return res.status(500).json({ message: "Unable to add item to cart" })
    }
}

const Getcart = async (req, res) => {
    try {
        const data = await cart.find({ owner: req.user.username }).select("id name price img quantity")
        return res.json(data)
    } catch (err) {
        console.error("Cart lookup failed:", err)
        return res.status(500).json({ message: "Unable to load cart" })
    }
}

const DeleteCart = async (req, res) => {
    try {
        const result = await cart.deleteOne({ _id: req.params.id, owner: req.user.username })
        if (!result.deletedCount) return res.status(404).json({ message: "Cart item not found" })
        return res.json(true)
    } catch (err) {
        console.error("Cart deletion failed:", err)
        return res.status(500).json({ message: "Unable to delete cart item" })
    }
}

const IncreaseQty = async (req, res) => {
    try {
        const item = await cart.findOneAndUpdate(
            { _id: req.params.id, owner: req.user.username, quantity: { $lt: 50 } },
            { $inc: { quantity: 1 } },
            { new: true }
        )
        if (!item) return res.status(404).json({ message: "Cart item not found or maximum quantity reached" })
        return res.json(true)
    } catch (err) {
        console.error("Cart quantity update failed:", err)
        return res.status(500).json({ message: "Unable to update quantity" })
    }
}

const DecreaseQty = async (req, res) => {
    try {
        const item = await cart.findOne({ _id: req.params.id, owner: req.user.username })
        if (!item) return res.status(404).json({ message: "Cart item not found" })
        if (item.quantity <= 1) await item.deleteOne()
        else {
            item.quantity -= 1
            await item.save()
        }
        return res.json(true)
    } catch (err) {
        console.error("Cart quantity update failed:", err)
        return res.status(500).json({ message: "Unable to update quantity" })
    }
}

module.exports = { Addcart, Getcart, DeleteCart, IncreaseQty, DecreaseQty }
