import { useState } from 'react';
import { Link, useOutletContext } from 'react-router';
import { CalendarDays, PenLine, Users, X } from 'lucide-react';
import { meetingDateLabel, todayAtClub } from '../content/meeting';

const dismissalKey = 'yeah-club-meeting-dismissed';
const emptyMeeting = { date: '', time: '', location: '', note: '', announce: true };

function MeetingDetails({ meeting, showLabels = false }) {
  return <div className="meeting-copy">
    <p className="meeting-when">
      {showLabels && <span className="meeting-field-label">Date and time</span>}
      <time dateTime={meeting.date + 'T' + meeting.time}>{meetingDateLabel(meeting)}</time>
    </p>
    {meeting.location && <p className="meeting-location">
      {showLabels && <span className="meeting-field-label">Location</span>}
      {meeting.location}
    </p>}
    {meeting.note && <p className="meeting-note">
      {showLabels && <span className="meeting-field-label">Discussion topic</span>}
      {meeting.note}
    </p>}
  </div>;
}

export function MeetingAnnouncement({ schedule }) {
  const [dismissed, setDismissed] = useState(() => {
    try { return localStorage.getItem(dismissalKey); } catch { return null; }
  });
  const { upcoming, revision } = schedule;
  const version = String(revision);
  if (!upcoming?.announce || dismissed === version) return null;

  function dismiss() {
    setDismissed(version);
    try { localStorage.setItem(dismissalKey, version); } catch { /* Hide for this visit. */ }
  }

  return <section className="meeting-announcement" aria-label="Club meeting announcement">
    <div className="container meeting-announcement-inner">
      <CalendarDays size={20} aria-hidden="true" />
      <div className="meeting-announcement-copy">
        <strong>Next Club Meeting</strong>
        <MeetingDetails meeting={upcoming} />
        <Link to="/activities#next-meeting">View meeting details</Link>
      </div>
      <button type="button" className="meeting-dismiss" onClick={dismiss} aria-label="Dismiss meeting announcement"><X size={20} aria-hidden="true" /></button>
    </div>
  </section>;
}

export function NextMeeting() {
  const { schedule } = useOutletContext();
  const [editor, setEditor] = useState(null);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState(null);
  const [removing, setRemoving] = useState(false);
  const { upcoming, meeting, revision, canEdit, status, saveMeeting } = schedule;

  function openEditor() {
    setNotice(null);
    setRemoving(false);
    setEditor({ meeting: meeting ?? emptyMeeting, revision });
  }

  async function save(value) {
    if (busy) return;
    setBusy(true);
    setNotice(null);
    try {
      await saveMeeting(value, editor.revision);
      setEditor(null);
      setNotice({ text: value ? 'Meeting details published.' : 'Meeting removed from the website.' });
    } catch (error) {
      setNotice({ error: true, text: error.message || 'The meeting could not be saved.' });
    } finally {
      setBusy(false);
    }
  }

  function submit(event) {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    save({
      date: fields.get('date'),
      time: fields.get('time'),
      location: fields.get('location'),
      note: fields.get('note'),
      announce: fields.has('announce'),
    });
  }

  return <section className="meeting-details-panel" id="next-meeting" aria-labelledby="next-meeting-title" tabIndex={-1}>
    <div className="material-heading"><Users size={26} aria-hidden="true" /><div><h2 id="next-meeting-title">Next Club Meeting</h2><p>Everyone is welcome. No prior economics knowledge is needed.</p></div></div>
    {upcoming ? <div className="meeting-current"><MeetingDetails meeting={upcoming} showLabels /></div> : (
      <div className="author-placeholder"><PenLine size={18} aria-hidden="true" /><div>
        <strong>{status === 'error' ? 'Meeting details are temporarily unavailable' : status === 'loading' ? 'Loading meeting details' : 'Meeting details are pending'}</strong>
        {status === 'ready' && <p>The meeting time and location will appear here once confirmed.</p>}
      </div></div>
    )}
    {canEdit && (editor ? <form className="meeting-editor" aria-label="Edit next club meeting" onSubmit={submit}>
      <fieldset disabled={busy}>
        <div className="meeting-editor-when">
          <label>Date<input name="date" type="date" min={todayAtClub()} defaultValue={editor.meeting.date} required /></label>
          <label>Start time (Pacific time)<input name="time" type="time" defaultValue={editor.meeting.time} required /></label>
        </div>
        <label>Location<input name="location" type="text" maxLength={120} defaultValue={editor.meeting.location} /></label>
        <label>Discussion topic<textarea name="note" rows={3} maxLength={300} defaultValue={editor.meeting.note} /></label>
        <label className="meeting-announce-option"><input name="announce" type="checkbox" defaultChecked={editor.meeting.announce} /> Show an announcement at the top of the website</label>
        {removing ? <div className="meeting-remove">
          <p>Remove this meeting from Activities and the announcement?</p>
          <div className="meeting-actions"><button className="button button-ghost" type="button" onClick={() => save(null)}>Remove meeting</button><button className="button button-ghost" type="button" onClick={() => setRemoving(false)}>Keep meeting</button></div>
        </div> : <div className="meeting-actions">
          <button className="button" type="submit">{busy ? 'Saving' : 'Publish meeting'}</button>
          <button className="button button-ghost" type="button" onClick={() => { setEditor(null); setNotice(null); }}>Cancel</button>
          {meeting && <button className="button button-ghost" type="button" onClick={() => setRemoving(true)}>Unpublish meeting</button>}
        </div>}
      </fieldset>
    </form> : <div className="meeting-actions"><button className="button button-ghost" type="button" onClick={openEditor}><PenLine size={17} aria-hidden="true" />Edit next meeting</button></div>)}
    {notice && <p className={'account-notice' + (notice.error ? ' account-error' : '')} role={notice.error ? 'alert' : 'status'}>{notice.text}</p>}
  </section>;
}
