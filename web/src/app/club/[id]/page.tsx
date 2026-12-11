import { Club } from "@/components/Club";

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  return <Club id={Number((await params).id)} />;
}
