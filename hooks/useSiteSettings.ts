import { useAppConfig } from '@/hooks/useAppConfig';
import { type SiteSettings, siteSettings } from '@/lib/site/settings';

// The footer's settings as the server sent them. When it couldn't read them (null), the browser asks.
export function useSiteSettings(sent: SiteSettings | null): SiteSettings | null {
    const { data } = useAppConfig({ enabled: sent === null });
    return sent ?? (data ? siteSettings(data) : null);
}
