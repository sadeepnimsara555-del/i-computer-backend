import jwt from 'jsonwebtoken';
import dotenv from 'dotenv';
dotenv.config();

export default function authenticate(req,res,next){
    const header = req.header("Authorization");

        if (header == null){
            next();
        }else{
            //remove the "Bearer " from the header and get the token
            const token = header.replace("Bearer ","");
            
            jwt.verify( token, process.env.JWT_SECRET,
                (err, decoded)=>{

                    if(decoded==null){
                        res.status(401).json({message : "Invalid token"});
                        return;
                    }else{
                        //decoded user details to user
                        req.user = decoded;
                        next();
                    }
                }
            )
        }
    
}