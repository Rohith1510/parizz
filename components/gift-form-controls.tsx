'use client';

import { useState } from 'react';
import * as Select from '@radix-ui/react-select';
import * as Popover from '@radix-ui/react-popover';
import { todayInIndia } from '@/lib/domain';
import { RequiredMark } from './required-mark';
import { Icon } from './icon';
import { GiftCalendar, calendarDate } from './gift-calendar';
import '@daypicker/react/style.css';
import './gift-form-controls.css';

export function GiftSelect({
  id,
  title,
  value,
  placeholder,
  options,
  onChange,
  disabled,
}: {
  id: string;
  title: string;
  value: string;
  placeholder: string;
  options: { value: string; label: string }[];
  onChange: (value: string) => void;
  disabled?: boolean;
}) {
  return (
    <div className="gift-control-field">
      <label id={`${id}-label`} htmlFor={id}>
        {title}
      </label>
      <Select.Root
        name={id}
        value={value}
        onValueChange={(next) => onChange(next === '__any__' ? '' : next)}
        disabled={disabled}
      >
        <Select.Trigger id={id} aria-labelledby={`${id}-label`} className="gift-control-trigger">
          <Select.Value placeholder={placeholder} />
          <Select.Icon>
            <Icon name="chevron" size={18} />
          </Select.Icon>
        </Select.Trigger>
        <Select.Portal>
          <Select.Content
            className="gift-select-menu"
            position="popper"
            align="start"
            sideOffset={6}
            collisionPadding={12}
          >
            <Select.ScrollUpButton className="gift-select-scroll">↑</Select.ScrollUpButton>
            <Select.Viewport className="gift-select-options">
              {[{ value: '__any__', label: placeholder }, ...options].map((option) => (
                <Select.Item key={option.value} value={option.value} className="gift-select-option">
                  <Select.ItemText>{option.label}</Select.ItemText>
                  <Select.ItemIndicator>
                    <Icon name="check" size={18} />
                  </Select.ItemIndicator>
                </Select.Item>
              ))}
            </Select.Viewport>
            <Select.ScrollDownButton className="gift-select-scroll">↓</Select.ScrollDownButton>
          </Select.Content>
        </Select.Portal>
      </Select.Root>
    </div>
  );
}

function dateValue(day: Date) {
  return `${day.getFullYear()}-${String(day.getMonth() + 1).padStart(2, '0')}-${String(day.getDate()).padStart(2, '0')}`;
}

export function GiftDatePicker({
  id,
  title,
  value,
  onChange,
  disabled,
}: {
  id: string;
  title: string;
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [today, setToday] = useState(todayInIndia);
  const selected = calendarDate(value || today);
  const lastDay = calendarDate(today);
  const choose = (day: Date) => {
    const next = dateValue(day);
    if (next > today) return;
    onChange(next);
    setOpen(false);
  };
  return (
    <div className="gift-control-field">
      <label id={`${id}-label`} htmlFor={id}>
        <span>
          {title} <RequiredMark />
        </span>
      </label>
      <input type="hidden" name={id} value={value} />
      <Popover.Root
        open={open}
        onOpenChange={(next) => {
          if (next) setToday(todayInIndia());
          setOpen(next);
        }}
      >
        <Popover.Trigger asChild>
          <button
            type="button"
            id={id}
            className="gift-control-trigger"
            aria-labelledby={`${id}-label ${id}-value`}
            disabled={disabled}
          >
            <span id={`${id}-value`}>
              {new Intl.DateTimeFormat('en-IN', {
                day: 'numeric',
                month: 'short',
                year: 'numeric',
                timeZone: 'Asia/Kolkata',
              }).format(selected)}
            </span>
            <svg
              width="19"
              height="19"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.7"
              aria-hidden="true"
            >
              <rect x="3" y="5" width="18" height="16" rx="3" />
              <path d="M7 2v6m10-6v6M3 11h18m-12 4h3" />
            </svg>
          </button>
        </Popover.Trigger>
        <Popover.Portal>
          <Popover.Content
            className="gift-date-popover"
            align="start"
            sideOffset={8}
            collisionPadding={12}
            aria-label="Choose a date"
            onOpenAutoFocus={(event) => event.preventDefault()}
          >
            <GiftCalendar value={value} today={today} onSelect={choose} />
            <div className="gift-date-footer">
              <button type="button" className="text-button" onClick={() => choose(lastDay)}>
                Today
              </button>
              <Popover.Close className="text-button" type="button">
                Close
              </Popover.Close>
            </div>
          </Popover.Content>
        </Popover.Portal>
      </Popover.Root>
    </div>
  );
}
