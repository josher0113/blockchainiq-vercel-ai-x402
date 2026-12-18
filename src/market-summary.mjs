const isFiniteNumber = value => typeof value === 'number' && Number.isFinite(value);

/** Build a descriptive view; missing metrics stay missing and never become advice. */
export function buildBriefSummary(data) {
  // The live API may wrap its resource fields in a `data` property alongside
  // source/disclaimer metadata; accept both that envelope and the bare schema.
  const brief = Array.isArray(data?.data?.coins) ? data.data : data;
  const sourceCoins = Array.isArray(brief?.coins) ? brief.coins : [];
  const coins = sourceCoins.filter(coin => coin && typeof coin.symbol === 'string');
  const momentum = {};

  for (const [period, field] of [['24h', 'change24h'], ['7d', 'change7d'], ['30d', 'change30d']]) {
    const ranked = coins
      .filter(coin => isFiniteNumber(coin[field]))
      .toSorted((a, b) => b[field] - a[field] || a.symbol.localeCompare(b.symbol));
    momentum[period] = ranked.length
      ? {
          leader: { symbol: ranked[0].symbol.toUpperCase(), changePct: ranked[0][field] },
          laggard: { symbol: ranked.at(-1).symbol.toUpperCase(), changePct: ranked.at(-1)[field] },
          coverage: ranked.length,
        }
      : null;
  }

  const upcomingEvents = (Array.isArray(brief?.events) ? brief.events : [])
    .filter(event => event && typeof event.title === 'string')
    .toSorted((a, b) =>
      (Number(b.importance) || 0) - (Number(a.importance) || 0)
      || `${a.date ?? ''} ${a.time ?? ''}`.localeCompare(`${b.date ?? ''} ${b.time ?? ''}`),
    )
    .slice(0, 3)
    .map(event => ({
      date: typeof event.date === 'string' ? event.date : null,
      timeET: typeof event.time === 'string' ? event.time : null,
      title: event.title,
      category: typeof event.category === 'string' ? event.category : null,
      importance: isFiniteNumber(event.importance) ? event.importance : null,
    }));

  return {
    asOf: typeof brief?.asOf === 'string' ? brief.asOf : null,
    sevenDayLeader: momentum['7d']?.leader ?? null,
    sevenDayLaggard: momentum['7d']?.laggard ?? null,
    momentum,
    upcomingEvents,
    riskFlags: Array.isArray(brief?.flags)
      ? brief.flags.filter(flag => typeof flag === 'string').slice(0, 20)
      : [],
    coverage: { pricedAssets: coins.filter(coin => isFiniteNumber(coin.price)).length, totalAssets: sourceCoins.length },
    caveat: 'Descriptive market data only; not investment advice.',
  };
}
