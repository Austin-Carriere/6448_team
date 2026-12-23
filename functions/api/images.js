// Main site: lists photos for one gallery, e.g. /api/images?gallery=main
export async function onRequestGet({ request, env }) {
    const gallery = new URL(request.url).searchParams.get("gallery") || "main";
    const { results } = await env.DB
        .prepare("SELECT file, alt, caption FROM images WHERE gallery = ?1 ORDER BY sort, id")
        .bind(gallery)
        .all();
    return Response.json(results, { headers: { "Cache-Control": "public, max-age=60" } });
}
