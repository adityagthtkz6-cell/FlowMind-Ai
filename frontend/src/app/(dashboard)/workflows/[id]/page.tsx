"use client";

import { useEffect } from "react";
import { useParams, useRouter } from "next/navigation";

export default function WorkflowRedirect() {
  const params = useParams();
  const router = useRouter();
  const id = params?.id as string;

  useEffect(() => {
    if (id) {
      router.replace(`/workflows/${id}/builder`);
    } else {
      router.replace("/workflows");
    }
  }, [id, router]);

  return null;
}
