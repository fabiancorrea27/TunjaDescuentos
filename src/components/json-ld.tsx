import type { JsonLd as JsonLdData } from "@/lib/seo/structured-data";
import { serializeJsonLd } from "@/lib/seo/structured-data";

export function JsonLd({ data }: { data: JsonLdData }) {
  return (
    <script
      dangerouslySetInnerHTML={{ __html: serializeJsonLd(data) }}
      type="application/ld+json"
    />
  );
}
