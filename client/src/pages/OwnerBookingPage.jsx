import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { format, parseISO } from 'date-fns';
import { toast } from 'react-toastify';
import { CalendarClock, ChevronLeft, Mail, MessageSquare, Pencil, Phone, Plus, Trash2, Undo2, Users } from 'lucide-react';
import { ErrorNote } from '@/components/ui/PageStates';

import AccountNav from '@/components/ui/AccountNav';
import { useAuth } from '../../hooks';
import AddressLink from '@/components/ui/AddressLink';
import BookingDates from '@/components/ui/BookingDates';
import PriceBreakdown from '@/components/ui/PriceBreakdown';
import Spinner from '@/components/ui/Spinner';
import { Button, buttonVariants } from '@/components/ui/button';
import ConfirmDialog from '@/components/ui/ConfirmDialog';
import { api, errorMessageFrom } from '@/utils/axios';
import { formatPrice } from '@/utils/currency';
import { bookingStatusLabel, channelName } from '@/utils/bookingStatus';
import RescheduleDialog from '@/components/ui/RescheduleDialog';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogTitle } from '@/components/ui/dialog';
import { isOwner } from '@/utils/roles';

const when = (iso) => format(parseISO(iso), 'd MMM yyyy, HH:mm');

const PAYMENT_STATUS = {
  succeeded: 'Paid',
  pending: 'Started, not paid',
  failed: 'Failed',
};

const METHODS = [
  { id: 'cash', label: 'Cash' },
  { id: 'mpesa', label: 'M-Pesa' },
  { id: 'bank', label: 'Bank transfer' },
  { id: 'card', label: 'Card' },
];

