// Picker dat z polską lokalizacją (date-fns/pl), formatem dd.MM.yyyy i walidacją minDate.
import DatePicker from 'react-datepicker';
import { pl } from 'date-fns/locale/pl';
import 'react-datepicker/dist/react-datepicker.css';

interface Props {
  value: string;
  onChange: (val: string) => void;
  min?: string;
  required?: boolean;
  className?: string;
}

export default function PolishDatePicker({ value, onChange, min, required, className }: Props) {
  const selected = value ? new Date(value + 'T00:00:00') : null;
  const minDate  = min   ? new Date(min   + 'T00:00:00') : undefined;

  // Konwertuje Date na string YYYY-MM-DD bez przesunięcia strefy czasowej.
  const toLocalDateString = (d: Date) => {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  };

  return (
    <DatePicker
      selected={selected}
      onChange={(d: Date | null) => onChange(d ? toLocalDateString(d) : '')}
      locale={pl}
      dateFormat="dd.MM.yyyy"
      placeholderText="dd.mm.rrrr"
      minDate={minDate}
      calendarStartDay={1}
      required={required}
      className={className}
      popperPlacement="bottom-start"
    />
  );
}
