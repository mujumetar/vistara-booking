import type { TravelReminderNotification } from '../src/types.js';
import { dispatchTravelReminderEmail } from './email.js';
import { getStore, istTodayDate, nowTimestamp, saveStore } from './store.js';

export async function runTravelReminderSweep(): Promise<{
  checked_for_date: string;
  triggered: TravelReminderNotification[];
}> {
  const store = getStore();
  const tomorrow = istTodayDate(1);
  if (store.settings.auto_travel_reminders === false) {
    return { checked_for_date: tomorrow, triggered: [] };
  }
  const triggered: TravelReminderNotification[] = [];

  for (const b of store.bookings) {
    if (b.status === 'Cancelled' || b.status === 'Completed') continue;
    if (b.travel_date !== tomorrow) continue;
    if (b.reminder_sent_for_date === b.travel_date) continue;

    store.counters.reminder += 1;
    const notif: TravelReminderNotification = {
      id: store.counters.reminder,
      booking_id: b.id,
      booking_ref: b.booking_ref,
      travel_date: b.travel_date,
      customer_name: b.customer_name,
      phone: b.phone,
      destination: b.destination,
      check_in: b.check_in,
      check_out: b.check_out,
      resort_name: b.resort_name,
      pickup_location: b.pickup_location,
      pickup_time: b.pickup_time,
      drop_location: b.drop_location,
      drop_time: b.drop_time,
      activities: b.activities,
      sightseeing: b.sightseeing,
      itinerary: b.itinerary,
      advance_paid: b.advance_paid,
      balance_amount: b.balance_amount,
      internal_remarks: b.internal_remarks || '',
      salesperson_name: b.salesperson_name,
      is_read: false,
      triggered_at: nowTimestamp(),
    };

    store.reminders.push(notif);
    b.reminder_sent_for_date = b.travel_date;
    triggered.push(notif);

    await dispatchTravelReminderEmail(b);
  }

  if (triggered.length > 0) {
    saveStore();
  }

  return { checked_for_date: tomorrow, triggered };
}
