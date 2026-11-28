const express = require("express")
const router = express.Router()
const Feedback = require("../controllers/feedbackController")
const feedback = require("../models/feedbackmodels")
const { requireAuth, requireRole } = require("../middleware/auth")
router.post("/feedback", Feedback)
router.get("/GetFeedback", requireAuth, requireRole("admin"), async(req,res)=>{
    try{
        const data = await feedback.find()
        res.send(data)
    }
    catch(err){
        console.error(err)
        res.status(500).json({ message: "Unable to load feedback" })
    }
})
module.exports = router
