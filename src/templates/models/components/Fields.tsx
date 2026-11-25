import { Button } from '@ui-sdk/react/button';
import { Field, FieldLabel } from '@ui-sdk/react/field';
import { NumberInput, NumberInputControl, NumberInputGroup, NumberInputScrubArea } from '@ui-sdk/react/number-input';
import { Select, SelectContent, SelectItem, SelectItemIndicator, SelectTrigger, SelectValue } from '@ui-sdk/react/select';
import { Slider, SliderControl, SliderIndicator, SliderThumb, SliderTrack } from '@ui-sdk/react/slider';
import { Switch, SwitchThumb } from '@ui-sdk/react/switch';
import { Check, ChevronDown, type LucideIcon } from 'lucide-react';
import type { ComponentProps } from 'react';

export const Action = ({ className = '', ...props }: ComponentProps<typeof Button>) =>
  <Button className={`ms-button ${className}`} {...props} />;

export function IconAction({ icon: Icon, label, ...props }: ComponentProps<typeof Action> & { icon: LucideIcon; label: string }) {
  return <Action {...props} className={`ms-icon-button ${props.className ?? ''}`} aria-label={label} title={label}><Icon size={16} aria-hidden="true" /></Action>;
}

export function Choice<T extends string>({ label, value, options, onChange, compact = false }: {
  label: string; value: T; options: { value: T; label: string }[]; onChange: (value: T) => void; compact?: boolean;
}) {
  return (
    <Select<T> value={value} items={options} onValueChange={(next) => { if (next !== null) onChange(next); }}>
      {!compact && <div className="ms-field-label">{label}</div>}
      <SelectTrigger aria-label={label} className={`ms-select-trigger ${compact ? 'ms-select-compact' : ''}`}>
        <SelectValue /> <ChevronDown size={13} aria-hidden="true" />
      </SelectTrigger>
      <SelectContent className="ms-select-menu" sideOffset={6} align={compact ? 'end' : 'start'}>
        {options.map(({ value: id, label: option }) => (
          <SelectItem key={id} value={id} className="ms-select-option">
            {option}<SelectItemIndicator className="ms-select-check"><Check size={14} /></SelectItemIndicator>
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

export function NumericField({ label, value, min, max, step = 1, onChange, unit, accessibleLabel, compact = false }: {
  label: string; value: number; min: number; max: number; step?: number; onChange: (value: number) => void;
  unit?: string; accessibleLabel?: string; compact?: boolean;
}) {
  return (
    <NumberInput className={compact ? 'ms-number ms-number-compact' : 'ms-number'} value={value} min={min} max={max} step={step}
      onValueChange={(next) => { if (next !== null) onChange(next); }}>
      <NumberInputGroup className="ms-number-group">
        <NumberInputScrubArea className="ms-number-label" pixelsPerStep={5}>{label}</NumberInputScrubArea>
        <NumberInputControl aria-label={accessibleLabel ?? label} />
        {unit && <span className="ms-number-unit" aria-hidden="true">{unit}</span>}
      </NumberInputGroup>
    </NumberInput>
  );
}

export function RangeField({ label, value, min, max, step = 1, onChange, timeline = false }: {
  label: string; value: number; min: number; max: number; step?: number; onChange: (value: number) => void; timeline?: boolean;
}) {
  return (
    <Field className={timeline ? 'ms-range ms-timeline-slider' : 'ms-range'}>
      <div className={timeline ? 'sr-only' : 'ms-range-label'}>
        <FieldLabel>{label}</FieldLabel>
        {!timeline && <output>{Number(value.toFixed(2))}</output>}
      </div>
      <Slider<number> value={value} min={min} max={max} step={step} onValueChange={onChange}>
        <SliderControl className="ms-range-control">
          <SliderTrack className="ms-range-track">
            <SliderIndicator className="ms-range-indicator" />
            <SliderThumb className="ms-range-thumb" />
          </SliderTrack>
        </SliderControl>
      </Slider>
    </Field>
  );
}

export function ToggleField({ label, checked, onChange }: { label: string; checked: boolean; onChange: (checked: boolean) => void }) {
  return (
    <label className="ms-toggle-row">
      <span>{label}</span>
      <Switch aria-label={label} checked={checked} onCheckedChange={onChange} className="ms-toggle"><SwitchThumb className="ms-toggle-thumb" /></Switch>
    </label>
  );
}
