import { NextResponse } from "next/server";
import { getCustomerSession } from "@/lib/customer-auth";
import { accountData } from "@/lib/account";
import { apiError, NO_STORE } from "@/lib/http";

export async function GET() {
  const session = await getCustomerSession();
  if (!session) return apiError(401, "Please log in.");
  const data = await accountData(session.sub);
  if (!data) return apiError(401, "Please log in.");
  return NextResponse.json(data, { headers: NO_STORE });
}
