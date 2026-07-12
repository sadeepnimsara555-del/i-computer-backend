import jwt from 'jsonwebtoken';

export default function authenticate(req,res,next){
    const header = req.header("Authorization");

        if (header == null){
            next();
        }else{
            //remove the "Bearer " from the header and get the token
            const token = header.replace("Bearer ","");
            
            jwt.verify( token, "secretkey99!!!!!",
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