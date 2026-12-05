import { Router } from 'express';
import {
  createAddress,
  deleteAddress,
  listAddresses,
  updateAddress,
} from '../controllers/addressController.js';
import { requireAuth } from '../middleware/requireAuth.js';

export const addressRouter = Router();

addressRouter.use(requireAuth);

addressRouter.get('/', listAddresses);
addressRouter.post('/', createAddress);
addressRouter.patch('/:id', updateAddress);
addressRouter.delete('/:id', deleteAddress);
