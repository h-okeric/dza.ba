import * as React from 'react';
import {
  UnreadMessagesContext,
  type UnreadMessagesContextValue,
} from '@/contexts/UnreadMessagesContext';

export function useUnreadMessages(): UnreadMessagesContextValue {
  const context = React.useContext(UnreadMessagesContext);
  if (!context) {
    throw new Error(
      'useUnreadMessages must be used within an UnreadMessagesProvider',
    );
  }
  return context;
}
