const express = require("express")
const router = express.Router()
const { Addcart, Getcart ,DeleteCart ,IncreaseQty ,DecreaseQty } = require("../controllers/cartControllers")
const clearCart = require("../controllers/clearcartControllers")
const { requireAuth, requireRole } = require("../middleware/auth")

router.use(requireAuth, requireRole("user"))
router.post("/Addcart", Addcart)
router.get("/Getcart", Getcart)
router.delete("/DeleteCart/:id", DeleteCart)
router.put("/Increase/:id", IncreaseQty)
router.put("/Decrease/:id", DecreaseQty)
router.delete("/ClearCart", clearCart)

module.exports = router
