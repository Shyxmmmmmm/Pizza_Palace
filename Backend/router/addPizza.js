const express = require("express")
const router = express.Router()
const pizza = require("../models/pizzamodels")
const AddPizza = require("../controllers/pizzaControllers")
const { requireAuth, requireRole } = require("../middleware/auth")

router.get("/get", async (req, res) => {
    try {
        const data = await pizza.find()
        res.send(data)
    }
    catch (err) {
        console.error(err)
        res.status(500).json({ message: "Unable to load menu" })
    }
})

router.post("/AddPizza", requireAuth, requireRole("admin"), AddPizza)

router.put("/updatePizza/:id", requireAuth, requireRole("admin"), async (req, res) => {

    try {

        const name = typeof req.body.name === "string" ? req.body.name.trim() : ""
        const category = typeof req.body.category === "string" ? req.body.category.trim() : ""
        const price = Number(req.body.price)
        if (!name || name.length > 120 || !category || category.length > 40 || !Number.isInteger(price) || price <= 0 || price > 100000) {
            return res.status(400).json({ message: "Valid name, whole-number price, and category are required" })
        }

        const updated = await pizza.findOneAndUpdate(

            { id: req.params.id },

            {
                name,
                price,
                category,
            }

        )

        if (!updated) return res.status(404).json({ message: "Pizza not found" })
        res.json(true)

    }

    catch (err) {

        console.error(err)
        res.status(500).json({ message: "Unable to update pizza" })

    }

})

module.exports = router
