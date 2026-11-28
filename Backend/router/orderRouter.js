const express = require("express")
const router = express.Router()
const {PlaceOrder,GetOrders,CreateOrder ,AdminOrders}= require("../controllers/orderController")
const { requireAuth, requireRole } = require("../middleware/auth")

router.post("/CreateOrder", requireAuth, requireRole("user"), CreateOrder)
router.post("/PlaceOrder", requireAuth, requireRole("user"), PlaceOrder)
router.get("/GetOrders", requireAuth, requireRole("user"), GetOrders)
router.get("/AdminOrders", requireAuth, requireRole("admin"), AdminOrders)
module.exports = router
