import jwt from 'jsonwebtoken';
import dotenv from 'dotenv';
import User from '../models/user.js';
dotenv.config();

export default async function authenticate(req,res,next){
    const header = req.header("Authorization");

        if (header == null){
            next();
        }else{
            const token = header.replace(/^Bearer\s+/i, "");
            jwt.verify(token, process.env.JWT_SECRET, async (err, decoded) => {
                if (err || decoded == null) {
                    res.status(401).json({message: "Invalid token"});
                    return;
                }
                try {
                    const user = await User.findById(decoded.id);
                    if (!user) {
                        res.status(401).json({message: "Invalid token"});
                        return;
                    }
                    req.user = {
                        id: user._id.toString(),
                        email: user.email,
                        isAdmin: Boolean(user.isAdmin),
                        tokenVersion: user.tokenVersion || 0,
                    };
                    if ((decoded.tokenVersion || 0) !== (user.tokenVersion || 0)) {
                        res.status(401).json({message: "Invalid or revoked token"});
                        return;
                    }
                    if (decoded.type === "refresh") {
                        res.status(401).json({message: "Refresh token cannot be used as an access token"});
                        return;
                    }
                    next();
                } catch {
                    res.status(401).json({message: "Invalid token"});
                }
            });
        }
    
}