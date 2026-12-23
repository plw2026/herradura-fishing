# Arena online integration

## What is included

- **Play 1v1** uses a real two-peer Trystero/WebRTC room. It never creates simulated production players.
- **Practice** is the only AI mode. **Customize** uses original vector illustrations and procedural helmeted fighters.
- The lobby has independent five-weapon selection. Changing a weapon clears that player's Ready state. The host starts only after both peers are Ready and both 3D scenes report loaded.
- One match ID is retained throughout loading, countdown, combat, results, and replay. The host is authoritative for confirmed hits, health, rounds, and the final result. Event IDs and match IDs reject duplicate or stale packets.
- The accepted-invite flow opens the same real room-code transport. An invite does not fabricate a peer connection or auto-start before both players choose and Ready.
- Presence states are Available, Invited, Choosing weapons, Ready, In match, and Reconnecting. Invites expire after 30 seconds. Multiple pending incoming/outgoing invites are listed independently.

## Privacy and configuration

There is no default production backend configuration. Without it, **Friends Online** displays **Private presence not connected** and an empty, honest state. There is no public directory, address/location field, personal-photo upload, or administrator credential in browser code.

The root integrator must expose only the Supabase project URL and public anon key before loading Arena code:

```html
<script>
window.KIKE_ARENA_CONFIG = {
  supabaseUrl: 'https://YOUR_PROJECT.supabase.co',
  supabaseAnonKey: 'YOUR_PUBLIC_ANON_KEY',
  redirectUrl: 'https://plw2026.github.io/herradura-fishing/#arena'
};
</script>
```

Never use a service-role key. The public anon key is safe only with the RLS policies in `arena-online-setup.sql` enabled and verified. Root owns placement of this configuration and any index/service-worker version changes; this update deliberately does not modify those shared files.

## Supabase setup

1. Create a dedicated Supabase project for approved-family presence.
2. Run **all of** `arena-online-setup.sql` as the project owner in Supabase SQL Editor.
3. In Authentication, enable email OTP. Add the production URL and any local test URL to **Redirect URLs**.
4. Confirm Realtime is enabled for `arena_presence` and `arena_invites`. The SQL adds both to `supabase_realtime` idempotently.
5. Configure the public URL/anon key as above, then open Friends Online and use parent email sign-in.
6. The first authenticated parent presses **Create 5-minute pairing code**. This bootstraps a private family and returns a short-lived code. A second authenticated, approved account redeems it. Codes are single-use, are not publicly readable, and cannot be redeemed by their creator.
7. Nicknames default to generic family labels. A parent can change them directly in the private members table if desired; only the two illustrated avatar identifiers are supported.

### Authorization model

- Anonymous users receive no table grants.
- Authenticated users can select only their own family and their own incoming/outgoing invites.
- Presence insert/update is restricted to `auth.uid()` and the caller's approved family.
- Invite insert requires both users to share an approved family and limits expiry to 31 seconds.
- Accept/Decline/Cancel/expiry uses a security-definer RPC with row locking, participant checks, and pending-only updates. Two devices cannot both resolve the same invite.
- Pairing and family creation use narrowly scoped RPCs. There is no general members-table insert/update grant.
- The SQL functions are intended only for this dedicated application. Review them with your normal security/parental-consent process before production use.

## Invite and reconnect flow

1. An online approved-family member taps **Invite**.
2. The recipient Accepts, the sender's realtime subscription observes the accepted row, and both browsers receive the same room code and match ID. The recipient can Decline; the sender can Cancel. Expired rows are removed from the active list and resolved as expired.
3. Both choose weapons independently and Ready. The host assigns Enzo and the guest Mathias, sends the load packet, waits for the loaded response, then schedules one elapsed-time 3,2,1,GO countdown.
4. The host validates remote rays and applies health/round changes. Guest shots are visual until confirmed by host health packets.
5. A peer leave opens a 20-second Reconnecting window. Expiry does not award a win. Rematch requires both players and generates a new match ID.

## Gameplay and rendering notes

- The countdown uses its own elapsed clock; capped physics delta cannot lengthen it.
- The single Three.js animation loop has 60 FPS and lighter 30 FPS targets. Test snapshots report actual sampled rAF/render FPS.
- The joystick has a 12% radial dead zone and analog travel. Held keyboard/touch inputs clear on cancellation, blur, hidden state, pause, menu, and exit.
- Music, Voice, and Effects have independent switches plus quick mute. Victory speech ducks music. Entering Arena pauses other page media; hiding the page stops Arena audio timers.
- Replay data is an in-memory rolling five seconds of positions, camera, weapons, shots, and confirmed hits. The final in-engine replay lasts four seconds, followed by victory orbit/trophy. Replay has no video element or uploaded media. Skip is local-practice only.
- Personal-photo references have been removed from `enzo-mathias.js`. Root can delete the obsolete public photo assets separately.

## Verification and limitations

Use `?test=arena#arena` and inspect `window.__arenaTest`. The API covers countdown stepping, movement keys, firing, ADS, reload, opponent placement, nonfinite audio input, blocked audio, options, joystick state, input clearing, rendering, and snapshots with FPS/replay/network diagnostics.

A two-account presence test requires a configured Supabase project and two parent-approved authenticated accounts. A room-code test requires two independent browsers with WebRTC access; public relay availability and restrictive NAT can prevent connection. There is no dedicated authoritative game server, so host migration and cheat resistance are not claimed.

Physical touch devices, safe-area notches, background/foreground OS behavior, real WebRTC NAT traversal, and a live Supabase project must be tested in their actual environments. SQL has not been executed against a project by this repository-only setup; do not report it as connected until those checks pass.
