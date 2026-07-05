"use client";

import React, { useMemo, useState } from "react";

function toInputDate(d) {
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
}

function formatDM(dateStr) {
  const d = new Date(dateStr);
  const dd = String(d.getDate()).padStart(2, "0");
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  return `${dd}/${mm}`;
}

function rangeDates(start, end) {
  const a = [];
  const cur = new Date(start);
  const e = new Date(end);
  e.setHours(23, 59, 59, 999);
  while (cur <= e) {
    a.push(new Date(cur));
    cur.setDate(cur.getDate() + 1);
  }
  return a;
}

export default function DashboardClient({ purchases = [] }) {
  const today = new Date();
  const minDateObj = new Date();
  minDateObj.setMonth(minDateObj.getMonth() - 3);

  const [start, setStart] = useState(toInputDate(minDateObj));
  const [end, setEnd] = useState(toInputDate(today));

  const filtered = useMemo(() => {
    const s = new Date(start);
    const e = new Date(end);
    e.setHours(23, 59, 59, 999);
    return purchases.filter((p) => {
      const d = new Date(p.created_at);
      return d >= s && d <= e;
    });
  }, [purchases, start, end]);

  // top-selling by dishes (aggregate)
  const byMenu = useMemo(() => {
    const m = {};
    for (const r of filtered) {
      if (!m[r.product_name]) m[r.product_name] = 0;
      m[r.product_name] += Number(r.quantity || 0);
    }
    return Object.entries(m)
      .map(([name, dishes]) => ({ name, dishes }))
      .sort((a, b) => b.dishes - a.dishes);
  }, [filtered]);

  const top = byMenu.slice(0, 8);
  const maxVal = top.length ? Math.max(...top.map((t) => t.dishes)) : 1;

  // daily totals across the selected range
  const daily = useMemo(() => {
    const days = rangeDates(start, end).map((d) => toInputDate(d));
    const map = {};
    for (const row of filtered) {
      const key = toInputDate(new Date(row.created_at));
      map[key] = (map[key] || 0) + Number(row.quantity || 0);
    }
    return days.map((d) => ({ date: d, count: map[d] || 0 }));
  }, [filtered, start, end]);

  const daysCount = daily.length || 1;
  const maxDaily = Math.max(...daily.map((d) => d.count), 1);

  return (
    <div className="panel">
      <h3 className="section-title">ช่วงเวลาตามวันที่ (ขั้นต่ำ 3 เดือน)</h3>

      <div className="date-controls">
        <label className="muted">จาก</label>
        <input className="input" type="date" value={start} min={toInputDate(minDateObj)} max={toInputDate(today)} onChange={(e) => setStart(e.target.value)} />
        <label className="muted">ถึง</label>
        <input className="input" type="date" value={end} min={toInputDate(minDateObj)} max={toInputDate(today)} onChange={(e) => setEnd(e.target.value)} />
        <div className="muted" style={{ marginLeft: "auto" }}>แสดงผล {filtered.length} รายการ</div>
      </div>

      <h4 className="section-subtitle">กราฟเปรียบเทียบเมนูขายดี (ยอดจำนวนจาน)</h4>
      {top.length === 0 ? (
        <p className="empty-row">ยังไม่มีข้อมูลในช่วงวันที่เลือก</p>
      ) : (
        <div className="chart-wrap" style={{ marginBottom: 12 }}>
          <svg className="chart-svg" width="100%" height={top.length * 48} viewBox={`0 0 900 ${top.length * 48}`} preserveAspectRatio="xMinYMid">
            {top.map((t, i) => {
              const y = i * 48;
              const barWidth = (t.dishes / maxVal) * 560;
              return (
                <g key={t.name} transform={`translate(0, ${y})`}>
                  <text x={8} y={20} className="chart-label">{`${i + 1}. ${t.name}`}</text>
                  <rect x={280} y={6} width={barWidth} height={22} fill="#3b82f6" rx={6} />
                  <text x={290 + barWidth} y={22} className="chart-value">{t.dishes}</text>
                </g>
              );
            })}
          </svg>
        </div>
      )}

      <h4 className="section-subtitle">กราฟตามวัน (แสดงวัน/เดือน)</h4>
      <div className="chart-wrap">
        <svg className="chart-svg" width="100%" height={160} viewBox={`0 0 900 160`} preserveAspectRatio="xMinYMid">
          {/* bars */}
          {daily.map((d, i) => {
            const left = 40 + (i * (800 / daysCount));
            const w = Math.max(2, Math.floor(800 / daysCount) - 2);
            const h = Math.round((d.count / maxDaily) * 80);
            const y = 100 - h;
            return (
              <g key={d.date} transform={`translate(${left},0)`}> 
                <rect x={0} y={y} width={w} height={h} fill="#60a5fa" rx={2} />
              </g>
            );
          })}

          {/* x-axis labels (every Nth tick) */}
          {(() => {
            const ticks = Math.min(8, daysCount);
            const step = Math.max(1, Math.ceil(daysCount / ticks));
            const list = [];
            for (let i = 0; i < daysCount; i += step) {
              const d = daily[i];
              const x = 40 + (i * (800 / daysCount)) + 2;
              list.push(<text key={d.date} x={x} y={126} className="chart-label">{formatDM(d.date)}</text>);
            }
            return list;
          })()}

          {/* axis baseline */}
          <line x1={36} y1={104} x2={860} y2={104} stroke="#E6EEF9" strokeWidth={1} />
        </svg>
      </div>
    </div>
  );
}
