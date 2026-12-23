// Tests that send applications make the server ask a language model, and its free quota is the one real drawings need.
// So they run on the stand: node test/stand.mjs. One deliberate run on the live server: LIVE_MODEL=1 node test/live-files.mjs https://host/api/v1
export function standOnly(api) {
  if (/^https?:\/\/(localhost|127\.0\.0\.1)[:/]/.test(api) || process.env.LIVE_MODEL === '1') return;
  console.error('This test spends the free model quota of the live server. Run it on the stand: node test/stand.mjs\nTo run it on the live server on purpose: LIVE_MODEL=1');
  process.exit(2);
}
