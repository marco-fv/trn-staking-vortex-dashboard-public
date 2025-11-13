import { ObjectId } from 'mongodb';
import { BaseModel } from './BaseModel';


export interface CachedDistributionData extends BaseModel {
    _id?: ObjectId;
    vtxDistributionId: number;
    feePotAssets: Array<{ assetId: number; balance: string }>;
    vtxVaultAssets: Array<{ assetId: number; balance: string; decimals: number }>;
    assetPrices: Array<{ assetId: number; price: string; decimals: number }>;
    totalNetworkReward: string;
    totalBootstrapReward: string;
    totalPartnerReward: string;
    totalVortex: string;
    vtxCurrentSupply: string;
    totalWorkPoints: string;
    totalRewardPoints: string;
    bootstrapRoot: string;
}