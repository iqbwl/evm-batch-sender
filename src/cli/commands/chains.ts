import chalk from "chalk";
import { SUPPORTED_CHAINS } from "../../chains/config.js";
import { logger } from "../../utils/logger.js";

export function chainsCommand(): void {
  logger.header("Supported Chains");

  for (const [key, config] of Object.entries(SUPPORTED_CHAINS)) {
    console.log(
      `  ${chalk.bold.green(key.padEnd(12))} ${config.name.padEnd(20)} (${config.nativeCurrency}) | Chain ID: ${config.chain.id}`
    );
  }

  console.log("");
  logger.info("Use --chain <name> to select a chain when sending.");
}
