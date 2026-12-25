import { corsHeaders, jsonResponse } from '../_shared/cors.ts';

// Pass recovery and PIN verification have been permanently disabled per organizer requirements.
// Physical badges are distributed on Padayatra day through manual alphabetical name verification.
Deno.serve((req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  return jsonResponse(
    {
      errorCode: 'PASS_RECOVERY_DISABLED',
      message:
        'Pass recovery and participant PIN verification have been disabled. Collect badges via manual name verification on Padayatra day.',
    },
    410
  );
});
