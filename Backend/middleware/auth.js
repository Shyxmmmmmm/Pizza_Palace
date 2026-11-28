const { createHmac, timingSafeEqual } = require("node:crypto")

const TOKEN_TTL_SECONDS = { user: 60 * 60 * 24 * 7, admin: 60 * 60 * 8 }

const encode = (value) => Buffer.from(value).toString("base64url")

const tokenSecret = () => {
    const secret = process.env.JWT_SECRET
    if (!secret || secret.length < 32) {
        throw new Error("JWT_SECRET must be configured with at least 32 characters")
    }
    return secret
}

const signToken = ({ username, role }) => {
    const now = Math.floor(Date.now() / 1000)
    const header = encode(JSON.stringify({ alg: "HS256", typ: "JWT" }))
    const ttl = TOKEN_TTL_SECONDS[role]
    if (!username || !ttl) throw new Error("Cannot create a session for this identity")
    const payload = encode(JSON.stringify({ sub: username, role, iat: now, exp: now + ttl }))
    const content = `${header}.${payload}`
    const signature = createHmac("sha256", tokenSecret()).update(content).digest("base64url")
    return `${content}.${signature}`
}

const verifyToken = (token) => {
    if (typeof token !== "string" || token.length > 4096) return null
    const parts = token.split(".")
    if (parts.length !== 3) return null

    const [header, payload, signature] = parts
    const expected = createHmac("sha256", tokenSecret()).update(`${header}.${payload}`).digest()
    const received = Buffer.from(signature, "base64url")
    if (expected.length !== received.length || !timingSafeEqual(expected, received)) return null

    try {
        const metadata = JSON.parse(Buffer.from(header, "base64url").toString("utf8"))
        const claims = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"))
        if (metadata.alg !== "HS256" || metadata.typ !== "JWT" ||
            typeof claims.sub !== "string" || !claims.sub ||
            !Number.isFinite(claims.exp) || !TOKEN_TTL_SECONDS[claims.role] ||
            claims.exp <= Date.now() / 1000) return null
        return { username: claims.sub, role: claims.role }
    } catch {
        return null
    }
}

const requireAuth = (req, res, next) => {
    const [scheme, token] = (req.get("authorization") || "").split(" ")
    if (scheme !== "Bearer" || !token) {
        return res.status(401).json({ message: "Authentication required" })
    }

    try {
        const user = verifyToken(token)
        if (!user) return res.status(401).json({ message: "Invalid or expired session" })
        req.user = user
        return next()
    } catch (error) {
        console.error("Authentication configuration error:", error.message)
        return res.status(503).json({ message: "Authentication is not configured" })
    }
}

const requireRole = (...roles) => (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
        return res.status(403).json({ message: "Insufficient permissions" })
    }
    return next()
}

module.exports = { requireAuth, requireRole, signToken }
