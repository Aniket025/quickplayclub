// Find geotagged photo candidates near a venue. Run locally, outside the game.
// Example: node tools/beenhere-photos.js 12.93030 77.61430 100
// Check the subject, people, signage, source and licence before using any photo.
// Nearby photos can be of different businesses even when the coordinates match.
const [lat, lng, radius = 120] = process.argv.slice(2).map(Number);
if (!Number.isFinite(lat) || Math.abs(lat) > 90 || !Number.isFinite(lng) || Math.abs(lng) > 180 ||
    !Number.isInteger(radius) || radius < 10 || radius > 10000) {
  console.error('Usage: node tools/beenhere-photos.js latitude longitude [radius in metres, default 120]');
  process.exit(1);
}

async function find() {
  const params = new URLSearchParams({
    action: 'query', format: 'json', formatversion: '2',
    generator: 'geosearch', ggsnamespace: '6', ggscoord: lat + '|' + lng,
    ggsradius: radius, ggslimit: '50', prop: 'imageinfo', iiurlwidth: '960',
    iiprop: 'extmetadata|url|size|mime',
    iiextmetadatafilter: 'LicenseShortName|LicenseUrl|Artist|Attribution|Restrictions'
  });
  const response = await fetch('https://commons.wikimedia.org/w/api.php?' + params, {
    headers: { 'User-Agent': 'QuickPlayClub/1.0 (https://quickplayclub.com/beenhere/)' },
    signal: AbortSignal.timeout(30000)
  });
  if (!response.ok) throw new Error('Commons returned ' + response.status);
  const data = await response.json();
  if (data.error) throw new Error(data.error.info);
  const candidates = [];
  for (const page of data.query?.pages || []) {
    const info = page.imageinfo?.[0];
    if (info?.mime !== 'image/jpeg' || info.width < 550) continue;
    const meta = info.extmetadata || {};
    const license = meta.LicenseShortName?.value;
    const link = meta.LicenseUrl?.value;
    const author = meta.Attribution?.value || meta.Artist?.value;
    if (!author || !link || meta.Restrictions?.value || !/^(CC BY(-SA)? (2\.0|2\.5|3\.0|4\.0)|CC0)$/.test(license)) continue;
    candidates.push({
      name: page.title.slice(5), source: info.descriptionurl,
      author: author.replace(/<[^>]*>/g, '').trim(), license, link,
      preview: info.thumburl || info.url
    });
  }
  console.log(JSON.stringify(candidates, null, 2));
}
find().catch(error => { console.error(error.message); process.exitCode = 1; });
