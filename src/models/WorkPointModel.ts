import { ObjectId } from 'mongodb';
import { BaseModel } from './BaseModel';

export interface WorkPointModel extends BaseModel {
    _id: ObjectId;
    vortexDistributionId: number;
    account: string;
    points: string;
    submitted: boolean;
}