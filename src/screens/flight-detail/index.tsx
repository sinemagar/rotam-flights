import { ScreenPlaceholder } from '@/components/screen-placeholder';

type FlightDetailScreenProps = {
  flightId: string;
};

export function FlightDetailScreen({ flightId }: FlightDetailScreenProps) {
  return <ScreenPlaceholder title="Uçuş Detayı" description={`Uçuş kimliği: ${flightId}`} />;
}
