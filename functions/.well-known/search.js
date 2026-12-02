import { search } from "../../src/search.js";
export const onRequest = ({ request, env }) => search(request, env);
