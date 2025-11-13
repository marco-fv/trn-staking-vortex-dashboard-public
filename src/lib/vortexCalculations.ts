import BigNumber from 'bignumber.js';
import {Asset, AssetPrice, AssetWithDecimals} from '@/types/vortex';

export function calculateVtxPrice(
  assets: AssetWithDecimals[],
  prices: AssetPrice[],
  vtxTotalSupply: BigNumber
): BigNumber {
  let assetValueUsd = new BigNumber(0);
  // console.log("assets: ", assets);
  // console.log("prices: ", prices);

  for (let i = 0; i < assets.length; i++) {
    const asset = assets[i];
    const priceInfo = prices.find(p => p.assetId === asset.assetId);
    
    if (priceInfo) {
      const assetValue = new BigNumber(asset.balance).times(priceInfo.price).dividedBy(new BigNumber(10).pow(asset.decimals));
      assetValueUsd = assetValueUsd.plus(assetValue);
    }
  }
  console.log("Asset value in USD: ", assetValueUsd.toString());
  console.log("VTX total supply: ", vtxTotalSupply.toString());

  // Avoid division by zero
  const vtxPrice = vtxTotalSupply.isZero() ? new BigNumber(1) : assetValueUsd.dividedBy(vtxTotalSupply);
  // round to 6 Decimal places
  return vtxPrice.decimalPlaces(6, BigNumber.ROUND_DOWN);
}

export function calculateVtx(
  feePotAssetBalances: Asset[],
  assetPrices: AssetPrice[],
  bootstrapRoot: BigNumber,
  totalPartnerReward: BigNumber,
  rootPrice: BigNumber,
  vtxPrice: BigNumber
): [BigNumber, BigNumber, BigNumber] {
  let feeVaultAssetValue = new BigNumber(0);
  
  // Calculate total value in fee pot
  for (let i = 0; i < feePotAssetBalances.length; i++) {
    const asset = feePotAssetBalances[i];
    const priceInfo = assetPrices.find(p => p.assetId === asset.assetId);
    
    if (priceInfo) {
      const decimals = priceInfo.decimals;
      const assetValue = asset.balance.times(priceInfo.price).dividedBy(new BigNumber(10).pow(decimals)).decimalPlaces(0, BigNumber.ROUND_DOWN);
      feeVaultAssetValue = feeVaultAssetValue.plus(assetValue);
    }
  }

  // Calculate Total Vortex Bootstrap value
  const sixDecimalFactor = new BigNumber(10).pow(6);
  const rootVaultValue = bootstrapRoot.times(rootPrice).dividedBy(sixDecimalFactor).decimalPlaces(0, BigNumber.ROUND_DOWN);
  console.log("Root vault value: ", rootVaultValue.toString());
  const totalVortexBootstrap = rootVaultValue.times(sixDecimalFactor).times(sixDecimalFactor).dividedBy(vtxPrice);

  // Calculate total Vortex network reward
  let totalVortexNetworkReward = feeVaultAssetValue.times(sixDecimalFactor).times(sixDecimalFactor).dividedBy(vtxPrice);
  // Total vortex tokens
  const totalVortex = totalVortexNetworkReward.plus(totalVortexBootstrap);
  // Subtract total partner reward from total network reward
  if (totalPartnerReward.isGreaterThan(0)) {
    totalVortexNetworkReward = totalVortexNetworkReward.minus(totalPartnerReward.times(sixDecimalFactor));
  }
  return [totalVortexNetworkReward, totalVortexBootstrap, totalVortex];
}

export function calculateAccountReward(
  totalVortexNetworkReward: BigNumber,
  totalVortexBootstrap: BigNumber,
  accountStakerRewardPoints: BigNumber,
  totalStakerRewardPoints: BigNumber,
  accountWorkPoints: BigNumber,
  totalWorkPoints: BigNumber
): {
  stakerPool: BigNumber;
  workpointPool: BigNumber;
  accountStakerPointPortion: BigNumber;
  accountWorkPointsPortion: BigNumber;
  accountVtxReward: BigNumber;
} {
  // Calculate pools
  const stakerPool = totalVortexBootstrap.plus(totalVortexNetworkReward.times(new BigNumber(0.3)));
  const workpointPool = totalVortexNetworkReward.times(new BigNumber(0.7));
  
  // Calculate portions
  const accountStakerPointPortion = totalStakerRewardPoints.isZero()
    ? new BigNumber(0)
    : accountStakerRewardPoints.dividedBy(totalStakerRewardPoints);
    
  const accountWorkPointsPortion = totalWorkPoints.isZero()
    ? new BigNumber(0)
    : accountWorkPoints.dividedBy(totalWorkPoints);
  
  // Calculate reward
  const accountVtxReward = accountStakerPointPortion.times(stakerPool)
    .plus(accountWorkPointsPortion.times(workpointPool));
  
  return {
    stakerPool,
    workpointPool,
    accountStakerPointPortion,
    accountWorkPointsPortion,
    accountVtxReward
  };
}

// Format the number by dividing by 10 ^ factor and rounding to x decimal places
export function formatNumber(num: BigNumber, factor: number = 0, decimalPlaces: number = 0): string {
  // Adjust by factor if provided
  const adjustedNum = factor != 0 ? num.dividedBy(new BigNumber(10).pow(factor)) : num;
  // Round to specified decimal places
  const roundedNum = adjustedNum.decimalPlaces(decimalPlaces, BigNumber.ROUND_DOWN);
  // Split into whole and decimal parts
  const parts = roundedNum.toString().split('.');
  // Format the whole number part with thousands separators
  const wholeFormatted = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  // Combine with decimal part if it exists
  return parts.length > 1 ? `${wholeFormatted}.${parts[1]}` : wholeFormatted;
}

export interface VortexCalculationResult {
  vtxPrice: string;
  totalVortexNetworkReward: string;
  totalVortexBootstrap: string;
  totalPartnerReward: string;
  totalVortex: string;
  stakerPool: string;
  workpointPool: string;
  accountStakerPointPortion: string;
  accountWorkPointsPortion: string;
  accountVtxReward: string;
  vtxCurrentSupply: string;
  accountWorkPoints: string;
  totalWorkPoints: string;
  accountStakerRewardPoints: string;
  totalStakerRewardPoints: string;
} 