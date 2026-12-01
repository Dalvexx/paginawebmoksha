// Resolve profile snapshots at read time; never change the published document
// or a pending revision just because a profile's name or links were updated.
export function musicProfileResolver(db) {
  if (!db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name='music_profiles'").get()) return value => value;
  const profiles = db.prepare('SELECT id,slug,name,spotify,youtube FROM music_profiles').all();
  const ids = new Map(profiles.map(p => [p.id,p]));
  const slugs = new Map(profiles.map(p => [p.slug,p]));
  return payload => {
    const credits = (payload.credits || []).map(credit => {
      const profile = credit.profileId ? ids.get(credit.profileId) : slugs.get(credit.slug);
      return profile ? {...credit,profileId:profile.id,slug:profile.slug,name:profile.name,spotify:profile.spotify,youtube:profile.youtube} : credit;
    });
    const primaryIndex = (payload.credits || []).findIndex(c => c.role === 'performer' && c.slug === payload.artistSlug);
    const primary = credits[primaryIndex]
      || (payload.artist && payload.artist !== 'Autor por identificar' ? slugs.get(payload.artistSlug) : null);
    return {...payload,credits,...(primary ? {artist:primary.name,artistSlug:primary.slug} : {})};
  };
}
