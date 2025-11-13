// Global column blacklist for debug-only columns
export const GLOBAL_COLUMN_BLACKLIST = [
  'currentEraIndex',
  'submitted',
  'verified',
  'registerPointsOnChain',
  'calculationComplete',
  'calculateWorkPoint',
  'timestamp',
  'signature',
  'finished',
  'needToCalculate',
  "__v"
];

// Extend the Window interface to include our debugController
declare global {
  interface Window {
    debugController: DebugController;
  }
}

// Debug level control. This exposes a command to the console which allows the user to set the debug level of the application.
// This is useful for debugging purposes to show all tables in the application.
// These tables are purely hidden to reduce clutter for production and reduce confusion, they do not contain sensitive information.
// Call debugController.setDebugLevel("debug") to enable debug mode in your browser until refresh
class DebugController {
  private debugLevel: string;

  constructor() {
    this.debugLevel = process.env.NEXT_PUBLIC_DEBUG_LEVEL || 'production';
  }

  public setDebugLevel(level: string) {
    this.debugLevel = level;
    console.log(`Debug level set to: ${level}`);
    return this.debugLevel;
  }

  public isDebugMode(): boolean {
    const isDebug = this.debugLevel === "debug";
    return isDebug;
  }
}

// Export the debug controller instance
export const debugController = new DebugController();

// Make it available globally for console access
if (typeof window !== 'undefined') {
  window.debugController = debugController;
}

// Helper function to check if a column should be hidden
// If we are in debug mode, show all columns
export const shouldHideColumn = (columnKey: string, sectionBlacklist: string[] = []): boolean => {
  if (debugController.isDebugMode()) return false;
  return GLOBAL_COLUMN_BLACKLIST.includes(columnKey) || sectionBlacklist.includes(columnKey);
}; 