import express from 'express';
import argon2 from 'argon2';
import jwt from 'jsonwebtoken';
import {Users} from './Database_Connection.js';

const router = express.Router();

router.use(express.json());

const HASH_OPTIONS = {
    type: argon2.argon2d,
    memoryCost: 20480,
    timeCost: 2,
    parallelism: 1
}

export function authenticateToken(req, res, next) {
    const authorization = req.headers.authorization;
    const token = authorization?.startsWith("Bearer ")
        ? authorization.substring(7)
        : null;

    if (!token) {
        return res.status(401).json({ error: "Authentication required." });
    }

    try {
        req.user = jwt.verify(token, process.env.JWT_SECRET);
        next();
    }
    catch (error) {
        const errorMessage = error?.name === "TokenExpiredError"
            ? "Expired token."
            : "Invalid token.";
        return res.status(403).json({ error: errorMessage });
    }
}

router.post("/register", async (req, res) => {
    try {
        if (!req.body ||
            !Object.hasOwn(req.body, "firstName") ||
            !Object.hasOwn(req.body, "lastName") ||
            !Object.hasOwn(req.body, "email") ||
            !Object.hasOwn(req.body, "phone") ||
            !Object.hasOwn(req.body, "password") ||
            !Object.hasOwn(req.body, "role")
        ) {
            return res.status(400).json({ error: "Request body missing data."});
        }

        if (typeof req.body['firstName'] !== "string" ||
            typeof req.body['lastName'] !== "string" ||
            typeof req.body['email'] !== "string" ||
            typeof req.body['phone'] !== "string" ||
            typeof req.body['password'] !== "string" ||
            typeof req.body['role'] !== "string"
        ) {
            return res.status(400).json({ error: "Invalid registration fields." });
        }

        if (!["Organizer", "Attendee"].includes(req.body.role)) {
            return res.status(400).json({ error: "Invalid account role." });
        }

        const existingUser = await Users.findOne({ email: req.body['email'].toLowerCase() });

        if (existingUser){
            return res.status(409).json({error: "An account with this email already exists."});
        }

        const passwordPattern =
            /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,}$/;
        const phonePattern =
            /^[0-9]{10,15}$/;

        if (!passwordPattern.test(req.body['password'])) {
            return res.status(400).json({
                error: "Password must contain at least 8 characters, including one uppercase letter, one lowercase letter, and one number."
            });
        }

        if (!phonePattern.test(req.body['phone'])) {
            return res.status(400).json({
                error: "Phone number must be at least 10 numbers long and at most 15."
            });
        }

        const password_hash = await argon2.hash(req.body['password'], HASH_OPTIONS);

        const user = new Users({
            "firstName": req.body['firstName'],
            "lastName": req.body['lastName'],
            "email": req.body['email'].toLowerCase(),
            "phone": req.body['phone'],
            "role": req.body['role'],
            "profileImage": req.body['profileImage'] ?? "",
            "passwordHash": password_hash,
        })
        await user.save();

        console.log(`Adding user: ${JSON.stringify(user)}`)
        return res.sendStatus(201);
    }
    catch (err) {
        return res.status(500).json({ err : 'Registration failed.' });
    }
})

router.post("/login", async (req, res) => {
    try {
        if (!req.body || !Object.hasOwn(req.body, "email") || !Object.hasOwn(req.body, "password")) {
            return res.status(400).json({ error: "Request body missing data."});
        }

        const email = req.body.email.toLowerCase();
        const password = req.body.password;

        console.log(`Validating user: ${email}`)
        const user = await Users.findOne({email: email});
        if (!user) {
            return res.status(400).json({ error: "No such email." });
        }
        const valid = await argon2.verify(user.passwordHash, password)
        if (!valid) {
            return res.status(400).send({ error: "Wrong password." });
        }

        const token = jwt.sign({
            sub: user._id,
            email: user.email,
            role: user.role
        }, process.env.JWT_SECRET, { expiresIn: "1h"})

        return res.json({ token, role: user.role });
    }
    catch (err) {
        return res.status(500).json({ err : 'Authentication failed' });
    }
})

export default router;