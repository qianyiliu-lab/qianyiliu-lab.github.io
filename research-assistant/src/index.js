import { DurableObject } from "cloudflare:workers";
import knowledge from "./knowledge.json";
import { handle, readJson } from "./http.js";
import { contextFrom, ORIGIN, grant, validQuestion } from "./policy.js";
import { service } from "./service.js";

export class BudgetLedger extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.core = service(ctx.storage, env, contextFrom(knowledge));
    this.refreshAfter = 0;
  }
  async refresh() {
    // The singleton fetches only a fixed public resource. No visitor input or auth.
    try {
      const response = await fetch(ORIGIN + "/assets/data/research-index.json", {
        redirect: "manual", signal: AbortSignal.timeout(2500)
      });
      if (!response.ok || !response.headers.get("Content-Type")?.startsWith("application/json")) return;
      const data = await readJson(response, 40_960);
      const context = contextFrom(data);
      if (!context || !data.cv.includes("Qianyi Liu") || /\b(?:TODO|FIXME|TBD)\b/.test(context)) return;
      this.core = service(this.ctx.storage, this.env, context);
      this.refreshAfter = Date.now() + 3_600_000;
    } catch { /* Retain the previous validated corpus or the bundled fallback. */ }
  }
  available(proof) { return this.core.available(proof); }
  async ask(proof, slot, input) {
    if (proof === this.env.VERIFIED_GRANT && grant(this.env, Date.now()) && validQuestion(input)) {
      if (Date.now() >= this.refreshAfter) {
        this.refreshAfter = Date.now() + 300_000;
        this.refreshing = this.refresh().finally(() => { this.refreshing = null; });
      }
      if (this.refreshing) await this.refreshing;
    }
    return this.core.ask(proof, slot, input);
  }
}

export default { fetch(request, env) { return handle(request, env); } };
