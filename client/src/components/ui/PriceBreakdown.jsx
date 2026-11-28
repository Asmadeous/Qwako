import { formatPrice } from '@/utils/currency';

// Nights, cleaning charge and total for a booking.
const PriceBreakdown = ({ booking }) => (
  <dl className="tabular rounded-[28px] bg-paper p-5 text-sm sm:p-6">
    <div className="flex justify-between py-1">
      <dt className="text-ink/55">
        {formatPrice(booking.nightly_price_cents, booking.currency)} x {booking.nights}{' '}
        {booking.nights === 1 ? 'night' : 'nights'}
      </dt>
      <dd>{formatPrice(booking.nightly_price_cents * booking.nights, booking.currency)}</dd>
    </div>
    {booking.cleaning_charge_cents > 0 && (
      <div className="flex justify-between py-1">
        <dt className="text-ink/55">Cleaning charge</dt>
        <dd>{formatPrice(booking.cleaning_charge_cents, booking.currency)}</dd>
      </div>
    )}
    <div className="mt-2 flex items-baseline justify-between border-t border-ink/[0.08] pt-3">
      <dt className="text-ink/55">Total</dt>
      <dd className="text-3xl font-light leading-none tracking-tight">{formatPrice(booking.total_cents, booking.currency)}</dd>
    </div>
  </dl>
);

export default PriceBreakdown;
