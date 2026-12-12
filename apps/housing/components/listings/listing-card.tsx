import Image from "next/image";
import { PropertyCard, StatusBadge, fmt } from "@techverse/ui";
import { publicAvailability, type PublicListing } from "@techverse/domain-property";
import { getT } from "../../i18n/server.ts";
import { fcfa, streamUrls } from "../../server/format.ts";
import { BasketToggle } from "./basket.tsx";
import { ListingPlaceholder } from "../design/listing-placeholder.tsx";

export async function ListingCard({ l }: { l: PublicListing }) {
  const { t } = await getT();
  const photo = l.media.find((m) => m.kind === "PHOTO" && m.storageKey);
  const video = l.media.find((m) => m.kind === "VIDEO" && m.streamId);
  const stream = streamUrls(video?.streamId ?? null);
  const avail = publicAvailability(l.availability, l.source, l.verification);
  return (
    <PropertyCard
      href={`/listings/${l.slug}`}
      title={l.title}
      location={`${l.area}, ${l.city}`}
      typeLabel={t.types[l.type] ?? l.type}
      price={fcfa(l.price)}
      period={t.period[l.pricePeriod] || undefined}
      facts={[
        l.bedrooms
          ? fmt(l.bedrooms > 1 ? t.listings.bedrooms : t.listings.bedroom, { n: l.bedrooms })
          : "",
        l.code,
      ].filter(Boolean)}
      verified={l.verification === "VERIFIED"}
      availability={
        <StatusBadge
          status={avail === "TO_CONFIRM" ? "PENDING_VERIFICATION" : avail}
          label={t.availability[avail]}
        />
      }
      image={
        photo?.storageKey ? (
          <Image
            src={`/media/${photo.storageKey}`}
            alt={photo.caption ?? l.title}
            fill
            sizes="(min-width:1024px) 33vw, (min-width:640px) 50vw, 100vw"
            className="object-cover"
          />
        ) : (
          <ListingPlaceholder
            seed={l.code}
            label={video ? t.listings.videoAvailable : t.listings.photosSoon}
          />
        )
      }
      video={stream ? { src: stream.src, poster: stream.poster, type: stream.type } : undefined}
      action={<BasketToggle id={l.id} title={l.title} className="h-10 px-3 text-xs" />}
    />
  );
}
