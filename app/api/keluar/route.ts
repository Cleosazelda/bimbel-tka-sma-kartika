import { hapusMasuk } from "@/lib/masuk";

export async function POST() {
  await hapusMasuk();
  return Response.json({ keluar: true });
}
