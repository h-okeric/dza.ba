import * as React from 'react';
import {
  SavedListingsContext,
  type SavedListingsContextValue,
} from '@/contexts/SavedListingsContext';

export function useSavedListings(): SavedListingsContextValue {
  const context = React.useContext(SavedListingsContext);
  if (!context) {
    throw new Error(
      'useSavedListings must be used within a SavedListingsProvider',
    );
  }
  return context;
}
