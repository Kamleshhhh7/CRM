import { useSettings } from './useSettings.jsx';
import { makeMoney } from '../lib/format.js';

export function useMoney() {
  const { settings } = useSettings();
  return makeMoney({
    currencyCode: settings?.currencyCode || 'USD',
    currencySymbol: settings?.currencySymbol || '$',
  });
}
