// Wyświetla ocenę hotelu jako gwiazdki (★/☆) w rozmiarze sm/md/lg.
interface Props {
  stars: number;
  size?: 'sm' | 'md' | 'lg';
}

export default function StarRating({ stars, size = 'md' }: Props) {
  const sizeClass = size === 'sm' ? 'text-sm' : size === 'lg' ? 'text-xl' : 'text-base';

  return (
    <span className={`text-yellow-500 ${sizeClass}`}>
      {'★'.repeat(stars)}{'☆'.repeat(5 - stars)}
    </span>
  );
}