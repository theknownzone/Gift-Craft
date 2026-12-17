type Props = { size?: number; className?: string; labelled?: boolean }

export function CrateMark({ size = 28, className, labelled = false }: Props) {
  return <img src={import.meta.env.BASE_URL + 'crato-192.png'}
    width={size} height={size} alt={labelled ? 'Card Crate' : ''}
    className={`mark ${className ?? ''}`} style={{ borderRadius: '28%' }} />
}
