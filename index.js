 import express from 'express';
import mongoose from 'mongoose';

import authenticate from './middlewares/auth.js';
import Student from './models/student.js';
import StudentRouter from './routers/studentRouter.js';
import userRouter from './routers/userRouter.js';
import productRouter from './routers/productRouter.js';


import dns from 'dns';
// Set the DNS servers to Google's public DNS servers due to error on dns server resolution
dns.setServers(['8.8.8.8', '8.8.4.4']);

const app = express();

//if we use name for after .net/ then it will create the database with that name if not it will create the default database with name "test"
//ex:  "mongodb+srv://sadeep:sadeep12@cluster0.nctp9qp.mongodb.net/sadeep?appName=Cluster0";  // database name is "sadeep" and if we use the default one then it will create the database with name "test"

const mongoDBURL = "mongodb+srv://sadeep:sadeep12@cluster0.nctp9qp.mongodb.net/?appName=Cluster0";



mongoose.connect(mongoDBURL)
    .then(() => {
        console.log("MongoDB connected successfully");
    })
    .catch((err) => {
        console.log("MongoDB Error:");
        console.log(err);
    });

// use to plug incoming requests with JSON format
app.use(express.json());

//use to plug incoming requests with URL encoded format
app.use(authenticate);

//use to plug the studentRouter to the application and then use it to handle the requests on /students route
app.use("/students", StudentRouter);
app.use("/users", userRouter);
app.use("/products", productRouter);




//tell to run the application express on port 3000 and call the sucess function when the server is running
app.listen(3000, ()=>{
    console.log(`Server is running successfully in 3000 port`);
    }
);
