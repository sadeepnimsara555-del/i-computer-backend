import User from '../models/user.js';
import bcrypt from 'bcrypt';
import jwd from 'jsonwebtoken';
import dotenv from 'dotenv';
dotenv.config();

export async function createUser(req,res){

    try{
        const user = await User.findOne({email:req.body.email});

        if(user != null){
            res.json({message : "User already exists"});
            return;
        }
        // Hash the password before saving it to the database
        const PWhash = await bcrypt.hash(req.body.password, 10);


        const newUser = new User({
            email : req.body.email,
            firstname : req.body.firstname,
            lastname : req.body.lastname,
            password : PWhash,
        })

        await newUser.save();
        res.json({message : `User ${newUser.firstname} created successfully`});


    }catch(err){
        res.json({message : err.message})
    }
}

export async function loginUser(req,res){

    try{

        const email = req.body.email;
        const password = req.body.password;

        if(email==null|| password==null){
            
           // res.json({message: "Email and password are required"});
           // we must use status to identify the error so if  sucess 200 range , if user details not correct 400 rage ,if server side error 500 range
            res.status(400).json({message: "Email and password are required"});
            return;
        }
        const user = await User.findOne({email : email});

        if(user==null){

            res.status(404).json({message : `user with email ${email} not  found`});
            return;

        }

        const isPWvalid = bcrypt.compareSync(password, user.password);

        if(!isPWvalid){
            res.status(401).json({message : "Invalid password"});
            return;
        }else{

            if(user.isBlocked){
                res.status(403).json({message : "User account is blocked"});
                return;
            }

            //create the jwt token with the user details and send it to the client
            const token = jwd.sign(
                {
                    email: user.email,
                    firstname: user.firstname,
                    lastname: user.lastname,
                    isAdmin: user.isAdmin,
                    isBlocked : user.isBlocked,
                    isEmailVerified : user.isEmailVerified,
                    image : user.image
                },
                process.env.JWT_SECRET // Replace with your own secret key
            )

            res.json({
                message : `User ${user.firstname} logged in successfully`,
                token : token,
                user : {
                    email : user.email,
                    firstname : user.firstname,
                    lastname : user.lastname,
                    isAdmin : user.isAdmin
                }
            });
            return;
        }

    }catch(err){
        res.status(500).json({message: err.message});
    }
}
