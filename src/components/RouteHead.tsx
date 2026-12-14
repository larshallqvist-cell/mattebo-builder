import { Helmet } from "react-helmet-async";
import { useLocation } from "react-router-dom";
import { canonicalUrl, routeMeta } from "@/lib/routeMeta";

/** Sets each page's own title, description and address in the document head. */
export default function RouteHead() {
  const { pathname } = useLocation();
  const meta = routeMeta(pathname), url = canonicalUrl(pathname);
  return (
    <Helmet>
      <title>{meta.title}</title>
      <meta name="description" content={meta.description} />
      <link rel="canonical" href={url} />
      <meta property="og:title" content={meta.title} />
      <meta property="og:description" content={meta.description} />
      <meta property="og:url" content={url} />
      <meta name="twitter:title" content={meta.title} />
      <meta name="twitter:description" content={meta.description} />
    </Helmet>
  );
}
