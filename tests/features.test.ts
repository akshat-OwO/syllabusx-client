import { getContributionConfig } from "../src/lib/contribution-config";
import { test } from "node:test";
import { strict as assert } from "node:assert";
import {
    driveLink,
    maxPdfBytes,
    parseContribution,
} from "../src/lib/contribution";

const url = "https://drive.google.com/file/d/abcdefghijkl/view";
function form() {
    const body = new FormData();
    for (const [key, value] of Object.entries({
        course: "bca",
        semester: "1st",
        subject: "Data Structures",
        permission: "on",
    }))
        body.set(key, value);
    return body;
}

test("Drive file links preserve resource keys but remove tracking", () => {
    assert.equal(
        driveLink(url + "?usp=sharing&resourcekey=abc123"),
        url + "?resourcekey=abc123"
    );
    assert.equal(
        driveLink("https://drive.google.com/open?id=abcdefghijkl"),
        url
    );
    for (const invalid of [
        url.replace("https", "http"),
        url.replace(".com", ".com.example.org"),
        url.replace("file/d", "drive/folders"),
        "invalid",
        url.replace("drive", "user@drive"),
    ])
        assert.equal(driveLink(invalid), null);
});

test("permission and exactly one valid source are required", async () => {
    const body = form();
    body.set("link", url);
    assert.equal((await parseContribution(body))?.url, url);
    body.delete("permission");
    assert.equal(await parseContribution(body), null);
    body.set("permission", "on");
    body.set(
        "file",
        new File(["%PDF-1.4\n%%EOF"], "notes.pdf", { type: "application/pdf" })
    );
    assert.equal(await parseContribution(body), null);
    body.delete("link");
    assert.ok((await parseContribution(body))?.pdf);
});

test("reject empty, oversized or mislabeled PDF files", async () => {
    for (const bytes of [
        "",
        "Not a PDF",
        "%PDF-partial",
        "%PDF-1.4\n%%EOF\ntrailing data",
        "%PDF-" + "x".repeat(maxPdfBytes) + "%%EOF",
    ]) {
        const body = form();
        body.set(
            "file",
            new File([bytes], "test.pdf", { type: "application/pdf" })
        );
        assert.equal(await parseContribution(body), null);
    }
});

test("reject ambiguous sources, duplicate subjects and binary branch fields", async () => {
    for (const [key, value] of [
        ["file", ""],
        ["subject", "Other"],
        ["branch", new File(["x"], "x")],
    ] as const) {
        const body = form();
        body.set("link", url);
        body.append(key, value);
        assert.equal(await parseContribution(body), null);
    }
});

test("submissions require both Discord and rate limiting configuration", () => {
    const env = {
        DISCORD_BOT_TOKEN: "test",
        CONTRIBUTIONS_CHANNEL_ID: "channel",
        UPSTASH_REDIS_REST_URL: "https://example.org",
        UPSTASH_REDIS_REST_TOKEN: "test",
    };
    assert.deepEqual(getContributionConfig(env), {
        token: "test",
        channel: "channel",
    });
    for (const key of Object.keys(env))
        assert.equal(getContributionConfig({ ...env, [key]: "" }), null, key);
});

test("subject punctuation is allowed, but line breaks and invalid lengths are rejected", async () => {
    const body = form();
    body.set("link", url);
    for (const subject of ["C/C++", "Probability: Unit 1"]) {
        body.set("subject", subject);
        assert.equal((await parseContribution(body))?.subject, subject);
    }
    for (const subject of ["A", "A".repeat(101), "Math\nNotes"]) {
        body.set("subject", subject);
        assert.equal(await parseContribution(body), null);
    }
});
