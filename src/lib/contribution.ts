export const maxPdfBytes = 3 * 1024 * 1024;

// Accept individual files only. Never fetch a contributor-supplied URL.
export function driveLink(raw: string) {
    try {
        const url = new URL(raw);
        if (
            url.origin !== "https://drive.google.com" ||
            url.username ||
            url.password
        )
            return null;
        const id =
            url.pathname.match(
                /^\/file\/d\/([\w-]+)(?:\/(?:view|preview|edit))?\/?$/
            )?.[1] ??
            (url.pathname === "/open" ? url.searchParams.get("id") : null);
        if (!id || !/^[\w-]{10,180}$/.test(id)) return null;
        const key = url.searchParams.get("resourcekey");
        if (key && !/^[\w-]{1,180}$/.test(key)) return null;
        return (
            "https://drive.google.com/file/d/" +
            id +
            "/view" +
            (key ? "?resourcekey=" + key : "")
        );
    } catch {
        return null;
    }
}

export async function parseContribution(form: FormData) {
    if (
        [
            "subject",
            "course",
            "semester",
            "branch",
            "file",
            "link",
            "permission",
        ].some((key) => form.getAll(key).length > 1)
    )
        return null;
    const subject = form.get("subject");
    const course = form.get("course");
    const semester = form.get("semester");
    const branch = form.get("branch");
    if (
        (branch !== null && typeof branch !== "string") ||
        typeof subject !== "string" ||
        !/^[\p{L}\p{M}\p{N} .,&()+#':\/-]{2,100}$/u.test(subject.trim()) ||
        !["btech", "bca"].includes(String(course)) ||
        typeof semester !== "string" ||
        !/^\d(st|nd|rd|th)$/.test(semester) ||
        form.get("permission") !== "on"
    )
        return null;
    const link = form.get("link");
    const file = form.get("file");
    const info = {
        subject: subject.trim(),
        course: String(course),
        semester,
        branch: branch ?? "",
    };
    if (typeof link === "string" && file === null) {
        const url = driveLink(link);
        return url ? { ...info, url, pdf: null } : null;
    }
    if (
        link !== null ||
        !file ||
        typeof file === "string" ||
        file.type !== "application/pdf" ||
        file.size > maxPdfBytes
    )
        return null;
    if (
        !(await file.slice(0, 5).text()).startsWith("%PDF-") ||
        !(await file.slice(-1024).text()).trimEnd().endsWith("%%EOF")
    )
        return null;
    return { ...info, url: null, pdf: file };
}
