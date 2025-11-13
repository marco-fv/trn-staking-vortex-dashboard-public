import React from 'react';

const Description = () => {
  return (
    <div className="bg-dark shadow-xl shadow-black border border-mid-light p-8 rounded-md">
      <div className="max-w-[1800px] mx-auto">
        <h1 className="text-3xl font-bold text-primary mb-4">
          Vortex Calculation Dashboard
        </h1>
        <p className="text-text text-lg mb-3">
          Welcome to the Vortex Calculation Dashboard — your analysis tool for exploring Vortex Distribution payouts on The Root Network.
          This dashboard provides detailed insights from cycle 7 onwards for accounts participating as stakers, nominators, or validators.
        </p>
        <p className="text-text text-lg mb-3">
          Use the filters below to explore specific reward cycles, track account activities, and view calculations for each cycle.
          You can filter by database name (for custom environments), account ID (for specific addresses), or Vortex Distribution ID (for cycle-specific data).
        </p>
        <p className="text-gray-400 text-lg italic">
          If both an account ID and Vortex Distribution ID are provided, and the cycle is complete, a full breakdown of the final Vortex Calculation will be shown.
        </p>
      </div>
    </div>
  );
};

export default Description; 