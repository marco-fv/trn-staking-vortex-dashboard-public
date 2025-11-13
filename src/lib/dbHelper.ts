import { debugController } from '@/config/debug';

/**
 * Gets the appropriate database name based on network and debug settings
 * @param network - The selected network ('mainnet' or 'porcini')
 * @param debugDatabaseName - Optional database name to use when in debug mode
 * @returns The appropriate database name
 */
export function getDatabaseName(network: 'mainnet' | 'porcini', debugDatabaseName?: string): string {
  let dbName: string = '';
  console.log(`Determining database name for network: ${network}, debugDatabaseName: ${debugDatabaseName}`);
  
  // Set database based on network
  if (network === "porcini") {
    dbName = process.env.NEXT_PUBLIC_TRN_PORCINI_COLLECTION || '';
  } else {
    dbName = process.env.NEXT_PUBLIC_TRN_ROOT_COLLECTION || '';
  }

  // Override with debug database name if in debug mode and name provided
  if (debugController.isDebugMode() && debugDatabaseName) {
    dbName = debugDatabaseName;
  }

  return dbName;
} 