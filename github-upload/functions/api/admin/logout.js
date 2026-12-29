import { json, clearAdminCookie } from "../../_lib/util.js";
export const onRequestPost = () => json({ ok: true }, 200, [clearAdminCookie]);
