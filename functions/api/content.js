export async function onRequestGet({ env }) {
    const { results } = await env.DB
        .prepare("SELECT key, value FROM content")
        .all();

    const content = Object.fromEntries(results.map(r => [r.key, r.value]));

    return Response.json(content, {
        headers: { "Cache-Control": "public, max-age=60" }
    });
}