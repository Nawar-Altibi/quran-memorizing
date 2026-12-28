import { initializeApp } from 'firebase/app';
import {
  connectAuthEmulator,
  deleteUser,
  getAuth,
  GoogleAuthProvider,
  onAuthStateChanged,
  reauthenticateWithCredential,
  reauthenticateWithPopup,
  signInWithCredential,
  signInWithPopup,
  signOut as authSignOut,
} from 'firebase/auth';
import { connectFirestoreEmulator, deleteDoc, doc, getFirestore, runTransaction, serverTimestamp } from 'firebase/firestore/lite';
import { saveOf, useStore, type AppState } from '../store/store';
import { adopt, decode, merge, same, type SaveData } from './sync';
import { useAccount } from './account';
import { forgetGoogle, onPhone, pickGoogle } from './native';

// Not secrets: these only name the project. What each person may touch is decided by firestore.rules.
const app = initializeApp({
  projectId: 'wird-quran-memorizing',
  appId: '1:582415161858:web:dc5cc98349dd4d0c57651b',
  apiKey: 'AIzaSyAlxpqHxCqA8ZSLFZhq62x4W8UOZZKf680',
  authDomain: 'wird-quran-memorizing.firebaseapp.com',
});
const auth = getAuth(app);
const db = getFirestore(app);
auth.languageCode = 'ar';

if (import.meta.env.MODE === 'emulator') {
  connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true });
  connectFirestoreEmulator(db, '127.0.0.1', 8085);
}

const google = new GoogleAuthProvider();
google.setCustomParameters({ prompt: 'select_account' });

const PAUSE = 3000; // let a burst of taps settle into one write
const STALE = 60_000; // coming back to the app sooner than this doesn't ask again

const saveRef = (uid: string) => doc(db, 'users', uid);
const pack = (d: SaveData) => ({ v: 1, data: JSON.stringify(d), updatedAt: serverTimestamp() });

let lastSaved: SaveData | null = null;
let timer: ReturnType<typeof setTimeout> | undefined;
let running: Promise<boolean> | null = null;
let closing = false; // signing out or deleting: nothing may write any more

/** Joins this device with the account. Resolves to whether the account already had a save. */
export function sync(): Promise<boolean> {
  clearTimeout(timer);
  timer = undefined;
  running ??= run().finally(() => (running = null));
  return running;
}

async function run(): Promise<boolean> {
  const user = auth.currentUser;
  const { owner } = useStore.getState();
  if (!user || closing || (owner && owner !== user.uid)) return false;
  if (!navigator.onLine) {
    useAccount.setState({ sync: 'offline' });
    throw Object.assign(new Error('offline'), { code: 'offline' });
  }
  useAccount.setState({ sync: 'busy' });
  const join = owner ? merge : adopt;
  try {
    const result = await runTransaction(db, async (tx) => {
      const local = saveOf(useStore.getState());
      const snap = await tx.get(saveRef(user.uid));
      if (!snap.exists()) {
        if (owner) return null; // the account was deleted from another device
        tx.set(saveRef(user.uid), pack(local));
        return { save: local, found: false };
      }
      const remote = decode(snap.data().data);
      const save = join(local, remote);
      if (!same(save, remote)) tx.set(saveRef(user.uid), pack(save));
      return { save, found: true };
    });
    if (closing || auth.currentUser?.uid !== user.uid) return false;
    if (!result) {
      useStore.getState().unlink();
      await leave();
      return false;
    }
    lastSaved = result.save;
    // whatever was tapped while this was on its way is joined in, and goes up next
    useStore.getState().applySave(join(saveOf(useStore.getState()), result.save), user.uid);
    useAccount.setState({ sync: 'idle', syncedAt: Date.now() });
    return result.found;
  } catch (e) {
    const code = (e as { code?: string }).code ?? '';
    useAccount.setState({ sync: !navigator.onLine || code.includes('unavailable') ? 'offline' : 'error' });
    throw e;
  }
}

const quietly = () => void sync().catch(() => {}); // the state is on screen, and the next change tries again

const PARTS: (keyof AppState & keyof SaveData)[] = ['settings', 'pages', 'removed', 'log', 'pendingHalf', 'seenStories', 'readTales', 'epoch'];

useStore.subscribe((now, before) => {
  if (!now.owner || now.owner !== auth.currentUser?.uid || PARTS.every((k) => now[k] === before[k])) return;
  clearTimeout(timer);
  timer = setTimeout(() => {
    if (!lastSaved || !same(saveOf(useStore.getState()), lastSaved)) quietly();
  }, PAUSE);
});

window.addEventListener('online', quietly);
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    if (timer) quietly(); // leaving with something unsaved
  } else if (Date.now() - (useAccount.getState().syncedAt ?? 0) > STALE) quietly();
});

let entering = false;

function showUser() {
  const user = auth.currentUser;
  useAccount.setState({ user: user && { uid: user.uid, email: user.email ?? '' }, ...(user ? {} : { sync: 'idle', syncedAt: null }) });
}

onAuthStateChanged(auth, (user) => {
  if (entering) return; // signIn() shows the account once it is settled whose it is
  showUser();
  if (user) quietly();
});

/** The Android app has the phone's own account picker instead of Google's window. */
const fromPhone = async () => GoogleAuthProvider.credential(await pickGoogle());

async function leave() {
  if (onPhone) await forgetGoogle();
  await authSignOut(auth);
}

/** Opens Google's window, then joins this device with the account. */
export async function signIn(): Promise<{ found: boolean }> {
  entering = true;
  try {
    const { user } = await (onPhone ? signInWithCredential(auth, await fromPhone()) : signInWithPopup(auth, google));
    const { owner } = useStore.getState();
    if (owner && owner !== user.uid) {
      await leave();
      throw Object.assign(new Error('other account'), { code: 'other-account' });
    }
    return { found: await sync() };
  } finally {
    entering = false;
    showUser();
  }
}

/** Saves the last changes, then leaves the device clean for whoever uses it next. */
export async function signOut(): Promise<void> {
  if (running) await running.catch(() => {});
  await sync();
  closing = true;
  try {
    clearTimeout(timer);
    await leave();
    lastSaved = null;
    useStore.getState().reset(false);
  } finally {
    closing = false;
  }
}

/** Removes the account and its save. What is on this device stays here. */
export async function deleteAccount(): Promise<void> {
  const user = auth.currentUser;
  if (!user) return;
  await (onPhone ? reauthenticateWithCredential(user, await fromPhone()) : reauthenticateWithPopup(user, google)); // Google asks again before something this final
  closing = true;
  try {
    clearTimeout(timer);
    if (running) await running.catch(() => {});
    await deleteDoc(saveRef(user.uid));
    useStore.getState().unlink();
    lastSaved = null;
    await deleteUser(user);
  } finally {
    closing = false;
  }
}
