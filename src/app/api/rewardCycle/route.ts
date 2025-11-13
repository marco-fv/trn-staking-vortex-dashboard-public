import { NextRequest, NextResponse } from 'next/server';
import {getClientPromise, NetworkType} from "@/lib/mongodb";
import { RewardCycleModel } from '@/models';

// Fetch the current reward cycle data, separated out for simplification. This is used to display information on the currently selected cycle
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const vtxDistributionId = searchParams.get('vtxDistributionId');
    const databaseName = searchParams.get('database');
    const network = searchParams.get('network') || 'porcini';
    console.log(`Fetching reward cycle for vtxDistributionId: ${vtxDistributionId}, network: ${network}, database: ${databaseName}`);

    if (!vtxDistributionId) {
      return NextResponse.json({ error: 'vtxDistributionId is required' }, { status: 400 });
    }

    const client = await getClientPromise(network as NetworkType);
    const db = databaseName ? client.db(databaseName) : client.db();
    const collection = db.collection('reward-cycle');

    // Find reward cycle by index
    console.log(`Fetching for network: ${network}, database: ${databaseName}, vtxDistributionId: ${vtxDistributionId}`);
    const rewardCycle = await collection.findOne({ 
      vtxDistributionId: parseInt(vtxDistributionId)
    }) as RewardCycleModel | null;

    if (!rewardCycle) {
      return NextResponse.json({ error: 'Reward cycle not found' }, { status: 404 });
    }

    return NextResponse.json({ data: rewardCycle });
  } catch (error) {
    console.error('Error fetching reward cycle:', error);
    return NextResponse.json({ error: 'Failed to fetch reward cycle data' }, { status: 500 });
  }
} 