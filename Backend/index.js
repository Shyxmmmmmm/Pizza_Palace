const express = require("express")
const cors = require("cors")
const mongoose = require("mongoose")
const app = express()
const dns = require("dns")
app.use(cors())
app.use(express.json({ limit: "20kb" }))
require("dotenv").config()
if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
  throw new Error("Set JWT_SECRET to a random value with at least 32 characters")
}
if (!process.env.ADMIN_USERNAME || !process.env.ADMIN_PASSWORD) {
  console.warn("Admin login is disabled until ADMIN_USERNAME and ADMIN_PASSWORD are configured")
}
dns.setServers(["8.8.8.8", "1.1.1.1"])
const insertData = require("./insertData")

const authRoutes = require("./router/authRouter")
const feedbackRouter = require("./router/feedbackRouter")
const cartRouter = require("./router/cartRouter")
const pizzaRouter = require("./router/addPizza")
const orderRouter = require("./router/orderRouter")

app.use(feedbackRouter)
app.use(authRoutes)
app.use(cartRouter)
app.use(pizzaRouter)
app.use(orderRouter)

mongoose.connect(process.env.MONGO_URL)
  .then(async () => {
    console.log("Db connected")
    await insertData()
  })
  .catch((err) => {
    console.log("Db Not Connected")
    console.error(err)
  })

app.listen(3000, () => {
  console.log("Server Started...")
})
