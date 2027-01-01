"use client";

import { useId, useState } from "react";
import { isRecurring, validExcludedDates } from "../lib/gigSchedule";

type Props = {
  gigDate: string;
  recurringType: string;
  dates: string[];
  onChange: (dates: string[]) => void;
};

export default function SkipGigDates({ gigDate, recurringType, dates, onChange }: Props) {
  const id = useId();
  const [date, setDate] = useState("");
  const [error, setError] = useState("");
  if (!isRecurring(recurringType)) return null;
  const canSkip = validExcludedDates(gigDate, recurringType, [date]).length > 0 && !dates.includes(date);
  function addDate() {
    if (!canSkip) {
      setError(dates.includes(date) ? "This date is already skipped." : "Choose a date when this recurring gig is scheduled.");
      return;
    }
    onChange([...dates, date].sort());
    setDate("");
    setError("");
  }
  return (
    <section style={{border: "1px solid #666", borderRadius: 10, padding: 12, margin: "12px 0"}}>
      <label htmlFor={id} style={{fontWeight: 800}}>Skip specific dates</label>
      <p style={{fontSize: 14, margin: "4px 0 10px"}}>Cancel individual dates without changing the rest of this recurring gig. Save changes to apply. Existing song requests are kept.</p>
      <div style={{display: "flex", alignItems: "center", flexWrap: "wrap", gap: 8}}>
        <input id={id} aria-label="Date to skip" type="date" min={gigDate || undefined} value={date}
          onChange={e => {setDate(e.target.value); setError("");}} style={{flex: "1 1 150px", margin: 0}} />
        <button className="btn secondary" type="button" onClick={addDate} disabled={!date || !gigDate}>Skip date</button>
      </div>
      {error && <p role="alert" style={{color: "#ff9e9e", margin: "8px 0"}}>{error}</p>}
      {dates.length > 0 && <ul style={{padding: 0, margin: "10px 0 0", listStyle: "none"}}>
        {dates.map(skipped => <li key={skipped} style={{display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8, marginTop: 6}}>
          <span>{new Date(skipped + "T12:00:00").toLocaleDateString("en-US", {weekday: "short", month: "short", day: "numeric", year: "numeric"})}</span>
          <button type="button" className="btn secondary" onClick={() => {onChange(dates.filter(d => d !== skipped)); setError("");}}>Restore</button>
        </li>)}
      </ul>}
    </section>
  );
}
