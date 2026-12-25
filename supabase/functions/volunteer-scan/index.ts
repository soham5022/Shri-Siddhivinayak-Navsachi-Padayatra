import { corsHeaders, jsonResponse } from '../_shared/cors.ts';

Deno.serve((req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  return jsonResponse(
    {
      errorCode: 'QR_OPERATIONS_DISABLED',
      message: 'QR-based verification and compulsory digital attendance have been disabled.',
    },
    410
  );
});
