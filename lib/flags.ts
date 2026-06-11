// ISO 3166-1 alpha-2 codes — used to load flag images from flagcdn.com
// Covers all 48 WC 2026 qualified teams (flagcdn.com supports gb-eng and gb-sct)
const ISO_CODES: Record<string, string> = {
  // Group A
  'Mexico': 'mx',        'MEX': 'mx',
  'Czechia': 'cz',       'CZE': 'cz',
  'South Korea': 'kr',   'KOR': 'kr',
  'South Africa': 'za',  'RSA': 'za',
  // Group B
  'Canada': 'ca',                 'CAN': 'ca',
  'Bosnia-Herzegovina': 'ba',     'BIH': 'ba',
  'Switzerland': 'ch',            'SUI': 'ch',
  'Qatar': 'qa',                  'QAT': 'qa',
  // Group C
  'Brazil': 'br',    'BRA': 'br',
  'Scotland': 'gb-sct', 'SCO': 'gb-sct',
  'Haiti': 'ht',     'HAI': 'ht',
  'Morocco': 'ma',   'MAR': 'ma',
  // Group D
  'Paraguay': 'py',      'PAR': 'py',
  'Türkiye': 'tr',       'TUR': 'tr',
  'Australia': 'au',     'AUS': 'au',
  'United States': 'us', 'USA': 'us',
  // Group E
  'Ecuador': 'ec',     'ECU': 'ec',
  'Germany': 'de',     'GER': 'de',
  'Ivory Coast': 'ci', 'CIV': 'ci',
  'Curaçao': 'cw',     'CUW': 'cw',
  // Group F
  'Netherlands': 'nl', 'NED': 'nl',
  'Sweden': 'se',      'SWE': 'se',
  'Japan': 'jp',       'JPN': 'jp',
  'Tunisia': 'tn',     'TUN': 'tn',
  // Group G
  'Belgium': 'be',      'BEL': 'be',
  'Iran': 'ir',         'IRN': 'ir',
  'Egypt': 'eg',        'EGY': 'eg',
  'New Zealand': 'nz',  'NZL': 'nz',
  // Group H
  'Spain': 'es',         'ESP': 'es',
  'Uruguay': 'uy',       'URU': 'uy',
  'Saudi Arabia': 'sa',  'KSA': 'sa',
  'Cape Verde': 'cv',    'CPV': 'cv',
  // Group I
  'Norway': 'no',  'NOR': 'no',
  'France': 'fr',  'FRA': 'fr',
  'Senegal': 'sn', 'SEN': 'sn',
  'Iraq': 'iq',    'IRQ': 'iq',
  // Group J
  'Argentina': 'ar', 'ARG': 'ar',
  'Austria': 'at',   'AUT': 'at',
  'Algeria': 'dz',   'ALG': 'dz',
  'Jordan': 'jo',    'JOR': 'jo',
  // Group K
  'Colombia': 'co',   'COL': 'co',
  'Portugal': 'pt',   'POR': 'pt',
  'Uzbekistan': 'uz', 'UZB': 'uz',
  'Congo DR': 'cd',   'COD': 'cd',
  // Group L
  'England': 'gb-eng', 'ENG': 'gb-eng',
  'Croatia': 'hr',     'CRO': 'hr',
  'Panama': 'pa',      'PAN': 'pa',
  'Ghana': 'gh',       'GHA': 'gh',
};

export function getFlagUrl(nameOrCode: string, px: 40 | 80 = 40): string {
  const iso = ISO_CODES[nameOrCode];
  if (!iso) return `https://flagcdn.com/w${px}/un.png`;
  return `https://flagcdn.com/w${px}/${iso}.png`;
}

export function getFlag(nameOrCode: string): string {
  return ISO_CODES[nameOrCode] ? '' : '';
}
