import CheckOut from "@/components/checkout";

export default async function Information({
  searchParams,
}: {
  searchParams?: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const { step = "address" } = (await searchParams) as { [key: string]: string };
  // "email" era un paso aparte; ahora el correo (opcional) va junto con la dirección.
  return <CheckOut step={step === "email" ? "address" : step} />;
}
