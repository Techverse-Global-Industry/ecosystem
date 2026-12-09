import Image from "next/image";
import { PropertyCard, StatusBadge } from "@techverse/ui";
import {
  TYPE_LABEL,
  publicAvailabilityLabel,
  type PublicListing,
} from "@techverse/domain-property";
import { fcfa, period, streamUrls } from "../../server/format.ts";
import { BasketToggle } from "./basket.tsx";
import { ListingPlaceholder } from "../design/listing-placeholder.tsx";

const tone = (a: string, label: string) =>
  label === "Availability to be confirmed" ? "PENDING_VERIFICATION" : a;

export function ListingCard({ l }: { l: PublicListing }) {
  const photo = l.media.find((m) => m.kind === "PHOTO" && m.storageKey);
  const video = l.media.find((m) => m.kind === "VIDEO" && m.streamId);
  const stream = streamUrls(video?.streamId ?? null);
  const label = publicAvailabilityLabel(l.availability, l.source, l.verification);
  return (
    <PropertyCard
      href={`/listings/${l.slug}`}
      title={l.title}
      location={`${l.area}, ${l.city}`}
      typeLabel={TYPE_LABEL[l.type]}
      price={fcfa(l.price)}
      period={period(l.pricePeriod) || undefined}
      facts={[l.bedrooms ? `${l.bedrooms} bedroom${l.bedrooms > 1 ? "s" : ""}` : "", l.code].filter(
        Boolean,
      )}
      verified={l.verification === "VERIFIED"}
      availability={<StatusBadge status={tone(l.availability, label)} label={label} />}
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
            label={video ? "Video tour available" : "Photos on the way"}
          />
        )
      }
      video={stream ? { src: stream.src, poster: stream.poster, type: stream.type } : undefined}
      action={<BasketToggle id={l.id} title={l.title} className="h-10 px-3 text-xs" />}
    />
  );
}