// One booking. Staff run the stay (accept, dates, guest count, messages);
// money, cancelling, declining and deleting are for the owner.
const OwnerBookingPage = () => {
  const { user } = useAuth();
  const owner = isOwner(user);
  const { id } = useParams();
  const [booking, setBooking] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  // 'cancel', 'accept', 'decline', { type: 'refund' | 'mark', payment }
  const [confirm, setConfirm] = useState(null);
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState('');
  const [reason, setReason] = useState('');
  const [rescheduling, setRescheduling] = useState(false);
  const [messaging, setMessaging] = useState(false);
  const [message, setMessage] = useState('');
  const [guestsCount, setGuestsCount] = useState(1);
  const [amount, setAmount] = useState('');
  const [method, setMethod] = useState('cash');
  const navigate = useNavigate();

  useEffect(() => {
    let current = true;
    setLoading(true);
    api
      .get(`/admin/bookings/${id}`)
      .then(({ data }) => current && setBooking(data.booking))
      .catch((error) => current && setLoadError(errorMessageFrom(error)))
      .finally(() => current && setLoading(false));
    return () => {
      current = false;
    };
  }, [id]);

  const openConfirm = (value) => {
    setActionError('');
    setReason('');
    setConfirm(value);
  };

  const run = async (request, message) => {
    setBusy(true);
    setActionError('');
    try {
      const { data } = await request();
      setBooking(data.booking);
      setConfirm(null);
      toast.success(message);
    } catch (error) {
      setActionError(errorMessageFrom(error));
    } finally {
      setBusy(false);
    }
  };

  const cancelBooking = () => run(() => api.post(`/admin/bookings/${id}/cancel`, { reason }), 'Booking cancelled. The guest has been told.');
  const accept = () => run(() => api.post(`/admin/bookings/${id}/accept`), 'Request accepted. The guest has been told.');
  const decline = () => run(() => api.post(`/admin/bookings/${id}/decline`, { reason }), 'Request declined. The refund is due.');
  const changeGuests = (e) => {
    e.preventDefault();
    run(() => api.patch(`/admin/bookings/${id}`, { guests_count: guestsCount }), 'Number of guests saved.');
  };
  const recordPayment = (e) => {
    e.preventDefault();
    run(() => api.post(`/admin/bookings/${id}/record_payment`, { payment_amount: amount, payment_method: method }), 'Payment recorded.');
  };
  const removePayment = (payment) =>
    run(() => api.post(`/admin/bookings/${id}/remove_payment`, { payment_id: payment.id }), 'Payment removed.');
  const deleteBooking = async () => {
    setBusy(true);
    setActionError('');
    try {
      await api.delete(`/admin/bookings/${id}`);
      toast.success('Booking deleted.');
      navigate('/account/reservations', { replace: true });
    } catch (error) {
      setActionError(errorMessageFrom(error));
      setBusy(false);
    }
  };
  const markRefunded = (payment) =>
    run(() => api.post(`/admin/bookings/${id}/mark_refunded`, { payment_id: payment.id }), 'Refund recorded.');
  const refundThroughPaystack = (payment) =>
    run(() => api.post(`/admin/bookings/${id}/refund`, { payment_id: payment.id }), 'Refund sent through Paystack.');

  const startConversation = async (e) => {
    e.preventDefault();
    setBusy(true);
    setActionError('');
    try {
      const { data } = await api.post('/admin/conversations', { booking_id: id, body: message });
      navigate(`/account/inbox/${data.conversation.id}`);
    } catch (error) {
      setActionError(errorMessageFrom(error));
    } finally {
      setBusy(false);
    }
  };

  if (loading) return <Spinner label="Loading booking" />;

  const paid = booking?.payments.filter((p) => p.status === 'succeeded' && !p.refunded_at) ?? [];
  const paidTotal = paid.reduce((sum, p) => sum + p.amount_cents, 0);
  const refundsDue = booking?.payments.filter((p) => p.refund_due) ?? [];
  // What the guest still owes, after refunds made or due (as the API counts it).
  const owed = booking ? booking.total_cents - (booking.paid_cents - booking.refund_cents) : 0;

  return (
    <div>
      <AccountNav />
      <div className="mx-4 pb-24">
        <Link
          to="/account/reservations"
          className="-ml-1 inline-flex min-h-11 items-center gap-1 text-sm text-ink/70 transition-colors hover:text-ink"
        >
          <ChevronLeft aria-hidden className="size-4" />
          All bookings
        </Link>

        {!booking ? (
          <ErrorNote className="mx-0 mt-4">
            <p className="font-medium">We couldn't load that booking.</p>
            {loadError && <p className="text-sm text-ink/70">{loadError}</p>}
          </ErrorNote>
        ) : (
          <>
            {booking.status === 'requested' && (
              <section className="mt-2 mb-4 rounded-[28px] bg-paper p-5 ring-2 ring-gold sm:p-6 md:max-w-3xl">
                <h3 className="text-2xl font-normal tracking-tight">{booking.guest.name} asks to stay</h3>
                <p className="mt-1 text-sm text-ink/75">
                  They've paid and the dates are held. Answer by {when(booking.requested_until)}, or the request is
                  declined and they're refunded.
                </p>
                <div className="mt-4 flex flex-wrap gap-2">
                  <Button onClick={() => openConfirm('accept')}>Accept</Button>
                  {owner && (
                    <Button variant="danger-outline" onClick={() => openConfirm('decline')}>
                      Decline
                    </Button>
                  )}
                </div>
                {!owner && <p className="mt-3 text-sm text-ink/65">Only the owner can decline, because the guest is refunded.</p>}
              </section>
            )}

            {refundsDue.map((payment) => (
              <section key={payment.id} className="mt-2 mb-4 rounded-[28px] bg-paper p-5 ring-2 ring-gold sm:p-6 md:max-w-3xl">
                <h3 className="flex items-center gap-3 text-2xl font-normal tracking-tight">
                  <span className="grid size-11 shrink-0 place-items-center rounded-full bg-gold/20">
                    <Undo2 aria-hidden strokeWidth={1.75} className="size-5" />
                  </span>
                  Refund due: {formatPrice(payment.refund_cents ?? payment.amount_cents, payment.currency)}
                </h3>
                <p className="mt-3 text-sm text-ink/75">
                  {['cancelled_by_owner', 'cancelled_by_guest', 'declined'].includes(booking.status)
                    ? 'The guest paid, and this booking was cancelled or declined.'
                    : booking.status === 'confirmed'
                      ? 'The stay was shortened, so part of the payment goes back.'
                      : 'Paystack took this payment, but it could not confirm the stay (the hold had ended and the dates were taken, or the amount was wrong).'}{' '}
                  {payment.provider === 'manual'
                    ? `This was paid by ${channelName(payment.channel)}, outside the website. Give the money back yourself, then record it here.`
                    : 'Send it through Paystack from here, back to the M-Pesa number or card the guest paid with.'}
                </p>
                <div className="mt-4 flex flex-wrap gap-2">
                  {payment.provider !== 'manual' && (
                    <Button onClick={() => openConfirm({ type: 'refund', payment })}>
                      Refund {formatPrice(payment.refund_cents ?? payment.amount_cents, payment.currency)} through Paystack
                    </Button>
                  )}
                  <Button variant="outline" onClick={() => openConfirm({ type: 'mark', payment })}>
                    {payment.provider === 'manual' ? 'I gave the money back' : 'I refunded it in Paystack'}
                  </Button>
                </div>
              </section>
            ))}

            <div className="mt-2 grid gap-4 md:grid-cols-[minmax(0,1fr)_320px] md:items-start">
              <div className="rounded-[28px] bg-paper p-5 sm:p-6">
                <p className="inline-flex min-h-7 items-center rounded-full bg-gold px-3 text-xs font-medium text-ink">
                  {bookingStatusLabel(booking.status, { owner: true })}
                </p>
                <h2 className="mt-3 text-3xl font-light leading-tight tracking-tight">
                  <Link to={`/place/${booking.listing.id}`} className="hover:underline hover:decoration-ink/30 hover:underline-offset-4">
                    {booking.listing.title}
                  </Link>
                </h2>
                <AddressLink className="mt-2 text-sm" placeAddress={booking.listing.address} />
                <div className="mt-5 grid gap-2 text-ink/85">
                  <BookingDates booking={booking} />
                  <p className="flex items-center gap-2">
                    <Users aria-hidden strokeWidth={1.5} className="size-4" />
                    {booking.guests_count} {booking.guests_count === 1 ? 'guest' : 'guests'}
                    {booking.can_edit_guests && (
                      <button
                        type="button"
                        onClick={() => {
                          setActionError('');
                          setGuestsCount(booking.guests_count);
                          setConfirm('guests');
                        }}
                        className="ml-1 inline-flex min-h-11 items-center gap-1 text-sm font-medium underline underline-offset-4"
                      >
                        <Pencil aria-hidden className="size-3.5" />
                        Change
                      </button>
                    )}
                  </p>
                </div>
                {booking.cancel_reason && <p className="mt-3 text-sm text-ink/70">Reason: {booking.cancel_reason}</p>}
                <div className="mt-5 flex flex-wrap gap-2">
                  {booking.conversation_id ? (
                    <Link to={`/account/inbox/${booking.conversation_id}`} className={buttonVariants({ variant: 'outline' })}>
                      <MessageSquare aria-hidden className="size-4" />
                      Messages with the guest
                    </Link>
                  ) : (
                    <Button variant="outline" onClick={() => { setActionError(''); setMessaging(true); }}>
                      <MessageSquare aria-hidden className="size-4" />
                      Message the guest
                    </Button>
                  )}
                  {booking.can_reschedule && (
                    <Button variant="outline" onClick={() => setRescheduling(true)}>
                      <CalendarClock aria-hidden className="size-4" />
                      Change dates
                    </Button>
                  )}
                </div>
              </div>

              {owner && (
                <div className="md:col-start-2 md:row-span-2 md:row-start-1">
                  <PriceBreakdown booking={booking} />
                </div>
              )}

              <div className="md:col-start-1">
                <section className="rounded-[28px] bg-paper p-5 sm:p-6">
                  <h3 className="text-2xl font-normal tracking-tight">Guest</h3>
                  <Link to={`/account/guests/${booking.guest.id}`} className="mt-2 inline-block font-medium underline decoration-ink/30 underline-offset-4">
                    {booking.guest.name}
                  </Link>
                  {booking.guest.phone && (
                    <a
                      href={`tel:${booking.guest.phone.replace(/[^+\d]/g, '')}`}
                      className="mt-1 flex min-h-11 items-center gap-2 text-sm underline decoration-ink/30 underline-offset-4 hover:decoration-ink"
                    >
                      <Phone aria-hidden strokeWidth={1.5} className="size-4" />
                      {booking.guest.phone}
                    </a>
                  )}
                  <a
                    href={`mailto:${booking.guest.email}`}
                    className="mt-1 inline-flex min-h-11 items-center gap-2 text-sm underline decoration-ink/30 underline-offset-4 hover:decoration-ink"
                  >
                    <Mail aria-hidden strokeWidth={1.5} className="size-4" />
                    {booking.guest.email}
                  </a>
                  <p className="text-sm text-ink/55">Booked {when(booking.created_at)}</p>
                </section>

                {owner && (
                <section className="mt-4 rounded-[28px] bg-paper p-5 sm:p-6">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <h3 className="text-2xl font-normal tracking-tight">Payments</h3>
                    {booking.can_record_payment && (
                      <Button
                        variant="outline"
                        onClick={() => {
                          setActionError('');
                          setAmount(String(Math.max(owed, 0) / 100));
                          setMethod('cash');
                          setConfirm('payment');
                        }}
                      >
                        <Plus aria-hidden className="size-4" />
                        Record a payment
                      </Button>
                    )}
                  </div>
                  {booking.payments.length === 0 ? (
                    <p className="mt-2 text-sm text-ink/70">
                      The guest has not paid yet.
                    </p>
                  ) : (
                    <ul className="mt-3 grid gap-3">
                      {booking.payments.map((payment) => (
                        <li key={payment.id} className="tabular grid gap-1 rounded-2xl bg-sand/60 p-4 text-sm sm:grid-cols-[1fr_auto]">
                          <span>
                            <span className="font-medium">{PAYMENT_STATUS[payment.status] ?? payment.status}</span>
                            {payment.status === 'succeeded' && ` by ${channelName(payment.channel)}`}
                            {payment.paid_at && <span className="text-ink/60">, {when(payment.paid_at)}</span>}
                            <span className="block text-xs text-ink/55">{payment.reference}</span>
                            {payment.refunded_at && <span className="block text-ink/70">Refunded {when(payment.refunded_at)}</span>}
                            {payment.refund_due && (
                              <span className="block font-medium text-red-800">
                                Refund due: {formatPrice(payment.refund_cents ?? payment.amount_cents, payment.currency)}
                              </span>
                            )}
                          </span>
                          <span className="sm:text-right">
                            {formatPrice(payment.amount_cents, payment.currency)}
                            {payment.provider === 'manual' && !payment.needs_refund && (
                              <button
                                type="button"
                                onClick={() => openConfirm({ type: 'remove', payment })}
                                className="mt-1 flex min-h-11 items-center gap-1 text-sm font-medium text-red-800 underline underline-offset-4 sm:ml-auto"
                              >
                                <Trash2 aria-hidden className="size-3.5" />
                                Remove
                              </button>
                            )}
                          </span>
                        </li>
                      ))}
                    </ul>
                  )}
                </section>
                )}

                {['confirmed', 'requested', 'pending_payment'].includes(booking.status) && (
                <section className="mt-4 rounded-[28px] bg-paper p-5 sm:p-6">
                  <h3 className="text-2xl font-normal tracking-tight">
                    {booking.status === 'confirmed' ? 'Check-in details the guest can see' : 'Check-in details the guest gets once confirmed'}
                  </h3>
                  <p className="mt-2 whitespace-pre-line text-sm text-ink/80">
                    {booking.private_details?.check_in_instructions || 'No check-in instructions yet.'}
                  </p>
                  {booking.private_details?.wifi_details && (
                    <p className="mt-2 whitespace-pre-line text-sm text-ink/80">Wifi: {booking.private_details.wifi_details}</p>
                  )}
                  {owner && (
                    <Link to={`/account/places/${booking.listing.id}`} className="mt-2 inline-block text-sm font-medium underline underline-offset-4">
                      Edit in the home's settings
                    </Link>
                  )}
                </section>
                )}

                {booking.can_cancel && (
                  <section className="mt-4 rounded-[28px] bg-paper p-5 sm:p-6">
                    <h3 className="text-2xl font-normal tracking-tight">Cancel this booking</h3>
                    <p className="mt-1 max-w-prose text-sm text-ink/70">
                      The dates open up for other guests straight away and the guest is told by email.
                      {paidTotal > 0 && ' The guest gets all their money back.'}
                    </p>
                    <Button variant="danger-outline" className="mt-4" onClick={() => openConfirm('cancel')}>
                      Cancel booking
                    </Button>
                  </section>
                )}

                {booking.can_delete && (
                  <section className="mt-4 rounded-[28px] bg-paper p-5 sm:p-6">
                    <h3 className="text-2xl font-normal tracking-tight">Delete this booking</h3>
                    <p className="mt-1 max-w-prose text-sm text-ink/70">
                      Removes it from your records for good. Only bookings with no money taken can be deleted.
                    </p>
                    <Button variant="danger-outline" className="mt-4" onClick={() => openConfirm('delete')}>
                      <Trash2 aria-hidden className="size-4" />
                      Delete booking
                    </Button>
                  </section>
                )}
              </div>
            </div>

            <ConfirmDialog
              open={confirm === 'cancel'}
              onOpenChange={(open) => !open && setConfirm(null)}
              title="Cancel this booking?"
              confirmLabel="Cancel booking"
              busyLabel="Cancelling..."
              busy={busy}
              error={actionError}
              tone="danger"
              onConfirm={cancelBooking}
            >
              <div>
                {booking.listing.title} for {booking.guest.name}, <BookingDates booking={booking} className="inline-flex" />
              </div>
              {paidTotal > 0 && (
                <p>
                  {formatPrice(paidTotal, booking.currency)} was paid. It will be due back to the guest in full; you can
                  send it through Paystack from this page.
                </p>
              )}
              <ReasonField value={reason} onChange={setReason} label="Reason, shown to the guest (optional)" />
              <p>You can't undo this.</p>
            </ConfirmDialog>

            <ConfirmDialog
              open={confirm === 'accept'}
              onOpenChange={(open) => !open && setConfirm(null)}
              title="Accept this request?"
              confirmLabel="Accept"
              busyLabel="Accepting..."
              busy={busy}
              error={actionError}
              onConfirm={accept}
            >
              <p>The stay is confirmed and {booking.guest.name} gets their confirmation and receipt by email.</p>
            </ConfirmDialog>

            <ConfirmDialog
              open={confirm === 'decline'}
              onOpenChange={(open) => !open && setConfirm(null)}
              title="Decline this request?"
              confirmLabel="Decline"
              busyLabel="Declining..."
              busy={busy}
              error={actionError}
              tone="danger"
              onConfirm={decline}
            >
              <p>The dates open up again and the guest's payment is due back to them in full.</p>
              <ReasonField value={reason} onChange={setReason} label="Reason, shown to the guest (optional)" />
            </ConfirmDialog>

            <ConfirmDialog
              open={confirm?.type === 'refund'}
              onOpenChange={(open) => !open && setConfirm(null)}
              title="Send this refund?"
              confirmLabel="Send refund"
              busyLabel="Sending..."
              busy={busy}
              error={actionError}
              onConfirm={() => refundThroughPaystack(confirm.payment)}
            >
              <p>
                Paystack sends {confirm?.payment && formatPrice(confirm.payment.refund_cents ?? confirm.payment.amount_cents, confirm.payment.currency)}{' '}
                back to the M-Pesa number or card the guest paid with. It comes out of your Paystack balance and usually
                arrives within a few days. You can't undo it.
              </p>
            </ConfirmDialog>

            <RescheduleDialog
              booking={booking}
              path={`/admin/bookings/${booking.id}/reschedule`}
              byOwner
              open={rescheduling}
              onOpenChange={setRescheduling}
              onDone={(updated) => {
                setBooking(updated);
                toast.success('New dates saved. The guest has been told.');
              }}
            />

            <Dialog open={messaging} onOpenChange={(next) => !busy && setMessaging(next)}>
              <DialogContent className="max-w-md">
                <form onSubmit={startConversation} className="grid gap-4">
                  <DialogTitle className="text-3xl font-light leading-tight tracking-tight">Message {booking.guest.name}</DialogTitle>
                  <DialogDescription className="text-sm text-ink/70">They get it by email and in their account.</DialogDescription>
                  <textarea
                    aria-label="Message"
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    rows={5}
                    maxLength={4000}
                    className="rounded-xl border border-ink/25 bg-paper px-3 py-2 text-sm focus:border-ink focus:outline-none"
                  />
                  {actionError && (
                    <p role="alert" className="text-sm font-medium text-red-800">
                      {actionError}
                    </p>
                  )}
                  <DialogFooter className="gap-2">
                    <Button variant="outline" onClick={() => setMessaging(false)} disabled={busy}>
                      Close
                    </Button>
                    <Button type="submit" disabled={busy || !message.trim()}>
                      {busy ? 'Sending...' : 'Send message'}
                    </Button>
                  </DialogFooter>
                </form>
              </DialogContent>
            </Dialog>

            <ConfirmDialog
              open={confirm === 'delete'}
              onOpenChange={(open) => !open && setConfirm(null)}
              title="Delete this booking?"
              confirmLabel="Delete booking"
              busyLabel="Deleting..."
              busy={busy}
              error={actionError}
              tone="danger"
              onConfirm={deleteBooking}
            >
              <div>
                {booking.listing.title} for {booking.guest.name}, <BookingDates booking={booking} className="inline-flex" />
              </div>
              <p>It is removed for good. You can't undo this.</p>
            </ConfirmDialog>

            <ConfirmDialog
              open={confirm?.type === 'remove'}
              onOpenChange={(open) => !open && setConfirm(null)}
              title="Remove this payment?"
              confirmLabel="Remove payment"
              busyLabel="Removing..."
              busy={busy}
              error={actionError}
              tone="danger"
              onConfirm={() => removePayment(confirm.payment)}
            >
              <p>
                Only for a payment recorded by mistake:{' '}
                {confirm?.payment && formatPrice(confirm.payment.amount_cents, confirm.payment.currency)} by{' '}
                {confirm?.payment && channelName(confirm.payment.channel)}. It's removed from your transactions.
              </p>
            </ConfirmDialog>

            <Dialog open={confirm === 'guests'} onOpenChange={(next) => !busy && !next && setConfirm(null)}>
              <DialogContent className="max-w-sm">
                <form onSubmit={changeGuests} className="grid gap-4">
                  <DialogTitle className="text-3xl font-light leading-tight tracking-tight">Number of guests</DialogTitle>
                  <DialogDescription className="text-sm text-ink/70">
                    {booking.listing.title} takes up to {booking.listing.max_guests} guests. The price stays the same.
                  </DialogDescription>
                  <label className="grid gap-1.5 text-sm font-medium">
                    Guests
                    <input
                      type="number"
                      min={1}
                      max={booking.listing.max_guests}
                      value={guestsCount}
                      onChange={(e) => setGuestsCount(e.target.value)}
                      className="!my-0"
                    />
                  </label>
                  {actionError && (
                    <p role="alert" className="text-sm font-medium text-red-800">
                      {actionError}
                    </p>
                  )}
                  <DialogFooter className="gap-2">
                    <Button variant="outline" onClick={() => setConfirm(null)} disabled={busy}>
                      Close
                    </Button>
                    <Button type="submit" disabled={busy}>
                      {busy ? 'Saving...' : 'Save'}
                    </Button>
                  </DialogFooter>
                </form>
              </DialogContent>
            </Dialog>

            <Dialog open={confirm === 'payment'} onOpenChange={(next) => !busy && !next && setConfirm(null)}>
              <DialogContent className="max-w-sm">
                <form onSubmit={recordPayment} className="grid gap-4">
                  <DialogTitle className="text-3xl font-light leading-tight tracking-tight">Record a payment</DialogTitle>
                  <DialogDescription className="text-sm text-ink/70">
                    Money {booking.guest.name} paid you outside the website. Still owed:{' '}
                    {formatPrice(Math.max(owed, 0), booking.currency)}.
                  </DialogDescription>
                  <label className="grid gap-1.5 text-sm font-medium">
                    Amount (Ksh)
                    <input type="number" min={1} step="1" value={amount} onChange={(e) => setAmount(e.target.value)} className="!my-0" required />
                  </label>
                  <label className="grid gap-1.5 text-sm font-medium">
                    Paid by
                    <select value={method} onChange={(e) => setMethod(e.target.value)} className="h-11 rounded-xl border border-ink/25 bg-paper px-3">
                      {METHODS.map((m) => (
                        <option key={m.id} value={m.id}>
                          {m.label}
                        </option>
                      ))}
                    </select>
                  </label>
                  {actionError && (
                    <p role="alert" className="text-sm font-medium text-red-800">
                      {actionError}
                    </p>
                  )}
                  <DialogFooter className="gap-2">
                    <Button variant="outline" onClick={() => setConfirm(null)} disabled={busy}>
                      Close
                    </Button>
                    <Button type="submit" disabled={busy || !amount}>
                      {busy ? 'Saving...' : 'Record payment'}
                    </Button>
                  </DialogFooter>
                </form>
              </DialogContent>
            </Dialog>

            <ConfirmDialog
              open={confirm?.type === 'mark'}
              onOpenChange={(open) => !open && setConfirm(null)}
              title="Record this refund?"
              confirmLabel="Mark as refunded"
              busyLabel="Saving..."
              busy={busy}
              error={actionError}
              onConfirm={() => markRefunded(confirm.payment)}
            >
              <p>
                Only do this if you already gave back{' '}
                {confirm?.payment && formatPrice(confirm.payment.refund_cents ?? confirm.payment.amount_cents, confirm.payment.currency)}
                {confirm?.payment?.provider === 'manual'
                  ? ' yourself.'
                  : ` in your Paystack dashboard (search Transactions for ${confirm?.payment?.reference}).`}{' '}
                The guest is told it's on its way.
              </p>
            </ConfirmDialog>
          </>
        )}
      </div>
    </div>
  );
};

const ReasonField = ({ value, onChange, label }) => (
  <label className="mt-1 grid gap-1.5">
    <span className="font-medium text-ink">{label}</span>
    <textarea
      value={value}
      onChange={(e) => onChange(e.target.value)}
      maxLength={300}
      rows={2}
      className="rounded-xl border border-ink/25 bg-paper px-3 py-2 text-sm text-ink focus:border-ink focus:outline-none"
    />
  </label>
);

export default OwnerBookingPage;
