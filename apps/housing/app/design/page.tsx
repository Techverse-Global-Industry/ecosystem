import type { Metadata } from "next";
import { ComponentGallery } from "@techverse/ui";
import { HousingHero } from "../../components/design/hero";
import { ListingsShowcase } from "../../components/design/listings";
import { RoomInventory } from "../../components/design/room-inventory";
import { RequestFlow } from "../../components/design/request-flow";
import { TenantPreview } from "../../components/design/tenant-preview";
import { ShowcaseSection } from "../../components/design/section";
import credits from "../../public/assets/photos/credits.json";

export const metadata: Metadata = { title: "Design system", robots: { index: false } };

export default function DesignPage() {
  return (
    <main>
      <HousingHero />

      <ShowcaseSection
        id="listings"
        eyebrow="Listings"
        title="Every home says where it came from"
        description="Verified listings are ones TG Housing can reach directly. Agent listings stay marked as unconfirmed until we check them. Video previews load only when asked."
      >
        <ListingsShowcase />
      </ShowcaseSection>

      <ShowcaseSection
        id="request"
        tone="sand"
        eyebrow="Request basket"
        title="One request, several homes"
        description="Customers track the request; staff confirm each property with its source agent behind the scenes."
      >
        <RequestFlow current={2} />
      </ShowcaseSection>

      <ShowcaseSection
        id="rooms"
        eyebrow="Mini Service Apartment · admin"
        title="Room status, updated instantly"
        description="Admins flip a room’s state and the public listing follows, so availability is never based on stale posts."
      >
        <RoomInventory />
      </ShowcaseSection>

      <ShowcaseSection
        id="tenant"
        tone="sand"
        eyebrow="Tenant portal"
        title="Everything about your tenancy, in one place"
        description="Private and scoped to the signed-in tenant: next payment, receipts and documents."
      >
        <TenantPreview />
      </ShowcaseSection>

      <ShowcaseSection
        id="components"
        eyebrow="Design system"
        title="Core components · TG Housing theme"
        description="The shared TechVerse components in TG Housing’s palette: royal blue on Atlantic sand."
      >
        <ComponentGallery />
      </ShowcaseSection>

      <footer className="border-t border-border bg-surface">
        <div className="mx-auto max-w-7xl px-5 py-10 text-xs text-text-muted sm:px-8">
          <p className="font-semibold text-text">Photo credits</p>
          <ul className="mt-2 space-y-1">
            {credits.map((c) => (
              <li key={c.file}>
                {c.credit} —{" "}
                <a className="underline" href={c.page}>
                  source
                </a>
              </li>
            ))}
          </ul>
          <p className="mt-4">All listings, people and figures on this page are sample data.</p>
        </div>
      </footer>
    </main>
  );
}
