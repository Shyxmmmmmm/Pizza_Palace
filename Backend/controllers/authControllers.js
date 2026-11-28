const { randomBytes, scrypt, timingSafeEqual } = require("node:crypto")
const { promisify } = require("node:util")
const log = require("../models/logmodels")
const { signToken } = require("../middleware/auth")

const scryptAsync = promisify(scrypt)
const PASSWORD_KEY_LENGTH = 64

const hashPassword = async (password) => {
    const salt = randomBytes(16).toString("hex")
    const key = await scryptAsync(password, salt, PASSWORD_KEY_LENGTH)
    return `$scrypt$${salt}$${key.toString("hex")}`
}

const verifyPassword = async (password, storedPassword) => {
    if (!storedPassword?.startsWith("$scrypt$")) {
        return { valid: storedPassword === password, needsUpgrade: true }
    }

    const [, algorithm, salt, storedKey] = storedPassword.split("$")
    if (algorithm !== "scrypt" || !salt || !storedKey || !/^[a-f0-9]{128}$/i.test(storedKey)) {
        return { valid: false, needsUpgrade: false }
    }

    const key = await scryptAsync(password, salt, PASSWORD_KEY_LENGTH)
    const expected = Buffer.from(storedKey, "hex")
    return {
        valid: key.length === expected.length && timingSafeEqual(key, expected),
        needsUpgrade: false
    }
}

const safeEqual = (left, right) => {
    const a = Buffer.from(left || "")
    const b = Buffer.from(right || "")
    return a.length === b.length && timingSafeEqual(a, b)
}

const Login = async (req, res) => {
    try {
        const username = typeof req.body.username === "string" ? req.body.username.trim() : ""
        const password = typeof req.body.password === "string" ? req.body.password : ""
        const role = req.body.role
        if (!username || username.length > 80 || !password || password.length > 200) {
            return res.status(400).json({ message: "Username and password are required" })
        }

        if (role === "admin") {
            const adminUsername = process.env.ADMIN_USERNAME
            const adminPassword = process.env.ADMIN_PASSWORD
            if (!adminUsername || !adminPassword || !safeEqual(username, adminUsername) || !safeEqual(password, adminPassword)) {
                return res.status(401).json({ message: "Incorrect username or password" })
            }
            return res.json({ token: signToken({ username: adminUsername, role: "admin" }), username: adminUsername, role: "admin" })
        }

        if (role !== "user") return res.status(400).json({ message: "Invalid role" })
        const account = await log.findOne({ username, role: "user" })
        if (!account) return res.status(401).json({ message: "Incorrect username or password" })

        const result = await verifyPassword(password, account.password)
        if (!result.valid) return res.status(401).json({ message: "Incorrect username or password" })
        if (result.needsUpgrade) {
            account.password = await hashPassword(password)
            await account.save()
        }

        return res.json({ token: signToken({ username: account.username, role: "user" }), username: account.username, role: "user" })
    } catch (err) {
        console.error("Login failed:", err)
        return res.status(500).json({ message: "Unable to log in" })
    }
}

const Signup = async (req, res) => {
    try {
        const username = typeof req.body.username === "string" ? req.body.username.trim() : ""
        const password = typeof req.body.password === "string" ? req.body.password : ""
        if (username.length < 3 || username.length > 80 || password.length < 8 || password.length > 200) {
            return res.status(400).json({ message: "Use a username of 3–80 characters and a password of at least 8 characters" })
        }

        const exists = await log.exists({ username })
        if (exists) return res.status(409).json({ message: "Username already exists" })

        await log.create({ username, password: await hashPassword(password), role: "user" })
        return res.status(201).json({ success: true })
    } catch (err) {
        console.error("Signup failed:", err)
        return res.status(500).json({ message: "Unable to create account" })
    }
}

const GetProfile = async (req, res) => {
    try {
        const account = await log.findOne({ username: req.user.username, role: "user" }).select("username email phone")
        if (!account) return res.status(404).json({ message: "Profile not found" })
        return res.json(account)
    } catch (err) {
        console.error("Profile lookup failed:", err)
        return res.status(500).json({ message: "Unable to load profile" })
    }
}

const UpdateProfile = async (req, res) => {
    try {
        const email = typeof req.body.email === "string" ? req.body.email.trim() : ""
        const phone = typeof req.body.phone === "string" ? req.body.phone.trim() : ""
        if (email.length > 254 || phone.length > 40) return res.status(400).json({ message: "Profile field is too long" })

        const account = await log.findOneAndUpdate(
            { username: req.user.username, role: "user" },
            { $set: { email, phone } },
            { new: true, runValidators: true, projection: { username: 1, email: 1, phone: 1 } }
        )
        if (!account) return res.status(404).json({ message: "Profile not found" })
        return res.json({ success: true })
    } catch (err) {
        console.error("Profile update failed:", err)
        return res.status(500).json({ message: "Unable to update profile" })
    }
}

module.exports = { Login, Signup, GetProfile, UpdateProfile }
