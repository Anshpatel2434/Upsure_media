import Link from "next/link";

import { PostCard } from "@/components/cards/post-card";
import { Container } from "@/components/ui/container";
import { ChevronLeftIcon, ChevronRightIcon } from "@/components/ui/icons";
import { Section } from "@/components/ui/section";
import { getPosts } from "@/lib/queries";

const PAGE_SIZE = 9;

/**
 * Blog index. Page 1 features the latest post full-width; pagination links are
 * plain links (/blog/page/2) so every listing page is static.
 *
 * There are no per-category pages: with a handful of posts each one held one
 * article, which is a thin page for Google and a dead end for a reader.
 */
export async function BlogListing({ page = 1, category }: { page?: number; category?: string }) {
  const result = await getPosts({ limit: PAGE_SIZE, page, category });
  const [first, ...rest] = result.docs;
  const showFeatured = page === 1 && !category && first;

  return (
    <Section tone="white" padding="tight">
      <Container className="flex flex-col gap-10">
        {result.docs.length === 0 && <p className="text-lead text-muted">Nothing here yet.</p>}

        {showFeatured && <PostCard post={first} featured priority />}

        <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {(showFeatured ? rest : result.docs).map((p) => (
            <li key={p.id}>
              <PostCard post={p} />
            </li>
          ))}
        </ul>

        {result.totalPages > 1 && (
          <nav
            aria-label="Pagination"
            className="flex items-center justify-between border-t border-line pt-6"
          >
            {result.hasPrevPage ? (
              <Link
                href={pageHref(page - 1)}
                className="inline-flex items-center gap-2 font-medium hover:text-teal"
              >
                <ChevronLeftIcon /> Newer
              </Link>
            ) : (
              <span />
            )}
            <span className="text-small text-muted tabular-nums">
              Page {page} of {result.totalPages}
            </span>
            {result.hasNextPage ? (
              <Link
                href={pageHref(page + 1)}
                className="inline-flex items-center gap-2 font-medium hover:text-teal"
              >
                Older <ChevronRightIcon />
              </Link>
            ) : (
              <span />
            )}
          </nav>
        )}
      </Container>
    </Section>
  );
}

const pageHref = (n: number) => (n > 1 ? `/blog/page/${n}` : "/blog");
