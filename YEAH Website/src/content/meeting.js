import { useEffect, useState } from 'react';

const meetingPath = '/api/club/meeting';
const clubDay = new Intl.DateTimeFormat('en-US', {
  timeZone: 'America/Los_Angeles', year: 'numeric', month: '2-digit', day: '2-digit',
});
const dayLabel = new Intl.DateTimeFormat('en-US', {
  weekday: 'long', month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC',
});
const timeLabel = new Intl.DateTimeFormat('en-US', { timeStyle: 'short', timeZone: 'UTC' });

export function todayAtClub(now = new Date()) {
  const parts = Object.fromEntries(clubDay.formatToParts(now).map(({ type, value }) => [type, value]));
  return [parts.year, parts.month, parts.day].join('-');
}

export function meetingDateLabel(meeting) {
  const date = dayLabel.format(new Date(meeting.date + 'T00:00:00Z'));
  const time = timeLabel.format(new Date('2000-01-01T' + meeting.time + ':00Z'));
  return date + ' · ' + time + ' Pacific time';
}

export function useClubMeeting(accountId) {
  const [schedule, setSchedule] = useState({ meeting: null, revision: 0, canEdit: false, status: 'loading' });

  useEffect(() => {
    let controller;
    async function refresh() {
      controller?.abort();
      controller = new AbortController();
      const { signal } = controller;
      try {
        const response = await fetch(meetingPath, { signal, cache: 'no-store' });
        if (!response.ok) throw new Error('Could not load the meeting.');
        const data = await response.json();
        if (signal.aborted) return;
        setSchedule(current => ({
          ...(data.revision >= current.revision ? data : current),
          canEdit: data.canEdit,
          accountId,
          status: 'ready',
        }));
      } catch {
        if (!signal.aborted) setSchedule(current => ({ ...current, accountId, canEdit: false, status: 'error' }));
      }
    }
    refresh();
    window.addEventListener('focus', refresh);
    return () => {
      controller?.abort();
      window.removeEventListener('focus', refresh);
    };
  }, [accountId]);

  async function saveMeeting(meeting, revision) {
    const response = await fetch(meetingPath, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ meeting, revision }),
    });
    const data = await response.json().catch(() => null);
    if (response.status === 409) {
      setSchedule(current => data.revision >= current.revision
        ? { ...current, meeting: data.meeting, revision: data.revision }
        : current);
      throw new Error('The meeting changed in another tab. Close and reopen the editor to see the latest details.');
    }
    if (response.status === 401 || response.status === 403) throw new Error('Log in with your developer account to save changes.');
    if (response.status === 400) throw new Error('Check the date, time, and length of the meeting details.');
    if (!response.ok || !data) throw new Error('The meeting could not be saved. Try again shortly.');
    setSchedule(current => data.revision >= current.revision
      ? { ...current, meeting: data.meeting, revision: data.revision, status: 'ready' }
      : current);
  }

  return {
    ...schedule,
    canEdit: Boolean(accountId && schedule.accountId === accountId && schedule.canEdit),
    upcoming: schedule.meeting?.date >= todayAtClub() ? schedule.meeting : null,
    saveMeeting,
  };
}
