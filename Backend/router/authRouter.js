const express = require("express")
const router = express.Router()
const { Login, Signup ,GetProfile,UpdateProfile} = require("../controllers/authControllers")
const { requireAuth, requireRole } = require("../middleware/auth")

router.post("/Login", Login)
router.post("/Signup", Signup)
router.get("/Profile", requireAuth, requireRole("user"), GetProfile)
router.put("/UpdateProfile", requireAuth, requireRole("user"), UpdateProfile)

module.exports = router
