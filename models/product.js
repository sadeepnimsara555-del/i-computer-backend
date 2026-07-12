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
            default: [],
            required: true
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
            required: true
        },
        img:{
            type: [String],
            required: true
        },
        isAvailable:{
            type: Boolean,
            required: true
        },
        catergory:{
            type: String,
            required: true
        }, 
        stock:{
            type: Number,
            required: true,
            default: 0
        }
})
const Product = mongoose.model("product", productSchema);

export default Product;