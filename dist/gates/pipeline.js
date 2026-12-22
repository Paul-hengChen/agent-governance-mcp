export async function runUpdateStatePipeline(pipeline, ctx) {
    for (const step of pipeline) {
        const rejection = await step.run(ctx);
        if (rejection) {
            return rejection;
        }
    }
    return null;
}
//# sourceMappingURL=pipeline.js.map