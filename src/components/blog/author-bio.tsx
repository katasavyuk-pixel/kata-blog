import { siteConfig } from "@/config/site";

/**
 * Author block at the foot of every article.
 *
 * Reuses `siteConfig.author.bio` — the credential already exists in one place and
 * this is not the file to write a second version of it.
 *
 * Doubles as an authorship signal: a named author with a concrete credential next
 * to the article body is one of the few things that reliably distinguishes a page
 * written by someone from a page assembled by nobody.
 */
export function AuthorBio() {
  return (
    <aside className="not-prose mt-14 border-t border-border pt-6 font-sans">
      <p className="font-sans text-[0.8125rem] text-muted">Quién escribe esto</p>
      {/* 26-nov-2026: one byline for the NBI blog, linking to the author page
          on ianexora.com (the same entity as the `Person` node). */}
      <p className="mt-2 text-base font-semibold text-fg">{siteConfig.author.firma}</p>
      <a
        href={siteConfig.author.profileUrl}
        className="mt-3 inline-block text-[0.9375rem] text-accent-ink underline decoration-accent-ink/45 underline-offset-[0.18em] hover:decoration-current"
      >
        Más sobre Katalin Savyuk
      </a>
    </aside>
  );
}
