import type { Metadata } from "next";
import SubmitForm from "./submit-form";

export const metadata: Metadata = {
  title: "Submit your news",
  description: "Raised a round, launched a campaign or made a key hire? Send it to the FirstPress desk.",
};

export default function SubmitPage() {
  return (
    <div className="mx-auto max-w-2xl">
      <h1 className="font-display text-4xl font-bold">Submit your news</h1>
      <p className="mt-2 text-lg text-muted">
        Funding rounds, launches, campaigns, appointments and research. Our editors review every submission
        and rewrite it in FirstPress style. Submitting is free.
      </p>
      <SubmitForm />
    </div>
  );
}
