import { useRef, useState } from 'react';
import { Navigate, useLocation, useSearchParams } from 'react-router-dom';
import { differenceInCalendarDays, format, isValid, parseISO, startOfToday } from 'date-fns';
import { toast } from 'react-toastify';

import { useAuth } from '../../../hooks';
import { api, errorMessageFrom, fieldErrorsFrom } from '@/utils/axios';
import DatePickerWithRange from './DatePickerWithRange';
import { formatPrice } from '@/utils/currency';
import { Button } from '@/components/ui/button';
import { checkField } from '@/components/ui/AuthLayout';
import { ErrorNote } from '@/components/ui/PageStates';

const toISODate = (date) => format(date, 'yyyy-MM-dd');

// Dates and guests carried in the address (?check_in=&check_out=&guests=), so a
// guest who signs in to book comes back to the same choice. Defaults to one
// no dates, so the guest picks free ones on the calendar.
const initialChoice = (params, maxGuests) => {
  const today = startOfToday();
  const from = parseISO(params.get('check_in') || '');
  const to = parseISO(params.get('check_out') || '');
  const datesOk = isValid(from) && isValid(to) && from >= today && to > from;
  const guests = Number(params.get('guests'));
  return {
    dateRange: datesOk ? { from, to } : { from: undefined, to: undefined },
    guests: Number.isInteger(guests) && guests >= 1 && guests <= maxGuests ? guests : 1,
  };
};

