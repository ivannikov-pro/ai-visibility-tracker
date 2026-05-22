import { ENGINE_VERSION } from "@ivannikov-pro/avt-engine";

const CLI_VERSION = "0.0.1";

export function versionCommand(): void {
	process.stdout.write(`avt CLI ${CLI_VERSION}\n`);
	process.stdout.write(`@ivannikov-pro/avt-engine ${ENGINE_VERSION}\n`);
}
