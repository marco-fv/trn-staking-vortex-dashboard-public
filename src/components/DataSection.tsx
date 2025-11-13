'use client';

import { useState, useEffect } from 'react';
import { BaseModel } from '@/models';
import DataTable from './DataTable';
import { getDatabaseName } from '@/lib/dbHelper';
import { debugController } from '@/config/debug';
import {NetworkType} from "@/lib/mongodb";

interface DataSectionProps {
  title: string;
  collectionName: string;
  description?: string;
  accountId?: string;
  databaseName?: string;
  network?: NetworkType;
  customFilters?: Record<string, unknown>;
  refreshTrigger?: number;
  columnBlacklist?: string[];
}

export default function DataSection({ 
  title, 
  collectionName,
  description,
  accountId,
  databaseName,
  network = 'mainnet',
  customFilters = {},
  refreshTrigger = 0,
  columnBlacklist = []
}: DataSectionProps) {
  const [data, setData] = useState<BaseModel[]>([]);
  const [pagination, setPagination] = useState({
    total: 0,
    page: 1,
    limit: 25,
    pages: 0
  });
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isExpanded, setIsExpanded] = useState(true);

  const fetchData = async (page = 1) => {
    setIsLoading(true);
    setError(null);
    
    try {
      const params = new URLSearchParams({
        collection: collectionName,
        page: page.toString(),
        limit: pagination.limit.toString(),
        debug: debugController.isDebugMode().toString()
      });
      
      if (accountId) {
        params.append('accountId', accountId);
      }

      // Get database name using helper function
      const dbName = getDatabaseName(network, databaseName);
      if (dbName) {
        params.append('database', dbName);
      }
      params.append('network', network);

      // Add custom filters if provided
      if (Object.keys(customFilters).length > 0) {
        params.append('customFilters', JSON.stringify(customFilters));
      }
      
      const response = await fetch(`/api/data?${params.toString()}`);
      const result = await response.json();
      
      if (!response.ok) {
        throw new Error(result.error || 'Failed to fetch data');
      }
      
      setData(result.data);
      setPagination(result.pagination);
    } catch (err) {
      console.error('Error fetching data:', err);
      setError(err instanceof Error ? err.message : 'An unknown error occurred');
      setData([]);
      setPagination({
        total: 0,
        page: 1,
        limit: 25,
        pages: 0
      });
    } finally {
      setIsLoading(false);
    }
  };

  // Memoize the stringified customFilters to avoid dependency array issues
  const stringifiedFilters = JSON.stringify(customFilters);

  useEffect(() => {
    fetchData(1);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [collectionName, accountId, databaseName, stringifiedFilters, refreshTrigger, debugController.isDebugMode()]);

  const handlePageChange = (page: number) => {
    fetchData(page);
  };

  const toggleExpand = () => {
    setIsExpanded(!isExpanded);
  };

  return (
    <div className={`bg-mid  shadow-xl shadow-black rounded-md p-2 mb-4 ${isExpanded ? 'border border-mid-light': ''}`}>
      <div 
        className="flex justify-between items-center cursor-pointer p-2 space-x-2 rounded"
        onClick={toggleExpand}
      >
        <div>
          <h2 className="text-xl font-semibold text-primary">{title}</h2>
          {description && (
            <p className="text-sm text-text mt-1">{description}</p>
          )}
        </div>
        <div 
          className="text-text transition-transform duration-200"
          aria-hidden="true"
        >
          <svg 
            xmlns="http://www.w3.org/2000/svg" 
            className={`h-6 w-6 transform ${isExpanded ? 'rotate-0' : 'rotate-180'}`} 
            fill="none" 
            viewBox="0 0 24 24" 
            stroke="currentColor"
          >
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
          </svg>
        </div>
      </div>
      
      {isExpanded && (
        <>
          {error ? (
            <div className="p-4 bg-red-900 text-red-100 rounded-sm mb-4">
              {error}
            </div>
          ) : (
            <DataTable
              data={data}
              pagination={pagination}
              onPageChange={handlePageChange}
              isLoading={isLoading}
              columnBlacklist={columnBlacklist}
            />
          )}
        </>
      )}
    </div>
  );
} 