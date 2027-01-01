import { redirect } from 'next/navigation';

export default function AccumulatorPage() {
  redirect('/charts?mode=accumulator');
}
