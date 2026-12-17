'use client';

import * as Select from '@radix-ui/react-select';
import { useCallback, useState } from 'react';
import { createPortal } from 'react-dom';
import { Icon } from './icon';
import { RequiredMark } from './required-mark';
import './gift-select.css';

export function GiftSelect({
  id,
  name = id,
  title,
  value,
  placeholder,
  options,
  onChange,
  disabled,
  hideLabel = false,
  allowClear = true,
  required = false,
  compact = false,
}: {
  id: string;
  name?: string;
  title: string;
  value: string;
  placeholder: string;
  options: { value: string; label: string }[];
  onChange: (value: string) => void;
  disabled?: boolean;
  hideLabel?: boolean;
  allowClear?: boolean;
  required?: boolean;
  compact?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const bindDismissSurface = useCallback((surface: HTMLDivElement | null) => {
    if (!surface) return;
    const dismissOnTouch = (event: TouchEvent) => {
      if (!event.cancelable) return;
      // A delayed compatibility click can land on the trigger after the surface is removed.
      event.preventDefault();
      setOpen(false);
    };
    surface.addEventListener('touchstart', dismissOnTouch, { passive: false });
    return () => surface.removeEventListener('touchstart', dismissOnTouch);
  }, []);
  const choices = allowClear ? [{ value: '__any__', label: placeholder }, ...options] : options;
  return (
    <div className="gift-control-field">
      <label id={`${id}-label`} htmlFor={id} className={hideLabel ? 'visually-hidden' : undefined}>
        <span>
          {title} {required && <RequiredMark />}
        </span>
      </label>
      <Select.Root
        open={open}
        onOpenChange={setOpen}
        name={name}
        value={value}
        onValueChange={(next) => onChange(next === '__any__' ? '' : next)}
        disabled={disabled}
        required={required}
      >
        <Select.Trigger
          id={id}
          aria-labelledby={`${id}-label`}
          aria-description={
            compact ? options.find((option) => option.value === value)?.label : undefined
          }
          className="gift-control-trigger"
        >
          {compact ? <span>{title}</span> : <Select.Value placeholder={placeholder} />}
          <Select.Icon>
            <Icon name="chevron" size={18} />
          </Select.Icon>
        </Select.Trigger>
        {open &&
          createPortal(
            <div
              aria-hidden="true"
              className="gift-select-dismiss"
              ref={bindDismissSurface}
              onPointerDown={(event) => event.stopPropagation()}
              onClick={() => setOpen(false)}
            />,
            document.body,
          )}
        <Select.Portal>
          <Select.Content
            className={compact ? 'gift-select-menu gift-select-menu--compact' : 'gift-select-menu'}
            position="popper"
            side="bottom"
            align={compact ? 'center' : 'start'}
            sideOffset={6}
            collisionPadding={12}
          >
            <Select.ScrollUpButton className="gift-select-scroll">↑</Select.ScrollUpButton>
            <Select.Viewport className="gift-select-options">
              {choices.map((option) => (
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