const BookingWidget = ({ place }) => {
  const { user, setUser } = useAuth();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const [initial] = useState(() => initialChoice(searchParams, place.max_guests));
  const [dateRange, setDateRange] = useState(initial.dateRange);
  const [guests, setGuests] = useState(initial.guests);
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [redirect, setRedirect] = useState(null);
  const [phone, setPhone] = useState('');
  const [phoneError, setPhoneError] = useState('');
  const inFlight = useRef(false);

  // Booking needs a phone number (Google sign-ups may not have one yet).
  const needsPhone = Boolean(user && !user.phone);

  // Saves the phone to the guest's profile before the booking starts.
  const savePhone = async () => {
    const problem = checkField.phone(phone);
    setPhoneError(problem);
    if (problem) return false;
    try {
      const { data } = await api.patch('/profile', { phone: phone.trim() });
      setUser(data.user);
      return true;
    } catch (error) {
      const fields = fieldErrorsFrom(error);
      setPhoneError(fields.phone ? fields.phone : errorMessageFrom(error));
      return false;
    }
  };

  const nights =
    dateRange?.from && dateRange?.to ? differenceInCalendarDays(dateRange.to, dateRange.from) : 0;
  const total = nights > 0 ? nights * place.nightly_price_cents + place.cleaning_charge_cents : 0;

  const handleBooking = async (e) => {
    e.preventDefault();
    if (!user) {
      const choice = new URLSearchParams({ guests: String(guests) });
      if (dateRange?.from && dateRange?.to) {
        choice.set('check_in', toISODate(dateRange.from));
        choice.set('check_out', toISODate(dateRange.to));
      }
      return setRedirect({ to: '/login', state: { from: `${location.pathname}?${choice}` } });
    }
    if (inFlight.current) return;
    if (nights < 1) {
      setErrors({});
      setFormError('Choose a check-in and a check-out date.');
      return;
    }

    let leaving = false;
    inFlight.current = true;
    setSubmitting(true);
    setErrors({});
    setFormError('');
    try {
      if (needsPhone && !(await savePhone())) return;
      const { data } = await api.post('/bookings', {
        booking: {
          listing_id: place.id,
          check_in: toISODate(dateRange.from),
          check_out: toISODate(dateRange.to),
          guests_count: Number(guests),
        },
      });
      if (data.checkout_url) {
        // Paystack's page takes M-Pesa or card, then returns to the booking.
        leaving = true;
        window.location.assign(data.checkout_url);
        return;
      }
      toast.success('Booked. Your stay is confirmed.');
      setRedirect({ to: `/account/bookings/${data.booking.id}` });
    } catch (error) {
      setErrors(fieldErrorsFrom(error));
      setFormError(errorMessageFrom(error));
    } finally {
      // Keep the button busy while the browser leaves for Paystack.
      if (!leaving) {
        inFlight.current = false;
        setSubmitting(false);
      }
    }
  };

  const isRequest = place.booking_type === 'request';
  let buttonLabel = 'Sign in to book';
  if (user) buttonLabel = isRequest ? 'Request and pay' : 'Book and pay';
  if (submitting) buttonLabel = 'Opening payment...';

  if (redirect) return <Navigate to={redirect.to} state={redirect.state} />;

  const dateErrors = [errors.base, errors.check_in, errors.check_out, errors.listing].filter(Boolean);

  return (
    <form onSubmit={handleBooking} className="rounded-2xl border border-ink/15 bg-paper p-5 md:p-6">
      <p className="flex items-baseline gap-2">
        <span className="tabular font-bold tracking-tight text-4xl leading-none">{formatPrice(place.nightly_price_cents, place.currency)}</span>
        <span className="text-ink/70">a night</span>
      </p>
      {place.cleaning_charge_cents > 0 && (
        <p className="mt-1 text-sm text-ink/60">
          Plus a {formatPrice(place.cleaning_charge_cents, place.currency)} cleaning charge per stay
        </p>
      )}

      <div className="mt-5 grid gap-4">
        <div className="grid gap-1.5">
          <label htmlFor="booking-dates" className="text-sm font-medium">
            Dates
          </label>
          <DatePickerWithRange
            id="booking-dates"
            value={dateRange}
            onChange={setDateRange}
            invalid={dateErrors.length > 0}
            unavailable={place.unavailable}
          />
          {(place.min_nights > 1 || place.max_nights < 30) && (
            <p className="text-sm text-ink/60">
              {place.min_nights > 1 && `At least ${place.min_nights} nights. `}
              {place.max_nights < 30 && `Up to ${place.max_nights} nights.`}
            </p>
          )}
        </div>
        <div className="grid gap-1.5">
          <label htmlFor="booking-guests" className="text-sm font-medium">
            Guests
          </label>
          <select
            id="booking-guests"
            value={guests}
            onChange={(e) => setGuests(e.target.value)}
            aria-invalid={errors.guests_count ? 'true' : undefined}
            aria-describedby={errors.guests_count ? 'booking-guests-error' : undefined}
            className="h-11 w-full rounded-xl border border-ink/25 bg-paper px-3 text-sm text-ink hover:border-ink/50 focus:border-ink focus:outline-none"
          >
            {Array.from({ length: place.max_guests }, (_, i) => i + 1).map((n) => (
              <option key={n} value={n}>
                {n} {n === 1 ? 'guest' : 'guests'}
              </option>
            ))}
          </select>
          {errors.guests_count && (
            <p id="booking-guests-error" className="text-sm text-red-700">
              Guests {errors.guests_count}
            </p>
          )}
        </div>
      </div>

      {needsPhone && (
        <div className="mt-4 grid gap-1.5">
          <label htmlFor="booking-phone" className="text-sm font-medium">
            Phone number
          </label>
          <input
            id="booking-phone"
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            maxLength={20}
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            aria-invalid={phoneError ? 'true' : undefined}
            aria-describedby={phoneError ? 'booking-phone-error' : 'booking-phone-hint'}
            className="h-11 w-full rounded-xl border border-ink/25 bg-paper px-3 text-sm text-ink hover:border-ink/50 focus:border-ink focus:outline-none"
          />
          {phoneError ? (
            <p id="booking-phone-error" className="text-sm text-red-700">
              {phoneError}
            </p>
          ) : (
            <p id="booking-phone-hint" className="text-sm text-ink/60">
              So the owner can reach you about your stay, e.g. +254 712 345 678
            </p>
          )}
        </div>
      )}

      {formError && (
        <ErrorNote className="mx-0 mt-4 bg-sand/70 text-sm">
          <p>{formError}</p>
          {dateErrors
            .filter((message) => message !== formError)
            .map((message) => (
              <p key={message}>{message}</p>
            ))}
        </ErrorNote>
      )}

      {nights > 0 && (
        <dl className="tabular mt-5 space-y-2 text-sm">
          <div className="flex justify-between">
            <dt className="text-ink/70">
              {formatPrice(place.nightly_price_cents, place.currency)} x {nights} {nights === 1 ? 'night' : 'nights'}
            </dt>
            <dd>{formatPrice(nights * place.nightly_price_cents, place.currency)}</dd>
          </div>
          {place.cleaning_charge_cents > 0 && (
            <div className="flex justify-between">
              <dt className="text-ink/70">Cleaning charge</dt>
              <dd>{formatPrice(place.cleaning_charge_cents, place.currency)}</dd>
            </div>
          )}
          <div className="flex justify-between border-t border-ink/15 pt-2 text-base font-semibold">
            <dt>Total</dt>
            <dd>{formatPrice(total, place.currency)}</dd>
          </div>
        </dl>
      )}

      <Button type="submit" size="lg" className="mt-5 w-full" disabled={submitting} aria-busy={submitting}>
        {buttonLabel}
      </Button>
      <p className="mt-3 text-center text-sm text-ink/60">
        {isRequest
          ? 'Pay by M-Pesa or card on Paystack. The owner replies within 24 hours; if they decline, you get all your money back.'
          : 'Pay by M-Pesa or card on Paystack. Your dates are held for 15 minutes while you pay.'}
      </p>
    </form>
  );
};

export default BookingWidget;
