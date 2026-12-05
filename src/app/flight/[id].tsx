import { useLocalSearchParams } from 'expo-router';

import { FlightDetailScreen } from '@/screens/flight-detail';

export default function FlightDetailRoute() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <FlightDetailScreen flightId={id} />;
}
