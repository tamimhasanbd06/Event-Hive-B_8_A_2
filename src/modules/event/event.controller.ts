import type { RequestHandler } from 'express';
import AppError from '../../utils/AppError.js';
import { parseId } from '../../utils/parseId.js';
import { eventService as service } from './event.service.js';
export const create: RequestHandler = async (req,res) => { res.status(201).json({success:true,message:'Event created successfully',data:await service.create(req.body,req.user!)}); };
export const list: RequestHandler = async (req,res) => {
    const search = req.query.search;
    if (search !== undefined && typeof search !== 'string') throw new AppError(400,'Validation Error',[{field:'search',message:'Must be a string'}]);
    res.json({success:true,message:'Events retrieved successfully',data:await service.list(search)});
};
export const detail: RequestHandler = async (req,res) => { res.json({success:true,message:'Event retrieved successfully',data:await service.detail(parseId(req.params.id))}); };
export const update: RequestHandler = async (req,res) => { res.json({success:true,message:'Event updated successfully',data:await service.update(parseId(req.params.id),req.body,req.user!)}); };
export const remove: RequestHandler = async (req,res) => { res.json({success:true,message:'Event deleted successfully',data:await service.remove(parseId(req.params.id),req.user!)}); };
