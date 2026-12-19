import Product from '../models/product.js';

function applyDiscount(productData) {
    const price = Number(productData.price);
    const discountPercent = Number(productData.discountPercent || 0);
    productData.labelPrice = `LKR ${price.toLocaleString("en-US", {minimumFractionDigits: 2, maximumFractionDigits: 2})}`;
    productData.discountPercent = discountPercent;
    const discountAmount = price * discountPercent / 100;
    productData.discountedPrice = Number((price - discountAmount).toFixed(2));
    return productData;
}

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
        if (!Array.isArray(req.body.img) || req.body.img.length === 0) {
            res.status(400).json({message: "At least one product image is required"});
            return;
        }
        const products = await Product.find({productid: /^PO\d+$/i}, {productid: 1});
        const lastNumber = products.reduce((highest, product) => {
            const number = Number(product.productid.replace(/^PO/i, "")) || 0;
            return Math.max(highest, number);
        }, 0);
        const productid = `PO${String(lastNumber + 1).padStart(4, "0")}`;

        const productData = applyDiscount({...req.body, productid});
        const product = new Product(productData);
        await product.save();
        res.status(200).json({message : "Product created successfully", product : product});

    }catch(err){
        res.status(500).json({message : "Error occured while getting the product", error:err});
    }

}

export async function getProductById(req,res){
    try{
        //use prams to get the productid from the url and then find the product with that productid in the database and return it to the user
        const product = await Product.findOne({productid : req.params.productid});
        if(product == null){
            res.status(404).json({message : "Product not found"});
            return;
        }
        if(!product.isAvailable && !req.user?.isAdmin){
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
            const existing = await Product.findOne({productid: req.params.productid});
            if (!existing) {
                res.status(404).json({message: "Product not found"});
                return;
            }
            const productData = applyDiscount({
                ...existing.toObject(),
                ...req.body,
                price: req.body.price != null ? req.body.price : existing.price,
                discountPercent: req.body.discountPercent != null ? req.body.discountPercent : existing.discountPercent,
            });
            delete productData._id;
            await Product.updateOne({productid : req.params.productid}, {$set: productData});
            res.status(200).json({message : "Product updated successfully"}); 
        }catch(err){
            res.status(500).json({message : "Error occured while updating the product", error:err});
        }
    }else{
        res.status(403).json({message : "Only admin can update product"});
        return;
    }
}