import { type CoverMotif } from './editorial-covers.ts';
import { selectPublishedPosts, type PublishablePost } from './blog-publishing.ts';
import { getBlogLanguageFromId, getBlogSlugFromId, getBlogUrlFromId } from './blog-routing.ts';

type Candidate = PublishablePost & { data: PublishablePost['data'] & { description?: string; heroImage?: string; seriesOrder?: number; editorial?: { motif?: CoverMotif } } };

function toReadingLink(post: Candidate, relation: string) {
 return {
  title: post.data.title,
  url: getBlogUrlFromId(post.id),
  description: post.data.description ?? '',
  image: post.data.heroImage,
  variant: post.data.seriesOrder,
  motif: post.data.editorial?.motif,
  relation,
 };
}

export function mapSeriesReading(posts: Candidate[], series: string, lang: string, selfId?: string) {
 const currentLabel = lang === 'en' ? 'Current article' : lang === 'jp' ? '現在の記事' : '현재 글';
 return posts.map(post => {
  const order = post.data.seriesOrder;
  const chapter = order === undefined ? undefined : lang === 'ko' ? `${order}편` : lang === 'jp' ? `第${order}回` : `Part ${order}`;
  const current = post.id === selfId;
  const relation = chapter ? `${series} · ${chapter}` : series;
  return { ...toReadingLink(post, current ? `${relation} · ${currentLabel}` : relation), chapter, current };
 });
}

export function resolveEditorialReading(slugs: string[], posts: Candidate[], lang: string, selfId?: string) {
 const published = selectPublishedPosts(posts);
 const relation = lang === 'en' ? 'From this blog' : lang === 'jp' ? 'このブログの記事' : '이 블로그의 글';
 return [...new Set(slugs)].flatMap(slug => {
  const post = published.find(post => post.id !== selfId && getBlogLanguageFromId(post.id) === lang && getBlogSlugFromId(post.id) === slug);
  return post ? [toReadingLink(post, relation)] : [];
 }).slice(0,3);
}
