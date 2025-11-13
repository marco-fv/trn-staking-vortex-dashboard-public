import {ApiPromise} from "@polkadot/api";
import {getApiOptions, getLocalProvider, getPublicProvider, type NetworkName,} from "@therootnetwork/api";
import "@therootnetwork/api-types";
import BigNumber from 'bignumber.js';
import {getClientPromise, NetworkType} from "@/lib/mongodb";
import {CachedDistributionData} from '@/models/CachedDistributionData';
import { VortexDistributionData, CachedVortexDistributionData } from '@/types/vortex';

/**
 * Creates and returns a connection to a Root Network node
 * @param name - The network name or "local" for local node
 * @returns Promise<ApiPromise> - The connected API instance
 */
export async function getRootApi(name: NetworkName | "local") {
  const api = await ApiPromise.create({
    noInitWarn: true,
    ...getApiOptions(),
    ...(name === "local" ? getLocalProvider() : getPublicProvider(name, true, false)),
  });

  return api;
}

/**
 * Fetches all relevant vortex distribution data from the chain and caches it in the database.
 * If the data is already cached, it retrieves it from the database.
 * @param vtxDistributionId - The vortex distribution identifier
 * @param accountId - The account ID to fetch data for
 * @param network - The network to connect to, either "mainnet" or "porcini"
 * @param databaseName - The name of the database to use for caching
 * @returns Promise<VortexDistributionData> - All vortex distribution related data
 */
export async function getVortexDistributionData(vtxDistributionId: number, accountId: string, network: NetworkType, databaseName: string): Promise<VortexDistributionData | null> {
  try {
    const networkString = network === "porcini" ? "porcini" : "root";
    const api = await getRootApi(networkString);
    await api.isReady;
    // console.log("API is ready");
    // console.log("Connected to network: ", networkString);
    // console.log("Using account ID: ", accountId);
    // console.log("Using Vortex Distribution ID: ", vtxDistributionId);
    const status = await api.query.vortexDistribution.vtxDistStatuses(vtxDistributionId);
    if (status.toString() !== "Done" && status.toString() !== "Paying") {
      return null;
    }

    // Attempt to fetch cached cycle data from the DB
    // If no cached data exists for the cycle, fetch it from the chain
    let cycleData = await getCycleSpecificDataFromDB(vtxDistributionId, databaseName, network);
    if (!cycleData) {
      // console.log("No cycle data in DB, fetching from chain...");
      cycleData = await getCycleSpecificDataFromChain(vtxDistributionId, api, databaseName, network);
      if (!cycleData) {
        // console.log("No cycle data available");
        return null;
      }
      // Cache the data to prevent repeated chain calls next time
      await saveCachedDataToDB(vtxDistributionId, cycleData, databaseName, network);
    }

    // Fetch account specific data
    const [
      accountWorkPoints,
      accountRewardPoints
    ] = await Promise.all([
      api.query.vortexDistribution.workPoints(vtxDistributionId, accountId),
      api.query.vortexDistribution.rewardPoints(vtxDistributionId, accountId)
    ]);

    // Sometimes this can be NaN which we want to convert to 0. Not pretty but it works :)
    const totalPartnerReward =
        cycleData.totalPartnerReward && !cycleData.totalPartnerReward.isNaN()
            ? cycleData.totalPartnerReward
            : new BigNumber(0);

    // Convert the raw chain data to our interface format
    const result: VortexDistributionData = {
      feePotAssets: cycleData.feePotAssets,
      vtxVaultAssets: cycleData.vtxVaultAssets,
      assetPrices: cycleData.assetPrices,
      totalNetworkReward: cycleData.totalNetworkReward,
      totalBootstrapReward: cycleData.totalBootstrapReward,
      totalPartnerReward: totalPartnerReward,
      totalVortex: cycleData.totalVortex,
      vtxCurrentSupply: cycleData.vtxCurrentSupply,
      totalWorkPoints: cycleData.totalWorkPoints,
      totalRewardPoints: cycleData.totalRewardPoints,
      bootstrapRoot: cycleData.bootstrapRoot,
      accountWorkPoints: new BigNumber(accountWorkPoints.toString()),
      accountRewardPoints: new BigNumber(accountRewardPoints.toString()),
    };

    // console.log(result);
    await api.disconnect();
    return result;
  } catch (error) {
    console.error("Error fetching vortex distribution data:", error);
    throw error;
  }
}

