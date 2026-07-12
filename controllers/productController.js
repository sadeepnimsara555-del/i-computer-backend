import Product from '../models/product.js';


export async function createProduct(req,res){
    if(req.user==null){
        res.status(401).json({message : "Unauthorized"});
        return;
    }
    if(!req.user.isAdmin){
        res.status(403).json({message : "Only admin can get product"});
        return;
    }

    try{

        const exisitproducts = await Product.findOne({productid : req.body.productid});

        if (exisitproducts){
            res.status(404).json({message : "Product is already exist"});
            return;
        }

        const prodeuct = new Product(req.body);
        await prodeuct.save();
        res.status(200).json({message : "Product created successfully", product : prodeuct});

    }catch(err){
        res.status(500).json({message : "Error occured while getting the product", error:err});
    }

}

export async function getProductById(req,res){
    if(req.user==null){
        res.status(401).json({message : "Unauthorized"});
        return;
    }
    try{
        //use prams to get the productid from the url and then find the product with that productid in the database and return it to the user
        const product = await Product.findOne({productid : req.params.productid});
        if(product == null){
            res.status(404).json({message : "Product not found"});
            return;
        }
        if(!product.isAvailable&& !req.user.isAdmin){
            res.status(404).json({message : "Product is not available"});
            return;
        }
        else{
                res.json(product);
        }
    }catch(err){
        res.status(500).json({message : "Error occured while getting the product", error:err});
    }
}

export async function getAllProducts(req,res){

    try{

        if(req.user!=null && req.user.isAdmin){
            const products = await Product.find();
            res.json(products);
        }else{
            const products = await Product.find({isAvailable: true});
            res.json(products);
        }

    }catch(err){
        res.status(500).json({message : "Error occured while getting the products", error:err});
    }
}


export async function deleteProduct(req,res){
    if(req.user!=null && req.user.isAdmin){
        try{

            const product = await Product.findOneAndDelete({productid : req.params.productid});
            if(product == null){
                res.status(404).json({message : "Product not found"});
                return;
            }else{
                await Product.deleteOne({productid : req.params.productid});
                res.status(200).json({message : "Product deleted successfully"});
            }

        }catch(err){
            res.status(500).json({message : "Error occured while deleting the product", error:err});
        }
    }else{
        res.status(403).json({message : "Only admin can delete product"});
        return;
    }
}


export async function updateProduct(req,res){
    if(req.user!=null && req.user.isAdmin){
        try{
            if(req.body.productid!=null){
                res.status(400).json({message : "Product id cannot be updated"});
                return;
            }
            //use prams to get the productid from the url and then find the product with that productid in the database and update it with the new data from the request body
            await Product.updateOne({productid : req.params.productid}, req.body);
            res.status(200).json({message : "Product updated successfully"}); 
        }catch(err){
            res.status(500).json({message : "Error occured while updating the product", error:err});
        }
    }else{
        res.status(403).json({message : "Only admin can update product"});
        return;
    }
}