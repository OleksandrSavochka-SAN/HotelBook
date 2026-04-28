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
  const selected = value ? new Date(value) : null;
  const minDate  = min   ? new Date(min)   : undefined;

  return (
    <DatePicker
      selected={selected}
      onChange={(d) => onChange(d ? d.toISOString().split('T')[0] : '')}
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
