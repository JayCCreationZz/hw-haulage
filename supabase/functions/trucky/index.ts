import { handle } from './receiver.mjs';
Deno.serve(request => handle(request, Deno.env.toObject(), fetch));
