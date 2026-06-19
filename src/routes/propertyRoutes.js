import { Router } from 'express';
import {
  getProperties,
  getAllPropertiesAdmin,
  getProperty,
  createProperty,
  updateProperty,
  deleteProperty,
} from '../controllers/propertyController.js';
import { protect } from '../middleware/auth.js';
import { upload } from '../middleware/upload.js';

const router = Router();

router.get('/', getProperties);
router.get('/admin/all', protect, getAllPropertiesAdmin);
router.get('/:id', getProperty);
router.post('/', protect, upload.array('images', 3), createProperty);
router.put('/:id', protect, upload.array('images', 3), updateProperty);
router.delete('/:id', protect, deleteProperty);

export default router;
