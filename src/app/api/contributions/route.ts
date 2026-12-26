import { getContributionConfig } from "@/lib/contribution-config";
import { Ratelimit } from "@upstash/ratelimit";
import { bcaSemesterList, branchList, semesterList } from "@/config";
import { maxPdfBytes, parseContribution } from "@/lib/contribution";
import { DiscordClient } from "@/lib/discord-client";
import { redis } from "@/lib/redis";

const limiter = new Ratelimit({
    redis,
    prefix: "contributions",
    limiter: Ratelimit.slidingWindow(3, "1h"),
});
const maxRequest = maxPdfBytes + 16384;
const fail = (error: string, status: number) =>
    Response.json({ error }, { status });

export async function POST(request: Request) {
    const config = getContributionConfig();
    if (!config) return fail("Submissions are currently unavailable.", 503);
    const origin = request.headers.get("origin");
    if (
        origin &&
        origin !== new URL(request.url).origin &&
        origin !== process.env.NEXT_PUBLIC_URL
    )
        return fail("Use the contribution form on this site.", 403);
    const type = request.headers.get("content-type") ?? "";
    if (!type.startsWith("multipart/form-data;") || !request.body)
        return fail("Expected a form.", 415);
    const tooLarge = () => fail("Choose a PDF no larger than 3 MB.", 413);
    if (Number(request.headers.get("content-length")) > maxRequest)
        return tooLarge();

    try {
        const ip = request.headers.get("cf-connecting-ip") || "local";
        const { success, reason } = await limiter.limit(ip);
        if (reason === "timeout")
            return fail(
                "Unable to check submission limits. Try again later.",
                503
            );
        if (!success)
            return fail("Too many submissions. Try again in an hour.", 429);
        // Bound chunked requests too, before asking the multipart parser to buffer them.
        const reader = request.body.getReader();
        const chunks: BlobPart[] = [];
        let size = 0;
        while (true) {
            const { done, value } = await reader.read();
            if (done) break;
            size += value.byteLength;
            if (size > maxRequest) {
                await reader.cancel();
                return tooLarge();
            }
            chunks.push(value);
        }
        const form = await new Response(
            new Blob(chunks, { type: "application/octet-stream" }),
            { headers: { "content-type": type } }
        )
            .formData()
            .catch(() => null);
        const item = form && (await parseContribution(form));
        if (!item)
            return fail(
                "Check the subject, permission and Drive link or PDF.",
                400
            );
        const semesters =
            item.course === "btech" ? semesterList : bcaSemesterList;
        if (
            !semesters.some((s) => s.label === item.semester) ||
            (item.course === "btech"
                ? !branchList.some((b) => b.value === item.branch)
                : item.branch !== "")
        )
            return fail("Check the course, semester and department.", 400);

        const discord = new DiscordClient(config.token);
        await discord.sendEmbed(
            config.channel,
            {
                title: "Study notes awaiting review",
                description:
                    item.url ?? "PDF attached. Review before publishing.",
                fields: [
                    { name: "Subject", value: item.subject },
                    {
                        name: "Course",
                        value: [
                            item.course.toUpperCase(),
                            item.semester,
                            item.branch,
                        ]
                            .filter(Boolean)
                            .join(" / "),
                    },
                ],
            },
            item.pdf ? new Uint8Array(await item.pdf.arrayBuffer()) : undefined
        );
        return Response.json({ received: true }, { status: 201 });
    } catch {
        return fail("Could not confirm delivery. Please try again later.", 503);
    }
}