// Attempt to get the cycle specific data from the database
async function getCycleSpecificDataFromDB(vtxDistributionId: number, databaseName: string, network: NetworkType): Promise<CachedVortexDistributionData | null> {
  try {
    const client = await getClientPromise(network);
    const db = client.db(databaseName);
    
    // Find the cached data for this distribution ID
    const cachedData = await db.collection('cached-distribution-data').findOne({ 
      vtxDistributionId: vtxDistributionId 
    }) as CachedDistributionData | null;

    if (!cachedData) {
      return null;
    }

    // Convert string values to BigNumber
    return {
      feePotAssets: cachedData.feePotAssets.map(asset => ({
        assetId: asset.assetId,
        balance: new BigNumber(asset.balance)
      })),
      vtxVaultAssets: cachedData.vtxVaultAssets.map(asset => ({
        assetId: asset.assetId,
        balance: new BigNumber(asset.balance),
        decimals: asset.decimals
      })),
      assetPrices: cachedData.assetPrices.map(asset => ({
          assetId: asset.assetId,
          price: new BigNumber(asset.price),
          decimals: asset.decimals
      })),
      totalNetworkReward: new BigNumber(cachedData.totalNetworkReward),
      totalBootstrapReward: new BigNumber(cachedData.totalBootstrapReward),
      totalPartnerReward: new BigNumber(cachedData.totalPartnerReward?? 0),
      totalVortex: new BigNumber(cachedData.totalVortex),
      vtxCurrentSupply: new BigNumber(cachedData.vtxCurrentSupply),
      totalWorkPoints: new BigNumber(cachedData.totalWorkPoints),
      totalRewardPoints: new BigNumber(cachedData.totalRewardPoints),
      bootstrapRoot: new BigNumber(cachedData.bootstrapRoot),
    };
  } catch (error) {
    console.error('Error fetching cached distribution data:', error);
    return null;
  }
}

// If there is no entry for this cycle in the database, attempt to fetch from the chain.
// If successful, it will update the database
async function getCycleSpecificDataFromChain(vtxDistributionId: number, api: ApiPromise, databaseName: string, network: NetworkType): Promise<CachedVortexDistributionData | null> {
  // Fetch all data in parallel
  const [
    feePotAssets,
    vtxVaultAssets,
    totalNetworkReward,
    totalBootstrapReward,
    totalPartnerReward,
    totalVortex,
    vtxCurrentSupply,
    totalWorkPoints,
    totalRewardPoints
  ] = await Promise.all([
    api.query.vortexDistribution.feePotAssetsList(vtxDistributionId),
    api.query.vortexDistribution.vtxVaultAssetsList(vtxDistributionId),
    api.query.vortexDistribution.totalNetworkReward(vtxDistributionId),
    api.query.vortexDistribution.totalBootstrapReward(vtxDistributionId),
    api.query.vortexDistribution.totalAttributionRewards(vtxDistributionId),
    api.query.vortexDistribution.totalVortex(vtxDistributionId),
    api.query.vortexDistribution.vtxTotalSupply(vtxDistributionId),
    api.query.vortexDistribution.totalWorkPoints(vtxDistributionId),
    api.query.vortexDistribution.totalRewardPoints(vtxDistributionId)
  ]);

  if (!totalVortex || totalVortex.toString() === "0") {
    return null;
  }
  const feePotAssetsJson = feePotAssets.toJSON() as Array<[number, string]>;
  const vtxVaultAssetsJson = vtxVaultAssets.toJSON() as Array<[number, string]>;

  // Fetch the decimals for all assets in the vtxVaultAssets list
  const decimalsQuery = vtxVaultAssetsJson.map(([assetId]) => {
    return api.query.assets.metadata(assetId);
  });
  const decimals: number[] = (await Promise.all(decimalsQuery)).map(d => d.toJSON().decimals as number);
  const vtxVaultAssetsWithDecimals = vtxVaultAssetsJson.map(([assetId, balance], index) => ({
    assetId,
    balance: new BigNumber(balance),
    decimals: decimals[index]
  }));

  // Fetch asset prices from MongoDB
  const client = await getClientPromise(network);
  const db = client.db(databaseName);
  const assetPricesRaw = await db.collection('asset-prices')
      .find({ vtxDistributionId: vtxDistributionId })
      .toArray();
  if (!assetPricesRaw || assetPricesRaw.length === 0) {
    console.log("No asset prices found in DB");
    return null;
  }
  console.log('Got asset prices');

  // Fetch the decimals for all assets in the asset prices list
  const assetPricesDecimalsQuery = assetPricesRaw.map((doc) => {
      return api.query.assets.metadata(doc.assetId);
  });
  const assetPricesDecimals: number[] = (await Promise.all(assetPricesDecimalsQuery)).map(metadata => {
    const json = metadata.toJSON();
    // Handle potential null/undefined and ensure decimals exists
    if (json && typeof json === 'object' && 'decimals' in json) {
      return Number(json.decimals) || 0;
    }
    return 0; // Default to 0 decimals if metadata is invalid
  });
  const assetPricesWithDecimals = assetPricesRaw.map((doc, index) => ({
      assetId: doc.assetId,
      price: new BigNumber(doc.price),
      decimals: assetPricesDecimals[index]
  }));

  // remove assets from feePotAssets that don't appear in assetPricesWithDecimals
  const assetPricesSet = new Set(assetPricesWithDecimals.map(asset => asset.assetId));
  const feePotAssetsFiltered = feePotAssetsJson.filter(([assetId]) => assetPricesSet.has(assetId));

  // Fetch total bootstrap from reward points database
  const query = [
    {
      $match: { $and:
            [
              { vtxDistributionId: vtxDistributionId },
              { "$expr" : {"$gte" : [{"$toDouble" :"$totalRewardPoints"} , 0]}}
            ]},
    },
    {
      $group: {
        _id: null,
        total: {
          $sum: {
            $convert: {
              input: '$totalRewardPoints',
              to: 'double',
              onError: 0,
              onNull: 0
            }
          }, // Ensure 'reward' is a string that represents a valid number
        },
      },
    },
  ];

  const model = db.collection('sign-effective-balances');
  const rewards = await model.aggregate(query).toArray();
  const totalBootstrap = await rewards[0]?.total;

  // Convert the raw chain data to our interface format
  return {
    feePotAssets: feePotAssetsFiltered.map(([assetId, balance]) => ({
      assetId,
      balance: new BigNumber(balance)
    })),
    assetPrices: assetPricesWithDecimals,
    vtxVaultAssets: vtxVaultAssetsWithDecimals,
    totalNetworkReward: new BigNumber(totalNetworkReward.toString()),
    totalBootstrapReward: new BigNumber(totalBootstrapReward.toString()),
    totalPartnerReward: new BigNumber(totalPartnerReward.toString() ?? 0),
    totalVortex: new BigNumber(totalVortex.toString()),
    vtxCurrentSupply: new BigNumber(vtxCurrentSupply.toString()),
    totalWorkPoints: new BigNumber(totalWorkPoints.toString()),
    totalRewardPoints: new BigNumber(totalRewardPoints.toString()),
    bootstrapRoot: new BigNumber(totalBootstrap),
  };
}

