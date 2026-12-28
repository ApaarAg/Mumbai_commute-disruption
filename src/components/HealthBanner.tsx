import React from 'react';
import { WifiOff, RefreshCw } from 'lucide-react';

interface HealthBannerProps {
  isOffline: boolean;
  isRetrying: boolean;
  lastError: string | null;
  onRetry: () => void;
}

export const HealthBanner: React.FC<HealthBannerProps> = ({
  isOffline,
  isRetrying,
  lastError,
  onRetry,
}) => {
  if (!isOffline) return null;

  return (
    <div
      role="alert"
      aria-live="assertive"
      className="bg-amber-50 border-b border-amber-200 text-amber-900"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-2.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
        <div className="flex items-start sm:items-center gap-2.5 text-xs sm:text-sm">
          <WifiOff className="w-4 h-4 text-amber-700 shrink-0 mt-0.5 sm:mt-0" aria-hidden="true" />
          <p className="font-medium">
            <span className="font-bold">Offline:</span> Backend health check failed. Showing local fallback data until connection recovers.
            {lastError ? (
              <span className="block sm:inline sm:ml-1.5 text-amber-800/90 font-normal">
                ({lastError})
              </span>
            ) : null}
          </p>
        </div>

        <button
          type="button"
          onClick={onRetry}
          disabled={isRetrying}
          aria-busy={isRetrying}
          className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-900 hover:bg-amber-800 disabled:opacity-60 disabled:cursor-not-allowed text-white text-xs font-bold transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-600 focus-visible:ring-offset-2 shrink-0 self-start sm:self-auto"
        >
          <RefreshCw
            className={`w-3.5 h-3.5 ${isRetrying ? 'animate-spin' : ''}`}
            aria-hidden="true"
          />
          <span>{isRetrying ? 'Retrying...' : 'Retry'}</span>
        </button>
      </div>
    </div>
  );
};
