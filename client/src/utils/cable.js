import { createConsumer } from '@rails/actioncable';

// One websocket to the API for live messages and notifications.
// Locally the Vite server passes /cable to Rails, and the sign-in cookie
// travels with it. On the live site Vercel can't pass websockets on, so the
// socket goes straight to the API (the address in vercel.json) and signs in
// with the cable token from the signed-in user's details, or, for a visitor
// without an account, with their chat's private key.
const CABLE_URL = import.meta.env.VITE_CABLE_URL || (import.meta.env.PROD ? 'wss://tg-bnb-api.onrender.com/cable' : '/cable');
const CHAT_KEY = 'tg-chat-key';

let consumer = null;
let userToken = null;

export const setCableToken = (token) => {
  userToken = token || null;
};

// A visitor's chat key, kept in this browser so their chat is there next time.
export const getChatKey = () => {
  try {
    return localStorage.getItem(CHAT_KEY);
  } catch {
    return null;
  }
};

export const saveChatKey = (key) => {
  try {
    localStorage.setItem(CHAT_KEY, key);
  } catch {
    // Private browsing without storage: the chat still works until the page closes.
  }
};

// Read on every (re)connect, so it always carries the current sign-in.
const cableUrl = () => {
  const query = new URLSearchParams();
  const key = getChatKey();
  if (userToken) query.set('token', userToken);
  else if (key) query.set('visitor', key);
  const params = query.toString();
  return params ? `${CABLE_URL}?${params}` : CABLE_URL;
};

export const getConsumer = () => {
  consumer ||= createConsumer(cableUrl);
  return consumer;
};

// One subscription per channel (and id), shared by everyone listening to it.
// Letting go waits a moment: a page that unsubscribes and at once subscribes
// again (React does this while developing) would otherwise race the server
// and end up with no live updates.
let shared = new Map();

const open = (key, entry) => {
  entry.subscription = getConsumer().subscriptions.create(JSON.parse(key), {
    received: (data) => entry.listeners.forEach((listener) => listener(data)),
  });
};

export const subscribe = (params, received) => {
  const key = JSON.stringify(params);
  let entry = shared.get(key);
  if (entry) {
    clearTimeout(entry.timer);
  } else {
    entry = { listeners: new Set(), timer: null };
    shared.set(key, entry);
    open(key, entry);
  }
  entry.listeners.add(received);
  return () => {
    entry.listeners.delete(received);
    if (entry.listeners.size) return;
    entry.timer = setTimeout(() => {
      if (entry.listeners.size || shared.get(key) !== entry) return;
      entry.subscription.unsubscribe();
      shared.delete(key);
    }, 1000);
  };
};

// Reconnects with the current sign-in (after signing in or out, or a
// visitor's first chat message). Live subscriptions move to the new socket.
export const resetConsumer = () => {
  consumer?.disconnect();
  consumer = null;
  shared.forEach((entry, key) => open(key, entry));
};
