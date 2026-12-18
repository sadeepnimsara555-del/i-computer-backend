 import express from 'express';
import mongoose from 'mongoose';
import dotenv from 'dotenv';

import authenticate from './middlewares/auth.js';
import apiRouter from './routers/apiRouter.js';


import dns from 'dns';
// Set the DNS servers to Google's public DNS servers due to error on dns server resolution
dns.setServers(['8.8.8.8', '8.8.4.4']);

const app = express();

dotenv.config();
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

mongoose.connect(mongoDBURL)
    .then(() => {
        console.log("MongoDB connected successfully");
    })
    .catch((err) => {
        console.log("MongoDB Error:");
        console.log(err);
    });

// use to plug incoming requests with JSON format
app.use(express.json({limit: "5mb"}));

app.use(authenticate);

app.use("/api", apiRouter);

//tell to run the application express on port 3000 and call the sucess function when the server is running
app.listen(3000, ()=>{
    console.log(`Server is running successfully in 3000 port`);
    }
);
