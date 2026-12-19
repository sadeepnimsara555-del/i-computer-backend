import mongoose from 'mongoose';

const productSchema = new mongoose.Schema({
        productid:{
            type: String,
            required: true,
            unique: true
        },
        name:{
            type: String,
            required: true
        },
        altNames:{
            type: [String],
            default: []
        },
        description:{
            type: String,
            required: true
        },
        price:{
            type: Number,
            required: true  
        },
        labelPrice:{
            type: String,
            default: ""
        },
        img:{
            type: [String],
            required: true,
            validate: {
                validator: (images) => Array.isArray(images) && images.length > 0,
                message: "At least one product image is required"
            }
        },
        isAvailable:{
            type: Boolean,
            default: true
        },
        catergory:{
            type: String,
            default: "General"
        }, 
        stock:{
            type: Number,
            default: 0,
            min: 0
        },
        discountPercent:{
            type: Number,
            default: 0,
            min: 0,
            max: 100
        },
        discountedPrice:{
            type: Number,
            default: 0,
            min: 0
        }
})
const Product = mongoose.model("product", productSchema);

export default Product;