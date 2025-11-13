import { MongoClient } from 'mongodb';

export type NetworkType = "porcini" | "mainnet";

function getMongoUri(network: NetworkType): string {
  const uriKey = network === "mainnet"? "MONGODB_URI_MAINNET" : "MONGODB_URI_PORCINI";
  const uri = process.env[uriKey];
  
  if (!uri) {
    throw new Error(`Please add your MongoDB URI (${uriKey}) to .env`);
  }
  
  return uri;
}

const options = {};

// Cache for network-specific client promises
const clientPromiseCache: Record<NetworkType, Promise<MongoClient>> = {} as Record<NetworkType, Promise<MongoClient>>;

export function getClientPromise(network: NetworkType): Promise<MongoClient> {
  if (network in clientPromiseCache) {
    return clientPromiseCache[network];
  }

  const uri = getMongoUri(network);
  let client: MongoClient;

  if (process.env.NODE_ENV === 'development') {
    // In development mode, use a global variable so that the value
    // is preserved across module reloads caused by HMR (Hot Module Replacement).
    const globalWithMongo = global as typeof globalThis & {
      _mongoClientPromises?: Record<NetworkType, Promise<MongoClient>>;
    };

    if (!globalWithMongo._mongoClientPromises) {
      globalWithMongo._mongoClientPromises = {} as Record<NetworkType, Promise<MongoClient>>;
    }

    if (!globalWithMongo._mongoClientPromises[network]) {
      client = new MongoClient(uri, options);
      globalWithMongo._mongoClientPromises[network] = client.connect();
    }
    clientPromiseCache[network] = globalWithMongo._mongoClientPromises[network];
  } else {
    // In production mode, it's best to not use a global variable.
    client = new MongoClient(uri, options);
    clientPromiseCache[network] = client.connect();
  }

  return clientPromiseCache[network];
}