import clsx from 'clsx';
import { useId } from 'react';
import { AreaSign, type CareArea } from '@careconnect/design-system';
import { PortalIcon } from './PortalIcon';
import '../styles/shared.css';
import './OptionPlates.css';

export interface OptionPlate {
  value: string;
  label: string;
  description?: string;
  /** Area of care whose plate and colour mark this option. */
  area: CareArea;
}

export interface OptionPlatesProps {
  name: string;
  legend: string;
  options: OptionPlate[];
  value: string;
  onChange: (value: string) => void;
}

/**
 * A single choice set as rounded selectable cards: native radio buttons (arrow keys, one tab stop),
 * each card led by its area's hue tile. The selected card takes an evergreen ring and a check.
 */
export function OptionPlates({ name, legend, options, value, onChange }: OptionPlatesProps) {
  const id = useId();
  return (
    <fieldset className="portal-plates">
      <legend className="portal-plates__legend">{legend}</legend>
      <div className="portal-plates__grid">
        {options.map((o) => {
          const checked = o.value === value;
          return (
            <label
              key={o.value}
              className={clsx('portal-plate', `portal-plate--${o.area}`, checked && 'portal-plate--checked')}
            >
              <input
                className="portal-plate__input"
                type="radio"
                name={name}
                value={o.value}
                checked={checked}
                onChange={() => onChange(o.value)}
                aria-labelledby={`${id}-${o.value}-label`}
                aria-describedby={o.description ? `${id}-${o.value}` : undefined}
              />
              <span className="portal-plate__band">
                <AreaSign area={o.area} size="lg" aria-hidden />
                <span className="portal-plate__tick" aria-hidden>
                  {checked && <PortalIcon name="check" className="portal-plate__check" />}
                </span>
              </span>
              <span id={`${id}-${o.value}-label`} className="portal-plate__label">
                {o.label}
              </span>
              {o.description && (
                <span id={`${id}-${o.value}`} className="portal-plate__desc">
                  {o.description}
                </span>
              )}
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}
