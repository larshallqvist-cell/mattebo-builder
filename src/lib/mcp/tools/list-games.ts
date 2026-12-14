import { defineTool } from "@lovable.dev/mcp-js";
import { GAME_KEYS, GAME_RESULTS } from "../../gameResults";
import { teacherClient } from "../supabase";
export default defineTool({
  name: "list_result_games", title: "Spel med sparade resultat",
  description: "Lista de interna spel vars sparade elevresultat läraren kan läsa. Sänka skepp sparar inga resultat.",
  inputSchema: {}, annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: false },
  handler: async (_args, ctx) => {
    await teacherClient(ctx);
    const games = GAME_KEYS.map((id) => ({ id, title: GAME_RESULTS[id].title }));
    return { content: [{ type: "text", text: JSON.stringify(games) }], structuredContent: { games } };
  },
});
