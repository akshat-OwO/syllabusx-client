"use client";

import { FormEvent, useState } from "react";
import { bcaSemesterList, branchList, semesterList } from "@/config";
import { driveLink, maxPdfBytes } from "@/lib/contribution";
import { Button } from "./ui/button";
import { Input } from "./ui/input";

const field = "mt-1 h-10 w-full rounded-md border bg-background px-3 text-sm";

export function ContributionForm() {
    const [course, setCourse] = useState("btech");
    const [upload, setUpload] = useState(false);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");
    const [sent, setSent] = useState(false);
    const semesters = course === "btech" ? semesterList : bcaSemesterList;

    async function submit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        if (busy) return;
        const body = new FormData(event.currentTarget);
        const file = body.get("file");
        if (!upload && !driveLink(String(body.get("link"))))
            return setError(
                "Paste a Google Drive file link, not a folder or another website."
            );
        if (
            file instanceof File &&
            (file.size > maxPdfBytes || file.type !== "application/pdf")
        )
            return setError("Choose a PDF no larger than 3 MB.");
        setBusy(true);
        setError("");
        try {
            const response = await fetch("/api/contributions", {
                method: "POST",
                body,
            });
            const result = (await response.json()) as {
                received?: boolean;
                error?: string;
            };
            if (response.ok && result.received) setSent(true);
            else
                setError(
                    result.error || "Could not confirm delivery. Please retry."
                );
        } catch {
            setError(
                "Could not confirm delivery. Check your connection and retry."
            );
        } finally {
            setBusy(false);
        }
    }

    return (
        <section
            id="contribute"
            className="mx-auto max-w-2xl scroll-mt-24 rounded-xl border bg-card p-5 sm:p-8"
        >
            <h2 className="text-xl font-semibold">Share study notes</h2>
            {sent ? (
                <div role="status" className="mt-4 space-y-4">
                    <p>
                        Sent for review. Your notes won&apos;t appear
                        automatically.
                    </p>
                    <Button variant="outline" onClick={() => setSent(false)}>
                        Share another resource
                    </Button>
                </div>
            ) : (
                <form onSubmit={submit}>
                    <p className="mt-2 text-sm text-muted-foreground">
                        Send your own notes to the team’s private Discord review
                        channel. Remove personal details before sharing.
                        Reviewers decide what to publish.
                    </p>
                    <fieldset
                        disabled={busy}
                        className="mt-5 grid min-w-0 gap-4 text-sm sm:grid-cols-2"
                    >
                        <label>
                            Course
                            <select
                                className={field}
                                name="course"
                                value={course}
                                onChange={(e) => setCourse(e.target.value)}
                            >
                                <option value="btech">B.Tech</option>
                                <option value="bca">BCA</option>
                            </select>
                        </label>
                        <label>
                            Semester
                            <select
                                className={field}
                                key={course}
                                name="semester"
                                required
                                defaultValue=""
                            >
                                <option value="" disabled>
                                    Select semester
                                </option>
                                {semesters.map((s) => (
                                    <option key={s.value}>{s.label}</option>
                                ))}
                            </select>
                        </label>
                        {course === "btech" && (
                            <label>
                                Department
                                <select
                                    className={field}
                                    name="branch"
                                    required
                                    defaultValue=""
                                >
                                    <option value="" disabled>
                                        Select department
                                    </option>
                                    {branchList.map((b) => (
                                        <option key={b.value}>{b.label}</option>
                                    ))}
                                </select>
                            </label>
                        )}
                        <label>
                            Subject
                            <Input
                                className="mt-1"
                                name="subject"
                                required
                                minLength={2}
                                maxLength={100}
                                placeholder="Data Structures"
                            />
                        </label>
                        <fieldset className="col-span-full flex flex-wrap gap-4">
                            <legend className="mb-2 font-medium">
                                How would you like to share?
                            </legend>
                            <label>
                                <input
                                    type="radio"
                                    name="method"
                                    checked={!upload}
                                    onChange={() => {
                                        setUpload(false);
                                        setError("");
                                    }}
                                />{" "}
                                Google Drive link
                            </label>
                            <label>
                                <input
                                    type="radio"
                                    name="method"
                                    checked={upload}
                                    onChange={() => {
                                        setUpload(true);
                                        setError("");
                                    }}
                                />{" "}
                                Upload PDF
                            </label>
                        </fieldset>
                        {upload ? (
                            <label className="col-span-full min-w-0">
                                PDF file (up to 3 MB)
                                <Input
                                    key="file"
                                    className="mt-1"
                                    type="file"
                                    name="file"
                                    accept="application/pdf"
                                    required
                                />
                            </label>
                        ) : (
                            <label className="col-span-full">
                                Google Drive file link
                                <Input
                                    key="link"
                                    type="url"
                                    name="link"
                                    required
                                    maxLength={1024}
                                    className="my-1"
                                    placeholder="https://drive.google.com/file/d/.../view"
                                />
                                <span className="text-xs text-muted-foreground">
                                    Set access to “Anyone with the link” and
                                    choose Viewer. Test the link in a private
                                    window.
                                </span>
                            </label>
                        )}
                        <label className="col-span-full flex items-start gap-2">
                            <input
                                className="mt-1"
                                type="checkbox"
                                required
                                name="permission"
                            />
                            I have permission to share this material for review
                            and publication.
                        </label>
                        {error && (
                            <p
                                role="alert"
                                className="col-span-full text-destructive"
                            >
                                {error}
                            </p>
                        )}
                        <Button type="submit" className="col-span-full">
                            {busy ? "Sending…" : "Send for review"}
                        </Button>
                    </fieldset>
                </form>
            )}
        </section>
    );
}
