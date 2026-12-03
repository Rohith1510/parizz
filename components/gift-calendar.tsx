'use client';

import { useEffect, useId, useRef, useState } from 'react';
import { DayPicker, TZDate } from '@daypicker/react';
import { Icon } from './icon';

const FIRST_YEAR = 1900;

export function calendarDate(value: string) {
  const [year, month, day] = value.split('-').map(Number);
  return new TZDate(year, month - 1, day, 12, 0, 0, 'Asia/Kolkata');
}

function yearPage(year: number, lastYear: number) {
  return Math.max(FIRST_YEAR, lastYear - 11 - Math.floor((lastYear - year) / 12) * 12);
}

export function GiftCalendar({
  value,
  today,
  onSelect,
}: {
  value: string;
  today: string;
  onSelect: (day: Date) => void;
}) {
  const [view, setView] = useState<'days' | 'months' | 'years'>('days');
  const [month, setMonth] = useState(() => calendarDate(value || today));
  const lastDay = calendarDate(today);
  const lastYear = lastDay.getFullYear();
  const lastMonth = lastDay.getMonth();
  const year = month.getFullYear();
  const monthIndex = month.getMonth();
  const [firstYear, setFirstYear] = useState(() => yearPage(year, lastYear));
  const panelId = useId();
  const panel = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (view !== 'days') {
      (
        panel.current?.querySelector<HTMLButtonElement>(
          'button[aria-pressed="true"]:not(:disabled)',
        ) ?? panel.current?.querySelector<HTMLButtonElement>('button:not(:disabled)')
      )?.focus();
    }
  }, [view]);

  const navigate = (nextYear: number, nextMonth: number) => {
    const target = new TZDate(nextYear, nextMonth, 1, 12, 0, 0, 'Asia/Kolkata');
    const first = calendarDate(`${FIRST_YEAR}-01-01`);
    const last = new TZDate(lastYear, lastMonth, 1, 12, 0, 0, 'Asia/Kolkata');
    setMonth(target < first ? first : target > last ? last : target);
  };
  const previousDisabled =
    view === 'years'
      ? firstYear <= FIRST_YEAR
      : view === 'months'
        ? year <= FIRST_YEAR
        : year === FIRST_YEAR && monthIndex === 0;
  const nextDisabled =
    view === 'years'
      ? firstYear + 11 >= lastYear
      : view === 'months'
        ? year >= lastYear
        : year === lastYear && monthIndex >= lastMonth;
  const previous = () => {
    if (view === 'years') setFirstYear(Math.max(FIRST_YEAR, firstYear - 12));
    else navigate(year - (view === 'months' ? 1 : 0), monthIndex - (view === 'days' ? 1 : 0));
  };
  const next = () => {
    if (view === 'years') setFirstYear(Math.min(lastYear - 11, firstYear + 12));
    else navigate(year + (view === 'months' ? 1 : 0), monthIndex + (view === 'days' ? 1 : 0));
  };
  const monthName = new Intl.DateTimeFormat('en-IN', {
    month: 'long',
    timeZone: 'Asia/Kolkata',
  }).format(month);
  return (
    <div className="gift-calendar">
      <div className="gift-calendar-header">
        <button
          type="button"
          className="gift-calendar-arrow"
          aria-label={
            view === 'years'
              ? 'Previous 12 years'
              : view === 'months'
                ? 'Previous year'
                : 'Previous month'
          }
          disabled={previousDisabled}
          onClick={previous}
        >
          <svg
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            aria-hidden="true"
          >
            <path d="m14 6-6 6 6 6" />
          </svg>
        </button>
        <div className="gift-calendar-switches">
          <button
            type="button"
            className="gift-calendar-switch"
            aria-label="Choose month"
            aria-expanded={view === 'months'}
            aria-controls={panelId}
            onClick={() => setView(view === 'months' ? 'days' : 'months')}
          >
            {monthName}
            <Icon name="chevron" size={14} />
          </button>
          <button
            type="button"
            className="gift-calendar-switch"
            aria-label="Choose year"
            aria-expanded={view === 'years'}
            aria-controls={panelId}
            onClick={() => {
              setFirstYear(yearPage(year, lastYear));
              setView(view === 'years' ? 'days' : 'years');
            }}
          >
            {year}
            <Icon name="chevron" size={14} />
          </button>
        </div>
        <button
          type="button"
          className="gift-calendar-arrow"
          aria-label={
            view === 'years' ? 'Next 12 years' : view === 'months' ? 'Next year' : 'Next month'
          }
          disabled={nextDisabled}
          onClick={next}
        >
          <svg
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            aria-hidden="true"
          >
            <path d="m10 6 6 6-6 6" />
          </svg>
        </button>
      </div>
      <div id={panelId} ref={panel}>
        {view === 'days' && (
          <DayPicker
            className="parizz-calendar"
            mode="single"
            required
            autoFocus
            timeZone="Asia/Kolkata"
            selected={calendarDate(value || today)}
            onSelect={onSelect}
            month={month}
            onMonthChange={(day) => navigate(day.getFullYear(), day.getMonth())}
            today={lastDay}
            hideNavigation
            classNames={{ month_caption: 'visually-hidden' }}
            startMonth={calendarDate(`${FIRST_YEAR}-01-01`)}
            endMonth={lastDay}
            disabled={[{ after: lastDay }, { before: calendarDate(`${FIRST_YEAR}-01-01`) }]}
            showOutsideDays
            fixedWeeks
            weekStartsOn={1}
          />
        )}
        {view === 'months' && (
          <div className="gift-calendar-options" role="group" aria-label="Choose a month">
            {Array.from({ length: 12 }, (_, index) => {
              const date = new TZDate(year, index, 1, 12, 0, 0, 'Asia/Kolkata');
              return (
                <button
                  key={index}
                  type="button"
                  aria-label={new Intl.DateTimeFormat('en-IN', {
                    month: 'long',
                    timeZone: 'Asia/Kolkata',
                  }).format(date)}
                  aria-pressed={index === monthIndex}
                  disabled={year === lastYear && index > lastMonth}
                  onClick={() => {
                    navigate(year, index);
                    setView('days');
                  }}
                >
                  {new Intl.DateTimeFormat('en-IN', {
                    month: 'short',
                    timeZone: 'Asia/Kolkata',
                  }).format(date)}
                </button>
              );
            })}
          </div>
        )}
        {view === 'years' && (
          <>
            <p className="gift-calendar-period" aria-live="polite">
              {firstYear}–{Math.min(firstYear + 11, lastYear)}
            </p>
            <div className="gift-calendar-options" role="group" aria-label="Choose a year">
              {Array.from({ length: 12 }, (_, index) => firstYear + index).map((option) => (
                <button
                  key={option}
                  type="button"
                  aria-pressed={option === year}
                  disabled={option > lastYear}
                  onClick={() => {
                    navigate(option, monthIndex);
                    setView('months');
                  }}
                >
                  {option}
                </button>
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
