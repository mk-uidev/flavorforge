"use client";

import { useMemo, useState } from "react";
import { DayPicker } from "react-day-picker";
import "react-day-picker/style.css";
import { SITE } from "@/lib/config";
import { parseISO, prettyDate, time12, toISO, tomorrowISO } from "@/lib/format";

type Props = {
  date: string;
  time: string;
  onDate: (d: string) => void;
  onTime: (t: string) => void;
  dateLabel?: string;
  timeLabel?: string;
};

const GROUPS = [
  { id: "morning", label: "Morning", icon: "🌅", from: 0, to: 12 },
  { id: "afternoon", label: "Afternoon", icon: "☀️", from: 12, to: 17 },
  { id: "evening", label: "Evening", icon: "🌙", from: 17, to: 24 },
] as const;

const slots = (() => {
  const out: string[] = [];
  for (let m = SITE.pickupOpen * 60; m <= SITE.pickupClose * 60; m += SITE.slotMinutes) {
    out.push(`${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`);
  }
  return out;
})();

const hourOf = (t: string) => Number(t.split(":")[0]);

export default function PickupPicker({ date, time, onDate, onTime, dateLabel = "Pickup date", timeLabel = "Pickup time" }: Props) {
  const [calOpen, setCalOpen] = useState(false);
  const groups = useMemo(
    () => GROUPS.map((g) => ({ ...g, slots: slots.filter((t) => hourOf(t) >= g.from && hourOf(t) < g.to) })).filter((g) => g.slots.length),
    [],
  );
  const [groupId, setGroupId] = useState<string>(() => groups.find((g) => g.slots.includes(time))?.id ?? groups[0].id);
  const group = groups.find((g) => g.id === groupId) ?? groups[0];

  const min = parseISO(tomorrowISO());
  const tomorrow = tomorrowISO();

  return (
    <div className="pickup">
      <div className="field-group">
        <label>{dateLabel}</label>
        <div className="chip-row">
          <button type="button" className={`chip${date === tomorrow ? " on" : ""}`} onClick={() => { onDate(tomorrow); setCalOpen(false); }}>
            Tomorrow
          </button>
          <button type="button" className={`chip chip--grow${date && date !== tomorrow ? " on" : ""}`} aria-expanded={calOpen} onClick={() => setCalOpen((o) => !o)}>
            📅 {date && date !== tomorrow ? prettyDate(date) : "Pick another date"}
          </button>
        </div>
        {date && date === tomorrow && <div className="muted-sm">{prettyDate(date)}</div>}
        {calOpen && (
          <div className="cal">
            <DayPicker
              mode="single"
              selected={date ? parseISO(date) : undefined}
              defaultMonth={date ? parseISO(date) : min}
              onSelect={(d) => {
                if (d) {
                  onDate(toISO(d));
                  setCalOpen(false);
                }
              }}
              disabled={{ before: min }}
              startMonth={min}
            />
          </div>
        )}
      </div>

      <div className="field-group">
        <label>{timeLabel}</label>
        <div className="seg" role="tablist">
          {groups.map((g) => (
            <button key={g.id} type="button" role="tab" aria-selected={g.id === group.id} className={`seg-btn${g.id === group.id ? " on" : ""}`} onClick={() => setGroupId(g.id)}>
              <span aria-hidden="true">{g.icon}</span> {g.label}
            </button>
          ))}
        </div>
        <div className="slot-grid">
          {group.slots.map((t) => (
            <button key={t} type="button" className={`slot${time === t ? " on" : ""}`} aria-pressed={time === t} onClick={() => onTime(t)}>
              {time12(t)}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
