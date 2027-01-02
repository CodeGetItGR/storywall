import type { EventDetailResponseDto, RsvpResponseDto, RsvpSessionResponsResponseDto } from '@/lib/api/types';
import { isModuleAvailable } from '@/lib/eventLifecycle';
import { type DateLanguage, dayAndMonthWords } from '@/lib/invitation/dateDisplay';
import { invitationEventDataFromDetail } from '@/lib/invitation/eventData';
import { localDateTime } from '@/lib/invitation/eventLinks';
import { INVITATION_LABELS } from '@/lib/invitation/labels';
import type { RsvpFormValues } from '@/lib/invitation/rsvp';
import { type RsvpSessionChoice, rsvpSessionChoices } from '@/lib/invitation/rsvpSessions';

// What the invitation's RSVP section shows. locked: the form as guests see it, for a host, who can't send it.
export type InvitationRsvpView = 'none' | 'form' | 'locked' | 'answer' | 'closed';

// null: not known yet.
export type RsvpViewer = 'guest' | 'host' | 'vendor' | null;

type ViewInput = {
    // The RSVP module is on.
    available: boolean;
    role: RsvpViewer;
    replied: boolean;
    // The reply-by date has passed.
    closed: boolean;
};

// Vendors don't RSVP. A guest who replied keeps seeing their answer after the date.
export function invitationRsvpView({ available, role, replied, closed }: ViewInput): InvitationRsvpView {
    if (!available || role === null || role === 'vendor') return 'none';
    if (role === 'guest' && replied) return 'answer';
    if (closed) return 'closed';
    return role === 'host' ? 'locked' : 'form';
}

// What a guest answered, as the section shows it back.
export type RsvpAnswer = Omit<RsvpFormValues, 'notes'>;

// A signed-in guest's new reply starts from themselves alone, as on the RSVP page.
export const NEW_MEMBER_REPLY: RsvpFormValues = { attending: true, adultCount: 1, childCount: 0, notes: '', sessionAnswers: [] };

// The sessions a member answers for: the ones the host opened, while the event has its schedule.
export function memberRsvpSessions(event: EventDetailResponseDto, language: DateLanguage): RsvpSessionChoice[] {
    if (!isModuleAvailable(event.modules, 'schedule')) return [];
    const sessions = (event.sessions ?? [])
        .filter((session) => session.rsvpEnabled && !session.deletedAt)
        .sort((a, b) => a.displayOrder - b.displayOrder)
        .map(({ id, title, startAt }) => ({ id, title, startAt }));
    return rsvpSessionChoices({ ...invitationEventDataFromDetail(event), rsvp: { deadline: null, sessions } }, language);
}

// A member's saved reply as the form's starting values. An answer for a session the host no longer asks about is left out.
export function savedRsvpValues(rsvp: RsvpResponseDto, responses: RsvpSessionResponsResponseDto[], sessions: RsvpSessionChoice[]): RsvpFormValues {
    const asked = new Set(sessions.map((session) => session.id));
    return {
        attending: rsvp.attendanceStatus === 'ATTENDING',
        // A decline has no headcount: changing it starts from the guest alone.
        adultCount: Math.max(1, rsvp.adultCount),
        childCount: rsvp.childCount,
        notes: rsvp.notes ?? '',
        sessionAnswers: responses
            .filter((response) => asked.has(response.eventSessionId))
            .map((response) => ({ sessionId: response.eventSessionId, attending: response.isAttending })),
    };
}

// «Απαντήστε έως 1 Ιουνίου», the day read on the event's own clock, as on the published invitation.
export function rsvpDeadlineLine(deadline: string | null | undefined, timezone: string | null | undefined, language: DateLanguage): string | null {
    const local = deadline ? localDateTime(deadline, timezone ?? 'UTC') : null;
    if (!local) return null;
    const [month, day] = local.slice(5, 10).split('-').map(Number);
    return INVITATION_LABELS[language].rsvpDeadline.replace('{date}', dayAndMonthWords(month, day, language));
}
