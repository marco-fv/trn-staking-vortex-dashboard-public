'use client';

import { useState, useEffect } from 'react';
import { VortexCalculationResult } from '@/lib/vortexCalculations';
import {getDatabaseName} from "@/lib/dbHelper";
import Tooltip from "@/components/Tooltip";

interface VortexCalculationSectionProps {
  accountId: string;
  vtxDistributionId: string;
  databaseName?: string;
  counter: number;
  network: 'mainnet' | 'porcini';
}

export default function VortexCalculationSection({
  accountId,
  vtxDistributionId,
  counter,
  databaseName,
  network
}: VortexCalculationSectionProps) {
  const [calculationData, setCalculationData] = useState<VortexCalculationResult | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchCalculationData = async () => {
      if (!accountId || !vtxDistributionId) return;

      setIsLoading(true);
      setError(null);

      try {
        const params = new URLSearchParams({
          accountId,
          vtxDistributionId
        });

        const dbName = getDatabaseName(network, databaseName);
        params.append('database', dbName);
        if (network) {
          params.append('network', network);
        }

        const response = await fetch(`/api/vortexCalculation?${params.toString()}`);
        const result = await response.json();

        if (!response.ok) {
          throw new Error(result.error || 'Failed to fetch calculation data');
        }

        setCalculationData(result.results);
      } catch (err) {
        console.error('Error fetching calculation data:', err);
        setError(err instanceof Error ? err.message : 'An unknown error occurred');
        setCalculationData(null);
      } finally {
        setIsLoading(false);
      }
    };

    fetchCalculationData();
  }, [accountId, vtxDistributionId, network, counter]);

  // Don't render if both filters aren't active
  if (!accountId || !vtxDistributionId) {
    return null;
  }

  return (
    <div className="bg-mid shadow rounded-md border border-primary p-4 mb-4">
      <h2 className="text-xl font-semibold text-primary mb-4">VTX Reward Calculation</h2>

      {isLoading ? (
        <div className="text-center p-4">
          <svg className="animate-spin h-5 w-5 text-primary mx-auto" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
          </svg>
          <p className="mt-2 text-gray-300">Loading calculation...</p>
        </div>
      ) : error ? (
        <div className="p-4 bg-red-900 text-red-100 rounded-sm">
          <p>{error}</p>
        </div>
      ) : calculationData ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* First column: VTX Price and Total VTX */}
          <div>
            <div className="bg-mid-light p-4 rounded-md">
              <h3 className="text-lg font-medium text-primary mb-3">VTX Price Calculation</h3>
              <table className="w-full text-text">
                <tbody>
                  <tr className="border-b border-dark">
                    <td className="py-2 text-text">
                      <Tooltip text="The value in USD of the Vortex token at the time of distribution." />
                      VTX Price
                    </td>
                    <td className="py-2 text-right">{calculationData.vtxPrice}</td>
                  </tr>
                  <tr>
                    <td className="py-2 text-text">
                      <Tooltip text="The total supply of Vortex tokens at the time of distribution" />
                      Vortex Circulating Supply
                    </td>
                    <td className="py-2 text-right">{calculationData.vtxCurrentSupply}</td>
                  </tr>
                </tbody>
              </table>
            </div>

            <div className="bg-mid-light p-4 rounded-md mt-4">
              <h3 className="text-lg font-medium text-primary mb-3">Total VTX Calculation</h3>
              <table className="w-full text-text">
                <tbody>
                  <tr className="border-b border-dark">
                    <td className="py-2 text-text">
                      <Tooltip text="Value in USD of all assets in the Fee Pot for the selected cycle, divided by the Vortex Price. This does not include the partner attribution portion" />
                      Net Network Reward
                    </td>
                    <td className="py-2 text-right">{calculationData.totalVortexNetworkReward}</td>
                  </tr>
                  <tr className="border-b border-dark">
                    <td className="py-2 text-text">
                      <Tooltip text="Value in USD of all assets from the Fee Pot distributed to partners" />
                      Partner Attribution Rewards
                    </td>
                    <td className="py-2 text-right">{calculationData.totalPartnerReward}</td>
                  </tr>
                  <tr className="border-b border-dark">
                    <td className="py-2 text-text">
                      <Tooltip text="Total Root Bootstrap reward value for the selected cycle, divided by the Vortex Price" />
                      Bootstrap
                    </td>
                    <td className="py-2 text-right">{calculationData.totalVortexBootstrap}</td>
                  </tr>
                  <tr>
                    <td className="py-2 text-text font-semibold">
                      <Tooltip text="Total Vortex tokens distributed this cycle. Network Reward + Bootstrap" />
                      Total Vortex Tokens
                    </td>
                    <td className="py-2 text-right font-semibold">{calculationData.totalVortex}</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          {/* Second column: Reward Pools and Account Reward */}
          <div>
            <div className="bg-mid-light p-4 rounded-md">
              <h3 className="text-lg font-medium text-primary mb-3">VTX Reward Pools</h3>
              <table className="w-full text-text">
                <tbody>
                  <tr className="border-b border-dark">
                    <td className="py-2 text-text">
                      <Tooltip text="Bootstrap reward + (Network Reward * 30%)" />
                      Staker Pool
                    </td>
                    <td className="py-2 text-right">{calculationData.stakerPool}</td>
                  </tr>
                  <tr>
                    <td className="py-2 text-text">
                      <Tooltip text="Network Reward * 70%" />
                      Work Point Pool
                    </td>
                    <td className="py-2 text-right">{calculationData.workpointPool}</td>
                  </tr>
                </tbody>
              </table>
            </div>

            <div className="bg-mid-light p-4 rounded-md mt-4">
              <h3 className="text-lg font-medium text-primary mb-3">Account Reward Calculation</h3>
              <table className="w-full text-text">
                <tbody>
                  <tr className="border-b border-dark">
                    <td className="py-2 text-text font-semibold">
                      <Tooltip text="Percentage of this accounts Staker Points vs the total" />
                      Staker Point Portion
                    </td>
                    <td className="py-2 text-right">{calculationData.accountStakerPointPortion}%</td>
                  </tr>
                  <tr className="border-b border-dark">
                    <td className="py-2 pl-4 text-sm text-text">
                      <Tooltip text="The total Staker points earned by this account this cycle" />
                      Account Staker Points
                    </td>
                    <td className="py-2 text-right">{calculationData.accountStakerRewardPoints}</td>
                  </tr>
                  <tr className="border-b border-dark">
                    <td className="py-2 pl-4 text-sm text-text">
                      <Tooltip text="Sum of Staker points earned by all accounts this cycle" />
                      Total Staker Points
                    </td>
                    <td className="py-2 text-right">{calculationData.totalStakerRewardPoints}</td>
                  </tr>
                  <tr className="border-b border-dark">
                    <td className="py-2 text-text font-semibold">
                      <Tooltip text="Percentage of this accounts Work Points vs the total" />
                      Work Points Portion
                    </td>
                    <td className="py-2 text-right">{calculationData.accountWorkPointsPortion}%</td>
                  </tr>
                  <tr className="border-b border-dark">
                    <td className="py-2 pl-4 text-sm text-text">
                      <Tooltip text="The total Work points earned by this account this cycle" />
                      Account Work Points
                    </td>
                    <td className="py-2 text-right">{calculationData.accountWorkPoints}</td>
                  </tr>
                  <tr className="border-b border-dark">
                    <td className="py-2 pl-4 text-sm text-text">
                      <Tooltip text="Sum of Work points earned by all accounts this cycle" />
                      Total Work Points
                    </td>
                    <td className="py-2 text-right">{calculationData.totalWorkPoints}</td>
                  </tr>
                  <tr>
                    <td className="py-2 text-text font-black">
                      <Tooltip text="The total Vortex tokens rewarded to this account. (Staker Point Portion * Staker Pool) + (Work Points Portion * Work Point Pool)" />
                      Account VTX Reward
                    </td>
                    <td className="py-2 text-right font-semibold text-primary">
                      {calculationData.accountVtxReward}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
