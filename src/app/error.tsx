"use client";

import { useEffect } from "react";
import { Button, LinkButton, PageHeading } from "@/components/ui";

export default function Error({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <>
      <PageHeading title="Couldn’t load this page" />
      <div className="app-workspace workspace-section flex flex-wrap items-center gap-3">
        <Button variant="primary" onClick={reset}>Try again</Button>
        <LinkButton href="/" variant="ghost">Back to Studio</LinkButton>
      </div>
    </>
  );
}
