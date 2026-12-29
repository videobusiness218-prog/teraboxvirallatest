import { json, clearUserCookies } from "../_lib/util.js";
export const onRequestPost = () => json({ ok: true }, 200, clearUserCookies);
