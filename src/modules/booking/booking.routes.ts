import { Router } from 'express';

import { authenticate } from '../../middleware/auth.middleware.js';

import validateRequest from '../../middleware/validate.middleware.js';

import { createBookingSchema } from './booking.validation.js';
import * as controller from './booking.controller.js';
const router = Router();
router.use(authenticate);
router.post('/',validateRequest(createBookingSchema),controller.create);
router.get('/',controller.list);
router.get('/:id',controller.getById);
router.patch('/:id/cancel',controller.cancel);
export default router;
