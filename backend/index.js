import express, { json } from 'express'
import argon2 from 'argon2'
import cors from 'cors'
import UserTicket_Router from './UserTickets_Endpoints.js';
import {Database_Connect} from './Database_Connection.js';
const app = express();
app.use(express.json());
app.use(cors());
app.use('/UserTicket',UserTicket_Router) //router for UserTickets

const HASH_OPTIONS = {
    type: argon2.argon2d,
    memoryCost: 20480,
    timeCost: 2,
    parallelism: 1
}

const users = [];
let current_id = 0;

//Will be async when db is implemented
function findUserbyName(username) {
    const user = users.find(user => user['username'] === username)

    return user;
}

app.post("/register", async (req, res) => {
    try {
        if (!req.body || !Object.hasOwn(req.body, "username") || !Object.hasOwn(req.body, "password" || !Object.hasOwn(req.body, "email"))){
        return res.status(400).send("Request body missing data.");
        }

        const password_hash = await argon2.hash(req.body['password'], HASH_OPTIONS);

        const user = {
            'id': ++current_id,
            "username": req.body['username'],
            "password_hash": password_hash,
            "email": req.body['email']
        }
        
        console.log(`Adding user: ${JSON.stringify(user)}`)
        users.push(user);

        return res.sendStatus(201);
    }
    catch (err) {
        return res.status(500).json({ err : 'Registration failed.' });
    }
})

app.post("/login", async (req, res) => {
    try {
        if (!req.body || !Object.hasOwn(req.body, "username") || !Object.hasOwn(req.body, "password")){
        return res.status(400).send("Request body missing data.");
        }

        const {username, password} = req.body;

        console.log(`Validating user: ${username}`)
        const user = findUserbyName(username);
        if (!user){
            return res.status(400).send("No such username.");
        }

        const valid = await argon2.verify(user.password_hash, password)
        if (!valid) {
            return res.status(400).send("Wrong password.");
        }

        return res.send("Authentication succesful.");
    }
    catch (err) {
        return res.status(500).json({ err : 'Authentication failed' });
    }
})

app.listen(3000, () => {
    console.log("Server listening on http://localhost:3000");
    //Database_Connect();
});