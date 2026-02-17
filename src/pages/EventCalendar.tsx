import { useEffect, useState } from 'react'
import { API_BASE } from '../api'

interface EventItem {
  id: number
  title: string
  date: string
  time: string
  venue: string
  description: string
}

export function EventCalendar() {
  const [events, setEvents] = useState<EventItem[]>([])
  const [loading, setLoading] = useState(true)
  const [monthView, setMonthView] = useState(() => {
    const d = new Date()
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
  })

  useEffect(() => {
    const fetchEvents = async () => {
      try {
        setLoading(true)
        const res = await fetch(`${API_BASE}/api/events`)
        if (res.ok) {
          const data = await res.json()
          setEvents(data)
        }
      } catch {
        setEvents([])
      } finally {
        setLoading(false)
      }
    }
    fetchEvents()
  }, [])

  const [y, m] = monthView.split('-').map(Number)
  const firstDay = new Date(y, m - 1, 1)
  const lastDay = new Date(y, m, 0)
  const startPad = firstDay.getDay()
  const daysInMonth = lastDay.getDate()
  const calendarDays: (number | null)[] = [...Array(startPad).fill(null), ...Array.from({ length: daysInMonth }, (_, i) => i + 1)]

  const eventsByDate: Record<string, EventItem[]> = {}
  events.forEach((ev) => {
    const key = ev.date
    if (!eventsByDate[key]) eventsByDate[key] = []
    eventsByDate[key].push(ev)
  })

  const monthName = firstDay.toLocaleString('default', { month: 'long', year: 'numeric' })

  const goPrev = () => {
    const [yy, mm] = monthView.split('-').map(Number)
    if (mm === 1) setMonthView(`${yy - 1}-12`)
    else setMonthView(`${yy}-${String(mm - 1).padStart(2, '0')}`)
  }
  const goNext = () => {
    const [yy, mm] = monthView.split('-').map(Number)
    if (mm === 12) setMonthView(`${yy + 1}-01`)
    else setMonthView(`${yy}-${String(mm + 1).padStart(2, '0')}`)
  }

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-50 sm:text-3xl">
          Event Calendar
        </h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Campus events and workshops.
        </p>
      </header>

      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-700 dark:bg-slate-800/50">
        <div className="mb-4 flex items-center justify-between">
          <button
            type="button"
            onClick={goPrev}
            className="rounded-full p-2 text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-700"
          >
            ←
          </button>
          <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-50">{monthName}</h2>
          <button
            type="button"
            onClick={goNext}
            className="rounded-full p-2 text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-700"
          >
            →
          </button>
        </div>
        <div className="grid grid-cols-7 gap-1 text-center text-xs">
          {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
            <div key={d} className="py-1 font-medium text-slate-500 dark:text-slate-400">
              {d}
            </div>
          ))}
          {calendarDays.map((day, i) => {
            if (day === null) return <div key={`e-${i}`} />
            const dateKey = `${y}-${String(m).padStart(2, '0')}-${String(day).padStart(2, '0')}`
            const dayEvents = eventsByDate[dateKey] || []
            return (
              <div
                key={dateKey}
                className={`min-h-14 rounded-lg border p-1 ${
                  dayEvents.length
                    ? 'border-blue-300 bg-blue-50 dark:border-blue-800 dark:bg-blue-950/30'
                    : 'border-slate-100 dark:border-slate-700'
                }`}
              >
                <span className="text-slate-700 dark:text-slate-300">{day}</span>
                {dayEvents.slice(0, 2).map((ev) => (
                  <div
                    key={ev.id}
                    className="mt-0.5 truncate rounded bg-blue-200/80 px-1 text-[10px] text-blue-900 dark:bg-blue-900/50 dark:text-blue-100"
                    title={ev.title}
                  >
                    {ev.title}
                  </div>
                ))}
                {dayEvents.length > 2 && (
                  <div className="mt-0.5 text-[10px] text-slate-500 dark:text-slate-400">+{dayEvents.length - 2}</div>
                )}
              </div>
            )
          })}
        </div>
      </div>

      {loading && <p className="text-sm text-slate-500 dark:text-slate-400">Loading events…</p>}
      <section>
        <h2 className="mb-3 text-sm font-semibold text-slate-900 dark:text-slate-50">Upcoming events</h2>
        <ul className="space-y-3">
          {events
            .filter((e) => e.date >= new Date().toISOString().slice(0, 10))
            .sort((a, b) => a.date.localeCompare(b.date))
            .map((ev) => (
              <li
                key={ev.id}
                className="flex flex-col gap-1 rounded-xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-700 dark:bg-slate-800/50 sm:flex-row sm:items-center sm:justify-between"
              >
                <div>
                  <h3 className="font-medium text-slate-900 dark:text-slate-50">{ev.title}</h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">{ev.description}</p>
                </div>
                <div className="flex shrink-0 flex-wrap gap-2 text-xs text-slate-600 dark:text-slate-400">
                  <span>📅 {ev.date}</span>
                  <span>🕐 {ev.time}</span>
                  <span>📍 {ev.venue}</span>
                </div>
              </li>
            ))}
        </ul>
        {!loading && events.length === 0 && (
          <p className="text-sm text-slate-500 dark:text-slate-400">No events yet. Check back later.</p>
        )}
      </section>
    </div>
  )
}
