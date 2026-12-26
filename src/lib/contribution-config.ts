export function getContributionConfig(
    env: Record<string, string | undefined> = process.env
) {
    const token = env.DISCORD_BOT_TOKEN;
    const channel = env.CONTRIBUTIONS_CHANNEL_ID;
    if (
        !token ||
        !channel ||
        !env.UPSTASH_REDIS_REST_URL ||
        !env.UPSTASH_REDIS_REST_TOKEN
    )
        return null;
    return { token, channel };
}
