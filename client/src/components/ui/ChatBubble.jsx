import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useLocation, useSearchParams } from 'react-router-dom';
import { ArrowUp, Inbox, MessageCircle, X } from 'lucide-react';

import { useAuth } from '../../../hooks';
import { cn } from '@/lib/utils';
import { api, errorMessageFrom } from '@/utils/axios';
import { getChatKey, resetConsumer, saveChatKey, subscribe } from '@/utils/cable';
import { playChime } from '@/utils/chime';
import { formatDateTime } from '@/utils/format';
import { Button, buttonVariants } from './button';
import { Popover, PopoverContent, PopoverTrigger } from './popover';

const field =
  '!my-0 !min-h-0 !h-11 w-full !rounded-full !border-0 !bg-sand/70 !px-4 !py-0 text-[15px] placeholder:text-ink/45 focus:!ring-2 focus:!ring-ink/30';

// The chat button in the corner of every public page, and its window.
// Anyone can chat: a visitor gives their name and email with the first
// message, a signed-in guest just writes. It all lands in the owner's Inbox,
// and replies arrive here live. A reply that comes while the window is shut
// plays a tone, makes the button pulse and counts on its badge until opened.
const ChatBubble = () => {
  const { user } = useAuth();
  const { pathname } = useLocation();
  const [searchParams] = useSearchParams();
  const [open, setOpen] = useState(searchParams.get('chat') === 'open');
  const [chat, setChat] = useState(null);
  const [unread, setUnread] = useState(0);
  const [body, setBody] = useState('');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const openRef = useRef(open);
  const endRef = useRef(null);
  const inputRef = useRef(null);
  // Messages already on screen, so one arriving twice isn't counted twice.
  const shownRef = useRef(new Set());

  const team = user?.role === 'admin' || user?.role === 'staff';
  const listingId = pathname.match(/^\/place\/([^/]+)/)?.[1];
  // On a home's page, phones have a booking bar along the bottom.
  const abovePhoneBar = Boolean(listingId);
  const conversationId = chat?.conversation?.id;
  const needsDetails = !user && !conversationId;

  // Visitors prove who they are with their chat key; signed-in guests with the cookie.
  const keyHeaders = () => {
    const key = !user && getChatKey();
    return key ? { 'X-Chat-Token': key } : {};
  };

  const markRead = useCallback(() => {
    setUnread(0);
    api.post('/chat/read', null, { headers: keyHeaders() }).catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id]);

  // Load the chat (and how many replies are unread) for this guest or visitor.
  useEffect(() => {
    setChat(null);
    setUnread(0);
    if (team || (!user && !getChatKey())) return;
    api
      .get('/chat', { headers: keyHeaders() })
      .then(({ data }) => {
        setChat(data);
        if (openRef.current && data.unread_count) markRead();
        else setUnread(data.unread_count);
      })
      .catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id, team]);

  // New messages arrive over the websocket, from either side.
  useEffect(() => {
    if (!conversationId) return undefined;
    return subscribe({ channel: 'ConversationChannel', id: conversationId }, ({ message }) => {
      if (!message || shownRef.current.has(message.id)) return;
      shownRef.current.add(message.id);
      setChat((current) =>
        current && !current.messages.some((m) => m.id === message.id)
          ? { ...current, messages: [...current.messages, message] }
          : current,
      );
      if (!message.from_owner) return;
      if (openRef.current && document.visibilityState === 'visible') {
        markRead();
      } else {
        setUnread((n) => n + 1);
        playChime();
      }
    });
  }, [conversationId, markRead]);

  useEffect(() => {
    shownRef.current = new Set((chat?.messages ?? []).map((m) => m.id));
  }, [chat]);

  useEffect(() => {
    openRef.current = open;
    if (open && unread > 0) markRead();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  useEffect(() => {
    if (open) endRef.current?.scrollIntoView({ block: 'end' });
  }, [open, chat?.messages?.length]);

  const send = async (e) => {
    e?.preventDefault();
    const text = body.trim();
    if (!text || sending) return;
    setSending(true);
    setError('');
    try {
      const { data } = await api.post(
        '/chat',
        { body: text, listing_id: listingId, ...(needsDetails && { name, email }) },
        { headers: keyHeaders() },
      );
      if (data.token) {
        // A visitor's first message: keep their key and reconnect the
        // websocket with it so replies arrive live.
        saveChatKey(data.token);
        resetConsumer();
      }
      setChat(data);
      setBody('');
      inputRef.current?.focus();
    } catch (err) {
      const details = err.response?.data?.error?.details;
      setError(
        details?.visitor_name
          ? 'Add your name.'
          : details?.visitor_email
            ? 'Add a valid email so we can reply if you leave the page.'
            : errorMessageFrom(err),
      );
    } finally {
      setSending(false);
    }
  };

  const firstName = (user?.name || chat?.conversation?.name || '').split(' ')[0];

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <div className={cn('right-scroll-bar-position fixed right-4 z-30 md:bottom-6 md:right-6', abovePhoneBar ? 'bottom-24' : 'bottom-4')}>
        {unread > 0 && !open && (
          <span aria-hidden className="absolute inset-0 animate-ping rounded-full bg-gold/70 motion-reduce:hidden" />
        )}
        <PopoverTrigger
          aria-label={open ? 'Close the chat' : unread ? `Chat with us, ${unread} new ${unread === 1 ? 'reply' : 'replies'}` : 'Chat with us'}
          className="relative grid size-14 place-items-center rounded-full bg-gold text-ink shadow-[0_12px_30px_-8px_rgb(14_60_70/0.6)] ring-4 ring-sand/70 transition-transform hover:scale-105 focus-visible:outline-none focus-visible:ring-ink motion-reduce:hover:scale-100"
        >
          {open ? <X aria-hidden className="size-6" /> : <MessageCircle aria-hidden className="size-6" />}
          {unread > 0 && !open && (
            <span className="tabular absolute -right-1 -top-1 grid h-6 min-w-6 place-items-center rounded-full bg-red-700 px-1.5 text-xs font-semibold text-white ring-2 ring-sand">
              {unread > 9 ? '9+' : unread}
            </span>
          )}
        </PopoverTrigger>
      </div>
      <PopoverContent
        side="top"
        align="end"
        sideOffset={12}
        collisionPadding={12}
        onOpenAutoFocus={(e) => e.preventDefault()}
        className="flex h-[min(34rem,calc(100dvh-8rem))] w-[min(23rem,calc(100vw-2rem))] flex-col overflow-hidden rounded-[24px] border-0 bg-paper p-0 text-ink shadow-[0_24px_60px_-20px_rgb(14_60_70/0.5)]"
      >
        <div className="flex items-center gap-3 bg-ink px-4 py-4 text-sand">
          <span className="grid size-11 shrink-0 place-items-center overflow-hidden rounded-full bg-white">
            <img src="/brand/tg-homes-icon-light.svg" alt="" className="size-10 object-contain" />
          </span>
          <div className="min-w-0">
            <p className="font-semibold text-white">Chat with TG-Homes</p>
            <p className="text-sm text-sand/70">Ask about a home, prices or your stay</p>
          </div>
        </div>

        {team ? (
          <div className="flex flex-1 flex-col justify-center gap-4 px-5 py-6">
            <p className="text-lg font-semibold tracking-tight">Guest chats are in your Inbox</p>
            <p className="text-sm text-ink/70">Messages sent from this window arrive there, and your replies reach the guest live.</p>
            <Link to="/account/inbox" onClick={() => setOpen(false)} className={cn(buttonVariants(), 'self-start')}>
              <Inbox aria-hidden />
              Open the Inbox
            </Link>
          </div>
        ) : (
          <>
            <div className="min-h-0 flex-1 space-y-3 overflow-y-auto px-4 py-4" aria-live="polite">
              <p className="max-w-[85%] rounded-[20px] rounded-bl-md bg-sand px-4 py-2.5 text-[15px]">
                Hello{firstName ? ` ${firstName}` : ''}! Ask us anything about the homes, prices or your stay.
              </p>
              {(chat?.messages ?? []).map((m) => {
                const mine = !m.from_owner;
                return (
                  <div key={m.id} className={cn('flex flex-col', mine ? 'items-end' : 'items-start')}>
                    <p
                      className={cn(
                        'max-w-[85%] whitespace-pre-wrap break-words rounded-[20px] px-4 py-2.5 text-[15px]',
                        mine ? 'rounded-br-md bg-ink text-sand' : 'rounded-bl-md bg-sand text-ink',
                      )}
                    >
                      {m.body || `Sent ${m.files?.length === 1 ? 'a file' : `${m.files?.length ?? 0} files`}`}
                    </p>
                    <span className="mt-1 px-1 text-[11px] text-ink/50">
                      {mine ? 'You' : m.sender_name} · {formatDateTime(m.created_at)}
                    </span>
                  </div>
                );
              })}
              <div ref={endRef} />
            </div>

            <form onSubmit={send} className="grid gap-2 border-t border-ink/10 p-3">
              {needsDetails && (
                <div className="grid grid-cols-2 gap-2">
                  <label className="sr-only" htmlFor="chat-name">
                    Your name
                  </label>
                  <input
                    id="chat-name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Your name"
                    autoComplete="name"
                    maxLength={80}
                    className={field}
                  />
                  <label className="sr-only" htmlFor="chat-email">
                    Your email
                  </label>
                  <input
                    id="chat-email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="Your email"
                    autoComplete="email"
                    className={field}
                  />
                </div>
              )}
              {error && (
                <p role="alert" className="px-1 text-sm font-medium text-red-800">
                  {error}
                </p>
              )}
              <div className="flex items-end gap-2">
                <label htmlFor="chat-message" className="sr-only">
                  Your message
                </label>
                <textarea
                  id="chat-message"
                  ref={inputRef}
                  rows={1}
                  value={body}
                  maxLength={4000}
                  onChange={(e) => setBody(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !e.shiftKey) send(e);
                  }}
                  placeholder="Write a message"
                  className="!my-0 max-h-32 !min-h-11 flex-1 resize-none !rounded-[22px] !border-0 !bg-sand/70 !px-4 !py-2.5 text-[15px] placeholder:text-ink/45 focus:!ring-2 focus:!ring-ink/30"
                />
                <Button type="submit" size="icon" disabled={sending || !body.trim()} aria-label="Send" aria-busy={sending}>
                  <ArrowUp aria-hidden className="size-5" />
                </Button>
              </div>
              {needsDetails && (
                <p className="px-1 text-xs text-ink/55">We'll also email you our reply, in case you leave the page.</p>
              )}
            </form>
          </>
        )}
      </PopoverContent>
    </Popover>
  );
};

export default ChatBubble;
