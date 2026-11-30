import type { RequestHandler } from 'express';
import { parseId } from '../../utils/parseId.js';
import { bookingService as service } from './booking.service.js';
export const create:RequestHandler = async (req,res) => {res.status(201).json({success:true,message:'Tickets booked successfully',data:await service.create(req.body,req.user!)});};
export const list:RequestHandler = async (req,res) => {res.json({success:true,message:'Bookings retrieved successfully',data:await service.list(req.user!)});};
export const getById:RequestHandler = async (req,res) => {res.json({success:true,message:'Booking retrieved successfully',data:await service.getById(parseId(req.params.id),req.user!)});};
export const cancel:RequestHandler = async (req,res) => {res.json({success:true,message:'Booking cancelled successfully',data:await service.cancel(parseId(req.params.id),req.user!)});};
