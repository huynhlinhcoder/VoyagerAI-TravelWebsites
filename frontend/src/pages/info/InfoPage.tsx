import { Link } from "react-router-dom";
import PageHeader from "../../components/ui/PageHeader";

const content = {
  about: [
    "About ROUTE",
    "We believe the best trips make room for surprises.",
    "ROUTE helps people plan travel around their real budgets, time and curiosities — then connects them with people who know a place from the inside.",
  ],
  guide: [
    "Share your place.",
    "Turn local knowledge into meaningful journeys.",
    "Join a community of thoughtful local guides. Create small experiences, meet curious travellers, and keep every route personal.",
  ],
  terms: [
    "Terms of use",
    "The simple version, written plainly.",
    "Use ROUTE respectfully, keep booking details accurate, and treat fellow travellers and guides with care.",
  ],
  privacy: [
    "Privacy",
    "Your journey is yours.",
    "We collect only what helps plan, book and improve your travel experience. We do not sell your personal travel data.",
  ],
} as const;

export default function InfoPage({ kind }: { kind: keyof typeof content }) {
  const [title, description, body] = content[kind];
  return (
    <>
      <PageHeader eyebrow="ROUTE / notes" title={<>{title}<i>.</i></>} description={description} />
      <section className="px-6 py-20 lg:px-10">
        <p className="mx-auto max-w-2xl text-lg leading-8 text-[#171717]/65">{body}</p>
        {kind === "guide" && (
          <div className="mx-auto mt-10 max-w-2xl">
            <Link to="/become-guide" className="inline-flex items-center gap-5 bg-[#171717] px-5 py-3.5 text-sm font-medium text-white transition hover:bg-[#C85C3B]">
              Apply to guide <span aria-hidden>→</span>
            </Link>
          </div>
        )}
      </section>
    </>
  );
}
