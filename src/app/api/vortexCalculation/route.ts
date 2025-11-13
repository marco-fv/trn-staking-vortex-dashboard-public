import { NextRequest, NextResponse } from 'next/server';
import {calculateVtxPrice, calculateVtx, calculateAccountReward, formatNumber} from '@/lib/vortexCalculations';
import { getVortexDistributionData } from '@/lib/substrate';
import BigNumber from 'bignumber.js';
import { AssetWithDecimals } from '@/types/vortex';
import {NetworkType} from "@/lib/mongodb";

export async function GET(request: NextRequest) {
  try {
    console.log('Fetching Vortex calculation data...');
    // Extract query parameters
    const searchParams = request.nextUrl.searchParams;
    const accountId = searchParams.get('accountId');
    const vtxDistributionIdRaw = searchParams.get('vtxDistributionId');
    const databaseName = searchParams.get('database') || 'mainnet-test';
    const network: NetworkType = <"porcini" | "mainnet">searchParams.get('network') || 'porcini';

    if (!accountId || !vtxDistributionIdRaw) {
      return NextResponse.json(
        { error: 'Account ID and VTX distribution ID are required' },
        { status: 400 }
      );
    }
    const vtxDistributionId = parseInt(vtxDistributionIdRaw);
    // We don't support earlier cycles as they were on the old system. Communicate this nicely to the user
    if (network === 'porcini' && vtxDistributionId < 7) {
        return NextResponse.json(
            { error: 'This dashboard only supports calculation data for distribution ID 7 or greater on Porcini' },
            { status: 400 }
        );
    }
    if (network === 'mainnet' && vtxDistributionId < 6) {
        return NextResponse.json(
            { error: 'This dashboard only supports calculation data for distribution ID 6 or greater on Mainnet' },
            { status: 400 }
        );
    }

    // Fetch vortex distribution data from the chain
    const vortexData = await getVortexDistributionData(vtxDistributionId, accountId, network, databaseName);

    if (!vortexData) {
      return NextResponse.json(
        { error: 'No data available on chain for this distribution' },
        { status: 500 }
      );
    }

    // Map the chain data to the format expected by our calculation functions
    const vtxVaultAssetBalances = vortexData.vtxVaultAssets.map((asset: AssetWithDecimals) => ({
      assetId: asset.assetId,
      balance: new BigNumber(asset.balance),
      decimals: asset.decimals
    }));
    const feePotAssetBalances = vortexData.feePotAssets.map(asset => ({
      assetId: asset.assetId,
      balance: new BigNumber(asset.balance)
    }));
    const vtxCurrentSupply = vortexData.vtxCurrentSupply;
    const accountWorkPoints = vortexData.accountWorkPoints;
    const totalWorkPoints = vortexData.totalWorkPoints;
    const accountStakerRewardPoints = vortexData.accountRewardPoints;
    const totalStakerRewardPoints = vortexData.totalRewardPoints;
    const totalPartnerReward = vortexData.totalPartnerReward;

    // Calculate VTX price
    const vtxPrice = calculateVtxPrice(
      vtxVaultAssetBalances,
      vortexData.assetPrices,
      vtxCurrentSupply
    );

    const rootPrice = vortexData.assetPrices.find(p => p.assetId === 1)?.price || new BigNumber(0);

    // Calculate VTX amounts
    const [totalVortexNetworkReward, totalVortexBootstrap, totalVortex] = calculateVtx(
      feePotAssetBalances,
      vortexData.assetPrices,
      vortexData.bootstrapRoot,
      totalPartnerReward,
      rootPrice,
      vtxPrice
    );

    // Calculate account reward
    const {
      stakerPool,
      workpointPool,
      accountStakerPointPortion,
      accountWorkPointsPortion,
      accountVtxReward
    } = calculateAccountReward(
      totalVortexNetworkReward,
      totalVortexBootstrap,
      accountStakerRewardPoints,
      totalStakerRewardPoints,
      accountWorkPoints,
      totalWorkPoints
    );

    if (vtxPrice.isZero() ) {
      return NextResponse.json(
          { error: 'No data available on chain for this distribution' },
          { status: 500 }
      );
    }
    const results = {
      vtxPrice: formatNumber(vtxPrice, 0, 6),
      totalVortexNetworkReward: formatNumber(totalVortexNetworkReward, 18, 6),
      totalVortexBootstrap: formatNumber(totalVortexBootstrap, 18, 6),
      totalPartnerReward: formatNumber(totalPartnerReward, 12, 6),
      totalVortex: formatNumber(totalVortex, 18, 6),
      stakerPool: formatNumber(stakerPool, 18, 6),
      workpointPool: formatNumber(workpointPool, 18, 6),
      accountStakerPointPortion: formatNumber(accountStakerPointPortion, -2, 6),
      accountWorkPointsPortion: formatNumber(accountWorkPointsPortion, -2, 6),
      vtxCurrentSupply: formatNumber(vtxCurrentSupply, 6, 6),
      accountWorkPoints: formatNumber(accountWorkPoints, 6, 6),
      totalWorkPoints: formatNumber(totalWorkPoints, 6, 6),
      accountStakerRewardPoints: formatNumber(accountStakerRewardPoints, 6, 6),
      totalStakerRewardPoints: formatNumber(totalStakerRewardPoints, 6, 6),
      accountVtxReward: formatNumber(accountVtxReward, 18, 6)
    };

    // console.log('Vortex calculation data:', results);

    return NextResponse.json({
      results
    });
  } catch (error) {
    console.error('Error calculating vortex data:', error);
    return NextResponse.json(
      { error: 'Failed to calculate vortex data' },
      { status: 500 }
    );
  }
}
