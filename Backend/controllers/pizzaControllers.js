const pizza = require("../models/pizzamodels")
const { randomBytes } = require("node:crypto")

const AddPizza = async(req,res)=>{

    try{
        const name = typeof req.body.name === "string" ? req.body.name.trim() : ""
        const category = typeof req.body.category === "string" ? req.body.category.trim() : ""
        const image = typeof req.body.image === "string" ? req.body.image.trim() : ""
        const price = Number(req.body.price)
        if (!name || name.length > 120 || !category || category.length > 40 || !image || image.length > 2048 ||
            !Number.isInteger(price) || price <= 0 || price > 100000) {
            return res.status(400).json({ message: "Valid name, price, category, and image are required" })
        }
        await pizza.create({
            id: `P${randomBytes(8).toString("hex").toUpperCase()}`,
            name,
            price,
            category,
            image
        })
        return res.status(201).json(true)
    }
    catch(err){
        console.error("Pizza creation failed:", err)
        return res.status(500).json({ message: "Unable to add pizza" })
    }
}

module.exports = AddPizza
