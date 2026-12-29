import { json, isAdmin } from "../../_lib/util.js";
// Everything in this folder needs an admin login, except the login itself.
export async function onRequest({ request, env, next }) {
  if (new URL(request.url).pathname !== "/api/admin/login" && !(await isAdmin(env, request))) return json({ message: "Please log in." }, 401);
  return next();
}
