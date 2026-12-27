 import express from 'express';
import mongoose from 'mongoose';
import dotenv from 'dotenv';
import dns from 'dns';

import authenticate from './middlewares/auth.js';
import apiRouter from './routers/apiRouter.js';

const app = express();

dotenv.config();
dns.setServers(['1.1.1.1', '8.8.8.8']);
const mongoDBURL = process.env.MONGODB_URL;

app.use((req, res, next) => {
    res.header("Access-Control-Allow-Origin", "*");
    res.header("Access-Control-Allow-Headers", "Origin, X-Requested-With, Content-Type, Accept, Authorization");
    res.header("Access-Control-Allow-Methods", "GET, POST, PUT, PATCH, DELETE, OPTIONS");

    if (req.method === "OPTIONS") {
        res.sendStatus(204);
        return;
    }

    next();
});

app.use((req, res, next) => {
    res.on("finish", () => {
        console.log(`${req.method} ${req.originalUrl} ${res.statusCode}`);
    });
    next();
});

try {
    await mongoose.connect(mongoDBURL, { serverSelectionTimeoutMS: 15000 });
    console.log("MongoDB connected successfully");
} catch (err) {
    console.error("MongoDB Error:");
    console.error(err);
    process.exit(1);
}

// use to plug incoming requests with JSON format
app.use(express.json({limit: "5mb"}));

app.use(authenticate);

app.use("/api", apiRouter);

const port = process.env.PORT || 3000;
app.listen(port, () => {
    console.log(`Server is running successfully on port ${port}`);
});
