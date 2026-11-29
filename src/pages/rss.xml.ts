import type { APIRoute } from 'astro';
import { getCollection } from 'astro:content';

const esc = (s: string) =>
  s
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&apos;');

export const GET: APIRoute = async () => {
  const episodes = (await getCollection('episodes')).sort(
    (a, b) => b.data.episodeNumber - a.data.episodeNumber,
  );

  const siteBase = (import.meta.env.SITE as string).replace(/\/$/, '');
  const base = import.meta.env.BASE_URL.replace(/\/$/, '');
  const root = `${siteBase}${base.startsWith('/') && !siteBase.endsWith(base) ? base : ''}`;
  const lastBuild = episodes[0]?.data.date ?? new Date();

  const items = episodes
    .map((ep) => {
      const d = ep.data;
      const url = `${root}/episodes/${ep.id}/`;
      const youtube = `https://www.youtube.com/watch?v=${d.youtubeId}`;
      const thumb = `https://i.ytimg.com/vi/${d.youtubeId}/hqdefault.jpg`;
      const cats = d.tags.map((t) => `      <category>${esc(t)}</category>`).join('\n');
      return [
        '    <item>',
        `      <title>${esc(`Ep. ${d.episodeNumber}: ${d.title}`)}</title>`,
        `      <link>${url}</link>`,
        `      <guid isPermaLink="true">${url}</guid>`,
        `      <pubDate>${d.date.toUTCString()}</pubDate>`,
        `      <description>${esc(d.blurb)}</description>`,
        cats,
        `      <itunes:title>${esc(d.title)}</itunes:title>`,
        `      <itunes:episode>${d.episodeNumber}</itunes:episode>`,
        `      <itunes:duration>${esc(d.duration)}</itunes:duration>`,
        `      <itunes:image href="${thumb}" />`,
        `      <media:thumbnail url="${thumb}" />`,
        `      <media:content url="${youtube}" medium="video" />`,
        d.guest ? `      <itunes:author>${esc(`Mike Carlo, ${d.guest}`)}</itunes:author>` : '',
        '    </item>',
      ]
        .filter(Boolean)
        .join('\n');
    })
    .join('\n');

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom" xmlns:itunes="http://www.itunes.com/dtds/podcast-1.0.dtd" xmlns:media="http://search.yahoo.com/mrss/">
  <channel>
    <title>Agentic Thinking</title>
    <link>${root}/</link>
    <atom:link href="${root}/rss.xml" rel="self" type="application/rss+xml" />
    <description>CLI-native conversations on agent systems: orchestration, memory, evals, and the unglamorous infra of running LLMs in production. Hosted by Mike Carlo.</description>
    <language>en-us</language>
    <lastBuildDate>${lastBuild.toUTCString()}</lastBuildDate>
    <itunes:author>Mike Carlo</itunes:author>
${items}
  </channel>
</rss>
`;

  return new Response(xml, {
    headers: { 'Content-Type': 'application/rss+xml; charset=utf-8' },
  });
};
