// Runs in front of every request on Cloudflare Pages (personal deployment only).
// All logic lives in server/auth.js, which is unit-tested.
import { handle } from '../server/auth.js';

export async function onRequest(context) {
  return handle(context.request, context.env, () => context.next());
}
