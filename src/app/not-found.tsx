import { LinkButton, PageHeading } from "@/components/ui";

export default function NotFound() {
  return (
    <>
      <PageHeading title="Page not found" />
      <div className="app-workspace workspace-section flex flex-wrap items-center gap-3">
        <LinkButton href="/" variant="primary">Back to Studio</LinkButton>
        <LinkButton href="/projects" variant="ghost">Open Products</LinkButton>
      </div>
    </>
  );
}
