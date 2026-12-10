import { useContext } from 'react';
import { AppContext } from '../context/AppContext';

export default function useApp() {
  const app = useContext(AppContext);
  if (!app) throw new Error('useApp must be used inside <AppProvider>');
  return app;
}
