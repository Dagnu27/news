/**
 * Synthetic Seed Script (DEMO DATA ONLY)
 * Validates and prints summary of synthetic seed datasets used by WomenSafe ("Daily Notes").
 * When SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are set, upserts demo partners & professionals.
 */

const DEMO_PARTNERS = [
  {
    name: 'Gandhi Memorial One Stop Centre (DEMO)',
    service_types: ['medical', 'psychosocial', 'legal'],
    languages: ['am', 'om', 'en'],
    regions: ['Addis Ababa'],
    is_free: true,
    is_child_safe: true,
    accessible_features: ['wheelchair', '24_7'],
    verified: true,
    is_demo: true,
  },
  {
    name: 'EWLA Free Legal Aid Clinic (DEMO)',
    service_types: ['legal'],
    languages: ['am', 'om', 'ti', 'en'],
    regions: ['Addis Ababa'],
    is_free: true,
    is_child_safe: true,
    accessible_features: ['wheelchair', 'sign_interpreter'],
    verified: true,
    is_demo: true,
  },
  {
    name: 'AWSAD Safe House & Rehabilitation (DEMO)',
    service_types: ['shelter', 'psychosocial', 'child_protection'],
    languages: ['am', 'om', 'en'],
    regions: ['Addis Ababa'],
    is_free: true,
    is_child_safe: true,
    accessible_features: ['24_7', 'braille_audio'],
    verified: true,
    is_demo: true,
  },
];

async function main() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!url || !serviceKey) {
    console.log(
      `[seed] Running in local DEMO DATA mode (${DEMO_PARTNERS.length} demo partners ready).`
    );
    console.log(
      '[seed] To seed live Supabase, set NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY.'
    );
    return;
  }

  console.log(`[seed] Connecting to Supabase at ${url}...`);
  const { createClient } = await import('@supabase/supabase-js');
  const supabase = createClient(url, serviceKey);

  for (const partner of DEMO_PARTNERS) {
    const kp = await crypto.subtle.generateKey(
      {
        name: 'RSA-OAEP',
        modulusLength: 2048,
        publicExponent: new Uint8Array([1, 0, 1]),
        hash: 'SHA-256',
      },
      true,
      ['encrypt', 'decrypt']
    );
    const publicKeyJwk = await crypto.subtle.exportKey('jwk', kp.publicKey);
    const { error } = await supabase
      .from('partners')
      .insert({ ...partner, public_key_jwk: publicKeyJwk });
    if (error) {
      console.warn(`[seed] Partner insert warning (${partner.name}):`, error.message);
    }
  }
  console.log('[seed] Completed synthetic DEMO DATA seed.');
}

main().catch((err) => {
  console.error('[seed] Failed:', err);
  process.exit(1);
});
