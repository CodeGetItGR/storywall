import type { AppCompanyDto, AppConfigResponseDto, AppNewsletterConfigDto } from '@/lib/api/types';

// What the footer needs of the config. newsletter: null while it is switched off.
export type SiteSettings = { company: AppCompanyDto | null; newsletter: AppNewsletterConfigDto | null };

export function siteSettings(config: AppConfigResponseDto): SiteSettings {
    return { company: config.company ?? null, newsletter: config.newsletter?.enabled ? config.newsletter : null };
}
