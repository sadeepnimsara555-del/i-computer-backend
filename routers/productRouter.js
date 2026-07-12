import express from 'express';
import { createProduct, getAllProducts, deleteProduct,getProductById,updateProduct} from '../controllers/productController.js';

const productRouter = express.Router();

productRouter.post('/', createProduct);
productRouter.get('/', getAllProducts);

//we use all paras id request in last of the routing because if we use search or any other request with paras id then it will be considered as a productid and it will not work properly so we use all paras id request in last of the routing
productRouter.get('/:productid', getProductById);
productRouter.delete('/:productid', deleteProduct);
productRouter.put('/:productid', updateProduct);

export default productRouter;