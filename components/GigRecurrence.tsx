"use client";

import { useId } from "react";
import { ORDINALS, WEEKDAYS, splitRecurrence, joinRecurrence, recurrenceError, upcomingGigOccurrences, isRecurring } from "../lib/gigSchedule";

type Props = { gigDate: string; value: string; onChange: (value: string) => void };

export default function GigRecurrence({gigDate, value, onChange}: Props) {
  const id = useId();
  const {pattern, end} = splitRecurrence(value);
  const ordinalMatch = /^Monthly: (\w+) (\w+)$/.exec(pattern);
  const custom = /^Every (\d+) (weeks|months)$/.exec(pattern);
  const mode = ordinalMatch ? "ordinal" : pattern === "Every Other Week" ? "biweekly" : custom ? "custom" : pattern;
  const anchor = new Date(gigDate + "T00:00:00Z");
  const weekday = WEEKDAYS[anchor.getUTCDay()] || "Saturday";
  const ordinal = ORDINALS[Math.min(4, Math.floor((anchor.getUTCDate()-1)/7))] || "First";
  const update = (next: string) => onChange(joinRecurrence(next, end));
  const error = gigDate && recurrenceError(gigDate, value);
  const preview = gigDate && !error && isRecurring(value)
    ? upcomingGigOccurrences([{gig_date:gigDate, recurring_type:value, start_time:null, end_time:null}], new Date(gigDate + "T12:00:00Z"), 4)
    : [];
  return (
    <>
      <label htmlFor={id}>Recurring Type</label>
      <select id={id} value={mode} onChange={e => {
        const next = e.target.value;
        update(next === "biweekly" ? "Every Other Week" : next === "ordinal" ? `Monthly: ${ordinal} ${weekday}` : next === "custom" ? "Every 3 weeks" : next);
      }}>
        <option value="One-Time">One-Time</option>
        <option value="Weekly">Weekly</option>
        <option value="biweekly">Every Other Week</option>
        <option value="Monthly">Monthly — Same Date</option>
        <option value="ordinal">Monthly — By Weekday</option>
        <option value="custom">Custom Frequency</option>
      </select>
      {mode === "ordinal" && <>
        <label htmlFor={id+"-ordinal"}>Week of month</label>
        <select id={id+"-ordinal"} value={ordinalMatch?.[1]} onChange={e => update(`Monthly: ${e.target.value} ${ordinalMatch?.[2] || weekday}`)}>
          {ORDINALS.map(item => <option key={item}>{item}</option>)}
        </select>
        <label htmlFor={id+"-weekday"}>Day of week</label>
        <select id={id+"-weekday"} value={ordinalMatch?.[2]} onChange={e => update(`Monthly: ${ordinalMatch?.[1] || ordinal} ${e.target.value}`)}>
          {WEEKDAYS.map(item => <option key={item}>{item}</option>)}
        </select>
        <p style={{fontSize:14}}>Choose a first gig date that matches this pattern.</p>
      </>}
      {mode === "custom" && <>
        <label htmlFor={id+"-interval"}>Repeat every</label>
        <div style={{display:"flex", gap:8}}>
          <select id={id+"-interval"} value={custom?.[1] || "3"} onChange={e => update(`Every ${e.target.value} ${custom?.[2] || "weeks"}`)}>
            {Array.from({length:52}, (_, i) => i+1).map(n => <option key={n} value={n}>{n}</option>)}
          </select>
          <select aria-label="Repeat unit" value={custom?.[2] || "weeks"} onChange={e => update(`Every ${custom?.[1] || "3"} ${e.target.value}`)}>
            <option value="weeks">Weeks</option><option value="months">Months</option>
          </select>
        </div>
      </>}
      {isRecurring(value) && <>
        <label htmlFor={id+"-end"}>Repeat until (optional)</label>
        <input id={id+"-end"} type="date" min={gigDate || undefined} value={end} onChange={e => onChange(joinRecurrence(pattern, e.target.value))} />
        <p style={{fontSize:14}}>Leave blank to repeat indefinitely. The end date includes shows on that date.</p>
      </>}
      {error && <p role="alert" style={{color:"#ff9e9e",fontSize:14}}>{error}</p>}
      {preview.length > 0 && <p style={{fontSize:14}}>First series dates (before skips): {preview.map(item => new Date(item.occurrenceDate+"T12:00:00").toLocaleDateString("en-US",{weekday:"short",month:"short",day:"numeric",year:"numeric"})).join(" · ")}</p>}
    </>
  );
}
