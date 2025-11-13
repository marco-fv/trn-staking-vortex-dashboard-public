import BigNumber from 'bignumber.js';

export interface Asset {
  assetId: number;
  balance: BigNumber;
}

export interface AssetWithDecimals extends Asset {
  decimals: number;
}

export interface AssetPrice {
  assetId: number;
  price: BigNumber;
  decimals: number;
}

export interface VortexDistributionData {
  feePotAssets: Asset[];
  vtxVaultAssets: AssetWithDecimals[];
  assetPrices: AssetPrice[];
  totalNetworkReward: BigNumber;
  totalBootstrapReward: BigNumber;
  totalPartnerReward: BigNumber;
  totalVortex: BigNumber;
  vtxCurrentSupply: BigNumber;
  totalWorkPoints: BigNumber;
  totalRewardPoints: BigNumber;
  bootstrapRoot: BigNumber;
  accountWorkPoints: BigNumber;
  accountRewardPoints: BigNumber;
}

export interface CachedVortexDistributionData {
  feePotAssets: Asset[];
  vtxVaultAssets: AssetWithDecimals[];
  assetPrices: AssetPrice[];
  totalNetworkReward: BigNumber;
  totalBootstrapReward: BigNumber;
  totalVortex: BigNumber;
  totalPartnerReward: BigNumber;
  vtxCurrentSupply: BigNumber;
  totalWorkPoints: BigNumber;
  totalRewardPoints: BigNumber;
  bootstrapRoot: BigNumber;
} 