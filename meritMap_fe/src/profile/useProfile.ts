import { useContext } from 'react';
import { ProfileContext, type ProfileContextValue } from './ProfileContext';

/** Access the signed-in user's profile state. Must be used inside `<ProfileProvider>`. */
export function useProfile(): ProfileContextValue {
  const context = useContext(ProfileContext);
  if (context === undefined) {
    throw new Error('useProfile must be used within a ProfileProvider.');
  }
  return context;
}