// Save the cached distribution data to the database
async function saveCachedDataToDB(vtxDistributionId: number, data: CachedVortexDistributionData, databaseName: string, network: NetworkType): Promise<void> {
  try {
    const client = await getClientPromise(network);
    const db = client.db(databaseName);
    
    // Convert BigNumber values to strings for MongoDB storage
    const dbData: CachedDistributionData = {
      vtxDistributionId,
      feePotAssets: data.feePotAssets.map(asset => ({
        assetId: asset.assetId,
        balance: asset.balance.toString()
      })),
      vtxVaultAssets: data.vtxVaultAssets.map(asset => ({
        assetId: asset.assetId,
        balance: asset.balance.toString(),
        decimals: asset.decimals
      })),
      assetPrices: data.assetPrices.map(asset => ({
          assetId: asset.assetId,
          price: asset.price.toString(),
          decimals: asset.decimals
      })),
      totalNetworkReward: data.totalNetworkReward.toString(),
      totalBootstrapReward: data.totalBootstrapReward.toString(),
      totalPartnerReward: data.totalPartnerReward.toString(),
      totalVortex: data.totalVortex.toString(),
      vtxCurrentSupply: data.vtxCurrentSupply.toString(),
      totalWorkPoints: data.totalWorkPoints.toString(),
      totalRewardPoints: data.totalRewardPoints.toString(),
      bootstrapRoot: data.bootstrapRoot.toString(),
      createdAt: new Date(),
      updatedAt: new Date()
    };

    // Upsert the data - update if exists, insert if not
    await db.collection('cached-distribution-data').updateOne(
      { vtxDistributionId },
      { $set: dbData },
      { upsert: true }
    );

    console.log(`Cached data saved for distribution ID ${vtxDistributionId}`);
  } catch (error) {
    console.error('Error saving cached distribution data:', error);
    throw error;
  }
}
