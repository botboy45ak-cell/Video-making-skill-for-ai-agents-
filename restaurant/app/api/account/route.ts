import { NextResponse } from "next/server";
import { getCustomerSessionFromRequest } from "@/lib/customer-auth";
import { accountData } from "@/lib/account";
import { apiError, NO_STORE } from "@/lib/http";

export async function GET(req: Request) {
  const session = await getCustomerSessionFromRequest(req);
  if (!session) return apiError(401, "Please log in.");
  const data = await accountData(session.sub);
  if (!data) return apiError(401, "Please log in.");
  return NextResponse.json(data, { headers: NO_STORE });
}
